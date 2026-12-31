import { getEntryDateKey } from './dates.js';
import { analyzeHistory, historyPatch, isComplete, summarizeWorkout } from './history.js';
import { CATALOG, packPlan } from './planner.js';

// Al desmarcar, Firestore necesita un valor explícito para retirar la marca del día.
function updateCompletion(data, patch, day) {
  const { logs, completedDays, dayPlans } = { ...data, ...patch };
  const { date } = day;
  const plan = dayPlans[date];
  const complete = plan?.length && plan.every(({ id }) =>
    isComplete(analyzeHistory(logs[id]).days.get(date)?.entry)
  );
  if (complete && !completedDays[date]) {
    const summary = { ...day, ...summarizeWorkout(CATALOG, logs, date) };
    return { ...patch, completedDays: { ...completedDays, [date]: summary } };
  }
  if (!complete && completedDays[date]) {
    return { ...patch, completedDays: { ...completedDays, [date]: false } };
  }
  return patch;
}

export function changePlan(data, day, exercises) {
  const dayPlans = { ...data.dayPlans, [day.date]: packPlan(exercises) };
  return updateCompletion(data, { dayPlans }, day);
}

export function saveSeries(data, day, exercises, exercise, recorded) {
  const { logs, completedDays, dayPlans } = data;
  const { date, week } = day;
  const { id, block } = exercise;
  const entries = logs[id] || [];
  // Las copias antiguas pueden incluir varios registros del mismo día.
  const original = analyzeHistory(entries).days.get(date)?.entry;
  let updated;
  if (recorded) {
    const entry = {
      ...original, id: original?.id || Date.now().toString(),
      date: `${date}T12:00:00`, dateKey: date, week, variant: block, ...recorded
    };
    updated = original ? entries.map(item => item === original ? entry : item) : [...entries, entry];
  } else {
    updated = entries.filter(item => item !== original);
  }
  const patch = historyPatch(CATALOG, logs, completedDays, id, updated, date);
  if (!dayPlans[date]) patch.dayPlans = { ...dayPlans, [date]: packPlan(exercises) };
  return updateCompletion(data, patch, day);
}

export function deleteEntry(data, id, entry) {
  const date = getEntryDateKey(entry);
  const remaining = data.logs[id].filter(item => item !== entry);
  const patch = historyPatch(CATALOG, data.logs, data.completedDays, id, remaining, date);
  if (!data.completedDays[date]) return patch;
  return updateCompletion(data, patch, { date });
}
