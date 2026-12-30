const cloudClient = window.supabase.createClient(
  "https://kandmlegirrlarzvblvv.supabase.co",
  "sb_publishable_de7MHcRRg5_okefx2wyj4g_EE_RfiAo",
  { auth: { detectSessionInUrl: false } },
);
let user = null,
  stamp = 0,
  offlineError = "",
  syncError = "",
  busy = false,
  changed = false,
  dirtyGuest = false;
let known = {},
  baseline = {},
  pending = {},
  conflicts = {},
  job,
  guestCopy = null,
  activeOwner = "",
  needsAttach = false;
const tables = {
  subject: "subjects",
  quiz: "topics",
  note: "notes",
  attempt: "history",
};
const localDB = new Promise((resolve, reject) => {
  let r = indexedDB.open("recall-library", 1);
  r.onupgradeneeded = () => r.result.createObjectStore("cache");
  r.onsuccess = () => resolve(r.result);
  r.onerror = () => reject(r.error);
});
async function local(key, value) {
  try {
    const idb = await localDB;
    return await new Promise((resolve, reject) => {
      let tx = idb.transaction("cache", value ? "readwrite" : "readonly"),
        store = tx.objectStore("cache");
      let req = value ? store.put(value, key) : store.get(key);
      tx.oncomplete = () => resolve(req.result);
      tx.onabort = () => reject(tx.error);
    });
  } catch {
    try {
      if (value) localStorage.setItem("recall2:" + key, JSON.stringify(value));
      else return JSON.parse(localStorage.getItem("recall2:" + key) || "null");
    } catch {
      offlineError = "Device cache full. Export your library.";
      updateCloud();
    }
  }
}
function loadLegacy() {
  const legacy = JSON.parse(localStorage.getItem("recall1") || "null");
  let src = legacy || {
    topics: structuredClone(samples),
    history: [],
    index: 0,
  };
  let basic = [
    { name: "Computer Science", icon: 1, id: "cs" },
    { name: "Mathematics", icon: 2, id: "math" },
  ];
  src.topics.forEach((t, i) => {
    let j = samples.findIndex((s) => s.topic === t.topic);
    t.id =
      j < 0 || src.topics.slice(0, i).some((x) => x.id === "starter" + j)
        ? uid()
        : "starter" + j;
    t.created = i + 1;
    if (j < 0 && !basic[2])
      basic.push({ name: "My studies", icon: 0, id: "general" });
    t.subjectId = j === 2 ? "math" : j < 0 ? "general" : "cs";
    t.cards.forEach((c, k) => (c.id = j < 0 ? uid() : t.id + "c" + k));
  });
  src.history.forEach((h, i) => {
    h.id = uid();
    h.created = src.history.length - i;
    let t = src.topics.find((t) => t.topic === h.topic);
    h.quizId = t?.id;
    h.subjectId = t?.subjectId;
  });
  return {
    ...src,
    theme: "Midnight",
    subjects: basic.map((s, i) => ({ ...s, created: i + 1 })),
    notes: [],
    sessions: {},
  };
}
function records(d) {
  let r = { "settings:appearance": { theme: d.theme } };
  if (Number.isFinite(d.dock)) r["settings:dock"] = { position: d.dock };
  if (d.tuning) r["settings:tuning"] = cleanTuning(d.tuning);
  if (d.assistant) r["settings:assistant"] = validAssistant(d.assistant);
  if (d.finish || d.photoOff || d.autoColor)
    r["settings:glass"] = {
      finish: d.finish || "Clear",
      photoOff: !!d.photoOff,
      autoColor: !!d.autoColor,
    };
  if (d.wallpaper) r["settings:wallpaper"] = d.wallpaper;
  for (let [kind, table] of Object.entries(tables))
    for (let obj of d[table]) r[kind + ":" + obj.id] = obj;
  for (let [id, session] of Object.entries(d.sessions))
    r["session:" + id] = session;
  return r;
}
function unpack(r, selected) {
  let d = {
    sessions: {},
    subjects: [],
    notes: [],
    history: [],
    topics: [],
    theme: r["settings:appearance"]?.theme || "Midnight",
    wallpaper: validWall(r["settings:wallpaper"]),
    dock: Number.isFinite(r["settings:dock"]?.position)
      ? Math.min(1, Math.max(0, r["settings:dock"].position))
      : undefined,
    tuning: r["settings:tuning"]
      ? cleanTuning(r["settings:tuning"])
      : undefined,
    assistant: validAssistant(r["settings:assistant"]),
    finish: finishes.includes(r["settings:glass"]?.finish)
      ? r["settings:glass"].finish
      : undefined,
    photoOff: !!r["settings:glass"]?.photoOff,
    autoColor: r["settings:glass"]?.autoColor === true,
  };
  for (let [k, v] of Object.entries(r)) {
    let [kind, id] = k.split(":");
    if (kind === "session") d.sessions[id] = v;
    else if (tables[kind]) d[tables[kind]].push(v);
  }
  for (let t of Object.values(tables))
    d[t].sort(
      (a, b) =>
        (a.created - b.created) * (t === "history" || t === "notes" ? -1 : 1),
    );
  let last = Object.values(d.sessions).sort((a, b) => b.time - a.time)[0];
  d.index = Math.max(
    0,
    d.topics.findIndex((t) => t.id === (selected || last?.quizId)),
  );
  return d;
}
function backup() {
  return { format: "Recall2", ...db };
}
function removeRuns(id) {
  delete db.sessions[id + "_0"];
  delete db.sessions[id + "_1"];
}
function rememberRun() {
  if (
    !run.length ||
    reviewOnly ||
    !topic() ||
    !topic().cards.includes(run[0].c)
  )
    return;
  let id = topic().id + "_" + mode;
  if (run[0].logged) {
    delete db.sessions[id];
    return;
  }
  if (!pos && !flip && !cur()?.pick && !elapsed && !paused && !db.sessions[id])
    return;
  let data = {
    quizId: topic().id,
    mode,
    pos,
    flip,
    elapsed,
    paused,
    items: run.map((r) => ({ id: r.c.id, opts: r.opts, pick: r.pick })),
  };
  let old = db.sessions[id];
  if (
    old &&
    JSON.stringify({ ...old, time: undefined }) === JSON.stringify(data)
  )
    return;
  db.sessions[id] = { ...data, time: Date.now() };
}
function restoreRun() {
  let s = db.sessions[topic()?.id + "_" + mode];
  if (!s) return;
  let byId = new Map(topic().cards.map((c) => [c.id, c]));
  if (
    !s.items?.length ||
    s.items.length !== byId.size ||
    !s.items.every(
      (r) => byId.get(r.id) && r.opts.includes(byId.get(r.id).answer),
    ) ||
    !s.items[s.pos]
  )
    return;
  run = s.items.map((r) => ({ c: byId.get(r.id), opts: r.opts, pick: r.pick }));
  pos = s.pos;
  elapsed = s.elapsed;
  paused = s.paused;
  flip = s.flip;
}
function resumeQuiz(i, m) {
  if (!page && i === db.index && m === mode && !reviewOnly && !dlg.open) return;
  if (!page) save();
  start(i, m, false, undefined, true);
  const active = db.sessions[topic()?.id + "_" + mode];
  if (active) active.time = Date.now();
  save();
}
function rebuild() {
  let old = page;
  start(db.index, mode, false, undefined, true);
  if (old) {
    page = old;
    render();
  }
}
function persist() {
  if (!db || needsAttach) return;
  if (!page) rememberRun();
  if (!user) dirtyGuest = true;
  if (user) stage();
  cacheNow();
  if (user) queueSync();
}
function cacheNow() {
  const data = {
    db,
    known,
    baseline,
    pending,
    conflicts,
    dirtyGuest,
    needsAttach,
  };
  return local(activeOwner || "guest", data);
}
function stage() {
  let current = records(db);
  for (let k of new Set([
    ...Object.keys(current),
    ...Object.keys(baseline),
    ...Object.keys(pending),
  ])) {
    let s = JSON.stringify(current[k]);
    if (s === baseline[k] && !busy && !conflicts[k]) delete pending[k];
    else if (s !== baseline[k] || pending[k]) {
      if (JSON.stringify(pending[k]?.payload ?? undefined) !== s || !pending[k])
        pending[k] = {
          key: k,
          payload: current[k] ? structuredClone(current[k]) : null,
          revision: uid(),
        };
    }
  }
}
function syncLabel() {
  return (
    offlineError ||
    (!user
      ? "Sign in"
      : Object.keys(conflicts).length
        ? "Review edits"
        : syncError
          ? "Retry sync"
          : busy
            ? "Syncing…"
            : Object.keys(pending).length
              ? "Pending"
              : stamp
                ? "Synced"
                : "Connect")
  );
}
function updateCloud() {
  let node = $("#cloud");
  if (!node) return;
  let status = syncLabel();
  node.innerHTML = btn(
    !user
      ? "cloud"
      : syncError || offlineError || Object.keys(conflicts).length
        ? "cloud-alert"
        : busy
          ? "refresh-cw"
          : "cloud-check",
    "<span>" + esc(status) + "</span>",
    "cloudMenu()",
    "bare syncButton",
    !user ? "Sign in to sync" : status,
  );
  if ($("#syncStatus"))
    $("#syncStatus").textContent = offlineError || syncError || status;
  paint();
}
function queueSync(ms = 900) {
  clearTimeout(job);
  job = setTimeout(syncNow, ms);
}
function mergeIncoming(incoming) {
  let current = records(db),
    selected = topic()?.id;
  for (let [k, v] of Object.entries(incoming)) {
    if (v) current[k] = v;
    else delete current[k];
  }
  let nextDB = unpack(current, selected);
  let wasActive = topic(),
    swap =
      nextDB.topics[nextDB.index] !== wasActive ||
      "session:" + selected + "_" + mode in incoming;
  db = nextDB;
  if (!db.subjects.length && db.topics.length)
    db.subjects = [{ id: "general", name: "My studies", icon: 0, created: 1 }];
  if (!noteBy(reading)) reading = "";
  applyPalette();
  if (swap) rebuild();
  else render();
}
async function syncNow() {
  if (!user || !db || needsAttach) return;
  if (busy) {
    changed = true;
    return;
  }
  if (!navigator.onLine) {
    syncError = "Offline. Changes queued on this device.";
    updateCloud();
    return;
  }
  busy = true;
  updateCloud();
  let owner = user.id;
  let changes = structuredClone(
    Object.values(pending).filter((p) => !conflicts[p.key]),
  );
  try {
    const { data, error } = await cloudClient
      .rpc("recall_sync", { known, changes })
      .abortSignal(AbortSignal.timeout(25000));
    if (user?.id !== owner) return;
    if (error) throw error;
    if (!data?.versions) throw Error("Server did not confirm this sync.");
    let updates = {},
      sent = Object.fromEntries(changes.map((c) => [c.key, c]));
    for (let k of new Set([
      ...Object.keys(known),
      ...Object.keys(data.versions),
      ...Object.keys(sent),
    ])) {
      const ver = data.versions[k],
        patch = sent[k];
      if (patch && (ver === patch.revision || (!ver && !patch.payload))) {
        if (pending[k]?.revision === patch.revision) delete pending[k];
        if (ver) {
          known[k] = ver;
          baseline[k] = JSON.stringify(patch.payload);
        } else {
          delete known[k];
          delete baseline[k];
        }
        continue;
      }
      if (known[k] === ver && !data.conflicts.includes(k)) continue;
      const remote = data.incoming[k] || null;
      if (pending[k]) {
        if (sameContent(pending[k].payload, remote)) delete pending[k];
        else conflicts[k] = { remote, revision: ver || null };
      } else if (dlg.open) {
        changed = true;
        continue;
      } else updates[k] = remote;
      if (ver) {
        known[k] = ver;
        baseline[k] = JSON.stringify(remote);
      } else {
        delete known[k];
        delete baseline[k];
      }
    }
    if (Object.keys(updates).length) mergeIncoming(updates);
    stamp = Date.now();
    syncError = "";
    await cacheNow();
  } catch (e) {
    syncError = e.message || "Sync unavailable. Your changes are queued.";
  } finally {
    busy = false;
    updateCloud();
    if (changed && !dlg.open) {
      changed = false;
      queueSync();
    }
  }
}
function sameContent(a, b) {
  if (a === b) return true;
  if (!a || !b || typeof a !== "object" || typeof b !== "object") return false;
  return (
    Object.keys(a).length === Object.keys(b).length &&
    Object.keys(a).every((k) => sameContent(a[k], b[k]))
  );
}
function resolveEdit(useRemote) {
  let k = Object.keys(conflicts)[0];
  let c = conflicts[k];
  if (!c) return;
  dlg.close();
  delete conflicts[k];
  if (useRemote) {
    delete pending[k];
    mergeIncoming({ [k]: c.remote });
  } else if (pending[k]) pending[k].revision = uid();
  cacheNow();
  queueSync(0);
  cloudMenu();
}
function cloudMenu(register = false) {
  if (user) {
    let k = Object.keys(conflicts)[0],
      c = conflicts[k];
    let message = k
      ? "<div class=item><b>Two versions of this " +
        esc(k.split(":")[0]) +
        "</b><p>This item also changed on another device. Choose which version to keep.</p>" +
        [
          ["This device", pending[k]?.payload],
          ["Cloud", c.remote],
        ]
          .map(
            ([label, data], i) =>
              "<details><summary>" +
              label +
              "</summary><pre>" +
              esc(
                data
                  ? k === "settings:wallpaper"
                    ? wallTitle(data) + " · " + data.shade + "% dimming"
                    : JSON.stringify(data, null, 2)
                  : "Deleted",
              ) +
              "</pre></details>" +
              btn(
                "check",
                "Keep " + label.toLowerCase(),
                "resolveEdit(" + !!i + ")",
              ),
          )
          .join("") +
        "</div>"
      : "";
    popup(
      "Supabase sync",
      "<p>" +
        esc(user.email) +
        "</p><p role=status id=syncStatus>" +
        esc(offlineError || syncError || syncLabel()) +
        "</p>" +
        message +
        btn("refresh-cw", "Sync now", "retrySync()", "primary") +
        "<p class=muted>Includes subjects, notes, quizzes, attempts, bookmarks, review dates, session progress, appearance and AI preferences. Gemini keys are excluded.</p>" +
        btn("log-out", "Sign out", "logout()", "bare"),
    );
    return;
  }
  popup(
    register ? "Create an account" : "Sign in to sync",
    "<p class=muted>Use your Recall account to sync this library across devices with Supabase.</p><form id=loginForm><label>Email<input type=email id=email required autocomplete=email></label><label>Password<input type=password id=password required minlength=8 autocomplete=" +
      (register ? "new-password" : "current-password") +
      "></label>" +
      (dirtyGuest
        ? '<label class="row bring"><input type=checkbox id=bring checked>Include study material from this browser</label>'
        : "") +
      (sessionCredential()
        ? '<label class="row bring"><input type=checkbox id=bringKey checked>Save this tab’s Gemini key if the account has none</label>'
        : "") +
      "<button type=submit class=primary>" +
      (register ? "Create account" : "Sign in") +
      "</button></form><p id=loginHint></p>" +
      btn(
        "",
        register ? "Already registered? Sign in" : "Create an account",
        "cloudMenu(" + !register + ")",
        "bare purple",
      ),
  );
  $("#loginForm").onsubmit = async (e) => {
    e.preventDefault();
    const form = e.target,
      b = form.querySelector("button");
    b.disabled = true;
    const bringKey = $("#bringKey")?.checked ? sessionCredential() : "";
    const include = $("#bring")?.checked ?? false,
      credentials = { email: val("email"), password: $("#password").value };
    try {
      const { data, error } = await (register
        ? cloudClient.auth.signUp({
            ...credentials,
            options: { emailRedirectTo: new URL("./", location.href).href },
          })
        : cloudClient.auth.signInWithPassword(credentials));
      if (error) throw error;
      if (!data.session) {
        if (form.isConnected) {
          $("#loginHint").textContent =
            "Check your inbox to confirm your email, then return here to sign in.";
          $("#password").value = "";
        }
        return;
      }
      if (include) dirtyGuest = false;
      await cacheNow();
      guestCopy = include ? structuredClone(db) : null;
      dlg.close();
      await activate(data.session.user, include);
      if (bringKey) {
        await checkingKey;
        if (!key && !connectionState) {
          try {
            await changeCredential(bringKey);
          } catch {
            connectionState =
              "Could not save session key. Retry in AI settings.";
          }
        }
      }
      if (key || !bringKey) clearSessionCredential();
    } catch (e) {
      if (form.isConnected) err(e.message);
    } finally {
      b.disabled = false;
    }
  };
}
async function retrySync() {
  if (needsAttach) {
    dlg.close();
    await attach();
    if (needsAttach) cloudMenu();
    return;
  }
  await syncNow();
  if (dlg.open && $("#syncStatus")) cloudMenu();
}
async function logout() {
  if (busy || keySaving)
    return err("Finishing sync. Please try again in a moment.");
  if (
    !needsAttach &&
    (Object.keys(pending).length || Object.keys(conflicts).length)
  )
    return err("Sync your edits before signing out.");
  let { error } = await cloudClient.auth.signOut({ scope: "local" });
  if (error) return err(error.message);
  dlg.close();
  clearSessionCredential();
  key = "";
  cache.clear();
  location.reload();
}
async function attach() {
  busy = true;
  updateCloud();
  try {
    const { data, error } = await cloudClient
      .rpc("recall_sync", { known: {}, changes: [] })
      .abortSignal(AbortSignal.timeout(25000));
    if (error) throw error;
    if (!data?.incoming) throw Error("Unable to open cloud library.");
    let cloud = data.incoming,
      guest = records(db);
    if (Object.keys(cloud).length) {
      known = data.versions;
      baseline = Object.fromEntries(
        Object.entries(cloud).map(([k, v]) => [k, JSON.stringify(v)]),
      );
      if (needsAttach === "merge") {
        for (let [k, v] of Object.entries(guest)) {
          if (k === "settings:appearance") continue;
          if (!cloud[k]) cloud[k] = v;
          else if (!sameContent(v, cloud[k]) && k.startsWith("quiz:")) {
            const copy = { ...v, id: uid(), topic: v.topic + " (device)" };
            cloud["quiz:" + copy.id] = copy;
          }
        }
      }
      db = unpack(cloud);
      mode =
        Object.values(db.sessions).sort((a, b) => b.time - a.time)[0]?.mode ||
        0;
    }
    needsAttach = false;
    stamp = Date.now();
    syncError = "";
    applyPalette();
    rebuild();
  } catch (e) {
    syncError =
      e.message || "Unable to open your cloud library. Retry when online.";
  } finally {
    busy = false;
    if (!needsAttach) stage();
    await cacheNow();
    updateCloud();
    if (!needsAttach && Object.keys(pending).length) queueSync(50);
  }
}
async function activate(account, include = false) {
  user = account;
  loadCredential();
  activeOwner = account?.id || "";
  page = 0;
  scope = "";
  reading = "";
  query = "";
  filter = "subjects";
  stamp = 0;
  mode = 0;
  let cached = await local(activeOwner || "guest");
  known = cached?.known || {};
  baseline = cached?.baseline || {};
  conflicts = cached?.conflicts || {};
  pending = cached?.pending || {};
  dirtyGuest = cached?.dirtyGuest || false;
  if (cached) db = cached.db;
  else if (!user) {
    db = loadLegacy();
    dirtyGuest = !!localStorage.getItem("recall1");
  } else if (!include || !db) db = loadLegacyClean();
  needsAttach = user
    ? cached
      ? cached.needsAttach
      : include
        ? "merge"
        : "pull"
    : false;
  if (user && cached && include && guestCopy) {
    const present = records(db);
    for (const [k, v] of Object.entries(records(guestCopy))) {
      const kind = k.split(":")[0];
      if (!present[k] && tables[kind]) db[tables[kind]].push(v);
      else if (present[k] && !sameContent(v, present[k]) && kind === "note")
        db.notes.push({ ...v, id: uid(), title: v.title + " (device)" });
      else if (
        present[k] &&
        !sameContent(v, present[k]) &&
        kind === "quiz" &&
        !k.startsWith("quiz:starter")
      )
        db.topics.push({ ...v, id: uid(), topic: v.topic + " (device)" });
    }
    stage();
  }
  if (needsAttach) {
    $("header").innerHTML = "";
    main.innerHTML =
      '<div class="center glass">Opening your cloud library…</div>';
    $("#mobileNav").innerHTML = "";
    await cacheNow();
    await attach();
    if (needsAttach) {
      main.innerHTML =
        "<section class=glass>Could not load your library." +
        btn("refresh-cw", "Retry sync", "retrySync()") +
        "</section>";
      cloudMenu();
    }
    return;
  }
  mode =
    Object.values(db.sessions)
      .filter((s) => s.quizId === topic()?.id)
      .sort((a, b) => b.time - a.time)[0]?.mode || 0;
  applyPalette();
  rebuild();
  cacheNow();
  if (user) queueSync(0);
}
function loadLegacyClean() {
  let d = {
    theme: "Midnight",
    sessions: {},
    history: [],
    notes: [],
    index: 0,
    subjects: [
      { name: "Computer Science", icon: 1, id: "cs", created: 1 },
      { name: "Mathematics", icon: 2, id: "math", created: 2 },
    ],
    topics: structuredClone(samples),
  };
  d.topics.forEach((t, i) => {
    t.id = "starter" + i;
    t.subjectId = i === 2 ? "math" : "cs";
    t.created = i + 1;
    t.cards.forEach((c, k) => (c.id = t.id + "c" + k));
  });
  return d;
}
window.addEventListener("online", () => {
  queueSync(0);
  if (user && !key && !keySaving) loadCredential();
});
window.addEventListener("offline", () => {
  syncError = "Offline. Edits are saved on this device.";
  updateCloud();
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    if (db && !page && !needsAttach) save();
  } else if (user) queueSync(0);
});
window.addEventListener("pagehide", () => {
  if (db && !page && !needsAttach) save();
});
dlg.addEventListener("close", () => {
  if (changed && user) queueSync();
});
setInterval(() => {
  if (user && !document.hidden && !dlg.open) queueSync(0);
}, 45000);
cloudClient.auth.onAuthStateChange((event, session) => {
  if (
    db &&
    ((event === "SIGNED_OUT" && user) ||
      (event === "SIGNED_IN" && user && session?.user.id !== activeOwner))
  )
    location.reload();
});
async function boot() {
  const {
    data: { session },
  } = await cloudClient.auth.getSession();
  await activate(session?.user || null);
}
boot().catch((e) => {
  main.innerHTML =
    "<section class=glass>" +
    esc(e.message) +
    btn("refresh-cw", "Reload", "location.reload()") +
    "</section>";
});
