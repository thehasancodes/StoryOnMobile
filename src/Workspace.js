import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Text, View } from 'react-native';
import { useToast } from './hooks';
import * as localService from './services/workspace';
import { commitLatest } from './services/workspaceMutations';
import { workspaceErrorMessage } from './services/workspaceErrors';
import { summarize } from './model';
import { ui as s } from './styles/ui';
import { Button } from './components/Controls';
import Toast from './components/Toast';

const Workspace = createContext(null);
export const useWorkspace = () => useContext(Workspace);

export function WorkspaceProvider({ children, service = localService }) {
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);
  const [attempt, retry] = useState(0);
  const busy = useRef(false);
  const dataRef = useRef(null);
  const toast = useToast();
  const { items, projects, members } = data || {};
  const summary = useMemo(() => items && summarize({ items, projects, members }), [items, projects, members]);

  useEffect(() => {
    let stale = false;
    service.loadWorkspace().then(result => { if (!stale) { dataRef.current = result; setData(result); } })
      .catch(() => { if (!stale) setFailed(true); });
    return () => { stale = true; };
  }, [attempt, service]);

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
      if (message) toast.notify(message);
      return true;
    } catch (error) {
      Alert.alert('Changes could not be saved', workspaceErrorMessage(error, service.remote));
      return false;
    } finally {
      busy.current = false;
    }
  }

  if (!data) return <View style={s.center}>{failed ? <>
    <Text style={s.error}>Could not open the saved guild on this device.</Text>
    <Button onPress={() => { setFailed(false); retry(attempt + 1); }}>Try again</Button>
  </> : <ActivityIndicator accessibilityLabel="Loading workspace" />}</View>;

  const remove = (resource, id) => save(resource, {}, id, 'Removed on this device.', 'delete');
  return <Workspace.Provider value={{ data, summary, save, remove, notify: toast.notify }}>
    {children}
    <Toast message={toast.message} tick={toast.tick} />
  </Workspace.Provider>;
}
