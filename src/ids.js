// Deterministic collision handling also works when multiple writes share a millisecond.
export function uniqueId(rows, prefix = '', now = Date.now()) {
  const base = prefix + String(now);
  let id = base;
  let suffix = 1;
  const used = new Set(rows.map(row => String(row.id)));
  while (used.has(id)) id = base + '-' + suffix++;
  return id;
}
