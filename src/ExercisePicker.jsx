import React, { useId, useState } from 'react';
import { ArrowLeftRight, Plus, Trash2, XIcon } from './icons';
import { ExerciseDiagram } from './ExerciseDiagram';
import { ModalDialog } from './ModalDialog';
import { ZONES, searchOptions, zones } from './planner.js';
import { formatHumanDate } from './dates.js';

export function ExercisePicker({ date, replacing, exercises, entries, onClose, onChange }) {
  const titleId = useId();
  const searchId = useId();
  const [query, setQuery] = useState('');
  const [zone, setZone] = useState(replacing ? zones(replacing, replacing.block)[0] : '');

  const inPlan = new Set(exercises.map((ex) => ex.id));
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
  let renderedRow = 0;

  return (
    <ModalDialog variant="sheet" labelledBy={titleId} onClose={onClose}>
      {(requestClose) => (
        <div className="flex flex-col max-h-[88dvh]">
          <div className="pt-2.5 sm:hidden flex justify-center" aria-hidden="true">
            <span className="w-10 h-1 rounded-full bg-white/20" />
          </div>
          <div className="p-4 space-y-3 border-b border-white/10">
            <div className="flex justify-between gap-3 items-center">
              <div>
                <p className="text-xs text-blue-300 font-semibold">Solo el {formatHumanDate(date)}</p>
                <h1 id={titleId} className="font-extrabold text-lg text-white">
                  {replacing ? 'Cambiar ejercicio' : 'Añadir ejercicio'}
                </h1>
              </div>
              <button
                type="button"
                onClick={requestClose}
                aria-label="Cerrar catálogo"
                className="w-10 h-10 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/15 border border-white/10 text-slate-200 shrink-0 transition-colors"
              >
                <XIcon className="w-4 h-4" />
              </button>
            </div>
            {replacing && (
              <div className="nova-inset rounded-xl p-3 flex items-center justify-between gap-2 text-xs">
                <div>
                  <p className="font-bold text-white">{replacing['variant' + replacing.block].name}</p>
                  <p className="text-slate-400 mt-1">Las series y notas se conservan.</p>
                </div>
                <button
                  type="button"
                  onClick={() => onChange(null)}
                  className="shrink-0 min-h-10 flex gap-1 items-center px-3 py-2 text-rose-200 bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/25 rounded-lg font-bold transition-colors"
                >
                  <Trash2 className="w-4 h-4" /> Quitar
                </button>
              </div>
            )}
            <search className="space-y-3 block">
              <div>
                <label htmlFor={searchId} className="visually-hidden">
                  Buscar ejercicios
                </label>
                <input
                  id={searchId}
                  name="exerciseQuery"
                  type="search"
                  autoFocus
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  enterKeyHint="search"
                  value={query}
                  placeholder="Busca por nombre, músculo o material"
                  onChange={(event) => setQuery(event.target.value)}
                  className="nova-inset w-full rounded-xl px-3 py-2.5 text-base text-white placeholder:text-slate-400"
                />
              </div>
              <div className="flex gap-1.5 flex-wrap" role="group" aria-label="Filtrar por zona muscular">
                {['', ...ZONES].map((group) => (
                  <button
                    type="button"
                    key={group}
                    aria-pressed={zone === group}
                    onClick={() => setZone(group)}
                    className={`min-h-9 text-[11px] font-bold py-1.5 px-2.5 rounded-lg border transition-colors ${
                      zone === group
                        ? 'bg-blue-500 text-white border-blue-400'
                        : 'bg-white/[0.07] text-slate-300 border-transparent hover:bg-white/[0.12]'
                    }`}
                  >
                    {group || 'Todas'}
                  </button>
                ))}
              </div>
            </search>
          </div>
          <div key={zone + query} className="overflow-y-auto overscroll-contain px-4 pb-4">
            {!byZone.size && (
              <p className="py-6 text-sm text-slate-400">
                Sin alternativas disponibles. Prueba otra zona o cambia la búsqueda.
              </p>
            )}
            {ZONES.map((group) => {
              const rows = byZone.get(group);
              if (!rows) return null;
              return (
                <section key={group}>
                  <h2 className="pt-4 pb-1 text-[11px] uppercase tracking-wider font-extrabold text-blue-300">
                    {group}
                  </h2>
                  <ul role="list">
                    {rows.map((ex) => {
                      const rowIdx = renderedRow++;
                      return (
                        <li
                          key={ex.id + ex.block}
                          className={`border-b border-white/[0.08] last:border-b-0 ${
                            rowIdx >= 6 ? 'deferred-row' : ''
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => onChange(ex)}
                            className="w-full flex items-center gap-3 py-2.5 text-left hover:bg-white/5 rounded-lg transition-colors"
                          >
                            <div className="w-14 h-14 shrink-0">
                              <ExerciseDiagram
                                type={ex.diagram}
                                exerciseId={ex.id}
                                variant={ex.block}
                                label=""
                                mini
                                eager={rowIdx < 4}
                              />
                            </div>
                            <div className="flex-1 min-w-0 text-sm font-bold text-white">
                              {ex['variant' + ex.block].name}
                              <p className="text-[11px] text-slate-400 font-medium mt-0.5">
                                {ex.setsRange} · {entries?.has(ex.id) ? 'Recuperar registro' : ex.muscle}
                              </p>
                            </div>
                            <ActionIcon className="w-5 h-5 text-blue-300 shrink-0" />
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              );
            })}
          </div>
        </div>
      )}
    </ModalDialog>
  );
}

export function PlanInfo() {
  return (
    <details className="nova-details text-xs text-blue-100/85 leading-relaxed mt-3">
      <summary className="font-bold text-blue-200 hover:text-white transition-colors">
        Cómo se eligen los ejercicios
      </summary>
      <div className="pt-2 space-y-2">
        <p>
          Para hipertrofia se mantienen los movimientos principales. Antes de añadir accesorios se suman las series
          directas registradas desde el lunes y las previstas para esta sesión. Al llegar a unas 10 por zona se omiten
          accesorios redundantes. Puedes adaptar el volumen a tu situación.
        </p>
        <p>
          Los bloques A/B alternan variantes. Se priorizan patrones distintos antes de repetir remos o elevaciones
          laterales, y el viernes se propone el curl sentado. Si aún no hay series de gemelos esta semana, se propone la
          variante de pie el viernes. Puedes cambiar la selección del día. Las sesiones guardadas mantienen su plan.
        </p>
        <p>
          La investigación orienta estos criterios. La combinación concreta de ejercicios y el reparto por días son
          decisiones de la app.
        </p>
        <div className="flex flex-wrap gap-x-3 gap-y-1 underline text-blue-200">
          <a target="_blank" rel="noreferrer" href="https://pubmed.ncbi.nlm.nih.gov/41843416/">
            ACSM · Volumen
          </a>
          <a target="_blank" rel="noreferrer" href="https://pubmed.ncbi.nlm.nih.gov/35438660/">
            Kassiano · Variación
          </a>
          <a target="_blank" rel="noreferrer" href="https://pubmed.ncbi.nlm.nih.gov/33009197/">
            Maeo · Curl femoral
          </a>
          <a target="_blank" rel="noreferrer" href="https://pubmed.ncbi.nlm.nih.gov/38156065/">
            Kinoshita · Gemelos
          </a>
        </div>
      </div>
    </details>
  );
}
