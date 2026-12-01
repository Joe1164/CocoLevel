(function (root) {
  'use strict';

  const GL = root.GymLevel = root.GymLevel || {};

  const modalState = {
    type: null, // 'record' | 'new' | 'guide'
    exerciseId: null,
    measureKey: null,
    newMode: 'custom', // 'preset' | 'custom'
    selectedPresetIndex: 0,
    selectedIcon: 'barbell',
    selectedDays: [],
    confirmDelete: false,
    errorMsg: ''
  };

  let lastFocusedElement = null;

  function getBackdrop() {
    return document.getElementById('modal-backdrop');
  }

  function getBox() {
    return document.getElementById('modal-box');
  }

  function dismissToast() {
    if (GL.app && typeof GL.app.hideToast === 'function') {
      GL.app.hideToast();
      return;
    }
    const toast = document.getElementById('toast');
    if (toast) toast.classList.add('hidden');
  }

  function focusModal() {
    const box = getBox();
    if (!box) return;
    const focusTarget = box.querySelector('button, input, select, [tabindex]:not([tabindex="-1"])') || box;
    if (focusTarget && typeof focusTarget.focus === 'function') {
      focusTarget.focus({ preventScroll: true });
    }
  }

  function openBackdrop() {
    lastFocusedElement = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    dismissToast();
    const backdrop = getBackdrop();
    if (backdrop) backdrop.classList.remove('hidden');
    focusModal();
  }

  function closeModal() {
    modalState.type = null;
    modalState.errorMsg = '';
    const backdrop = getBackdrop();
    if (backdrop) backdrop.classList.add('hidden');
    if (lastFocusedElement && typeof lastFocusedElement.focus === 'function' && document.contains(lastFocusedElement)) {
      lastFocusedElement.focus({ preventScroll: true });
    }
    lastFocusedElement = null;
  }

  function openRecordModal(state, exerciseId) {
    const ex = state.exercises.find(e => e.id === exerciseId);
    if (!ex) return;

    modalState.type = 'record';
    modalState.exerciseId = ex.id;
    modalState.selectedDays = ex.days.slice();
    modalState.confirmDelete = false;
    modalState.errorMsg = '';

    renderRecordModal(state, ex);
    openBackdrop();
  }

  function renderRecordModal(state, ex) {
    const { data, units, state: store } = GL;
    const esc = store.escapeHtml;
    const wUnit = units.weightUnitLabel(state.unitSystem);
    const prWeight = units.formatWeight(ex.record.weightKg, state.unitSystem);
    const lastWeight = units.formatWeight(ex.lastLog.weightKg, state.unitSystem);

    getBox().innerHTML = `
      <div class="modal-header">
        <div class="exercise-ident">
          <div class="exercise-icon-box is-record" aria-hidden="true">
            ${data.ICONS[ex.icon] || data.ICONS.barbell}
          </div>
          <div>
            <h3 id="modal-title" class="modal-title">${esc(ex.name)}</h3>
            <p class="modal-sub">Último registro: ${esc(ex.lastDate || ex.lastLog.dateLabel)}</p>
          </div>
        </div>
        <button type="button" data-action="close-modal" class="modal-close-btn" aria-label="Cerrar">&times;</button>
      </div>

      <div class="modal-pr-summary">
        <span class="pr-badge">Récord actual</span>
        <span class="tabular-nums strong-val">${prWeight} ${wUnit} × ${ex.record.reps} reps · ${ex.record.sets} series</span>
      </div>

      <form id="record-form" class="modal-form" novalidate>
        <div class="form-grid-3">
          <div>
            <label for="rec-weight" class="field-label">Peso (${wUnit})</label>
            <input id="rec-weight" type="number" step="any" min="0" inputmode="decimal"
              data-initial-display="${esc(lastWeight)}"
              data-initial-kg="${esc(String(ex.lastLog.weightKg))}"
              value="${esc(lastWeight)}" class="input-field tabular-nums text-center" required />
          </div>
          <div>
            <label for="rec-reps" class="field-label">Reps</label>
            <input id="rec-reps" type="number" step="1" min="1" inputmode="numeric"
              value="${ex.lastLog.reps}" class="input-field tabular-nums text-center" required />
          </div>
          <div>
            <label for="rec-sets" class="field-label">Series</label>
            <input id="rec-sets" type="number" step="1" min="1" inputmode="numeric"
              value="${ex.lastLog.sets}" class="input-field tabular-nums text-center" required />
          </div>
        </div>

        <div>
          <span class="field-label">Días habituales</span>
          <div class="day-filter-bar" id="modal-days-bar">
            ${data.DAYS.map(d => `
              <button type="button" data-action="toggle-modal-day" data-day="${d}"
                aria-pressed="${modalState.selectedDays.includes(d)}"
                class="day-pill ${modalState.selectedDays.includes(d) ? 'is-selected' : ''}">
                ${d}
              </button>
            `).join('')}
          </div>
        </div>

        <p id="record-error" class="form-error ${modalState.errorMsg ? '' : 'hidden'}">${esc(modalState.errorMsg)}</p>

        <button type="submit" class="btn-primary-record btn-full">
          Guardar Marca (Fecha Hoy Auto)
        </button>
      </form>

      <div class="history-section">
        <div class="field-label">Historial automático (${ex.history.length})</div>
        <div class="history-list">
          ${[...ex.history].reverse().map(h => `
            <div class="history-row">
              <span class="history-date">${esc(h.dateLabel)}</span>
              <div class="history-right">
                ${h.isRecord ? '<span class="pr-badge-sm">PR</span>' : ''}
                <span class="tabular-nums ${h.isRecord ? 'record-value' : 'strong-val'}">
                  ${units.formatWeight(h.weightKg, state.unitSystem)} ${wUnit} × ${h.reps} · ${h.sets}s
                </span>
              </div>
            </div>
          `).join('')}
        </div>
      </div>

      <div class="delete-exercise-wrap">
        ${modalState.confirmDelete ? `
          <button type="button" data-action="confirm-delete-exercise" class="btn-text-danger is-confirm">
            ¿Seguro? Toca para eliminar
          </button>
        ` : `
          <button type="button" data-action="ask-delete-exercise" class="btn-text-danger">
            Eliminar ejercicio
          </button>
        `}
      </div>
    `;
  }

  function openNewExerciseModal(state, initialMode = 'custom') {
    const defaultDay = state.entrenoMode === 'dia' ? state.selectedDay : state.todayDay;
    modalState.type = 'new';
    modalState.newMode = initialMode;
    modalState.selectedPresetIndex = 0;
    modalState.selectedIcon = 'barbell';
    modalState.selectedDays = [defaultDay];
    modalState.errorMsg = '';

    renderNewExerciseModal(state);
    openBackdrop();
  }

  function renderNewExerciseModal(state) {
    const { data, units, state: store } = GL;
    const esc = store.escapeHtml;
    const wUnit = units.weightUnitLabel(state.unitSystem);
    const preset = data.EXERCISE_PRESETS[modalState.selectedPresetIndex] || data.EXERCISE_PRESETS[0];

    const defaultName = modalState.newMode === 'preset' ? preset.name : '';
    const defaultMuscle = modalState.newMode === 'preset' ? preset.muscle : 'Pecho';
    const activeIcon = modalState.newMode === 'preset' ? preset.icon : modalState.selectedIcon;
    const defaultWeight = modalState.newMode === 'preset'
      ? units.formatWeight(preset.defaultWeightKg, state.unitSystem)
      : units.formatWeight(40, state.unitSystem);
    const defaultReps = modalState.newMode === 'preset' ? preset.defaultReps : 10;
    const defaultSets = modalState.newMode === 'preset' ? preset.defaultSets : 3;

    getBox().innerHTML = `
      <div class="modal-header">
        <h3 id="modal-title" class="modal-title">Agregar Ejercicio o Máquina</h3>
        <button type="button" data-action="close-modal" class="modal-close-btn" aria-label="Cerrar">&times;</button>
      </div>

      <div class="segmented-control modal-seg" role="tablist">
        <button type="button" role="tab" aria-selected="${modalState.newMode === 'custom'}"
          data-action="set-new-mode" data-mode="custom"
          class="seg-btn ${modalState.newMode === 'custom' ? 'is-active' : ''}">
          Personalizado
        </button>
        <button type="button" role="tab" aria-selected="${modalState.newMode === 'preset'}"
          data-action="set-new-mode" data-mode="preset"
          class="seg-btn ${modalState.newMode === 'preset' ? 'is-active' : ''}">
          Elegir Existente
        </button>
      </div>

      ${modalState.newMode === 'preset' ? `
        <div class="preset-picker">
          <div class="field-label">Catálogo de máquinas y ejercicios</div>
          <div class="preset-grid">
            ${data.EXERCISE_PRESETS.map((p, idx) => `
              <button type="button" data-action="pick-preset" data-index="${idx}"
                aria-pressed="${idx === modalState.selectedPresetIndex}"
                class="preset-chip ${idx === modalState.selectedPresetIndex ? 'is-selected' : ''}">
                <span class="preset-chip-icon" aria-hidden="true">${data.ICONS[p.icon]}</span>
                <span class="preset-chip-text">
                  <strong>${esc(p.name)}</strong>
                  <small>${esc(p.muscle)}</small>
                </span>
              </button>
            `).join('')}
          </div>
        </div>
      ` : ''}

      <form id="new-exercise-form" class="modal-form" novalidate>
        <div>
          <label for="new-name" class="field-label">Nombre del ejercicio o máquina</label>
          <input id="new-name" type="text" value="${esc(defaultName)}"
            placeholder="Ej. Press Inclinado Mancuernas" class="input-field" required />
        </div>

        <div>
          <label for="new-muscle" class="field-label">Grupo muscular</label>
          <select id="new-muscle" class="select-field">
            ${data.MUSCLE_GROUPS.map(m => `
              <option value="${esc(m)}" ${m === defaultMuscle ? 'selected' : ''}>${esc(m)}</option>
            `).join('')}
          </select>
        </div>

        <div>
          <span class="field-label">Ícono acorde</span>
          <div class="icon-picker-grid" id="icon-picker">
            ${Object.keys(data.ICONS).map(k => `
              <button type="button" data-action="pick-icon" data-icon="${k}"
                aria-pressed="${activeIcon === k}"
                title="${esc(data.ICON_LABELS[k] || k)}"
                class="icon-pick-btn ${activeIcon === k ? 'is-selected' : ''}">
                ${data.ICONS[k]}
                <span>${esc(data.ICON_LABELS[k] || k)}</span>
              </button>
            `).join('')}
          </div>
        </div>

        <div class="form-grid-3">
          <div>
            <label for="new-weight" class="field-label">Peso (${wUnit})</label>
            <input id="new-weight" type="number" step="any" min="0" inputmode="decimal"
              value="${esc(defaultWeight)}" class="input-field tabular-nums text-center" />
          </div>
          <div>
            <label for="new-reps" class="field-label">Reps</label>
            <input id="new-reps" type="number" step="1" min="1" inputmode="numeric"
              value="${defaultReps}" class="input-field tabular-nums text-center" />
          </div>
          <div>
            <label for="new-sets" class="field-label">Series</label>
            <input id="new-sets" type="number" step="1" min="1" inputmode="numeric"
              value="${defaultSets}" class="input-field tabular-nums text-center" />
          </div>
        </div>

        <div>
          <span class="field-label">Días habituales</span>
          <div class="day-filter-bar" id="new-days-bar">
            ${data.DAYS.map(d => `
              <button type="button" data-action="toggle-modal-day" data-day="${d}"
                aria-pressed="${modalState.selectedDays.includes(d)}"
                class="day-pill ${modalState.selectedDays.includes(d) ? 'is-selected' : ''}">
                ${d}
              </button>
            `).join('')}
          </div>
        </div>

        <p id="new-ex-error" class="form-error ${modalState.errorMsg ? '' : 'hidden'}">${esc(modalState.errorMsg)}</p>

        <button type="submit" class="btn-primary-accent btn-full">
          Agregar a CocoFit-House Level
        </button>
      </form>
    `;
  }

  function openGuideModal(state, key) {
    const { data, units, anatomy, state: store } = GL;
    const esc = store.escapeHtml;
    const m = data.MEASURE_META.find(item => item.key === key);
    if (!m) return;

    modalState.type = 'guide';
    modalState.measureKey = key;

    const rawMetric = state.measurements[m.key];
    const unitLabel = m.kind === 'weight'
      ? units.weightUnitLabel(state.unitSystem)
      : units.lengthUnitLabel(state.unitSystem);
    const valStr = rawMetric !== '' && rawMetric !== null && rawMetric !== undefined
      ? `${m.kind === 'weight' ? units.formatWeight(rawMetric, state.unitSystem) : units.formatLength(rawMetric, state.unitSystem)} ${unitLabel}`
      : 'Sin registrar (opcional)';

    getBox().innerHTML = `
      <div class="modal-header">
        <h3 id="modal-title" class="modal-title">Dónde medir: ${esc(m.label)}</h3>
        <button type="button" data-action="close-modal" class="modal-close-btn" aria-label="Cerrar">&times;</button>
      </div>
      <div class="guide-zoom-body">
        ${anatomy.bodyGuideSVG(m.zone, 150)}
        <div class="guide-current-val tabular-nums">Valor actual: <strong>${esc(valStr)}</strong></div>
        <p class="guide-tip-box">${esc(m.tip)}</p>
      </div>
    `;
    openBackdrop();
  }

  function openInstallModal(platform) {
    const info = platform || { os: 'ios', browser: 'safari' };
    modalState.type = 'install';

    let headline = 'Instala CocoFit-House Level en tu celular';
    let stepsHtml = '';
    if (info.os === 'ios') {
      if (info.browser === 'chrome') {
        headline = 'iPhone · Google Chrome';
        stepsHtml = `
          <ol class="install-steps-list">
            <li>Toca el ícono <strong>Compartir</strong> (cuadro con flecha <strong>&#8593;</strong>) arriba a la derecha, junto a la barra de direcciones.</li>
            <li>Baja en la lista y toca <strong>&ldquo;Agregar a pantalla de inicio&rdquo;</strong>.</li>
            <li>Confirma tocando <strong>Agregar</strong>. Se abrirá como app sin barra de navegador.</li>
          </ol>
        `;
      } else if (info.browser === 'edge' || info.browser === 'firefox') {
        headline = 'iPhone · Navegador iOS';
        stepsHtml = `
          <ol class="install-steps-list">
            <li>Abre el botón <strong>Compartir</strong> (&#8593;) del navegador y busca <strong>&ldquo;Agregar a pantalla de inicio&rdquo;</strong>.</li>
            <li>Si no aparece en este navegador, abre el mismo enlace en <strong>Safari</strong> o <strong>Google Chrome</strong> y repite el paso.</li>
          </ol>
        `;
      } else {
        headline = 'iPhone · Safari';
        stepsHtml = `
          <ol class="install-steps-list">
            <li>Toca el botón <strong>Compartir</strong> (cuadro con flecha <strong>&#8593;</strong>) en la barra de Safari.</li>
            <li>Baja y selecciona <strong>&ldquo;Agregar a pantalla de inicio&rdquo;</strong>.</li>
            <li>Toca <strong>Agregar</strong>. Después ábrela desde ese ícono como app normal.</li>
          </ol>
        `;
      }
    } else {
      headline = 'Android · Navegador móvil';
      stepsHtml = `
        <ol class="install-steps-list">
          <li>Toca el menú del navegador (<strong>&#8942;</strong> o <strong>&#9776;</strong>) arriba a la derecha.</li>
          <li>Elige <strong>&ldquo;Instalar aplicación&rdquo;</strong> o <strong>&ldquo;Agregar a la pantalla principal&rdquo;</strong>.</li>
          <li>Toca <strong>Instalar</strong> para tenerla en tu pantalla de inicio y sin internet.</li>
        </ol>
      `;
    }

    getBox().innerHTML = `
      <div class="modal-header">
        <h3 id="modal-title" class="modal-title">Instalar CocoFit-House Level</h3>
        <button type="button" data-action="close-modal" class="modal-close-btn" aria-label="Cerrar">&times;</button>
      </div>
      <div class="install-modal-hero">
        <img src="assets/logo.png" alt="Logo CocoFit-House Level" class="brand-logo" />
        <div>
          <div class="settings-title">${headline}</div>
          <div class="measure-tip">Funciona sin internet y guarda tus datos privados en tu celular</div>
        </div>
      </div>
      <div class="install-platform-block">
        ${stepsHtml}
      </div>
      <div class="install-modal-actions">
        <button type="button" data-action="close-modal" class="btn-primary-record btn-full">
          Entendido
        </button>
        <button type="button" data-action="dismiss-install" class="btn-outline-muted">
          Ya la instalé / No volver a mostrar
        </button>
      </div>
    `;
    openBackdrop();
  }

  GL.modals = {
    modalState,
    closeModal,
    openRecordModal,
    renderRecordModal,
    openNewExerciseModal,
    renderNewExerciseModal,
    openGuideModal,
    openInstallModal
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
