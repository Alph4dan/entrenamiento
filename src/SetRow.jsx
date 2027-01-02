import React, { memo, useState } from 'react';
import { Check, Minus, Plus } from './icons';

const buttonStyle =
  'w-7 min-[350px]:w-8 h-10 rounded-lg bg-white/[0.08] hover:bg-white/[0.14] text-slate-200 flex items-center justify-center active:scale-95 transition-colors shrink-0';

const SetControl = memo(function SetControl({ index, field, value, step, onChange, optionalWeight }) {
  const isWeight = field === 'weight';
  const unit = isWeight ? 'kg' : 'reps';
  const amount = isWeight ? `${step} kg` : '1 repetición';
  const series = `serie ${index + 1}`;
  const [empty, setEmpty] = useState(false);

  function update(next) {
    setEmpty(false);
    onChange(index, field, Number(Math.max(0, next).toFixed(2)));
  }

  function adjust(delta) {
    update(Number(value) + delta);
  }

  return (
    <div className="min-w-0 flex items-center gap-0.5 min-[375px]:gap-1 justify-center">
      <button
        type="button"
        onClick={() => adjust(-step)}
        aria-label={`Restar ${amount} a ${series}`}
        className={buttonStyle}
      >
        <Minus className="w-3 h-3" />
      </button>
      <div
        className={`flex min-w-0 items-center bg-black/40 border rounded-lg px-0.5 h-10 transition-colors focus-within:ring-2 focus-within:ring-blue-400 focus-within:border-blue-400 ${
          isWeight ? 'border-blue-400/40' : 'border-sky-400/40'
        }`}
      >
        <input
          type="number"
          min={0}
          inputMode={isWeight ? 'decimal' : 'numeric'}
          enterKeyHint="done"
          step={step}
          aria-label={`${isWeight ? (optionalWeight ? 'Peso extra' : 'Peso') : 'Repeticiones'} ${series}`}
          onFocus={(event) => event.target.select()}
          onKeyDown={(event) => {
            if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
              event.preventDefault();
              adjust(event.key === 'ArrowUp' ? step : -step);
            }
          }}
          value={empty ? '' : value}
          onBlur={() => {
            if (empty) update(0);
          }}
          onChange={(event) => {
            if (event.target.value === '') setEmpty(true);
            else update(event.target.valueAsNumber);
          }}
          className={`min-w-0 text-center bg-transparent text-xs font-extrabold focus:outline-none ${
            isWeight ? 'w-11 text-blue-200' : 'w-9 text-sky-200'
          }`}
        />
        <span
          aria-hidden="true"
          className={`hidden min-[420px]:inline text-[10px] font-bold ml-0.5 ${
            isWeight ? 'text-blue-400/80' : 'text-sky-400/80'
          }`}
        >
          {unit}
        </span>
      </div>
      <button
        type="button"
        onClick={() => adjust(step)}
        aria-label={`Sumar ${amount} a ${series}`}
        className={buttonStyle}
      >
        <Plus className="w-3 h-3" />
      </button>
    </div>
  );
});

export const SetRow = memo(function SetRow({ row, index, step, onChange, optionalWeight }) {
  return (
    <div
      className={`px-1 py-2 rounded-2xl border grid grid-cols-[22px_1fr_1fr_40px] items-center gap-1 transition-colors tabular-nums ${
        row.done ? 'bg-[#22c55e]/12 border-[#22c55e]/45' : 'nova-inset'
      }`}
    >
      <span className={`text-xs font-extrabold text-center ${row.done ? 'text-[#4ade80]' : 'text-slate-400'}`}>
        S{index + 1}
      </span>
      <SetControl
        index={index}
        field="weight"
        value={row.weight}
        step={step}
        onChange={onChange}
        optionalWeight={optionalWeight}
      />
      <SetControl index={index} field="reps" value={row.reps} step={1} onChange={onChange} />
      <button
        type="button"
        aria-label={`Completar serie ${index + 1}`}
        aria-pressed={row.done}
        onClick={() => onChange(index, 'done', !row.done)}
        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-all active:scale-95 ${
          row.done
            ? 'bg-[#22c55e] text-slate-950 shadow-md shadow-green-500/40'
            : 'bg-white/[0.08] text-slate-300 hover:text-white'
        }`}
      >
        <Check className="w-4 h-4" />
      </button>
    </div>
  );
});
