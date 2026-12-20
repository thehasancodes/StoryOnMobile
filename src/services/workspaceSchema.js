export const workspaceVersion = 4;

const legacyCollections = [
  'projects', 'members', 'items', 'pages', 'cycles', 'modules', 'releases',
  'milestones', 'initiatives', 'roles', 'integrations', 'notifications', 'audit',
  'fields', 'recurring', 'automations', 'desk', 'teamspaces', 'views', 'logs',
];
const historyCollections = ['itemEvents', 'transfers'];
const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value);

// Validate container shape before migration or rendering. Record-level validation belongs to mutations.
export function validateWorkspace(data, { remote = false } = {}) {
  const version = data?.schemaVersion ?? 1;
  if (![1, 2, 3, workspaceVersion].includes(version)) throw Error('Unsupported workspace version');
  const invalid = () => { throw Error('Invalid workspace snapshot'); };
  if (!isRecord(data?.settings) || typeof data.settings.name !== 'string' || !data.settings.name.trim()) invalid();
  if (!Object.hasOwn(data, 'timer') || (data.timer !== null && !isRecord(data.timer))) invalid();
  if (legacyCollections.some(name => !Array.isArray(data[name]))) invalid();
  for (const name of historyCollections) {
    if ((version === workspaceVersion || Object.hasOwn(data, name)) && !Array.isArray(data[name])) invalid();
  }
  if (remote && (version !== workspaceVersion || !Number.isSafeInteger(data.revision) || data.revision < 0)) invalid();
  return data;
}
