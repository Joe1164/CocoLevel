(function (root, factory) {
  const dataMod = root.GymLevel && root.GymLevel.data
    ? root.GymLevel.data
    : (typeof require === 'function' ? require('./data.js') : null);
  const recordsMod = root.GymLevel && root.GymLevel.records
    ? root.GymLevel.records
    : (typeof require === 'function' ? require('./records.js') : null);
  const api = factory(dataMod, recordsMod);
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  root.GymLevel = root.GymLevel || {};
  root.GymLevel.state = api;
})(typeof globalThis !== 'undefined' ? globalThis : window, function (data, records) {
  'use strict';

  const STORAGE_KEY = 'coco.app.v1';
  const INSTALL_DISMISSED_KEY = 'cocofit.installDismissed.v1';

  function escapeHtml(value) {
    return String(value === null || value === undefined ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function normalizeExercise(ex) {
    const fallbackDays = Array.isArray(ex.days) ? ex.days.filter(d => data.DAYS.includes(d)) : [];
    const baseRecord = ex.record || {
      weightKg: Number(ex.weightKg) || 0,
      reps: Number(ex.reps) || 1,
      sets: Number(ex.sets) || 1,
      dateISO: records ? records.toISODate(new Date()) : '2026-11-28',
      dateLabel: ex.lastDate || (records ? records.formatSpanishDate(new Date()) : '28 nov 2026')
    };
    const baseLast = ex.lastLog || { ...baseRecord };
    return {
      id: String(ex.id),
      name: String(ex.name || '').trim() || 'Ejercicio',
      muscle: data.MUSCLE_GROUPS.includes(ex.muscle) ? ex.muscle : 'Pecho',
      icon: data.ICONS[ex.icon] ? ex.icon : 'barbell',
      days: fallbackDays,
      record: baseRecord,
      lastLog: baseLast,
      lastDate: ex.lastDate || baseLast.dateLabel || '',
      history: Array.isArray(ex.history) && ex.history.length > 0
        ? ex.history
        : [{ ...baseRecord, id: `h-${Date.now()}`, isRecord: true }]
    };
  }

  function loadState(now = new Date()) {
    const fresh = data.createInitialState(now);
    if (typeof localStorage === 'undefined') return fresh;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return fresh;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return fresh;

      const todayDay = records ? records.getTodayDayCode(now) : fresh.todayDay;
      const exercises = Array.isArray(parsed.exercises)
        ? parsed.exercises.map(normalizeExercise)
        : fresh.exercises;

      const measurements = { ...fresh.measurements };
      if (parsed.measurements && typeof parsed.measurements === 'object') {
        for (const meta of data.MEASURE_META) {
          const v = parsed.measurements[meta.key];
          measurements[meta.key] = (v === null || v === undefined) ? '' : String(v);
        }
      }

      const validTabs = ['entreno', 'medidas', 'progreso', 'ajustes'];
      const validModes = ['hoy', 'dia', 'catalogo'];
      const validDay = data.DAYS.includes(parsed.selectedDay) ? parsed.selectedDay : todayDay;
      const validProgressId = exercises.some(e => e.id === parsed.selectedProgressExerciseId)
        ? parsed.selectedProgressExerciseId
        : (exercises[0] ? exercises[0].id : '');

      return {
        ...fresh,
        tab: validTabs.includes(parsed.tab) ? parsed.tab : 'entreno',
        entrenoMode: validModes.includes(parsed.entrenoMode) ? parsed.entrenoMode : 'hoy',
        unitSystem: parsed.unitSystem === 'imperial' ? 'imperial' : 'metric',
        sex: parsed.sex === 'F' ? 'F' : 'M',
        todayDay,
        selectedDay: parsed.entrenoMode === 'hoy' ? todayDay : validDay,
        selectedMuscle: parsed.selectedMuscle || 'Todos',
        search: typeof parsed.search === 'string' ? parsed.search : '',
        selectedProgressExerciseId: validProgressId,
        exercises,
        measurements,
        measurementsDate: typeof parsed.measurementsDate === 'string' ? parsed.measurementsDate : fresh.measurementsDate
      };
    } catch (_) {
      return fresh;
    }
  }

  function saveState(state) {
    if (typeof localStorage === 'undefined') return;
    try {
      const payload = {
        tab: state.tab,
        entrenoMode: state.entrenoMode,
        unitSystem: state.unitSystem,
        sex: state.sex === 'F' ? 'F' : 'M',
        selectedDay: state.selectedDay,
        selectedMuscle: state.selectedMuscle,
        selectedProgressExerciseId: state.selectedProgressExerciseId,
        exercises: state.exercises,
        measurements: state.measurements,
        measurementsDate: state.measurementsDate
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch (_) {
      // Ignore quota errors in restricted preview contexts
    }
  }

  function resetCleanState(now = new Date()) {
    const clean = data.createInitialState(now, { withDemo: false });
    saveState(clean);
    return clone(clean);
  }

  function resetDemoState(now = new Date()) {
    const fresh = data.createInitialState(now, { withDemo: true });
    saveState(fresh);
    return clone(fresh);
  }

  function exportBackupData(state, now = new Date()) {
    return {
      app: 'CocoFit-House Level',
      version: 1,
      exportedAt: now.toISOString(),
      unitSystem: state.unitSystem === 'imperial' ? 'imperial' : 'metric',
      sex: state.sex === 'F' ? 'F' : 'M',
      exercises: clone(state.exercises || []),
      measurements: clone(state.measurements || data.createEmptyMeasurements()),
      measurementsDate: state.measurementsDate || ''
    };
  }

  function importBackupData(rawJson, now = new Date()) {
    let parsed;
    try {
      parsed = typeof rawJson === 'string' ? JSON.parse(rawJson) : rawJson;
    } catch (_) {
      throw new Error('El archivo no contiene JSON válido.');
    }
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.exercises)) {
      throw new Error('El archivo de respaldo no tiene el formato de CocoFit-House Level.');
    }

    const base = data.createInitialState(now, { withDemo: false });
    const exercises = parsed.exercises.map(normalizeExercise);
    const measurements = { ...base.measurements };
    if (parsed.measurements && typeof parsed.measurements === 'object') {
      for (const meta of data.MEASURE_META) {
        const v = parsed.measurements[meta.key];
        measurements[meta.key] = (v === null || v === undefined) ? '' : String(v);
      }
    }

    const restored = {
      ...base,
      unitSystem: parsed.unitSystem === 'imperial' ? 'imperial' : 'metric',
      sex: parsed.sex === 'F' ? 'F' : 'M',
      selectedProgressExerciseId: exercises[0] ? exercises[0].id : '',
      exercises,
      measurements,
      measurementsDate: typeof parsed.measurementsDate === 'string' ? parsed.measurementsDate : ''
    };
    saveState(restored);
    return restored;
  }

  function filterExercises(exercises, options = {}) {
    const query = String(options.search || '').trim().toLowerCase();
    const mode = options.entrenoMode || 'hoy';
    const day = mode === 'hoy' ? options.todayDay : options.selectedDay;
    const muscle = options.selectedMuscle || 'Todos';

    return exercises.filter(ex => {
      if (query) {
        const matchName = ex.name.toLowerCase().includes(query);
        const matchMuscle = ex.muscle.toLowerCase().includes(query);
        if (!matchName && !matchMuscle) return false;
      }
      if (mode === 'hoy' || mode === 'dia') {
        return Array.isArray(ex.days) && ex.days.includes(day);
      }
      if (mode === 'catalogo' && muscle && muscle !== 'Todos') {
        return ex.muscle === muscle;
      }
      return true;
    });
  }

  function groupExercisesByMuscle(exercises) {
    const groups = [];
    for (const muscle of data.MUSCLE_GROUPS) {
      const items = exercises.filter(ex => ex.muscle === muscle);
      if (items.length > 0) {
        groups.push({ muscle, items });
      }
    }
    return groups;
  }

  function isMeasurementRecorded(val) {
    if (val === '' || val === null || val === undefined) return false;
    const n = Number(val);
    return Number.isFinite(n) && n > 0;
  }

  function partitionMeasurements(measureMeta, measurements) {
    const recorded = [];
    const emptyOrZero = [];
    const map = measurements || {};
    for (const meta of measureMeta) {
      if (isMeasurementRecorded(map[meta.key])) {
        recorded.push(meta);
      } else {
        emptyOrZero.push(meta);
      }
    }
    return { recorded, emptyOrZero };
  }

  function isStandaloneMode(win) {
    if (!win) return false;
    try {
      const mql = win.matchMedia && win.matchMedia('(display-mode: standalone)');
      if (mql && mql.matches) return true;
      const mqlFs = win.matchMedia && win.matchMedia('(display-mode: fullscreen)');
      if (mqlFs && mqlFs.matches) return true;
    } catch (_) {
      // Ignore matchMedia errors
    }
    return Boolean(win.navigator && win.navigator.standalone === true);
  }

  function detectInstallPlatform(ua = '', maxTouchPoints = 0) {
    const str = String(ua || '');
    const isIOS = /(iPhone|iPad|iPod)/i.test(str) || (/Macintosh/i.test(str) && Number(maxTouchPoints) > 1);
    if (isIOS) {
      let browser = 'safari';
      if (/CriOS/i.test(str)) browser = 'chrome';
      else if (/EdgiOS/i.test(str)) browser = 'edge';
      else if (/FxiOS/i.test(str)) browser = 'firefox';
      return { os: 'ios', browser };
    }
    if (/Android/i.test(str)) {
      return { os: 'android', browser: /Chrome/i.test(str) ? 'chrome' : 'browser' };
    }
    return { os: 'desktop', browser: 'browser' };
  }

  function isInstallDismissed() {
    if (typeof localStorage === 'undefined') return false;
    try {
      return localStorage.getItem(INSTALL_DISMISSED_KEY) === '1';
    } catch (_) {
      return false;
    }
  }

  function setInstallDismissed(dismissed = true) {
    if (typeof localStorage === 'undefined') return;
    try {
      if (dismissed) localStorage.setItem(INSTALL_DISMISSED_KEY, '1');
      else localStorage.removeItem(INSTALL_DISMISSED_KEY);
    } catch (_) {
      // Ignore storage errors
    }
  }

  function shouldShowInstallBanner({ standalone = false, dismissed = false, os = 'desktop', hasDeferredPrompt = false } = {}) {
    if (standalone || dismissed) return false;
    return hasDeferredPrompt || os === 'ios' || os === 'android';
  }

  return {
    STORAGE_KEY,
    INSTALL_DISMISSED_KEY,
    escapeHtml,
    loadState,
    saveState,
    resetCleanState,
    resetDemoState,
    exportBackupData,
    importBackupData,
    isMeasurementRecorded,
    partitionMeasurements,
    isStandaloneMode,
    detectInstallPlatform,
    isInstallDismissed,
    setInstallDismissed,
    shouldShowInstallBanner,
    filterExercises,
    groupExercisesByMuscle
  };
});
