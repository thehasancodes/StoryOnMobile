// Read the reference at invocation time so a retained save callback cannot overwrite newer data.
export async function commitLatest(dataRef, commit, change) {
  const next = await commit(dataRef.current, change);
  dataRef.current = next;
  return next;
}
