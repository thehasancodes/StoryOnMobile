import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Platform, Text, View } from 'react-native';
import * as Linking from 'expo-linking';
import { useToday } from './hooks';
import { withoutClosedDetails, loadDetails, commitLatest, configureWorkspace, restoreSession, workspaceErrorMessage } from './session';
import { canManageWorkspace } from '../services/api/account';
import { summarize } from './model';
import { ui as s } from '../styles/ui';
import { Button } from '../components/common/Controls';
import Toast from '../components/common/Toast';
import { emptyWorkspace, mergeItemDetails } from '../services/api/remoteWorkspace';

const apiOrigin = process.env.EXPO_PUBLIC_API_ORIGIN?.trim();
const configured = configureWorkspace(apiOrigin, typeof __DEV__ !== 'undefined' && __DEV__);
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
  const [refreshing, setRefreshing] = useState(false);
  const busy = useRef(false);
  const reading = useRef(null);
  const recovery = useRef(null);
  const cancelRead = useCallback(() => {
    reading.current?.abort();
    reading.current = null;
    setRefreshing(false);
  }, []);
  const dataRef = useRef(null);
  const requests = useRef(new Map());
  const owners = useRef(new Map());
  const sessionId = data?.session;
  const retainDetails = useCallback(id => {
    if (!sessionId || dataRef.current?.session !== sessionId) return;
    const counts = owners.current;
    counts.set(id, (counts.get(id) || 0) + 1);
    return () => {
      if (dataRef.current?.session !== sessionId || !counts.has(id)) return;
      if (counts.get(id) > 1) {
        counts.set(id, counts.get(id) - 1);
        return;
      }
      counts.delete(id);
      requests.current.get(id)?.controller.abort();
      requests.current.delete(id);
      const next = withoutClosedDetails(dataRef.current, counts);
      if (next !== dataRef.current) {
        dataRef.current = next;
        setData(next);
      }
    };
  }, [sessionId]);
  const toast = useRef(null);
  const notify = useCallback(message => toast.current?.(message), []);
  const { items, projects, members, analytics } = data || {};
  const today = useToday();
  const summary = useMemo(() => items && summarize({ items, projects, members, analytics }, today), [items, projects, members, analytics, today]);
  const canManage = useMemo(() => canManageWorkspace(user, members || []), [user, members]);

  const discardRequests = useCallback(() => {
    reading.current?.abort();
    reading.current = null;
    recovery.current = null;
    for (const request of requests.current.values()) request.controller.abort();
    requests.current.clear();
    owners.current.clear();
    dataRef.current = null;
  }, []);
  useEffect(() => discardRequests, [discardRequests]);

  const clearSession = useCallback(() => {
    discardRequests();
    setRefreshing(false);
    dataRef.current = emptyWorkspace();
    notify('');
    setUser(null);
    setData(dataRef.current);
  }, [notify, discardRequests]);

  useEffect(() => {
    const controller = new AbortController();
    restoreSession(accountService, service, pendingLogin.current, controller.signal).then(session => {
      if (controller.signal.aborted) return;
      if (!session && pendingLogin.current) setAuthNotice('StoryOn could not restore the session. Check that the API accepts cookies on this device, then sign in again.');
      pendingLogin.current = null;
      if (!session) return clearSession();
      session.data.session = Symbol();
      dataRef.current = session.data;
      setData(session.data);
      setUser(session.user);
    }).catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [attempt, service, accountService, clearSession]);

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    let active = true;
    accountService.getProviders().then(value => { if (active) setProviders({ google: value?.google === true }); }).catch(() => {});
    return () => { active = false; };
  }, [accountService]);

  async function save(resource, values, id = null, message = '', operation = 'save') {
    if (!user || !dataRef.current?.session || data?.session !== dataRef.current.session) return false;
    if (busy.current) {
      notify('Wait for the current request to finish.');
      return false;
    }
    if (recovery.current) {
      Alert.alert('Refresh needed', 'Reload the saved change before making another edit.', [
        { text: 'Cancel' }, { text: 'Refresh', onPress: () => refresh() },
      ]);
      return false;
    }
    const adminOnly = resource === 'members' || (operation === 'delete' && ['projects', 'items'].includes(resource));
    if (adminOnly && !canManageWorkspace(user, dataRef.current.members)) {
      Alert.alert('Permission required', 'Only workspace owners and admins can do this.');
      return false;
    }
    cancelRead();
    const session = dataRef.current.session;
    busy.current = true;
    try {
      const next = await commitLatest(dataRef, service.commit, { resource, id, values, operation });
      if (!next) return false;
      if (resource === 'items' && id) dataRef.current = withoutClosedDetails(next, owners.current);
      setData(dataRef.current);
      notify(message || 'Saved.');
      return true;
    } catch (error) {
      if (dataRef.current?.session !== session) return false;
      if ([401, 403].includes(error.status) || (error.mutationCommitted && resource === 'members' && id === user.id)) {
        clearSession();
        return false;
      }
      if (error.mutationCommitted) {
        recovery.current = error.change;
        Alert.alert('Change saved', 'The latest data could not load. Refresh before editing again.', [
          { text: 'Later' }, { text: 'Refresh', onPress: () => refresh() },
        ]);
        return true;
      }
      Alert.alert(error.outcomeUnknown ? 'Save not confirmed' : 'Changes could not be saved', workspaceErrorMessage(error, true));
      return false;
    } finally {
      busy.current = false;
    }
  }

  const loadItemDetails = useCallback(async id => {
    if (!sessionId || sessionId !== dataRef.current?.session) return;
    try {
      const next = await loadDetails(dataRef, requests.current, service, id);
      if (next && dataRef.current?.session === sessionId) setData(dataRef.current);
    } catch (error) {
      if ([401, 403].includes(error.status) && dataRef.current?.session === sessionId) clearSession();
      throw error;
    }
  }, [service, sessionId, clearSession]);

  const refresh = useCallback(async (title = 'Home', automatic = false) => {
    if (busy.current || !sessionId || sessionId !== dataRef.current?.session || (automatic && reading.current)) return;
    const pending = recovery.current;
    if (pending && automatic) return;
    cancelRead();
    const controller = new AbortController();
    reading.current = controller;
    if (!automatic) setRefreshing(true);
    try {
      const patch = pending
        ? await service.reconcile(dataRef.current, pending, controller.signal)
        : await service.refreshScreen(title, automatic, controller.signal);
      if (controller.signal.aborted || !patch) return;
      const current = dataRef.current;
      if (patch.items) patch.items = mergeItemDetails(patch.items, current.items, pending?.id);
      const next = { ...current, ...patch };
      dataRef.current = pending?.resource === 'items' ? withoutClosedDetails(next, owners.current) : next;
      recovery.current = null;
      setData(dataRef.current);
      if (!automatic) notify('Refreshed.');
    } catch (error) {
      if (controller.signal.aborted) return;
      if ([401, 403].includes(error.status)) return clearSession();
      notify('Could not refresh. Showing the last loaded workspace.');
    } finally {
      if (reading.current === controller) {
        reading.current = null;
        setRefreshing(false);
      }
    }
  }, [sessionId, service, clearSession, notify, cancelRead]);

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

  async function authenticate(signup, values) {
    if (busy.current || dataRef.current?.session) return false;
    busy.current = true;
    setAuthNotice('');
    try {
      const account = await accountService.authenticate(signup, values);
      if (typeof account?.id !== 'string' || !account.id.trim()) throw Object.assign(Error('Invalid account response'), { outcomeUnknown: signup });
      if (signup) return true;
      pendingLogin.current = account.id;
    } finally { busy.current = false; }
    reload();
    return true;
  }
  async function signOut() {
    if (!sessionId || sessionId !== dataRef.current?.session) return;
    if (busy.current) throw Error('Wait for your current change to finish.');
    busy.current = true;
    cancelRead();
    try { await accountService.signOut(); }
    catch (error) {
      if (error.status === 403) {
        setAuthNotice('Local session cleared. Server sign-out could not be confirmed.');
        return clearSession();
      }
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
  return <Workspace.Provider key={user?.id || 'signed-out'} value={{ data, today, summary, save, remove, user, canManage, authenticate, signOut, refresh,
    loadItemDetails, retainDetails, googleAvailable, signInGoogle, authNotice, remote: service.remote,
    refreshing, notify }}>
    {children}
    {user && <Toast ref={toast} />}
  </Workspace.Provider>;
}
