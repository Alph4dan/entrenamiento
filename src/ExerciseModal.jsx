import React, { useState } from 'react';
import { AlertTriangle, Dumbbell, Plus, RotateCcw, XIcon } from './icons';
import { ExerciseDiagram } from './ExerciseDiagram';
import { HistoryList } from './Progress';
import { ProgressChart } from './ProgressChart';
import { SetRow } from './SetRow';
import { draftFor, previousEntry, recordSets } from './history';
import { WEIGHT_STEPS } from './planner';

const MODAL_TABS = [
  { id: 'sets', label: 'Series' },
  { id: 'cue', label: 'Técnica' },
  { id: 'history', label: 'Historial' }
];

export function ExerciseModal({
  exercise, entry, history, date, step, note,
  onStepChange, onNoteChange, onSave, onDelete, onClose
}) {
  const { block } = exercise;
  const { name: variantName, optionalWeight } = exercise['variant' + block];
  const [modalTab, setModalTab] = useState('sets');
  const [draftSets, setDraftSets] = useState(() =>
    draftFor(exercise, entry, previousEntry(history, date, block))
  );
  const completedSets = draftSets.filter(s => s.done).length;
  const [error, setError] = useState('');

  function applyRows(next) {
    const hasDone = next.some(row => row.done);
    if (hasDone) {
      const recorded = recordSets(next);
      if (!recorded) {
        setError('Revisa las repeticiones. Cada serie marcada necesita al menos una repetición entera.');
        return;
      }
      onSave(recorded);
    } else if (completedSets) {
      onSave(null);
    }
    setError('');
    setDraftSets(next);
  }

  function updateSet(index, field, value) {
    if (draftSets[index][field] === value) return;
    const next = draftSets.slice();
    next[index] = { ...next[index], [field]: value };
    applyRows(next);
  }

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-end sm:items-center justify-center"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg max-h-[92vh] nova-sheet border-t sm:border rounded-t-3xl sm:rounded-3xl flex flex-col overflow-hidden"
      >
        <div className="pt-2.5 sm:hidden flex justify-center">
          <span className="w-10 h-1 rounded-full bg-white/20" />
        </div>
        <div className="px-4 py-3.5 border-b border-white/10 flex items-start justify-between gap-3">
          <div>
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-blue-300">
              Bloque {block} · {exercise.muscle}
            </span>
            <h2 className="text-base font-extrabold leading-snug mt-0.5 text-white">
              {variantName}
            </h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Cerrar ejercicio"
            className="p-2 rounded-full bg-white/[0.07] hover:bg-white/[0.12] border border-white/10 text-slate-300 shrink-0 transition-colors"
          >
            <XIcon className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          <ExerciseDiagram
            type={exercise.diagram}
            exerciseId={exercise.id}
            variant={block}
            label={variantName}
          />

          <div className="grid grid-cols-3 gap-1 nova-inset p-1 rounded-xl">
            {MODAL_TABS.map((t) => (
              <button
                key={t.id}
                onClick={() => setModalTab(t.id)}
                className={`py-2 rounded-lg text-xs font-extrabold transition-all ${
                  modalTab === t.id ? 'nova-btn-primary' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {modalTab === 'sets' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2 tabular-nums">
                <div className="shrink-0 pl-1">
                  <span className="block text-[10px] font-semibold text-slate-400">Objetivo</span>
                  <strong className="block text-xs text-slate-100">{exercise.setsRange}</strong>
                </div>
                <div role="group" aria-label="Incremento de peso en kg"
                  className="flex flex-1 max-w-[17rem] items-center rounded-xl bg-white/[0.04] px-1">
                  {WEIGHT_STEPS.map(value => (
                    <button
                      key={value}
                      aria-pressed={value === step}
                      onClick={() => {
                        if (value !== step) onStepChange(value);
                      }}
                      className="group flex-1 py-1.5 rounded-lg text-xs font-bold focus-visible:outline-blue-400"
                    >
                      <span className={`block rounded-lg leading-7 transition-colors ${
                        value === step
                          ? 'bg-blue-500/20 text-blue-200 ring-1 ring-inset ring-blue-400/40'
                          : 'text-slate-400 group-hover:text-white group-active:bg-white/10'
                      }`}>
                        ±{String(value).replace('.', ',')}
                      </span>
                    </button>
                  ))}
                  <span className="px-1 text-[10px] font-semibold text-slate-400">kg</span>
                </div>
              </div>

              {optionalWeight && (
                <p className="text-xs text-blue-200">
                  {exercise.id === 'bench_abs'
                    ? 'Anota solo los kilos del disco o la mancuerna que sujetas. Si no usas peso, deja 0 kg.'
                    : 'Anota solo el peso que añades. Si no usas peso, deja 0 kg.'}
                </p>
              )}
              <div role="status" className={`text-xs font-semibold ${error ? 'text-amber-300' : 'text-slate-300'}`}>
                {error || (completedSets
                  ? `${completedSets}/${draftSets.length} series guardadas`
                  : 'Marca cada serie con ✓ para guardarla al instante.')}
              </div>
              <div className="grid grid-cols-[22px_1fr_1fr_36px] gap-1 px-1 text-[10px] font-extrabold uppercase tracking-wider">
                <span className="text-slate-500 text-center">#</span>
                <span className="text-blue-300 flex items-center justify-center gap-1">
                  {optionalWeight ? 'Peso extra (kg)' : <><Dumbbell className="w-3 h-3" /> Peso (kg)</>}
                </span>
                <span className="text-sky-300 flex items-center justify-center gap-1">
                  <RotateCcw className="w-3 h-3" /> REPS
                </span>
                <span className="text-slate-500 text-center">OK</span>
              </div>

              {draftSets.map((row, index) => (
                <SetRow key={index} row={row} index={index} step={step} onChange={updateSet}
                  optionalWeight={optionalWeight} />
              ))}

              <button
                onClick={() => applyRows([...draftSets, { ...draftSets[draftSets.length - 1], done: false }])}
                className="w-full py-2.5 rounded-xl nova-inset border-dashed border-white/15 hover:border-white/25 text-xs font-bold text-slate-300 flex items-center justify-center gap-1.5 transition-colors"
              >
                <Plus className="w-4 h-4" />
                Añadir serie
              </button>

              {draftSets.length > exercise.defaultSets && !draftSets[draftSets.length - 1].done && (
                <button onClick={() => applyRows(draftSets.slice(0, -1))} className="w-full text-xs text-slate-400 py-2">Quitar última serie extra</button>
              )}
            </div>
          )}

          {modalTab === 'cue' && (
            <div className="space-y-3">
              {exercise.kneeNote && (
                <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-400/30">
                  <p className="text-[11px] font-bold uppercase text-amber-300 flex items-center gap-1.5 mb-1">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    Ajuste rodilla derecha
                  </p>
                  <p className="text-xs text-amber-100 leading-relaxed">{exercise.kneeNote}</p>
                </div>
              )}

              <div className="rounded-2xl nova-inset p-3.5 space-y-2.5 text-xs leading-relaxed">
                <div>
                  <span className="font-bold text-blue-300">Clave técnica: </span>
                  <span className="text-slate-200">{exercise.cue}</span>
                </div>
                <div>
                  <span className="font-bold text-slate-100">Preparación: </span>
                  <span className="text-slate-400">{exercise.prep}</span>
                </div>
                <div>
                  <span className="font-bold text-slate-100">Ejecución: </span>
                  <span className="text-slate-400">{exercise.exec}</span>
                </div>
                <div>
                  <span className="font-bold text-amber-300">Error común: </span>
                  <span className="text-slate-400">{exercise.mistake}</span>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                  Notas personales (auto-guardado)
                </label>
                <textarea
                  rows={3}
                  value={note || ''}
                  onChange={e => onNoteChange(e.target.value)}
                  placeholder="Ej: Asiento altura 4, agarre neutro, pies altos..."
                  className="w-full rounded-xl nova-inset p-3 text-xs text-slate-200 focus:outline-none focus:border-blue-400"
                />
              </div>
            </div>
          )}

          {modalTab === 'history' && (
            <div className="space-y-3">
              <ProgressChart exercise={exercise} preferredBlock={block} history={history} />
              <HistoryList
                entries={history}
                exId={exercise.id}
                onDelete={(id, removed) => {
                  onDelete(id, removed);
                  if (removed === entry) onClose();
                }}
                emptyText="Aún no hay series guardadas en este ejercicio."
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
