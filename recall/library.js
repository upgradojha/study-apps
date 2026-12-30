const uid = () => crypto.randomUUID(),
  palettes = [
    "Dawn",
    "Midnight",
    "Forest",
    "Plum",
    "Graphite",
    "White",
    "Black",
  ];
const folders = [
  "folder",
  "code-xml",
  "calculator",
  "brain",
  "book-open",
  "network",
  "flask-conical",
  "languages",
];
let scope = "",
  filter = "subjects",
  query = "",
  reading = "",
  historySubject = "",
  historyQuiz = "";
const subjectBy = (id) => db.subjects.find((s) => s.id === id),
  subjectName = (id) => subjectBy(id)?.name || "Unfiled";
const noteBy = (id) => db.notes.find((n) => n.id === id),
  quizBy = (id) => db.topics.find((q) => q.id === id);
const preferred = () =>
  (page === 1 ? scope || noteBy(reading)?.subjectId : "") ||
  (page === 0 ? topic()?.subjectId : "") ||
  db.subjects[0]?.id ||
  "";
const dark = () => document.body.classList.contains("night");
const textOnly = (s) => {
  let node = document.createElement("div");
  node.innerHTML = md(s);
  node
    .querySelectorAll(".katex")
    .forEach((k) =>
      k.replaceWith(k.querySelector("annotation")?.textContent || ""),
    );
  return node.textContent.trim();
};
const count = (n, noun) =>
  n + " " + noun + (n === 1 ? "" : noun === "quiz" ? "zes" : "s");
const buttonRow = (n, t, a, desc = "") =>
  btn(
    n,
    "<div>" +
      esc(t) +
      (desc ? "<small>" + esc(desc) + "</small>" : "") +
      "</div>",
    a,
    "menuRow",
    t,
  );
const headerRow = (title, right) =>
  '<div class="row between"><h2>' + esc(title) + "</h2>" + right + "</div>";
const empty = (n, t, action = "") =>
  "<div class=empty>" + ico(n) + "<p>" + esc(t) + "</p>" + action + "</div>";
function options(items, id, placeholder) {
  return (
    (placeholder ? '<option value="">' + esc(placeholder) + "</option>" : "") +
    items
      .map(
        (v) =>
          '<option value="' +
          esc(v.id) +
          '" ' +
          (v.id === id ? "selected" : "") +
          ">" +
          esc(v.name || v.topic) +
          "</option>",
      )
      .join("")
  );
}
function subjectField(id = preferred()) {
  return (
    "<label>Subject<div class=row><select id=subjectId>" +
    options(db.subjects, id, db.subjects.length ? "" : "Unfiled") +
    "</select>" +
    icon("folder-plus", "Add subject", "inlineSubject()") +
    "</div></label>"
  );
}
function inlineSubject() {
  let name = prompt("New subject name")?.trim();
  if (!name) return;
  let s = db.subjects.find((s) => s.name.toLowerCase() === name.toLowerCase());
  if (!s) {
    s = { id: uid(), name, created: Date.now(), icon: 0 };
    db.subjects.push(s);
    save();
  }
  $("#subjectId").innerHTML = options(db.subjects, s.id);
}
function openLibrary(tab = "subjects", id = "", q = "") {
  if (!page && run.length) save();
  dlg.close();
  scope = id;
  query = q;
  reading = "";
  filter = tab;
  page = 1;
  render();
  window.scrollTo(0, 0);
}
function topics() {
  popup(
    "Choose quiz",
    buttonRow("library", "Browse library", "openLibrary('quizzes')") +
      (topic()?.cards.some((c) => c.star)
        ? buttonRow(
            "bookmark",
            "Study bookmarked cards",
            "start(db.index,mode,false,topic().cards.filter(c=>c.star))",
          )
        : "") +
      db.topics
        .map((q, i) =>
          buttonRow(
            "layers",
            q.topic,
            "resumeQuiz(" + i + ",mode)",
            subjectName(q.subjectId) + " · " + count(q.cards.length, "card"),
          ),
        )
        .join(""),
  );
}
function createMenu() {
  popup(
    "Create",
    "<div class=menuGrid>" +
      buttonRow("notebook-pen", "New note", "editNote()", "Markdown & math") +
      buttonRow("list-checks", "New quiz", "edit()", "Quiz & flashcards") +
      buttonRow("copy", "Flashcard deck", "edit(-1,-1,true)") +
      buttonRow("folder-plus", "New subject", "editSubject()") +
      buttonRow("sparkles", "Generate quiz", "generate()") +
      buttonRow(
        "sheet",
        "Sheets or CSV",
        "sheetMenu()",
        "Google Sheets import",
      ) +
      "</div><hr>" +
      buttonRow("file-json", "Import JSON", "importer()") +
      btn(
        "copy",
        "Copy strict AI prompt",
        "copyFormat(this)",
        "menuRow purple",
      ),
  );
}
function editSubject(i = -1) {
  const s = db.subjects[i] || { icon: 0 };
  popup(
    i < 0 ? "New subject" : "Edit subject",
    field("Subject name", "subName", s.name) +
      '<label>Symbol</label><div class="row wrap">' +
      folders
        .map(
          (n, j) =>
            '<label class=symbol><input type=radio name=symbol value="' +
            j +
            '" ' +
            (s.icon === j ? "checked" : "") +
            ">" +
            ico(n) +
            "</label>",
        )
        .join("") +
      '</div><div class="row between foot">' +
      btn("check", "Save subject", "saveSubject(" + i + ")", "primary") +
      (i >= 0
        ? btn("trash-2", "Remove", "deleteSubject(" + i + ")", "bare danger")
        : "") +
      "</div>",
  );
}
function saveSubject(i) {
  const name = val("subName");
  if (!name) return err("Give your subject a name.");
  if (
    db.subjects.some(
      (s, j) => j !== i && s.name.toLowerCase() === name.toLowerCase(),
    )
  )
    return err("This subject already exists.");
  const s = db.subjects[i] || { id: uid(), created: Date.now() };
  s.name = name;
  s.icon = Number($("input[name=symbol]:checked")?.value || 0);
  if (i < 0) db.subjects.push(s);
  save();
  openLibrary("all", s.id);
}
function deleteSubject(i) {
  let id = db.subjects[i].id;
  if ([...db.topics, ...db.notes].some((v) => v.subjectId === id))
    return err(
      "Move this subject’s notes and quizzes to another subject first.",
    );
  if (!confirm("Remove this empty subject?")) return;
  db.subjects.splice(i, 1);
  save();
  openLibrary();
}
function editNote(i = -1) {
  let n = db.notes[i] || { subjectId: preferred() };
  popup(
    i < 0 ? "New note" : "Edit note",
    subjectField(n.subjectId) +
      field("Title", "noteTitle", n.title) +
      '<div class="row between"><b>Note</b>' +
      btn("eye", "Preview", "previewNote(this)", "bare") +
      '</div><textarea aria-label="Note" id=noteBody placeholder="Write here using Markdown and $math$…">' +
      esc(n.body) +
      '</textarea><article id=preview hidden></article><div class="row between foot">' +
      btn("check", "Save note", "saveNote(" + i + ")", "primary") +
      (i < 0
        ? ""
        : btn("trash-2", "Delete", "deleteNote(" + i + ")", "bare danger")) +
      "</div>",
  );
}
function previewNote(b) {
  let a = $("#preview"),
    t = $("#noteBody");
  a.hidden = !a.hidden;
  t.hidden = !a.hidden;
  b.innerText = a.hidden ? "Preview" : "Write";
  if (!a.hidden) a.innerHTML = md(t.value);
}
function saveNote(i) {
  let title = val("noteTitle"),
    body = val("noteBody");
  if (!title || !body) return err("Enter a title and some note text.");
  let note = db.notes[i] || { id: uid(), created: Date.now() };
  Object.assign(note, {
    title,
    body,
    subjectId: val("subjectId"),
    updated: Date.now(),
  });
  if (i < 0) {
    db.notes.unshift(note);
    filter = "notes";
    query = "";
  }
  if (scope && scope !== note.subjectId) scope = note.subjectId;
  save();
  openNote(db.notes.indexOf(note));
}
function deleteNote(i) {
  if (!confirm("Delete this note from your library?")) return;
  db.notes.splice(i, 1);
  save();
  openLibrary("notes", scope);
}
function openNote(i) {
  if (!page && run.length) save();
  if (!reading) {
    backPage = page === 3 ? 3 : 1;
    lastListY = scrollY;
  }
  dlg.close();
  reading = db.notes[i].id;
  page = 1;
  render();
  window.scrollTo(0, 0);
}
function noteReader(n) {
  let i = db.notes.indexOf(n);
  return (
    '<section class="glass reader"><div class="row between">' +
    btn(
      "chevron-left",
      backPage === 3 ? "Dashboard" : "Library",
      "backLibrary()",
      "bare",
    ) +
    "<div class=row>" +
    starButton(n, i, "notes") +
    "</div></div><hr>" +
    btn(
      "folder",
      esc(subjectName(n.subjectId)),
      "visitSubject(" +
        db.subjects.findIndex((s) => s.id === n.subjectId) +
        ")",
      "bare purple",
      "Browse subject",
    ) +
    "<h1>" +
    esc(n.title) +
    "</h1><article>" +
    md(n.body) +
    '</article><div class="row wrap foot">' +
    btn(
      "sparkles",
      "Generate quiz",
      "generate(db.notes[" + i + "])",
      "primary",
    ) +
    btn(
      "message-square-pen",
      "Ask a question",
      "askNote(" + i + ",true)",
      "bare",
    ) +
    '</div></section><div class="center quick">' +
    btn("volume-2", "Listen", "listen()") +
    btn("pencil", "Edit", "editNote(" + i + ")") +
    btn("sparkles", "Ask AI", "askNote(" + i + ")") +
    "</div>"
  );
}
function askNote(i, edit = false) {
  let n = db.notes[i];
  ask(
    "Help me revise this note. Explain key ideas and test my understanding.\n" +
      n.title +
      "\n" +
      n.body,
    "Ask AI",
    false,
    edit,
  );
}
function backLibrary() {
  reading = "";
  page = backPage;
  render();
  window.scrollTo(0, lastListY);
}
function visitSubject(i) {
  openLibrary(i < 0 ? "subjects" : "all", db.subjects[i]?.id || "");
}
function starButton(v, i, type) {
  return icon(
    v.star ? "bookmark-check" : "bookmark",
    v.star ? "Remove bookmark" : "Bookmark",
    "toggleStar(" + i + "," + (type === "notes" ? 1 : 0) + ")",
  );
}
function toggleStar(i, n) {
  let v = (n ? db.notes : db.topics)[i];
  v.star = !v.star;
  save();
  render();
}
function library() {
  if (reading && noteBy(reading)) return noteReader(noteBy(reading));
  let s = subjectBy(scope);
  if (!s && scope) {
    scope = "";
    filter = "subjects";
  }
  let tabs = s
    ? ["all", "quizzes", "notes", "saved"]
    : ["subjects", "quizzes", "notes", "saved"];
  return (
    '<section class="glass library">' +
    (s
      ? btn("library", "All subjects", "openLibrary()", "bare purple crumb")
      : "") +
    headerRow(
      s ? s.name : "Library",
      "<div class=row>" +
        icon("sheet", "Import Google Sheet", "sheetMenu()") +
        (s
          ? icon(
              "pencil",
              "Edit subject",
              "editSubject(" + db.subjects.indexOf(s) + ")",
            )
          : icon("download", "Export all data", "download(backup())")) +
        icon("plus", "Add material", "createMenu()") +
        "</div>",
    ) +
    '<div class="search">' +
    ico("search") +
    '<input type=search id=find aria-label="Search library" placeholder="Find subjects, notes, quizzes or questions" oninput="searchLibrary(this.value)" value="' +
    esc(query) +
    '"></div><div class="row tabs">' +
    tabs
      .map((t) =>
        btn(
          "",
          t[0].toUpperCase() + t.slice(1),
          "openLibrary('" + t + "',scope,query)",
          t === filter ? "active" : "bare",
        ),
      )
      .join("") +
    "</div><div id=results>" +
    results() +
    "</div></section>"
  );
}
function searchLibrary(s) {
  query = s;
  $("#results").innerHTML = results();
  paint();
  requestAnimationFrame(syncGlass);
}
function results() {
  let q = query.trim().toLowerCase(),
    match = (...a) =>
      !q ||
      a.some((x) =>
        String(x || "")
          .toLowerCase()
          .includes(q),
      ),
    all = filter === "all" || (filter === "subjects" && !!q);
  let subjects =
      filter === "subjects" ? db.subjects.filter((s) => match(s.name)) : [],
    items = all || filter === "saved";
  let quizzes =
    items || filter === "quizzes"
      ? db.topics.filter(
          (t) =>
            (!scope || scope === t.subjectId) &&
            (filter !== "saved" || t.star || t.cards.some((c) => c.star)) &&
            (match(t.topic, subjectName(t.subjectId)) ||
              t.cards.some((c) =>
                match(c.question, c.answer, c.explanation, c.mnemonic),
              )),
        )
      : [];
  let notes =
    items || filter === "notes"
      ? db.notes
          .filter(
            (n) =>
              (!scope || scope === n.subjectId) &&
              (filter !== "saved" || n.star) &&
              match(n.title, n.body, subjectName(n.subjectId)),
          )
          .sort((a, b) => b.updated - a.updated)
      : [];
  let content = "";
  if (subjects.length)
    content +=
      "<div class=grid>" +
      subjects
        .map((s) => {
          let i = db.subjects.indexOf(s),
            qs = db.topics.filter((t) => t.subjectId === s.id),
            ns = db.notes.filter((n) => n.subjectId === s.id),
            dueCount = qs.reduce(
              (a, t) =>
                a + t.cards.filter((c) => !c.due || c.due <= Date.now()).length,
              0,
            );
          return btn(
            "",
            '<span class="folderIcon tone' +
              (i % 5) +
              '">' +
              ico(folders[s.icon] || "folder") +
              "</span><b>" +
              esc(s.name) +
              "</b><small>" +
              count(qs.length, "quiz") +
              " · " +
              count(ns.length, "note") +
              "</small>" +
              (dueCount
                ? "<small class=purple>" + dueCount + " cards due</small>"
                : ""),
            "visitSubject(" + i + ")",
            "subjectCard",
            s.name,
          );
        })
        .join("") +
      "</div>";
  if (filter === "subjects" && !q)
    content += btn(
      "folder-plus",
      "New subject",
      "editSubject()",
      "bare purple",
    );
  if (quizzes.length)
    content +=
      listTitle("Quizzes", quizzes.length) +
      quizzes.map((t) => quizRow(t, q)).join("");
  if (notes.length)
    content +=
      listTitle("Notes", notes.length) +
      '<div class="grid noteGrid">' +
      notes
        .map((n) => {
          let i = db.notes.indexOf(n);
          return (
            '<div class=noteTile><div class="row between"><small class=row>' +
            ico("notebook-text") +
            esc(subjectName(n.subjectId)) +
            "</small>" +
            starButton(n, i, "notes") +
            "</div>" +
            btn(
              "",
              "<b>" +
                esc(n.title) +
                "</b><span>" +
                esc(n.body.replace(/[#*_~]/g, "").slice(0, 180)) +
                "</span><small>" +
                new Date(n.updated || n.created).toLocaleDateString() +
                "</small>",
              "openNote(" + i + ")",
              "bare noteOpen",
              n.title,
            ) +
            "</div>"
          );
        })
        .join("") +
      "</div>";
  if (!content)
    content = q
      ? empty("search", "No matches. Try another word.")
      : filter === "saved"
        ? empty("bookmark", "Bookmark a note, quiz or card to find it here.")
        : empty(
            "book-open",
            "No " +
              (filter === "all" ? "study material" : filter) +
              " here yet.",
            btn("plus", "Add material", "createMenu()", "primary"),
          );
  return content;
}
function listTitle(s, n) {
  return "<h3>" + s + " <small>" + n + "</small></h3>";
}
function quizRow(t, q) {
  let i = db.topics.indexOf(t),
    saved = t.cards.filter((c) => c.star).length,
    session = db.sessions[t.id + "_0"];
  let found = q
    ? t.cards.find((c) =>
        [c.question, c.answer, c.mnemonic, c.explanation].some((x) =>
          String(x || "")
            .toLowerCase()
            .includes(q),
        ),
      )
    : null;
  return (
    '<div class="quizRow"><div class="row">' +
    btn(
      "layers",
      "<div><b>" +
        esc(t.topic) +
        "</b><small>" +
        esc(subjectName(t.subjectId)) +
        " · " +
        count(t.cards.length, "card") +
        (saved ? " · " + saved + " saved" : "") +
        (session ? " · Q" + (session.pos + 1) : "") +
        "</small>" +
        (found
          ? "<small class=purple>" +
            esc(found.question.slice(0, 95)) +
            "</small>"
          : "") +
        "</div>",
      "quizMenu(" + i + ")",
      "bare quizOpen",
      t.topic,
    ) +
    starButton(t, i, "topics") +
    '</div><div class="row quizActions">' +
    (t.flashOnly
      ? ""
      : btn(
          "list-checks",
          session ? "Resume" : "Quiz",
          "resumeQuiz(" + i + ",0)",
          "primary",
        )) +
    btn(
      "copy",
      db.sessions[t.id + "_1"] ? "Resume cards" : "Cards",
      "resumeQuiz(" + i + ",1)",
      t.flashOnly ? "primary" : "",
    ) +
    icon("ellipsis", "Quiz options", "quizMenu(" + i + ")") +
    "</div></div>"
  );
}
function quizMenu(i) {
  const t = db.topics[i];
  popup(
    t.topic,
    "<p class=muted>" +
      esc(subjectName(t.subjectId)) +
      " · " +
      count(t.cards.length, "card") +
      "</p>" +
      buttonRow(
        "pencil",
        t.flashOnly ? "Edit or move deck" : "Edit or move quiz",
        "edit(" + i + ")",
      ) +
      buttonRow("history", "View attempts", "showAttempts(" + i + ")") +
      (t.flashOnly
        ? ""
        : buttonRow(
            "shuffle",
            "New shuffled quiz",
            "start(" + i + ",0,true)",
          )) +
      (t.cards.some((c) => c.star)
        ? buttonRow(
            "bookmark",
            "Study bookmarks",
            "start(" +
              i +
              ",1,false,db.topics[" +
              i +
              "].cards.filter(c=>c.star))",
          )
        : "") +
      buttonRow("download", "Export JSON", "download(db.topics[" + i + "])") +
      "<hr>" +
      t.cards
        .map((c, j) =>
          buttonRow(
            "",
            j + 1 + ". " + c.question,
            "start(" + i + ",1,false,[db.topics[" + i + "].cards[" + j + "]])",
          ),
        )
        .join(""),
  );
}
function showAttempts(i) {
  historyQuiz = db.topics[i].id;
  historySubject = "";
  dlg.close();
  page = 2;
  render();
}
function historyView() {
  const list = db.history.filter(
    (h) =>
      (!historySubject ||
        (quizBy(h.quizId)?.subjectId || h.subjectId) === historySubject) &&
      (!historyQuiz || h.quizId === historyQuiz),
  );
  return (
    "<section class=glass>" +
    headerRow(
      "History",
      icon("download", "Export all data", "download(backup())"),
    ) +
    '<div class="row"><select aria-label="Filter attempts by subject" onchange="historySubject=this.value;historyQuiz=\'\';render()">' +
    options(db.subjects, historySubject, "All subjects") +
    '</select><select aria-label="Filter attempts by quiz" onchange="historyQuiz=this.value;render()">' +
    options(
      db.topics.filter(
        (t) => !historySubject || t.subjectId === historySubject,
      ),
      historyQuiz,
      "All quizzes",
    ) +
    "</select></div>" +
    (list.length
      ? list
          .map((h, j) => {
            const i = db.history.indexOf(h),
              t = quizBy(h.quizId);
            return (
              "<details class=item " +
              (j ? "" : "open") +
              ' ontoggle="attemptRows(this,' +
              i +
              ')"><summary><b>' +
              esc(h.topic) +
              " · " +
              score(h) +
              "/" +
              h.items.length +
              " · " +
              score(h) * 10 +
              " pts</b><br><small>" +
              esc(subjectName(t?.subjectId || h.subjectId)) +
              " · " +
              esc(h.date) +
              (h.seconds
                ? " · " +
                  Math.floor(h.seconds / 60) +
                  "m " +
                  (h.seconds % 60) +
                  "s"
                : "") +
              '</small></summary><div class="row wrap">' +
              btn(
                "sparkles",
                "Analyze attempt",
                "review(" + i + ")",
                "primary",
              ) +
              icon(
                "message-square-pen",
                "Edit analysis prompt",
                "review(" + i + ",true)",
              ) +
              (t
                ? btn(
                    "rotate-ccw",
                    "Retake",
                    "start(" + db.topics.indexOf(t) + ",0,true)",
                  )
                : "") +
              "</div><div class=attempt></div></details>"
            );
          })
          .join("")
      : empty("history", "No completed attempts for this selection.")) +
    "</section>"
  );
}
function attemptRows(el, i) {
  if (!el.open || !el.isConnected) return;
  el.querySelector(".attempt").innerHTML = db.history[i].items
    .map(
      (r) =>
        "<div class=item><b>" +
        (r.pick === r.c.answer
          ? "✓ Correct"
          : r.pick
            ? "✕ Incorrect"
            : "Skipped") +
        "</b>" +
        md(r.c.question) +
        "<small>Your choice</small>" +
        md(r.pick || "—") +
        "<small>Correct answer</small>" +
        md(r.c.answer) +
        md(r.c.explanation) +
        "</div>",
    )
    .join("");
}
const destinations = [
  ["book-open", "Study", "go(0)"],
  ["layout-grid", "Subjects", "openLibrary()"],
  ["list-checks", "Quizzes", "openLibrary('quizzes')"],
  ["notebook-text", "Notes", "openLibrary('notes')"],
  ["bookmark", "Saved", "openLibrary('saved')"],
  ["history", "History", "go(2)"],
  ["panels-top-left", "Dashboard", "go(3)"],
];
const navLink = (i, on) =>
  btn(...destinations[i], on === i ? "active" : "bare");
function navigation() {
  let active =
    page === 3
      ? 6
      : page === 0
        ? 0
        : page === 2
          ? 5
          : reading
            ? 3
            : scope
              ? 1
              : { quizzes: 2, notes: 3, saved: 4 }[filter] || 1;
  let create = btn("plus", "Create", "createMenu()", "primary");
  let settingsBtn = icon("settings-2", "Settings", "settings()");
  let sidebar =
    '<div class=sideNav role=navigation aria-label="Main">' +
    [6, 0].map((i) => navLink(i, active)).join("") +
    "<small class=sectionLabel>Library</small>" +
    [1, 2, 3, 4, 5].map((i) => navLink(i, active)).join("") +
    "</div>";
  $("header").innerHTML =
    '<div class="row brand"><button class="bare brandHome" onclick="go(3)" aria-label="Recall home">' +
    ico("layers") +
    '<span>Recall</span></button><button id=railToggle class=round onclick="toggleRail()">' +
    ico("panel-left-close") +
    "</button></div>" +
    create +
    sidebar +
    '<div class=sideList><div class="row between"><small>Subjects</small>' +
    icon("plus", "New subject", "editSubject()") +
    "</div>" +
    db.subjects
      .map((s, i) =>
        btn(
          "",
          '<i class="tag tone' +
            (i % 5) +
            '"></i><span>' +
            esc(s.name) +
            "</span>",
          "visitSubject(" + i + ")",
          "bare " + (scope === s.id && page === 1 ? "active" : ""),
          s.name,
        ),
      )
      .join("") +
    "</div>" +
    '<div class=account><div id=cloud></div><div class="row between">' +
    btn(
      "sliders-horizontal",
      "<span>Appearance</span>",
      "themes()",
      "bare themeBtn",
      "Appearance",
    ) +
    settingsBtn +
    "</div></div>";
  updateRail();
  $("#mobileNav").innerHTML =
    [6, 0, 1, 3]
      .map((i) =>
        i === 6
          ? btn(
              "panels-top-left",
              "Home",
              "go(3)",
              active === 6 ? "active" : "bare",
              "Dashboard",
            )
          : i === 1
            ? btn(
                "library",
                "Library",
                "openLibrary('quizzes')",
                [1, 2, 4].includes(active) ? "active" : "bare",
              )
            : navLink(i, active),
      )
      .join("") +
    btn("ellipsis", "More", "moreMenu()", active === 5 ? "active" : "bare");
}
function moreMenu() {
  popup(
    "More",
    buttonRow("layout-grid", "Subjects", "openLibrary()") +
      buttonRow("list-checks", "Quizzes", "openLibrary('quizzes')") +
      buttonRow("bookmark", "Saved", "openLibrary('saved')") +
      buttonRow("history", "History", "dlg.close();go(2)") +
      buttonRow("sliders-horizontal", "Appearance", "themes()") +
      buttonRow("cloud", "Cloud sync", "cloudMenu()") +
      buttonRow("settings-2", "Settings", "settings()"),
  );
}
const finishes = ["Clear", "Frosted", "Tinted"];
function activePhoto() {
  const a = viewLook();
  return a?.wallpaper && !a.photoOff ? a.wallpaper : null;
}
function applyPalette() {
  const a = viewLook();
  const theme = palettes.includes(a.theme) ? a.theme : "Midnight";
  const w = activePhoto(),
    body = document.body;
  db.assistant = validAssistant(db.assistant);
  model = db.assistant?.model || defaultModel;
  body.dataset.theme = w ? (w.tone === "light" ? "Dawn" : "Midnight") : theme;
  body.dataset.finish = finishes.includes(a.finish) ? a.finish : "Clear";
  body.classList.toggle(
    "night",
    !["Dawn", "White"].includes(body.dataset.theme),
  );
  body.classList.toggle("plain", !w && ["White", "Black"].includes(theme));
  if (!w && theme === "Dawn" && !lite) ensureDawn();
  applyTuning();
  applyWallpaper();
  applyPhotoColors(w);
  document
    .querySelector("meta[name=theme-color]")
    ?.setAttribute(
      "content",
      getComputedStyle(body).getPropertyValue("--pane").trim() || "#ffffff",
    );
  syncGlass();
}
function settings() {
  popup(
    "Settings",
    buttonRow(
      "sliders-horizontal",
      "Appearance",
      "themes()",
      "Glass, themes and backgrounds",
    ) +
      buttonRow(
        "cloud",
        "Supabase sync",
        "cloudMenu()",
        user?.email || "Sign in to sync across devices",
      ) +
      buttonRow(
        "download",
        "Export library",
        "download(backup())",
        "Subjects, quizzes, notes and progress",
      ) +
      buttonRow(
        "sparkles",
        "AI settings",
        "assistantSettings()",
        (db.assistant?.bot || "Choose a default") + " · " + keyStatus(),
      ),
  );
}
function dashboard() {
  const cards = db.topics.flatMap((t) => t.cards),
    dueCount = cards.filter((c) => !c.due || c.due <= Date.now()).length;
  const attempts = db.history,
    total = attempts.reduce((a, h) => a + h.items.length, 0),
    correct = attempts.reduce((a, h) => a + score(h), 0);
  const sessions = Object.values(db.sessions)
    .filter((s) => quizBy(s.quizId))
    .sort((a, b) => b.time - a.time);
  const last = sessions[0],
    t = quizBy(last?.quizId) || topic();
  const metrics = [
    ["layout-grid", db.subjects.length, "Subjects", "openLibrary()"],
    [
      "list-checks",
      db.topics.length,
      "Quizzes & decks",
      "openLibrary('quizzes')",
    ],
    ["notebook-text", db.notes.length, "Notes", "openLibrary('notes')"],
    [
      "target",
      total ? Math.round((correct / total) * 100) + "%" : "—",
      "Quiz accuracy",
      "go(2)",
    ],
  ];
  let stats = metrics
    .map(([n, v, label, a]) =>
      btn(
        n,
        "<b>" + v + "</b><small>" + label + "</small>",
        a,
        "metric",
        label,
      ),
    )
    .join("");
  let progress = db.subjects
    .map((s, i) => {
      let ts = db.topics.filter((t) => t.subjectId === s.id),
        cs = ts.flatMap((t) => t.cards),
        done = cs.filter((c) => c.due > Date.now()).length;
      return btn(
        "",
        '<div class="row between"><b>' +
          esc(s.name) +
          "</b><small>" +
          done +
          " / " +
          cs.length +
          ' reviewed</small></div><progress value="' +
          done +
          '" max="' +
          (cs.length || 1) +
          '"></progress>',
        "visitSubject(" + i + ")",
        "progressRow bare",
        s.name,
      );
    })
    .join("");
  let recent = attempts
    .slice(0, 3)
    .map((h, i) =>
      buttonRow(
        "history",
        h.topic,
        "go(2)",
        score(h) + " / " + h.items.length + " · " + h.date,
      ),
    )
    .join("");
  let latest = [...db.notes]
    .sort((a, b) => b.updated - a.updated)
    .slice(0, 3)
    .map((n) =>
      buttonRow(
        "notebook-text",
        n.title,
        "openNote(" + db.notes.indexOf(n) + ")",
        subjectName(n.subjectId),
      ),
    )
    .join("");
  return (
    '<section class="glass dash">' +
    headerRow("Dashboard", btn("sheet", "Import", "sheetMenu()")) +
    (t
      ? '<div class="feature"><div><small>' +
        (last ? "Continue studying" : "Start studying") +
        "</small><h2>" +
        esc(t.topic) +
        "</h2><small>" +
        esc(subjectName(t.subjectId)) +
        " · " +
        (last
          ? (last.mode ? "Card " : "Question ") + (last.pos + 1) + " of "
          : "") +
        t.cards.length +
        (last ? "" : " cards") +
        "</small></div>" +
        btn(
          "play",
          last ? "Resume" : "Study",
          "resumeQuiz(" + db.topics.indexOf(t) + "," + (last?.mode || 0) + ")",
          "primary",
        ) +
        "</div>"
      : "") +
    "<div class=metrics>" +
    stats +
    "</div>" +
    '<div class="dashCols"><div><div class="row between"><h3>Subject progress</h3>' +
    btn("calendar-clock", dueCount + " due", "dueMenu()", "bare purple") +
    "</div>" +
    progress +
    "</div><div><h3>Recent notes</h3>" +
    (latest ||
      buttonRow("notebook-pen", "Write your first note", "editNote()")) +
    "<h3>Latest attempts</h3>" +
    (recent ||
      buttonRow("list-checks", "Practice a quiz", "openLibrary('quizzes')")) +
    "</div></div>" +
    (sessions.length > 1
      ? "<h3>More in progress</h3>" +
        sessions
          .slice(1)
          .map((s) =>
            buttonRow(
              "book-open",
              quizBy(s.quizId).topic,
              "resumeQuiz(" +
                db.topics.indexOf(quizBy(s.quizId)) +
                "," +
                s.mode +
                ")",
              (s.mode ? "Card " : "Question ") +
                (s.pos + 1) +
                " of " +
                s.items.length,
            ),
          )
          .join("")
      : "") +
    (!user
      ? "<div class=foot>" +
        buttonRow(
          "cloud",
          "Sign in to sync your library",
          "cloudMenu()",
          "Your current library is on this device.",
        ) +
        "</div>"
      : "") +
    "</section>"
  );
}
function dueMenu() {
  popup(
    "Review queue",
    db.topics
      .map((t, i) => {
        let n = t.cards.filter((c) => !c.due || c.due <= Date.now()).length;
        return n
          ? buttonRow(
              "calendar-clock",
              t.topic,
              "start(" +
                i +
                ",1,true,db.topics[" +
                i +
                "].cards.filter(c=>!c.due||c.due<=Date.now()))",
              subjectName(t.subjectId) + " · " + n + " due",
            )
          : "";
      })
      .join("") || "<p>All caught up.</p>",
  );
}
