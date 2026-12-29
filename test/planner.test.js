import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import {
  CATALOG, OPTIONS, WEIGHT_STEPS, exercisesForDate, packPlan, searchOptions,
  suggestExercises, weightStep, withWeightStep, zones
} from '../src/planner.js';
import { draftFor, indexHistory, isComplete, previousEntry, recordSets, summarizeWorkout } from '../src/history.js';
import { syncAction, uploadPayload } from '../src/sync.js';
import { MEDIA } from '../src/media.js';

const monday = '2026-12-28';
const friday = '2027-01-01';
const [press] = OPTIONS;

test('Solo cuentan las series marcadas. Se conserva la posición de las pendientes y las extras', () => {
  const draft = draftFor(press);
  assert.equal(recordSets(draft), null);
  draft[1] = { weight: 17.5, reps: 1, done: true };
  draft[2].weight = 30;
  draft.push({ weight: 12, reps: 8, done: false });
  const entry = { ...recordSets(draft), dateKey: monday };
  assert.deepEqual(entry.sets, [{ index: 1, weight: 17.5, reps: 1 }]);
  assert.equal(isComplete(entry), false);
  assert.deepEqual(draftFor(press, entry), draft);
  const logs = { [press.id]: [entry] };
  assert.equal(indexHistory(logs).lastWeights[press.id], '17.5 kg');
  assert.deepEqual(summarizeWorkout(CATALOG, logs, monday), { setsCount: 1, volume: 18, prs: 0 });
  assert.equal(isComplete(recordSets(draft.map(s => ({ ...s, done: true })))), true);
  assert.equal(recordSets([{ weight: 2, reps: 0, done: true }]), null);
  assert.equal(draftFor(press, null, entry).length, press.defaultSets);
  assert.equal(draftFor(press, null, entry).some(s => s.done), false);
});

test('El historial antiguo sigue completo y las sugerencias de peso no cruzan variantes o fechas', () => {
  const previous = { date: '2026-12-10T12:00:00', sets: [{ weight: 14, reps: 9 }] };
  const history = [previous, { ...previous, dateKey: monday }, { ...previous, dateKey: '2026-12-22', variant: 'B' }];
  assert.equal(previousEntry(history, monday, 'A'), previous);
  assert.equal(isComplete(previous), true);
  assert.deepEqual(draftFor(press, previous), [{ weight: 14, reps: 9, done: true }]);
  assert.equal(draftFor(press, null, previous).length, 4);
});

test('Una sesión anterior conserva la plantilla, el bloque guardado y sus registros sin modificar', () => {
  const logs = { d1_e1: [{ variant: 'B', dateKey: monday, sets: [{ weight: 20, reps: 10 }] }] };
  const snapshot = JSON.stringify(logs);
  const { byDate } = indexHistory(logs);
  const legacy = exercisesForDate(monday, 'A', byDate);
  assert.equal(legacy.length, 6);
  assert.equal(legacy[0].block, 'B');
  assert.equal(JSON.stringify(logs), snapshot);
  assert.equal(exercisesForDate(monday, 'A', new Map(), undefined, true).length, 6);
});

test('El plan editado solo afecta a su fecha y admite quitar el último ejercicio sin borrar series', () => {
  const plan = packPlan([OPTIONS.find(ex => ex.id === 'pushup')]);
  const { byDate } = indexHistory({ d1_e1: [{ dateKey: monday, sets: [{ weight: 25, reps: 10 }] }] });
  assert.deepEqual(packPlan(exercisesForDate(monday, 'B', byDate, plan)), plan);
  assert.deepEqual(exercisesForDate(monday, 'A', byDate, []), []);
  assert.equal(byDate.get(monday).size, 1);
  assert.equal(exercisesForDate('2027-01-04', 'B', byDate)[0].id, press.id);
  assert.equal(syncAction({ dayPlans: { [monday]: plan }, updatedAt: 12 }, null, false, false), 'upload');
});

test('El plan inicial evita empujes y remos redundantes y mantiene el descanso', () => {
  const chest = suggestExercises(monday, 'A', new Map());
  assert.equal(chest.filter(ex => zones(ex, ex.block).includes('Pecho')).reduce((n, ex) => n + ex.defaultSets, 0), 10);
  const back = suggestExercises('2026-12-29', 'B', new Map());
  assert.ok(back.some(ex => ex.id === 'd2_e4'));
  assert.ok(!back.some(ex => ex.id === 'd2_e3'));
  assert.deepEqual(suggestExercises('2027-01-03', 'A', new Map()), []);
});

test('Se cuentan las series directas desde el lunes incluso al cambiar de año, sin contar pendientes o días futuros', () => {
  const saturday = '2027-01-02';
  function plan(count) {
    const sets = Array(10).fill({ weight: 10, reps: 8 });
    const logs = { d4_e2: [
      { dateKey: '2026-12-27', sets }, { dateKey: '2027-01-04', sets },
      { dateKey: '2026-12-31', sets: sets.slice(0, count), pending: sets.slice(count) }
    ] };
    return suggestExercises(saturday, 'A', indexHistory(logs).byDate).map(ex => ex.id);
  }
  assert.ok(plan(9).includes('d6_e1'));
  assert.ok(!plan(10).includes('d6_e1'));
});

test('Se priorizan el curl sentado y los gemelos de pie si no hubo trabajo previo', () => {
  const first = suggestExercises(friday, 'B', new Map());
  assert.equal(first.find(ex => ex.id === 'd5_e1').block, 'A');
  assert.equal(first.find(ex => ex.id === 'd3_e5').block, 'B');
  const { byDate } = indexHistory({ d3_e5: [{ dateKey: '2026-12-30', sets: [{ weight: 40, reps: 12 }] }] });
  assert.ok(suggestExercises(friday, 'B', byDate).some(ex => ex.id === 'd5_e5'));
  assert.deepEqual(packPlan(exercisesForDate(friday, 'B', byDate, packPlan(first))), packPlan(first));
});

test('La búsqueda filtra por zona, material y nombre sin tildes. Pecho y cargas finas empiezan con 1 kg', () => {
  assert.ok(searchOptions('maquina', 'Pecho').length > 1);
  assert.ok(searchOptions('biceps', 'Bíceps').length > 1);
  assert.equal(searchOptions('pecho', 'Gemelos').length, 0);
  assert.ok(searchOptions('barra banca', 'Pecho').some(ex => ex.id === 'bb_press'));
  assert.ok(OPTIONS.every(ex => zones(ex, ex.block).every(Boolean)));
  for (const zone of ['Pecho', 'Hombros', 'Bíceps', 'Tríceps']) {
    assert.ok(searchOptions('', zone).every(ex => weightStep(ex) === 1));
  }
  assert.equal(weightStep(OPTIONS.find(ex => ex.id === 'd3_e2')), 2.5);
});

test('Las cinco opciones de incremento se guardan por ejercicio y variante en todo el catálogo', () => {
  assert.deepEqual(WEIGHT_STEPS, [0.5, 1, 2.5, 5, 10]);
  const initial = { soundEnabled: false, defaultRestSec: 60 };
  let settings = initial;
  for (const ex of OPTIONS) {
    for (const step of WEIGHT_STEPS) {
      assert.equal(weightStep(ex, withWeightStep(settings, ex, step)), step);
    }
    settings = withWeightStep(settings, ex, ex.block === 'A' ? 0.5 : 10);
  }
  const restored = JSON.parse(JSON.stringify(settings));
  assert.equal(Object.keys(restored.weightSteps).length, OPTIONS.length);
  for (const ex of OPTIONS) {
    assert.equal(weightStep(ex, restored), ex.block === 'A' ? 0.5 : 10);
  }
  assert.equal(restored.soundEnabled, false);
  assert.equal(restored.defaultRestSec, 60);
  assert.equal(initial.weightSteps, undefined);
});

test('Los ajustes antiguos o no válidos conservan el incremento original de la máquina', () => {
  for (const ex of OPTIONS) {
    assert.equal(weightStep(ex, {}), weightStep(ex));
    for (const invalid of [null, 0, -1, 3, '5']) {
      assert.equal(weightStep(ex, withWeightStep({}, ex, invalid)), weightStep(ex));
    }
  }
});

test('El incremento elegido sin registrar series se sincroniza también al reconectar', () => {
  const settings = withWeightStep({}, press, 5);
  const local = { settings, logs: {}, updatedAt: 12 };
  assert.equal(syncAction(local, null, false, false), 'upload');
  assert.equal(syncAction(local, null, true, false), 'none');
  assert.deepEqual(uploadPayload(local, {}, true), { settings, updatedAt: 12 });
  assert.deepEqual(uploadPayload({ ...local, logs: { press: [] } }, { settings }, false),
    { settings, updatedAt: 12 });
});

test('Cada recurso CC0 del catálogo está en el paquete local', () => {
  assert.ok(readdirSync('assets/media').every(file => !/\.(mp4|mov|webm)$/i.test(file)));
  for (const [id, variants] of Object.entries(MEDIA)) {
    assert.ok(CATALOG.some(ex => ex.id === id));
    for (const still of Object.values(variants)) {
      const poses = ['plank', 'stationary-bike'].includes(still) ? ['hold'] : ['start', 'end'];
      for (const pose of poses) assert.ok(existsSync(`assets/media/${still}-${pose}.webp`), still);
    }
  }
});

test('Editar un plan no envía mapas vacíos ni vuelve a escribir registros al sincronizar', () => {
  const dayPlans = { [monday]: [] };
  const state = { logs: {}, notes: {}, completedDays: {}, dayPlans, updatedAt: 123 };
  assert.deepEqual(uploadPayload(state, { dayPlans }, true), { dayPlans, updatedAt: 123 });
  const withData = { ...state, notes: { press: 'prueba' }, logs: { press: [{ dateKey: monday }] } };
  assert.deepEqual(uploadPayload(withData, { dayPlans }, false), { dayPlans, updatedAt: 123 });
  assert.deepEqual(uploadPayload(state, { dayPlans, logs: {} }, true), { logs: {}, dayPlans, updatedAt: 123 });
});
