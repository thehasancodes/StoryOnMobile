// StoryOn returns plain resources/arrays, not a { data } envelope.
// This helper is dormant until a backend client is explicitly injected.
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
