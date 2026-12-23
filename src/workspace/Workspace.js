import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Platform, Text, View } from 'react-native';
import * as Linking from 'expo-linking';
import { useToast } from './hooks';
import { commitLatest, configureWorkspace, restoreSession, workspaceErrorMessage } from './session';
import { canManageWorkspace } from '../services/api/account';
import { summarize } from './model';
import { ui as s } from '../styles/ui';
import { Button } from '../components/common/Controls';
import Toast from '../components/common/Toast';
import { emptyWorkspace } from '../services/api/remoteWorkspace';

const apiOrigin = process.env.EXPO_PUBLIC_API_ORIGIN?.trim();
// Never switch a configured server (including a failed connection) to sample data.
const configured = typeof __DEV__ !== 'undefined' && __DEV__ && !apiOrigin
  ? require('../services/preview/previewWorkspace').createPreviewWorkspace()
  : configureWorkspace(apiOrigin);
const Workspace = createContext(null);
export const useWorkspace = () => useContext(Workspace);

export function WorkspaceProvider({ children, service = configured?.service, accountService = configured?.accountService }) {
  if (!service || !accountService) return <View style={s.center}>
    <Text style={s.title}>Connect to StoryOn</Text>
    <Text style={s.body}>Set EXPO_PUBLIC_API_ORIGIN to the StoryOn server address and restart Expo. Use the origin without /api/v1.</Text>
  </View>;
  return <ConnectedWorkspace service={service} accountService={accountService}>{children}</ConnectedWorkspace>;
}

function ConnectionError({ service, onRetry }) {
  const [checking, setChecking] = useState(false);
  const [message, setMessage] = useState('Could not load StoryOn. Check your connection and try again.');
  async function check() {
    setChecking(true);
    try {
      const health = await service.health();
      setMessage(health?.status === 'healthy' && health.database === 'connected'
        ? 'The API and database are reachable. Try loading your workspace again.'
        : 'The server did not report a healthy StoryOn API.');
    } catch (error) {
      setMessage(error.status === 503 ? 'The StoryOn service is unavailable.' : 'Could not reach the StoryOn health endpoint. Check the API address and connection.');
    } finally { setChecking(false); }
  }
  return <>
    <Text accessibilityRole="alert" style={s.body}>{message}</Text>
    <Button onPress={onRetry}>Try again</Button>
    <Button onPress={check} disabled={checking}>{checking ? 'Checking…' : 'Check API connection'}</Button>
  </>;
}

function ConnectedWorkspace({ service, accountService, children }) {
  const [user, setUser] = useState(null);
  const [data, setData] = useState(null);
  const [authNotice, setAuthNotice] = useState('');
  const pendingLogin = useRef(null);
  const [failed, setFailed] = useState(false);
  const [attempt, retry] = useState(0);
  const [providers, setProviders] = useState({ google: false });
  const busy = useRef(false);
  const dataRef = useRef(null);
  const toast = useToast();
  const notify = toast.notify;
  const { items, projects, members, analytics } = data || {};
  const summary = useMemo(() => items && summarize({ items, projects, members, analytics }), [items, projects, members, analytics]);
  const canManage = canManageWorkspace(user, members || []);

  const clearSession = useCallback(() => {
    dataRef.current = emptyWorkspace();
    notify('');
    setUser(null);
    setData(dataRef.current);
  }, [notify]);

  useEffect(() => {
    let stale = false;
    restoreSession(accountService, service, pendingLogin.current).then(session => {
      if (stale) return;
      if (!session && pendingLogin.current) setAuthNotice('StoryOn could not restore the session. Check that the API accepts cookies on this device, then sign in again.');
      pendingLogin.current = null;
      if (!session) return clearSession();
      dataRef.current = session.data;
      setData(session.data);
      setUser(session.user);
    }).catch(() => { if (!stale) setFailed(true); });
    return () => { stale = true; };
  }, [attempt, service, accountService, clearSession]);

  useEffect(() => {
    let active = true;
    accountService.getProviders().then(value => { if (active) setProviders({ google: value?.google === true }); }).catch(() => {});
    return () => { active = false; };
  }, [accountService]);

  async function save(resource, values, id = null, message = '', operation = 'save') {
    if (!user || !dataRef.current) return false;
    if (busy.current) {
      toast.notify('Wait for the current request to finish.');
      return false;
    }
    const adminOnly = resource === 'members' || (operation === 'delete' && ['projects', 'items'].includes(resource));
    if (adminOnly && !canManageWorkspace(user, dataRef.current.members)) {
      Alert.alert('Permission required', 'Only workspace owners and admins can do this.');
      return false;
    }
    busy.current = true;
    try {
      const next = await commitLatest(dataRef, service.commit, { resource, id, values, operation });
      setData(next);
      toast.notify(message || 'Saved.');
      return true;
    } catch (error) {
      if (error.status === 401) clearSession();
      if (error.mutationCommitted) {
        if (error.status !== 401) {
          dataRef.current = null;
          setData(null);
          setFailed(true);
        }
        Alert.alert('Change saved', 'Reload the workspace before continuing.');
        return true;
      }
      Alert.alert('Changes could not be saved', service.preview?.saveError ?? workspaceErrorMessage(error, true));
      return false;
    } finally {
      busy.current = false;
    }
  }

  const loadItemDetails = useCallback(async id => {
    const snapshot = dataRef.current;
    if (!user || !snapshot?.items.some(item => item.id === id)) return;
    let details;
    try { details = await service.itemDetails(id); }
    catch (error) {
      if (error.status === 401 && dataRef.current === snapshot && !busy.current) clearSession();
      throw error;
    }
    if (dataRef.current !== snapshot) throw Error('Workspace changed. Reload this item.');
    dataRef.current = { ...snapshot, items: snapshot.items.map(item => item.id === id ? { ...item, ...details, detailsLoaded: true } : item) };
    setData(dataRef.current);
  }, [service, user, clearSession]);

  function reload() {
    if (busy.current) return;
    dataRef.current = null;
    setData(null);
    setFailed(false);
    retry(value => value + 1);
  }

  if (!data) return <View style={s.center}>{failed
    ? <ConnectionError service={service} onRetry={reload} />
    : <ActivityIndicator accessibilityLabel="Loading workspace" />}</View>;

  async function refresh() {
    if (busy.current) return;
    busy.current = true;
    try {
      const session = await restoreSession(accountService, service);
      if (!session) return clearSession();
      dataRef.current = session.data;
      setData(session.data);
      setUser(session.user);
      toast.notify('Workspace refreshed.');
    } catch {
      toast.notify('Could not refresh. Showing the last loaded workspace.');
    } finally { busy.current = false; }
  }

  async function authenticate(signup, values) {
    if (busy.current) return;
    busy.current = true;
    setAuthNotice('');
    try {
      const account = await accountService.authenticate(signup, values);
      if (!account?.id) throw Error('Invalid account response');
      pendingLogin.current = account.id;
    } finally { busy.current = false; }
    reload();
  }
  async function signOut() {
    if (busy.current) throw Error('Wait for your current change to finish.');
    busy.current = true;
    try { await accountService.signOut(); }
    catch (error) {
      if (error.status !== 401) throw Error('Sign-out failed. Check your connection and try again.');
    } finally { busy.current = false; }
    clearSession();
  }
  const remove = (resource, id) => save(resource, {}, id, 'Removed.', 'delete');
  const googleAvailable = service.remote && !!apiOrigin && providers.google && Platform.OS === 'web';
  const signInGoogle = async () => {
    if (!googleAvailable) throw Error('Google sign-in is not available on this device.');
    await Linking.openURL(apiOrigin.replace(/\/$/, '') + '/api/v1/auth/google/start');
  };
  return <Workspace.Provider key={user?.id || 'signed-out'} value={{ data, summary, save, remove, user, canManage, authenticate, signOut, refresh,
    loadItemDetails, googleAvailable, signInGoogle, authNotice, remote: service.remote,
    preview: service.preview, notify: toast.notify }}>
    {children}
    {user && <Toast message={toast.message} tick={toast.tick} />}
  </Workspace.Provider>;
}
