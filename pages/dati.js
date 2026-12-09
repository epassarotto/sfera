import { caricaCsvSicuro, SUBSCALE_PREFIX, PALETTE, escapeHtml } from "../utils.js";

export const QUESTIONARI_REGISTRY = {
  valutazione: {
    label: "SFERA",
    sheetName: "risposte_sfera",
    yMin: 2,
    yMax: 10,
  },
  dpmi: {
    label: "DPMI",
    sheetName: "risposte_dpmi",
    yMin: 1,
    yMax: 5,
  },
  monitoring: {
    label: "Monitoraggio",
    sheetName: "risposte_monitoring",
    yMin: 0,
    yMax: 20,
  },
  sfera_short: {
    label: "SFERA Short",
    sheetName: "risposte_sfera_short",
    yMin: 0,
    yMax: 10,
  },
};

export function datiUi() {
  const optionsHtml = Object.entries(QUESTIONARI_REGISTRY)
    .map(([key, cfg]) => `<option value="${key}">${escapeHtml(cfg.label)}</option>`)
    .join("");

  return `
    <div>
      <div class="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h2 class="fw-bold text-dark mb-0">Dashboard Sottoscale Personali</h2>
          <p id="subtitle-user" class="text-muted mb-0"></p>
        </div>
        <button id="btn-back-home" class="btn btn-outline-primary btn-sm">← Torna alla Home</button>
      </div>

      <div class="card-custom mb-4">
        <div class="row g-3 align-items-end">
          <div class="col-md-4">
            <label class="form-label fw-semibold" for="selected-quest">Seleziona Questionario:</label>
            <select id="selected-quest" class="form-select">${optionsHtml}</select>
          </div>
          <div class="col-md-3">
            <label class="form-label fw-semibold" for="date-start">Data inizio:</label>
            <input type="date" id="date-start" class="form-control" />
          </div>
          <div class="col-md-3">
            <label class="form-label fw-semibold" for="date-end">Data fine:</label>
            <input type="date" id="date-end" class="form-control" />
          </div>
          <div class="col-md-2">
            <button id="btn-reset-dates" type="button" class="btn btn-outline-secondary w-100">Tutte le date</button>
          </div>
        </div>
      </div>

      <div id="dati-content"></div>
    </div>
  `;
}

export function datiServer({ page, loggedUser }) {
  const currentUser = loggedUser.get();
  const subEl = document.getElementById("subtitle-user");
  if (subEl) {
    subEl.textContent = `Dati longitudinali relativi a: ${currentUser}`;
  }

  document.getElementById("btn-back-home")?.addEventListener("click", () => page.set("home"));

  let userRows = [];

  async function loadAndRenderSelectedQuest() {
    const qKey = document.getElementById("selected-quest").value;
    const cfg = QUESTIONARI_REGISTRY[qKey];
    const contentEl = document.getElementById("dati-content");

    contentEl.innerHTML = `
      <div class="text-center py-4">
        <div class="spinner-border text-primary" role="status"></div>
        <p class="text-muted mt-2">Caricamento dati da Google Drive...</p>
      </div>
    `;

    try {
      const allRows = await caricaCsvSicuro(cfg.sheetName);
      userRows = allRows
        .filter((r) => String(r.utente || "").trim() === currentUser)
        .map((r) => {
          const ts = String(r.timestamp || "").trim();
          const dateStr = ts.slice(0, 10);
          return { ...r, _ts: ts, _dateStr: dateStr };
        })
        .filter((r) => /^\d{4}-\d{2}-\d{2}$/.test(r._dateStr))
        .sort((a, b) => a._ts.localeCompare(b._ts));

      if (userRows.length === 0) {
        contentEl.innerHTML = `
          <div class="alert alert-info border-0 shadow-sm rounded-3 p-4">
            <h4 class="alert-heading fw-bold">Nessun dato personale trovato</h4>
            <p class="mb-0">Non risultano ancora compilazioni registrate per '${escapeHtml(cfg.label)}' dall'utente '${escapeHtml(currentUser)}'.</p>
          </div>
        `;
        return;
      }

      const minDate = userRows[0]._dateStr;
      const maxDate = userRows[userRows.length - 1]._dateStr;
      const startInput = document.getElementById("date-start");
      const endInput = document.getElementById("date-end");
      startInput.min = minDate;
      startInput.max = maxDate;
      startInput.value = minDate;
      endInput.min = minDate;
      endInput.max = maxDate;
      endInput.value = maxDate;

      renderCharts(cfg);
    } catch (err) {
      contentEl.innerHTML = `
        <div class="alert alert-danger border-0 shadow-sm rounded-3 p-4">
          Errore nel caricamento dei dati: ${escapeHtml(err.message)}
        </div>
      `;
    }
  }

  function renderCharts(cfg) {
    const contentEl = document.getElementById("dati-content");
    const startVal = document.getElementById("date-start").value;
    const endVal = document.getElementById("date-end").value;

    const filtered = userRows.filter((r) => {
      if (startVal && r._dateStr < startVal) return false;
      if (endVal && r._dateStr > endVal) return false;
      return true;
    });

    if (filtered.length === 0) {
      contentEl.innerHTML = `
        <div class="alert alert-warning border-0 shadow-sm rounded-3 p-4">
          <h4 class="alert-heading fw-bold">Nessun dato nell'intervallo selezionato</h4>
          <p class="mb-0">Prova ad ampliare l'intervallo temporale o clicca su 'Tutte le date'.</p>
        </div>
      `;
      return;
    }

    const totalPerDay = {};
    filtered.forEach((r) => {
      totalPerDay[r._dateStr] = (totalPerDay[r._dateStr] || 0) + 1;
    });
    const countPerDay = {};
    const xLabels = filtered.map((r) => {
      countPerDay[r._dateStr] = (countPerDay[r._dateStr] || 0) + 1;
      return totalPerDay[r._dateStr] === 1
        ? r._dateStr
        : `${r._dateStr} (#${countPerDay[r._dateStr]})`;
    });

    const scaleCols = Object.keys(filtered[0]).filter((k) => k.startsWith(SUBSCALE_PREFIX));
    if (scaleCols.length === 0) {
      contentEl.innerHTML = `<div class="alert alert-warning">Nessuna sottoscala trovata nei dati.</div>`;
      return;
    }

    contentEl.innerHTML = `
      <div class="card-custom mb-4">
        <h5 class="fw-bold text-dark mb-3">Andamento Longitudinale — ${escapeHtml(cfg.label)}</h5>
        <div id="lineplot-sottoscale" style="height: 430px;"></div>
      </div>
      <div class="card-custom mb-4">
        <h5 class="fw-bold text-dark mb-3">Confronto Punteggi per Data — ${escapeHtml(cfg.label)}</h5>
        <div id="barchart-sottoscale" style="height: 450px;"></div>
      </div>
    `;

    const lineTraces = scaleCols.map((col, idx) => {
      const cleanName = col.slice(SUBSCALE_PREFIX.length);
      const color = PALETTE[idx % PALETTE.length];
      return {
        x: xLabels,
        y: filtered.map((r) => Number(r[col])),
        name: cleanName,
        type: "scatter",
        mode: "lines+markers",
        line: { width: 3, color },
        marker: { size: 9, color, line: { width: 1.5, color: "white" } },
        hovertemplate: `<b>${cleanName}</b><br>Punteggio: <b>%{y}</b><extra></extra>`,
      };
    });

    const barTraces = scaleCols.map((col, idx) => {
      const cleanName = col.slice(SUBSCALE_PREFIX.length);
      const color = PALETTE[idx % PALETTE.length];
      const yVals = filtered.map((r) => Number(r[col]));
      return {
        x: xLabels,
        y: yVals,
        name: cleanName,
        type: "bar",
        text: yVals.map(String),
        textposition: "outside",
        textfont: { size: 11, color: "#334155" },
        marker: { color, line: { color: "white", width: 1 } },
        hovertemplate: `<b>${cleanName}</b><br>Punteggio: <b>%{y}</b><extra></extra>`,
      };
    });

    const baseLayout = {
      template: "plotly_white",
      margin: { l: 45, r: 20, t: 40, b: 60 },
      xaxis: {
        type: "category",
        title: "Data di Compilazione",
        showgrid: false,
        tickangle: -25,
      },
      legend: {
        title: { text: "Sottoscale" },
        orientation: "h",
        yanchor: "bottom",
        y: 1.02,
        xanchor: "left",
        x: 0,
      },
    };

    Plotly.newPlot(
      "lineplot-sottoscale",
      lineTraces,
      {
        ...baseLayout,
        hovermode: "x unified",
        yaxis: {
          title: `Punteggio (${cfg.yMin} – ${cfg.yMax})`,
          dtick: cfg.yMax - cfg.yMin <= 15 ? 1 : undefined,
          gridcolor: "#e2e8f0",
          zeroline: false,
        },
      },
      { displayModeBar: false, responsive: true }
    );

    Plotly.newPlot(
      "barchart-sottoscale",
      barTraces,
      {
        ...baseLayout,
        barmode: "group",
        bargap: 0.22,
        bargroupgap: 0.08,
        yaxis: {
          title: "Punteggio Sottoscala",
          dtick: cfg.yMax <= 20 ? 2 : undefined,
          gridcolor: "#e2e8f0",
          zeroline: true,
          zerolinecolor: "#cbd5e1",
        },
      },
      { displayModeBar: false, responsive: true }
    );
  }

  document.getElementById("selected-quest")?.addEventListener("change", loadAndRenderSelectedQuest);
  document.getElementById("date-start")?.addEventListener("change", () => {
    const qKey = document.getElementById("selected-quest").value;
    renderCharts(QUESTIONARI_REGISTRY[qKey]);
  });
  document.getElementById("date-end")?.addEventListener("change", () => {
    const qKey = document.getElementById("selected-quest").value;
    renderCharts(QUESTIONARI_REGISTRY[qKey]);
  });
  document.getElementById("btn-reset-dates")?.addEventListener("click", () => {
    if (userRows.length === 0) return;
    document.getElementById("date-start").value = userRows[0]._dateStr;
    document.getElementById("date-end").value = userRows[userRows.length - 1]._dateStr;
    const qKey = document.getElementById("selected-quest").value;
    renderCharts(QUESTIONARI_REGISTRY[qKey]);
  });

  loadAndRenderSelectedQuest();
}
