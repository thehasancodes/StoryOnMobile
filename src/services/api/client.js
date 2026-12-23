import { endpoints } from './endpoints.js';

// StoryOn returns plain resources/arrays, not a { data } envelope.
export async function request(origin, path, { method = 'GET', body = undefined, headers = {}, signal = undefined } = {}) {
  if (!origin || !path.startsWith('/') || path.startsWith('//')) throw Error('Missing API configuration');
  const response = await fetch(origin.replace(/\/$/, '') + '/api/v1' + path, {
    method, signal, credentials: 'include',
    headers: { Accept: 'application/json', ...(body !== undefined && { 'Content-Type': 'application/json' }), ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (response.status === 204) return null;
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    throw Object.assign(Error(typeof payload?.error === 'string' ? payload.error : 'Workspace request failed'), {
      status: response.status, code: payload?.error?.code, requestId: payload?.error?.request_id,
    });
  }
  if (payload === null || typeof payload !== 'object') throw Object.assign(Error('Invalid server response'), { status: response.status });
  return payload;
}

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
  const url = new URL(origin);
  if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password || url.search || url.hash || url.pathname !== '/') throw Error('Configure an API origin without a path or credentials');
  return {
    async call(name, { params = {}, query = {}, body = undefined, signal = undefined, idempotencyKey = '' } = {}) {
      const path = endpointPath(name, params, query);
      const headers = { ...await getHeaders(), ...(idempotencyKey && { 'Idempotency-Key': idempotencyKey }) };
      return request(url.origin, path, { method: endpoints[name].method, body, headers, signal });
    },
  };
}
