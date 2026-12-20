import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Text, View } from 'react-native';
import { useToast } from './hooks';
import { loadWorkspace, commit } from './services/workspace';
import { summarize } from './model';
import { ui as s } from './styles/ui';
import { Button } from './components/Controls';
import Toast from './components/Toast';

const Workspace = createContext(null);
export const useWorkspace = () => useContext(Workspace);

export function WorkspaceProvider({ children }) {
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);
  const [attempt, retry] = useState(0);
  const busy = useRef(false);
  const toast = useToast();
  const { items, projects, members } = data || {};
  const summary = useMemo(() => items && summarize({ items, projects, members }), [items, projects, members]);

  useEffect(() => {
    let stale = false;
    loadWorkspace().then(result => { if (!stale) setData(result); })
      .catch(() => { if (!stale) setFailed(true); });
    return () => { stale = true; };
  }, [attempt]);

  // Wait for storage before dismissing forms or updating counters. Block double taps.
  async function save(resource, values, id = null, message = '') {
    if (busy.current) {
      toast.notify('Still saving the previous change. Try again shortly.');
      return false;
    }
    busy.current = true;
    try {
      setData(await commit(data, { resource, id, values }));
      if (message) toast.notify(message);
      return true;
    } catch {
      Alert.alert('Changes could not be saved', 'Check device storage and try again.');
      return false;
    } finally {
      busy.current = false;
    }
  }

  if (!data) return <View style={s.center}>{failed ? <>
    <Text style={s.error}>Could not open the saved guild on this device.</Text>
    <Button onPress={() => { setFailed(false); retry(attempt + 1); }}>Try again</Button>
  </> : <ActivityIndicator accessibilityLabel="Loading workspace" />}</View>;

  return <Workspace.Provider value={{ data, summary, save, notify: toast.notify }}>
    {children}
    <Toast message={toast.message} tick={toast.tick} />
  </Workspace.Provider>;
}
