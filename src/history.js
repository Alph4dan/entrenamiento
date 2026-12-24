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
