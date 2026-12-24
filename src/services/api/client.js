import { endpoints } from './endpoints.js';

// StoryOn returns plain resources/arrays, not a { data } envelope.
export async function request(origin, path, { method = 'GET', body = undefined, headers = {}, signal = undefined } = {}) {
  if (!origin || !path.startsWith('/') || path.startsWith('//')) throw Error('Missing API configuration');
  const response = await fetch(origin.replace(/\/$/, '') + '/api/v1' + path, {
    method, signal,
    // Registration also returns Set-Cookie. Only accept a session after sign-in.
    credentials: path.split('?')[0] === endpoints.postAuthRegister.path ? 'omit' : 'include',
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

// A timed-out write has an unknown outcome. Its owner must not replay it.
async function timedRequest(origin, path, { signal, ...options }) {
  const controller = new AbortController();
  const cancel = () => controller.abort();
  if (signal?.aborted) cancel();
  signal?.addEventListener('abort', cancel);
  const timer = setTimeout(cancel, 30000);
  try {
    return await request(origin, path, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', cancel);
  }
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

export function createBackendClient({ origin, development = false, getHeaders = async () => ({}) }) {
  const url = new URL(origin);
  const host = url.hostname.toLowerCase().replace(/\.$/, '');
  const placeholder = /(^|\.)(example|invalid|test|localhost|example\.(com|net|org))$/.test(host);
  if (!development && (url.protocol !== 'https:' || placeholder)) throw Error('Configure a deployed HTTPS API origin');
  if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password || url.search || url.hash || url.pathname !== '/') throw Error('Configure an API origin without a path or credentials');
  return {
    async call(name, { params = {}, query = {}, body = undefined, signal = undefined, idempotencyKey = '' } = {}) {
      const path = endpointPath(name, params, query);
      const headers = { ...await getHeaders(), ...(idempotencyKey && { 'Idempotency-Key': idempotencyKey }) };
      const { method } = endpoints[name];
      try {
        return await timedRequest(url.origin, path, { method, body, headers, signal });
      } catch (error) {
        // A missing reply is not proof the server rejected a write.
        if (method !== 'GET' && (!error.status || error.status < 400 || error.status >= 500 || error.status === 408)) {
          error.outcomeUnknown = true;
        }
        throw error;
      }
    },
  };
}
