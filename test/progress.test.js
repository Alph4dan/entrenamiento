import test from 'node:test';
import assert from 'node:assert/strict';
import { changeSince, chartTicks, progressByBlock } from '../src/progressData.js';

function session(dateKey, weight, reps, variant = 'A') {
  return { dateKey, variant, sets: [{ weight, reps }] };
}

test('El gráfico suma las series marcadas por fecha y separa las máquinas A y B', () => {
  const history = [
    { ...session('2026-12-10', 15, 8), pending: [{ weight: 150, reps: 12 }] },
    session('2026-12-10', 60, 10, 'B'),
    session('2026-12-03', 12.5, 10),
    session('2026-12-10', '17.5', '7'),
    { date: '2026-11-25T12:00:00', sets: [{ weight: 22.5, reps: 6 }] }
  ];
  const blocks = progressByBlock(history);
  assert.deepEqual(blocks.get('A').sessions, [
    { date: '2026-12-10', sets: [...history[3].sets, ...history[0].sets], weight: 17.5, reps: 15, volume: 242.5 },
    { date: '2026-12-03', sets: history[2].sets, weight: 12.5, reps: 10, volume: 125 }
  ]);
  assert.deepEqual(blocks.get('B').best, { weight: 60, reps: 10, volume: 600 });
  assert.equal(blocks.get('').sessions[0].date, '2026-11-25');
});

test('Cada métrica conserva su propio récord incluso fuera de la ventana visible', () => {
  const history = Array.from({ length: 12 }, (_, i) =>
    session('2026-12-' + String(i + 1).padStart(2, '0'), i === 0 ? 50 : 25, i === 0 ? 1 : i + 2));
  assert.deepEqual(progressByBlock(history).get('A').best, { weight: 50, volume: 325, reps: 13 });
});

test('Las diferencias respetan las cargas decimales y evitan comparar con una base inexistente o dividir por cero', () => {
  assert.deepEqual(changeSince(57.5, 55), { delta: 2.5, percent: 4.5 });
  assert.deepEqual(changeSince(12.1, 12.6), { delta: -0.5, percent: -4 });
  assert.deepEqual(changeSince(22, 22), { delta: 0, percent: 0 });
  assert.deepEqual(changeSince(5, 0), { delta: 5, percent: null });
  assert.equal(changeSince(12, undefined), null);
});

test('El eje cubre valores únicos, cargas de medio kilo, grandes volúmenes y repeticiones enteras', () => {
  for (const values of [[0], [1], [10, 10], [5.5, 6], [42.5, 57.5], [2, 11], [2100.5, 22252]]) {
    const ticks = chartTicks(values, 0.5);
    assert.ok(ticks.length >= 4 && ticks.length <= 5);
    assert.ok(ticks[0] >= 0 && ticks[0] <= Math.min(...values));
    assert.ok(ticks.at(-1) >= Math.max(...values));
    assert.ok(ticks.every((value, i) => i === 0 || value > ticks[i - 1]));
    assert.ok(chartTicks(values, 1).every(Number.isInteger));
  }
});

test('Los ejercicios sin carga tienen repeticiones y los registros sin series no inventan puntos', () => {
  assert.equal(progressByBlock().size, 0);
  assert.equal(progressByBlock([{ dateKey: '2026-12-11', sets: [] }]).size, 0);
  assert.deepEqual(progressByBlock([session('2026-12-11', 0, 20)]).get('A').best,
    { weight: 0, volume: 0, reps: 20 });
});
