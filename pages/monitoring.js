import {
  buildQuestionsHtml,
  collectAndValidateAnswers,
  calcolaSottoscale,
  salvaRispostaCsv,
  formatTimestamp,
  showNotification,
} from "../utils.js";

export const QUESTIONARIO_NAME = "MONITORING";
export const SHEET_NAME = "risposte_monitoring";

export const DOMANDE1 = [
  "Indica la tua VALUTAZIONE MUSICALE della performance (fraseggio, colori e dinamiche...)",
  "Indica la tua VALUTAZIONE TECNICA della performance",
];

export const DOMANDE2 = [
  "Ansia Prima della Prestazione",
  "Ansia durante la prestazione",
];

export const DOMANDE3 = [
  "Quanto sei d'accordo con la seguente affermazione: \"l'ansia ha peggiorato la mia esecuzione\"",
  "Quanto sei d'accordo con la seguente affermazione: \"Sono riuscito/a a gestire l'ansia durante la prestazione\"",
  "Prima di iniziare ero connesso mente - corpo - strumento",
  "Durante l'esecuzione riuscivo a comprendere quando ero distratto e a riconcentrarmi sulla performance",
  "Durante l'esecuzione sentivo di essere capace a suonare i differenti passaggi",
  "Prima dell'esecuzione mi sentivo forte",
  "Prima dell'esecuzione sentivo la giusta tensione per iniziare",
  "Sento di aver gestito l'entrata, l'attacco e le sequenze musicali con un tempo per me adeguato",
  "Nonostante le tempistiche date dal contesto, ho gestito i differenti momenti (dall'entrata alla fine dell'esecuzione) positivamente per me",
  "Ho iniziato la performance senza prendermi il giusto tempo",
  "Mi sono divertito/a oppure ho percepito l'esecuzione una sfida",
  "Prima di iniziare avevo chiaro l'obiettivo e ciò che stavo per suonare",
  "Ci sono osservazioni e/o descrizioni di particolari percepiti o avvenuti per te importanti?",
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
    type: "slider",
    min: 0,
    max: 10,
    defaultVal: 5,
    leftLabel: "Nessuna",
    rightLabel: "Moltissima",
    questions: DOMANDE1,
  },
  {
    type: "radio",
    choices: {
      "1": "1 (Nessuna)",
      "2": "2",
      "3": "3",
      "4": "4",
      "5": "5",
      "6": "6",
      "7": "7",
      "8": "8",
      "9": "9",
      "10": "10 (Moltissima)",
    },
    questions: DOMANDE2,
  },
  {
    type: "radio",
    choices: {
      "1": "1 (Disaccordo)",
      "2": "2",
      "3": "3",
      "4": "4",
      "5": "5",
      "6": "6",
      "7": "7",
      "8": "8",
      "9": "9",
      "10": "10 (Completamente d'accordo)",
    },
    questions: DOMANDE3,
  },
];

export function monitoringUi() {
  const { html } = buildQuestionsHtml(SECTIONS);
  return `
    <div class="card-custom">
      <div class="mb-4">
        <h2 class="fw-bold text-dark mb-1">Questionario di Valutazione</h2>
        <p class="text-muted mb-0">Valuta ciascuna affermazione selezionando il punteggio corrispondente.</p>
      </div>
      <form id="form-monitoring">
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

export function monitoringServer({ page, loggedUser }) {
  const { totalItems } = buildQuestionsHtml(SECTIONS);

  document.getElementById("btn-back-home")?.addEventListener("click", () => page.set("home"));

  document.getElementById("form-monitoring")?.addEventListener("submit", async (e) => {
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
