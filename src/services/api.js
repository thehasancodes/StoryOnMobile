// Transport for the /api/v1 envelopes in APPLICATION_SPEC §9. The demo makes no requests.
// Pass a trusted API origin, session headers and AbortSignal from the future session adapter.
export async function request(origin, path, { method = 'GET', body = undefined, headers = {}, signal = undefined } = {}) {
  if (!origin || !path.startsWith('/')) throw Error('Missing API configuration');
  const response = await fetch(origin.replace(/\/$/, '') + '/api/v1' + path, {
    method, signal, headers: { Accept: 'application/json', 'Content-Type': 'application/json', ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (response.status === 204) return { data: null };
  const payload = await response.json().catch(() => null);
  if (!response.ok || !payload || !Object.hasOwn(payload, 'data')) {
    throw Object.assign(Error('Workspace request failed'), {
      status: response.status, code: payload?.error?.code, requestId: payload?.error?.request_id,
    });
  }
  return payload; // Keep pagination metadata alongside the resource.
}
