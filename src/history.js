import { getEntryDateKey } from './dates.js';

export function maxWeight(entry) {
  return entry.sets.reduce((max, set) => Math.max(max, Number(set.weight) || 0), 0);
}

// Cada edición sustituye solo el array del ejercicio afectado. El resto puede
// reutilizar su orden, sus máximos y sus totales sin volver a recorrer las series.
const historyCache = new WeakMap();
const emptyHistory = [];

export function analyzeHistory(entries = emptyHistory) {
  const cached = historyCache.get(entries);
  if (cached) return cached;

  const ordered = [...entries].sort((a, b) => {
    const left = getEntryDateKey(a);
    const right = getEntryDateKey(b);
    return left === right ? 0 : left < right ? -1 : 1;
  });
  const days = new Map();
  const best = new Map();
  const dailyMax = new Map();
  let personalBest = 0;
  for (const entry of ordered) {
    const date = getEntryDateKey(entry);
    if (!date) continue;
    let day = days.get(date);
    if (!day) {
      // Los duplicados del mismo día no sirven de referencia entre sí.
      for (const [variant, weight] of dailyMax) {
        best.set(variant, Math.max(best.get(variant) ?? -1, weight));
      }
      dailyMax.clear();
      day = { volume: 0, setsCount: 0, prs: 0 };
      days.set(date, day);
    }
    day.entry = entry;
    const variant = entry.variant || '';
    const prior = Math.max(best.get(variant) ?? -1, best.get('') ?? -1);
    for (const set of entry.sets) {
      const weight = Number(set.weight) || 0;
      day.volume += weight * (Number(set.reps) || 0);
      day.setsCount++;
      dailyMax.set(variant, Math.max(dailyMax.get(variant) ?? 0, weight));
      if (prior >= 0 && weight > prior) day.prs = 1;
      personalBest = Math.max(personalBest, weight);
    }
  }
  const analysis = { days, newestFirst: ordered.reverse(), personalBest };
  historyCache.set(entries, analysis);
  return analysis;
}

// Cada fecha apunta al último registro de cada ejercicio, incluso en copias antiguas.
export function indexHistory(logs) {
  const byDate = new Map();
  const lastWeights = {};
  let exercisesWithHistoryCount = 0;
  for (const [id, entries] of Object.entries(logs)) {
    if (!entries?.length) continue;
    exercisesWithHistoryCount++;
    const { days, newestFirst } = analyzeHistory(entries);
    const weight = maxWeight(newestFirst[0]);
    if (weight > 0) lastWeights[id] = `${weight} kg`;
    for (const [date, day] of days) {
      if (!byDate.has(date)) byDate.set(date, new Map());
      byDate.get(date).set(id, day.entry);
    }
  }
  return { byDate, lastWeights, exercisesWithHistoryCount };
}

export function summarizeWorkout(exercises, logs, date) {
  let volume = 0;
  let setsCount = 0;
  let prs = 0;
  for (const { id } of exercises) {
    const day = analyzeHistory(logs[id]).days.get(date);
    if (!day) continue;
    volume += day.volume;
    setsCount += day.setsCount;
    prs += day.prs;
  }
  return { volume: Math.round(volume), setsCount, prs };
}

// Editar una fecha pasada también puede cambiar los récords de días posteriores.
export function historyPatch(exercises, logs, completedDays, id, entries, date) {
  // Un array vacío sustituye al último registro también en Firestore con merge.
  const patch = { logs: { ...logs, [id]: entries } };
  const before = analyzeHistory(logs[id]).days;
  const after = analyzeHistory(entries).days;
  function refresh(key) {
    if (!completedDays[key]) return;
    patch.completedDays ??= { ...completedDays };
    patch.completedDays[key] = {
      ...completedDays[key], ...summarizeWorkout(exercises, patch.logs, key)
    };
  }
  refresh(date);
  for (const [key, day] of after) {
    if (key > date && day.prs !== before.get(key)?.prs) refresh(key);
  }
  return patch;
}

export function isComplete(entry) {
  return Boolean(entry?.sets.length && entry.sets.length >= (entry.plannedSets || entry.sets.length));
}

export function previousEntry(history, date, block) {
  return analyzeHistory(history).newestFirst.find(entry => {
    const day = getEntryDateKey(entry);
    return day && day < date && (!entry.variant || entry.variant === block);
  }) || null;
}

// Solo las series marcadas entran en sets, que es lo que leen los gráficos,
// el historial, los resúmenes y las versiones anteriores de la aplicación.
export function recordSets(rows) {
  const sets = [];
  const pending = [];
  for (const [index, row] of rows.entries()) {
    const weight = Number(row.weight);
    const reps = Number(row.reps);
    if (!Number.isFinite(weight) || weight < 0 || !Number.isInteger(reps) || reps < 0 || (row.done && !reps)) return null;
    (row.done ? sets : pending).push({ index, weight, reps });
  }
  if (!sets.length) return null;
  return { sets, pending, plannedSets: rows.length };
}

export function draftFor(ex, current, previous) {
  const count = current?.plannedSets || current?.sets.length ||
    (previous?.sets || []).reduce((n, set, i) => Math.max(n, (set.index ?? i) + 1), ex.defaultSets);
  const draft = Array.from({ length: count }, () => ({
    weight: ex['variant' + ex.block].defaultWeight, reps: ex.defaultReps, done: false
  }));
  function apply(sets, done) {
    sets?.forEach(({ weight, reps, index }, i) => {
      const pos = index ?? i;
      if (pos >= 0 && pos < count) draft[pos] = { weight, reps, done };
    });
  }
  apply(previous?.sets, false);
  apply(current?.pending, false);
  apply(current?.sets, true);
  return draft;
}
