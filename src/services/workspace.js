import AsyncStorage from '@react-native-async-storage/async-storage';
import { demoWorkspace } from '../data';
import { createWorkspaceStorage } from './workspaceStorage';

// Replace these two methods when server auth and the resource mappings are available.
// This device-only workspace contains demo data. Never put credentials in this store.
export const { loadWorkspace, commit } = createWorkspaceStorage(AsyncStorage, demoWorkspace);
export const remote = false;
