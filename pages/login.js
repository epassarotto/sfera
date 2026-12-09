import { caricaUtenti, salvaUtenti, showNotification } from "../utils.js";

export function loginUi() {
  return `
    <div class="auth-container">
      <div class="card-custom shadow">
        <h3 class="fw-bold text-center mb-4 text-primary">Accedi alla Piattaforma</h3>
        <ul class="nav nav-tabs" role="tablist">
          <li class="nav-item" role="presentation">
            <button class="nav-link active" data-bs-toggle="tab" data-bs-target="#tab-login" type="button">Accedi</button>
          </li>
          <li class="nav-item" role="presentation">
            <button class="nav-link" data-bs-toggle="tab" data-bs-target="#tab-register" type="button">Registrati</button>
          </li>
        </ul>
        <div class="tab-content">
          <div class="tab-pane fade show active" id="tab-login">
            <form id="form-login" class="pt-2">
              <div class="mb-3">
                <label class="form-label" for="login-user">Username:</label>
                <input type="text" id="login-user" class="form-control" required />
              </div>
              <div class="mb-3">
                <label class="form-label" for="login-pwd">Password:</label>
                <input type="password" id="login-pwd" class="form-control" required />
              </div>
              <button type="submit" id="btn-login" class="btn btn-primary w-100 mt-2">Accedi</button>
            </form>
          </div>
          <div class="tab-pane fade" id="tab-register">
            <form id="form-register" class="pt-2">
              <div class="mb-3">
                <label class="form-label" for="reg-user">Nuovo Username:</label>
                <input type="text" id="reg-user" class="form-control" required />
              </div>
              <div class="mb-3">
                <label class="form-label" for="reg-pwd">Nuova Password:</label>
                <input type="password" id="reg-pwd" class="form-control" required />
              </div>
              <button type="submit" id="btn-register" class="btn btn-success w-100 mt-2">Crea Account</button>
            </form>
          </div>
        </div>
      </div>
    </div>
  `;
}

export function loginServer({ page, loggedUser }) {
  document.getElementById("form-login")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = document.getElementById("btn-login");
    const username = document.getElementById("login-user").value.trim();
    const password = document.getElementById("login-pwd").value;

    btn.disabled = true;
    btn.textContent = "Accesso in corso...";
    try {
      const utenti = await caricaUtenti();
      if (Object.prototype.hasOwnProperty.call(utenti, username) && utenti[username] === password) {
        loggedUser.set(username);
        showNotification(`Benvenuto, ${username}!`, "message");
        page.set("home");
      } else {
        showNotification("Username o password non validi.", "error");
      }
    } catch (err) {
      showNotification(`Errore caricamento utenti: ${err.message}`, "error");
    } finally {
      btn.disabled = false;
      btn.textContent = "Accedi";
    }
  });

  document.getElementById("form-register")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = document.getElementById("btn-register");
    const username = document.getElementById("reg-user").value.trim();
    const password = document.getElementById("reg-pwd").value;

    if (!username || !password) {
      showNotification("Inserisci sia username che password.", "warning");
      return;
    }

    btn.disabled = true;
    btn.textContent = "Creazione account...";
    try {
      const utenti = await caricaUtenti();
      if (Object.prototype.hasOwnProperty.call(utenti, username)) {
        showNotification("Username già esistente. Scegli un altro nome.", "warning");
        return;
      }
      utenti[username] = password;
      await salvaUtenti(utenti);
      showNotification("Account creato con successo! Ora puoi accedere.", "message");
      document.getElementById("form-register").reset();
    } catch (err) {
      showNotification(`Errore salvataggio utenti: ${err.message}`, "error");
    } finally {
      btn.disabled = false;
      btn.textContent = "Crea Account";
    }
  });
}
