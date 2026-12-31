import React, { memo, useState } from 'react';
import { Trash2 } from './icons';
import { getEntryDateKey } from './dates';
import { analyzeHistory } from './history';
import { CATALOG } from './planner';

const PAGE_SIZE = 10;

export const DayProgressRing = memo(function DayProgressRing({ done, total }) {
  const size = 50;
  const r = 19;
  const circ = 2 * Math.PI * r;
  const pct = total > 0 ? Math.min(1, done / total) : 0;
  const offset = circ * (1 - pct);
  const allDone = total > 0 && done >= total;
  return (
    <div className="relative w-[50px] h-[50px] shrink-0 flex items-center justify-center">
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="4" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={allDone ? '#34d399' : '#60a5fa'}
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          style={{
            transition: 'stroke-dashoffset 0.45s cubic-bezier(0.22, 1, 0.36, 1)',
            filter: allDone ? 'drop-shadow(0 0 6px rgba(52,211,153,0.7))' : 'drop-shadow(0 0 6px rgba(96,165,250,0.65))'
          }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center leading-none tabular-nums">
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
    return emptyText ? <p className="text-xs text-slate-500 p-2">{emptyText}</p> : null;
  }
  const { newestFirst } = analyzeHistory(entries);
  const exercise = CATALOG.find(ex => ex.id === exId);
  return (
    <div className="space-y-2">
      {newestFirst.slice(0, limit).map((entry, index) => (
        <div
          key={`${entry.id ?? getEntryDateKey(entry)}-${index}`}
          className="p-3 rounded-xl nova-inset flex items-center justify-between gap-2 transition-colors hover:border-white/15"
        >
          <div className="min-w-0">
            <p className="text-xs font-bold text-slate-200 tabular-nums">
              {getEntryDateKey(entry)}
              {entry.variant && <span className="text-blue-300"> · Bloque {entry.variant}</span>}
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
              {entry.sets.map(({ weight, reps }) => {
                if (exercise?.['variant' + (entry.variant || 'A')]?.optionalWeight) {
                  return Number(weight) ? `+${weight} kg × ${reps}` : `${reps} reps`;
                }
                return `${weight}kg×${reps}`;
              }).join('  ·  ')}
            </p>
          </div>
          <button
            onClick={() => onDelete(exId, entry)}
            className="p-2 rounded-lg text-slate-500 hover:text-amber-400 hover:bg-white/5 transition-colors shrink-0"
            title="Eliminar registro"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ))}
      {limit < entries.length && (
        <button onClick={() => setLimit(n => n + PAGE_SIZE)}
          className="w-full py-3 rounded-xl nova-inset text-xs font-bold text-blue-200">
          Ver más registros ({entries.length - limit} restantes)
        </button>
      )}
    </div>
  );
});
