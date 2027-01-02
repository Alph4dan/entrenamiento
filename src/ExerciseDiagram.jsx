import React, { memo, useEffect, useState } from 'react';
import { Dumbbell, Pause, Play } from './icons';
import { MEDIA } from './media';

// Respaldo local de las demostraciones CC0 (Workout Guide · CC BY-SA 4.0).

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

function Demo({ still, slug, label, mini, muscle, eager = false, priority = false }) {
  const [failedImage, setFailedImage] = useState(false);
  const [playing, setPlaying] = useState(() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [speed, setSpeed] = useState(1);
  const [position, setPosition] = useState(0);

  const fixed = still === 'plank' || still === 'stationary-bike';
  const illustration = still && !failedImage;
  const frames = illustration
    ? (fixed ? ['hold'] : ['start', 'end']).map((f) => `./assets/media/${still}-${f}.webp`)
    : slug
    ? [1, 2, 3].map((f) => `./assets/exercises/${slug}/frame-${f}.svg`)
    : [];
  const sequence = frames.length === 3 ? [0, 1, 2, 1] : [0, 1];
  const frame = sequence[position % sequence.length];

  useEffect(() => {
    if (mini || !playing || frames.length < 2) return;
    const timer = setInterval(() => setPosition((n) => n + 1), (frames.length === 3 ? 700 : 1200) / speed);
    return () => clearInterval(timer);
  }, [mini, frames.length, playing, speed]);

  if (mini) {
    return (
      <div className="w-full h-full rounded-2xl bg-[#10121a] border border-white/10 flex items-center justify-center overflow-hidden">
        {frames.length ? (
          <img
            src={frames[0]}
            alt={label}
            width={80}
            height={80}
            decoding="async"
            loading={eager || priority ? undefined : 'lazy'}
            {...(priority ? { fetchpriority: 'high' } : {})}
            onError={() => setFailedImage(true)}
            className="w-full h-full object-contain select-none pointer-events-none"
          />
        ) : (
          <Dumbbell className="w-6 h-6 text-slate-400" />
        )}
      </div>
    );
  }
  return (
    <figure className="rounded-2xl bg-slate-950 border border-white/10 overflow-hidden">
      <div className="relative h-60 bg-[#10121a]">
        {frames.length ? (
          frames.map((src, index) => (
            <img
              key={src}
              src={src}
              alt={index === frame ? `Demostración de ${label}` : ''}
              aria-hidden={index !== frame}
              width={512}
              height={512}
              decoding="async"
              {...(index !== frame ? { fetchpriority: 'low' } : {})}
              onError={() => setFailedImage(true)}
              className={`absolute inset-0 w-full h-full object-contain transition-opacity duration-200 ${
                index === frame ? 'opacity-100' : 'opacity-0'
              }`}
            />
          ))
        ) : (
          <p className="text-center pt-10 text-slate-400 text-xs">Demostración no disponible</p>
        )}
      </div>
      {frames.length > 1 && (
        <div className="flex items-center gap-2 p-2 text-xs font-bold" role="group" aria-label="Controles de demostración">
          <button
            type="button"
            className="bg-blue-500 rounded-xl w-10 h-10 grid place-items-center shrink-0 text-white active:scale-95 transition-transform"
            aria-label={playing ? 'Pausar demostración' : 'Reproducir demostración'}
            onClick={() => setPlaying((p) => !p)}
          >
            {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          </button>
          {frames.map((src, i) => (
            <button
              type="button"
              key={src}
              aria-pressed={!playing && frame === i}
              onClick={() => {
                setPlaying(false);
                setPosition(i);
              }}
              className={`flex-1 min-h-10 py-2 rounded-lg transition-colors ${
                frame === i
                  ? 'bg-blue-400/20 text-blue-200 border border-blue-400/35'
                  : 'text-slate-400 hover:text-slate-200 border border-transparent'
              }`}
            >
              {i === 0 ? 'Inicio' : i === frames.length - 1 ? 'Fin' : 'Media'}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setSpeed((s) => (s === 1 ? 0.5 : 1))}
            className="min-w-12 min-h-10 px-2 py-2 rounded-xl bg-slate-800 text-blue-200 hover:bg-slate-700 transition-colors"
            aria-label={`Velocidad de demostración ${speed}x, pulsar para cambiar`}
          >
            {speed}×
          </button>
        </div>
      )}
      <figcaption className="px-3 py-2 border-t border-white/10 text-[11px]">
        <div className="flex justify-between gap-2">
          <span className="font-bold text-blue-300">{muscle.primaryMuscle}</span>
          <span className="text-slate-400">{illustration ? 'Guía visual IA · CC0' : 'Workout Guide · CC BY-SA 4.0'}</span>
        </div>
        <p className="text-slate-400">{muscle.secondaryMuscles.join(' · ')}</p>
      </figcaption>
    </figure>
  );
}

export const ExerciseDiagram = memo(function ExerciseDiagram({
  type,
  exerciseId,
  variant = 'A',
  mini,
  label = '',
  eager = false,
  priority = false
}) {
  const still = MEDIA[exerciseId]?.[variant];
  const slug = EXERCISE_ASSET_MAP[exerciseId]?.[variant] || (!still && DIAGRAM_FALLBACK_SLUG[type]);
  const muscle =
    exerciseId === 'd3_e1' && variant === 'B'
      ? { primaryMuscle: 'Cadera', secondaryMuscles: ['Abductores', 'Aductores'] }
      : MUSCLE_INFO[type];
  return (
    <Demo
      key={exerciseId + variant}
      still={still}
      slug={slug}
      label={label}
      mini={mini}
      muscle={muscle}
      eager={eager}
      priority={priority}
    />
  );
});
