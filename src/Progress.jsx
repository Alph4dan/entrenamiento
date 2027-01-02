import React, { memo, useState } from 'react';
import { Trash2 } from './icons';
import { getEntryDateKey } from './dates';
import { analyzeHistory } from './history';
import { CATALOG } from './planner';

const PAGE_SIZE = 10;

export const DayProgressRing = memo(function DayProgressRing({ done, total }) {
  const pct = total > 0 ? Math.round(Math.min(1, done / total) * 100) : 0;
  const allDone = total > 0 && done >= total;
  return (
    <div className="nova-progress-ring-wrapper">
      <progress
        value={pct}
        max={100}
        aria-label="Progreso de la sesión"
        aria-valuetext={`${done} de ${total} ejercicios completados`}
        data-complete={allDone ? 'true' : undefined}
        className="nova-progress-ring"
        style={{ '--progress-value': pct }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 flex flex-col items-center justify-center leading-none tabular-nums pointer-events-none"
      >
        <span className={`text-[11px] font-extrabold ${allDone ? 'text-[#4ade80]' : 'text-white'}`}>
          {done}/{total}
        </span>
      </div>
    </div>
  );
});

export const HistoryList = memo(function HistoryList({ entries, exId, onDelete, emptyText }) {
  const [limit, setLimit] = useState(PAGE_SIZE);
  if (!entries || entries.length === 0) {
    return emptyText ? <p className="text-xs text-slate-400 p-2">{emptyText}</p> : null;
  }
  const { newestFirst } = analyzeHistory(entries);
  const exercise = CATALOG.find((ex) => ex.id === exId);
  return (
    <div className="space-y-2">
      <ul role="list" className="space-y-2">
        {newestFirst.slice(0, limit).map((entry, index) => {
          const entryDate = getEntryDateKey(entry);
          return (
            <li
              key={`${entry.id ?? entryDate}-${index}`}
              className={`p-3 rounded-xl nova-inset flex items-center justify-between gap-2 transition-colors hover:border-white/20 ${
                index >= 4 ? 'deferred-row' : ''
              }`}
            >
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-200 tabular-nums">
                  {entryDate}
                  {entry.variant && <span className="text-blue-300"> · Bloque {entry.variant}</span>}
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
                  {entry.sets
                    .map(({ weight, reps }) => {
                      if (exercise?.['variant' + (entry.variant || 'A')]?.optionalWeight) {
                        return Number(weight) ? `+${weight} kg × ${reps}` : `${reps} reps`;
                      }
                      return `${weight}kg×${reps}`;
                    })
                    .join('  ·  ')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onDelete(exId, entry)}
                aria-label={`Eliminar registro del ${entryDate}`}
                className="w-10 h-10 flex items-center justify-center rounded-lg text-slate-400 hover:text-amber-300 hover:bg-white/5 transition-colors shrink-0"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </li>
          );
        })}
      </ul>
      {limit < entries.length && (
        <button
          type="button"
          onClick={() => setLimit((n) => n + PAGE_SIZE)}
          className="w-full min-h-11 py-2.5 rounded-xl nova-inset hover:border-white/20 text-xs font-bold text-blue-200 transition-colors"
        >
          Ver más registros ({entries.length - limit} restantes)
        </button>
      )}
    </div>
  );
});
