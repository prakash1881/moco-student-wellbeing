
"use strict";

// ==============================================
// MOCO AUTHENTICATION — REFINED SUPABASE VERSION
// Login, registration, session restoration, logout
// Does not replace or modify app.js.
// ==============================================

(() => {
  // Prevent accidental duplicate initialization.
  if (window.MocoAuthInitialized) {
    console.warn("MOCO authentication already initialized.");
    return;
  }

  window.MocoAuthInitialized = true;

  const supabase = window.mocoSupabase;

  if (!supabase) {
    console.error(
      "MOCO: Supabase client not found. Check script order."
    );
    window.MocoAuthInitialized = false;
    return;
  }

  const welcome = document.getElementById("welcome-screen");
  const app = document.getElementById("app-screen");

  // ==============================================
  // INITIAL VISIBILITY
  // ==============================================

  if (welcome) welcome.classList.add("hidden");
  if (app) app.classList.add("hidden");

  // ==============================================
  // AUTHENTICATION STYLES
  // ==============================================

  const style = document.createElement("style");

  style.textContent = `
    #moco-auth-screen {
      position: fixed;
      inset: 0;
      z-index: 99999;
      display: grid;
      place-items: center;
      padding: 22px;
      overflow-y: auto;
      background: var(--cream, #f6f4ec);
      color: var(--text-main, #35483b);
      font-family: 'DM Sans', sans-serif;
    }

    #moco-auth-screen.hidden {
      display: none !important;
    }

    .moco-auth-card {
      width: min(100%, 430px);
      padding: 32px;
      border-radius: 24px;
      background: var(--surface, #fffefa);
      color: var(--text-main, #35483b);
      border: 1px solid var(--line, #e5e3d9);
      box-shadow: 0 15px 55px rgba(40,50,40,.10);
      animation: mocoAuthAppear .35s ease;
    }

    @keyframes mocoAuthAppear {
      from {
        opacity: 0;
        transform: translateY(12px);
      }
      to {
        opacity: 1;
        transform: translateY(0);
      }
    }

    .moco-auth-brand {
      text-align: center;
      margin-bottom: 27px;
    }

    .moco-auth-brand h1 {
      margin: 0 0 7px;
      font-family: 'Playfair Display', serif;
      font-size: 39px;
      letter-spacing: 2px;
      color: var(--accent, #58745f);
    }

    .moco-auth-brand p {
      margin: 0;
      color: var(--text-muted, #788277);
      font-size: 13px;
      line-height: 1.6;
    }

    .moco-auth-brand .moco-auth-heart {
      color: #c47d79;
    }

    .moco-auth-tabs {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
      margin-bottom: 23px;
    }

    .moco-auth-tabs button {
      border: 1px solid var(--line, #e5e3d9);
      border-radius: 12px;
      padding: 12px 8px;
      background: var(--surface-alt, #f1f0e8);
      color: var(--text-main, #35483b);
      font: inherit;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      transition: .2s ease;
    }

    .moco-auth-tabs button.active {
      background: var(--accent, #58745f);
      color: white;
      border-color: var(--accent, #58745f);
    }

    .moco-auth-field {
      margin-bottom: 16px;
    }

    .moco-auth-field label {
      display: block;
      margin: 0 0 7px;
      color: var(--text-main, #35483b);
      font-size: 13px;
      font-weight: 600;
    }

    .moco-auth-field input {
      box-sizing: border-box;
      display: block;
      width: 100%;
      min-height: 47px;
      padding: 12px 14px;
      border-radius: 11px;
      border: 1px solid var(--line, #e5e3d9);
      background: var(--surface, #fffefa);
      color: var(--text-main, #35483b);
      font-family: inherit;
      font-size: 14px;
    }

    .moco-auth-field input:focus {
      outline: none;
      border-color: var(--accent, #58745f);
      box-shadow: 0 0 0 3px rgba(100,130,100,.12);
    }

    .moco-auth-submit {
      width: 100%;
      min-height: 47px;
      margin-top: 8px;
      border: 0;
      border-radius: 12px;
      background: var(--accent, #58745f);
      color: white;
      font-family: inherit;
      font-size: 14px;
      font-weight: 700;
      cursor: pointer;
      transition: .2s ease;
    }

    .moco-auth-submit:hover:not(:disabled) {
      background: var(--accent-strong, #35483b);
      transform: translateY(-1px);
    }

    .moco-auth-submit:disabled {
      opacity: .6;
      cursor: wait;
    }

    #moco-auth-message {
      min-height: 22px;
      margin: 15px 0 0;
      font-size: 13px;
      line-height: 1.6;
      text-align: center;
      overflow-wrap: anywhere;
    }

    .moco-auth-note {
      margin: 19px 0 0;
      color: var(--text-muted, #788277);
      font-size: 11px;
      line-height: 1.7;
      text-align: center;
    }

    #moco-account-control {
      position: fixed;
      z-index: 9998;
      top: 16px;
      right: 16px;
      bottom: auto;
      left: auto;
      display: none;
      align-items: center;
      gap: 8px;
      max-width: calc(100vw - 25px);
      padding: 7px 10px;
      border: 1px solid var(--line, #e5e3d9);
      border-radius: 20px;
      background: var(--surface, #fffefa);
      color: var(--text-main, #35483b);
      box-shadow: 0 4px 15px rgba(0,0,0,.07);
      font-family: 'DM Sans', sans-serif;
      font-size: 11px;
    }

    #moco-account-email {
      max-width: 145px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    #moco-logout-button {
      border: 0;
      border-radius: 15px;
      padding: 7px 11px;
      background: var(--accent, #58745f);
      color: white;
      font-family: inherit;
      font-size: 11px;
      font-weight: 600;
      cursor: pointer;
    }

    #moco-logout-button:disabled {
      opacity: .6;
      cursor: wait;
    }

    :root[data-theme="dark"] #moco-auth-screen {
      background: var(--cream, #171b1a);
    }

    @media (max-width: 480px) {
      #moco-auth-screen {
        padding: 14px;
      }

      .moco-auth-card {
        padding: 25px 19px;
      }

      #moco-account-control {
        top: 10px;
        right: 10px;
        font-size: 10px;
      }

      #moco-account-email {
        max-width: 105px;
      }
    }
  `;

  document.head.appendChild(style);

  // ==============================================
  // CREATE LOGIN / REGISTER SCREEN
  // ==============================================

  const screen = document.createElement("section");

  screen.id = "moco-auth-screen";

  screen.innerHTML = `
    <div class="moco-auth-card">

      <div class="moco-auth-brand">
        <h1>MOCO <span class="moco-auth-heart">♡</span></h1>
        <p>A little space to grow, focus and feel better.</p>
      </div>

      <div class="moco-auth-tabs">

        <button
          type="button"
          id="moco-login-tab"
          class="active"
        >
          Log in
        </button>

        <button
          type="button"
          id="moco-register-tab"
        >
          Create account
        </button>

      </div>

      <form id="moco-auth-form">

        <div class="moco-auth-field">

          <label for="moco-auth-email">
            Email address
          </label>

          <input
            id="moco-auth-email"
            type="email"
            autocomplete="email"
            placeholder="you@example.com"
            required
          >

        </div>

        <div class="moco-auth-field">

          <label for="moco-auth-password">
            Password
          </label>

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

        <p
          id="moco-auth-message"
          role="status"
          aria-live="polite"
        ></p>

      </form>

      <p class="moco-auth-note">
        Sign in to access your MOCO space from your account.
        Your existing browser-saved data is not automatically
        synced to your account.
      </p>

    </div>
  `;

  document.body.appendChild(screen);

  // ==============================================
  // ACCOUNT CONTROL
  // ==============================================

  const account = document.createElement("div");

  account.id = "moco-account-control";

  account.innerHTML = `
    <span id="moco-account-email"></span>

    <button
      type="button"
      id="moco-logout-button"
    >
      Log out
    </button>
  `;

  document.body.appendChild(account);

  // ==============================================
  // ELEMENT REFERENCES
  // ==============================================

  const form = document.getElementById("moco-auth-form");

  const emailInput = document.getElementById("moco-auth-email");

  const passwordInput = document.getElementById("moco-auth-password");

  const submitButton = document.getElementById("moco-auth-submit");

  const message = document.getElementById("moco-auth-message");

  const loginTab = document.getElementById("moco-login-tab");

  const registerTab = document.getElementById("moco-register-tab");

  const logoutButton = document.getElementById("moco-logout-button");

  const accountEmail = document.getElementById("moco-account-email");

  let mode = "login";
  let isSubmitting = false;
  let isLoggingOut = false;
  let currentUserId = null;

  // ==============================================
  // MESSAGE HANDLING
  // ==============================================

  function showMessage(text, type = "normal") {
    message.textContent = text;

    if (type === "error") {
      message.style.color = "#c45b55";
    } else if (type === "success") {
      message.style.color = "#64866a";
    } else {
      message.style.color = "var(--text-muted, #788277)";
    }
  }

  // ==============================================
  // LOGIN / REGISTER MODE
  // ==============================================

  function setMode(nextMode) {
    if (isSubmitting) return;

    mode = nextMode;

    loginTab.classList.toggle("active", mode === "login");

    registerTab.classList.toggle("active", mode === "register");

    submitButton.textContent =
      mode === "login"
        ? "Log in to MOCO"
        : "Create my account";

    passwordInput.autocomplete =
      mode === "login"
        ? "current-password"
        : "new-password";

    showMessage("");
  }

  loginTab.addEventListener("click", () => {
    setMode("login");
  });

  registerTab.addEventListener("click", () => {
    setMode("register");
  });

  // ==============================================
  // AUTHENTICATED APP DISPLAY
  // ==============================================

  function showAuthenticatedApp(user) {
    if (!user) return;

    const newUserId = user.id;

    // Do not reset the welcome screen when the token refreshes
    // or the same user receives another auth event.
    if (currentUserId === newUserId) {
      accountEmail.textContent = user.email || "MOCO account";
      account.style.display = "flex";
      return;
    }

    currentUserId = newUserId;

    screen.classList.add("hidden");

    // Keep the original MOCO welcome experience.
    if (welcome) {
      welcome.classList.remove("hidden");
    }

    if (app) {
      app.classList.add("hidden");
    }

    accountEmail.textContent = user.email || "MOCO account";

    account.style.display = "flex";

    console.log("MOCO: Authenticated successfully.");
  }

  // ==============================================
  // SIGNED OUT DISPLAY
  // ==============================================

  function showSignedOutScreen() {
    currentUserId = null;

    screen.classList.remove("hidden");

    if (welcome) {
      welcome.classList.add("hidden");
    }

    if (app) {
      app.classList.add("hidden");
    }

    account.style.display = "none";

    emailInput.value = "";
    passwordInput.value = "";

    setMode("login");

    console.log("MOCO: Signed out.");
  }

  // ==============================================
  // LOGIN / REGISTRATION
  // ==============================================

  form.addEventListener("submit", async event => {
    event.preventDefault();

    if (isSubmitting) return;

    const email = emailInput.value.trim();

    const password = passwordInput.value;

    if (!email || !password) {
      showMessage(
        "Please enter your email and password.",
        "error"
      );
      return;
    }

    if (password.length < 6) {
      showMessage(
        "Your password must contain at least 6 characters.",
        "error"
      );
      return;
    }

    isSubmitting = true;

    submitButton.disabled = true;

    loginTab.disabled = true;
    registerTab.disabled = true;

    showMessage(
      mode === "login"
        ? "Logging you in..."
        : "Creating your account..."
    );

    try {

      if (mode === "login") {

        const { data, error } =
          await supabase.auth.signInWithPassword({
            email,
            password
          });

        if (error) throw error;

        if (!data.user) {
          throw new Error("Login completed without a user session.");
        }

        showAuthenticatedApp(data.user);

      } else {

        const { data, error } =
          await supabase.auth.signUp({
            email,
            password,
            options: {
              emailRedirectTo:
                window.location.origin +
                window.location.pathname
            }
          });

        if (error) throw error;

        if (data.session && data.user) {

          showAuthenticatedApp(data.user);

        } else {

          showMessage(
            "Your account has been created! Check your email and confirm your address. Then return here, select Log in, and sign in.",
            "success"
          );

          // Keep the registration confirmation visible.
          passwordInput.value = "";

        }

      }

    } catch (error) {

      console.error("MOCO authentication error:", error);

      showMessage(
        error.message || "Something went wrong. Please try again.",
        "error"
      );

    } finally {

      isSubmitting = false;

      submitButton.disabled = false;

      loginTab.disabled = false;
      registerTab.disabled = false;

    }

  });

  // ==============================================
  // LOGOUT
  // ==============================================

  logoutButton.addEventListener("click", async () => {

    if (isLoggingOut) return;

    isLoggingOut = true;

    logoutButton.disabled = true;

    logoutButton.textContent = "Logging out...";

    try {

      const { error } = await supabase.auth.signOut();

      if (error) throw error;

      // SIGNED_OUT listener will show the login screen.

    } catch (error) {

      console.error("MOCO logout error:", error);

      logoutButton.textContent = "Log out";

      logoutButton.disabled = false;

      isLoggingOut = false;

      alert("Could not log out. Please try again.");

    }

  });

  // ==============================================
  // RESTORE EXISTING SESSION
  // ==============================================

  async function checkExistingSession() {

    try {

      const { data, error } =
        await supabase.auth.getSession();

      if (error) throw error;

      if (data.session?.user) {

        showAuthenticatedApp(data.session.user);

      } else {

        showSignedOutScreen();

      }

    } catch (error) {

      console.error(
        "MOCO session restoration failed:",
        error
      );

      showSignedOutScreen();

      showMessage(
        "Could not check your login session. Refresh and try again.",
        "error"
      );

    }

  }

  // ==============================================
  // AUTH STATE LISTENER
  // ==============================================

  supabase.auth.onAuthStateChange((event, session) => {

    // Only change the screen when authentication actually changes.
    // TOKEN_REFRESHED must not send the user back to the welcome page.

    if (
      event === "SIGNED_IN" ||
      event === "INITIAL_SESSION" ||
      event === "USER_UPDATED"
    ) {

      if (session?.user) {
        showAuthenticatedApp(session.user);
      }

    }

    if (event === "SIGNED_OUT") {

      showSignedOutScreen();

      isLoggingOut = false;

      logoutButton.disabled = false;

      logoutButton.textContent = "Log out";

    }

  });

  // ==============================================
  // START
  // ==============================================

  checkExistingSession();

  console.log("MOCO authentication loaded successfully. ♡");

})();
