
"use strict";

// ======================================
// MOCO AUTHENTICATION — SUPABASE
// Keeps the existing app.js untouched.
// ======================================

(() => {
  const supabase = window.mocoSupabase;

  if (!supabase) {
    console.error("MOCO: Supabase client not found. Check script order.");
    return;
  }

  const welcome = document.getElementById("welcome-screen");
  const app = document.getElementById("app-screen");

  // Prevent access to the app until a user is authenticated.
  if (welcome) welcome.classList.add("hidden");
  if (app) app.classList.add("hidden");

  // Create authentication screen styles.
  const style = document.createElement("style");
  style.textContent = `
    #moco-auth-screen {
      position: fixed;
      inset: 0;
      z-index: 99999;
      display: grid;
      place-items: center;
      padding: 22px;
      background: var(--bg, #f6f4ec);
      color: var(--text, #333b35);
      font-family: inherit;
      overflow-y: auto;
    }

    #moco-auth-screen.hidden {
      display: none;
    }

    .moco-auth-card {
      width: min(100%, 430px);
      padding: 32px;
      border-radius: 22px;
      background: var(--panel, #fffdf7);
      border: 1px solid var(--border, #e4e2d8);
      box-shadow: 0 12px 45px rgba(0,0,0,.08);
    }

    .moco-auth-brand {
      text-align: center;
      margin-bottom: 25px;
    }

    .moco-auth-brand h1 {
      margin: 0 0 8px;
      font-size: 34px;
      letter-spacing: 2px;
    }

    .moco-auth-brand p {
      margin: 0;
      opacity: .72;
      line-height: 1.5;
    }

    .moco-auth-tabs {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
      margin-bottom: 22px;
    }

    .moco-auth-tabs button,
    .moco-auth-submit {
      border: 0;
      border-radius: 12px;
      padding: 12px;
      font: inherit;
      cursor: pointer;
    }

    .moco-auth-tabs button {
      background: var(--surface, #efeee6);
      color: inherit;
    }

    .moco-auth-tabs button.active {
      background: var(--accent, #8caa91);
      color: white;
    }

    .moco-auth-field {
      margin-bottom: 15px;
    }

    .moco-auth-field label {
      display: block;
      margin-bottom: 7px;
      font-size: 14px;
      font-weight: 600;
    }

    .moco-auth-field input {
      box-sizing: border-box;
      width: 100%;
      padding: 13px 14px;
      border-radius: 11px;
      border: 1px solid var(--border, #ddd);
      background: var(--input-bg, #fff);
      color: var(--text, #333);
      font: inherit;
    }

    .moco-auth-submit {
      width: 100%;
      margin-top: 8px;
      background: var(--accent, #8caa91);
      color: white;
      font-weight: 700;
    }

    .moco-auth-submit:disabled {
      opacity: .6;
      cursor: wait;
    }

    #moco-auth-message {
      min-height: 24px;
      margin: 15px 0 0;
      font-size: 14px;
      line-height: 1.5;
      text-align: center;
    }

    .moco-auth-note {
      margin: 18px 0 0;
      font-size: 12px;
      line-height: 1.5;
      text-align: center;
      opacity: .65;
    }

    #moco-account-control {
      position: fixed;
      z-index: 9998;
      right: 16px;
      bottom: 18px;
      display: none;
      gap: 8px;
      align-items: center;
      padding: 9px 12px;
      border: 1px solid var(--border, #ddd);
      border-radius: 14px;
      background: var(--panel, #fffdf7);
      color: var(--text, #333);
      box-shadow: 0 4px 18px rgba(0,0,0,.08);
      font: inherit;
      font-size: 12px;
    }

    #moco-account-control button {
      border: 0;
      border-radius: 8px;
      padding: 7px 10px;
      background: var(--accent, #8caa91);
      color: white;
      cursor: pointer;
      font: inherit;
    }

    @media (max-width: 480px) {
      .moco-auth-card {
        padding: 24px 19px;
      }
      #moco-account-control {
        right: 10px;
        bottom: 10px;
      }
    }
  `;
  document.head.appendChild(style);

  // Build the authentication interface.
  const screen = document.createElement("section");
  screen.id = "moco-auth-screen";

  screen.innerHTML = `
    <div class="moco-auth-card">
      <div class="moco-auth-brand">
        <h1>MOCO ♡</h1>
        <p>A little space to grow, focus and feel better.</p>
      </div>

      <div class="moco-auth-tabs">
        <button type="button" id="moco-login-tab" class="active">
          Log in
        </button>
        <button type="button" id="moco-register-tab">
          Create account
        </button>
      </div>

      <form id="moco-auth-form">
        <div class="moco-auth-field">
          <label for="moco-auth-email">Email address</label>
          <input
            id="moco-auth-email"
            type="email"
            autocomplete="email"
            placeholder="you@example.com"
            required
          >
        </div>

        <div class="moco-auth-field">
          <label for="moco-auth-password">Password</label>
          <input
            id="moco-auth-password"
            type="password"
            autocomplete="current-password"
            placeholder="At least 6 characters"
            minlength="6"
            required
          >
        </div>

        <button
          type="submit"
          id="moco-auth-submit"
          class="moco-auth-submit"
        >
          Log in to MOCO
        </button>

        <p id="moco-auth-message" role="status"></p>
      </form>

      <p class="moco-auth-note">
        Your account lets you sign in from different devices.
        Your existing browser-saved data is not automatically synced yet.
      </p>
    </div>
  `;

  document.body.appendChild(screen);

  // Account / logout control.
  const account = document.createElement("div");
  account.id = "moco-account-control";
  account.innerHTML = `
    <span id="moco-account-email"></span>
    <button type="button" id="moco-logout-button">Log out</button>
  `;
  document.body.appendChild(account);

  const form = document.getElementById("moco-auth-form");
  const emailInput = document.getElementById("moco-auth-email");
  const passwordInput = document.getElementById("moco-auth-password");
  const submitButton = document.getElementById("moco-auth-submit");
  const message = document.getElementById("moco-auth-message");
  const loginTab = document.getElementById("moco-login-tab");
  const registerTab = document.getElementById("moco-register-tab");

  let mode = "login";

  function showMessage(text, isError = false) {
    message.textContent = text;
    message.style.color = isError ? "#c45b55" : "inherit";
  }

  function setMode(nextMode) {
    mode = nextMode;

    loginTab.classList.toggle("active", mode === "login");
    registerTab.classList.toggle("active", mode === "register");

    submitButton.textContent =
      mode === "login" ? "Log in to MOCO" : "Create my account";

    passwordInput.autocomplete =
      mode === "login" ? "current-password" : "new-password";

    showMessage("");
  }

  loginTab.addEventListener("click", () => setMode("login"));
  registerTab.addEventListener("click", () => setMode("register"));

  function showAuthenticatedApp(user) {
    screen.classList.add("hidden");

    // Restore the original MOCO welcome experience.
    if (welcome) welcome.classList.remove("hidden");
    if (app) app.classList.add("hidden");

    const email = document.getElementById("moco-account-email");
    if (email) email.textContent = user.email || "MOCO account";

    account.style.display = "flex";
  }

  function showSignedOutScreen() {
    screen.classList.remove("hidden");

    if (welcome) welcome.classList.add("hidden");
    if (app) app.classList.add("hidden");

    account.style.display = "none";
  }

  // Login / registration submission.
  form.addEventListener("submit", async event => {
    event.preventDefault();

    const email = emailInput.value.trim();
    const password = passwordInput.value;

    if (!email || !password) {
      showMessage("Please enter your email and password.", true);
      return;
    }

    submitButton.disabled = true;
    showMessage(
      mode === "login" ? "Logging you in..." : "Creating your account..."
    );

    try {
      if (mode === "login") {
        const { data, error } = await supabase.auth.signInWithPassword({
          email,
          password
        });

        if (error) throw error;

        showAuthenticatedApp(data.user);
      } else {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: window.location.origin + window.location.pathname
          }
        });

        if (error) throw error;

        if (data.session && data.user) {
          showAuthenticatedApp(data.user);
        } else {
          showMessage(
            "Account created! Please check your email and confirm your address. Then return here and log in."
          );
        }
      }
    } catch (error) {
      console.error("MOCO authentication error:", error);
      showMessage(
        error.message || "Something went wrong. Please try again.",
        true
      );
    } finally {
      submitButton.disabled = false;
    }
  });

  // Logout.
  document.getElementById("moco-logout-button")
    .addEventListener("click", async () => {
      const button = document.getElementById("moco-logout-button");
      button.disabled = true;

      try {
        const { error } = await supabase.auth.signOut();
        if (error) throw error;
      } catch (error) {
        console.error("MOCO logout error:", error);
        showMessage("Could not log out. Please try again.", true);
      } finally {
        button.disabled = false;
      }
    });

  // Restore the existing session when the page is reopened.
  async function checkExistingSession() {
    try {
      const { data, error } = await supabase.auth.getSession();
      if (error) throw error;

      if (data.session?.user) {
        showAuthenticatedApp(data.session.user);
      } else {
        showSignedOutScreen();
      }
    } catch (error) {
      console.error("MOCO session check failed:", error);
      showSignedOutScreen();
      showMessage("Could not check your login session. Refresh and try again.", true);
    }
  }

  // Keep the interface in sync with login/logout events.
  supabase.auth.onAuthStateChange((event, session) => {
    if (session?.user) {
      showAuthenticatedApp(session.user);
    } else if (event === "SIGNED_OUT") {
      showSignedOutScreen();
    }
  });

  checkExistingSession();

  console.log("MOCO authentication interface loaded. ♡");
})();
