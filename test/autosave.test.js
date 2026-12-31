import test from 'node:test';
import assert from 'node:assert/strict';
import { backupPatch } from '../src/backup.js';
import { draftFor, isComplete, recordSets, summarizeWorkout } from '../src/history.js';
import { CATALOG, OPTIONS, packPlan, searchOptions } from '../src/planner.js';
import { progressByBlock } from '../src/progressData.js';
import { queueChanges, uploadPayload } from '../src/sync.js';
import { changePlan, deleteEntry, saveSeries } from '../src/workout.js';

const day = { date: '2026-12-31', dayId: 4, title: 'Hombro + Core', week: 5, block: 'A' };
const empty = { logs: {}, dayPlans: {}, completedDays: {} };
const [abs] = searchOptions('abdominales banco inclinado', 'Core');
const [press] = OPTIONS;

test('Los abdominales en banco se eligen por nombre o material y admiten peso extra desde cero', () => {
  assert.deepEqual(searchOptions('disco banco', 'Core'), [abs]);
  assert.deepEqual(searchOptions('abdominales en banco inclinado con peso', ''), [abs]);
  assert.equal(abs.variantA.optionalWeight, true);
  assert.ok(draftFor(abs).every(row => row.weight === 0));
  const machine = OPTIONS.find(ex => ex.id === 'd3_e6' && ex.block === 'A');
  assert.ok(!machine.variantA.optionalWeight);
});

test('Cada tick guarda una sola entrada y las series sin lastre solo aportan repeticiones', () => {
  const rows = draftFor(abs);
  rows[1] = { weight: 5, reps: 10, done: true };
  const first = { ...empty, ...saveSeries(empty, day, [abs], abs, recordSets(rows)) };
  assert.deepEqual(first.dayPlans[day.date], packPlan([abs]));
  const [original] = first.logs[abs.id];
  assert.equal(isComplete(original), false);
  assert.equal(original.sets.length, 1);
  assert.deepEqual(draftFor(abs, JSON.parse(JSON.stringify(original))), rows);
  rows[0] = { weight: 0, reps: 15, done: true };
  rows[1].weight = 7.5;
  const second = { ...first, ...saveSeries(first, day, [abs], abs, recordSets(rows)) };
  assert.equal(second.logs[abs.id].length, 1);
  assert.equal(second.logs[abs.id][0].id, original.id);
  assert.equal(original.sets[0].weight, 5);
  assert.deepEqual(summarizeWorkout(CATALOG, second.logs, day.date), { volume: 75, setsCount: 2, prs: 0 });
  assert.equal(progressByBlock(second.logs[abs.id]).get('A').sessions[0].reps, 25);
  assert.deepEqual(backupPatch(second, {}), second);
  assert.equal(second.completedDays[day.date], undefined);
});

test('El día se completa con el último ejercicio y se reabre al desmarcar, editar el plan o borrar', () => {
  const plan = [press, abs];
  const full = ex => recordSets(draftFor(ex).map(row => ({ ...row, done: true })));
  const first = { ...empty, ...saveSeries(empty, day, plan, press, full(press)) };
  assert.equal(first.completedDays[day.date], undefined);
  const done = { ...first, ...saveSeries(first, day, plan, abs, full(abs)) };
  const summary = { ...day, ...summarizeWorkout(CATALOG, done.logs, day.date) };
  assert.deepEqual(done.completedDays[day.date], summary);
  const rows = draftFor(abs, done.logs[abs.id][0]);
  rows[1].done = false;
  const patch = saveSeries(done, day, plan, abs, recordSets(rows));
  assert.equal(patch.completedDays[day.date], false);
  assert.equal(patch.logs[abs.id][0].sets.length, 2);
  const partial = { ...done, ...patch };
  const undo = saveSeries(partial, day, plan, abs, null);
  const pending = queueChanges(queueChanges({}, done, patch), partial, undo);
  assert.deepEqual(uploadPayload({ updatedAt: 1 }, pending, false), {
    updatedAt: 1, logs: { [abs.id]: [] }, completedDays: { [day.date]: false }
  });
  assert.deepEqual(backupPatch({ ...partial, ...undo }, {}), { ...partial, ...undo });
  assert.equal(deleteEntry(done, press.id, done.logs[press.id][0]).completedDays[day.date], false);
  assert.equal(changePlan(done, day, []).completedDays[day.date], false);
  assert.equal(changePlan(first, day, [press]).completedDays[day.date].setsCount, press.defaultSets);
});

test('Desmarcar la última serie conserva otras fechas y los duplicados antiguos', () => {
  const previous = { dateKey: '2026-12-30', sets: [{ weight: 4, reps: 9 }] };
  const older = { dateKey: day.date, sets: [{ weight: 1, reps: 10 }] };
  const current = { dateKey: day.date, sets: [{ weight: 2, reps: 12 }] };
  const data = { ...empty, logs: { [abs.id]: [previous, older, current] } };
  const patch = saveSeries(data, day, [abs], abs, null);
  assert.deepEqual(patch.logs[abs.id], [previous, older]);
});
