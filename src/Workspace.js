import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Platform, Text, View } from 'react-native';
import * as Linking from 'expo-linking';
import { useToast } from './hooks';
import * as localService from './services/workspace';
import { commitLatest } from './services/workspaceMutations';
import { workspaceErrorMessage } from './services/workspaceErrors';
import { createAccountService, previewAccountService, previewUser } from './services/account';
import { summarize } from './model';
import { ui as s } from './styles/ui';
import { Button } from './components/Controls';
import Toast from './components/Toast';
import { createBackendClient } from './services/backend';
import { createRemoteWorkspace, emptyWorkspace } from './services/remoteWorkspace';

const apiOrigin = process.env.EXPO_PUBLIC_API_ORIGIN;
const api = apiOrigin ? createBackendClient({ origin: apiOrigin }) : null;
const defaultService = api ? createRemoteWorkspace(api) : localService;
const defaultAccount = api ? createAccountService(api) : previewAccountService;

const Workspace = createContext(null);
export const useWorkspace = () => useContext(Workspace);

export function WorkspaceProvider({ children, service = defaultService, accountService = defaultAccount }) {
  const [user, setUser] = useState(service.remote ? null : previewUser);
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);
  const [attempt, retry] = useState(0);
  const [providers, setProviders] = useState({ google: false });
  const busy = useRef(false);
  const dataRef = useRef(null);
  const toast = useToast();
  const { items, projects, members } = data || {};
  const summary = useMemo(() => items && summarize({ items, projects, members }), [items, projects, members]);

  useEffect(() => {
    let stale = false;
    async function load() {
      if (service.remote) {
        try {
          const current = await accountService.getCurrentUser();
          if (!stale) setUser(current);
        } catch (error) {
          if (error.status !== 401) throw error;
          if (!stale) setUser(null);
          return emptyWorkspace();
        }
      }
      return service.loadWorkspace();
    }
    load().then(result => { if (!stale) { dataRef.current = result; setData(result); } })
      .catch(() => { if (!stale) setFailed(true); });
    return () => { stale = true; };
  }, [attempt, service, accountService]);

  useEffect(() => {
    if (!service.remote) return;
    let active = true;
    accountService.getProviders().then(value => { if (active) setProviders(value); }).catch(() => {});
    return () => { active = false; };
  }, [service, accountService, attempt]);

  // Wait for storage before dismissing forms or updating counters. Block double taps.
  async function save(resource, values, id = null, message = '', operation = 'save') {
    if (busy.current) {
      toast.notify('Still saving the previous change. Try again shortly.');
      return false;
    }
    busy.current = true;
    try {
      const next = await commitLatest(dataRef, service.commit, { resource, id, values, operation });
      setData(next);
      if (message) toast.notify(service.remote ? 'Saved.' : message);
      return true;
    } catch (error) {
      if (error.status === 401 && service.remote) {
        setUser(null); dataRef.current = emptyWorkspace(); setData(dataRef.current);
      } else if (error.mutationCommitted) {
        setData(null); setFailed(true);
        Alert.alert('Saved; refresh needed', 'Your change was saved. Reload the workspace before continuing.');
        return true;
      }
      Alert.alert('Changes could not be saved', workspaceErrorMessage(error, service.remote));
      return false;
    } finally {
      busy.current = false;
    }
  }

  const loadItemDetails = useCallback(async id => {
    if (!service.remote) return;
    const snapshot = dataRef.current;
    let details;
    try { details = await service.itemDetails(id); }
    catch (error) {
      if (error.status === 401) { setUser(null); dataRef.current = emptyWorkspace(); setData(dataRef.current); }
      throw error;
    }
    if (dataRef.current !== snapshot) throw Error('Workspace changed. Reload this item.');
    dataRef.current = { ...snapshot, items: snapshot.items.map(item => item.id === id ? { ...item, ...details } : item) };
    setData(dataRef.current);
  }, [service]);

  if (!data) return <View style={s.center}>{failed ? <>
    <Text style={s.error}>Could not load StoryOn. Check your connection and try again.</Text>
    <Button onPress={() => { setFailed(false); retry(attempt + 1); }}>Try again</Button>
  </> : <ActivityIndicator accessibilityLabel="Loading workspace" />}</View>;

  const authenticate = async (signup, values) => {
    const current = await accountService.authenticate(signup, values);
    if (service.remote) {
      setData(null); setFailed(false); retry(value => value + 1);
    }
    setUser(current);
  };
  const signOut = async () => {
    if (busy.current) throw Error('Wait for your current change to finish.');
    await accountService.signOut(); setUser(null);
    if (service.remote) { dataRef.current = emptyWorkspace(); setData(dataRef.current); }
  };
  const remove = (resource, id) => save(resource, {}, id, service.remote ? 'Removed.' : 'Removed on this device.', 'delete');
  const googleAvailable = !!apiOrigin && service.remote && providers.google && Platform.OS === 'web';
  const signInGoogle = async () => {
    if (!googleAvailable) throw Error('Google sign-in is not available on this device.');
    await Linking.openURL(apiOrigin.replace(/\/$/, '') + '/api/v1/auth/google/start');
  };
  return <Workspace.Provider value={{ data, summary, save, remove, user, authenticate, signOut, loadItemDetails, googleAvailable, signInGoogle, remote: service.remote, notify: toast.notify }}>
    {children}
    <Toast message={toast.message} tick={toast.tick} />
  </Workspace.Provider>;
}
