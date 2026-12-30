// Guest access lasts for this tab. For a signed-in account only the presence
// of a key is known in the browser after saving. Never include it in db.
const guestSlot = "recall:gemini-session";
let keySaving = false,
  connectionState = "",
  connectionVersion = 0,
  checkingKey = Promise.resolve();
function sessionCredential() {
  try {
    return sessionStorage.getItem(guestSlot) || "";
  } catch {
    return "";
  }
}
function clearSessionCredential() {
  try {
    sessionStorage.removeItem(guestSlot);
  } catch {}
}
function keyStatus() {
  return (
    connectionState ||
    (key
      ? user
        ? "Saved in Supabase Vault"
        : "Saved for this tab"
      : "No Gemini key")
  );
}
async function protectedGemini(action, options = {}, signal) {
  const account = user?.id;
  const {
    data: { session },
  } = await cloudClient.auth.getSession();
  if (!account || account !== session?.user.id || account !== user?.id)
    throw Error("Sign in again to use Gemini.");
  const r = await fetch(
    cloudClient.supabaseUrl + "/functions/v1/recall-gemini",
    {
      method: "POST",
      redirect: "error",
      credentials: "omit",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + session.access_token,
        apikey: cloudClient.supabaseKey,
      },
      body: JSON.stringify({ action, ...options }),
      signal: signal || AbortSignal.timeout(20000),
    },
  );
  if (account !== user?.id) throw Error("Account changed.");
  if (!r.ok) {
    if (r.status === 409) {
      key = "";
      connectionState = "";
      showKeyStatus();
    }
    const data = await r.json().catch(() => ({}));
    throw Error(
      data?.error?.message ||
        "Could not reach your Gemini connection. Check your sign-in and retry.",
    );
  }
  return r;
}
function showKeyStatus() {
  const text = $("#keyStatus");
  if (text) text.textContent = keyStatus();
  if ($("#removeCredential")) $("#removeCredential").hidden = !key;
  if ($("#api"))
    $("#api").placeholder = key ? "Replace key (optional)" : "Gemini API key";
  if (
    $("#credentials") &&
    key &&
    !$("#api")?.value &&
    !$("#credentials").contains(document.activeElement)
  )
    $("#credentials").open = false;
}
function loadCredential() {
  const v = ++connectionVersion;
  key = user ? "" : sessionCredential();
  connectionState = "";
  if (!user) return;
  connectionState = "Checking Supabase…";
  checkingKey = (async () => {
    try {
      const status = await (await protectedGemini("status")).json();
      if (v !== connectionVersion) return;
      key = status.saved === true;
      connectionState = "";
    } catch {
      if (v === connectionVersion)
        connectionState = "Could not check key. Retry when online.";
    }
    if (v === connectionVersion) showKeyStatus();
  })();
}
function keyFields() {
  return (
    '<details id="credentials" ' +
    (!key ? "open" : "") +
    "><summary>Gemini API settings</summary>" +
    "<small>One key for quizzes, AI help, colors and speech. " +
    (user
      ? "Saved in Supabase Vault for your account. Requests pass through Supabase to Google."
      : "Kept through reloads until this tab closes. Sign in to save across devices. Requests go directly to Google.") +
    " Google may charge for use.</small>" +
    '<input id=api type=password aria-label="Gemini API key" placeholder="' +
    (key ? "Replace key (optional)" : "Gemini API key") +
    '" autocomplete=off spellcheck=false autocapitalize=none>' +
    field("Model", "modelBox", model) +
    "</details>" +
    '<div class="row between keyLine"><small role=status id=keyStatus>' +
    esc(keyStatus()) +
    "</small><button id=removeCredential " +
    (key ? "" : "hidden") +
    ' class="bare danger" onclick="removeCredential(this)">Remove key</button></div>'
  );
}
async function changeCredential(value) {
  if (value && !/^[-a-zA-Z0-9_.]{20,512}$/.test(value))
    throw Error("Check your Gemini key and paste the complete value.");
  if (keySaving) throw Error("Wait for the key change to finish.");
  const v = ++connectionVersion;
  if (user) {
    keySaving = true;
    connectionState = value ? "Saving to Vault…" : "Removing key…";
    showKeyStatus();
    try {
      const data = await (
        await protectedGemini(
          value ? "save" : "remove",
          value ? { credential: value } : {},
        )
      ).json();
      if (data.saved !== !!value)
        throw Error("Supabase did not confirm the change. Please retry.");
      if (v !== connectionVersion) return;
      clearSessionCredential();
      key = data.saved;
    } catch (e) {
      if (v === connectionVersion) {
        connectionState = "Change was not confirmed";
        showKeyStatus();
      }
      throw e;
    } finally {
      keySaving = false;
    }
  } else {
    if (value) {
      try {
        sessionStorage.setItem(guestSlot, value);
      } catch {
        throw Error("Allow session storage to keep this key in the tab.");
      }
    } else clearSessionCredential();
    key = value;
  }
  if (v !== connectionVersion) return;
  connectionState = "";
  if ($("#api")) $("#api").value = "";
  showKeyStatus();
}
async function removeCredential(button) {
  if (button.dataset.confirm !== "yes") {
    button.dataset.confirm = "yes";
    button.textContent = user ? "Remove from account?" : "Remove from tab?";
    setTimeout(() => {
      button.dataset.confirm = "";
      button.textContent = "Remove key";
    }, 5000);
    return;
  }
  button.disabled = true;
  try {
    await changeCredential("");
    cache.clear();
    if ($("#credentials")) $("#credentials").open = true;
  } catch (e) {
    err(e.message);
  } finally {
    button.disabled = false;
    button.dataset.confirm = "";
    button.textContent = "Remove key";
  }
}
