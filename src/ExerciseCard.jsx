import React, { memo } from 'react';
import { ArrowLeftRight, Check, ChevronRight } from './icons';
import { ExerciseDiagram } from './ExerciseDiagram';
import { isComplete, maxWeight, previousEntry } from './history';
import { choose } from './planner';

export const ExerciseCard = memo(function ExerciseCard({
  ex,
  idx,
  date,
  history,
  entry,
  onChange,
  onOpen,
  onEditPlan,
  aboveFold = false,
  deferRender = false
}) {
  const { block: blk } = ex;
  const variant = blk === 'A' ? ex.variantA : ex.variantB;
  const complete = isComplete(entry);
  const last = entry || previousEntry(history, date, blk);
  const weight = last && maxWeight(last);
  const lastW = !last
    ? variant.ref
    : variant.optionalWeight
    ? weight
      ? `+${weight} kg extra`
      : 'Sin peso extra'
    : `${weight} kg`;
  const otherBlock = blk === 'A' ? 'B' : 'A';

  return (
    <article
      className={`rounded-2xl transition-all duration-200 overflow-hidden ${
        complete ? 'nova-card-done' : 'nova-card hover:border-white/20'
      } ${deferRender ? 'deferred-card' : ''}`}
    >
      <div className="p-3.5 flex gap-3.5 items-center">
        <button
          type="button"
          onClick={() => onOpen(ex)}
          aria-label={`Abrir ${variant.name}`}
          className="w-20 h-20 shrink-0 relative group rounded-2xl"
        >
          <div
            className={`w-full h-full transition-transform duration-200 group-active:scale-95 ${
              complete ? 'rounded-2xl ring-2 ring-[#22c55e]/75' : ''
            }`}
          >
            <ExerciseDiagram
              type={ex.diagram}
              exerciseId={ex.id}
              variant={blk}
              label=""
              mini
              eager={aboveFold}
              priority={idx === 0}
            />
          </div>
          {complete && (
            <span
              aria-hidden="true"
              className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-[#22c55e] text-slate-950 flex items-center justify-center shadow-md shadow-green-500/50 border border-[#070b15]"
            >
              <Check className="w-3 h-3" />
            </span>
          )}
        </button>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap mb-1.5">
            <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-md bg-white/[0.06] border border-white/[0.08] text-slate-300">
              {idx + 1}. {ex.muscle}
            </span>
            {ex.kneeNote && (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-300 border border-amber-400/25">
                Rodilla
              </span>
            )}
            {entry && !complete && (
              <span className="text-[10px] font-bold text-sky-200 bg-sky-400/15 px-2 py-0.5 rounded-md">
                {entry.sets.length}/{entry.plannedSets} series
              </span>
            )}
            {complete && (
              <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-[#22c55e] text-slate-950 shadow-sm shadow-green-500/40 tracking-wide">
                ✓ HECHO
              </span>
            )}
          </div>

          <button type="button" onClick={() => onOpen(ex)} className="text-left block w-full rounded-lg">
            <h4 className="text-[14px] font-extrabold leading-snug line-clamp-2 text-white tracking-tight">
              {variant.name}
            </h4>
          </button>

          <div className="flex items-center gap-2.5 mt-1.5 text-xs tabular-nums">
            <span className="text-slate-400 font-medium">{ex.setsRange}</span>
            <span aria-hidden="true" className="w-1 h-1 rounded-full bg-slate-600" />
            <span className={`font-extrabold ${complete ? 'text-[#4ade80]' : 'text-blue-300'}`}>{lastW}</span>
          </div>
        </div>
      </div>

      <div
        className={`flex items-center border-t divide-x ${
          complete
            ? 'border-[#22c55e]/25 divide-[#22c55e]/20 bg-[#042413]/45'
            : 'border-white/[0.08] divide-white/[0.08] bg-black/25'
        }`}
      >
        <button
          type="button"
          onClick={() => onChange(ex)}
          className="flex-1 min-h-11 py-2.5 px-2 text-xs font-bold text-slate-300 hover:text-white active:bg-white/5 transition-colors"
        >
          Cambiar / quitar<span className="visually-hidden"> {variant.name}</span>
        </button>
        {ex.variantB && !entry && (
          <button
            type="button"
            onClick={() => onEditPlan(ex, choose(ex, otherBlock))}
            className="flex-1 min-h-11 py-2.5 px-2 flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-white active:bg-white/5 transition-colors"
          >
            <ArrowLeftRight className="w-3.5 h-3.5 text-blue-400 shrink-0" />
            <span>
              {blk} → {otherBlock}
              <span className="visually-hidden"> en {variant.name}</span>
            </span>
          </button>
        )}
        <button
          type="button"
          onClick={() => onOpen(ex)}
          className={`flex-1 min-h-11 py-2.5 px-2 flex items-center justify-center gap-1.5 text-xs font-extrabold active:bg-white/5 transition-colors ${
            complete ? 'text-[#4ade80]' : 'text-blue-300 hover:text-blue-200'
          }`}
        >
          <span>
            {complete ? '✓ Ver / Editar' : entry ? 'Continuar' : 'Registrar'}
            <span className="visually-hidden"> {variant.name}</span>
          </span>
          <ChevronRight className="w-4 h-4 shrink-0" />
        </button>
      </div>
    </article>
  );
});
