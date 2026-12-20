import { request } from './api.js';
import { endpoints } from './endpoints.js';
import { validateWorkspace } from './workspaceSchema.js';

export function endpointPath(name, params = {}, query = {}) {
  const endpoint = Object.hasOwn(endpoints, name) && endpoints[name];
  if (!endpoint) throw Error('Unknown API operation');
  const path = endpoint.path.replace(/:([A-Za-z]+)/g, (_, key) => {
    if (params[key] === undefined || params[key] === null || String(params[key]) === '') throw Error('Missing API parameter: ' + key);
    if (['.', '..'].includes(String(params[key]))) throw Error('Invalid API parameter: ' + key);
    return encodeURIComponent(String(params[key]));
  });
  const search = Object.entries(query).filter(([, value]) => value !== undefined && value !== null)
    .map(([key, value]) => encodeURIComponent(key) + '=' + encodeURIComponent(String(value))).join('&');
  return path + (search ? '?' + search : '');
}

export function createBackendClient({ origin, getHeaders = async () => ({}) }) {
  if (!/^https?:\/\/[^/]+/.test(origin || '')) throw Error('Configure an API origin before enabling the backend');
  return {
    async call(name, { params = {}, query = {}, body = undefined, signal = undefined, idempotencyKey = '' } = {}) {
      const path = endpointPath(name, params, query);
      const headers = { ...await getHeaders(), ...(idempotencyKey && { 'Idempotency-Key': idempotencyKey }) };
      return request(origin, path, { method: endpoints[name].method, body, headers, signal });
    },
  };
}

export function createRemoteWorkspaceService(api, workspaceId) {
  let sequence = 0;
  const session = Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
  function snapshot(response) {
    return validateWorkspace(response?.data, { remote: true });
  }
  return {
    remote: true,
    async loadWorkspace() { return snapshot(await api.call('workspaceSnapshot', { params: { workspaceId } })); },
    async commit(data, change) {
      const clientMutationId = session + '-' + ++sequence;
      return snapshot(await api.call('workspaceChange', { params: { workspaceId }, idempotencyKey: clientMutationId,
        body: { ...change, expectedRevision: data.revision, clientMutationId } }));
    },
  };
}
