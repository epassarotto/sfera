import { escapeHtml } from "../utils.js";

export function homeUi() {
  return `
    <div class="hero-box text-center mb-5">
      <div class="d-flex justify-content-end align-items-center mb-3">
        <span id="user-badge" class="badge bg-light text-dark me-2"></span>
        <button id="btn-logout" class="btn btn-outline-light btn-sm">Logout</button>
      </div>
      <h1 class="fw-bold mb-3">Piattaforma di Valutazione</h1>
      <p class="mb-4">Raccogli feedback e analizza i risultati in tempo reale con uno strumento semplice ed efficace.</p>
      <div class="d-flex flex-column align-items-center gap-3 mx-auto" style="max-width: 320px;">
        <button id="btn-to-monitoring" class="btn btn-light btn-lg fw-semibold w-100 shadow-sm">Monitoraggio</button>
        <button id="btn-to-sfera-short" class="btn btn-light btn-lg fw-semibold w-100 shadow-sm">Compila SFERA Short</button>
        <button id="btn-to-sfera" class="btn btn-light btn-lg fw-semibold w-100 shadow-sm">Compila SFERA</button>
        <button id="btn-to-dpmi" class="btn btn-light btn-lg fw-semibold w-100 shadow-sm">Compila DPMI</button>
        <button id="btn-to-dati" class="btn btn-light btn-lg fw-semibold w-100 shadow-sm">Visualizza I Miei Dati</button>
      </div>
    </div>
  `;
}

export function homeServer({ page, loggedUser }) {
  const badgeEl = document.getElementById("user-badge");
  if (badgeEl) {
    badgeEl.innerHTML = `Utente connesso: ${escapeHtml(loggedUser.get())}`;
  }

  document.getElementById("btn-logout")?.addEventListener("click", () => {
    loggedUser.set("");
    page.set("login");
  });
  document.getElementById("btn-to-monitoring")?.addEventListener("click", () => page.set("monitoring"));
  document.getElementById("btn-to-sfera-short")?.addEventListener("click", () => page.set("sfera_short"));
  document.getElementById("btn-to-sfera")?.addEventListener("click", () => page.set("sfera"));
  document.getElementById("btn-to-dpmi")?.addEventListener("click", () => page.set("dpmi"));
  document.getElementById("btn-to-dati")?.addEventListener("click", () => page.set("dati"));
}
