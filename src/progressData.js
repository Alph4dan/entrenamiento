import { getEntryDateKey } from './dates.js';
import { analyzeHistory } from './history.js';

// Un punto por fecha y variante. Las copias antiguas pueden traer varios
// registros de una sesión o no identificar la máquina utilizada.
export function progressByBlock(history) {
  const blocks = new Map();
  for (const entry of analyzeHistory(history).newestFirst) {
    const date = getEntryDateKey(entry);
    if (!date || !entry.sets.length) continue;
    const block = entry.variant || '';
    if (!blocks.has(block)) blocks.set(block, { sessions: [], best: { weight: 0, volume: 0, reps: 0 } });
    const { sessions, best } = blocks.get(block);
    let point = sessions[sessions.length - 1];
    if (point?.date !== date) {
      point = { date, weight: 0, volume: 0, reps: 0, sets: [] };
      sessions.push(point);
    }
    for (const set of entry.sets) {
      const weight = Number(set.weight) || 0;
      const reps = Number(set.reps) || 0;
      point.weight = Math.max(point.weight, weight);
      point.reps += reps;
      point.volume += weight * reps;
      point.sets.push(set);
    }
    point.volume = Number(point.volume.toFixed(2));
    best.weight = Math.max(best.weight, point.weight);
    best.reps = Math.max(best.reps, point.reps);
    best.volume = Math.max(best.volume, point.volume);
  }
  return blocks;
}

export function changeSince(value, previous) {
  if (previous == null) return null;
  const delta = Number((value - previous).toFixed(2));
  const percent = previous > 0 ? Number((delta * 100 / previous).toFixed(1)) : null;
  return { delta, percent };
}

// Entre cuatro y cinco referencias con intervalos legibles, incluso sin variación.
export function chartTicks(values, minimumStep) {
  const low = Math.min(...values);
  const high = Math.max(...values);
  const rough = Math.max((high - low) / 4, minimumStep);
  const scale = 10 ** Math.floor(Math.log10(rough));
  for (const factor of [1, 2, 2.5, 5, 10, 20]) {
    const step = factor * scale;
    if (step < rough || (minimumStep === 1 && !Number.isInteger(step))) continue;
    const first = Math.max(0, Math.floor(low / step) - (high - low < step ? 1 : 0));
    const intervals = Math.max(3, Math.ceil(high / step) - first);
    if (intervals <= 4) return Array.from({ length: intervals + 1 }, (_, i) => (first + i) * step);
  }
}
