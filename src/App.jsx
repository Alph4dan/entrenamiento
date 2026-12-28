import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  AlertTriangle, Award, CalendarIcon, Check, CheckCircle2, ChevronLeft, ChevronRight,
  Download, Dumbbell, Flame, HardDrive, Minus, Plus, RotateCcw, Settings, Sparkles,
  TrendingUp, Upload, Volume2, VolumeX, XIcon
} from './icons';
import {
  MONTH_NAMES_ES, MONTH_SHORT_ES, formatHumanDate,
  getMonthWeeks, getWeekdayMonSun, parseDateKey, toDateKey
} from './dates';
import { DAY_NAMES, ROUTINE_DATA } from './routine';
import { CATALOG, ZONES, choose, exercisesForDate, packPlan, weightStep, zones } from './planner';
import { ExercisePicker, PlanInfo } from './ExercisePicker';
import { draftFor, indexHistory, isComplete, maxWeight, previousEntry, recordSets, summarizeWorkout } from './history';
import { useWorkoutData } from './useWorkoutData';
import { DayProgressRing, HistoryList, WeightProgressChart } from './Progress';
import { ExerciseDiagram } from './ExerciseDiagram';
import { ExerciseCard } from './ExerciseCard';
import { RestTimer } from './RestTimer';

const NAV_ITEMS = [
  { id: 'today', label: 'Rutina', icon: Dumbbell },
  { id: 'calendar', label: 'Calendario', icon: CalendarIcon },
  { id: 'progress', label: 'Progreso', icon: TrendingUp },
  { id: 'settings', label: 'Ajustes', icon: Settings }
];
const REST_PRESETS = [60, 90, 120, 180];
const MODAL_TABS = [
  { id: 'sets', label: 'Series' },
  { id: 'cue', label: 'Técnica' },
  { id: 'history', label: 'Historial' }
];

function App() {
  const [activeTab, setActiveTab] = useState('today');
  const [todayKey, setTodayKey] = useState(() => toDateKey(new Date()));
  const [selectedDateKey, setSelectedDateKey] = useState(() => toDateKey(new Date()));
  const [viewMonth, setViewMonth] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });

  const [picker, setPicker] = useState(null);
  const { data, saveChanges, syncId, changeSyncId, syncStatus, syncError } = useWorkoutData();
  const { logs, notes, completedDays, dayPlans, settings } = data;
  const [syncIdDraft, setSyncIdDraft] = useState(syncId);
  const [restTimer, setRestTimer] = useState(null);
  const closeRestTimer = useCallback(() => setRestTimer(null), []);

  const [activeExercise, setActiveExercise] = useState(null);
  const [modalTab, setModalTab] = useState('sets');
  const [draftSets, setDraftSets] = useState([]);
  const [finishSummary, setFinishSummary] = useState(null);
  const [selectedProgressExId, setSelectedProgressExId] = useState('d1_e1');
  const [toast, setToast] = useState(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const toastTimerRef = useRef(null);
  const fileInputRef = useRef(null);

  // Actualizar "hoy" automáticamente si la app queda abierta al cambiar de día
  useEffect(() => {
    const refreshToday = () => {
      const current = toDateKey(new Date());
      setTodayKey((prev) => (prev === current ? prev : current));
    };
    document.addEventListener('visibilitychange', refreshToday);
    return () => document.removeEventListener('visibilitychange', refreshToday);
  }, []);

  // Cerrar modales con tecla Escape
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setActiveExercise(null);
        setFinishSummary(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const selectedDateObj = useMemo(() => parseDateKey(selectedDateKey), [selectedDateKey]);
  const selectedDay = getWeekdayMonSun(selectedDateObj);

  const monthWeeks = useMemo(
    () => getMonthWeeks(viewMonth.year, viewMonth.month),
    [viewMonth.year, viewMonth.month]
  );

  const activeWeekObj = useMemo(() => {
    return monthWeeks.find((w) => w.days.some((d) => d.key === selectedDateKey)) || monthWeeks[0];
  }, [monthWeeks, selectedDateKey]);

  const selectedWeek = activeWeekObj ? activeWeekObj.index : 1;
  const weekBlock = activeWeekObj ? activeWeekObj.block : 'A';
  const isToday = selectedDateKey === todayKey;
  const isFutureDate = selectedDateKey > todayKey;
  const isPastDate = selectedDateKey < todayKey;

  const { byDate, exercisesWithHistoryCount } = useMemo(() => indexHistory(logs), [logs]);
  const selectedEntries = byDate.get(selectedDateKey);

  const selectDate = (key) => {
    setSelectedDateKey(key);
    const dt = parseDateKey(key);
    setViewMonth({ year: dt.getFullYear(), month: dt.getMonth() });
  };

  const shiftMonth = (delta) => {
    selectDate(toDateKey(new Date(viewMonth.year, viewMonth.month + delta, 1)));
  };

  const selectWeekInMonth = (weekObj) => {
    if (!weekObj) return;
    const match = weekObj.days.find((d) => d.dayOfWeek === selectedDay) || weekObj.days[0];
    setSelectedDateKey(match.key);
  };

  const showToast = useCallback((message, tone = 'emerald') => {
    clearTimeout(toastTimerRef.current);
    setToast({ message, tone });
    toastTimerRef.current = setTimeout(() => setToast(null), 2600);
  }, []);

  useEffect(() => () => clearTimeout(toastTimerRef.current), []);

  const applySyncId = () => {
    const cleaned = syncIdDraft.trim().toLowerCase().replace(/[^a-z0-9-_]/g, '-');
    if (!cleaned) {
      showToast('Introduce un código válido', 'amber');
      return;
    }
    setSyncIdDraft(cleaned);
    changeSyncId(cleaned);
    showToast(`Sincronizando con "${cleaned}"`, 'emerald');
  };

  const exercises = useMemo(() => exercisesForDate(
    selectedDateKey, weekBlock, byDate, dayPlans[selectedDateKey], completedDays[selectedDateKey]
  ), [selectedDateKey, weekBlock, byDate, dayPlans, completedDays]);

  function planPatch(list) {
    return { dayPlans: { ...dayPlans, [selectedDateKey]: packPlan(list) } };
  }

  function editPlan(replacing, next) {
    const list = [...exercises];
    if (replacing) {
      const index = list.findIndex(ex => ex.id === replacing.id);
      if (index < 0) return;
      list.splice(index, 1, ...(next ? [next] : []));
    } else {
      list.push(next);
    }
    saveChanges(planPatch(list));
    setPicker(null);
    showToast(next ? 'Plan actualizado solo para esta fecha' : 'Ejercicio quitado. Historial conservado.');
  }

  function getLastWeightForExercise(ex) {
    const entry = selectedEntries?.get(ex.id) || previousEntry(logs[ex.id], selectedDateKey, ex.block);
    return entry ? `${maxWeight(entry)} kg` : ex['variant' + ex.block].ref;
  }

  function openExerciseModal(ex) {
    setActiveExercise(ex);
    setModalTab('sets');
    setDraftSets(draftFor(ex, selectedEntries?.get(ex.id), previousEntry(logs[ex.id], selectedDateKey, ex.block)));
  }

  const toggleDraftSetDone = (index) => {
    if (!draftSets[index].done) {
      const duration = settings.defaultRestSec;
      setRestTimer({ duration, endTime: Date.now() + duration * 1000 });
    }
    setDraftSets((prev) => prev.map((s, i) => i === index ? { ...s, done: !s.done } : s));
  };

  const updateDraftSet = (index, field, deltaOrVal, isDelta = false) => {
    setDraftSets((prev) =>
      prev.map((s, i) => {
        if (i !== index) return s;
        const nextVal = isDelta ? Math.max(0, Number(s[field]) + deltaOrVal) : Math.max(0, Number(deltaOrVal) || 0);
        return { ...s, [field]: Number(nextVal.toFixed(2)) };
      })
    );
  };

  const saveExerciseLog = () => {
    if (!activeExercise) return;
    const recorded = recordSets(draftSets);
    if (!recorded) {
      showToast('Marca las series realizadas y revisa sus repeticiones', 'amber');
      return;
    }
    const entry = {
      id: Date.now().toString(),
      date: `${selectedDateKey}T12:00:00`,
      dateKey: selectedDateKey,
      week: selectedWeek,
      variant: activeExercise.block,
      ...recorded
    };
    const existing = logs[activeExercise.id] || [];
    const original = selectedEntries?.get(activeExercise.id);
    // En copias antiguas puede haber más de un registro en la misma fecha.
    const updated = original
      ? existing.map(item => item === original ? { ...item, ...entry, id: item.id || entry.id } : item)
      : [...existing, entry];
    const nextLogs = { ...logs, [activeExercise.id]: updated };
    const summary = completedDays[selectedDateKey];
    saveChanges({
      ...planPatch(exercises),
      logs: nextLogs,
      ...(summary && { completedDays: { ...completedDays, [selectedDateKey]: {
        ...summary, ...summarizeWorkout(CATALOG, nextLogs, selectedDateKey)
      } } })
    });
    showToast(`${entry.sets.length}/${entry.plannedSets} series · ${formatHumanDate(selectedDateKey)}`);
    setActiveExercise(null);
  };

  const deleteHistoryEntry = useCallback(
    (exId, entryId) => {
      saveChanges(({ logs }) => {
        const next = { ...logs };
        next[exId] = (logs[exId] || []).filter((e) => e.id !== entryId);
        if (!next[exId].length) delete next[exId];
        return { logs: next };
      });
      showToast('Registro eliminado', 'amber');
    },
    [saveChanges, showToast]
  );

  const finishTodayWorkout = () => {
    const dayData = ROUTINE_DATA[selectedDay];
    if (!dayData) return;
    const targetKey = selectedDateKey;
    const summary = {
      date: targetKey,
      dayId: selectedDay,
      title: dayData.title,
      week: selectedWeek,
      block: weekBlock,
      ...summarizeWorkout(CATALOG, logs, targetKey)
    };
    saveChanges({ ...planPatch(exercises), completedDays: { ...completedDays, [targetKey]: summary } });
    setFinishSummary(summary);
  };

  const { totalWorkouts, completedCountByDay } = useMemo(() => {
    const counts = {};
    const days = Object.values(completedDays);
    for (const day of days) {
      if (day?.dayId) counts[day.dayId] = (counts[day.dayId] || 0) + 1;
    }
    return { totalWorkouts: days.length, completedCountByDay: counts };
  }, [completedDays]);

  const exportBackupJSON = () => {
    const blob = new Blob([JSON.stringify({ logs, notes, completedDays, dayPlans, settings }, null, 2)], {
      type: 'application/json'
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rutina-pro-backup-${toDateKey(new Date())}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Copia de seguridad descargada', 'emerald');
  };

  const importBackupJSON = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!parsed || typeof parsed !== 'object') throw new Error('invalid');
        saveChanges((current) => ({
          logs: parsed.logs || current.logs,
          notes: parsed.notes || current.notes,
          dayPlans: parsed.dayPlans || current.dayPlans,
          completedDays: parsed.completedDays || current.completedDays,
          settings: { ...current.settings, ...parsed.settings }
        }));
        showToast('Copia restaurada con éxito', 'emerald');
      } catch (err) {
        showToast('Archivo JSON inválido', 'amber');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const resetAllData = () => {
    saveChanges({ logs: {}, notes: {}, completedDays: {}, dayPlans: {} });
    setActiveExercise(null);
    setConfirmReset(false);
    showToast('Datos restablecidos a referencias iniciales', 'amber');
  };

  const currentDayInfo = DAY_NAMES.find((d) => d.id === selectedDay);
  const currentRoutine = ROUTINE_DATA[selectedDay];
  const outsidePlan = [...(selectedEntries?.keys() || [])].filter(id => !exercises.some(ex => ex.id === id));
  const doneInDayCount = exercises.filter(ex => isComplete(selectedEntries?.get(ex.id))).length;

  return (
    <div className="min-h-screen nova-bg text-slate-100 font-sans selection:bg-blue-500/35 pb-28">
      <div className="max-w-lg mx-auto min-h-screen flex flex-col relative">
        {/* HEADER */}
        <header className="sticky top-0 z-30 bg-[#060a16]/65 backdrop-blur-2xl border-b border-white/10 px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full nova-orb flex items-center justify-center">
                <Dumbbell className="w-5 h-5 text-white drop-shadow" />
              </div>
              <div>
                <h1 className="text-base font-extrabold tracking-tight leading-none text-white">
                  Rutina Pro{' '}
                  <span className="bg-gradient-to-r from-sky-200 via-blue-300 to-blue-400 bg-clip-text text-transparent">
                    A/B
                  </span>
                </h1>
                <p className="text-[11px] text-blue-100/70 mt-0.5">
                  {formatHumanDate(selectedDateKey)} · Sem {selectedWeek} ({weekBlock})
                </p>
              </div>
            </div>

            <button
              onClick={() => setActiveTab('settings')}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/[0.06] hover:bg-white/[0.1] border border-white/15 backdrop-blur-md text-[11px] text-slate-100 transition-colors"
              title={syncError || 'Estado de sincronización con Firebase'}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  syncStatus === 'synced'
                    ? 'bg-green-400 shadow-[0_0_8px_rgba(74,222,128,0.85)]'
                    : syncStatus === 'syncing' || syncStatus === 'connecting'
                    ? 'bg-amber-400 animate-pulse'
                    : 'bg-rose-400'
                }`}
              />
              <span>
                {syncStatus === 'synced'
                  ? 'Nube OK'
                  : syncStatus === 'syncing' || syncStatus === 'connecting'
                  ? 'Sincronizando'
                  : 'Solo local'}
              </span>
            </button>
          </div>
        </header>

        {/* CONTENIDO */}
        <main className="flex-1 px-4 py-4 space-y-4">
          {activeTab === 'today' && (
            <>
              {/* Selector Mes y Semanas reales */}
              <div className="nova-glass border rounded-2xl p-2.5 space-y-2">
                <div className="flex items-center justify-between px-1 gap-2">
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => shiftMonth(-1)}
                      className="p-1 rounded-lg bg-slate-950 border border-slate-800 text-slate-300 hover:border-slate-700 active:scale-95"
                      title="Mes anterior"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                    <span className="text-xs font-extrabold text-slate-100 px-1.5 min-w-[116px] text-center">
                      {MONTH_NAMES_ES[viewMonth.month]} {viewMonth.year}
                    </span>
                    <button
                      onClick={() => shiftMonth(1)}
                      className="p-1 rounded-lg bg-slate-950 border border-slate-800 text-slate-300 hover:border-slate-700 active:scale-95"
                      title="Mes siguiente"
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {!isToday && (
                      <button
                        onClick={() => selectDate(todayKey)}
                        className="px-2 py-0.5 rounded-full bg-sky-500/15 border border-sky-500/30 text-[10px] font-bold text-sky-300 active:scale-95"
                      >
                        Hoy
                      </button>
                    )}
                    <span className="text-[11px] font-bold text-emerald-400">Bloque {weekBlock}</span>
                  </div>
                </div>

                <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                  {monthWeeks.map((w) => {
                    const active = activeWeekObj?.index === w.index;
                    const hasCurrentToday = w.days.some((d) => d.key === todayKey);
                    const hasCompletedInWeek = w.days.some((d) => completedDays[d.key] || byDate.has(d.key));
                    return (
                      <button
                        key={`${viewMonth.year}-${viewMonth.month}-${w.index}`}
                        onClick={() => selectWeekInMonth(w)}
                        className={`flex-1 min-w-[66px] py-1.5 px-1 rounded-xl transition-all active:scale-95 border flex flex-col items-center leading-tight ${
                          active
                            ? 'bg-emerald-500 text-white border-emerald-400 shadow-lg shadow-emerald-500/20'
                            : hasCurrentToday
                            ? 'bg-slate-950 text-slate-100 border-emerald-500/40'
                            : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-700'
                        }`}
                      >
                        <span className="text-[11px] font-extrabold">
                          S{w.index} · {w.block}
                        </span>
                        <span className={`text-[9px] font-semibold mt-0.5 ${active ? 'text-blue-100/90' : 'text-slate-500'}`}>
                          {w.rangeLabel}
                        </span>
                        {hasCompletedInWeek && (
                          <span
                            className={`w-1.5 h-1.5 rounded-full mt-1 ${
                              active ? 'bg-white/80' : 'bg-emerald-400'
                            }`}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Selector L-D con fecha real de la semana */}
              <div className="flex items-center justify-between gap-1.5 overflow-x-auto no-scrollbar pb-1">
                {(activeWeekObj?.days || []).map((slot) => {
                  const d = DAY_NAMES[slot.dayOfWeek - 1];
                  const active = slot.key === selectedDateKey;
                  const slotIsToday = slot.key === todayKey;
                  const slotCompleted = Boolean(completedDays[slot.key]);
                  const slotHasLogs = byDate.has(slot.key);
                  return (
                    <button
                      key={slot.key}
                      onClick={() => {
                        setSelectedDateKey(slot.key);
                                          }}
                      className={`flex-1 min-w-[44px] py-2 rounded-2xl flex flex-col items-center justify-center transition-all active:scale-95 border tabular-nums ${
                        active
                          ? 'bg-gradient-to-b from-blue-500/30 to-blue-600/10 border-blue-400 text-blue-200 shadow-[0_6px_18px_-6px_rgba(59,130,246,0.55),inset_0_1px_0_rgba(255,255,255,0.2)]'
                          : slotIsToday
                          ? 'nova-card border-sky-400/50 text-sky-300'
                          : 'nova-card text-slate-400 hover:border-white/15'
                      } ${!slot.inMonth && !active ? 'opacity-45' : ''}`}
                    >
                      <span className="text-[10px] font-bold uppercase">{d.short}</span>
                      <span className={`text-sm font-extrabold leading-none mt-1 ${active ? 'text-white' : 'text-slate-100'}`}>
                        {slot.dayNum}
                      </span>
                      <div className="flex items-center gap-0.5 mt-1.5 h-1.5">
                        {(slotCompleted || slotHasLogs) && (
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              slotCompleted ? 'bg-[#34d399]' : 'bg-[#34d399]/55'
                            }`}
                          />
                        )}
                        {d.kneeAlert && !slotCompleted && <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />}
                        {d.isRest && !slotCompleted && !slotHasLogs && (
                          <span className="w-1.5 h-1.5 rounded-full bg-slate-600" />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              {currentDayInfo?.isRest ? (
                <div className="rounded-3xl nova-card-hero p-8 text-center space-y-3 nova-fade-in">
                  <div className="w-14 h-14 mx-auto rounded-full nova-orb flex items-center justify-center">
                    <Sparkles className="w-7 h-7 text-white drop-shadow" />
                  </div>
                  <h2 className="text-xl font-extrabold">Domingo · Descanso Total</h2>
                  <p className="text-sm text-slate-300/80 max-w-xs mx-auto leading-relaxed">
                    Hoy toca recuperar articulaciones (especialmente la rodilla derecha), dormir bien y caminar ligero si te apetece.
                  </p>
                </div>
              ) : (
                <>
                  <div className="rounded-3xl nova-card-hero p-4 overflow-hidden relative nova-fade-in">
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap mb-2">
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/10 border border-white/15 text-blue-100 text-[11px] font-bold">
                            {currentDayInfo.name} {selectedDateObj.getDate()} {MONTH_SHORT_ES[selectedDateObj.getMonth()]} · {currentDayInfo.badge}
                          </span>
                          {isFutureDate && (
                            <span className="px-2 py-0.5 rounded-full bg-sky-500/15 border border-sky-400/30 text-sky-200 text-[10px] font-bold">
                              Futuro
                            </span>
                          )}
                          {isPastDate && (
                            <span className="px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-slate-300 text-[10px] font-bold">
                              Pasado
                            </span>
                          )}
                          {completedDays[selectedDateKey] && (
                            <span className="px-2 py-0.5 rounded-full bg-[#22c55e] text-slate-950 text-[10px] font-extrabold shadow-sm shadow-green-500/40">
                              ✓ COMPLETADO
                            </span>
                          )}
                        </div>
                        <h2 className="text-xl font-extrabold tracking-tight text-white">{currentRoutine.title}</h2>
                        <p className="text-xs text-blue-100/70 mt-1">{currentRoutine.subtitle}</p>
                      </div>
                      <DayProgressRing done={doneInDayCount} total={exercises.length} />
                    </div>

                    <PlanInfo />
                    {currentRoutine.kneeBanner && (
                      <div className="mt-3.5 p-3 rounded-2xl bg-amber-500/10 border border-amber-400/25 flex items-start gap-2.5">
                        <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                        <p className="text-xs text-amber-100/95 leading-relaxed">{currentRoutine.kneeBanner}</p>
                      </div>
                    )}

                    <div className="mt-3.5 h-1 w-full rounded-full bg-white/10 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          doneInDayCount >= exercises.length && exercises.length > 0
                            ? 'bg-gradient-to-r from-[#34d399] to-[#22c55e]'
                            : 'bg-gradient-to-r from-sky-400 via-blue-400 to-indigo-400'
                        }`}
                        style={{
                          width: `${
                            exercises.length > 0
                              ? Math.round((doneInDayCount / exercises.length) * 100)
                              : 0
                          }%`
                        }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-extrabold">Ejercicios · {exercises.length}</h3>
                    <button onClick={() => setPicker({})} className="flex items-center gap-1.5 rounded-xl border border-blue-400/30 bg-blue-400/10 px-3 py-2.5 text-xs font-bold text-blue-200">
                      <Plus className="w-4 h-4" /> Añadir ejercicio
                    </button>
                  </div>
                  <div className="space-y-3">
                    {exercises.map((ex, idx) => (
                      <ExerciseCard
                        key={ex.id}
                        ex={ex}
                        idx={idx}
                        blk={ex.block}
                        lastW={getLastWeightForExercise(ex)}
                        complete={isComplete(selectedEntries?.get(ex.id))}
                        entry={selectedEntries?.get(ex.id)}
                        onOpen={openExerciseModal}
                        onChange={replacing => setPicker({ replacing })}
                        onToggleBlock={item => editPlan(item, choose(item, item.block === 'A' ? 'B' : 'A'))}
                      />
                    ))}
                    {outsidePlan.length > 0 && (
                      <p className="text-xs text-slate-400 leading-relaxed">
                        Hay series guardadas fuera del plan que siguen contando en el resumen. Puedes recuperar el ejercicio desde «Añadir ejercicio».
                      </p>
                    )}
                    {!exercises.length && <p className="text-center text-sm text-slate-400 py-4">Añade ejercicios para preparar tu sesión.</p>}
                  </div>

                  <button
                    onClick={finishTodayWorkout}
                    className="w-full mt-2 py-4 rounded-2xl nova-btn-primary font-extrabold text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition-all"
                  >
                    <CheckCircle2 className="w-5 h-5" />
                    {isToday
                      ? 'Finalizar entreno de hoy'
                      : `Finalizar entreno (${selectedDateObj.getDate()} ${MONTH_SHORT_ES[selectedDateObj.getMonth()]})`}
                  </button>
                </>
              )}
            </>
          )}

          {activeTab === 'calendar' && (
            <div className="space-y-4 nova-fade-in">
              <div className="rounded-3xl nova-card p-4 space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-extrabold leading-tight text-white">
                      {MONTH_NAMES_ES[viewMonth.month]} {viewMonth.year}
                    </h2>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Semanas impares: Bloque A · Semanas pares: Bloque B
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => shiftMonth(-1)}
                      className="p-2 rounded-xl nova-inset text-slate-300 hover:text-white active:scale-95 transition-all"
                      title="Mes anterior"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => selectDate(todayKey)}
                      className="px-2.5 py-2 rounded-xl nova-inset text-[11px] font-extrabold text-blue-300 hover:text-blue-200 active:scale-95 transition-all"
                    >
                      Hoy
                    </button>
                    <button
                      onClick={() => shiftMonth(1)}
                      className="p-2 rounded-xl nova-inset text-slate-300 hover:text-white active:scale-95 transition-all"
                      title="Mes siguiente"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-[44px_repeat(7,1fr)] gap-1 text-center text-[10px] font-bold text-slate-500 pt-1">
                  <span>SEM</span>
                  {DAY_NAMES.map((d) => (
                    <span key={d.id}>{d.short}</span>
                  ))}
                </div>

                <div className="space-y-1.5 tabular-nums">
                  {monthWeeks.map((w) => (
                    <div
                      key={`cal-${viewMonth.year}-${viewMonth.month}-${w.index}`}
                      className="grid grid-cols-[44px_repeat(7,1fr)] gap-1 items-center"
                    >
                      <span
                        className={`text-[10px] font-extrabold text-center py-1 rounded-lg border ${
                          w.block === 'A'
                            ? 'bg-blue-500/10 border-blue-400/25 text-blue-300'
                            : 'bg-indigo-500/10 border-indigo-400/25 text-indigo-300'
                        }`}
                      >
                        S{w.index}·{w.block}
                      </span>
                      {w.days.map((slot) => {
                        const slotIsToday = slot.key === todayKey;
                        const slotSelected = slot.key === selectedDateKey;
                        const slotDone = Boolean(completedDays[slot.key]);
                        const slotPartial = !slotDone && byDate.has(slot.key);
                        return (
                          <button
                            key={slot.key}
                            onClick={() => {
                              selectDate(slot.key);
                              setActiveTab('today');
                            }}
                            className={`h-9 rounded-xl text-xs font-extrabold flex flex-col items-center justify-center transition-all active:scale-95 border ${
                              slotDone
                                ? 'bg-[#22c55e] text-slate-950 border-[#4ade80] shadow-[0_0_12px_rgba(34,197,94,0.38)]'
                                : slotPartial
                                ? 'bg-[#22c55e]/20 text-[#86efac] border-[#22c55e]/45'
                                : slotSelected
                                ? 'bg-blue-500/25 text-white border-blue-400'
                                : slotIsToday
                                ? 'bg-sky-500/15 text-sky-200 border-sky-400/60'
                                : 'nova-inset text-slate-300 hover:border-white/15'
                            } ${!slot.inMonth ? 'opacity-35' : ''}`}
                          >
                            <span>{slot.dayNum}</span>
                          </button>
                        );
                      })}
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-1 text-[10px] text-slate-400">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded bg-[#22c55e] inline-block" /> Completado
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded bg-[#22c55e]/30 border border-[#22c55e]/55 inline-block" /> Con series
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded bg-sky-500/20 border border-sky-400/60 inline-block" /> Hoy
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-1">
                  Distribución semanal (pulsa para ir al día de esta semana)
                </h3>
                {DAY_NAMES.map((d) => {
                  const completedCount = completedCountByDay[d.id] || 0;
                  return (
                    <button
                      key={d.id}
                      onClick={() => {
                        const slot = activeWeekObj?.days.find((s) => s.dayOfWeek === d.id);
                        if (slot) selectDate(slot.key);
                        setActiveTab('today');
                      }}
                      className="w-full rounded-2xl nova-card hover:border-blue-400/40 p-3.5 flex items-center justify-between text-left transition-all active:scale-[0.99]"
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-10 h-10 rounded-xl flex items-center justify-center font-extrabold text-sm border ${
                            d.isRest
                              ? 'bg-white/5 border-white/10 text-slate-400'
                              : d.kneeAlert
                              ? 'bg-amber-500/15 text-amber-300 border-amber-400/30'
                              : 'bg-blue-500/15 text-blue-300 border-blue-400/25'
                          }`}
                        >
                          {d.short}
                        </div>
                        <div>
                          <p className="text-xs text-slate-400 font-semibold">
                            {d.name} · {d.badge}
                          </p>
                          <p className="text-sm font-bold text-white">{d.title}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {completedCount > 0 && (
                          <span className="px-2 py-0.5 rounded-full bg-[#22c55e]/15 border border-[#22c55e]/30 text-[#4ade80] text-[11px] font-extrabold tabular-nums">
                            {completedCount}×
                          </span>
                        )}
                        <ChevronRight className="w-4 h-4 text-slate-500" />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'progress' && (
            <div className="space-y-4 nova-fade-in">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl nova-card p-4 relative overflow-hidden">
                  <div className="flex items-center gap-2 text-blue-300 mb-1">
                    <Flame className="w-4 h-4" />
                    <span className="text-[11px] font-extrabold uppercase tracking-wider">Sesiones</span>
                  </div>
                  <p className="text-3xl font-extrabold text-white tabular-nums">{totalWorkouts}</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">completadas</p>
                </div>
                <div className="rounded-2xl nova-card p-4 relative overflow-hidden">
                  <div className="flex items-center gap-2 text-amber-300 mb-1">
                    <Award className="w-4 h-4" />
                    <span className="text-[11px] font-extrabold uppercase tracking-wider">Ejercicios</span>
                  </div>
                  <p className="text-3xl font-extrabold text-white tabular-nums">{exercisesWithHistoryCount}</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">con historial</p>
                </div>
              </div>

              <div className="rounded-2xl nova-card p-3.5">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Selecciona ejercicio para ver evolución
                </label>
                <select
                  value={selectedProgressExId}
                  onChange={(e) => setSelectedProgressExId(e.target.value)}
                  className="w-full rounded-xl nova-inset px-3 py-2.5 text-sm font-semibold text-slate-100 focus:outline-none focus:border-blue-400"
                >
                  {ZONES.map(zone => {
                    const options = CATALOG.filter(ex => zones(ex, 'A')[0] === zone);
                    return options.length > 0 && (
                      <optgroup key={zone} label={zone} className="bg-[#070b15]">
                        {options.map(ex => (
                          <option key={ex.id} value={ex.id}>
                            {ex.dayId && `D${ex.dayId} · `}{ex.variantA.name}{ex.variantB && ` / ${ex.variantB.name}`}
                          </option>
                        ))}
                      </optgroup>
                    );
                  })}
                </select>
              </div>

              <WeightProgressChart history={logs[selectedProgressExId]} />

              <div className="rounded-2xl nova-card p-3.5 space-y-2.5">
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-1">Historial reciente</h3>
                <HistoryList
                  entries={logs[selectedProgressExId]}
                  exId={selectedProgressExId}
                  onDelete={deleteHistoryEntry}
                  emptyText="Sin registros guardados todavía."
                />
              </div>
            </div>
          )}

          {activeTab === 'settings' && (
            <div className="space-y-4 nova-fade-in">
              <div className="rounded-2xl nova-card-hero p-4 flex items-start gap-3">
                <div className="w-10 h-10 rounded-full nova-orb flex items-center justify-center shrink-0">
                  <HardDrive className="w-5 h-5 text-white drop-shadow" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-white">Sincronización híbrida (Nube + Local)</h3>
                  <p className="text-xs text-blue-100/75 mt-1 leading-relaxed">
                    Tus pesos, series y notas se guardan al instante en este dispositivo (modo sin conexión) y se sincronizan automáticamente con Firebase entre navegadores y dispositivos.
                  </p>
                </div>
              </div>

              <div className="rounded-2xl nova-card p-4 space-y-3">
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Temporizador de descanso</h3>
                <div className="grid grid-cols-4 gap-2 tabular-nums">
                  {REST_PRESETS.map((s) => (
                    <button
                      key={s}
                      onClick={() => saveChanges({ settings: { ...settings, defaultRestSec: s } })}
                      className={`py-2.5 rounded-xl text-xs font-extrabold border transition-all active:scale-95 ${
                        settings.defaultRestSec === s
                          ? 'nova-btn-primary'
                          : 'nova-inset text-slate-300 hover:border-white/15'
                      }`}
                    >
                      {s}s
                    </button>
                  ))}
                </div>
                <button
                  onClick={() => saveChanges({ settings: { ...settings, soundEnabled: !settings.soundEnabled } })}
                  className="w-full py-3 px-3.5 rounded-xl nova-inset hover:border-white/15 transition-colors flex items-center justify-between text-xs font-semibold"
                >
                  <span>Alerta sonora al terminar descanso</span>
                  {settings.soundEnabled ? (
                    <Volume2 className="w-4 h-4 text-blue-400" />
                  ) : (
                    <VolumeX className="w-4 h-4 text-slate-500" />
                  )}
                </button>
              </div>

              <div className="rounded-2xl nova-card p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Sincronización Firebase</h3>
                  <span
                    className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full border ${
                      syncStatus === 'synced'
                        ? 'bg-[#22c55e]/15 text-[#4ade80] border-[#22c55e]/35'
                        : syncStatus === 'syncing' || syncStatus === 'connecting'
                        ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                        : 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                    }`}
                  >
                    {syncStatus === 'synced'
                      ? 'Conectado'
                      : syncStatus === 'syncing' || syncStatus === 'connecting'
                      ? 'Sincronizando...'
                      : 'Error / Offline'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Usa el mismo <strong className="text-slate-200">código de sincronización</strong> en todos tus
                  dispositivos y navegadores para compartir pesos, series y notas en tiempo real.
                </p>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={syncIdDraft}
                    onChange={(e) => setSyncIdDraft(e.target.value)}
                    placeholder="rutina-vicmac"
                    className="flex-1 min-w-0 rounded-xl nova-inset px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-blue-400"
                  />
                  <button
                    onClick={applySyncId}
                    className="px-4 py-2 rounded-xl nova-btn-primary text-xs font-extrabold shrink-0 active:scale-95 transition-all"
                  >
                    Aplicar
                  </button>
                </div>
                {syncError && (
                  <p className="text-[11px] text-amber-300 bg-amber-500/10 border border-amber-500/20 rounded-xl px-3 py-2">
                    {syncError}
                  </p>
                )}
                <button
                  onClick={() => {
                    saveChanges({}, true);
                    showToast('Sincronizando con Firebase...', 'emerald');
                  }}
                  className="w-full py-2.5 rounded-xl nova-inset hover:border-white/15 transition-colors text-slate-200 text-xs font-bold"
                >
                  Forzar subida a la nube ahora
                </button>
              </div>

              <div className="rounded-2xl nova-card p-4 space-y-2.5">
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Copia de seguridad</h3>
                <button
                  onClick={exportBackupJSON}
                  className="w-full py-3 rounded-xl bg-blue-500/15 hover:bg-blue-500/20 border border-blue-400/30 text-blue-200 text-xs font-bold flex items-center justify-center gap-2 transition-colors"
                >
                  <Download className="w-4 h-4" />
                  Exportar progreso (JSON)
                </button>
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full py-3 rounded-xl nova-inset hover:border-white/15 text-slate-200 text-xs font-bold flex items-center justify-center gap-2 transition-colors"
                >
                  <Upload className="w-4 h-4" />
                  Importar copia (JSON)
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json"
                  onChange={importBackupJSON}
                  className="hidden"
                />
              </div>

              <div className="rounded-2xl nova-card p-4">
                {!confirmReset ? (
                  <button
                    onClick={() => setConfirmReset(true)}
                    className="w-full py-3 rounded-xl bg-amber-500/10 hover:bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs font-bold transition-colors"
                  >
                    Restablecer datos y volver a pesos iniciales
                  </button>
                ) : (
                  <div className="space-y-2">
                    <p className="text-xs text-amber-200 text-center font-semibold">
                      ¿Seguro? Esto borrará tu historial guardado en este dispositivo.
                    </p>
                    <div className="flex gap-2">
                      <button
                        onClick={() => setConfirmReset(false)}
                        className="flex-1 py-2.5 rounded-xl nova-inset text-xs font-bold"
                      >
                        Cancelar
                      </button>
                      <button
                        onClick={resetAllData}
                        className="flex-1 py-2.5 rounded-xl bg-amber-500 text-slate-950 text-xs font-extrabold"
                      >
                        Sí, borrar
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <div className="rounded-2xl nova-card p-4 space-y-1.5 text-[11px] text-slate-400">
                <p className="text-xs font-bold text-slate-200">Créditos de las demostraciones</p>
                <p>Imágenes de <a href="https://github.com/hitmanrepo/open-exercise-illustrations" target="_blank" rel="noreferrer" className="text-blue-300 underline">Open Exercise Illustrations</a> bajo <a href="https://creativecommons.org/publicdomain/zero/1.0/" target="_blank" rel="noreferrer" className="text-blue-300 underline">CC0 1.0</a>. Generadas con IA. El equipo y la ejecución pueden variar.</p>
                <p className="leading-relaxed">
                  Ilustraciones de ejercicios procedentes de{' '}
                  <a
                    href="https://github.com/bryllim/workout-guide"
                    target="_blank"
                    rel="noreferrer"
                    className="text-blue-400 underline underline-offset-2"
                  >
                    Workout Guide (Bryl Lim)
                  </a>
                  , basadas en el trabajo original de{' '}
                  <a
                    href="https://github.com/everkinetic/data"
                    target="_blank"
                    rel="noreferrer"
                    className="text-blue-400 underline underline-offset-2"
                  >
                    Everkinetic
                  </a>
                  , bajo licencia{' '}
                  <a
                    href="https://creativecommons.org/licenses/by-sa/4.0/"
                    target="_blank"
                    rel="noreferrer"
                    className="text-blue-400 underline underline-offset-2"
                  >
                    CC BY-SA 4.0
                  </a>
                  .
                </p>
              </div>
            </div>
          )}
        </main>


        {restTimer && (
          <RestTimer
            key={restTimer.endTime}
            timer={restTimer}
            inModal={Boolean(activeExercise)}
            soundEnabled={settings.soundEnabled}
            onClose={closeRestTimer}
            showToast={showToast}
          />
        )}

        {/* DOCK FLOTANTE INFERIOR */}
        <nav className="fixed bottom-3 left-1/2 -translate-x-1/2 w-[calc(100%-1.5rem)] max-w-md z-30 rounded-full nova-dock p-1.5">
          <div className="grid grid-cols-4 gap-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`flex flex-col items-center gap-0.5 py-2 rounded-full transition-all duration-200 ${
                    active
                      ? 'text-white bg-gradient-to-b from-blue-500/35 to-blue-600/15 border border-blue-400/40 shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_4px_14px_rgba(37,99,235,0.35)]'
                      : 'text-slate-400 hover:text-slate-200 border border-transparent'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span className="text-[10px] font-extrabold tracking-tight">{item.label}</span>
                </button>
              );
            })}
          </div>
        </nav>

        {picker && (
          <ExercisePicker date={selectedDateKey} replacing={picker.replacing} exercises={exercises}
            entries={selectedEntries} onClose={() => setPicker(null)} onChange={ex => editPlan(picker.replacing, ex)} />
        )}

        {/* MODAL EJERCICIO */}
        {activeExercise && (() => {
          const activeBlock = activeExercise.block;
          const step = weightStep(activeExercise);
          const completedSets = draftSets.filter(s => s.done).length;
          const activeVariantName = activeBlock === 'A' ? activeExercise.variantA.name : activeExercise.variantB.name;
          return (
          <div
            onClick={() => setActiveExercise(null)}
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
                    Bloque {activeBlock} · {activeExercise.muscle}
                  </span>
                  <h2 className="text-base font-extrabold leading-snug mt-0.5 text-white">
                    {activeVariantName}
                  </h2>
                </div>
                <button
                  onClick={() => setActiveExercise(null)}
                  className="p-2 rounded-full bg-white/[0.07] hover:bg-white/[0.12] border border-white/10 text-slate-300 shrink-0 transition-colors"
                >
                  <XIcon className="w-4 h-4" />
                </button>
              </div>

              <div
                className={`flex-1 overflow-y-auto p-4 space-y-4 ${
                  restTimer ? 'pb-24' : ''
                }`}
              >
                <ExerciseDiagram
                  type={activeExercise.diagram}
                  exerciseId={activeExercise.id}
                  variant={activeBlock}
                  label={activeVariantName}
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
                    <div className="rounded-xl nova-inset px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px] tabular-nums">
                      <span className="text-slate-400">
                        Objetivo <strong className="text-slate-100">{activeExercise.setsRange}</strong>
                      </span>
                      <span className="text-blue-300 font-extrabold">
                        Ajuste ±{step} kg
                      </span>
                    </div>

                    <div className="grid grid-cols-[22px_1fr_1fr_36px] gap-1 px-1 text-[10px] font-extrabold uppercase tracking-wider">
                      <span className="text-slate-500 text-center">#</span>
                      <span className="text-blue-300 flex items-center justify-center gap-1">
                        <Dumbbell className="w-3 h-3" /> PESO (kg)
                      </span>
                      <span className="text-sky-300 flex items-center justify-center gap-1">
                        <RotateCcw className="w-3 h-3" /> REPS
                      </span>
                      <span className="text-slate-500 text-center">OK</span>
                    </div>

                    {draftSets.map((s, idx) => (
                      <div
                        key={idx}
                        className={`px-1 py-2 rounded-2xl border grid grid-cols-[22px_1fr_1fr_36px] items-center gap-1 transition-colors tabular-nums ${
                          s.done
                            ? 'bg-[#22c55e]/12 border-[#22c55e]/45'
                            : 'nova-inset'
                        }`}
                      >
                        <span className={`text-xs font-extrabold text-center ${s.done ? 'text-[#4ade80]' : 'text-slate-400'}`}>
                          S{idx + 1}
                        </span>

                        <div className="min-w-0 flex items-center gap-0.5 min-[375px]:gap-1 justify-center">
                          <button
                            onClick={() => updateDraftSet(idx, 'weight', -step, true)}
                            aria-label={`Restar ${step} kg a serie ${idx + 1}`}
                            className="w-6 min-[350px]:w-7 h-9 rounded-lg bg-white/[0.07] hover:bg-white/[0.12] text-slate-200 flex items-center justify-center active:scale-95 shrink-0"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <div className="relative flex min-w-0 items-center bg-black/40 border border-blue-400/35 rounded-lg px-0.5 h-9">
                            <input
                              type="number"
                              step={step}
                              aria-label={`Peso serie ${idx + 1}`}
                              onKeyDown={e => {
                                if (['ArrowDown', 'ArrowUp'].includes(e.key)) {
                                  e.preventDefault();
                                  updateDraftSet(idx, 'weight', e.key === 'ArrowUp' ? step : -step, true);
                                }
                              }}
                              value={s.weight}
                              onChange={(e) => updateDraftSet(idx, 'weight', e.target.value, false)}
                              className="min-w-0 w-11 text-center bg-transparent text-xs font-extrabold text-blue-200 focus:outline-none"
                            />
                            <span className="hidden min-[420px]:inline text-[10px] font-bold text-blue-400/80 ml-0.5">kg</span>
                          </div>
                          <button
                            onClick={() => updateDraftSet(idx, 'weight', step, true)}
                            aria-label={`Sumar ${step} kg a serie ${idx + 1}`}
                            className="w-6 min-[350px]:w-7 h-9 rounded-lg bg-white/[0.07] hover:bg-white/[0.12] text-slate-200 flex items-center justify-center active:scale-95 shrink-0"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>

                        <div className="min-w-0 flex items-center gap-0.5 min-[375px]:gap-1 justify-center">
                          <button
                            onClick={() => updateDraftSet(idx, 'reps', -1, true)}
                            className="w-6 min-[350px]:w-7 h-9 rounded-lg bg-white/[0.07] hover:bg-white/[0.12] text-slate-200 flex items-center justify-center active:scale-95 shrink-0"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <div className="relative flex min-w-0 items-center bg-black/40 border border-sky-400/35 rounded-lg px-0.5 h-9">
                            <input
                              type="number"
                              aria-label={`Repeticiones serie ${idx + 1}`}
                              value={s.reps}
                              onChange={(e) => updateDraftSet(idx, 'reps', e.target.value, false)}
                              className="min-w-0 w-9 text-center bg-transparent text-xs font-extrabold text-sky-200 focus:outline-none"
                            />
                            <span className="hidden min-[420px]:inline text-[10px] font-bold text-sky-400/80 ml-0.5">reps</span>
                          </div>
                          <button
                            onClick={() => updateDraftSet(idx, 'reps', 1, true)}
                            className="w-6 min-[350px]:w-7 h-9 rounded-lg bg-white/[0.07] hover:bg-white/[0.12] text-slate-200 flex items-center justify-center active:scale-95 shrink-0"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>

                        <button
                          aria-label={`Completar serie ${idx + 1}`}
                          aria-pressed={s.done}
                          onClick={() => toggleDraftSetDone(idx)}
                          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-all active:scale-95 ${
                            s.done
                              ? 'bg-[#22c55e] text-slate-950 shadow-md shadow-green-500/40'
                              : 'bg-white/[0.07] text-slate-400 hover:text-white'
                          }`}
                        >
                          <Check className="w-4 h-4" />
                        </button>
                      </div>
                    ))}

                    <button
                      onClick={() =>
                        setDraftSets((prev) => [
                          ...prev,
                          prev[prev.length - 1]
                            ? { ...prev[prev.length - 1], done: false }
                            : { weight: 10, reps: 10, done: false }
                        ])
                      }
                      className="w-full py-2.5 rounded-xl nova-inset border-dashed border-white/15 hover:border-white/25 text-xs font-bold text-slate-300 flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Plus className="w-4 h-4" />
                      Añadir serie
                    </button>

                    {draftSets.length > activeExercise.defaultSets && !draftSets[draftSets.length - 1].done && (
                      <button onClick={() => setDraftSets(prev => prev.slice(0, -1))} className="w-full text-xs text-slate-400 py-2">Quitar última serie extra</button>
                    )}
                    <button
                      onClick={saveExerciseLog}
                      className="w-full py-3.5 mt-2 rounded-2xl nova-btn-primary font-extrabold text-sm active:scale-[0.98] transition-all"
                    >
                      Guardar series marcadas ({completedSets}/{draftSets.length})
                    </button>
                  </div>
                )}

                {modalTab === 'cue' && (
                  <div className="space-y-3">
                    {activeExercise.kneeNote && (
                      <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-400/30">
                        <p className="text-[11px] font-bold uppercase text-amber-300 flex items-center gap-1.5 mb-1">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          Ajuste rodilla derecha
                        </p>
                        <p className="text-xs text-amber-100 leading-relaxed">{activeExercise.kneeNote}</p>
                      </div>
                    )}

                    <div className="rounded-2xl nova-inset p-3.5 space-y-2.5 text-xs leading-relaxed">
                      <div>
                        <span className="font-bold text-blue-300">Clave técnica: </span>
                        <span className="text-slate-200">{activeExercise.cue}</span>
                      </div>
                      <div>
                        <span className="font-bold text-slate-100">Preparación: </span>
                        <span className="text-slate-400">{activeExercise.prep}</span>
                      </div>
                      <div>
                        <span className="font-bold text-slate-100">Ejecución: </span>
                        <span className="text-slate-400">{activeExercise.exec}</span>
                      </div>
                      <div>
                        <span className="font-bold text-amber-300">Error común: </span>
                        <span className="text-slate-400">{activeExercise.mistake}</span>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                        Notas personales (auto-guardado)
                      </label>
                      <textarea
                        rows={3}
                        value={notes[activeExercise.id] || ''}
                        onChange={(e) =>
                          saveChanges({ notes: { ...notes, [activeExercise.id]: e.target.value } })
                        }
                        placeholder="Ej: Asiento altura 4, agarre neutro, pies altos..."
                        className="w-full rounded-xl nova-inset p-3 text-xs text-slate-200 focus:outline-none focus:border-blue-400"
                      />
                    </div>
                  </div>
                )}

                {modalTab === 'history' && (
                  <div className="space-y-3">
                    <WeightProgressChart history={logs[activeExercise.id]} />
                    <HistoryList
                      entries={logs[activeExercise.id]}
                      exId={activeExercise.id}
                      onDelete={deleteHistoryEntry}
                      emptyText="Aún no hay series guardadas en este ejercicio."
                    />
                  </div>
                )}
              </div>
            </div>
          </div>
          );
        })()}

        {/* RESUMEN FINAL */}
        {finishSummary && (
          <div
            onClick={() => setFinishSummary(null)}
            className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-3xl nova-sheet border p-6 text-center space-y-4"
            >
              <div className="w-16 h-16 mx-auto rounded-full nova-orb flex items-center justify-center">
                <Award className="w-8 h-8 text-white drop-shadow" />
              </div>
              <div>
                <h3 className="text-xl font-extrabold text-white">¡Entreno completado!</h3>
                <p className="text-xs text-slate-400 mt-1">
                  {finishSummary.title} · Sem {finishSummary.week} (Bloque {finishSummary.block})
                </p>
              </div>
              <div className="grid grid-cols-3 gap-2 tabular-nums">
                <div className="p-3 rounded-2xl nova-inset">
                  <p className="text-lg font-extrabold text-blue-300">{finishSummary.volume}</p>
                  <p className="text-[10px] text-slate-400">kg vol.</p>
                </div>
                <div className="p-3 rounded-2xl nova-inset">
                  <p className="text-lg font-extrabold text-white">{finishSummary.setsCount}</p>
                  <p className="text-[10px] text-slate-400">series</p>
                </div>
                <div className="p-3 rounded-2xl nova-inset">
                  <p className="text-lg font-extrabold text-amber-300">{finishSummary.prs}</p>
                  <p className="text-[10px] text-slate-400">PRs</p>
                </div>
              </div>
              <button
                onClick={() => setFinishSummary(null)}
                className="w-full py-3 rounded-2xl nova-btn-primary font-extrabold text-sm active:scale-[0.98] transition-all"
              >
                ¡Genial!
              </button>
            </div>
          </div>
        )}

        {/* TOAST */}
        {toast && (
          <div
            className={`fixed top-16 left-1/2 -translate-x-1/2 z-[70] px-4 py-2.5 w-max max-w-[90vw] rounded-full text-xs font-extrabold shadow-2xl backdrop-blur-xl border ${
              toast.tone === 'amber'
                ? 'bg-amber-950/85 text-amber-200 border-amber-400/40'
                : 'bg-[#08152e]/90 text-blue-100 border-blue-400/45 shadow-blue-500/20'
            }`}
          >
            {toast.message}
          </div>
        )}
      </div>
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App />);
