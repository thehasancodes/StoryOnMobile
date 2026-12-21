import { request } from './api.js';
import { endpoints } from './endpoints.js';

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
      return request(origin, path, { method: endpoints[name].method, body, headers, signal });
    },
  };
}
