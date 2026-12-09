import {
  buildQuestionsHtml,
  collectAndValidateAnswers,
  calcolaSottoscale,
  salvaRispostaCsv,
  formatTimestamp,
  showNotification,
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
  },
];

export function sferaShortUi() {
  const { html } = buildQuestionsHtml(SECTIONS);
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
  const { totalItems } = buildQuestionsHtml(SECTIONS);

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
