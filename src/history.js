import { getEntryDateKey } from './dates.js';

export function maxWeight(entry) {
  return entry.sets.reduce((max, set) => Math.max(max, Number(set.weight) || 0), 0);
}

// Cada fecha apunta al último registro de cada ejercicio, incluso en copias antiguas.
export function indexHistory(logs) {
  const byDate = new Map();
  const lastWeights = {};
  let exercisesWithHistoryCount = 0;
  for (const [id, entries] of Object.entries(logs)) {
    if (!entries?.length) continue;
    exercisesWithHistoryCount++;
    const weight = maxWeight(entries[entries.length - 1]);
    if (weight > 0) lastWeights[id] = `${weight} kg`;
    for (const entry of entries) {
      const date = getEntryDateKey(entry);
      if (!date) continue;
      if (!byDate.has(date)) byDate.set(date, new Map());
      byDate.get(date).set(id, entry);
    }
  }
  return { byDate, lastWeights, exercisesWithHistoryCount };
}

export function summarizeWorkout(exercises, logs, date) {
  let volume = 0;
  let setsCount = 0;
  let prs = 0;
  for (const exercise of exercises) {
    let previousMax = -1;
    let currentMax = -1;
    for (const entry of logs[exercise.id] || []) {
      if (getEntryDateKey(entry) !== date) {
        previousMax = Math.max(previousMax, maxWeight(entry));
        continue;
      }
      for (const set of entry.sets) {
        const weight = Number(set.weight) || 0;
        currentMax = Math.max(currentMax, weight);
        volume += weight * (Number(set.reps) || 0);
        setsCount++;
      }
    }
    if (previousMax >= 0 && currentMax > previousMax) prs++;
  }
  return { volume: Math.round(volume), setsCount, prs };
}

export function isComplete(entry) {
  return Boolean(entry?.sets.length && entry.sets.length >= (entry.plannedSets || entry.sets.length));
}

export function previousEntry(history, date, block) {
  return (history || []).reduce((last, entry) => {
    const day = getEntryDateKey(entry);
    if (!day || day >= date || (entry.variant && entry.variant !== block)) return last;
    return !last || day >= getEntryDateKey(last) ? entry : last;
  }, null);
}

// Solo las series marcadas entran en sets, que es lo que leen los gráficos,
// el historial, los resúmenes y las versiones anteriores de la aplicación.
export function recordSets(rows) {
  const sets = [];
  const pending = [];
  rows.forEach(({ weight, reps, done }, index) => {
    (done ? sets : pending).push({ index, weight, reps });
  });
  if (!sets.length || sets.some(s => s.weight < 0 || s.reps <= 0)) return null;
  return { sets, pending, plannedSets: rows.length };
}

export function draftFor(ex, current, previous) {
  const count = current?.plannedSets || current?.sets.length ||
    Math.max(ex.defaultSets, previous?.sets.length || 0);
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
