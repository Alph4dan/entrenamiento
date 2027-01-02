import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  AlertTriangle, Award, CalendarIcon, ChevronLeft, ChevronRight,
  Download, Dumbbell, Flame, HardDrive, Plus, Settings, Sparkles,
  TrendingUp, Upload, XIcon
} from './icons';
import {
  MONTH_NAMES_ES, MONTH_SHORT_ES, formatHumanDate,
  getMonthWeeks, getWeekdayMonSun, parseDateKey, toDateKey
} from './dates';
import { DAY_NAMES, ROUTINE_DATA } from './routine';
import { CATALOG, exercisesForDate, weightStep, withWeightStep } from './planner';
import { ExercisePicker, PlanInfo } from './ExercisePicker';
import { indexHistory, isComplete, summarizeWorkout } from './history';
import { useWorkoutData } from './useWorkoutData';
import { backupPatch } from './backup';
import { DayProgressRing, HistoryList } from './Progress';
import { ProgressChart } from './ProgressChart';
import { ExerciseModal } from './ExerciseModal';
import { ExerciseCard } from './ExerciseCard';
import { ModalDialog } from './ModalDialog';
import { useScrollFade } from './useScrollFade';
import { changePlan, deleteEntry, saveSeries } from './workout';

const NAV_ITEMS = [
  { id: 'today', label: 'Rutina', icon: Dumbbell },
  { id: 'calendar', label: 'Calendario', icon: CalendarIcon },
  { id: 'progress', label: 'Progreso', icon: TrendingUp },
  { id: 'settings', label: 'Ajustes', icon: Settings }
];

const TAB_TITLES = {
  today: 'Rutina',
  calendar: 'Calendario',
  progress: 'Progreso',
  settings: 'Ajustes'
};

const supportsPopover = () =>
  typeof HTMLElement !== 'undefined' && Object.hasOwn(HTMLElement.prototype, 'popover');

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
  const [activeExercise, setActiveExercise] = useState(null);
  const [finishSummary, setFinishSummary] = useState(null);
  const [progressId, setProgressId] = useState(null);
  const progressExercise = useMemo(
    () => CATALOG.find((ex) => (progressId ? ex.id === progressId : logs[ex.id]?.length)) || CATALOG[0],
    [progressId, logs]
  );
  const selectedProgressExId = progressExercise.id;
  const [toast, setToast] = useState(null);
  const [liveAnnouncement, setLiveAnnouncement] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  const toastTimerRef = useRef(null);
  const toastPausedRef = useRef(false);
  const toastElRef = useRef(null);
  const previousFocusRef = useRef(null);
  const fileInputRef = useRef(null);
  const weekScrollerRef = useRef(null);
  const dayScrollerRef = useRef(null);
  const activeWeekBtnRef = useRef(null);

  // Actualizar título del documento al cambiar de pestaña (WCAG 2.4.2)
  useEffect(() => {
    document.title = `${TAB_TITLES[activeTab] || 'Rutina'} · Rutina Pro A/B`;
  }, [activeTab]);

  // Actualizar "hoy" automáticamente si la app queda abierta al cambiar de día
  useEffect(() => {
    const refreshToday = () => {
      const current = toDateKey(new Date());
      setTodayKey((prev) => (prev === current ? prev : current));
    };
    document.addEventListener('visibilitychange', refreshToday);
    return () => document.removeEventListener('visibilitychange', refreshToday);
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

  useScrollFade(weekScrollerRef, `${activeTab}-${viewMonth.year}-${viewMonth.month}`);
  useScrollFade(dayScrollerRef, `${activeTab}-${selectedDateKey}`);

  // Mantener la semana activa visible dentro de la tira horizontal sin desplazar la página
  useEffect(() => {
    if (activeTab !== 'today') return;
    activeWeekBtnRef.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [activeTab, selectedWeek, viewMonth.year, viewMonth.month]);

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

  const dismissToast = useCallback((returnFocus = false) => {
    clearTimeout(toastTimerRef.current);
    const node = toastElRef.current;
    if (node && supportsPopover() && node.matches(':popover-open')) {
      try {
        node.hidePopover();
      } catch {
        // El popover ya estaba cerrado.
      }
    }
    setToast((prev) => (prev ? { ...prev, open: false } : null));
    if (returnFocus && previousFocusRef.current instanceof HTMLElement) {
      previousFocusRef.current.focus();
      previousFocusRef.current = null;
    }
  }, []);

  const scheduleToastDismiss = useCallback(() => {
    clearTimeout(toastTimerRef.current);
    if (toastPausedRef.current) return;
    toastTimerRef.current = setTimeout(() => {
      if (!toastPausedRef.current) dismissToast(false);
    }, 3500);
  }, [dismissToast]);

  const showToast = useCallback(
    (message, tone = 'emerald') => {
      toastPausedRef.current = false;
      setToast({ id: Date.now(), message, tone, open: true });
      if (typeof document.ariaNotify === 'function') {
        document.ariaNotify(message);
      } else {
        setLiveAnnouncement('');
        requestAnimationFrame(() => setLiveAnnouncement(message));
      }
      scheduleToastDismiss();
    },
    [scheduleToastDismiss]
  );

  // Sincronizar popover="manual" nativo cuando hay toast visible
  useEffect(() => {
    const node = toastElRef.current;
    if (!node || !supportsPopover()) return;
    if (toast?.open) {
      if (!node.matches(':popover-open')) {
        try {
          node.showPopover();
        } catch {
          // Fallback visual vía [data-open="true"].
        }
      }
    } else if (node.matches(':popover-open')) {
      try {
        node.hidePopover();
      } catch {
        // Ignorar si ya está cerrado.
      }
    }
  }, [toast]);

  useEffect(() => () => clearTimeout(toastTimerRef.current), []);

  const applySyncId = (event) => {
    event?.preventDefault();
    const cleaned = syncIdDraft.trim().toLowerCase().replace(/[^a-z0-9-_]/g, '-');
    if (!cleaned) {
      showToast('Introduce un código válido', 'amber');
      return;
    }
    setSyncIdDraft(cleaned);
    changeSyncId(cleaned);
    showToast(`Sincronizando con "${cleaned}"`, 'emerald');
  };

  const exercises = useMemo(
    () =>
      exercisesForDate(
        selectedDateKey,
        weekBlock,
        byDate,
        dayPlans[selectedDateKey],
        completedDays[selectedDateKey]
      ),
    [selectedDateKey, weekBlock, byDate, dayPlans, completedDays]
  );

  const workoutDay = useMemo(
    () => ({
      date: selectedDateKey,
      dayId: selectedDay,
      title: ROUTINE_DATA[selectedDay]?.title,
      week: selectedWeek,
      block: weekBlock
    }),
    [selectedDateKey, selectedDay, selectedWeek, weekBlock]
  );

  const editPlan = useCallback(
    (replacing, next) => {
      const list = [...exercises];
      if (replacing) {
        const index = list.findIndex((ex) => ex.id === replacing.id);
        if (index < 0) return;
        list.splice(index, 1, ...(next ? [next] : []));
      } else {
        list.push(next);
      }
      saveChanges((current) => changePlan(current, workoutDay, list));
      setPicker(null);
      showToast(next ? 'Plan actualizado solo para esta fecha' : 'Ejercicio quitado. Historial conservado.');
    },
    [exercises, workoutDay, saveChanges, showToast]
  );

  const openPicker = useCallback((replacing) => setPicker({ replacing }), []);

  const saveExerciseLog = (recorded) => {
    saveChanges((current) => saveSeries(current, workoutDay, exercises, activeExercise, recorded));
  };

  const deleteHistoryEntry = useCallback(
    (exId, entry, options = {}) => {
      saveChanges((current) => deleteEntry(current, exId, entry));
      if (!options.silent) showToast('Registro eliminado', 'amber');
    },
    [saveChanges, showToast]
  );

  const { totalWorkouts, completedCountByDay } = useMemo(() => {
    const counts = {};
    const dates = new Set(byDate.keys());
    for (const [date, day] of Object.entries(completedDays)) {
      if (!day) continue;
      dates.add(date);
      if (day.dayId) counts[day.dayId] = (counts[day.dayId] || 0) + 1;
    }
    return { totalWorkouts: dates.size, completedCountByDay: counts };
  }, [byDate, completedDays]);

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
        saveChanges(
          (current) => {
            const patch = backupPatch(parsed, current.settings);
            if (!patch) throw new Error('invalid');
            return patch;
          },
          { replace: true }
        );
        showToast('Copia restaurada con éxito', 'emerald');
      } catch {
        showToast('Copia no válida. Se conservan tus datos.', 'amber');
      }
    };
    reader.onerror = () => showToast('No se pudo leer la copia', 'amber');
    reader.readAsText(file);
    e.target.value = '';
  };

  const resetAllData = () => {
    saveChanges({ logs: {}, notes: {}, completedDays: {}, dayPlans: {} }, { replace: true });
    setActiveExercise(null);
    setConfirmReset(false);
    showToast('Datos restablecidos a referencias iniciales', 'amber');
  };

  const currentDayInfo = DAY_NAMES.find((d) => d.id === selectedDay);
  const currentRoutine = ROUTINE_DATA[selectedDay];
  const { outsidePlan, doneInDayCount } = useMemo(() => {
    let entriesInPlan = 0;
    let doneCount = 0;
    for (const ex of exercises) {
      const entry = selectedEntries?.get(ex.id);
      if (!entry) continue;
      entriesInPlan++;
      if (isComplete(entry)) doneCount++;
    }
    return { outsidePlan: entriesInPlan < (selectedEntries?.size || 0), doneInDayCount: doneCount };
  }, [exercises, selectedEntries]);

  const progressRatio = exercises.length > 0 ? Math.min(1, doneInDayCount / exercises.length) : 0;

  return (
    <div className="min-h-[100dvh] nova-bg text-slate-100 font-sans pb-28">
      <a href="#main-content" className="skip-link visually-hidden">
        Ir al contenido principal
      </a>

      <div className="nova-app-shell max-w-lg mx-auto min-h-[100dvh] flex flex-col relative">
        {/* HEADER */}
        <header className="nova-header-shell">
          <div className="nova-header-bar px-4 pb-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-full nova-orb flex items-center justify-center shrink-0" aria-hidden="true">
                  <Dumbbell className="w-5 h-5 text-white drop-shadow" />
                </div>
                <div className="min-w-0">
                  <h1 className="text-base font-extrabold tracking-tight leading-none text-white">
                    Rutina Pro{' '}
                    <span className="bg-gradient-to-r from-sky-200 via-blue-300 to-blue-400 bg-clip-text text-transparent">
                      A/B
                    </span>
                  </h1>
                  <p className="text-[11px] text-blue-100/75 mt-0.5">
                    {formatHumanDate(selectedDateKey)} · Sem {selectedWeek} ({weekBlock})
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setActiveTab('settings')}
                className="flex items-center gap-1.5 min-h-9 px-3 py-1.5 rounded-full bg-white/[0.07] hover:bg-white/[0.12] border border-white/15 backdrop-blur-md text-[11px] text-slate-100 transition-colors shrink-0"
                aria-label={`Estado de sincronización: ${
                  syncStatus === 'synced'
                    ? 'Nube OK'
                    : syncStatus === 'syncing' || syncStatus === 'connecting'
                    ? 'Sincronizando'
                    : 'Solo local'
                }. Ir a ajustes`}
                title={syncError || 'Estado de sincronización con Firebase'}
              >
                <span
                  aria-hidden="true"
                  className={`w-2 h-2 rounded-full ${
                    syncStatus === 'synced'
                      ? 'bg-green-400 shadow-[0_0_8px_rgba(74,222,128,0.85)]'
                      : syncStatus === 'syncing' || syncStatus === 'connecting'
                      ? 'bg-amber-400 motion-safe:animate-pulse'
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
          </div>
        </header>

        {/* CONTENIDO */}
        <main id="main-content" tabIndex={-1} className="flex-1 px-4 py-4 space-y-4 focus:outline-none">
          {activeTab === 'today' && (
            <>
              {/* Selector Mes y Semanas reales */}
              <div className="nova-glass border rounded-2xl p-2.5 space-y-2">
                <div className="flex items-center justify-between px-1 gap-2">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => shiftMonth(-1)}
                      aria-label="Mes anterior"
                      className="w-8 h-8 flex items-center justify-center rounded-lg bg-slate-950 border border-slate-800 text-slate-200 hover:border-slate-700 active:scale-95 transition-all"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                    <span className="text-xs font-extrabold text-slate-100 px-1.5 min-w-[116px] text-center">
                      {MONTH_NAMES_ES[viewMonth.month]} {viewMonth.year}
                    </span>
                    <button
                      type="button"
                      onClick={() => shiftMonth(1)}
                      aria-label="Mes siguiente"
                      className="w-8 h-8 flex items-center justify-center rounded-lg bg-slate-950 border border-slate-800 text-slate-200 hover:border-slate-700 active:scale-95 transition-all"
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {!isToday && (
                      <button
                        type="button"
                        onClick={() => selectDate(todayKey)}
                        className="min-h-7 px-2.5 py-0.5 rounded-full bg-sky-500/15 border border-sky-500/35 text-[10px] font-bold text-sky-200 hover:bg-sky-500/25 active:scale-95 transition-all"
                      >
                        Hoy
                      </button>
                    )}
                    <span className="text-[11px] font-bold text-emerald-400">Bloque {weekBlock}</span>
                  </div>
                </div>

                <div
                  ref={weekScrollerRef}
                  role="group"
                  aria-label="Semanas del mes"
                  className="flex gap-1.5 overflow-x-auto no-scrollbar nova-scroll-fade pb-0.5"
                >
                  {monthWeeks.map((w) => {
                    const active = activeWeekObj?.index === w.index;
                    const hasCurrentToday = w.days.some((d) => d.key === todayKey);
                    const hasCompletedInWeek = w.days.some((d) => completedDays[d.key] || byDate.has(d.key));
                    return (
                      <button
                        ref={active ? activeWeekBtnRef : undefined}
                        type="button"
                        key={`${viewMonth.year}-${viewMonth.month}-${w.index}`}
                        aria-pressed={active}
                        onClick={() => selectWeekInMonth(w)}
                        className={`flex-1 min-w-[66px] min-h-11 py-1.5 px-1 rounded-xl transition-all active:scale-95 border flex flex-col items-center justify-center leading-tight ${
                          active
                            ? 'bg-emerald-500 text-white border-emerald-300 shadow-lg shadow-emerald-500/20'
                            : hasCurrentToday
                            ? 'bg-slate-950 text-slate-100 border-emerald-500/50'
                            : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-700'
                        }`}
                      >
                        <span className="text-[11px] font-extrabold">
                          S{w.index} · {w.block}
                        </span>
                        <span className={`text-[9px] font-semibold mt-0.5 ${active ? 'text-blue-50' : 'text-slate-400'}`}>
                          {w.rangeLabel}
                        </span>
                        {hasCompletedInWeek && (
                          <span
                            aria-hidden="true"
                            className={`w-1.5 h-1.5 rounded-full mt-1 ${active ? 'bg-white/90' : 'bg-emerald-400'}`}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Selector L-D con fecha real de la semana */}
              <div
                ref={dayScrollerRef}
                role="group"
                aria-label="Días de la semana"
                className="flex items-center justify-between gap-1.5 overflow-x-auto no-scrollbar nova-scroll-fade pb-1"
              >
                {(activeWeekObj?.days || []).map((slot) => {
                  const d = DAY_NAMES[slot.dayOfWeek - 1];
                  const active = slot.key === selectedDateKey;
                  const slotIsToday = slot.key === todayKey;
                  const slotCompleted = Boolean(completedDays[slot.key]);
                  const slotHasLogs = byDate.has(slot.key);
                  return (
                    <button
                      type="button"
                      key={slot.key}
                      aria-pressed={active}
                      aria-current={slotIsToday ? 'date' : undefined}
                      aria-label={`${d.name} ${slot.dayNum}${slotIsToday ? ', hoy' : ''}${
                        slotCompleted ? ', completado' : slotHasLogs ? ', con series' : ''
                      }`}
                      onClick={() => setSelectedDateKey(slot.key)}
                      className={`flex-1 min-w-[44px] min-h-[58px] py-2 rounded-2xl flex flex-col items-center justify-center transition-all active:scale-95 border tabular-nums ${
                        active
                          ? 'bg-gradient-to-b from-blue-500/30 to-blue-600/10 border-blue-400 text-blue-100 shadow-[0_6px_18px_-6px_rgba(59,130,246,0.55),inset_0_1px_0_rgba(255,255,255,0.2)]'
                          : slotIsToday
                          ? 'nova-card border-sky-400/55 text-sky-200'
                          : 'nova-card text-slate-300 hover:border-white/20'
                      } ${!slot.inMonth && !active ? 'opacity-55' : ''}`}
                    >
                      <span className="text-[10px] font-bold uppercase">{d.short}</span>
                      <span className={`text-sm font-extrabold leading-none mt-1 ${active ? 'text-white' : 'text-slate-100'}`}>
                        {slot.dayNum}
                      </span>
                      <div aria-hidden="true" className="flex items-center gap-0.5 mt-1.5 h-1.5">
                        {(slotCompleted || slotHasLogs) && (
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              slotCompleted ? 'bg-[#34d399]' : 'bg-[#34d399]/60'
                            }`}
                          />
                        )}
                        {d.kneeAlert && !slotCompleted && <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />}
                        {d.isRest && !slotCompleted && !slotHasLogs && (
                          <span className="w-1.5 h-1.5 rounded-full bg-slate-500" />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              {currentDayInfo?.isRest ? (
                <section className="rounded-3xl nova-card-hero p-8 text-center space-y-3 nova-fade-in">
                  <div className="w-14 h-14 mx-auto rounded-full nova-orb flex items-center justify-center" aria-hidden="true">
                    <Sparkles className="w-7 h-7 text-white drop-shadow" />
                  </div>
                  <h2 className="text-xl font-extrabold text-white">Domingo · Descanso Total</h2>
                  <p className="text-sm text-slate-200/85 max-w-xs mx-auto leading-relaxed">
                    Hoy toca recuperar articulaciones (especialmente la rodilla derecha), dormir bien y caminar ligero si te apetece.
                  </p>
                </section>
              ) : (
                <>
                  <section className="rounded-3xl nova-card-hero p-4 overflow-hidden relative nova-fade-in">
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
                            <span className="px-2 py-0.5 rounded-full bg-white/5 border border-white/15 text-slate-300 text-[10px] font-bold">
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
                        <p className="text-xs text-blue-100/75 mt-1">{currentRoutine.subtitle}</p>
                      </div>
                      <DayProgressRing done={doneInDayCount} total={exercises.length} />
                    </div>

                    <PlanInfo />
                    {currentRoutine.kneeBanner && (
                      <div className="mt-3.5 p-3 rounded-2xl bg-amber-500/10 border border-amber-400/30 flex items-start gap-2.5">
                        <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                        <p className="text-xs text-amber-100 leading-relaxed">{currentRoutine.kneeBanner}</p>
                      </div>
                    )}

                    {/* Barra decorativa espejo del <progress> semántico de DayProgressRing */}
                    <div aria-hidden="true" className="mt-3.5 h-1 w-full rounded-full bg-white/10 overflow-hidden">
                      <div
                        className={`h-full w-full origin-left rounded-full motion-safe:transition-transform motion-safe:duration-500 ${
                          doneInDayCount >= exercises.length && exercises.length > 0
                            ? 'bg-gradient-to-r from-[#34d399] to-[#22c55e]'
                            : 'bg-gradient-to-r from-sky-400 via-blue-400 to-indigo-400'
                        }`}
                        style={{ transform: `scaleX(${progressRatio})` }}
                      />
                    </div>
                  </section>

                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-extrabold text-white">Ejercicios · {exercises.length}</h3>
                    <button
                      type="button"
                      onClick={() => setPicker({})}
                      className="flex items-center gap-1.5 min-h-10 rounded-xl border border-blue-400/35 bg-blue-400/10 hover:bg-blue-400/20 px-3 py-2 text-xs font-bold text-blue-200 transition-colors"
                    >
                      <Plus className="w-4 h-4" /> Añadir ejercicio
                    </button>
                  </div>
                  <div className="space-y-3">
                    {exercises.map((ex, idx) => (
                      <ExerciseCard
                        key={ex.id}
                        ex={ex}
                        idx={idx}
                        date={selectedDateKey}
                        history={logs[ex.id]}
                        entry={selectedEntries?.get(ex.id)}
                        onOpen={setActiveExercise}
                        onChange={openPicker}
                        onEditPlan={editPlan}
                        aboveFold={idx < 2}
                        deferRender={idx >= 3}
                      />
                    ))}
                    {outsidePlan && (
                      <p className="text-xs text-slate-400 leading-relaxed">
                        Hay series guardadas fuera del plan que siguen contando en el resumen. Puedes recuperar el ejercicio desde «Añadir ejercicio».
                      </p>
                    )}
                    {!exercises.length && (
                      <p className="text-center text-sm text-slate-400 py-4">
                        Añade ejercicios para preparar tu sesión.
                      </p>
                    )}
                  </div>

                  {selectedEntries?.size > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        setFinishSummary({ ...workoutDay, ...summarizeWorkout(CATALOG, logs, selectedDateKey) })
                      }
                      className="w-full min-h-12 mt-2 py-3.5 rounded-2xl nova-inset hover:border-white/20 font-extrabold text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition-all"
                    >
                      <Award className="w-5 h-5 text-blue-300" />
                      Ver resumen del entrenamiento
                    </button>
                  )}
                </>
              )}
            </>
          )}

          {activeTab === 'calendar' && (
            <div className="space-y-4 nova-fade-in">
              <section className="rounded-3xl nova-card p-4 space-y-3.5">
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
                      type="button"
                      onClick={() => shiftMonth(-1)}
                      aria-label="Mes anterior"
                      className="w-10 h-10 flex items-center justify-center rounded-xl nova-inset text-slate-200 hover:text-white active:scale-95 transition-all"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => selectDate(todayKey)}
                      className="min-h-10 px-3 py-2 rounded-xl nova-inset text-[11px] font-extrabold text-blue-300 hover:text-blue-200 active:scale-95 transition-all"
                    >
                      Hoy
                    </button>
                    <button
                      type="button"
                      onClick={() => shiftMonth(1)}
                      aria-label="Mes siguiente"
                      className="w-10 h-10 flex items-center justify-center rounded-xl nova-inset text-slate-200 hover:text-white active:scale-95 transition-all"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-[44px_repeat(7,1fr)] gap-1 text-center text-[10px] font-bold text-slate-400 pt-1">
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
                        const dayInfo = DAY_NAMES[slot.dayOfWeek - 1];
                        return (
                          <button
                            type="button"
                            key={slot.key}
                            aria-current={slotIsToday ? 'date' : undefined}
                            aria-label={`${dayInfo.name} ${formatHumanDate(slot.key)}${
                              slotDone ? ', completado' : slotPartial ? ', con series' : ''
                            }`}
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
                                : 'nova-inset text-slate-300 hover:border-white/20'
                            } ${!slot.inMonth ? 'opacity-45' : ''}`}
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
                    <span aria-hidden="true" className="w-2.5 h-2.5 rounded bg-[#22c55e] inline-block" /> Completado
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span
                      aria-hidden="true"
                      className="w-2.5 h-2.5 rounded bg-[#22c55e]/30 border border-[#22c55e]/55 inline-block"
                    />{' '}
                    Con series
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span
                      aria-hidden="true"
                      className="w-2.5 h-2.5 rounded bg-sky-500/20 border border-sky-400/60 inline-block"
                    />{' '}
                    Hoy
                  </span>
                </div>
              </section>

              <section className="space-y-2">
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-1">
                  Distribución semanal (pulsa para ir al día de esta semana)
                </h3>
                <ul role="list" className="space-y-2">
                  {DAY_NAMES.map((d) => {
                    const completedCount = completedCountByDay[d.id] || 0;
                    return (
                      <li key={d.id}>
                        <button
                          type="button"
                          onClick={() => {
                            const slot = activeWeekObj?.days.find((s) => s.dayOfWeek === d.id);
                            if (slot) selectDate(slot.key);
                            setActiveTab('today');
                          }}
                          className="w-full rounded-2xl nova-card hover:border-blue-400/40 p-3.5 flex items-center justify-between text-left transition-all active:scale-[0.99]"
                        >
                          <div className="flex items-center gap-3">
                            <div
                              aria-hidden="true"
                              className={`w-10 h-10 rounded-xl flex items-center justify-center font-extrabold text-sm border shrink-0 ${
                                d.isRest
                                  ? 'bg-white/5 border-white/10 text-slate-300'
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
                            <ChevronRight className="w-4 h-4 text-slate-400" />
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </section>
            </div>
          )}

          {activeTab === 'progress' && (
            <div className="space-y-4 nova-fade-in">
              <h2 className="visually-hidden">Progreso y estadísticas</h2>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl nova-card p-4 relative overflow-hidden">
                  <div className="flex items-center gap-2 text-blue-300 mb-1">
                    <Flame className="w-4 h-4" />
                    <span className="text-[11px] font-extrabold uppercase tracking-wider">Sesiones</span>
                  </div>
                  <p className="text-3xl font-extrabold text-white tabular-nums">{totalWorkouts}</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">registradas</p>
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

              <ProgressChart
                key={selectedProgressExId}
                exercise={progressExercise}
                history={logs[selectedProgressExId]}
                onExerciseChange={setProgressId}
              />

              <section className="rounded-2xl nova-card p-3.5 space-y-2.5">
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-1">
                  Historial reciente
                </h3>
                <HistoryList
                  key={selectedProgressExId}
                  entries={logs[selectedProgressExId]}
                  exId={selectedProgressExId}
                  onDelete={deleteHistoryEntry}
                  emptyText="Sin registros guardados todavía."
                />
              </section>
            </div>
          )}

          {activeTab === 'settings' && (
            <div className="space-y-4 nova-fade-in">
              <div className="rounded-2xl nova-card-hero p-4 flex items-start gap-3">
                <div className="w-10 h-10 rounded-full nova-orb flex items-center justify-center shrink-0" aria-hidden="true">
                  <HardDrive className="w-5 h-5 text-white drop-shadow" />
                </div>
                <div>
                  <h2 className="text-sm font-extrabold text-white">Sincronización híbrida (Nube + Local)</h2>
                  <p className="text-xs text-blue-100/80 mt-1 leading-relaxed">
                    Tus pesos, series y notas se guardan al instante en este dispositivo (modo sin conexión) y se sincronizan automáticamente con Firebase entre navegadores y dispositivos.
                  </p>
                </div>
              </div>

              <section className="rounded-2xl nova-card p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 id="sync-heading" className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Sincronización Firebase
                  </h3>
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
                <p id="sync-id-help" className="text-[11px] text-slate-400 leading-relaxed">
                  Usa el mismo <strong className="text-slate-200">código de sincronización</strong> en todos tus
                  dispositivos y navegadores para compartir pesos, series y notas en tiempo real.
                </p>
                <form onSubmit={applySyncId} aria-labelledby="sync-heading" className="space-y-1.5">
                  <label htmlFor="sync-id-input" className="block text-[11px] font-bold text-slate-300">
                    Código de sincronización
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="sync-id-input"
                      name="syncId"
                      type="text"
                      value={syncIdDraft}
                      onChange={(e) => setSyncIdDraft(e.target.value)}
                      placeholder="rutina-vicmac"
                      aria-describedby="sync-id-help"
                      autoCorrect="off"
                      autoCapitalize="none"
                      spellCheck={false}
                      enterKeyHint="done"
                      className="flex-1 min-w-0 min-h-11 rounded-xl nova-inset px-3 py-2 text-xs text-slate-100 placeholder:text-slate-400"
                    />
                    <button
                      type="submit"
                      className="min-h-11 px-4 py-2 rounded-xl nova-btn-primary text-xs font-extrabold shrink-0 active:scale-95 transition-all"
                    >
                      Aplicar
                    </button>
                  </div>
                </form>
                {syncError && (
                  <p role="alert" className="text-[11px] text-amber-200 bg-amber-500/10 border border-amber-500/25 rounded-xl px-3 py-2">
                    {syncError}
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => {
                    if (syncStatus === 'offline' || syncStatus === 'connecting') {
                      showToast('Espera a que se conecte Firebase', 'amber');
                      return;
                    }
                    saveChanges({}, { full: true });
                    showToast('Sincronizando con Firebase...', 'emerald');
                  }}
                  className="w-full min-h-11 py-2.5 rounded-xl nova-inset hover:border-white/20 transition-colors text-slate-200 text-xs font-bold"
                >
                  Forzar subida a la nube ahora
                </button>
              </section>

              <section className="rounded-2xl nova-card p-4 space-y-2.5">
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Copia de seguridad</h3>
                <button
                  type="button"
                  onClick={exportBackupJSON}
                  className="w-full min-h-11 py-3 rounded-xl bg-blue-500/15 hover:bg-blue-500/20 border border-blue-400/35 text-blue-200 text-xs font-bold flex items-center justify-center gap-2 transition-colors"
                >
                  <Download className="w-4 h-4" />
                  Exportar progreso (JSON)
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full min-h-11 py-3 rounded-xl nova-inset hover:border-white/20 text-slate-200 text-xs font-bold flex items-center justify-center gap-2 transition-colors"
                >
                  <Upload className="w-4 h-4" />
                  Importar copia (JSON)
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json"
                  aria-label="Seleccionar archivo de copia de seguridad JSON"
                  onChange={importBackupJSON}
                  className="visually-hidden"
                  tabIndex={-1}
                />
              </section>

              <section className="rounded-2xl nova-card p-4">
                {!confirmReset ? (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    className="w-full min-h-11 py-3 rounded-xl bg-amber-500/10 hover:bg-amber-500/15 border border-amber-500/35 text-amber-300 text-xs font-bold transition-colors"
                  >
                    Restablecer datos y volver a pesos iniciales
                  </button>
                ) : (
                  <div className="space-y-2.5">
                    <p className="text-xs text-amber-200 text-center font-semibold">
                      ¿Seguro? Se borrarán el historial, las notas y los planes en este dispositivo y en los que compartan tu código al sincronizar.
                    </p>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        autoFocus
                        onClick={() => setConfirmReset(false)}
                        className="flex-1 min-h-11 py-2.5 rounded-xl nova-inset hover:border-white/20 text-xs font-bold transition-colors"
                      >
                        Cancelar
                      </button>
                      <button
                        type="button"
                        onClick={resetAllData}
                        className="flex-1 min-h-11 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold transition-colors"
                      >
                        Sí, borrar
                      </button>
                    </div>
                  </div>
                )}
              </section>

              <footer className="rounded-2xl nova-card p-4 space-y-1.5 text-[11px] text-slate-400">
                <p className="text-xs font-bold text-slate-200">Créditos de las demostraciones</p>
                <p>
                  Imágenes de{' '}
                  <a
                    href="https://github.com/hitmanrepo/open-exercise-illustrations"
                    target="_blank"
                    rel="noreferrer"
                    className="text-blue-300 underline underline-offset-2"
                  >
                    Open Exercise Illustrations
                  </a>{' '}
                  bajo{' '}
                  <a
                    href="https://creativecommons.org/publicdomain/zero/1.0/"
                    target="_blank"
                    rel="noreferrer"
                    className="text-blue-300 underline underline-offset-2"
                  >
                    CC0 1.0
                  </a>
                  . Generadas con IA. El equipo y la ejecución pueden variar.
                </p>
                <p className="leading-relaxed">
                  Ilustraciones de ejercicios procedentes de{' '}
                  <a
                    href="https://github.com/bryllim/workout-guide"
                    target="_blank"
                    rel="noreferrer"
                    className="text-blue-300 underline underline-offset-2"
                  >
                    Workout Guide (Bryl Lim)
                  </a>
                  , basadas en el trabajo original de{' '}
                  <a
                    href="https://github.com/everkinetic/data"
                    target="_blank"
                    rel="noreferrer"
                    className="text-blue-300 underline underline-offset-2"
                  >
                    Everkinetic
                  </a>
                  , bajo licencia{' '}
                  <a
                    href="https://creativecommons.org/licenses/by-sa/4.0/"
                    target="_blank"
                    rel="noreferrer"
                    className="text-blue-300 underline underline-offset-2"
                  >
                    CC BY-SA 4.0
                  </a>
                  .
                </p>
              </footer>
            </div>
          )}
        </main>

        {/* DOCK FLOTANTE INFERIOR */}
        <nav
          aria-label="Principal"
          className="fixed left-1/2 -translate-x-1/2 w-[calc(100%-1.5rem)] max-w-md z-30 rounded-full nova-dock p-1.5"
        >
          <div className="grid grid-cols-4 gap-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  type="button"
                  key={item.id}
                  aria-current={active ? 'page' : undefined}
                  onClick={() => setActiveTab(item.id)}
                  className={`nova-nav-item flex flex-col items-center justify-center gap-0.5 min-h-11 py-2 rounded-full border transition-all duration-200 ${
                    active ? '' : 'text-slate-400 hover:text-slate-200 border-transparent'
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
          <ExercisePicker
            date={selectedDateKey}
            replacing={picker.replacing}
            exercises={exercises}
            entries={selectedEntries}
            onClose={() => setPicker(null)}
            onChange={(ex) => editPlan(picker.replacing, ex)}
          />
        )}

        {activeExercise && (
          <ExerciseModal
            exercise={activeExercise}
            entry={selectedEntries?.get(activeExercise.id)}
            history={logs[activeExercise.id]}
            date={selectedDateKey}
            step={weightStep(activeExercise, settings)}
            note={notes[activeExercise.id]}
            onStepChange={(step) => saveChanges({ settings: withWeightStep(settings, activeExercise, step) })}
            onNoteChange={(note) => saveChanges({ notes: { ...notes, [activeExercise.id]: note } })}
            onSave={saveExerciseLog}
            onDelete={deleteHistoryEntry}
            onClose={() => setActiveExercise(null)}
          />
        )}

        {/* RESUMEN FINAL */}
        {finishSummary && (
          <ModalDialog
            variant="center"
            labelledBy="summary-dialog-title"
            onClose={() => setFinishSummary(null)}
          >
            {(requestClose) => (
              <div className="p-6 text-center space-y-4">
                <div
                  className="w-16 h-16 mx-auto rounded-full nova-orb flex items-center justify-center"
                  aria-hidden="true"
                >
                  <Award className="w-8 h-8 text-white drop-shadow" />
                </div>
                <div>
                  <h1 id="summary-dialog-title" className="text-xl font-extrabold text-white">
                    {completedDays[finishSummary.date] ? '¡Entreno completado!' : 'Resumen del entrenamiento'}
                  </h1>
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
                  type="button"
                  autoFocus
                  onClick={requestClose}
                  className="w-full min-h-11 py-3 rounded-2xl nova-btn-primary font-extrabold text-sm active:scale-[0.98] transition-all"
                >
                  Cerrar resumen
                </button>
              </div>
            )}
          </ModalDialog>
        )}

        {/* REGIÓN DE NOTIFICACIONES Y ANUNCIOS ACCESIBLES */}
        <div role="region" aria-label="Notificaciones">
          <p className="visually-hidden">Anuncios de estado</p>
          <div role="status" aria-live="polite" aria-atomic="true" className="visually-hidden">
            {liveAnnouncement}
          </div>

          <div
            id="app-toast"
            ref={toastElRef}
            {...{ popover: 'manual' }}
            data-open={toast?.open ? 'true' : undefined}
            onMouseEnter={() => {
              toastPausedRef.current = true;
              clearTimeout(toastTimerRef.current);
            }}
            onMouseLeave={() => {
              toastPausedRef.current = false;
              if (toast?.open) scheduleToastDismiss();
            }}
            onFocus={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget)) {
                previousFocusRef.current = event.relatedTarget;
              }
              toastPausedRef.current = true;
              clearTimeout(toastTimerRef.current);
            }}
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget)) {
                toastPausedRef.current = false;
                if (toast?.open) scheduleToastDismiss();
              }
            }}
            className={`nova-toast text-xs font-extrabold shadow-2xl backdrop-blur-xl border ${
              toast?.tone === 'amber'
                ? 'bg-amber-950/90 text-amber-200 border-amber-400/45'
                : 'bg-[#08152e]/92 text-blue-100 border-blue-400/45 shadow-blue-500/20'
            }`}
          >
            {toast && (
              <>
                <span>{toast.message}</span>
                <button
                  type="button"
                  {...{ popovertarget: 'app-toast', popovertargetaction: 'hide' }}
                  onClick={() => dismissToast(true)}
                  aria-label="Cerrar notificación"
                  className="w-7 h-7 -mr-1 rounded-full hover:bg-white/15 flex items-center justify-center shrink-0 transition-colors"
                >
                  <XIcon className="w-3.5 h-3.5" />
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App />);
