(function (root) {
  'use strict';

  const GL = root.GymLevel = root.GymLevel || {};
  let appState = null;
  let toastTimer = null;
  let resetCleanArmed = false;
  let deferredInstallPrompt = null;
  let platformInfo = { os: 'desktop', browser: 'browser' };

  function updateInstallBanner() {
    const banner = document.getElementById('install-banner');
    if (!banner || !GL.state) return;
    const standalone = GL.state.isStandaloneMode(root);
    const dismissed = GL.state.isInstallDismissed();
    const show = GL.state.shouldShowInstallBanner({
      standalone,
      dismissed,
      os: platformInfo.os,
      hasDeferredPrompt: Boolean(deferredInstallPrompt)
    });
    banner.classList.toggle('hidden', !show);

    const sub = document.getElementById('install-banner-sub');
    if (sub && show) {
      if (deferredInstallPrompt) {
        sub.textContent = 'Toca Instalar para agregarla en 1 paso';
      } else if (platformInfo.os === 'ios') {
        sub.textContent = 'Agrégala a tu pantalla de inicio en iPhone';
      } else {
        sub.textContent = 'Instálala como app en tu celular';
      }
    }
  }

  function hideToast() {
    const toast = document.getElementById('toast');
    if (toastTimer) {
      clearTimeout(toastTimer);
      toastTimer = null;
    }
    if (toast) toast.classList.add('hidden');
  }

  function showToast(message) {
    const toast = document.getElementById('toast');
    const msgEl = document.getElementById('toast-msg');
    if (!toast || !msgEl) return;
    msgEl.textContent = message;
    toast.classList.remove('hidden');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.add('hidden');
      toastTimer = null;
    }, 2600);
  }

  function updateHeader() {
    const todayBadge = document.getElementById('header-today-badge');
    const unitBtn = document.getElementById('header-unit-toggle');
    if (todayBadge && appState) {
      todayBadge.textContent = `HOY · ${appState.todayDay}`;
    }
    if (unitBtn && appState) {
      const isMetric = appState.unitSystem === 'metric';
      unitBtn.textContent = isMetric ? 'kg / cm' : 'lb / in';
      unitBtn.setAttribute('aria-pressed', String(!isMetric));
    }
  }

  function updateNav() {
    document.querySelectorAll('[data-action="switch-tab"]').forEach(btn => {
      const active = btn.dataset.tab === appState.tab;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-current', active ? 'page' : 'false');
    });
  }

  function renderMain() {
    const container = document.getElementById('app-content');
    if (!container || !appState) return;
    const { views } = GL;
    if (appState.tab === 'entreno') {
      container.innerHTML = views.renderEntreno(appState);
    } else if (appState.tab === 'medidas') {
      container.innerHTML = views.renderMedidas(appState);
    } else if (appState.tab === 'progreso') {
      container.innerHTML = views.renderProgreso(appState);
    } else {
      container.innerHTML = views.renderAjustes(appState);
    }
    updateHeader();
    updateNav();
    updateInstallBanner();
  }

  function renderEntrenoDynamicOnly() {
    const dyn = document.getElementById('entreno-dynamic');
    if (!dyn) {
      renderMain();
      return;
    }
    dyn.innerHTML = GL.views.renderEntrenoList(appState);
  }

  function toggleUnitSystem() {
    appState.unitSystem = appState.unitSystem === 'metric' ? 'imperial' : 'metric';
    GL.state.saveState(appState);
    renderMain();
    showToast(
      appState.unitSystem === 'metric'
        ? 'Unidades cambiadas a kg y cm'
        : 'Unidades cambiadas a lb y pulgadas (in)'
    );
  }

  function handleActionClick(target) {
    const action = target.dataset.action;
    const { state: store, modals, records, data } = GL;

    switch (action) {
      case 'switch-tab': {
        const tab = target.dataset.tab;
        if (tab && tab !== appState.tab) {
          appState.tab = tab;
          modals.closeModal();
          store.saveState(appState);
          renderMain();
        }
        break;
      }
      case 'toggle-unit':
        toggleUnitSystem();
        break;
      case 'set-entreno-mode': {
        const mode = target.dataset.mode;
        if (mode) {
          appState.entrenoMode = mode;
          if (mode === 'hoy') {
            appState.selectedDay = appState.todayDay;
          }
          store.saveState(appState);
          renderEntrenoDynamicOnly();
        }
        break;
      }
      case 'select-day': {
        const day = target.dataset.day;
        if (day) {
          appState.selectedDay = day;
          appState.entrenoMode = day === appState.todayDay ? 'hoy' : 'dia';
          store.saveState(appState);
          renderEntrenoDynamicOnly();
        }
        break;
      }
      case 'select-muscle': {
        const muscle = target.dataset.muscle || 'Todos';
        appState.selectedMuscle = muscle;
        store.saveState(appState);
        renderEntrenoDynamicOnly();
        break;
      }
      case 'open-record': {
        const id = target.dataset.id;
        modals.openRecordModal(appState, id);
        break;
      }
      case 'open-new-exercise':
        modals.openNewExerciseModal(appState, 'custom');
        break;
      case 'open-new-preset':
        modals.openNewExerciseModal(appState, 'preset');
        break;
      case 'open-guide': {
        const key = target.dataset.key;
        modals.openGuideModal(appState, key);
        break;
      }
      case 'trigger-install': {
        if (deferredInstallPrompt) {
          const promptEvent = deferredInstallPrompt;
          deferredInstallPrompt = null;
          promptEvent.prompt();
          if (promptEvent.userChoice && typeof promptEvent.userChoice.then === 'function') {
            promptEvent.userChoice.then(choice => {
              if (choice && choice.outcome === 'accepted') {
                store.setInstallDismissed(true);
                showToast('¡CocoFit-House Level instalada en tu celular!');
              }
              updateInstallBanner();
            }).catch(() => {
              updateInstallBanner();
            });
          } else {
            updateInstallBanner();
          }
        } else {
          modals.openInstallModal(platformInfo);
        }
        break;
      }
      case 'dismiss-install': {
        store.setInstallDismissed(true);
        modals.closeModal();
        updateInstallBanner();
        showToast('Aviso oculto. Siempre puedes instalarla desde Ajustes.');
        break;
      }
      case 'ask-delete-exercise': {
        modals.modalState.confirmDelete = true;
        const ex = appState.exercises.find(e => e.id === modals.modalState.exerciseId);
        if (ex) modals.renderRecordModal(appState, ex);
        break;
      }
      case 'confirm-delete-exercise': {
        const id = modals.modalState.exerciseId;
        const idx = appState.exercises.findIndex(e => e.id === id);
        if (idx >= 0) {
          const removedName = appState.exercises[idx].name;
          appState.exercises.splice(idx, 1);
          if (appState.selectedProgressExerciseId === id) {
            appState.selectedProgressExerciseId = appState.exercises[0] ? appState.exercises[0].id : '';
          }
          store.saveState(appState);
          modals.closeModal();
          renderMain();
          showToast(`"${removedName}" eliminado`);
        }
        break;
      }
      case 'close-modal':
        modals.closeModal();
        break;
      case 'toggle-modal-day': {
        const day = target.dataset.day;
        if (!day) break;
        const idx = modals.modalState.selectedDays.indexOf(day);
        if (idx >= 0) {
          modals.modalState.selectedDays.splice(idx, 1);
        } else {
          modals.modalState.selectedDays.push(day);
        }
        const pressed = modals.modalState.selectedDays.includes(day);
        target.classList.toggle('is-selected', pressed);
        target.setAttribute('aria-pressed', String(pressed));
        break;
      }
      case 'set-new-mode': {
        const mode = target.dataset.mode === 'preset' ? 'preset' : 'custom';
        modals.modalState.newMode = mode;
        modals.modalState.errorMsg = '';
        if (mode === 'preset') {
          const preset = data.EXERCISE_PRESETS[modals.modalState.selectedPresetIndex] || data.EXERCISE_PRESETS[0];
          if (preset) modals.modalState.selectedIcon = preset.icon;
        }
        modals.renderNewExerciseModal(appState);
        const modeBtn = document.querySelector(`#modal-box [data-action="set-new-mode"][data-mode="${mode}"]`);
        if (modeBtn) modeBtn.focus({ preventScroll: true });
        break;
      }
      case 'pick-preset': {
        const idx = Number(target.dataset.index);
        if (Number.isInteger(idx) && data.EXERCISE_PRESETS[idx]) {
          modals.modalState.selectedPresetIndex = idx;
          modals.modalState.selectedIcon = data.EXERCISE_PRESETS[idx].icon;
          modals.modalState.errorMsg = '';
          modals.renderNewExerciseModal(appState);
          const presetBtn = document.querySelector(`#modal-box [data-action="pick-preset"][data-index="${idx}"]`);
          if (presetBtn) presetBtn.focus({ preventScroll: true });
        }
        break;
      }
      case 'pick-icon': {
        const icon = target.dataset.icon;
        if (icon && data.ICONS[icon]) {
          modals.modalState.selectedIcon = icon;
          document.querySelectorAll('#icon-picker [data-action="pick-icon"]').forEach(btn => {
            const selected = btn.dataset.icon === icon;
            btn.classList.toggle('is-selected', selected);
            btn.setAttribute('aria-pressed', String(selected));
          });
        }
        break;
      }
      case 'set-sex': {
        const sex = target.dataset.sex === 'F' ? 'F' : 'M';
        appState.sex = sex;
        store.saveState(appState);
        document.querySelectorAll('[data-action="set-sex"]').forEach(btn => {
          const active = btn.dataset.sex === sex;
          btn.classList.toggle('is-active', active);
          btn.setAttribute('aria-pressed', String(active));
        });
        const idealBody = document.getElementById('ideal-weight-card-body');
        if (idealBody) {
          idealBody.innerHTML = GL.views.renderIdealWeightBody(appState);
        }
        break;
      }
      case 'save-measurements': {
        const invalidInputs = Array.from(document.querySelectorAll('.measure-input')).filter(inputEl => {
          if (inputEl.validity && inputEl.validity.badInput) return true;
          const raw = inputEl.value.trim();
          if (raw === '') return false;
          const parsed = Number(raw);
          return !Number.isFinite(parsed) || parsed < 0;
        });
        if (invalidInputs.length > 0) {
          invalidInputs.forEach(inputEl => {
            inputEl.value = formatMeasurementDisplay(inputEl.dataset.measureKey, inputEl.dataset.measureKind);
          });
          showToast('Los valores de medidas no pueden ser negativos.');
          break;
        }
        appState.measurementsDate = records.formatSpanishDate(new Date());
        store.saveState(appState);
        renderMain();
        showToast('Medidas guardadas con fecha de hoy');
        break;
      }
      case 'export-backup': {
        const payload = store.exportBackupData(appState, new Date());
        const json = JSON.stringify(payload, null, 2);
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `coco-backup-${records.toISODate(new Date())}.json`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        showToast('Copia de seguridad descargada (.json)');
        break;
      }
      case 'import-backup': {
        const fileInput = document.getElementById('import-backup-input');
        if (fileInput) {
          fileInput.value = '';
          fileInput.click();
        }
        break;
      }
      case 'reset-clean': {
        if (!resetCleanArmed) {
          resetCleanArmed = true;
          target.textContent = '¿Seguro? Toca otra vez para borrar todo';
          showToast('Toca de nuevo para confirmar el borrado total');
          setTimeout(() => {
            resetCleanArmed = false;
            if (document.contains(target)) {
              target.textContent = 'Borrar todos mis datos (empezar en cero)';
            }
          }, 4000);
          break;
        }
        resetCleanArmed = false;
        appState = store.resetCleanState(new Date());
        modals.closeModal();
        renderMain();
        showToast('Datos borrados. CocoFit-House Level está en cero.');
        break;
      }
      case 'reset-demo': {
        resetCleanArmed = false;
        appState = store.resetDemoState(new Date());
        modals.closeModal();
        renderMain();
        showToast('Ejemplos de prueba cargados');
        break;
      }
      default:
        break;
    }
  }

  function handleRecordSubmit() {
    const { units, records, modals, state: store } = GL;
    const exIndex = appState.exercises.findIndex(e => e.id === modals.modalState.exerciseId);
    if (exIndex === -1) return;

    const ex = appState.exercises[exIndex];
    const weightEl = document.getElementById('rec-weight');
    const rawW = weightEl.value.trim();
    const rawR = document.getElementById('rec-reps').value.trim();
    const rawS = document.getElementById('rec-sets').value.trim();
    const errEl = document.getElementById('record-error');

    const weightKg = (weightEl.validity && weightEl.validity.badInput)
      ? null
      : units.resolveWeightKgInput(rawW, appState.unitSystem, {
        initialDisplay: weightEl.dataset.initialDisplay,
        initialWeightKg: weightEl.dataset.initialKg,
        currentRecordWeightKg: ex.record && ex.record.weightKg
      });
    const reps = Number(rawR);
    const sets = Number(rawS);

    if (weightKg === null || !Number.isFinite(weightKg) || weightKg < 0) {
      errEl.textContent = 'Ingresa un peso válido mayor o igual a 0.';
      errEl.classList.remove('hidden');
      return;
    }
    if (!Number.isInteger(reps) || reps < 1) {
      errEl.textContent = 'Las repeticiones deben ser un entero mayor o igual a 1.';
      errEl.classList.remove('hidden');
      return;
    }
    if (!Number.isInteger(sets) || sets < 1) {
      errEl.textContent = 'Las series deben ser un entero mayor o igual a 1.';
      errEl.classList.remove('hidden');
      return;
    }

    const result = records.logExerciseMark(ex, { weightKg, reps, sets }, new Date());
    result.exercise.days = modals.modalState.selectedDays.slice();
    appState.exercises[exIndex] = result.exercise;

    store.saveState(appState);
    modals.closeModal();
    renderMain();

    const wUnit = units.weightUnitLabel(appState.unitSystem);
    if (result.isNewPR) {
      showToast(`¡Nuevo récord en ${ex.name}: ${units.formatWeight(result.exercise.record.weightKg, appState.unitSystem)} ${wUnit}!`);
    } else {
      showToast(`Marca guardada. Récord vigente: ${units.formatWeight(result.exercise.record.weightKg, appState.unitSystem)} ${wUnit}`);
    }
  }

  function handleNewExerciseSubmit() {
    const { units, records, modals, data, state: store } = GL;
    const nameInput = document.getElementById('new-name');
    const name = nameInput.value.trim();
    const muscle = document.getElementById('new-muscle').value;
    const newWeightEl = document.getElementById('new-weight');
    const rawW = newWeightEl.value.trim();
    const rawR = document.getElementById('new-reps').value.trim();
    const rawS = document.getElementById('new-sets').value.trim();
    const errEl = document.getElementById('new-ex-error');

    if (!name) {
      errEl.textContent = 'Escribe un nombre para el ejercicio o máquina.';
      errEl.classList.remove('hidden');
      nameInput.focus();
      return;
    }

    const parsedW = rawW === '' ? 0 : Number(rawW);
    const weightKg = (newWeightEl.validity && newWeightEl.validity.badInput)
      ? null
      : units.convertWeightToKg(parsedW, appState.unitSystem);
    const reps = Number(rawR);
    const sets = Number(rawS);

    if (weightKg === null || weightKg < 0) {
      errEl.textContent = 'El peso inicial debe ser mayor o igual a 0.';
      errEl.classList.remove('hidden');
      return;
    }
    if (!Number.isInteger(reps) || reps < 1 || !Number.isInteger(sets) || sets < 1) {
      errEl.textContent = 'Reps y series deben ser enteros mayores o iguales a 1.';
      errEl.classList.remove('hidden');
      return;
    }

    const now = new Date();
    const dateISO = records.toISODate(now);
    const dateLabel = records.formatSpanishDate(now);
    const cleanWeightKg = Math.round(weightKg * 100) / 100;
    const initialMark = { weightKg: cleanWeightKg, reps, sets, dateISO, dateLabel };

    const newExercise = {
      id: `ex-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      name,
      muscle: data.MUSCLE_GROUPS.includes(muscle) ? muscle : 'Pecho',
      icon: data.ICONS[modals.modalState.selectedIcon] ? modals.modalState.selectedIcon : 'barbell',
      days: modals.modalState.selectedDays.slice(),
      record: { ...initialMark },
      lastLog: { ...initialMark },
      lastDate: dateLabel,
      history: [{ ...initialMark, id: `h-${Date.now()}`, isRecord: true }]
    };

    appState.exercises.unshift(newExercise);
    if (!appState.selectedProgressExerciseId) {
      appState.selectedProgressExerciseId = newExercise.id;
    }
    store.saveState(appState);
    modals.closeModal();
    renderMain();
    showToast(`"${name}" agregado a CocoFit-House Level`);
  }

  function formatMeasurementDisplay(key, kind) {
    const rawMetric = appState && appState.measurements ? appState.measurements[key] : '';
    if (rawMetric === '' || rawMetric === null || rawMetric === undefined) return '';
    return kind === 'weight'
      ? GL.units.formatWeight(rawMetric, appState.unitSystem)
      : GL.units.formatLength(rawMetric, appState.unitSystem, 1);
  }

  function handleMeasurementInput(inputEl) {
    const key = inputEl.dataset.measureKey;
    const kind = inputEl.dataset.measureKind;
    if (!key) return;

    const isBadInput = Boolean(inputEl.validity && inputEl.validity.badInput);
    const raw = inputEl.value.trim();
    if (raw === '') {
      if (isBadInput) {
        return;
      }
      appState.measurements[key] = '';
    } else {
      const parsed = Number(raw);
      if (!Number.isFinite(parsed) || parsed < 0) {
        inputEl.value = formatMeasurementDisplay(key, kind);
        showToast('Los valores de medidas no pueden ser negativos.');
        return;
      }
      const metricVal = kind === 'weight'
        ? GL.units.convertWeightToKg(parsed, appState.unitSystem)
        : GL.units.convertLengthToCm(parsed, appState.unitSystem);
      if (metricVal !== null) {
        appState.measurements[key] = String(Math.round(metricVal * 1000) / 1000);
      }
    }

    appState.measurementsDate = GL.records.formatSpanishDate(new Date());
    const dateEl = document.getElementById('measurements-date-label');
    if (dateEl) dateEl.textContent = appState.measurementsDate;

    const rowCard = inputEl.closest('.measure-card');
    if (rowCard) {
      const recorded = GL.state.isMeasurementRecorded(appState.measurements[key]);
      rowCard.classList.toggle('is-recorded', recorded);
      rowCard.classList.toggle('is-empty', !recorded);
    }

    if (key === 'peso' || key === 'estatura') {
      const idealBody = document.getElementById('ideal-weight-card-body');
      if (idealBody) {
        idealBody.innerHTML = GL.views.renderIdealWeightBody(appState);
      }
    }

    GL.state.saveState(appState);
  }

  function init() {
    appState = GL.state.loadState(new Date());
    const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
    const touchPts = typeof navigator !== 'undefined' ? (navigator.maxTouchPoints || 0) : 0;
    platformInfo = GL.state.detectInstallPlatform(ua, touchPts);

    if (typeof window !== 'undefined') {
      window.addEventListener('beforeinstallprompt', event => {
        event.preventDefault();
        deferredInstallPrompt = event;
        updateInstallBanner();
      });

      window.addEventListener('appinstalled', () => {
        deferredInstallPrompt = null;
        GL.state.setInstallDismissed(true);
        GL.modals.closeModal();
        updateInstallBanner();
        showToast('¡CocoFit-House Level instalada!');
      });
    }

    document.addEventListener('click', event => {
      const actionTarget = event.target.closest('[data-action]');
      if (actionTarget) {
        handleActionClick(actionTarget);
        return;
      }
      if (event.target && event.target.id === 'modal-backdrop') {
        GL.modals.closeModal();
      }
    });

    document.addEventListener('input', event => {
      const target = event.target;
      if (!target) return;
      if (target.id === 'search-input') {
        appState.search = target.value;
        renderEntrenoDynamicOnly();
      } else if (target.classList.contains('measure-input')) {
        handleMeasurementInput(target);
      }
    });

    document.addEventListener('change', event => {
      const target = event.target;
      if (!target) return;
      if (target.id === 'progress-exercise-select') {
        appState.selectedProgressExerciseId = target.value;
        GL.state.saveState(appState);
        renderMain();
      } else if (target.id === 'import-backup-input') {
        const file = target.files && target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          try {
            appState = GL.state.importBackupData(String(reader.result || ''), new Date());
            GL.modals.closeModal();
            renderMain();
            showToast(`Respaldo importado (${appState.exercises.length} ejercicios)`);
          } catch (err) {
            showToast(err && err.message ? err.message : 'Archivo de respaldo inválido');
          }
        };
        reader.readAsText(file);
      }
    });

    document.addEventListener('focusout', event => {
      const target = event.target;
      if (!target || !target.classList || !target.classList.contains('measure-input')) return;
      const isBadInput = Boolean(target.validity && target.validity.badInput);
      const raw = target.value.trim();
      if (raw !== '' || isBadInput) {
        const parsed = Number(raw);
        if (isBadInput || !Number.isFinite(parsed) || parsed < 0) {
          target.value = formatMeasurementDisplay(target.dataset.measureKey, target.dataset.measureKind);
          showToast('Los valores de medidas no pueden ser negativos.');
        }
      }
      const nextTarget = event.relatedTarget;
      const stayingInMeasures = nextTarget && nextTarget.classList && nextTarget.classList.contains('measure-input');
      if (!stayingInMeasures && appState && appState.tab === 'medidas') {
        renderMain();
      }
    });

    document.addEventListener('submit', event => {
      if (event.target && event.target.id === 'record-form') {
        event.preventDefault();
        handleRecordSubmit();
      } else if (event.target && event.target.id === 'new-exercise-form') {
        event.preventDefault();
        handleNewExerciseSubmit();
      }
    });

    document.addEventListener('keydown', event => {
      if (event.key === 'Escape') {
        GL.modals.closeModal();
      }
    });

    document.addEventListener('dblclick', event => {
      event.preventDefault();
    }, { passive: false });

    renderMain();

    if (
      typeof navigator !== 'undefined' &&
      'serviceWorker' in navigator &&
      typeof location !== 'undefined' &&
      (location.protocol === 'http:' || location.protocol === 'https:')
    ) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
  }

  GL.app = {
    init,
    hideToast,
    getState: () => appState
  };

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', init);
    } else {
      init();
    }
  }
})(typeof globalThis !== 'undefined' ? globalThis : window);
