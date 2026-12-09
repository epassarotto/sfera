// ============================================================================
// CONFIGURAZIONE GOOGLE APPS SCRIPT & PERSISTENZA
// ============================================================================
export const APPS_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbyczRikX79rvu5fbAc2V23leg920OC-6UL7IXyFrI2e-JgBWcdt5WVeCr14M7x59t_2/exec";
export const SUBSCALE_PREFIX = "SUB_";
export const PALETTE = ["#2b5c8f", "#38a3a5", "#57cc99", "#f4a261", "#e76f51", "#8338ec"];

export function showNotification(message, type = "info") {
  const variantMap = {
    message: "text-bg-success",
    success: "text-bg-success",
    warning: "text-bg-warning",
    error: "text-bg-danger",
    info: "text-bg-primary",
  };
  const cls = variantMap[type] || "text-bg-dark";
  const container = document.getElementById("toast-container");
  if (!container) return;

  const el = document.createElement("div");
  el.className = `toast align-items-center ${cls} border-0 mb-2`;
  el.setAttribute("role", "alert");
  el.innerHTML = `
    <div class="d-flex">
      <div class="toast-body">${escapeHtml(message)}</div>
      <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast"></button>
    </div>
  `;
  container.appendChild(el);
  const toast = new bootstrap.Toast(el, { delay: 4500 });
  toast.show();
  el.addEventListener("hidden.bs.toast", () => el.remove());
}

export function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

export function formatTimestamp(date = new Date()) {
  const pad = (n) => String(n).padStart(2, "0");
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ` +
    `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
  );
}

async function fetchSheetValues(sheetName) {
  const url = `${APPS_SCRIPT_URL}?sheet=${encodeURIComponent(sheetName)}`;
  const resp = await fetch(url, { method: "GET" });
  const data = await resp.json();
  if (!data.ok) {
    throw new Error(data.error || "Errore lettura Google Sheet");
  }
  return data.values || [];
}

async function postSheetAction(payload) {
  const resp = await fetch(APPS_SCRIPT_URL, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify(payload),
  });
  const data = await resp.json();
  if (!data.ok) {
    throw new Error(data.error || "Errore scrittura Google Sheet");
  }
  return data;
}

export async function caricaUtenti() {
  const values = await fetchSheetValues("utenti");
  if (values.length < 2) return {};
  const headers = values[0].map((h) => String(h).trim());
  const uIdx = headers.includes("username") ? headers.indexOf("username") : 0;
  const pIdx = headers.includes("password") ? headers.indexOf("password") : 1;
  const utenti = {};
  for (let i = 1; i < values.length; i++) {
    const row = values[i];
    const u = String(row[uIdx] || "").trim();
    const p = String(row[pIdx] || "").trim();
    if (u) utenti[u] = p;
  }
  return utenti;
}

export async function salvaUtenti(utenti) {
  const rows = [["username", "password"]];
  for (const [u, p] of Object.entries(utenti)) {
    rows.push([String(u), String(p)]);
  }
  await postSheetAction({
    sheet: "utenti",
    action: "replace",
    rows,
  });
}

export async function caricaCsvSicuro(sheetName) {
  const values = await fetchSheetValues(sheetName);
  if (!values || values.length < 2) return [];
  const headers = values[0].map((h) => String(h).trim());
  const records = [];
  for (let i = 1; i < values.length; i++) {
    const row = values[i];
    const obj = {};
    headers.forEach((h, idx) => {
      obj[h] = row[idx] !== undefined ? row[idx] : "";
    });
    records.push(obj);
  }
  return records;
}

export async function salvaRispostaCsv(sheetName, nuovaRigaObj) {
  const headers = Object.keys(nuovaRigaObj);
  const valuesRow = headers.map((h) =>
    nuovaRigaObj[h] !== null && nuovaRigaObj[h] !== undefined
      ? String(nuovaRigaObj[h])
      : ""
  );
  await postSheetAction({
    sheet: sheetName,
    action: "append",
    rows: [headers, valuesRow],
  });
}

export function calcolaSottoscale(risposteDict, subscalesMap) {
  const punteggi = {};
  for (const [nomeScale, items] of Object.entries(subscalesMap)) {
    const colName = `${SUBSCALE_PREFIX}${nomeScale}`;
    punteggi[colName] = items.reduce(
      (acc, item) => acc + (Number(risposteDict[item]) || 0),
      0
    );
  }
  return punteggi;
}

export function buildQuestionsHtml(sections) {
  let itemCounter = 1;
  let html = "";

  sections.forEach((sec) => {
    sec.questions.forEach((qText) => {
      const idx = itemCounter++;
      if (sec.type === "slider") {
        html += `
          <div class="question-item">
            <label class="question-label" for="q_${idx}">${idx}. ${escapeHtml(qText)}</label>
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
      } else if (sec.type === "radio") {
        const radios = Object.entries(sec.choices)
          .map(
            ([val, lbl]) => `
            <div class="form-check mb-1">
              <input class="form-check-input" type="radio" name="d_${idx}" id="q_${idx}_${val}" value="${val}">
              <label class="form-check-label" for="q_${idx}_${val}">${escapeHtml(lbl)}</label>
            </div>
          `
          )
          .join("");
        html += `
          <div class="question-item">
            <span class="question-label">${idx}. ${escapeHtml(qText)}</span>
            ${radios}
          </div>
        `;
      }
    });
  });

  return { html, totalItems: itemCounter - 1 };
}

export function collectAndValidateAnswers(totalItems) {
  const mancanti = [];
  const risposteValide = {};

  for (let i = 1; i <= totalItems; i++) {
    const sliderEl = document.getElementById(`q_${i}`);
    if (sliderEl && sliderEl.type === "range") {
      risposteValide[`d_${i}`] = parseInt(sliderEl.value, 10);
    } else {
      const checked = document.querySelector(`input[name="d_${i}"]:checked`);
      if (!checked) {
        mancanti.push(String(i));
      } else {
        risposteValide[`d_${i}`] = parseInt(checked.value, 10);
      }
    }
  }

  return { mancanti, risposteValide };
}
