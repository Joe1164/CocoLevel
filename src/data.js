(function (root, factory) {
  const recordsMod = root.GymLevel && root.GymLevel.records
    ? root.GymLevel.records
    : (typeof require === 'function' ? require('./records.js') : null);
  const api = factory(recordsMod);
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  root.GymLevel = root.GymLevel || {};
  root.GymLevel.data = api;
})(typeof globalThis !== 'undefined' ? globalThis : window, function (records) {
  'use strict';

  const DAYS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
  const DAY_NAMES = {
    L: 'Lunes',
    M: 'Martes',
    X: 'Miércoles',
    J: 'Jueves',
    V: 'Viernes',
    S: 'Sábado',
    D: 'Domingo'
  };

  const MUSCLE_GROUPS = ['Pecho', 'Espalda', 'Pierna', 'Hombro', 'Brazo', 'Core'];

  const ICONS = {
    barbell: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M6 7v10M18 7v10M3 9v6M21 9v6M6 12h12"/></svg>`,
    dumbbell: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M7 8v8M17 8v8M5 9.5v5M19 9.5v5M7 12h10"/></svg>`,
    machine: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="3"/><path stroke-linecap="round" d="M8 9h8M8 13h8M12 13v4"/></svg>`,
    cable: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M5 4v16M19 4v16M5 6h14M12 6v6m-3 3l3-3 3 3"/></svg>`,
    legpress: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M4 18h16M6 18l5-8 6-4M14 6l4 2"/></svg>`,
    pullup: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M4 6h16M8 6v4l4 3 4-3V6M12 13v6"/></svg>`,
    core: `<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="7" r="2.2"/><path stroke-linecap="round" stroke-linejoin="round" d="M6 17l4-4h4l4 4M10 13l-1-3h6l-1 3"/></svg>`
  };

  const ICON_LABELS = {
    barbell: 'Barra',
    dumbbell: 'Mancuernas',
    machine: 'Máquina',
    cable: 'Polea',
    legpress: 'Prensa',
    pullup: 'Calistenia',
    core: 'Core'
  };

  const EXERCISE_PRESETS = [
    { name: 'Press Inclinado Mancuernas', muscle: 'Pecho', icon: 'dumbbell', defaultWeightKg: 32, defaultReps: 10, defaultSets: 4 },
    { name: 'Peck Deck / Aperturas (Máquina)', muscle: 'Pecho', icon: 'machine', defaultWeightKg: 55, defaultReps: 12, defaultSets: 3 },
    { name: 'Remo con Barra', muscle: 'Espalda', icon: 'barbell', defaultWeightKg: 70, defaultReps: 8, defaultSets: 4 },
    { name: 'Remo en Polea Baja', muscle: 'Espalda', icon: 'cable', defaultWeightKg: 60, defaultReps: 10, defaultSets: 4 },
    { name: 'Dominadas Lastradas', muscle: 'Espalda', icon: 'pullup', defaultWeightKg: 10, defaultReps: 8, defaultSets: 4 },
    { name: 'Sentadilla Libre con Barra', muscle: 'Pierna', icon: 'barbell', defaultWeightKg: 110, defaultReps: 6, defaultSets: 4 },
    { name: 'Extensión de Cuádriceps (Máquina)', muscle: 'Pierna', icon: 'machine', defaultWeightKg: 65, defaultReps: 12, defaultSets: 3 },
    { name: 'Elevaciones Laterales Mancuernas', muscle: 'Hombro', icon: 'dumbbell', defaultWeightKg: 12, defaultReps: 14, defaultSets: 4 },
    { name: 'Face Pull en Polea', muscle: 'Hombro', icon: 'cable', defaultWeightKg: 25, defaultReps: 15, defaultSets: 3 },
    { name: 'Extensión Tríceps en Polea', muscle: 'Brazo', icon: 'cable', defaultWeightKg: 30, defaultReps: 12, defaultSets: 3 },
    { name: 'Curl Martillo Mancuernas', muscle: 'Brazo', icon: 'dumbbell', defaultWeightKg: 16, defaultReps: 10, defaultSets: 3 },
    { name: 'Crunch Abdominal en Polea', muscle: 'Core', icon: 'core', defaultWeightKg: 35, defaultReps: 15, defaultSets: 4 }
  ];

  const MEASURE_META = [
    { key: 'peso', label: 'Peso', kind: 'weight', tip: 'En ayunas, sin zapatos, a la misma hora del día.', zone: 'scale' },
    { key: 'estatura', label: 'Estatura / Tamaño', kind: 'length', tip: 'De pie, descalzo y espalda recta contra la pared.', zone: 'height' },
    { key: 'pecho', label: 'Pecho', kind: 'length', tip: 'Rodea el punto más amplio del tórax tras una exhalación normal.', zone: 'chest' },
    { key: 'hombros', label: 'Hombros', kind: 'length', tip: 'Rodea la parte más ancha por encima de ambos deltoides.', zone: 'shoulders' },
    { key: 'cuello', label: 'Cuello', kind: 'length', tip: 'Justo debajo de la nuez, cinta horizontal sin apretar.', zone: 'neck' },
    { key: 'brazoIzq', label: 'Brazo Izquierdo', kind: 'length', tip: 'Punto medio entre hombro y codo izquierdo (siempre igual).', zone: 'armL' },
    { key: 'brazoDer', label: 'Brazo Derecho', kind: 'length', tip: 'Punto medio entre hombro y codo derecho para comparar simetría.', zone: 'armR' },
    { key: 'cintura', label: 'Cintura', kind: 'length', tip: 'Parte más estrecha del torso sobre el ombligo, sin contraer.', zone: 'waist' },
    { key: 'abdomen', label: 'Abdomen', kind: 'length', tip: 'Exactamente a la altura del ombligo, cinta paralela al suelo.', zone: 'abdomen' },
    { key: 'cadera', label: 'Cadera', kind: 'length', tip: 'Pies juntos, rodeando el punto de mayor volumen en cadera/glúteo.', zone: 'hip' },
    { key: 'musloIzq', label: 'Muslo Izquierdo', kind: 'length', tip: 'Parte superior más gruesa del muslo izquierdo bajo el glúteo.', zone: 'thighL' },
    { key: 'musloDer', label: 'Muslo Derecho', kind: 'length', tip: 'Misma altura en el muslo derecho para medir asimetría.', zone: 'thighR' },
    { key: 'pantorrilla', label: 'Pantorrilla', kind: 'length', tip: 'De pie, en el punto de mayor grosor del gemelo.', zone: 'calf' }
  ];

  function createSeedExercises() {
    return [
      {
        id: 'ex-bench',
        name: 'Press de Banca Plano',
        muscle: 'Pecho',
        icon: 'barbell',
        days: ['L', 'J', 'S'],
        record: { weightKg: 85, reps: 8, sets: 4, dateISO: '2026-11-25', dateLabel: '25 nov 2026' },
        lastLog: { weightKg: 85, reps: 8, sets: 4, dateISO: '2026-11-25', dateLabel: '25 nov 2026' },
        lastDate: '25 nov 2026',
        history: [
          { id: 'h-1', dateISO: '2026-11-10', dateLabel: '10 nov 2026', weightKg: 77.5, reps: 8, sets: 4, isRecord: true },
          { id: 'h-2', dateISO: '2026-11-18', dateLabel: '18 nov 2026', weightKg: 80, reps: 8, sets: 4, isRecord: true },
          { id: 'h-3', dateISO: '2026-11-25', dateLabel: '25 nov 2026', weightKg: 85, reps: 8, sets: 4, isRecord: true }
        ]
      },
      {
        id: 'ex-pulldown',
        name: 'Jalón al Pecho (Polea)',
        muscle: 'Espalda',
        icon: 'cable',
        days: ['M', 'V', 'S'],
        record: { weightKg: 65, reps: 10, sets: 4, dateISO: '2026-11-24', dateLabel: '24 nov 2026' },
        lastLog: { weightKg: 65, reps: 10, sets: 4, dateISO: '2026-11-24', dateLabel: '24 nov 2026' },
        lastDate: '24 nov 2026',
        history: [
          { id: 'h-4', dateISO: '2026-11-12', dateLabel: '12 nov 2026', weightKg: 60, reps: 10, sets: 3, isRecord: true },
          { id: 'h-5', dateISO: '2026-11-24', dateLabel: '24 nov 2026', weightKg: 65, reps: 10, sets: 4, isRecord: true }
        ]
      },
      {
        id: 'ex-legpress',
        name: 'Prensa de Piernas 45°',
        muscle: 'Pierna',
        icon: 'legpress',
        days: ['X', 'S', 'D'],
        record: { weightKg: 180, reps: 12, sets: 4, dateISO: '2026-11-26', dateLabel: '26 nov 2026' },
        lastLog: { weightKg: 180, reps: 12, sets: 4, dateISO: '2026-11-26', dateLabel: '26 nov 2026' },
        lastDate: '26 nov 2026',
        history: [
          { id: 'h-6', dateISO: '2026-11-14', dateLabel: '14 nov 2026', weightKg: 165, reps: 10, sets: 4, isRecord: true },
          { id: 'h-7', dateISO: '2026-11-26', dateLabel: '26 nov 2026', weightKg: 180, reps: 12, sets: 4, isRecord: true }
        ]
      },
      {
        id: 'ex-shoulder-machine',
        name: 'Press Hombro en Máquina',
        muscle: 'Hombro',
        icon: 'machine',
        days: ['L', 'J'],
        record: { weightKg: 50, reps: 10, sets: 4, dateISO: '2026-11-21', dateLabel: '21 nov 2026' },
        lastLog: { weightKg: 45, reps: 12, sets: 4, dateISO: '2026-11-23', dateLabel: '23 nov 2026' },
        lastDate: '23 nov 2026',
        history: [
          { id: 'h-8', dateISO: '2026-11-15', dateLabel: '15 nov 2026', weightKg: 45, reps: 10, sets: 4, isRecord: true },
          { id: 'h-9', dateISO: '2026-11-21', dateLabel: '21 nov 2026', weightKg: 50, reps: 10, sets: 4, isRecord: true },
          { id: 'h-10', dateISO: '2026-11-23', dateLabel: '23 nov 2026', weightKg: 45, reps: 12, sets: 4, isRecord: false }
        ]
      },
      {
        id: 'ex-curl',
        name: 'Curl Bíceps Mancuernas',
        muscle: 'Brazo',
        icon: 'dumbbell',
        days: ['M', 'V'],
        record: { weightKg: 18, reps: 10, sets: 3, dateISO: '2026-11-22', dateLabel: '22 nov 2026' },
        lastLog: { weightKg: 18, reps: 10, sets: 3, dateISO: '2026-11-22', dateLabel: '22 nov 2026' },
        lastDate: '22 nov 2026',
        history: [
          { id: 'h-11', dateISO: '2026-11-13', dateLabel: '13 nov 2026', weightKg: 16, reps: 10, sets: 3, isRecord: true },
          { id: 'h-12', dateISO: '2026-11-22', dateLabel: '22 nov 2026', weightKg: 18, reps: 10, sets: 3, isRecord: true }
        ]
      },
      {
        id: 'ex-core',
        name: 'Elevación de Piernas Colgado',
        muscle: 'Core',
        icon: 'core',
        days: ['X', 'S', 'D'],
        record: { weightKg: 0, reps: 15, sets: 4, dateISO: '2026-11-23', dateLabel: '23 nov 2026' },
        lastLog: { weightKg: 0, reps: 15, sets: 4, dateISO: '2026-11-23', dateLabel: '23 nov 2026' },
        lastDate: '23 nov 2026',
        history: [
          { id: 'h-13', dateISO: '2026-11-16', dateLabel: '16 nov 2026', weightKg: 0, reps: 12, sets: 3, isRecord: true },
          { id: 'h-14', dateISO: '2026-11-23', dateLabel: '23 nov 2026', weightKg: 0, reps: 15, sets: 4, isRecord: true }
        ]
      }
    ];
  }

  function createEmptyMeasurements() {
    const out = {};
    for (const meta of MEASURE_META) {
      out[meta.key] = '';
    }
    return out;
  }

  function createSeedMeasurements() {
    return {
      peso: '76.4',
      estatura: '175.0',
      pecho: '104.0',
      hombros: '118.5',
      cuello: '39.0',
      brazoIzq: '37.2',
      brazoDer: '37.5',
      cintura: '81.0',
      abdomen: '84.5',
      cadera: '98.0',
      musloIzq: '58.5',
      musloDer: '58.8',
      pantorrilla: '38.0'
    };
  }

  function createInitialState(now = new Date(), options = {}) {
    const withDemo = Boolean(options.withDemo);
    const todayDay = records ? records.getTodayDayCode(now) : 'L';
    const todayLabel = records ? records.formatSpanishDate(now) : '28 nov 2026';
    const exercises = withDemo ? createSeedExercises() : [];

    return {
      tab: 'entreno',
      entrenoMode: 'hoy', // 'hoy' | 'dia' | 'catalogo'
      unitSystem: 'metric', // 'metric' | 'imperial'
      sex: 'M', // 'M' | 'F'
      todayDay,
      selectedDay: todayDay,
      selectedMuscle: 'Todos',
      search: '',
      selectedProgressExerciseId: exercises[0] ? exercises[0].id : '',
      exercises,
      measurements: withDemo ? createSeedMeasurements() : createEmptyMeasurements(),
      measurementsDate: withDemo ? todayLabel : ''
    };
  }

  return {
    DAYS,
    DAY_NAMES,
    MUSCLE_GROUPS,
    ICONS,
    ICON_LABELS,
    EXERCISE_PRESETS,
    MEASURE_META,
    createEmptyMeasurements,
    createSeedMeasurements,
    createSeedExercises,
    createInitialState
  };
});
