import {
  buildQuestionsHtml,
  collectAndValidateAnswers,
  calcolaSottoscale,
  salvaRispostaCsv,
  formatTimestamp,
  showNotification,
} from "../utils.js";

export const QUESTIONARIO_NAME = "SFERA";
export const SHEET_NAME = "risposte_sfera";

export const DOMANDE = [
 "temp1",
 "temp2",
 "temp3",
 "temp1",
 "temp2",
 "temp3",
 "temp1",
 "temp2",
 "temp3",
 "temp1",
 "temp2",
 "temp3"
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

export function sferaUi() {
  const { html } = buildQuestionsHtml(SECTIONS);
  return `
    <div class="card-custom">
      <div class="mb-4">
        <h2 class="fw-bold text-dark mb-1">Questionario di Valutazione</h2>
        <p class="text-muted mb-0">Valuta ciascuna affermazione selezionando un punteggio da 1 a 5.</p>
      </div>
      <form id="form-sfera">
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

export function sferaServer({ page, loggedUser }) {
  const { totalItems } = buildQuestionsHtml(SECTIONS);

  document.getElementById("btn-back-home")?.addEventListener("click", () => page.set("home"));

  document.getElementById("form-sfera")?.addEventListener("submit", async (e) => {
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
