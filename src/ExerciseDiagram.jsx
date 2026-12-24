import React, { memo, useEffect, useState } from 'react';
import { Dumbbell } from './icons';

// =======================================================================
// COMPONENTE DE ILUSTRACIONES SVG ANIMADAS (WORKOUT GUIDE · CC BY-SA 4.0)
// =======================================================================

const EXERCISE_ASSET_MAP = {
  // Día 1: Pecho + Tríceps
  d1_e1: { A: 'incline-dumbbell-press', B: 'incline-bench-press' },
  d1_e2: { A: 'machine-chest-press', B: 'smith-machine-bench-press' },
  d1_e3: { A: 'cable-fly', B: 'pec-deck' },
  d1_e4: { A: 'assisted-dip', B: 'decline-bench-press' },
  d1_e5: { A: 'dumbbell-skull-crusher', B: 'overhead-tricep-extension' },
  d1_e6: { A: 'rope-tricep-pushdown', B: 'tricep-pushdown' },
  // Día 2: Espalda + Bíceps
  d2_e1: { A: 'lat-pulldown', B: 'assisted-pull-up' },
  d2_e2: { A: 'chest-supported-row', B: 'seated-row' },
  d2_e3: { A: 'machine-row', B: 'single-arm-cable-row' },
  d2_e4: { A: 'straight-arm-pulldown', B: 'close-grip-lat-pulldown' },
  d2_e5: { A: 'incline-dumbbell-curl', B: 'cable-curl' },
  d2_e6: { A: 'ez-bar-curl', B: 'preacher-curl' },
  // Día 3: Pierna (Cuádriceps · Máquinas)
  d3_e1: { A: 'seated-leg-curl', B: 'hip-abduction-machine' },
  d3_e2: { A: 'leg-press', B: 'leg-press' },
  d3_e3: { A: 'hack-squat', B: 'leg-press' },
  d3_e4: { A: 'leg-extension', B: 'leg-extension' },
  d3_e5: { A: 'leg-press-calf-raise', B: 'standing-calf-raise' },
  d3_e6: { A: 'weighted-crunch', B: 'captains-chair-knee-raise' },
  // Día 4: Hombro + Core
  d4_e1: { A: 'machine-shoulder-press', B: 'seated-dumbbell-press' },
  d4_e2: { A: 'lateral-raise', B: 'machine-lateral-raise' },
  d4_e3: { A: 'cable-lateral-raise', B: 'lateral-raise' },
  d4_e4: { A: 'rear-delt-fly', B: 'reverse-pec-deck' },
  d4_e5: { A: 'dumbbell-shrug', B: 'shrug' },
  d4_e6: { A: 'plank', B: 'pallof-press' },
  // Día 5: Pierna (Femoral/Glúteo) + Brazos
  d5_e1: { A: 'seated-leg-curl', B: 'lying-leg-curl' },
  d5_e2: { A: 'hip-thrust', B: 'hip-thrust' },
  d5_e3: { A: 'dumbbell-romanian-deadlift', B: 'glute-focused-back-extension' },
  d5_e4: { A: 'machine-glute-kickback', B: 'hip-abduction-machine' },
  d5_e5: { A: 'seated-calf-raise', B: 'seated-calf-raise' },
  d5_e6: { A: 'cable-curl', B: 'rope-hammer-curl' },
  // Día 6: Brazos + Hombro lateral + Cardio suave
  d6_e1: { A: 'cable-lateral-raise', B: 'machine-lateral-raise' },
  d6_e2: { A: 'rope-tricep-pushdown', B: 'overhead-tricep-extension' },
  d6_e3: { A: 'cycling', B: 'elliptical' }
};

const DIAGRAM_FALLBACK_SLUG = {
  incline_press: 'incline-dumbbell-press',
  chest_press_machine: 'machine-chest-press',
  cable_fly: 'cable-fly',
  dips: 'assisted-dip',
  french_press: 'dumbbell-skull-crusher',
  tricep_pushdown: 'rope-tricep-pushdown',
  lat_pulldown: 'lat-pulldown',
  tbar_row: 'chest-supported-row',
  seated_row: 'machine-row',
  cable_pullover: 'straight-arm-pulldown',
  incline_curl: 'incline-dumbbell-curl',
  bicep_curl: 'ez-bar-curl',
  leg_press_high: 'leg-press',
  hack_squat: 'hack-squat',
  leg_extension: 'leg-extension',
  leg_curl_seated: 'seated-leg-curl',
  hip_thrust: 'hip-thrust',
  rdl: 'dumbbell-romanian-deadlift',
  abductor_glute: 'machine-glute-kickback',
  calf_press: 'leg-press-calf-raise',
  calf_seated: 'seated-calf-raise',
  shoulder_press: 'machine-shoulder-press',
  lateral_raise: 'lateral-raise',
  cable_lateral_raise: 'cable-lateral-raise',
  reverse_fly: 'rear-delt-fly',
  shrugs: 'dumbbell-shrug',
  ab_crunch: 'weighted-crunch',
  plank_pallof: 'plank',
  bike_cardio: 'cycling'
};

const MUSCLE_INFO = {
  incline_press: { primaryMuscle: 'Pectoral superior', secondaryMuscles: ['Deltoide anterior', 'Tríceps'] },
  chest_press_machine: { primaryMuscle: 'Pectoral medio', secondaryMuscles: ['Tríceps', 'Deltoide anterior'] },
  cable_fly: { primaryMuscle: 'Pectoral mayor', secondaryMuscles: ['Deltoide anterior'] },
  dips: { primaryMuscle: 'Pectoral inferior', secondaryMuscles: ['Tríceps', 'Deltoide anterior'] },
  french_press: { primaryMuscle: 'Tríceps (cabeza larga)', secondaryMuscles: ['Antebrazo'] },
  tricep_pushdown: { primaryMuscle: 'Tríceps (cabeza lateral)', secondaryMuscles: ['Antebrazo', 'Core'] },
  lat_pulldown: { primaryMuscle: 'Dorsal ancho', secondaryMuscles: ['Bíceps', 'Romboides'] },
  tbar_row: { primaryMuscle: 'Espalda media / Romboides', secondaryMuscles: ['Dorsal ancho', 'Bíceps'] },
  seated_row: { primaryMuscle: 'Dorsal y espalda media', secondaryMuscles: ['Bíceps', 'Deltoide posterior'] },
  cable_pullover: { primaryMuscle: 'Dorsal ancho', secondaryMuscles: ['Tríceps (cabeza larga)', 'Core'] },
  incline_curl: { primaryMuscle: 'Bíceps (cabeza larga)', secondaryMuscles: ['Braquial', 'Antebrazo'] },
  bicep_curl: { primaryMuscle: 'Bíceps braquial', secondaryMuscles: ['Braquiorradial', 'Antebrazo'] },
  leg_press_high: { primaryMuscle: 'Cuádriceps', secondaryMuscles: ['Glúteo mayor', 'Isquiotibiales'] },
  hack_squat: { primaryMuscle: 'Cuádriceps', secondaryMuscles: ['Glúteo mayor', 'Core'] },
  leg_extension: { primaryMuscle: 'Cuádriceps (recto femoral)', secondaryMuscles: ['Vasto interno/externo'] },
  leg_curl_seated: { primaryMuscle: 'Isquiotibiales', secondaryMuscles: ['Gemelos'] },
  hip_thrust: { primaryMuscle: 'Glúteo mayor', secondaryMuscles: ['Isquiotibiales', 'Cuádriceps'] },
  rdl: { primaryMuscle: 'Isquiotibiales', secondaryMuscles: ['Glúteo mayor', 'Erectores lumbares'] },
  abductor_glute: { primaryMuscle: 'Glúteo medio', secondaryMuscles: ['Glúteo mayor'] },
  calf_press: { primaryMuscle: 'Gemelos (gastrocnemio)', secondaryMuscles: ['Sóleo'] },
  calf_seated: { primaryMuscle: 'Sóleo', secondaryMuscles: ['Gastrocnemio'] },
  shoulder_press: { primaryMuscle: 'Deltoide anterior y medio', secondaryMuscles: ['Tríceps', 'Trapecio'] },
  lateral_raise: { primaryMuscle: 'Deltoide lateral', secondaryMuscles: ['Trapecio superior'] },
  cable_lateral_raise: { primaryMuscle: 'Deltoide lateral', secondaryMuscles: ['Trapecio'] },
  reverse_fly: { primaryMuscle: 'Deltoide posterior', secondaryMuscles: ['Romboides', 'Trapecio medio'] },
  shrugs: { primaryMuscle: 'Trapecio superior', secondaryMuscles: ['Antebrazo'] },
  ab_crunch: { primaryMuscle: 'Recto abdominal', secondaryMuscles: ['Oblicuos'] },
  plank_pallof: { primaryMuscle: 'Core / Transverso', secondaryMuscles: ['Oblicuos', 'Glúteo'] },
  bike_cardio: { primaryMuscle: 'Cuádriceps y cardio', secondaryMuscles: ['Gemelos', 'Glúteo'] }
};

const FRAME_SEQUENCE = [1, 2, 3, 2];
const FRAME_LABELS = {
  1: 'Posición inicial',
  2: 'Fase media',
  3: 'Posición final'
};

function getExerciseAssetSlug(exerciseId, variant, type) {
  const mapped = exerciseId && EXERCISE_ASSET_MAP[exerciseId];
  if (mapped) {
    return mapped[variant] || mapped.A;
  }
  return DIAGRAM_FALLBACK_SLUG[type] || 'incline-dumbbell-press';
}

export const ExerciseDiagram = memo(function ExerciseDiagram({ type, exerciseId, variant = 'A', mini = false, label = '' }) {
  const slug = getExerciseAssetSlug(exerciseId, variant, type);
  const [isPlaying, setIsPlaying] = useState(!mini);
  const [seqIdx, setSeqIdx] = useState(0);
  const [manualFrame, setManualFrame] = useState(1);
  const [speed, setSpeed] = useState(1);
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setSeqIdx(0);
    setManualFrame(1);
    setImgError(false);
  }, [slug]);

  useEffect(() => {
    if (mini || !isPlaying) return undefined;
    const intervalMs = speed === 1 ? 650 : 1250;
    const timer = setInterval(() => {
      setSeqIdx((prev) => (prev + 1) % FRAME_SEQUENCE.length);
    }, intervalMs);
    return () => clearInterval(timer);
  }, [mini, isPlaying, speed]);

  const activeFrame = isPlaying ? FRAME_SEQUENCE[seqIdx] : manualFrame;
  const muscleMeta = MUSCLE_INFO[type] || {
    primaryMuscle: 'Grupo principal',
    secondaryMuscles: ['Sinergistas']
  };

  const selectFrame = (frame) => {
    setIsPlaying(false);
    setManualFrame(frame);
  };

  if (mini) {
    return (
      <div className="w-20 h-20 rounded-2xl bg-[radial-gradient(circle_at_center,rgba(59,130,246,0.18),rgba(4,7,15,0.95)_75%)] border border-white/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] flex items-center justify-center shrink-0 overflow-hidden p-1.5">
        {imgError ? (
          <Dumbbell className="w-7 h-7 text-slate-600" />
        ) : (
          <img
            src={`./assets/exercises/${slug}/frame-1.svg`}
            alt={label || muscleMeta.primaryMuscle}
            loading="lazy"
            onError={() => setImgError(true)}
            className="w-full h-full object-contain opacity-95 select-none pointer-events-none drop-shadow-[0_2px_8px_rgba(96,165,250,0.22)]"
          />
        )}
      </div>
    );
  }

  return (
    <div className="rounded-2xl bg-[#070b15]/90 border border-white/10 overflow-hidden shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
      <div className="px-3 py-2 bg-slate-950/90 border-b border-slate-800/80 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          {[1, 2, 3].map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => selectFrame(f)}
              className={`w-6 h-6 rounded-md text-[10px] font-extrabold transition-all ${
                activeFrame === f
                  ? 'bg-emerald-500 text-white shadow-sm shadow-emerald-500/30'
                  : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
              title={FRAME_LABELS[f]}
            >
              {f}
            </button>
          ))}
        </div>

        <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-[10px] font-bold text-emerald-300 shrink-0">
          {FRAME_LABELS[activeFrame]}
        </span>
      </div>

      <div className="relative h-60 sm:h-64 flex items-center justify-center bg-[radial-gradient(circle_at_center,rgba(59,130,246,0.22),transparent_68%)] p-3">
        {imgError ? (
          <div className="text-center space-y-2 text-slate-500">
            <Dumbbell className="w-10 h-10 mx-auto" />
            <p className="text-xs">Ilustración no disponible</p>
          </div>
        ) : (
          [1, 2, 3].map((f) => (
            <img
              key={`${slug}-${f}`}
              src={`./assets/exercises/${slug}/frame-${f}.svg`}
              alt={`${label || muscleMeta.primaryMuscle} — ${FRAME_LABELS[f]}`}
              onError={() => setImgError(true)}
              className={`absolute inset-3 w-[calc(100%-1.5rem)] h-[calc(100%-1.5rem)] object-contain select-none pointer-events-none transition-opacity duration-200 ${
                activeFrame === f ? 'opacity-100' : 'opacity-0'
              }`}
            />
          ))
        )}

        <span className="absolute bottom-2 right-2.5 text-[9px] text-slate-500/80 select-none">
          Workout Guide / Everkinetic · CC BY-SA 4.0
        </span>
      </div>

      <div className="px-3 py-2 bg-slate-950/90 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div className="flex items-center gap-2 min-w-0">
          <span className="relative flex h-2.5 w-2.5 shrink-0">
            {isPlaying && (
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-60" />
            )}
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
          </span>
          <span className="font-extrabold text-emerald-300 truncate">{muscleMeta.primaryMuscle}</span>
        </div>

        <div className="flex items-center gap-1.5 text-[10px] text-amber-300/90">
          <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0" />
          <span className="font-semibold truncate">Sec: {muscleMeta.secondaryMuscles.join(', ')}</span>
        </div>
      </div>

      <div className="flex items-center gap-1.5 p-2.5 bg-slate-900/90 border-t border-slate-800">
        <button
          type="button"
          onClick={() => selectFrame(1)}
          className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all active:scale-95 ${
            !isPlaying && activeFrame === 1 ? 'bg-emerald-500 text-white' : 'bg-slate-800 text-slate-300'
          }`}
        >
          Inicio
        </button>
        <button
          type="button"
          onClick={() => selectFrame(2)}
          className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all active:scale-95 ${
            !isPlaying && activeFrame === 2 ? 'bg-emerald-500 text-white' : 'bg-slate-800 text-slate-300'
          }`}
        >
          Media
        </button>
        <button
          type="button"
          onClick={() => selectFrame(3)}
          className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all active:scale-95 ${
            !isPlaying && activeFrame === 3 ? 'bg-emerald-500 text-white' : 'bg-slate-800 text-slate-300'
          }`}
        >
          Fin
        </button>
        <button
          type="button"
          onClick={() => setIsPlaying((p) => !p)}
          className={`flex-[1.3] py-2 rounded-xl text-xs font-bold transition-all active:scale-95 ${
            isPlaying ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/20' : 'bg-slate-800 text-slate-300'
          }`}
        >
          {isPlaying ? '⏸ Pausar' : '▶ Animar'}
        </button>
        <button
          type="button"
          onClick={() => setSpeed((s) => (s === 1 ? 0.5 : 1))}
          className="px-2.5 py-2 rounded-xl text-xs font-extrabold bg-slate-950 border border-slate-700 text-emerald-400 active:scale-95"
          title="Cambiar velocidad"
        >
          {speed}x
        </button>
      </div>
    </div>
  );
});
