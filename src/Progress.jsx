import React, { memo } from 'react';
import { Trash2, TrendingUp } from './icons';
import { getEntryDateKey } from './dates';
import { maxWeight } from './history';

export const WeightProgressChart = memo(function WeightProgressChart({ history }) {
  if (!history || history.length === 0) {
    return (
      <div className="h-44 rounded-2xl nova-card flex flex-col items-center justify-center text-center p-4">
        <div className="w-10 h-10 rounded-full bg-blue-500/10 border border-blue-400/20 flex items-center justify-center mb-2">
          <TrendingUp className="w-5 h-5 text-blue-400" />
        </div>
        <p className="text-sm font-semibold text-slate-300">Aún no hay registros para graficar</p>
        <p className="text-xs text-slate-500 mt-1">Guarda tu primera serie para ver tu evolución.</p>
      </div>
    );
  }

  const points = [...history]
    .sort((a, b) => getEntryDateKey(a).localeCompare(getEntryDateKey(b)))
    .slice(-10)
    .map((entry) => ({
      date: getEntryDateKey(entry).slice(5),
      maxWeight: maxWeight(entry)
    }));

  const actualMax = Math.max(...points.map((p) => p.maxWeight));
  const maxW = Math.max(actualMax, 10);
  const minW = Math.max(0, Math.min(...points.map((p) => p.maxWeight)) - 2.5);
  const range = Math.max(maxW - minW, 5);

  const width = 320;
  const height = 148;
  const padX = 26;
  const padTop = 24;
  const padBottom = 22;
  const chartH = height - padTop - padBottom;

  const coords = points.map((p, i) => {
    const x = points.length === 1 ? width / 2 : padX + (i / (points.length - 1)) * (width - padX * 2);
    const y = padTop + chartH - ((p.maxWeight - minW) / range) * chartH;
    return { ...p, x, y };
  });

  const linePath = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(' ');
  const areaPath =
    coords.length > 1
      ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${height - padBottom} L ${coords[0].x.toFixed(1)} ${height - padBottom} Z`
      : '';

  return (
    <div className="rounded-2xl nova-card p-3.5">
      <div className="flex items-center justify-between mb-2 px-1">
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Evolución peso máx.</span>
        <span className="px-2.5 py-0.5 rounded-full bg-blue-500/15 border border-blue-400/30 text-[11px] font-extrabold text-blue-300 tabular-nums">
          PR · {actualMax} kg
        </span>
      </div>
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-40 overflow-visible">
        <defs>
          <linearGradient id="novaAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#60a5fa" stopOpacity="0.36" />
            <stop offset="100%" stopColor="#2563eb" stopOpacity="0.0" />
          </linearGradient>
          <linearGradient id="novaLineGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#38bdf8" />
            <stop offset="50%" stopColor="#60a5fa" />
            <stop offset="100%" stopColor="#818cf8" />
          </linearGradient>
        </defs>
        <line x1={padX} y1={padTop} x2={width - padX} y2={padTop} stroke="rgba(255,255,255,0.07)" strokeDasharray="3 3" />
        <line x1={padX} y1={padTop + chartH / 2} x2={width - padX} y2={padTop + chartH / 2} stroke="rgba(255,255,255,0.05)" strokeDasharray="3 3" />
        <line x1={padX} y1={height - padBottom} x2={width - padX} y2={height - padBottom} stroke="rgba(255,255,255,0.1)" />
        {areaPath && <path d={areaPath} fill="url(#novaAreaGrad)" />}
        {coords.length > 1 && (
          <path
            d={linePath}
            fill="none"
            stroke="url(#novaLineGrad)"
            strokeWidth="2.75"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ filter: 'drop-shadow(0 4px 8px rgba(59,130,246,0.45))' }}
          />
        )}
        {coords.map((c, idx) => {
          const isPR = c.maxWeight === actualMax && actualMax > 0;
          return (
            <g key={idx}>
              {isPR && <circle cx={c.x} cy={c.y} r="8" fill="rgba(96,165,250,0.2)" />}
              <circle
                cx={c.x}
                cy={c.y}
                r={isPR ? '4.5' : '3.8'}
                fill={isPR ? '#93c5fd' : '#60a5fa'}
                stroke="#03050b"
                strokeWidth="2"
              />
              <text
                x={c.x}
                y={c.y - 9}
                textAnchor="middle"
                fill={isPR ? '#bfdbfe' : '#cbd5e1'}
                fontSize="9.5"
                fontWeight="800"
              >
                {c.maxWeight}
              </text>
              <text x={c.x} y={height - 5} textAnchor="middle" fill="#64748b" fontSize="8.5" fontWeight="600">
                {c.date}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
});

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
  if (!entries || entries.length === 0) {
    return emptyText ? <p className="text-xs text-slate-500 p-2">{emptyText}</p> : null;
  }
  return (
    <div className="space-y-2">
      {[...entries].reverse().map((entry) => (
        <div
          key={entry.id}
          className="p-3 rounded-xl nova-inset flex items-center justify-between gap-2 transition-colors hover:border-white/15"
        >
          <div className="min-w-0">
            <p className="text-xs font-bold text-slate-200 tabular-nums">
              {getEntryDateKey(entry)} · <span className="text-blue-300">Bloque {entry.variant}</span>
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5 tabular-nums truncate">
              {entry.sets.map((s) => `${s.weight}kg×${s.reps}`).join('  ·  ')}
            </p>
          </div>
          <button
            onClick={() => onDelete(exId, entry.id)}
            className="p-2 rounded-lg text-slate-500 hover:text-amber-400 hover:bg-white/5 transition-colors shrink-0"
            title="Eliminar registro"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
});
