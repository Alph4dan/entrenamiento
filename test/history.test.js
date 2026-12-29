import test from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzeHistory, draftFor, historyPatch, indexHistory, previousEntry, recordSets, summarizeWorkout
} from '../src/history.js';
import { backupPatch } from '../src/backup.js';
import { queueChanges, syncAction, uploadOptions, uploadPayload } from '../src/sync.js';

const routine = [{ id: 'press' }, { id: 'row' }];
const entry = (day, weight, variant = 'A') => ({
  dateKey: `2026-12-${String(day).padStart(2, '0')}`,
  variant, sets: [{ weight, reps: 10 }]
});

test('El récord histórico y el último peso se calculan por fecha aunque se registren fuera de orden', () => {
  const oldest = entry(1, 100);
  const recent = Array.from({ length: 11 }, (_, i) => entry(i + 2, i + 10));
  const history = Object.freeze([...recent, oldest]);
  const result = analyzeHistory(history);
  assert.equal(result.personalBest, 100);
  assert.equal(result.newestFirst[0], recent.at(-1));
  assert.equal(previousEntry(history, '2026-12-10', 'A'), recent[7]);
  assert.equal(indexHistory({ press: history }).lastWeights.press, '20 kg');
  assert.equal(analyzeHistory(history), result);
  assert.notEqual(analyzeHistory([...history, entry(14, 110)]), result);
});

test('Los récords diarios solo comparan con sesiones anteriores de la misma variante', () => {
  const press = [entry(12, 12), entry(11, 100, 'B'), entry(13, 30), entry(10, 10)];
  const summary = day => summarizeWorkout(routine, { press }, '2026-12-' + day);
  assert.equal(summary(10).prs, 0);
  assert.equal(summary(11).prs, 0);
  assert.equal(summary(12).prs, 1);
  assert.equal(summary(13).prs, 1);
});

test('Dos registros antiguos del mismo día suman volumen y no cuentan como récord entre sí', () => {
  const press = [entry(12, 10), entry(12, 15)];
  assert.deepEqual(summarizeWorkout(routine, { press }, press[0].dateKey), { volume: 250, setsCount: 2, prs: 0 });
  assert.equal(previousEntry(press, '2026-12-13', 'A'), press[1]);
});

test('Editar y eliminar una sesión actualiza el volumen y los récords posteriores sin alterar otras fechas', () => {
  const first = entry(10, 20);
  const second = entry(11, 15);
  const row = entry(12, 40);
  const logs = { press: [first, second], row: [row] };
  const completed = Object.fromEntries([first, second, row].map(({ dateKey }) =>
    [dateKey, { title: 'Entreno', ...summarizeWorkout(routine, logs, dateKey) }]));
  const changed = historyPatch(routine, logs, completed, 'press', [entry(10, 12), second], first.dateKey);
  assert.equal(changed.completedDays[first.dateKey].volume, 120);
  assert.equal(changed.completedDays[second.dateKey].prs, 1);
  assert.equal(changed.completedDays[row.dateKey], completed[row.dateKey]);
  const removed = historyPatch(routine, changed.logs, changed.completedDays, 'press', [second], first.dateKey);
  assert.deepEqual(removed.completedDays[first.dateKey], { title: 'Entreno', volume: 0, setsCount: 0, prs: 0 });
  assert.equal(removed.completedDays[second.dateKey].prs, 0);
  assert.deepEqual(logs.press, [first, second]);
});

test('Los cambios rápidos solo envían los ejercicios editados y el borrado del último registro', () => {
  const current = { logs: { press: [entry(10, 20)], row: [entry(11, 10)], other: [entry(1, 10)] } };
  const first = historyPatch(routine, current.logs, {}, 'press', [], '2026-12-10');
  const pending = queueChanges({}, current, first);
  const second = { logs: { ...first.logs, row: [entry(11, 30)] } };
  const merged = queueChanges(pending, first, second);
  assert.deepEqual(merged, { logs: { press: [], row: second.logs.row } });
  assert.deepEqual(uploadPayload({ ...second, updatedAt: 20 }, merged, false), { ...merged, updatedAt: 20 });
  assert.deepEqual(queueChanges(merged, second, { logs: {} }), { logs: {} });
});

test('Una copia incompleta o con tipos incorrectos no puede sustituir datos válidos', () => {
  const valid = entry(10, 10);
  for (const bad of [null, [], {}, { logs: [] }, { logs: { press: [{}] } }, { notes: { press: {} } },
    { dayPlans: { '2026-12-10': [null] } }, { settings: { defaultRestSec: -1 } },
    { completedDays: { '2026-02-31': true } }]) {
    assert.equal(backupPatch(bad, {}), null);
  }
  for (const patch of [{ sets: [null] }, { sets: [{ weight: 'abc', reps: 8 }] },
    { dateKey: 123 }, { plannedSets: 99999 }, { pending: {} }, { variant: 'C' }]) {
    assert.equal(backupPatch({ logs: { press: [valid, { ...valid, ...patch }] }, notes: {} }, {}), null);
  }
});

test('La restauración admite registros antiguos, copias parciales y series pendientes', () => {
  const legacy = { date: '2026-12-11T12:00:00', sets: [{ weight: '12.5', reps: 10 }] };
  const partial = { ...entry(12, 15), ...recordSets([
    { weight: 5, reps: 0, done: false }, { weight: 2.5, reps: 10, done: true }
  ]) };
  const logs = { press: [legacy, partial] };
  assert.deepEqual(backupPatch({ logs }, {}), { logs });
  assert.deepEqual(backupPatch({ settings: { soundEnabled: false } }, { defaultRestSec: 90 }),
    { settings: { defaultRestSec: 90, soundEnabled: false } });
});

test('El registro rechaza repeticiones fraccionarias y cargas no finitas', () => {
  for (const patch of [{ weight: NaN }, { weight: Infinity }, { reps: 0.5 }, { reps: -1 }, { reps: NaN }]) {
    assert.equal(recordSets([{ weight: 10, reps: 10, done: true, ...patch }]), null);
  }
  assert.equal(recordSets([{ weight: 0, reps: 1, done: true }]).sets.length, 1);
});

test('Una serie extra marcada en solitario se recupera en su posición al repetir el ejercicio', () => {
  const ex = { defaultSets: 3, block: 'A', variantA: { defaultWeight: 10 }, defaultReps: 8 };
  const draft = draftFor(ex, null, { sets: [{ index: 4, weight: 15, reps: 12 }] });
  assert.equal(draft.length, 5);
  assert.deepEqual(draft[4], { weight: 15, reps: 12, done: false });
});

test('Una restauración sin conexión conserva los borrados al recargar y respeta otros campos pendientes', () => {
  const local = { updatedAt: 50, logs: {}, notes: {}, restoreFields: ['logs'] };
  assert.equal(syncAction(local, { updatedAt: 40 }, true, false), 'none');
  assert.equal(syncAction(local, { updatedAt: 40 }, false, false), 'upload');
  assert.deepEqual(uploadPayload(local, {}, true), { updatedAt: 50, logs: {} });
  const partial = uploadPayload(local, { notes: { press: 'posición 2' } }, false);
  assert.deepEqual(partial, { notes: { press: 'posición 2' }, updatedAt: 50, logs: {} });
  assert.deepEqual(uploadOptions(partial, local.restoreFields), { mergeFields: ['notes.press', 'updatedAt', 'logs'] });
  assert.deepEqual(uploadOptions(partial, []), { merge: true });
});
