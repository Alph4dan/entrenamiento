import React, { memo, useId, useMemo, useState } from 'react';
import { Award, ChevronLeft, ChevronRight, TrendingUp } from './icons';
import { formatHumanDate } from './dates';
import { CATALOG, ZONES, zones } from './planner';
import { changeSince, chartTicks, progressByBlock } from './progressData';

const metrics = {
  weight: { label: 'Peso máx.', unit: 'kg', color: '#62caff', start: '#5774ff' },
  volume: { label: 'Volumen', unit: 'kg', color: '#50ebc8', start: '#0891b2' },
  reps: { label: 'Reps.', unit: 'reps', color: '#c4a4ff', start: '#8065f6' }
};
const number = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2 });
const signed = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2, signDisplay: 'exceptZero' });
const visibleCount = 10;
const arrowStyle =
  'grid place-items-center w-10 h-10 shrink-0 rounded-xl text-slate-200 bg-white/5 enabled:hover:bg-white/10 enabled:active:bg-white/15 disabled:opacity-30 transition-colors';

function SessionPlot({ sessions, selected, offset, onSelect, metric, unit }) {
  const id = useId();
  const { color, start } = metrics[metric];
  const width = 320,
    left = 44,
    right = 300,
    top = 14,
    bottom = 118;
  const points = sessions.slice(offset, offset + visibleCount).reverse();
  const ticks = chartTicks(
    points.map((p) => p[metric]),
    metric === 'reps' ? 1 : 0.5
  );
  const y = (value) => bottom - ((value - ticks[0]) / (ticks[ticks.length - 1] - ticks[0])) * (bottom - top);
  const spacing = (right - left) / Math.max(1, points.length - 1);
  const coords = points.map((point, i) => ({
    x: points.length === 1 ? (left + right) / 2 : left + i * spacing,
    y: y(point[metric]),
    label: formatHumanDate(point.date).slice(0, -5)
  }));
  const active = points.length - 1 - (selected - offset);
  const marker = coords[active];
  const path = coords
    .map(({ x, y }, i) => {
      if (!i) return `M${x} ${y}`;
      const prev = coords[i - 1];
      // Controles horizontales para que la curva nunca supere los datos reales.
      return `C${prev.x + spacing * 0.36} ${prev.y} ${x - spacing * 0.36} ${y} ${x} ${y}`;
    })
    .join(' ');
  const intervals = Math.min(points.length - 1, 4);
  const dates = new Set([0]);
  for (let i = 1; i <= intervals; i++) dates.add(Math.round((i * (points.length - 1)) / intervals));

  function selectAt(event) {
    if (points.length === 1) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * width;
    const index = Math.max(0, Math.min(points.length - 1, Math.round((x - left) / spacing)));
    onSelect(offset + points.length - 1 - index);
  }

  return (
    <div
      role="slider"
      aria-label="Sesión del gráfico"
      aria-valuemin={1}
      aria-valuemax={sessions.length}
      aria-valuenow={sessions.length - selected}
      aria-valuetext={`${formatHumanDate(sessions[selected].date)}, ${number.format(sessions[selected][metric])} ${unit}`}
      tabIndex={0}
      className="cursor-crosshair select-none touch-pan-y rounded-lg"
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        selectAt(event);
      }}
      onPointerMove={(event) => {
        if (event.currentTarget.hasPointerCapture(event.pointerId)) selectAt(event);
      }}
      onKeyDown={(event) => {
        const next = {
          ArrowLeft: selected + 1,
          ArrowDown: selected + 1,
          ArrowRight: selected - 1,
          ArrowUp: selected - 1,
          Home: sessions.length - 1,
          End: 0
        }[event.key];
        if (next === undefined) return;
        event.preventDefault();
        onSelect(Math.max(0, Math.min(next, sessions.length - 1)));
      }}
    >
      <svg viewBox="0 0 320 144" className="block w-full overflow-visible" aria-hidden="true">
        <defs>
          <linearGradient id={id + 'fill'} x1="0" x2="0" y1={top} y2={bottom} gradientUnits="userSpaceOnUse">
            <stop stopColor={color} stopOpacity=".34" />
            <stop offset="1" stopColor={start} stopOpacity=".015" />
          </linearGradient>
          <linearGradient id={id + 'stroke'} x1={left} x2={right} y1="0" y2="0" gradientUnits="userSpaceOnUse">
            <stop stopColor={start} />
            <stop offset="1" stopColor={color} />
          </linearGradient>
        </defs>
        {ticks.map((tick) => (
          <g key={tick}>
            <line
              x1={left}
              x2={right}
              y1={y(tick)}
              y2={y(tick)}
              stroke="#94a3b8"
              strokeOpacity=".2"
              strokeDasharray="3 4"
            />
            <text x={left - 10} y={y(tick) + 3} textAnchor="end" fill="#94a3b8" fontSize="10">
              {number.format(tick)}
            </text>
          </g>
        ))}
        {coords.length > 1 && (
          <>
            <path d={`${path} L${right} ${bottom} H${left} Z`} fill={`url(#${id}fill)`} />
            <path d={path} fill="none" stroke={`url(#${id}stroke)`} strokeWidth="2.75" strokeLinecap="round" />
          </>
        )}
        <line
          x1={marker.x}
          x2={marker.x}
          y1={marker.y}
          y2={bottom}
          stroke={color}
          strokeOpacity=".65"
          strokeDasharray="3 3"
        />
        {coords.map(({ x, y, label }, index) => (
          <g key={points[index].date}>
            {index === active && <circle cx={x} cy={y} r="11" fill={color} opacity=".2" />}
            <circle
              cx={x}
              cy={y}
              r={index === active ? 5 : 3.2}
              fill={index === active ? '#fff' : '#0b152a'}
              stroke={color}
              strokeWidth={index === active ? 2.5 : 1.75}
            />
            {dates.has(index) && (
              <text
                x={x}
                y="138"
                textAnchor="middle"
                fill={index === active ? color : '#94a3b8'}
                fontSize="10"
                fontWeight="600"
              >
                {label}
              </text>
            )}
          </g>
        ))}
      </svg>
    </div>
  );
}

function SessionDetails({ data, timeUnit, optionalWeight }) {
  const { sessions, best } = data;
  const [cursor, setCursor] = useState({ date: null, offset: 0 });
  const [expanded, setExpanded] = useState(false);
  const [metric, setMetric] = useState(best.weight && !timeUnit && !optionalWeight ? 'weight' : 'reps');
  const selected = cursor.date ? Math.max(0, sessions.findIndex((s) => s.date === cursor.date)) : 0;
  // Mantener la ventana fija durante el arrastre y desplazarla solo al salir por un extremo.
  const offset = Math.max(
    0,
    selected - visibleCount + 1,
    Math.min(cursor.offset, selected, sessions.length - visibleCount)
  );
  const point = sessions[selected];
  const change = changeSince(point[metric], sessions[selected + 1]?.[metric]);
  const { color } = metrics[metric];
  const unit = metric === 'reps' && timeUnit ? timeUnit : metrics[metric].unit;
  function choose(index) {
    if (index === selected) return;
    setCursor({ date: index === 0 ? null : sessions[index].date, offset });
  }

  return (
    <>
      {!timeUnit && (
        <div className="grid grid-cols-3 gap-1 rounded-xl p-1 nova-inset" role="group" aria-label="Dato del gráfico">
          {Object.entries(metrics).map(([key, item]) => (
            <button
              type="button"
              key={key}
              aria-pressed={metric === key}
              onClick={() => setMetric(key)}
              className="rounded-lg min-h-9 text-xs font-bold py-2 text-slate-400 transition-colors hover:text-white"
              style={
                metric === key
                  ? { color, backgroundColor: color + '1c', boxShadow: `inset 0 0 0 1px ${color}40` }
                  : undefined
              }
            >
              {optionalWeight && key === 'weight' ? 'Peso extra máx.' : item.label}
            </button>
          ))}
        </div>
      )}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-1">
          <div className="flex gap-1.5 items-baseline">
            <strong className="text-2xl min-[360px]:text-[30px] leading-9 font-extrabold tracking-tight text-white">
              {number.format(point[metric])}
            </strong>
            <span className="text-sm font-bold" style={{ color }}>
              {unit}
            </span>
          </div>
          {best[metric] > 0 && (
            <div
              className="inline-flex items-center gap-1 rounded-lg py-1.5 px-2 text-amber-200 bg-amber-400/10 border border-amber-300/20 text-[10px] min-[360px]:text-[11px] font-bold"
              title="Récord histórico de esta variante"
            >
              <Award className="w-3.5 h-3.5" />
              <span>
                PR · {number.format(best[metric])} {unit}
              </span>
            </div>
          )}
        </div>
        <div className="mt-1 text-[11px] font-medium text-slate-400">
          {change ? (
            <>
              <strong
                className={
                  change.delta > 0 ? 'text-teal-300' : change.delta < 0 ? 'text-amber-300' : 'text-slate-300'
                }
              >
                {change.delta ? `${signed.format(change.delta)} ${unit}` : 'Sin cambios'}
                {change.delta !== 0 && change.percent !== null && ` (${signed.format(change.percent)} %)`}
              </strong>{' '}
              respecto a la anterior
            </>
          ) : (
            'Primera sesión'
          )}
        </div>
      </div>
      <SessionPlot
        sessions={sessions}
        selected={selected}
        offset={offset}
        onSelect={choose}
        metric={metric}
        unit={unit}
      />
      <div className="flex items-center justify-between gap-1 pt-3 border-t border-white/[0.08]">
        <button
          type="button"
          className={arrowStyle}
          aria-label="Sesión anterior"
          disabled={selected === sessions.length - 1}
          onClick={() => choose(selected + 1)}
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <button
          type="button"
          className="min-h-11 px-2 text-center text-[10px] min-[360px]:text-[11px] text-slate-400 rounded-xl hover:bg-white/[0.04] transition-colors"
          aria-expanded={expanded}
          aria-label={`Series del ${formatHumanDate(point.date)}`}
          onClick={() => setExpanded(!expanded)}
        >
          <span className="flex items-center justify-center gap-1 text-xs text-white font-bold mb-1">
            {formatHumanDate(point.date)}
            <ChevronRight className={`w-3 h-3 text-blue-300 transition-transform ${expanded ? '-rotate-90' : 'rotate-90'}`} />
          </span>
          {point.sets.length} {point.sets.length === 1 ? 'serie' : 'series'}
          {metric !== 'weight' && !timeUnit && best.weight > 0 && ` · ${number.format(point.weight)} kg máx.`}
          {metric !== 'reps' && ` · ${number.format(point.reps)} reps`}
          {metric !== 'volume' && !timeUnit && best.weight > 0 && ` · ${number.format(point.volume)} kg`}
        </button>
        <button
          type="button"
          className={arrowStyle}
          aria-label="Sesión siguiente"
          disabled={!selected}
          onClick={() => choose(selected - 1)}
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
      {expanded && (
        <ol role="list" className="grid grid-cols-2 gap-1.5" aria-label="Series realizadas">
          {point.sets.map((set, i) => (
            <li key={i} className="flex items-center gap-2 rounded-lg bg-white/5 px-2 py-2 text-[11px] font-semibold">
              <span className="text-slate-400">S{(set.index ?? i) + 1}</span>
              <span>
                {!timeUnit && Number(set.weight) > 0 && `${optionalWeight ? '+' : ''}${number.format(set.weight)} kg × `}
                {number.format(set.reps)} {timeUnit || 'reps'}
              </span>
            </li>
          ))}
        </ol>
      )}
    </>
  );
}

const exerciseGroups = ZONES.map((zone) => ({
  zone,
  options: CATALOG.filter((ex) => zones(ex, 'A')[0] === zone)
})).filter((group) => group.options.length);

const ExerciseChoice = memo(function ExerciseChoice({ exercise, onChange }) {
  const selectId = useId();
  return (
    <div className="space-y-1">
      <label htmlFor={selectId} className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 px-0.5">
        Ejercicio
      </label>
      <select
        id={selectId}
        name="progressExercise"
        value={exercise.id}
        onChange={(event) => onChange(event.target.value)}
        className="nova-select"
      >
        {exerciseGroups.map(({ zone, options }) => (
          <optgroup key={zone} label={zone}>
            {options.map((ex) => (
              <option key={ex.id} value={ex.id}>
                {ex.dayId ? `D${ex.dayId} · ` : ''}
                {ex.variantA.name}
                {ex.variantB ? ` / ${ex.variantB.name}` : ''}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
    </div>
  );
});

export const ProgressChart = memo(function ProgressChart({ history, exercise, preferredBlock, onExerciseChange }) {
  const blocks = useMemo(() => progressByBlock(history), [history]);
  const [choice, setChoice] = useState(preferredBlock);
  const block = blocks.has(choice) ? choice : blocks.keys().next().value;
  const data = blocks.get(block);
  const count = data?.sessions.length || 0;
  const variantName = exercise['variant' + block]?.name;
  const timeUnit =
    exercise.diagram === 'bike_cardio'
      ? 'min'
      : exercise.diagram === 'plank_pallof' && block === 'A'
      ? 's'
      : null;

  return (
    <section className="rounded-2xl nova-card p-3.5 space-y-3 tabular-nums" aria-label="Evolución del ejercicio">
      {onExerciseChange && <ExerciseChoice exercise={exercise} onChange={onExerciseChange} />}
      {!data ? (
        <div className="py-6 text-center">
          <TrendingUp className="w-6 h-6 mx-auto mb-3 text-blue-400" />
          <p className="text-sm font-semibold text-slate-300">Aún no hay registros para graficar</p>
          <p className="text-xs text-slate-400 mt-1">Guarda tu primera serie para ver tu evolución.</p>
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              {!onExerciseChange && variantName && block !== preferredBlock && (
                <p className="text-xs font-bold leading-snug mb-1 text-slate-100">{variantName}</p>
              )}
              <div className="flex gap-1.5 items-center text-[11px] font-semibold text-slate-400">
                <TrendingUp className="w-3.5 h-3.5 text-blue-300" />
                {count} {count === 1 ? 'sesión' : 'sesiones'}
              </div>
            </div>
            {blocks.size > 1 ? (
              <div
                className="flex shrink-0 gap-1 items-center text-[11px] font-bold text-slate-400"
                role="group"
                aria-label="Variante del gráfico"
              >
                <span className="mr-1">Bloque</span>
                {[...blocks.keys()].sort().map((key) => (
                  <button
                    type="button"
                    key={key}
                    onClick={() => setChoice(key)}
                    aria-pressed={key === block}
                    aria-label={exercise['variant' + key]?.name ? `Bloque ${key}: ${exercise['variant' + key].name}` : 'Sin bloque'}
                    title={exercise['variant' + key]?.name || 'Sin bloque'}
                    className={`rounded-lg px-2.5 min-w-9 h-9 transition-colors ${
                      key === block
                        ? 'bg-blue-400/20 text-blue-200 border border-blue-400/40'
                        : 'bg-white/5 hover:bg-white/10 border border-transparent'
                    }`}
                  >
                    {key || 'Sin dato'}
                  </button>
                ))}
              </div>
            ) : (
              <span className="shrink-0 text-[11px] font-semibold text-blue-300">
                {block ? `Bloque ${block}` : 'Sin bloque'}
              </span>
            )}
          </div>
          <SessionDetails
            key={block}
            data={data}
            timeUnit={timeUnit}
            optionalWeight={exercise['variant' + block]?.optionalWeight}
          />
        </>
      )}
    </section>
  );
});
