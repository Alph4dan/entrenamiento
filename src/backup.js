import { getEntryDateKey, parseDateKey, toDateKey } from './dates.js';
import { WEIGHT_STEPS } from './planner.js';

function isMap(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function validDate(key) {
  return typeof key === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(key) && toDateKey(parseDateKey(key)) === key;
}

function validNumber(value) {
  return (typeof value === 'number' || (typeof value === 'string' && value.trim() !== '')) &&
    Number.isFinite(Number(value)) && Number(value) >= 0;
}

function validEntry(entry) {
  if (!isMap(entry) || !validDate(getEntryDateKey(entry)) || !Array.isArray(entry.sets)) return false;
  if (entry.variant != null && !['A', 'B'].includes(entry.variant)) return false;
  const pending = entry.pending ?? [];
  if (!Array.isArray(pending)) return false;
  const count = entry.sets.length + pending.length;
  if (entry.plannedSets != null && entry.plannedSets !== count) return false;
  const positions = new Set();
  for (const row of [...entry.sets, ...pending]) {
    if (!isMap(row) || !validNumber(row.weight) || !validNumber(row.reps)) return false;
    if (row.index == null) continue;
    if (!Number.isInteger(row.index) || row.index < 0 || row.index >= count || positions.has(row.index)) return false;
    positions.add(row.index);
  }
  return positions.size === count || (!positions.size && !pending.length);
}

const validators = {
  logs: entries => Array.isArray(entries) && entries.every(validEntry),
  notes: note => typeof note === 'string',
  dayPlans: (items, date) => validDate(date) && Array.isArray(items) &&
    items.every(item => isMap(item) && typeof item.id === 'string' && ['A', 'B'].includes(item.block)) &&
    new Set(items.map(item => item.id)).size === items.length,
  completedDays: (day, date) => validDate(date) && (isMap(day) || typeof day === 'boolean')
};

// Validar todas las secciones antes de modificar el almacenamiento local o la nube.
// Una copia parcial conserva las secciones que no incluya.
export function backupPatch(parsed, settings) {
  if (!isMap(parsed)) return null;
  const patch = {};
  for (const [key, validate] of Object.entries(validators)) {
    if (!(key in parsed)) continue;
    const section = parsed[key];
    if (!isMap(section) || !Object.entries(section).every(([id, value]) => validate(value, id))) return null;
    patch[key] = section;
  }
  if ('settings' in parsed) {
    const next = parsed.settings;
    if (!isMap(next) ||
        ('defaultRestSec' in next && !(Number.isSafeInteger(next.defaultRestSec) && next.defaultRestSec > 0)) ||
        ('soundEnabled' in next && typeof next.soundEnabled !== 'boolean') ||
        ('weightSteps' in next && (!isMap(next.weightSteps) ||
          !Object.values(next.weightSteps).every(step => WEIGHT_STEPS.includes(step))))) return null;
    patch.settings = { ...settings, ...next };
  }
  return Object.keys(patch).length ? patch : null;
}
