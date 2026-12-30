let sheetDraft = [];
const template = [
  [
    "Subject",
    "Topic",
    "Question",
    "Answer",
    "Wrong 1",
    "Wrong 2",
    "Wrong 3",
    "Explanation",
    "Mnemonic",
  ],
  [
    "Computer Science",
    "Stacks",
    "Which structure follows LIFO?",
    "Stack",
    "Queue",
    "Heap",
    "Set",
    "A stack removes the last item pushed.",
    "A stack of plates",
  ],
  [
    "Mathematics",
    "Derivatives",
    "Derivative of $x^2$?",
    "$2x$",
    "",
    "",
    "",
    "Use the power rule.",
    "",
  ],
];
function csvExample() {
  let a = document.createElement("a");
  a.href =
    "data:text/csv;charset=utf-8," + encodeURIComponent(Papa.unparse(template));
  a.download = "Recall-template.csv";
  a.click();
}
async function sheetMenu() {
  if (!window.Papa) {
    popup(
      "Import study material",
      "<p>Opening importer…</p><span id=csvWait></span>",
    );
    const waiting = $("#csvWait");
    try {
      await loadAsset("papaparse.min.js");
    } catch (e) {
      if (waiting.isConnected) err(e.message);
      return;
    }
    if (!dlg.open || !waiting.isConnected) return;
  }
  popup(
    "Import study material",
    "<p class=muted>Paste a Google Sheets link for a sheet readable without signing in, or upload a private sheet as CSV. If direct access fails while signed in, Recall requests the public sheet through Supabase.</p>" +
      field("Google Sheets link", "sheetLink") +
      '<label>Or choose a CSV file<input type=file id=csvFile accept=".csv,text/csv"></label>' +
      subjectField() +
      "<small>Subject and Topic columns group cards automatically. The subject above is used for rows without a subject.</small>" +
      field("Default topic", "deckName", "Imported cards") +
      '<div class="row wrap">' +
      btn("table", "Preview import", "readSheet(this)", "primary") +
      btn("download", "CSV template", "csvExample()", "bare") +
      "</div><details><summary>Supported columns</summary><p>Use one card per row with a header row. Front and Back (or Question and Answer) make flashcards. Add Wrong 1, Wrong 2 and Wrong 3 for quizzes. You can also use Option A through D and Correct Option.</p><p>Subject, Topic, Explanation and Mnemonic are optional. Reimporting skips identical questions in the same deck. Changed answers are flagged.</p></details><div id=sheetPreview></div>",
  );
}
function sheetURLs(input) {
  let u = new URL(input);
  let m = u.pathname.match(/^\/spreadsheets\/(?:u\/\d+\/)?d\/(e\/)?([\w-]+)/);
  if (u.hostname !== "docs.google.com" || u.protocol !== "https:" || !m)
    throw Error("Paste a Google Sheets URL or upload CSV.");
  let tab =
    u.searchParams.get("gid") ||
    new URLSearchParams(u.hash.slice(1)).get("gid") ||
    "0";
  if (!/^\d+$/.test(tab)) throw Error("Invalid sheet tab ID.");
  const root = "https://docs.google.com/spreadsheets/d/" + (m[1] || "") + m[2];
  return m[1]
    ? [root + "/pub?output=csv&single=true&gid=" + tab]
    : [
        root + "/gviz/tq?tqx=out:csv&headers=1&gid=" + tab,
        root + "/export?format=csv&gid=" + tab,
      ];
}
async function readSheet(b) {
  let prev = $("#sheetPreview");
  prev.innerHTML = "";
  err("");
  b.disabled = true;
  b.innerText = "Reading…";
  try {
    let f = $("#csvFile").files[0],
      text = "";
    if (f) text = await f.text();
    else {
      if (!val("sheetLink")) throw Error("Paste a sheet link or select CSV.");
      for (let url of sheetURLs(val("sheetLink"))) {
        try {
          let res = await fetch(url, {
            credentials: "omit",
            referrerPolicy: "no-referrer",
            signal: AbortSignal.timeout(12000),
          });
          if (!res.ok || res.headers.get("content-type")?.includes("html"))
            continue;
          let data = await res.text();
          if (!data.trim().startsWith("<")) {
            text = data;
            break;
          }
        } catch {}
      }
      if (!text && user) {
        const u = new URL(sheetURLs(val("sheetLink"))[0]),
          segments = u.pathname.split("/");
        const tab = u.searchParams.get("gid"),
          published = segments[3] === "e",
          sheet = segments[published ? 4 : 3];
        const { data, error } = await cloudClient.functions.invoke(
          "import-sheet",
          { body: { sheet, tab, published } },
        );
        if (!error && typeof data?.csv === "string") text = data.csv;
      }
      if (!text)
        throw Error(
          "Could not read this link. Check sharing access or use File → Download → CSV in Sheets, then select that file here.",
        );
    }
    if (!prev.isConnected || !dlg.open) return;
    sheetDraft = parseCSV(
      text,
      subjectName(val("subjectId")),
      val("deckName") || "Imported cards",
    );
    prev.innerHTML =
      "<hr><b>Review before importing</b>" +
      sheetDraft
        .map(
          (t) =>
            "<div class=item><b>" +
            esc(t.subject) +
            " / " +
            esc(t.topic) +
            "</b><br><small>" +
            (t.flashOnly ? "Flashcards" : "Quiz & cards") +
            " · " +
            t.cards.length +
            " new · " +
            t.skipped +
            " already saved</small>" +
            (t.cards.length
              ? "<details><summary>View cards</summary>" +
                t.cards
                  .map((c) => md(c.question) + md(c.answer) + "<hr>")
                  .join("") +
                "</details>"
              : "") +
            "</div>",
        )
        .join("") +
      (sheetDraft.some((t) => t.cards.length)
        ? btn("check", "Save to library", "saveSheet()", "primary")
        : "");
    paint();
    dlg.scrollTop = Math.max(0, prev.offsetTop - 30);
  } catch (e) {
    if (prev.isConnected) err(e.message);
  } finally {
    b.disabled = false;
    b.innerText = "Preview import";
  }
}
const clean = (s) =>
  String(s ?? "")
    .trim()
    .toLowerCase();
function parseCSV(text, subject, topic) {
  const raw = Papa.parse(text, {
    skipEmptyLines: "greedy",
    delimitersToGuess: [",", "\t", ";"],
  });
  if (raw.errors.some((e) => e.type === "Quotes"))
    throw Error("Malformed CSV. Check quoted fields.");
  let rows = raw.data,
    headers = (rows.shift() || []).map((v) =>
      clean(v).replace(/[^a-z0-9]/g, ""),
    ),
    groups = new Map();
  if (!headers.some((h) => ["front", "question", "prompt", "term"].includes(h)))
    throw Error("A Question or Front header is required.");
  rows.forEach((row, i) => {
    let val = (...keys) => {
      for (let k of keys) {
        let s = row[headers.indexOf(k)]?.trim();
        if (s) return s;
      }
      return "";
    };
    let name = val("subject", "course", "category") || subject,
      title =
        val("topic", "quiz", "deck", "chapter", "quizname", "deckname") ||
        topic;
    let question = val("question", "front", "term", "prompt"),
      answer = val(
        "answer",
        "back",
        "correctanswer",
        "correctoption",
        "correct",
        "definition",
        "answerkey",
      );
    if (!question || !answer)
      throw Error("Row " + (i + 2) + " needs both a question and an answer.");
    const opts = ["a", "b", "c", "d"].map((k, j) =>
      val(
        "option" + k,
        "option" + (j + 1),
        "choice" + k,
        "choice" + (j + 1),
        k,
      ),
    );
    let wrong = [1, 2, 3]
      .map((n) =>
        val(
          "wrong" + n,
          "wronganswer" + n,
          "incorrect" + n,
          "incorrectanswer" + n,
          "distractor" + n,
        ),
      )
      .filter(Boolean);
    if (opts.some(Boolean)) {
      let correct =
        val("correctoption", "answerkey") && /^[a-d1-4]$/i.test(answer)
          ? -1
          : opts.findIndex((v) => clean(v) === clean(answer));
      if (correct < 0 && /^[a-d1-4]$/i.test(answer))
        correct = /\d/.test(answer)
          ? +answer - 1
          : "abcd".indexOf(clean(answer));
      if (!opts[correct])
        throw Error("Check correct option in row " + (i + 2) + ".");
      answer = opts[correct];
      wrong = opts.filter((o, j) => o && j !== correct);
    }
    let flashOnly = !wrong.length;
    let c = {
      id: uid(),
      question,
      answer,
      wrong,
      explanation:
        val("explanation", "reason", "why", "rationale") || "Answer: " + answer,
      mnemonic: val("mnemonic", "hint"),
      pool: val("pool"),
    };
    if (flashOnly && c.explanation === "Answer: " + answer) c.explanation = "";
    try {
      validate({ topic: title, flashOnly, cards: [c] });
    } catch {
      throw Error("Check distinct choices on row " + (i + 2) + ".");
    }
    let k = JSON.stringify([clean(name), clean(title), flashOnly]);
    let existing = db.topics.find(
      (t) =>
        clean(subjectName(t.subjectId)) === clean(name) &&
        clean(t.topic) === clean(title) &&
        !!t.flashOnly === flashOnly,
    );
    if (!groups.has(k))
      groups.set(k, {
        topic: title,
        subject: name,
        flashOnly,
        cards: [],
        skipped: 0,
        existing: existing?.id,
      });
    let g = groups.get(k);
    let dup =
      g.cards.find((v) => clean(v.question) === clean(question)) ||
      existing?.cards.find((v) => clean(v.question) === clean(question));
    if (dup) {
      if (clean(dup.answer) !== clean(answer))
        throw Error(
          "Row " +
            (i + 2) +
            " has a different answer for an existing question. Rename the topic or edit the original.",
        );
      g.skipped++;
      return;
    }
    g.cards.push(c);
  });
  if (!groups.size) throw Error("No cards found below the header.");
  return [...groups.values()];
}
function saveSheet() {
  let first;
  for (let t of sheetDraft) {
    if (!t.cards.length) continue;
    let s = db.subjects.find((s) => clean(s.name) === clean(t.subject));
    if (!s) {
      s = { id: uid(), name: t.subject, created: Date.now(), icon: 0 };
      db.subjects.push(s);
    }
    let q = quizBy(t.existing);
    if (!q) {
      q = {
        id: uid(),
        subjectId: s.id,
        topic: t.topic,
        created: Date.now(),
        flashOnly: t.flashOnly,
        cards: [],
      };
      db.topics.push(q);
    } else removeRuns(q.id);
    q.cards.push(...t.cards);
    first ??= q;
  }
  sheetDraft = [];
  db.index = db.topics.indexOf(first);
  mode = first.flashOnly ? 1 : 0;
  rebuild();
  save();
  openLibrary("quizzes");
}
function restoreBackup(b) {
  if (
    !Array.isArray(b.subjects) ||
    !Array.isArray(b.topics) ||
    !Array.isArray(b.notes) ||
    !Array.isArray(b.history)
  )
    throw Error("Invalid library backup.");
  b.topics.forEach(validate);
  if (
    b.subjects.some((s) => typeof s.name !== "string") ||
    b.notes.some(
      (n) => typeof n.title !== "string" || typeof n.body !== "string",
    ) ||
    b.history.some(
      (h) =>
        !Array.isArray(h.items) ||
        h.items.some(
          (r) =>
            typeof r.c?.question !== "string" ||
            typeof r.c?.answer !== "string" ||
            typeof r.c?.explanation !== "string" ||
            (r.pick != null && typeof r.pick !== "string"),
        ),
    )
  )
    throw Error("Invalid backup content.");
  let ids = new Map();
  for (let s of b.subjects) {
    let found = db.subjects.find((v) => clean(v.name) === clean(s.name));
    if (!found) {
      found = { ...s, id: uid() };
      db.subjects.push(found);
    }
    ids.set(s.id, found.id);
  }
  for (let t of b.topics) {
    let id = uid();
    db.topics.push({ ...t, id, subjectId: ids.get(t.subjectId) });
    ids.set(t.id, id);
    for (let m of [0, 1]) {
      let data = b.sessions?.[t.id + "_" + m];
      if (
        Number.isInteger(data?.pos) &&
        Number.isInteger(data?.elapsed) &&
        typeof data?.time === "number" &&
        Array.isArray(data?.items) &&
        data.items.every(
          (r) =>
            Array.isArray(r.opts) &&
            r.opts.every((o) => typeof o === "string") &&
            (r.pick === undefined || typeof r.pick === "string"),
        )
      )
        db.sessions[id + "_" + m] = { ...data, quizId: id, mode: m };
    }
  }
  for (let n of b.notes)
    db.notes.push({ ...n, id: uid(), subjectId: ids.get(n.subjectId) });
  for (let h of b.history)
    db.history.push({
      ...h,
      id: uid(),
      subjectId: ids.get(h.subjectId),
      quizId: ids.get(h.quizId),
    });
  if (validWall(b.wallpaper)) db.wallpaper = validWall(b.wallpaper);
  if (palettes.includes(b.theme)) db.theme = b.theme;
  if (Number.isFinite(b.dock)) db.dock = Math.min(1, Math.max(0, b.dock));
  if (b.tuning) db.tuning = cleanTuning(b.tuning);
  if (finishes.includes(b.finish)) db.finish = b.finish;
  if (b.photoOff !== undefined) db.photoOff = !!b.photoOff;
  if (validAssistant(b.assistant)) db.assistant = validAssistant(b.assistant);
  applyPalette();
  rebuild();
  save();
  openLibrary();
}
