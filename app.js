import { loginUi, loginServer } from "./pages/login.js";
import { homeUi, homeServer } from "./pages/home.js";
import { sferaShortUi, sferaShortServer } from "./pages/sfera_short.js";
import { sferaUi, sferaServer } from "./pages/sfera.js";
import { dpmiUi, dpmiServer } from "./pages/dpmi.js";
import { monitoringUi, monitoringServer } from "./pages/monitoring.js";
import { datiUi, datiServer } from "./pages/dati.js";

// Stato condiviso tra moduli (analogo a reactive.Value in app.py)
const state = {
  page: "login",
  loggedUser: "",
  listeners: new Set(),
};

function readSessionUser() {
  try {
    return sessionStorage.getItem("loggedUser") || "";
  } catch (_) {
    return "";
  }
}

function writeSessionUser(username) {
  try {
    if (username) {
      sessionStorage.setItem("loggedUser", username);
    } else {
      sessionStorage.removeItem("loggedUser");
    }
  } catch (_) {
    // Ignore storage block under strict tracking prevention
  }
}

state.loggedUser = readSessionUser();
if (state.loggedUser) {
  state.page = "home";
}

export const pageState = {
  get: () => state.page,
  set: (newPage) => {
    state.page = newPage;
    renderCurrentPage();
  },
};

export const loggedUserState = {
  get: () => state.loggedUser,
  set: (username) => {
    state.loggedUser = username || "";
    writeSessionUser(state.loggedUser);
    state.listeners.forEach((fn) => fn(state.loggedUser));
  },
  subscribe: (fn) => {
    state.listeners.add(fn);
    return () => state.listeners.delete(fn);
  },
};

const PAGE_REGISTRY = {
  login: { ui: loginUi, server: loginServer },
  home: { ui: homeUi, server: homeServer },
  sfera_short: { ui: sferaShortUi, server: sferaShortServer },
  sfera: { ui: sferaUi, server: sferaServer },
  dpmi: { ui: dpmiUi, server: dpmiServer },
  monitoring: { ui: monitoringUi, server: monitoringServer },
  dati: { ui: datiUi, server: datiServer },
};

function renderCurrentPage() {
  const root = document.getElementById("app-root");
  if (!root) return;

  if (!loggedUserState.get() && state.page !== "login") {
    state.page = "login";
  }

  const mod = PAGE_REGISTRY[state.page] || PAGE_REGISTRY.home;
  root.innerHTML = mod.ui();
  mod.server({ page: pageState, loggedUser: loggedUserState });
}

document.addEventListener("DOMContentLoaded", renderCurrentPage);
