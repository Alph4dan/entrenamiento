import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeftRight, Plus, Trash2, XIcon } from './icons';
import { ExerciseDiagram } from './ExerciseDiagram';
import { ZONES, searchOptions, zones } from './planner.js';
import { formatHumanDate } from './dates.js';

export function ExercisePicker({ date, replacing, exercises, entries, onClose, onChange }) {
  const dialog = useRef(null);
  const [query, setQuery] = useState('');
  const [zone, setZone] = useState(replacing ? zones(replacing, replacing.block)[0] : '');
  useEffect(() => {
    const node = dialog.current;
    node.showModal();
    return () => node.close();
  }, []);

  const inPlan = new Set(exercises.map(ex => ex.id));
  const byZone = new Map();
  for (const ex of searchOptions(query, zone)) {
    const savedBlock = entries?.get(ex.id)?.variant;
    if (savedBlock && savedBlock !== ex.block) continue;
    const alternateBlock = ex.id === replacing?.id && ex.block !== replacing.block;
    if (inPlan.has(ex.id) && !alternateBlock) continue;
    const group = zone || zones(ex, ex.block)[0];
    if (!byZone.has(group)) byZone.set(group, []);
    byZone.get(group).push(ex);
  }
  const ActionIcon = replacing ? ArrowLeftRight : Plus;
  return (
    <dialog ref={dialog} onCancel={onClose} aria-label="Catálogo de ejercicios"
      className="nova-sheet fixed w-full max-w-lg p-0 text-white rounded-3xl backdrop:bg-black/75 backdrop:backdrop-blur-sm">
      <div className="flex flex-col max-h-[88dvh]">
        <div className="p-4 space-y-3 border-b border-white/10">
          <div className="flex justify-between gap-3 items-center">
            <div>
              <p className="text-xs text-blue-300 font-semibold">Solo el {formatHumanDate(date)}</p>
              <h2 className="font-extrabold text-lg">{replacing ? 'Cambiar ejercicio' : 'Añadir ejercicio'}</h2>
            </div>
            <button onClick={onClose} aria-label="Cerrar catálogo" className="p-3 rounded-full bg-white/10"><XIcon className="w-4 h-4" /></button>
          </div>
          {replacing && (
            <div className="nova-inset rounded-xl p-3 flex items-center justify-between gap-2 text-xs">
              <div>
                <p className="font-bold">{replacing['variant' + replacing.block].name}</p>
                <p className="text-slate-400 mt-1">Las series y notas se conservan.</p>
              </div>
              <button onClick={() => onChange(null)} className="shrink-0 flex gap-1 items-center p-2 text-rose-300 bg-rose-400/10 rounded-lg font-bold">
                <Trash2 className="w-4 h-4" /> Quitar
              </button>
            </div>
          )}
          <input type="search" value={query} aria-label="Buscar ejercicios" placeholder="Busca por nombre, músculo o material"
            onChange={event => setQuery(event.target.value)} className="nova-inset w-full rounded-xl px-3 py-2.5 text-base" />
          <div className="flex gap-1.5 flex-wrap">
            {['', ...ZONES].map(group => (
              <button key={group} aria-pressed={zone === group} onClick={() => setZone(group)}
                className={`text-[11px] font-bold py-1.5 px-2.5 rounded-lg ${zone === group ? 'bg-blue-500 text-white' : 'bg-white/[0.07] text-slate-300'}`}>
                {group || 'Todas'}
              </button>
            ))}
          </div>
        </div>
        <div key={zone + query} className="overflow-y-auto overscroll-contain px-4 pb-4">
          {!byZone.size && <p className="py-6 text-sm text-slate-400">Sin alternativas disponibles. Prueba otra zona o cambia la búsqueda.</p>}
          {ZONES.map(group => {
            const rows = byZone.get(group);
            if (!rows) return null;
            return (
              <section key={group}>
                <h3 className="pt-4 pb-1 text-[11px] uppercase tracking-wider font-extrabold text-blue-300">{group}</h3>
                {rows.map(ex => (
                  <button key={ex.id + ex.block} onClick={() => onChange(ex)}
                    className="w-full flex items-center gap-3 py-2 text-left border-b border-white/[0.07] hover:bg-white/5">
                    <div className="w-14 h-14 shrink-0">
                      <ExerciseDiagram type={ex.diagram} exerciseId={ex.id} variant={ex.block} mini />
                    </div>
                    <div className="flex-1 text-sm font-bold">
                      {ex['variant' + ex.block].name}
                      <p className="text-[11px] text-slate-400 font-medium mt-0.5">
                        {ex.setsRange} · {entries?.has(ex.id) ? 'Recuperar registro' : ex.muscle}
                      </p>
                    </div>
                    <ActionIcon className="w-5 h-5 text-blue-300 shrink-0" />
                  </button>
                ))}
              </section>
            );
          })}
        </div>
      </div>
    </dialog>
  );
}

export function PlanInfo() {
  return (
    <details className="text-xs text-blue-100/80 leading-relaxed mt-3">
      <summary className="cursor-pointer font-bold text-blue-200">Cómo se eligen los ejercicios</summary>
      <p className="mt-2">Para hipertrofia se mantienen los movimientos principales. Antes de añadir accesorios se suman las series directas registradas desde el lunes y las previstas para esta sesión. Al llegar a unas 10 por zona se omiten accesorios redundantes. Puedes adaptar el volumen a tu situación.</p>
      <p className="mt-2">Los bloques A/B alternan variantes. Se priorizan patrones distintos antes de repetir remos o elevaciones laterales, y el viernes se propone el curl sentado. Si aún no hay series de gemelos esta semana, se propone la variante de pie el viernes. Puedes cambiar la selección del día. Las sesiones guardadas mantienen su plan.</p>
      <p className="mt-2">La investigación orienta estos criterios. La combinación concreta de ejercicios y el reparto por días son decisiones de la app.</p>
      <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 underline text-blue-200">
        <a target="_blank" rel="noreferrer" href="https://pubmed.ncbi.nlm.nih.gov/41843416/">ACSM · Volumen</a>
        <a target="_blank" rel="noreferrer" href="https://pubmed.ncbi.nlm.nih.gov/35438660/">Kassiano · Variación</a>
        <a target="_blank" rel="noreferrer" href="https://pubmed.ncbi.nlm.nih.gov/33009197/">Maeo · Curl femoral</a>
        <a target="_blank" rel="noreferrer" href="https://pubmed.ncbi.nlm.nih.gov/38156065/">Kinoshita · Gemelos</a>
      </div>
    </details>
  );
}
