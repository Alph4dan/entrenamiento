import { ALL_EXERCISES, ROUTINE_DATA } from './routine.js';
import { getWeekdayMonSun, parseDateKey, toDateKey } from './dates.js';

// Alternativas individuales sin referencias de carga personales.
const chestOptions = [
  ['db_press', 'Press plano con mancuernas', 'chest_press_machine',
    'Apoya espalda y pies. Coloca las mancuernas a ambos lados del pecho.',
    'Empuja hacia arriba y baja con control sin perder el apoyo.',
    'Chocar las mancuernas o abrir los codos en exceso.'],
  ['db_fly', 'Aperturas con mancuernas en banco plano', 'cable_fly',
    'Túmbate en un banco con las mancuernas sobre el pecho y los codos algo flexionados.',
    'Abre los brazos en arco hasta un rango cómodo y vuelve a juntar las manos.',
    'Forzar el estiramiento del hombro con demasiada carga.'],
  ['pushup', 'Flexiones de pecho', 'chest_press_machine',
    'Apoya las manos algo más abiertas que los hombros y mantén el cuerpo alineado.',
    'Acerca el pecho al suelo y empuja manteniendo el abdomen firme.',
    'Dejar caer la cadera al bajar.'],
  ['bb_press', 'Press de banca con barra', 'chest_press_machine',
    'Ajusta los soportes de seguridad o pide asistencia. Mantén los pies firmes.',
    'Baja la barra con control hacia el pecho y empuja sin rebotar.',
    'Entrenar sin seguros ni asistencia con una carga que no controlas.']
].map(([id, name, diagram, prep, exec, mistake]) => ({
  id, muscle: 'Pectoral', diagram, prep, exec, mistake, cue: 'Mantén las muñecas alineadas con los antebrazos.',
  defaultSets: 3, defaultReps: 10, setsRange: '3 × 8-12',
  variantA: { name, ref: id === 'pushup' ? 'Sin peso extra' : 'Ajusta la carga', defaultWeight: 0, optionalWeight: id === 'pushup' }
}));

const optionalWeightOptions = [
  {
    id: 'bench_abs', name: 'Abdominales en banco inclinado', muscle: 'Abdominales', diagram: 'ab_crunch',
    keywords: 'banco declinado sit-up disco mancuerna', defaultReps: 12,
    cue: 'Sube y baja sin impulso.',
    prep: 'Apoya los pies en los rodillos del banco y cruza los brazos sobre el pecho. Si añades peso, sujeta un disco o una mancuerna contra el pecho con ambas manos.',
    exec: 'Eleva el tronco hacia las rodillas y vuelve a apoyar la espalda con control.',
    mistake: 'Tirar del cuello o despegar el peso del pecho.'
  },
  {
    id: 'floor_crunch', name: 'Crunch abdominal en el suelo', muscle: 'Abdominales', diagram: 'ab_crunch',
    defaultReps: 15, cue: 'Acerca las costillas a la pelvis.',
    prep: 'Túmbate boca arriba con las rodillas flexionadas y los pies apoyados.',
    exec: 'Eleva los hombros al soltar el aire y baja despacio.',
    mistake: 'Tirar de la cabeza con las manos.'
  },
  {
    id: 'pullup', name: 'Dominadas en barra', muscle: 'Dorsal', diagram: 'lat_pulldown',
    defaultReps: 6, cue: 'Dirige los codos hacia los costados.',
    prep: 'Sujeta la barra con las palmas hacia delante y los brazos extendidos.',
    exec: 'Eleva el cuerpo hacia la barra y baja con control.',
    mistake: 'Balancear las piernas para tomar impulso.'
  },
  {
    id: 'dips', name: 'Fondos en paralelas', muscle: 'Pectoral y tríceps', diagram: 'dips',
    defaultReps: 8, cue: 'Mantén los hombros estables.',
    prep: 'Apóyate en las barras paralelas y despega los pies del suelo.',
    exec: 'Flexiona los codos hasta una profundidad cómoda y empuja para volver arriba.',
    mistake: 'Rebotar en la parte baja del movimiento.'
  },
  {
    id: 'squat', name: 'Sentadilla libre', muscle: 'Cuádriceps y glúteos', diagram: 'hack_squat',
    defaultReps: 12, cue: 'Mantén ambos pies apoyados.',
    prep: 'De pie, separa los pies a una distancia cómoda.',
    exec: 'Flexiona caderas y rodillas y vuelve a subir con control.',
    mistake: 'Despegar los talones al bajar.'
  }
].map(({ name, ...ex }) => ({
  ...ex, defaultSets: 3, setsRange: `3 × ${ex.defaultReps}`,
  variantA: { name, ref: 'Sin peso extra', defaultWeight: 0, optionalWeight: true }
}));

export const CATALOG = [...ALL_EXERCISES, ...chestOptions, ...optionalWeightOptions];
const byId = new Map(CATALOG.map(ex => [ex.id, ex]));

const zoneByDiagram = {
  incline_press: 'Pecho', chest_press_machine: 'Pecho', cable_fly: 'Pecho', dips: 'Pecho',
  french_press: 'Tríceps', tricep_pushdown: 'Tríceps',
  lat_pulldown: 'Espalda', tbar_row: 'Espalda', seated_row: 'Espalda', cable_pullover: 'Espalda', shrugs: 'Espalda',
  incline_curl: 'Bíceps', bicep_curl: 'Bíceps',
  shoulder_press: 'Hombros', lateral_raise: 'Hombros', cable_lateral_raise: 'Hombros', reverse_fly: 'Hombros',
  leg_press_high: 'Cuádriceps', hack_squat: 'Cuádriceps', leg_extension: 'Cuádriceps',
  leg_curl_seated: 'Isquiotibiales', rdl: 'Isquiotibiales', hip_thrust: 'Glúteos', abductor_glute: 'Glúteos',
  calf_press: 'Gemelos', calf_seated: 'Gemelos', ab_crunch: 'Core', plank_pallof: 'Core', bike_cardio: 'Cardio'
};

export function zones(ex, block) {
  if (ex.id === 'd3_e1' && block === 'B') return ['Glúteos', 'Aductores'];
  if (ex.id === 'd5_e3' && block === 'B') return ['Glúteos'];
  if (['d5_e6', 'd6_e2'].includes(ex.id)) return ['Bíceps', 'Tríceps'];
  return [zoneByDiagram[ex.diagram]];
}

export const WEIGHT_STEPS = [0.5, 1, 2.5, 5, 10];
const largeStepDiagrams = new Set(['leg_press_high', 'hack_squat', 'hip_thrust', 'calf_press',
  'calf_seated', 'lat_pulldown', 'tbar_row', 'seated_row', 'shrugs']);

// Las variantes de un mismo ejercicio pueden usar máquinas distintas.
function stepKey(ex) {
  return `${ex.id}_${ex.block || 'A'}`;
}

export function weightStep(ex, settings) {
  const saved = settings?.weightSteps?.[stepKey(ex)];
  if (WEIGHT_STEPS.includes(saved)) return saved;
  return largeStepDiagrams.has(ex.diagram) ? 2.5 : 1;
}

export function withWeightStep(settings, ex, step) {
  return { ...settings, weightSteps: { ...settings.weightSteps, [stepKey(ex)]: step } };
}

// Técnica específica cuando la variante cambia de máquina o de patrón.
const techniqueB = {
  d1_e1: { exec: 'Baja los agarres o la barra hacia la parte alta del pecho y empuja de forma controlada.' },
  d1_e2: {
    cue: 'Mantén las escápulas apoyadas en el banco.',
    prep: 'Apoya ambos pies y ajusta los seguros si usas Multipower.',
    exec: 'Baja hacia la línea media del pecho y empuja sin rebote.',
    mistake: 'Levantar la cadera del banco o perder el control en la bajada.'
  },
  d1_e4: {
    cue: 'Mantén hombros y espalda apoyados.',
    prep: 'Ajusta el asiento para que los agarres queden frente a la parte baja del pecho.',
    exec: 'Empuja siguiendo la trayectoria de la máquina y controla la vuelta.',
    mistake: 'Despegar los hombros del respaldo.'
  },
  d2_e4: {
    prep: 'Siéntate bajo la polea y sujeta el agarre con una mano.',
    cue: 'Mantén el tronco estable.',
    exec: 'Lleva el codo hacia el costado y controla la subida. Repite con el otro brazo.',
    mistake: 'Inclinar el torso para mover más peso.'
  },
  d2_e5: { prep: 'Colócate de espaldas a una polea baja y sujeta el agarre con el brazo ligeramente detrás del tronco.' },
  d3_e1: {
    muscle: 'Cadera · Calentamiento',
    prep: 'Ajusta los apoyos y el recorrido a una posición cómoda.',
    exec: 'Abre las piernas para abductores o ciérralas para aductores. Controla el regreso.'
  },
  d3_e5: {
    prep: 'Ajusta los apoyos de la máquina de pie. Coloca el antepié sobre la plataforma.',
    kneeNote: 'Mantén una postura estable sin bloquear la rodilla. Trabaja en un rango cómodo.'
  },
  d5_e1: {
    prep: 'Túmbate boca abajo con la rodilla alineada con el eje de la máquina.',
    cue: 'Mantén la pelvis apoyada durante la flexión.',
    kneeNote: 'Ajusta la carga y el recorrido a tu tolerancia.'
  }
};

export function choose(ex, block) {
  const base = byId.get(ex.id);
  const isB = block === 'B' && base.variantB;
  return { ...base, ...(isB && techniqueB[ex.id]), block: isB ? 'B' : 'A' };
}

export const OPTIONS = CATALOG.flatMap(ex => ex.variantB ? [choose(ex, 'A'), choose(ex, 'B')] : [choose(ex, 'A')]);

function normalize(value) {
  return value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

// El catálogo es estático. Solo cambia el texto de la consulta al teclear.
const searchIndex = OPTIONS.map(ex => {
  const groups = zones(ex, ex.block);
  const { name, optionalWeight } = ex['variant' + ex.block];
  const text = normalize([name, ex.muscle, ...groups, ex.keywords,
    optionalWeight && 'con peso extra sin peso lastre opcional'].filter(Boolean).join(' '));
  return { ex, groups, text };
});
export const ZONES = [...new Set(searchIndex.flatMap(item => item.groups))];

export function searchOptions(query, zone) {
  const words = normalize(query).trim().split(/\s+/);
  return searchIndex
    .filter(({ groups, text }) => (!zone || groups.includes(zone)) && words.every(word => text.includes(word)))
    .map(item => item.ex);
}

// El umbral es orientativo. Se conservan las prioridades del día y se
// descartan accesorios redundantes una vez cubierto el volumen semanal.
const WEEKLY_TARGET = 10;
const accessoryIds = new Set(['d1_e3', 'd1_e4', 'd1_e6', 'd2_e3', 'd2_e4', 'd2_e6',
  'd3_e4', 'd4_e3', 'd5_e4', 'd5_e6', 'd6_e1', 'd6_e2']);

function addSets(volume, ex, block, count) {
  if (ex.id === 'd3_e1' || ex.diagram === 'bike_cardio') return;
  for (const zone of zones(ex, block)) volume[zone] = (volume[zone] || 0) + count;
}

export function suggestExercises(date, block, byDate) {
  const monday = parseDateKey(date);
  const day = getWeekdayMonSun(monday);
  const routine = ROUTINE_DATA[day];
  if (!routine) return [];
  monday.setDate(monday.getDate() - day + 1);
  const volume = {};
  for (; toDateKey(monday) < date; monday.setDate(monday.getDate() + 1)) {
    for (const [id, entry] of byDate.get(toDateKey(monday)) || []) {
      const ex = byId.get(id);
      if (ex) addSets(volume, ex, entry.variant, entry.sets.length);
    }
  }

  // Antes de repetir un remo o una elevación lateral se prioriza otro patrón.
  const secondChoice = new Set(['d2_e3', 'd4_e3']);
  const candidates = [...routine.exercises].sort((a, b) => Number(secondChoice.has(a.id)) - Number(secondChoice.has(b.id)));
  const selected = [];
  for (const candidate of candidates) {
    // Si falta trabajo de gemelos, priorizar de pie frente a sentado
    // (Kinoshita et al., 2023, PMID 38156065).
    const standing = candidate.id === 'd5_e5' && !volume.Gemelos;
    const ex = standing ? byId.get('d3_e5') : candidate;
    // Maeo et al. (2021), PMID 33009197. Ambas variantes siguen disponibles.
    const variant = standing ? 'B' : ex.id === 'd5_e1' ? 'A' : block;
    if (accessoryIds.has(ex.id) && zones(ex, variant).every(z => volume[z] >= WEEKLY_TARGET)) continue;
    selected.push(choose(ex, variant));
    addSets(volume, ex, variant, ex.defaultSets);
  }
  return selected;
}

export function packPlan(exercises) {
  return exercises.map(({ id, block }) => ({ id, block }));
}

export function exercisesForDate(date, block, byDate, plan, finished) {
  const routine = ROUTINE_DATA[getWeekdayMonSun(parseDateKey(date))];
  if (!routine) return [];
  const entries = byDate.get(date);
  if (Array.isArray(plan)) {
    return plan.filter(item => byId.has(item?.id))
      .map(({ id, block }) => choose(byId.get(id), entries?.get(id)?.variant || block));
  }
  // Las sesiones de versiones anteriores mantienen la plantilla completa.
  if (entries?.size || finished) {
    return routine.exercises.map(ex => choose(ex, entries?.get(ex.id)?.variant || block));
  }
  return suggestExercises(date, block, byDate);
}
