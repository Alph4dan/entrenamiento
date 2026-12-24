import test from 'node:test';
import assert from 'node:assert/strict';
import { getMonthWeeks } from '../src/dates.js';
import { indexHistory, summarizeWorkout } from '../src/history.js';
import { syncAction } from '../src/sync.js';

const today = '2026-12-24';
const logs = {
  press: [
    { date: '2026-12-17T12:00:00', sets: [{ weight: 10, reps: 12 }] },
    { dateKey: today, sets: [{ weight: '12.5', reps: 10 }, { weight: 10, reps: 8 }] }
  ],
  plank: [{ dateKey: today, sets: [{ weight: 0, reps: 30 }] }],
  empty: []
};

test('El calendario usa semanas completas y alterna bloques entre meses', () => {
  const weeks = getMonthWeeks(2026, 11);
  assert.equal(weeks[0].days[0].key, '2026-11-30');
  assert.equal(weeks.at(-1).days[6].key, '2027-01-03');
  assert.deepEqual(weeks.map(w => w.block), ['A', 'B', 'A', 'B', 'A']);
  assert.equal(weeks.flatMap(w => w.days).filter(d => d.inMonth).length, 31);
});

test('El índice admite fechas antiguas y distingue peso corporal e historial vacío', () => {
  const { byDate, lastWeights, exercisesWithHistoryCount } = indexHistory(logs);
  assert.equal(exercisesWithHistoryCount, 2);
  assert.deepEqual(lastWeights, { press: '12.5 kg' });
  assert.equal(byDate.get('2026-12-17').get('press'), logs.press[0]);
  assert.equal(byDate.get(today).size, 2);
});

test('Con registros duplicados se abre el último del día', () => {
  const entries = [...logs.press, { dateKey: today, sets: [{ weight: 8, reps: 4 }] }];
  assert.equal(indexHistory({ press: entries }).byDate.get(today).get('press'), entries[2]);
});

test('El resumen cuenta todas las series del día y solo récords con referencia', () => {
  const routine = [{ id: 'press' }, { id: 'plank' }, { id: 'missing' }];
  assert.deepEqual(summarizeWorkout(routine, logs, today), { volume: 205, setsCount: 3, prs: 1 });
  assert.deepEqual(summarizeWorkout(routine, logs, '2026-12-25'), { volume: 0, setsCount: 0, prs: 0 });
});

test('El arranque compara fechas sin subir datos desde una caché desactualizada', () => {
  const local = { logs, updatedAt: 10 };
  assert.equal(syncAction(local, { updatedAt: 20 }, false, false), 'download');
  assert.equal(syncAction(local, { updatedAt: 10 }, false, false), 'none');
  assert.equal(syncAction(local, { updatedAt: 5 }, true, false), 'none');
  assert.equal(syncAction(local, null, true, false), 'none');
  assert.equal(syncAction(local, { updatedAt: 5 }, false, false), 'upload');
  assert.equal(syncAction(local, null, false, false), 'upload');
});

test('La primera apertura vacía se distingue de un borrado explícito', () => {
  const empty = { updatedAt: 50, logs: {}, notes: {}, completedDays: {} };
  assert.equal(syncAction(empty, null, false, false), 'none');
  assert.equal(syncAction(empty, { updatedAt: 20 }, false, false), 'download');
  assert.equal(syncAction(empty, { updatedAt: 20 }, false, true), 'upload');
});
