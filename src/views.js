(function (root) {
  'use strict';

  const GL = root.GymLevel = root.GymLevel || {};

  function renderEntrenoList(state) {
    const { data, units, state: store } = GL;
    const esc = store.escapeHtml;
    const weightUnit = units.weightUnitLabel(state.unitSystem);
    const filtered = store.filterExercises(state.exercises, state);

    const modeTabs = `
      <div class="segmented-control" role="tablist" aria-label="Vista de entrenamiento">
        <button type="button" role="tab" aria-selected="${state.entrenoMode === 'hoy'}"
          data-action="set-entreno-mode" data-mode="hoy"
          class="seg-btn ${state.entrenoMode === 'hoy' ? 'is-active' : ''}">
          Hoy (${state.exercises.filter(e => e.days.includes(state.todayDay)).length})
        </button>
        <button type="button" role="tab" aria-selected="${state.entrenoMode === 'dia'}"
          data-action="set-entreno-mode" data-mode="dia"
          class="seg-btn ${state.entrenoMode === 'dia' ? 'is-active' : ''}">
          Por Día
        </button>
        <button type="button" role="tab" aria-selected="${state.entrenoMode === 'catalogo'}"
          data-action="set-entreno-mode" data-mode="catalogo"
          class="seg-btn ${state.entrenoMode === 'catalogo' ? 'is-active' : ''}">
          Catálogo (${state.exercises.length})
        </button>
      </div>
    `;

    const activeDay = state.entrenoMode === 'hoy' ? state.todayDay : state.selectedDay;
    const dayFilter = state.entrenoMode !== 'catalogo' ? `
      <div class="day-filter-bar" role="group" aria-label="Filtro por día de la semana">
        ${data.DAYS.map(d => {
          const isToday = d === state.todayDay;
          const isSelected = d === activeDay;
          return `
            <button type="button" data-action="select-day" data-day="${d}"
              aria-pressed="${isSelected}"
              class="day-pill ${isSelected ? 'is-selected' : ''} ${isToday ? 'is-today' : ''}">
              <span>${d}</span>
              ${isToday ? '<span class="today-dot" aria-hidden="true"></span>' : ''}
            </button>
          `;
        }).join('')}
      </div>
    ` : `
      <div class="muscle-filter-bar" role="group" aria-label="Filtro por grupo muscular">
        ${['Todos', ...data.MUSCLE_GROUPS].map(m => `
          <button type="button" data-action="select-muscle" data-muscle="${esc(m)}"
            aria-pressed="${state.selectedMuscle === m}"
            class="chip-btn ${state.selectedMuscle === m ? 'is-selected' : ''}">
            ${esc(m)}
          </button>
        `).join('')}
      </div>
    `;

    const heroBanner = state.entrenoMode === 'hoy' ? `
      <section class="today-banner card" aria-label="Resumen de hoy">
        <div class="today-banner-left">
          <span class="pr-badge">HOY · ${esc(data.DAY_NAMES[state.todayDay] || state.todayDay)}</span>
          <p class="today-banner-sub">${filtered.length} ${filtered.length === 1 ? 'ejercicio programado' : 'ejercicios programados'} para hoy</p>
        </div>
        <button type="button" data-action="open-new-exercise" class="btn-outline-accent">
          + Agregar
        </button>
      </section>
    ` : (state.entrenoMode === 'dia' ? `
      <div class="section-caption">
        <span>Rutina de <strong>${esc(data.DAY_NAMES[state.selectedDay] || state.selectedDay)}</strong></span>
        <span class="tabular-nums">${filtered.length} ${filtered.length === 1 ? 'ejercicio' : 'ejercicios'}</span>
      </div>
    ` : '');

    function renderExerciseCard(ex) {
      const prWeight = units.formatWeight(ex.record.weightKg, state.unitSystem);
      const lastWeight = units.formatWeight(ex.lastLog.weightKg, state.unitSystem);
      const lastDiffersFromPR =
        ex.lastLog.weightKg !== ex.record.weightKg ||
        ex.lastLog.reps !== ex.record.reps ||
        ex.lastLog.sets !== ex.record.sets;

      return `
        <article class="record-card card" data-exercise-id="${esc(ex.id)}">
          <div class="record-card-top">
            <div class="exercise-ident">
              <div class="exercise-icon-box" aria-hidden="true">
                ${data.ICONS[ex.icon] || data.ICONS.barbell}
              </div>
              <div class="exercise-meta">
                <h3 class="exercise-title">${esc(ex.name)}</h3>
                <div class="exercise-subline">
                  <span class="muscle-tag">${esc(ex.muscle)}</span>
                  <span aria-hidden="true">•</span>
                  <span>Últ: ${esc(ex.lastDate || ex.lastLog.dateLabel)}</span>
                </div>
              </div>
            </div>
            <button type="button" data-action="open-record" data-id="${esc(ex.id)}" class="btn-record-cta">
              ↑ Récord
            </button>
          </div>

          <div class="pr-metrics-box">
            <div class="pr-header-row">
              <span class="pr-badge">Récord Actual</span>
              <span class="pr-date">${esc(ex.record.dateLabel || '')}</span>
            </div>
            <div class="metrics-grid">
              <div class="metric-cell">
                <span class="metric-label">Peso</span>
                <span class="metric-value tabular-nums">${prWeight} <small>${weightUnit}</small></span>
              </div>
              <div class="metric-cell metric-cell-bordered">
                <span class="metric-label">Reps</span>
                <span class="metric-value is-record tabular-nums">${ex.record.reps}</span>
              </div>
              <div class="metric-cell">
                <span class="metric-label">Series</span>
                <span class="metric-value is-accent tabular-nums">${ex.record.sets}</span>
              </div>
            </div>
            ${lastDiffersFromPR ? `
              <div class="last-session-note tabular-nums">
                Último registro: ${lastWeight} ${weightUnit} × ${ex.lastLog.reps} reps · ${ex.lastLog.sets} series
              </div>
            ` : ''}
          </div>

          <div class="habitual-days-row">
            <span class="habitual-label">Días habituales:</span>
            <div class="days-mini-group" aria-label="Días habituales">
              ${data.DAYS.map(d => `
                <span class="day-mini ${ex.days.includes(d) ? 'is-active' : ''}">${d}</span>
              `).join('')}
            </div>
          </div>
        </article>
      `;
    }

    let listHtml = '';
    if (state.exercises.length === 0) {
      listHtml = `
        <div class="empty-card card">
          <strong>Tu gimnasio empieza aquí</strong>
          <p>Elige un ejercicio o máquina del catálogo rápido, o crea el tuyo con su ícono y días habituales.</p>
          <div class="empty-actions-row">
            <button type="button" data-action="open-new-preset" class="btn-primary-record">+ Elegir existente</button>
            <button type="button" data-action="open-new-exercise" class="btn-outline-accent">+ Crear personalizado</button>
          </div>
        </div>
      `;
    } else if (filtered.length === 0) {
      listHtml = `
        <div class="empty-card card">
          <p>No hay ejercicios para este filtro.</p>
          <button type="button" data-action="open-new-exercise" class="btn-primary-record">+ Agregar ejercicio</button>
        </div>
      `;
    } else if (state.entrenoMode === 'catalogo') {
      const grouped = store.groupExercisesByMuscle(filtered);
      listHtml = grouped.map(group => `
        <section class="muscle-section" data-muscle-group="${esc(group.muscle)}">
          <div class="muscle-section-header">
            <h3 class="muscle-section-title">${esc(group.muscle)}</h3>
            <span class="muscle-count tabular-nums">${group.items.length}</span>
          </div>
          <div class="cards-stack">
            ${group.items.map(renderExerciseCard).join('')}
          </div>
        </section>
      `).join('');
    } else {
      listHtml = `<div class="cards-stack">${filtered.map(renderExerciseCard).join('')}</div>`;
    }

    return `
      ${modeTabs}
      ${dayFilter}
      ${heroBanner}
      ${listHtml}
    `;
  }

  function renderEntreno(state) {
    const esc = GL.state.escapeHtml;
    return `
      <div class="view-stack">
        <div class="search-wrap">
          <svg class="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <circle cx="11" cy="11" r="7"></circle>
            <path d="M21 21l-4.35-4.35"></path>
          </svg>
          <input id="search-input" type="search" value="${esc(state.search)}"
            placeholder="Buscar ejercicio o grupo muscular..."
            aria-label="Buscar ejercicio o grupo muscular"
            class="search-input" />
        </div>
        <div id="entreno-dynamic">
          ${renderEntrenoList(state)}
        </div>
      </div>
    `;
  }

  function renderIdealWeightBody(state) {
    const { units, records, state: store } = GL;
    const esc = store.escapeHtml;
    const wUnit = units.weightUnitLabel(state.unitSystem);
    const heightCm = state.measurements ? state.measurements.estatura : '';
    const weightKg = state.measurements ? state.measurements.peso : '';
    const calc = records.calculateIdealWeight(heightCm, weightKg, state.sex);

    if (!calc) {
      return `
        <p class="ideal-empty-note">
          Ingresa tu <strong>Estatura / Tamaño</strong> (y opcionalmente tu <strong>Peso</strong>) para calcular tu peso ideal según tu sexo y rango saludable.
        </p>
      `;
    }

    const idealStr = `${units.formatWeight(calc.idealKg, state.unitSystem, 1)} ${wUnit}`;
    const minStr = units.formatWeight(calc.minHealthyKg, state.unitSystem, 1);
    const maxStr = `${units.formatWeight(calc.maxHealthyKg, state.unitSystem, 1)} ${wUnit}`;

    let statusHtml = '';
    if (calc.bmi !== null) {
      const diffDisplay = units.formatWeight(Math.abs(calc.diffKg), state.unitSystem, 1);
      const diffText = Math.abs(calc.diffKg) < 0.5
        ? '¡Justo en tu peso ideal!'
        : (calc.diffKg > 0 ? `+${diffDisplay} ${wUnit} sobre ideal` : `-${diffDisplay} ${wUnit} bajo ideal`);
      const isHealthy = calc.bmi >= 18.5 && calc.bmi < 25;
      statusHtml = `
        <div class="ideal-status-row">
          <span class="ideal-bmi-pill ${isHealthy ? 'is-record' : 'is-warn'} tabular-nums">
            IMC ${units.formatValue(calc.bmi, 1)} · ${esc(calc.bmiCategory)}
          </span>
          <span class="ideal-diff-text tabular-nums">${esc(diffText)}</span>
        </div>
      `;
    } else {
      statusHtml = `<p class="ideal-hint-sub">Agrega también tu <strong>Peso</strong> para calcular tu IMC y diferencia exacta.</p>`;
    }

    return `
      <div class="ideal-metrics-grid">
        <div class="ideal-metric-box">
          <span class="metric-label">Peso Ideal (${calc.sex === 'F' ? 'Mujer' : 'Hombre'})</span>
          <span class="ideal-metric-val is-record tabular-nums">${esc(idealStr)}</span>
        </div>
        <div class="ideal-metric-box">
          <span class="metric-label">Rango Saludable</span>
          <span class="ideal-metric-val is-accent tabular-nums">${esc(minStr)} – ${esc(maxStr)}</span>
        </div>
      </div>
      ${statusHtml}
    `;
  }

  function renderMedidas(state) {
    const { data, units, anatomy, state: store } = GL;
    const esc = store.escapeHtml;
    const wUnit = units.weightUnitLabel(state.unitSystem);
    const lUnit = units.lengthUnitLabel(state.unitSystem);
    const { recorded, emptyOrZero } = store.partitionMeasurements(data.MEASURE_META, state.measurements);

    function renderMeasureCard(m, isRecorded) {
      const rawMetric = state.measurements[m.key];
      const displayVal = rawMetric === '' || rawMetric === null || rawMetric === undefined
        ? ''
        : (m.kind === 'weight'
          ? units.formatWeight(rawMetric, state.unitSystem)
          : units.formatLength(rawMetric, state.unitSystem, 1));
      const unitLabel = m.kind === 'weight' ? wUnit : lUnit;

      return `
        <div class="measure-card card ${isRecorded ? 'is-recorded' : 'is-empty'}" data-measure-row="${esc(m.key)}">
          <button type="button" data-action="open-guide" data-key="${esc(m.key)}"
            class="measure-guide-btn" title="Ampliar guía de ${esc(m.label)}"
            aria-label="Ver guía anatómica de ${esc(m.label)}">
            ${anatomy.bodyGuideSVG(m.zone, 56)}
          </button>
          <div class="measure-info">
            <div class="measure-name-row">
              <span class="measure-name">${esc(m.label)}</span>
              ${isRecorded ? '<span class="measure-recorded-dot" aria-hidden="true"></span>' : ''}
            </div>
            <div class="measure-tip">${esc(m.tip)}</div>
          </div>
          <div class="measure-input-group">
            <input type="number" step="${m.kind === 'weight' ? 'any' : '0.1'}" min="0" inputmode="decimal"
              class="measure-input tabular-nums"
              data-measure-key="${esc(m.key)}"
              data-measure-kind="${esc(m.kind)}"
              value="${esc(displayVal)}"
              placeholder="--"
              aria-label="${esc(m.label)} (${esc(unitLabel)})" />
            <span class="measure-unit">${esc(unitLabel)}</span>
          </div>
        </div>
      `;
    }

    return `
      <div class="view-stack">
        <div class="view-header-row">
          <div>
            <h2 class="view-title">Medidas Corporales</h2>
            <p class="view-subtitle">${data.MEASURE_META.length} campos opcionales · Toca la guía para ampliar</p>
          </div>
          <button type="button" data-action="save-measurements" class="btn-primary-record">
            Guardar
          </button>
        </div>

        <div class="card date-status-card">
          <span class="muted-label">Último control registrado:</span>
          <span id="measurements-date-label" class="accent-value">${esc(state.measurementsDate || 'Sin registros aún')}</span>
        </div>

        <section class="card ideal-card" aria-label="Calculadora de peso ideal">
          <div class="ideal-card-head">
            <div>
              <div class="settings-title">Calculadora de Peso Ideal</div>
              <div class="measure-tip">Según tu estatura, peso y sexo</div>
            </div>
            <div class="sex-toggle" role="group" aria-label="Sexo para cálculo de peso ideal">
              <button type="button" data-action="set-sex" data-sex="M"
                aria-pressed="${state.sex !== 'F'}"
                class="sex-btn ${state.sex !== 'F' ? 'is-active' : ''}">
                Hombre
              </button>
              <button type="button" data-action="set-sex" data-sex="F"
                aria-pressed="${state.sex === 'F'}"
                class="sex-btn ${state.sex === 'F' ? 'is-active' : ''}">
                Mujer
              </button>
            </div>
          </div>
          <div id="ideal-weight-card-body">
            ${renderIdealWeightBody(state)}
          </div>
        </section>

        ${recorded.length > 0 ? `
          <div class="measure-group-block">
            <div class="measure-section-head">
              <span class="measure-section-title is-record">Con registro</span>
              <span class="pr-badge tabular-nums">${recorded.length}</span>
            </div>
            <div class="cards-stack">
              ${recorded.map(m => renderMeasureCard(m, true)).join('')}
            </div>
          </div>
        ` : ''}

        ${emptyOrZero.length > 0 ? `
          <div class="measure-group-block">
            <div class="measure-section-head">
              <span class="measure-section-title">Sin registro / en 0</span>
              <span class="muscle-count tabular-nums">${emptyOrZero.length}</span>
            </div>
            <div class="cards-stack">
              ${emptyOrZero.map(m => renderMeasureCard(m, false)).join('')}
            </div>
          </div>
        ` : ''}
      </div>
    `;
  }

  function renderProgreso(state) {
    const { units, state: store } = GL;
    const esc = store.escapeHtml;
    const wUnit = units.weightUnitLabel(state.unitSystem);
    const lUnit = units.lengthUnitLabel(state.unitSystem);

    const selectedEx = state.exercises.find(e => e.id === state.selectedProgressExerciseId) || state.exercises[0];
    const totalPRs = state.exercises.reduce(
      (acc, ex) => acc + ex.history.filter(h => h.isRecord).length,
      0
    );
    const totalLogs = state.exercises.reduce((acc, ex) => acc + ex.history.length, 0);

    // Guarded body metrics (never NaN / Infinity)
    const numOrNull = val => {
      if (val === '' || val === null || val === undefined) return null;
      const n = Number(val);
      return Number.isFinite(n) && n > 0 ? n : null;
    };

    const pesoKg = numOrNull(state.measurements.peso);
    const brazoICm = numOrNull(state.measurements.brazoIzq);
    const brazoDCm = numOrNull(state.measurements.brazoDer);
    const musloICm = numOrNull(state.measurements.musloIzq);
    const musloDCm = numOrNull(state.measurements.musloDer);
    const hombrosCm = numOrNull(state.measurements.hombros);
    const cinturaCm = numOrNull(state.measurements.cintura);

    const pesoDisplay = pesoKg !== null ? `${units.formatWeight(pesoKg, state.unitSystem)} ${wUnit}` : '—';
    const brazoDisplay = (brazoICm !== null || brazoDCm !== null)
      ? `${brazoICm !== null ? units.formatLength(brazoICm, state.unitSystem) : '—'} / ${brazoDCm !== null ? units.formatLength(brazoDCm, state.unitSystem) : '—'} ${lUnit}`
      : '—';
    const musloDisplay = (musloICm !== null || musloDCm !== null)
      ? `${musloICm !== null ? units.formatLength(musloICm, state.unitSystem) : '—'} / ${musloDCm !== null ? units.formatLength(musloDCm, state.unitSystem) : '—'} ${lUnit}`
      : '—';
    const ratioDisplay = (hombrosCm !== null && cinturaCm !== null && cinturaCm > 0)
      ? units.formatValue(hombrosCm / cinturaCm, 2)
      : '—';

    let chartHtml = '<p class="empty-inline">Agrega un ejercicio para visualizar su evolución.</p>';
    if (selectedEx) {
      const history = selectedEx.history || [];
      const maxKg = Math.max(0, ...history.map(h => Number(h.weightKg) || 0));

      chartHtml = `
        <div class="progress-chart-head">
          <div>
            <div class="progress-ex-title">${esc(selectedEx.name)}</div>
            <div class="view-subtitle">Historial en ${wUnit} (${history.length} ${history.length === 1 ? 'marca' : 'marcas'})</div>
          </div>
          <span class="pr-pill tabular-nums">PR: ${units.formatWeight(selectedEx.record.weightKg, state.unitSystem)} ${wUnit}</span>
        </div>

        <div class="chart-bars" role="img" aria-label="Gráfica de evolución de ${esc(selectedEx.name)}">
          ${history.map(h => {
            const val = units.formatWeight(h.weightKg, state.unitSystem);
            const pct = maxKg > 0 ? Math.max(24, Math.round((h.weightKg / maxKg) * 100)) : 50;
            const shortDate = (h.dateLabel || '').slice(0, 6);
            return `
              <div class="chart-col">
                <span class="chart-val tabular-nums ${h.isRecord ? 'is-record' : ''}">${val}</span>
                <div class="chart-bar ${h.isRecord ? 'is-record' : ''}" style="height: ${Math.round(pct * 0.65)}%"></div>
                <span class="chart-date">${esc(shortDate)}</span>
              </div>
            `;
          }).join('')}
        </div>
      `;
    }

    return `
      <div class="view-stack">
        <div>
          <h2 class="view-title">Tu Progreso</h2>
          <p class="view-subtitle">Evolución automática de récords y simetría</p>
        </div>

        <div class="stats-grid">
          <div class="card stat-card">
            <span class="muted-label">Ejercicios</span>
            <span class="stat-num is-accent tabular-nums">${state.exercises.length}</span>
          </div>
          <div class="card stat-card">
            <span class="muted-label">Récords (PR)</span>
            <span class="stat-num is-record tabular-nums">${totalPRs}</span>
          </div>
          <div class="card stat-card">
            <span class="muted-label">Registros</span>
            <span class="stat-num tabular-nums">${totalLogs}</span>
          </div>
        </div>

        <div class="card chart-card">
          <label for="progress-exercise-select" class="field-label">Ejercicio a inspeccionar</label>
          <select id="progress-exercise-select" class="select-field">
            ${state.exercises.map(ex => `
              <option value="${esc(ex.id)}" ${selectedEx && selectedEx.id === ex.id ? 'selected' : ''}>
                ${esc(ex.name)} (${esc(ex.muscle)})
              </option>
            `).join('')}
          </select>
          ${chartHtml}
        </div>

        <div class="card balance-card">
          <div class="balance-title">Balance Corporal (${wUnit} / ${lUnit})</div>
          <div class="balance-row">
            <span class="muted-label">Peso corporal</span>
            <span class="tabular-nums strong-val">${pesoDisplay}</span>
          </div>
          <div class="balance-row">
            <span class="muted-label">Brazos (I / D)</span>
            <span class="tabular-nums accent-value">${brazoDisplay}</span>
          </div>
          <div class="balance-row">
            <span class="muted-label">Muslos (I / D)</span>
            <span class="tabular-nums accent-value">${musloDisplay}</span>
          </div>
          <div class="balance-row balance-row-last">
            <span class="muted-label">Ratio Hombros / Cintura</span>
            <span class="tabular-nums record-value">${ratioDisplay}</span>
          </div>
        </div>
      </div>
    `;
  }

  function renderAjustes(state) {
    const isMetric = state.unitSystem === 'metric';
    return `
      <div class="view-stack">
        <div>
          <h2 class="view-title">Ajustes</h2>
          <p class="view-subtitle">Unidades, copia de seguridad e instalación en iPhone y Android</p>
        </div>

        <div class="card settings-card">
          <div class="settings-row">
            <div>
              <div class="settings-title">Sistema de unidades</div>
              <div class="settings-desc">Alterna instantáneamente entre kg/cm y lb/in en ejercicios y medidas</div>
            </div>
            <button type="button" data-action="toggle-unit" class="unit-toggle-pill">
              ${isMetric ? 'kg / cm' : 'lb / in'}
            </button>
          </div>
        </div>

        <div class="card settings-card">
          <div class="settings-title">Copia de seguridad local</div>
          <p class="settings-desc">
            Tus récords y medidas se guardan en este dispositivo sin internet. Exporta un archivo <code>.json</code> para respaldarlos o pasarlos a otro celular.
          </p>
          <div class="backup-actions-grid">
            <button type="button" data-action="export-backup" class="btn-primary-accent">
              Exportar (.json)
            </button>
            <button type="button" data-action="import-backup" class="btn-outline-accent">
              Importar (.json)
            </button>
          </div>
          <input type="file" id="import-backup-input" accept=".json,application/json" class="hidden" />
        </div>

        <div class="card settings-card">
          <div class="settings-title record-value">Instalar en tu celular (iPhone o Android)</div>
          <button type="button" data-action="trigger-install" class="btn-primary-record btn-full">
            Instalar CocoFit-House Level
          </button>

          <div class="install-platform-block">
            <div class="install-platform-title">iPhone (Safari, Chrome u otro navegador)</div>
            <ol class="install-steps-list">
              <li>Abre <strong>CocoFit-House Level</strong> en <strong>Google Chrome</strong> (iOS 16.4+) o <strong>Safari</strong> (en versiones antiguas de iOS usa Safari).</li>
              <li>Toca el botón <strong>Compartir</strong> (cuadro con flecha hacia arriba; en Chrome está arriba a la derecha y en Safari en la barra inferior).</li>
              <li>Elige <strong>&ldquo;Agregar a pantalla de inicio&rdquo;</strong> y toca <strong>Agregar</strong>.</li>
            </ol>
          </div>

          <div class="install-platform-block">
            <div class="install-platform-title">Android (Chrome, Samsung Internet, Edge, Brave)</div>
            <ol class="install-steps-list">
              <li>Abre <strong>CocoFit-House Level</strong> en tu navegador.</li>
              <li>Si sale el aviso <strong>&ldquo;Instalar aplicación&rdquo;</strong>, tócalo; si no, abre el menú del navegador (<strong>&#8942;</strong> o <strong>&#9776;</strong>).</li>
              <li>Elige <strong>&ldquo;Instalar aplicación&rdquo;</strong> o <strong>&ldquo;Agregar a la pantalla principal&rdquo;</strong> y confirma <strong>Instalar</strong>.</li>
            </ol>
          </div>
        </div>

        <div class="card settings-card">
          <div class="settings-title">Gestión de datos</div>
          <p class="settings-desc">
            Puedes empezar en blanco en cualquier momento o cargar ejemplos para probar la app.
          </p>
          <button type="button" data-action="reset-clean" class="btn-outline-danger">
            Borrar todos mis datos (empezar en cero)
          </button>
          <button type="button" data-action="reset-demo" class="btn-outline-muted">
            Cargar ejemplos de prueba
          </button>
        </div>
      </div>
    `;
  }

  GL.views = {
    renderEntrenoList,
    renderEntreno,
    renderIdealWeightBody,
    renderMedidas,
    renderProgreso,
    renderAjustes
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
