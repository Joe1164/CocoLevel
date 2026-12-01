(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  root.GymLevel = root.GymLevel || {};
  root.GymLevel.units = api;
})(typeof globalThis !== 'undefined' ? globalThis : window, function () {
  'use strict';

  const KG_TO_LB = 2.20462;
  const CM_TO_IN = 1 / 2.54;

  function isImperial(unitSystem) {
    return unitSystem === 'imperial' || unitSystem === 'lb' || unitSystem === 'in';
  }

  function toFiniteNumber(value) {
    if (value === null || value === undefined || value === '') return null;
    const n = typeof value === 'number' ? value : Number(String(value).trim());
    return Number.isFinite(n) ? n : null;
  }

  function convertWeightFromKg(kg, unitSystem = 'metric') {
    const n = toFiniteNumber(kg);
    if (n === null) return null;
    return isImperial(unitSystem) ? n * KG_TO_LB : n;
  }

  function convertWeightToKg(val, unitSystem = 'metric') {
    const n = toFiniteNumber(val);
    if (n === null || n < 0) return null;
    return isImperial(unitSystem) ? n / KG_TO_LB : n;
  }

  function convertLengthFromCm(cm, unitSystem = 'metric') {
    const n = toFiniteNumber(cm);
    if (n === null) return null;
    return isImperial(unitSystem) ? n * CM_TO_IN : n;
  }

  function convertLengthToCm(val, unitSystem = 'metric') {
    const n = toFiniteNumber(val);
    if (n === null || n < 0) return null;
    return isImperial(unitSystem) ? n * 2.54 : n;
  }

  function formatValue(num, decimals = 1) {
    const n = toFiniteNumber(num);
    if (n === null) return '';
    const factor = Math.pow(10, decimals);
    const rounded = Math.round((n + Number.EPSILON) * factor) / factor;
    if (decimals <= 0) return String(Math.round(rounded));
    if (Number.isInteger(rounded)) return String(rounded);
    return rounded.toFixed(decimals).replace(/(\.\d*?[1-9])0+$/, '$1').replace(/\.0+$/, '');
  }

  function formatWeight(kg, unitSystem = 'metric', decimals) {
    const converted = convertWeightFromKg(kg, unitSystem);
    if (converted === null) return '';
    const d = decimals === undefined ? (!isImperial(unitSystem) ? 2 : 1) : decimals;
    return formatValue(converted, d);
  }

  function resolveWeightKgInput(rawInput, unitSystem = 'metric', context = {}) {
    const raw = rawInput === null || rawInput === undefined ? '' : String(rawInput).trim();
    if (raw === '') return null;
    const parsed = toFiniteNumber(raw);
    if (parsed === null || parsed < 0) return null;

    if (isImperial(unitSystem)) {
      const initialDisplay = context.initialDisplay !== undefined && context.initialDisplay !== null
        ? String(context.initialDisplay).trim()
        : '';
      const initialKg = toFiniteNumber(context.initialWeightKg);
      if (initialDisplay !== '' && raw === initialDisplay && initialKg !== null && initialKg >= 0) {
        return initialKg;
      }

      const convertedKg = convertWeightToKg(parsed, 'imperial');
      if (convertedKg === null) return null;

      const recordKg = toFiniteNumber(context.currentRecordWeightKg);
      if (recordKg !== null && recordKg >= 0) {
        const recordDisplay = formatWeight(recordKg, 'imperial');
        const inputDisplay = formatValue(parsed, 1);
        if (recordDisplay === inputDisplay && Math.abs(convertedKg - recordKg) <= 0.03) {
          return recordKg;
        }
      }
      return convertedKg;
    }

    return convertWeightToKg(parsed, unitSystem);
  }

  function formatLength(cm, unitSystem = 'metric', decimals = 1) {
    const converted = convertLengthFromCm(cm, unitSystem);
    if (converted === null) return '';
    return formatValue(converted, decimals);
  }

  function weightUnitLabel(unitSystem = 'metric') {
    return isImperial(unitSystem) ? 'lb' : 'kg';
  }

  function lengthUnitLabel(unitSystem = 'metric') {
    return isImperial(unitSystem) ? 'in' : 'cm';
  }

  return {
    KG_TO_LB,
    CM_TO_IN,
    isImperial,
    convertWeightFromKg,
    convertWeightToKg,
    convertLengthFromCm,
    convertLengthToCm,
    formatValue,
    formatWeight,
    formatLength,
    resolveWeightKgInput,
    weightUnitLabel,
    lengthUnitLabel
  };
});
