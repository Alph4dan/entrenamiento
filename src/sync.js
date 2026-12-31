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
  if (!edited && !local.restoreFields?.length && !hasSavedData(local)) return remoteTime > 0 ? 'download' : 'none';
  // La caché puede estar vacía o desactualizada. Esperar al servidor antes de subir.
  return fromCache ? 'none' : 'upload';
}

// Acumular las ediciones rápidas sin reenviar el historial de los demás ejercicios.
export function queueChanges(pending, current, changes) {
  const next = { ...pending };
  for (const [section, values] of Object.entries(changes)) {
    if (section === 'settings' || !Object.keys(values).length) {
      next[section] = values;
      continue;
    }
    const changed = { ...pending[section] };
    for (const [key, value] of Object.entries(values)) {
      if (value !== current[section]?.[key]) changed[key] = value;
    }
    if (Object.keys(changed).length) next[section] = changed;
  }
  return next;
}

// Tras conectar solo se envían los campos editados. En la primera subida
// un mapa vacío con merge borraría ese campo en Firestore.
export function uploadPayload(current, pending, full) {
  const { restoreFields = [], ...data } = current;
  const payload = full ? data : { ...pending, updatedAt: current.updatedAt };
  if (full) {
    for (const key of ['dayPlans', 'logs', 'notes', 'completedDays', 'settings']) {
      if (!(key in pending) && !Object.keys(payload[key] || {}).length) delete payload[key];
    }
  }
  for (const key of restoreFields) payload[key] = current[key];
  return payload;
}

// Al restaurar una copia parcial, solo las secciones importadas se sustituyen
// enteras. Las ediciones pendientes de otras secciones siguen siendo parciales.
export function uploadOptions(payload, restoreFields) {
  if (!restoreFields?.length) return { merge: true };
  const mergeFields = Object.keys(payload).flatMap(key => {
    if (key === 'updatedAt' || restoreFields.includes(key)) return [key];
    return Object.keys(payload[key]).map(id => `${key}.${id}`);
  });
  return { mergeFields };
}
