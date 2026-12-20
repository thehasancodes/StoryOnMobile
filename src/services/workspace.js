import AsyncStorage from '@react-native-async-storage/async-storage';
import { demoWorkspace } from '../data';
import { applyChange } from '../model';

// Replace these two methods when server auth and the resource mappings are available.
// This device-only workspace contains demo data. Never put credentials in this store.
const key = 'guildboard:demo:v1';

export async function loadWorkspace() {
  const raw = await AsyncStorage.getItem(key);
  if (raw === null) {
    const seed = demoWorkspace();
    await AsyncStorage.setItem(key, JSON.stringify(seed));
    return seed;
  }
  const data = JSON.parse(raw);
  if (!data?.settings?.name) throw Error('Invalid workspace');
  for (const [name, sample] of Object.entries(demoWorkspace())) {
    if (!(name in data) || (Array.isArray(sample) && !Array.isArray(data[name]))) throw Error('Invalid workspace');
  }
  return data;
}

export async function commit(data, change) {
  const next = applyChange(data, change);
  await AsyncStorage.setItem(key, JSON.stringify(next));
  return next;
}
