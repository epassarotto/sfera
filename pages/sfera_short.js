import {
  collectAndValidateAnswers,
  calcolaSottoscale,
  salvaRispostaCsv,
  formatTimestamp,
  showNotification,
  escapeHtml,
} from "../utils.js";

export const QUESTIONARIO_NAME = "SFERA_short";
export const SHEET_NAME = "risposte_sfera_short";

export const DOMANDE = [
  "Sincronia",
  "Forza",
  "Energia",
  "Ritmo",
  "Attivazione",
];

export const DESCRIPTIONS = [
  "Valuta la capacità di essere presenti e coinvolti in ciò che accade.",
  "Valuta la capacità di riconoscere e utilizzare le proprie risorse.",
  "Valuta la capacità di generare e mantenere un livello di energia adeguato alla situazione.",
  "Valuta la capacità di pianificare e adattarsi in modo efficace alle variazioni delle situazioni vissute.",
  "Valuta la capacità di modulare le proprie risorse in funzione della situazione.",
];

export const SOTTOSCALE_MAP = {
  Sincronia: ["d_1"],
  Forza: ["d_2"],
  Energia: ["d_3"],
  Ritmo: ["d_4"],
  Attivazione: ["d_5"],
};

const SECTIONS = [
  {
    type: "slider",
    min: 0,
    max: 10,
    defaultVal: 5,
    leftLabel: "Nessuna",
    rightLabel: "Moltissima",
    questions: DOMANDE,
    description: DESCRIPTIONS,
  },
];

export function SferaShortQuestionsHtml(sections) {
  let itemCounter = 1;
  let html = "";

  sections.forEach((sec) => {
    sec.questions.forEach((qText) => {
      const idx = itemCounter++;
      html += `
        <div class="question-item" style="border: 1px #8080804f; border-style: solid; padding: 0.5rem; margin-bottom: 10px; border-style: solid; border-radius: 5px;">
          <label class="question-label" for="q_${idx}">${idx}. ${escapeHtml(qText)}</label>
          <p class="text-muted mb-3" style="font-style: italic; font-size: 0.8rem;">${escapeHtml(sec.description[DOMANDE.indexOf(qText)])}</p>
          <div class="d-flex align-items-center gap-3">
            <input
              type="range"
              class="form-range"
              id="q_${idx}"
              name="d_${idx}"
              min="${sec.min}"
              max="${sec.max}"
              value="${sec.defaultVal}"
              oninput="document.getElementById('val_${idx}').textContent = this.value"
            />
            <span id="val_${idx}" class="badge bg-primary fs-6" style="min-width: 2.2rem;">${sec.defaultVal}</span>
          </div>
          <div class="slider-labels">
            <span>${escapeHtml(sec.leftLabel)}</span>
            <span>${escapeHtml(sec.rightLabel)}</span>
          </div>
        </div>
      `;
    });
  });

  return { html }; // Return an object to match `const { html } = ...`
}

export function sferaShortUi() {
  const { html } = SferaShortQuestionsHtml(SECTIONS);
  return `
    <div class="card-custom">
      <div class="mb-4">
        <h2 class="fw-bold text-dark mb-1">Questionario SFERA Short</h2>
        <p class="text-muted mb-0">Valuta ciascuna affermazione selezionando il punteggio corrispondente.</p>
      </div>
      <form id="form-sfera-short">
        <div class="card border-0 bg-light-subtle p-3 rounded-3">
          ${html}
        </div>
        <div class="d-flex align-items-center mt-4 pt-3 border-top">
          <button type="submit" id="btn-save" class="btn btn-success btn-lg me-3 shadow-sm">Salva Risposte</button>
          <button type="button" id="btn-back-home" class="btn btn-outline-secondary btn-lg">Annulla e Torna alla Home</button>
        </div>
      </form>
    </div>
  `;
}

export function sferaShortServer({ page, loggedUser }) {
  const { totalItems } = SferaShortQuestionsHtml(SECTIONS);

  document.getElementById("btn-back-home")?.addEventListener("click", () => page.set("home"));

  document.getElementById("form-sfera-short")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const { mancanti, risposteValide } = collectAndValidateAnswers(totalItems);

    if (mancanti.length > 0) {
      showNotification(
        `Rispondi a tutte le domande prima di salvare. Mancanti: ${mancanti.join(", ")}`,
        "warning"
      );
      return;
    }

    const punteggiSottoscale = calcolaSottoscale(risposteValide, SOTTOSCALE_MAP);
    const nuovaRisposta = {
      timestamp: formatTimestamp(new Date()),
      utente: loggedUser.get() || "anonimo",
      questionario: QUESTIONARIO_NAME,
      ...risposteValide,
      ...punteggiSottoscale,
    };

    const btnSave = document.getElementById("btn-save");
    btnSave.disabled = true;
    btnSave.textContent = "Salvataggio...";
    try {
      await salvaRispostaCsv(SHEET_NAME, nuovaRisposta);
      showNotification("Risposte salvate con successo su Google Drive!", "message");
      page.set("home");
    } catch (err) {
      showNotification(`Errore nel salvataggio: ${err.message}`, "error");
    } finally {
      btnSave.disabled = false;
      btnSave.textContent = "Salva Risposte";
    }
  });
}
