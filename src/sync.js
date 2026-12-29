function hasSavedData(state) {
  if (!state) return false;
  return (
    Object.values(state.logs || {}).some((arr) => Array.isArray(arr) && arr.length > 0) ||
    Object.values(state.notes || {}).some((v) => Boolean(v)) ||
    Object.keys(state.completedDays || {}).length > 0 ||
    Object.keys(state.dayPlans || {}).length > 0 ||
    Object.keys(state.settings?.weightSteps || {}).length > 0
  );
}

// Una instalación antigua puede tener una marca de tiempo reciente sin entrenamientos.
export function syncAction(local, remote, fromCache, edited) {
  const remoteTime = Number(remote?.updatedAt) || 0;
  if (remoteTime > local.updatedAt) return 'download';
  if (remote && remoteTime === local.updatedAt) return 'none';
  if (!edited && !hasSavedData(local)) return remoteTime > 0 ? 'download' : 'none';
  // La caché puede estar vacía o desactualizada. Esperar al servidor antes de subir.
  return fromCache ? 'none' : 'upload';
}

// Tras conectar solo se envían los campos editados. En la primera subida
// un mapa vacío con merge borraría ese campo en Firestore.
export function uploadPayload(current, pending, full) {
  if (!full) return { ...pending, updatedAt: current.updatedAt };
  const payload = { ...current };
  for (const key of ['dayPlans', 'logs', 'notes', 'completedDays']) {
    if (!(key in pending) && !Object.keys(payload[key] || {}).length) delete payload[key];
  }
  return payload;
}
