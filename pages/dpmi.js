import {
  buildQuestionsHtml,
  collectAndValidateAnswers,
  calcolaSottoscale,
  salvaRispostaCsv,
  formatTimestamp,
  showNotification,
} from "../utils.js";

export const QUESTIONARIO_NAME = "DPMI";
export const SHEET_NAME = "risposte_dpmi";

export const DOMANDE = [
  "I know what I am doing.",
  "I know what I need to achieve.",
  "The work I do on a piece, is part of a long term practicing plan.",
  "I analyze technical problems.",
  "I check the effectiveness of the technique I am using.",
  "Problems require specific thinking and planning.",
  "I invest time in analyzing and understanding problems.",
  "I know how to fix all the problems I find.",
  "I do not know how to achieve what I want.",
  "I do not know how to fix problems.",
  "I evaluate the effectiveness of my practice.",
  "If a problem does not get better, I change my strategy.",
  "I playthrough a piece mindlessly, over and over.",
  "I repeat passages without a purpose.",
  "I repeat mistakes without fixing them.",
  "I divide difficult passages into smaller tasks.",
  "If a problem is difficult to fix, I try to break it up into smaller ones.",
  "I focus on short problematic passages.",
  "I analyze the way I practice in order to improve it.",
  "I refine the way I practice.",
  "I read academic papers about practice.",
  "I know how to use my body efficiently to play music.",
  "I rush my musical work.",
];

export const SOTTOSCALE_MAP = {
  "Sottoscala 1": ["d_1", "d_2"],
  "Sottoscala 2": ["d_3", "d_4"],
  "Sottoscala 3": ["d_5", "d_6"],
  "Sottoscala 4": ["d_7", "d_8"],
  "Sottoscala 5": ["d_9", "d_10"],
};

const SECTIONS = [
  {
    type: "radio",
    choices: {
      "1": "1 (Per nulla)",
      "2": "2",
      "3": "3",
      "4": "4",
      "5": "5 (Moltissimo)",
    },
    questions: DOMANDE,
  },
];

export function dpmiUi() {
  const { html } = buildQuestionsHtml(SECTIONS);
  return `
    <div class="card-custom">
      <div class="mb-4">
        <h2 class="fw-bold text-dark mb-1">Questionario di Valutazione</h2>
        <p class="text-muted mb-0">Valuta ciascuna affermazione selezionando un punteggio da 1 a 5.</p>
      </div>
      <form id="form-dpmi">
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

export function dpmiServer({ page, loggedUser }) {
  const { totalItems } = buildQuestionsHtml(SECTIONS);

  document.getElementById("btn-back-home")?.addEventListener("click", () => page.set("home"));

  document.getElementById("form-dpmi")?.addEventListener("submit", async (e) => {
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
