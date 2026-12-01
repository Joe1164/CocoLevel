(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  root.GymLevel = root.GymLevel || {};
  root.GymLevel.records = api;
})(typeof globalThis !== 'undefined' ? globalThis : window, function () {
  'use strict';

  const WEEKDAY_CODES = ['D', 'L', 'M', 'X', 'J', 'V', 'S'];
  const SPANISH_MONTHS = [
    'ene', 'feb', 'mar', 'abr', 'may', 'jun',
    'jul', 'ago', 'sep', 'oct', 'nov', 'dic'
  ];

  function getTodayDayCode(date = new Date()) {
    const d = date instanceof Date ? date : new Date(date);
    if (Number.isNaN(d.getTime())) {
      throw new Error('Invalid date supplied to getTodayDayCode');
    }
    return WEEKDAY_CODES[d.getDay()];
  }

  function toISODate(date = new Date()) {
    const d = date instanceof Date ? date : new Date(date);
    if (Number.isNaN(d.getTime())) {
      throw new Error('Invalid date supplied to toISODate');
    }
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function formatSpanishDate(date = new Date()) {
    const d = date instanceof Date ? date : new Date(date);
    if (Number.isNaN(d.getTime())) {
      throw new Error('Invalid date supplied to formatSpanishDate');
    }
    const day = d.getDate();
    const month = SPANISH_MONTHS[d.getMonth()];
    const year = d.getFullYear();
    return `${day} ${month} ${year}`;
  }

  function isNewRecord(currentRecord, candidate) {
    if (!candidate) return false;
    const nw = Number(candidate.weightKg);
    const nr = Number(candidate.reps);
    const ns = Number(candidate.sets);
    if (!Number.isFinite(nw) || nw < 0 || !Number.isFinite(nr) || nr < 1 || !Number.isFinite(ns) || ns < 1) {
      return false;
    }
    if (!currentRecord) return true;

    const cw = Number(currentRecord.weightKg) || 0;
    const cr = Number(currentRecord.reps) || 0;
    const cs = Number(currentRecord.sets) || 0;

    if (nw > cw) return true;
    if (nw < cw) return false;
    if (nr > cr) return true;
    if (nr < cr) return false;
    return ns > cs;
  }

  function logExerciseMark(exercise, payload, date = new Date()) {
    if (!exercise || typeof exercise !== 'object') {
      throw new Error('Exercise object is required');
    }
    const weightKg = Number(payload && payload.weightKg);
    const reps = Number(payload && payload.reps);
    const sets = Number(payload && payload.sets);

    if (!Number.isFinite(weightKg) || weightKg < 0) {
      throw new Error('El peso debe ser mayor o igual a 0.');
    }
    if (!Number.isInteger(reps) || reps < 1) {
      throw new Error('Las repeticiones deben ser al menos 1.');
    }
    if (!Number.isInteger(sets) || sets < 1) {
      throw new Error('Las series deben ser al menos 1.');
    }

    const cleanWeightKg = Math.round(weightKg * 100) / 100;
    const dateISO = toISODate(date);
    const dateLabel = formatSpanishDate(date);
    const currentRecord = exercise.record || null;
    const newPR = isNewRecord(currentRecord, { weightKg: cleanWeightKg, reps, sets });

    const entry = {
      id: `${dateISO}-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
      dateISO,
      dateLabel,
      weightKg: cleanWeightKg,
      reps,
      sets,
      isRecord: newPR
    };

    const nextLastLog = {
      weightKg: cleanWeightKg,
      reps,
      sets,
      dateISO,
      dateLabel
    };

    const nextRecord = newPR
      ? {
          weightKg: cleanWeightKg,
          reps,
          sets,
          dateISO,
          dateLabel
        }
      : { ...currentRecord };

    const priorHistory = Array.isArray(exercise.history) ? exercise.history.slice() : [];
    const updatedExercise = {
      ...exercise,
      record: nextRecord,
      lastLog: nextLastLog,
      lastDate: dateLabel,
      history: [...priorHistory, entry]
    };

    return {
      exercise: updatedExercise,
      isNewPR: newPR,
      entry
    };
  }

  function calculateIdealWeight(heightCm, weightKg, sex = 'M') {
    const h = Number(heightCm);
    if (!Number.isFinite(h) || h <= 0) {
      return null;
    }

    const normalizedSex = sex === 'F' ? 'F' : 'M';
    const heightM = h / 100;
    const minHealthyKg = 18.5 * heightM * heightM;
    const maxHealthyKg = 24.9 * heightM * heightM;
    const heightIn = h / 2.54;
    const devineBase = normalizedSex === 'F' ? 45.5 : 50;
    const rawIdealKg = devineBase + 2.3 * (heightIn - 60);
    const idealKg = Math.max(minHealthyKg, rawIdealKg);

    const w = Number(weightKg);
    const hasWeight = Number.isFinite(w) && w > 0;
    let bmi = null;
    let bmiCategory = '';
    let diffKg = null;

    if (hasWeight) {
      bmi = w / (heightM * heightM);
      if (bmi < 18.5) bmiCategory = 'Bajo peso';
      else if (bmi < 25) bmiCategory = 'Peso saludable';
      else if (bmi < 30) bmiCategory = 'Sobrepeso';
      else bmiCategory = 'Obesidad';
      diffKg = w - idealKg;
    }

    return {
      sex: normalizedSex,
      heightCm: h,
      idealKg: Math.round(idealKg * 10) / 10,
      minHealthyKg: Math.round(minHealthyKg * 10) / 10,
      maxHealthyKg: Math.round(maxHealthyKg * 10) / 10,
      bmi: bmi !== null ? Math.round(bmi * 10) / 10 : null,
      bmiCategory,
      diffKg: diffKg !== null ? Math.round(diffKg * 10) / 10 : null
    };
  }

  return {
    WEEKDAY_CODES,
    SPANISH_MONTHS,
    getTodayDayCode,
    toISODate,
    formatSpanishDate,
    isNewRecord,
    logExerciseMark,
    calculateIdealWeight
  };
});
