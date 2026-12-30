const $ = (s) => document.querySelector(s),
  main = $("main"),
  dlg = $("dialog");
function ensureDawn() {
  if ($(".dayScene").childNodes.length) return;
  let seed = 42,
    rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let landscape =
    '<defs><radialGradient id="sun"><stop stop-color="#fffae5"/><stop offset="1" stop-color="#ffc491" stop-opacity="0"/></radialGradient></defs><ellipse cx="1270" cy="565" rx="300" ry="280" fill="url(#sun)"/><circle cx="1270" cy="565" r="63" fill="#fff8de" opacity=".9"/>';
  ["#e4c4db", "#c7b5dc", "#a89fd2", "#898bc1", "#666fa8", "#48558c"].forEach(
    (color, k) => {
      let d = "M0 960",
        trees = "",
        noise = 0;
      for (let x = 0; x <= 1500; x += 3) {
        noise = noise * 0.96 + rand() * 6 - 3;
        let y =
          435 +
          k * 78 +
          210 * Math.sin((x / 1500) * Math.PI) +
          45 * Math.sin(x / 104 + k * 3) +
          24 * Math.cos(x / 47 + k) +
          noise;
        d += "L" + x + " " + y.toFixed(0);
        if (k > 2 && rand() < 0.5) {
          let h = (rand() + 0.18) * [0, 0, 0, 25, 60, 145][k];
          trees +=
            '<path transform="translate(' +
            x +
            " " +
            (y + 12) +
            ") scale(" +
            h / 100 +
            ')" d="M0 -100L-9 -67L-4 -70L-15 -44L-7 -49L-21 -18L-10 -23L-24 1H24L10 -23L21 -18L7 -49L15 -44L4 -70L9 -67Z"/>';
        }
      }
      landscape +=
        '<g fill="' +
        color +
        '"><path d="' +
        d +
        'L1500 960Z"/>' +
        trees +
        "</g>";
    },
  );
  $(".dayScene").innerHTML = landscape;
}
const deck = (topic, rows) => ({
  topic,
  cards: rows.map(([question, answer, wrong, explanation, mnemonic = ""]) => ({
    question,
    answer,
    wrong: wrong.split("|"),
    explanation,
    mnemonic,
  })),
});
const samples = [
  deck("Data Structures", [
    [
      "Which data structure follows the **Last In, First Out (LIFO)** principle?",
      "Stack",
      "Queue|Linked list|Binary search tree",
      "A stack pushes and pops at the same end. The last item added is the first one removed.",
      "Picture a stack of plates. You take the top plate first.",
    ],
    [
      "Which structure processes items in arrival order (FIFO)?",
      "Queue",
      "Stack|Max heap|Set",
      "A queue adds at the rear and removes from the front.",
      "Think of a queue at the ticket counter.",
    ],
    [
      "What is the worst-case time complexity of binary search on a sorted array?",
      "$O(\\log n)$",
      "$O(n)$|$O(1)$|$O(n^2)$",
      "Each comparison cuts the remaining search interval roughly in half.",
    ],
    [
      "Which traversal uses a queue to visit nodes level by level?",
      "Breadth-first search",
      "Depth-first search|Inorder traversal|Postorder traversal",
      "The queue holds earlier discoveries ahead of their children.",
    ],
    [
      "What is the maximum number of children of a binary tree node?",
      "2",
      "1|3|4",
      "Each node can have a left and a right child.",
    ],
    [
      "Which structure stores key–value pairs using a hash function?",
      "Hash table",
      "Array stack|Circular queue|Binary heap",
      "The hash maps each key to a bucket.",
    ],
    [
      "Which sorting algorithm repeatedly combines sorted halves?",
      "Merge sort",
      "Insertion sort|Bubble sort|Selection sort",
      "Merge sort recursively sorts each half before merging them.",
    ],
    [
      "What is the first index of a nonempty Python list?",
      "0",
      "1|2|The list length",
      "Python indexes positions by their offset from the start.",
    ],
    [
      "Which operation removes the top item of a stack?",
      "Pop",
      "Push|Peek|Enqueue",
      "Peek reads the top. Pop reads and removes it.",
    ],
    [
      "How many edges does a tree with $n$ vertices have?",
      "$n-1$",
      "$n$|$n+1$|$2n$",
      "Every vertex except the root has one parent edge.",
    ],
  ]),
  deck("Python Basics", [
    [
      "Which built-in type is an immutable sequence?",
      "Tuple",
      "List|Set|Dictionary",
      "Tuple elements cannot be reassigned.",
    ],
    [
      "What does `7 // 2` return?",
      "3",
      "3.5|4|1",
      "Floor division rounds the quotient down.",
    ],
    [
      "Which keyword defines a named function?",
      "def",
      "func|class|return",
      "Use `def name():` followed by an indented body.",
    ],
  ]),
  deck("Calculus", [
    [
      "What is $\\frac{d}{dx}x^3$?",
      "$3x^2$",
      "$x^2$|$3x$|$x^4$",
      "Apply the power rule $\\frac{d}{dx}x^n=nx^{n-1}$.",
    ],
    [
      "Evaluate $\\int_0^1 2x\\,dx$.",
      "1",
      "0|2|4",
      "The antiderivative is $x^2$. Subtract the values at 1 and 0.",
    ],
  ]),
];
const esc = (s) =>
  String(s ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
function md(s) {
  let math = [];
  let html = marked.parse(
    s.replace(
      /([$][$]|[$])([^$]+?)\1/g,
      (_, t, v) =>
        "MATHPLACE" + (math.push(mathHTML(v, t.length === 2)) - 1) + "END",
    ),
    { breaks: true },
  );
  return (
    '<div class="md">' +
    DOMPurify.sanitize(html, {
      ALLOWED_TAGS: [
        "p",
        "ul",
        "li",
        "ol",
        "br",
        "pre",
        "code",
        "em",
        "strong",
        "h1",
        "h2",
        "h3",
        "h4",
        "h5",
        "h6",
        "hr",
        "s",
        "del",
        "mark",
        "table",
        "tr",
        "td",
        "th",
        "thead",
        "tbody",
        "sub",
        "sup",
        "blockquote",
      ],
      ALLOWED_ATTR: [],
      ALLOW_DATA_ATTR: false,
      FORBID_TAGS: [
        "img",
        "style",
        "input",
        "button",
        "form",
        "svg",
        "video",
        "audio",
      ],
      FORBID_ATTR: ["style", "id", "name", "href"],
    }).replace(/MATHPLACE(\d+)END/g, (_, n) => math[n] || "") +
    "</div>"
  );
}
const ico = (n) => '<i data-lucide="' + n + '"></i>',
  btn = (n, label, action, c = "", title = label) =>
    '<button class="' +
    c +
    '" title="' +
    esc(title) +
    '" aria-label="' +
    esc(title) +
    '" onclick="' +
    action +
    '">' +
    (n ? ico(n) : "") +
    label +
    "</button>",
  icon = (n, t, a) => btn(n, "", a, "round", t),
  paint = () => {
    if (!document.querySelector("i[data-lucide]")) return;
    lucide.createIcons();
    document
      .querySelectorAll("svg[data-lucide]")
      .forEach((e) => e.removeAttribute("data-lucide"));
  };
let db,
  page = 0,
  mode = 0,
  pos = 0,
  run = [],
  flip = false,
  reviewOnly = false;
const topic = () => db?.topics[db.index],
  cur = () => run[pos],
  save = () => persist(),
  shuffle = (a) => {
    a = [...a];
    for (let i = a.length - 1; i > 0; i--) {
      let j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
function start(i = db.index, m = mode, mix = false, cards, restore = false) {
  reviewTrail.length = 0;
  reviewOnly = !!cards;
  if (mix && !cards && topic() && i === db.index)
    delete db.sessions[topic().id + "_" + m];
  elapsed = 0;
  paused = false;
  dlg.close();
  page = 0;
  mode = db.topics[i]?.flashOnly ? 1 : m;
  db.index = i;
  pos = 0;
  flip = false;
  let list = cards || topic()?.cards || [];
  run = (mix ? shuffle(list) : list).map((c) => {
    let wrong = c.pool
      ? list.filter((x) => x.pool === c.pool).flatMap((x) => x.wrong)
      : c.wrong;
    return {
      c,
      opts: shuffle([
        c.answer,
        ...shuffle(
          [...new Set(wrong)].filter(
            (x) => x.trim().toLowerCase() !== c.answer.trim().toLowerCase(),
          ),
        ).slice(0, 3),
      ]),
    };
  });
  if (restore) restoreRun();
  else if (!reviewOnly && topic()) delete db.sessions[topic().id + "_" + mode];
  if (!restore) save();
  render();
  window.scrollTo(0, 0);
}
function go(i) {
  if (i === 1) {
    scope = "";
    filter = "subjects";
    query = "";
    reading = "";
  }
  if (i === 2) {
    historySubject = "";
    historyQuiz = "";
  }
  if (!page && run.length) save();
  if (i === 0 && run[0]?.logged) return start();
  page = i;
  render();
  window.scrollTo(0, 0);
}
function render() {
  if (!db) return;
  if (swipe) cancelSwipe(true);
  endRebound();
  const oldTabs = lite ? [] : currentTabs();
  document.body.classList.toggle(
    "wide",
    (page === 1 && !reading) || page === 3,
  );
  requestAnimationFrame(syncGlass);
  document.body.classList.toggle(
    "studying",
    page === 0 || (page === 1 && !!reading),
  );
  const navState = JSON.stringify([
    page,
    scope,
    filter,
    reading,
    db.subjects,
    user?.id,
  ]);
  if ($("header").dataset.view !== navState) {
    navigation();
    $("header").dataset.view = navState;
  }
  if (
    page === 0 &&
    run.length &&
    main.querySelector(".tools") &&
    main.querySelector(".glass")
  ) {
    const template = document.createElement("template");
    template.innerHTML = study();
    const fresh = template.content;
    for (let selector of [".glass", ".tools", ".quick", ".deckControls"]) {
      const current = main.querySelector(selector),
        nextEl = fresh.querySelector(selector);
      if (current && nextEl) current.replaceChildren(...nextEl.childNodes);
    }
  } else
    main.innerHTML =
      page === 1
        ? library()
        : page === 2
          ? historyView()
          : page === 3
            ? dashboard()
            : study();
  updateCloud();
  paint();
  shiftTabs(oldTabs);
  afterView();
}
function study(index = pos, faceUp = flip) {
  if (!run.length)
    return (
      "<section class=glass><h2>Ready for a new topic?</h2>" +
      btn("plus", "Create study material", "createMenu()", "primary") +
      "</section>"
    );
  let r = run[index],
    c = r.c,
    done = r.pick !== undefined;
  return (
    '<div class="row between tools">' +
    btn(
      "",
      "<span><small>" +
        esc(subjectName(topic().subjectId)) +
        "</small>" +
        esc(topic().topic) +
        "</span>" +
        ico("chevron-down"),
      "topics()",
      "topic",
      "Change topic",
    ) +
    "<nav>" +
    (topic().flashOnly
      ? ""
      : btn(
          "list-checks",
          "Quiz",
          "resumeQuiz(db.index,0)",
          mode ? "" : "active",
        )) +
    btn("copy", "Flashcards", "resumeQuiz(db.index,1)", mode ? "active" : "") +
    "</nav></div>" +
    quick() +
    '<div class="stack"><div class="underCards" aria-hidden=true><i></i><i></i></div><section class="glass studyCard"><div class="row between"><b>' +
    (mode ? "Card " : "Question ") +
    (index + 1) +
    " <span class=muted>of " +
    run.length +
    "</span></b><div class=row>" +
    (mode
      ? ""
      : "<span class=pill>" +
        ico("trophy") +
        run.filter((x) => x.pick === x.c.answer).length * 10 +
        " pts</span>") +
    (mode && index === pos ? reviewUndoButton() : "") +
    icon("shuffle", "Restart shuffled", "start(db.index,mode,true)") +
    icon(
      c.star ? "bookmark-check" : "bookmark",
      "Toggle bookmark",
      "markCard()",
    ) +
    "</div></div><div class=track>" +
    run
      .slice(0, 60)
      .map(
        (_, i) =>
          '<i class="' +
          (i < Math.ceil(((index + 1) * Math.min(run.length, 60)) / run.length)
            ? "on"
            : "") +
          '"></i>',
      )
      .join("") +
    "</div>" +
    (mode
      ? '<div class=flash onclick="turn()"><div class=question>' +
        md(faceUp ? c.answer : c.question) +
        "</div>" +
        (faceUp
          ? md(c.explanation)
          : "<small>Tap to reveal the answer</small>") +
        "</div>"
      : "<div class=question>" +
        md(c.question) +
        "</div>" +
        r.opts
          .map(
            (o, i) =>
              '<button class="answer ' +
              (done
                ? o === c.answer
                  ? "good"
                  : o === r.pick
                    ? "bad"
                    : ""
                : "") +
              '" ' +
              (done ? "disabled" : "") +
              ' onclick="pick(' +
              i +
              ')"><span class=letter>' +
              "ABCD"[i] +
              "</span>" +
              md(o) +
              (done && o === c.answer
                ? ico("circle-check")
                : done && o === r.pick
                  ? ico("circle-x")
                  : ico("circle")) +
              "</button>",
          )
          .join("") +
        (done
          ? '<div class="item feedback" role=status><b>' +
            (r.pick === c.answer ? "Correct · +10 pts" : "Incorrect · 0 pts") +
            "</b>" +
            md(c.explanation) +
            "</div>"
          : "")) +
    '<div class="row between foot">' +
    '<div class="askSplit">' +
    btn("sparkles", "Ask AI", "askCard()", "bare purple") +
    icon("chevron-down", "Edit AI prompt", "askCard(true)") +
    "</div>" +
    btn("lightbulb", "Mnemonic", "memoryAid()", "bare") +
    (mode
      ? btn(
          faceUp ? "check" : "rotate-ccw",
          faceUp ? "Next" : "Flip",
          faceUp ? "navigateSheet(1)" : "turn()",
          "primary",
        )
      : btn(
          done ? "check" : "skip-forward",
          done ? (index === run.length - 1 ? "Results" : "Next") : "Skip",
          "navigateSheet(1)",
          done
            ? "primary"
            : index === run.length - 1
              ? "bare"
              : "bare skipTouch",
        )) +
    "</div>" +
    ratings(faceUp, index) +
    "</section></div>" +
    deckControls()
  );
}
function markCard() {
  cur().c.star = !cur().c.star;
  let b = main.querySelector('[aria-label="Toggle bookmark"]');
  b.innerHTML = ico(cur().c.star ? "bookmark-check" : "bookmark");
  paint();
  save();
}
function turn() {
  flip = !flip;
  save();
  let temp = document.createElement("template");
  temp.innerHTML = study();
  for (let sel of [".flash", ".foot"])
    main.querySelector(sel).replaceWith(temp.content.querySelector(sel));
  main.querySelector(".ratings")?.remove();
  main.querySelector(".glass").append(temp.content.querySelector(".ratings"));
  watchFlashArea();
  paint();
  syncGlass();
  if (flip) {
    revealFeedback($(".ratings"));
    window.playRecallIcon?.();
  }
  springSurface($(".flash .question"), 0, flip ? 10 : -8, 0, 0.962);
  if (flip) springSurface($(".ratings"), 0, 9, 0, 0.985);
}
function toggleTimer() {
  paused = !paused;
  save();
  let b = $(".quick button");
  b.innerHTML =
    ico(paused ? "play" : "pause") + "<span id=clock>" + clock() + "</span>";
  b.title = paused ? "Resume timer" : "Pause timer";
  b.setAttribute("aria-label", b.title);
  paint();
}
function pick(i) {
  let r = cur();
  if (mode || r.pick !== undefined || !r.opts[i]) return;
  r.pick = r.opts[i];
  const correct = r.pick === r.c.answer;
  schedule(r.c, correct ? 2 : 0);
  const answers = main.querySelectorAll(".answer");
  answers.forEach((button, j) => {
    button.disabled = true;
    if (r.opts[j] === r.c.answer || j === i) {
      let right = r.opts[j] === r.c.answer;
      button.classList.add(right ? "good" : "bad");
      button.lastElementChild.outerHTML = ico(
        right ? "circle-check" : "circle-x",
      );
    }
  });
  const pill = main.querySelector(".pill");
  pill.lastChild.textContent =
    run.filter((x) => x.pick === x.c.answer).length * 10 + " pts";
  if (correct) {
    pulse(pill);
    window.playRecallIcon?.();
  }
  let footer = main.querySelector(".foot"),
    nextButton = footer.lastElementChild;
  nextButton.className = "primary";
  nextButton.title = pos === run.length - 1 ? "Results" : "Next";
  nextButton.setAttribute("aria-label", nextButton.title);
  nextButton.innerHTML = ico("check") + nextButton.title;
  footer.insertAdjacentHTML(
    "beforebegin",
    '<div class="item feedback" role=status><b>' +
      (correct ? "Correct · +10 pts" : "Incorrect · 0 pts") +
      "</b>" +
      md(r.c.explanation) +
      "</div>",
  );
  let review = $(".quick button:last-child");
  review.lastChild.textContent = "Review · " + due().length;
  review.title = review.lastChild.textContent;
  review.setAttribute("aria-label", review.title);
  paint();
  syncGlass();
  springSurface($(".feedback"), 0, 7, 0, 0.99);
  updateDeckCue();
  revealFeedback(footer);
}
function next() {
  flip = false;
  if (pos + 1 < run.length) {
    pos++;
    save();
    render();
    if (!swipeAdvance) arriveCard(1);
  } else if (mode) {
    run[0].logged = true;
    save();
    render();
    popup(
      "Deck complete",
      reviewUndoButton(true) +
        btn("rotate-ccw", "Study again", "start()", "primary") +
        (topic().flashOnly
          ? ""
          : btn("list-checks", "Take quiz", "start(db.index,0)", "block")),
    );
  } else {
    if (!run[0].logged) {
      run[0].logged = true;
      db.history.unshift({
        id: uid(),
        quizId: topic().id,
        subjectId: topic().subjectId,
        created: Date.now(),
        seconds: elapsed,
        topic: topic().topic,
        date: new Date().toLocaleString(),
        items: structuredClone(run),
      });

      save();
    }
    go(2);
  }
  window.scrollTo(0, 0);
}
document.onkeydown = (e) => {
  if (swipe?.active) return;
  if (
    (e.ctrlKey || e.metaKey) &&
    !e.shiftKey &&
    !e.altKey &&
    e.key.toLowerCase() === "z" &&
    !page &&
    (!dlg.open || dlg.querySelector(".undoDone")) &&
    !e.target.closest("input,textarea,select,[contenteditable]") &&
    lastReview()
  ) {
    e.preventDefault();
    undoReview();
    return;
  }
  if (
    !db ||
    page ||
    dlg.open ||
    !run.length ||
    e.ctrlKey ||
    e.metaKey ||
    e.altKey
  )
    return;
  if (e.target.classList?.contains("dockGrip")) return;
  if (mode && e.code === "Space" && e.target === document.body) {
    e.preventDefault();
    turn();
  } else if (
    (e.key === "Enter" && e.target === document.body) ||
    e.key === "ArrowRight"
  )
    next();
  else if (e.key === "ArrowLeft" && pos) {
    moveCard(-1);
  } else if (mode && flip && +e.key >= 1 && +e.key <= 4) rateCard(+e.key - 1);
  else if (!mode) pick(+e.key - 1);
};
function popup(title, body) {
  if (typeof leaveTuner === "function" && lookDraft) leaveTuner();
  dlg.innerHTML =
    '<div class="row between"><h2>' +
    esc(title) +
    "</h2>" +
    icon("x", "Close", "dlg.close()") +
    "</div>" +
    body +
    "<p role=alert class=err></p>";
  if (!dlg.open) dlg.showModal();
  if (!dlg.contains(document.activeElement))
    dlg.querySelector(".round")?.focus({ preventScroll: true });
  dlg.scrollTop = 0;
  paint();
}
const field = (label, id, v = "", multi = false) =>
    "<label>" +
    label +
    (multi
      ? '<textarea id="' + id + '">' + esc(v) + "</textarea>"
      : '<input id="' + id + '" value="' + esc(v) + '">') +
    "</label>",
  val = (id) => $("#" + id).value.trim(),
  err = (s) => ($(".err").textContent = s);
const example = {
  topic: "Networking",
  cards: [
    {
      question: "Which protocol resolves domain names?",
      answer: "DNS",
      wrong: ["FTP", "SMTP", "SSH"],
      explanation: "DNS maps names to records such as IP addresses.",
      mnemonic: "Directory of Network Sites",
      pool: "",
    },
  ],
};
function download(data) {
  let a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
  );
  a.download = (data.topic || "Recall") + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
function importer(sid = preferred()) {
  popup(
    "Import JSON",
    subjectField(sid) +
      btn("copy", "Copy strict AI prompt", "copyFormat(this)", "block purple") +
      '<p>Paste a topic or an array of topics. Imports create new copies.</p><input type=file accept=".json" onchange="this.files[0]?.text().then(t=>jsonBox.value=t)">' +
      field("Topic JSON", "jsonBox", "", true) +
      btn("upload", "Import", "acceptJSON()", "primary") +
      "<details open><summary>JSON template</summary><pre>" +
      esc(JSON.stringify(example, null, 2)) +
      "</pre>" +
      btn("download", "Download template", "download(example)") +
      "</details><small>Use 1–3 distinct wrong answers. Mnemonic and pool are optional. Give cards the same pool only if all their wrong choices work for every question in that group. Use $...$ for math and double backslashes in JSON.</small>",
  );
}
function validate(t) {
  if (
    !t ||
    typeof t.topic !== "string" ||
    !t.topic.trim() ||
    !Array.isArray(t.cards) ||
    !t.cards.length
  )
    throw Error("Enter a topic and at least one card.");
  if (t.flashOnly !== undefined && typeof t.flashOnly !== "boolean")
    throw Error("flashOnly must be true or false.");
  t.cards.forEach((c, i) => {
    if (t.flashOnly && c && typeof c === "object") {
      c.wrong = [];
      if (typeof c.explanation !== "string") c.explanation = "";
    }
    if (
      !c ||
      !Array.isArray(c.wrong) ||
      (!t.flashOnly && !c.wrong.length) ||
      c.wrong.length > 3 ||
      ![
        c.question,
        c.answer,
        ...(t.flashOnly ? [] : [c.explanation]),
        ...c.wrong,
      ].every((x) => typeof x === "string" && x.trim()) ||
      new Set([c.answer, ...c.wrong].map((x) => x.trim().toLowerCase()))
        .size !==
        1 + c.wrong.length ||
      [c.mnemonic, c.pool].some((x) => x != null && typeof x !== "string")
    )
      throw Error(
        "Check card " +
          (i + 1) +
          ". Supply a question, answer, explanation and 1–3 distinct wrong choices.",
      );
  });
  return t;
}
function acceptJSON() {
  try {
    let input = JSON.parse(val("jsonBox"));
    if (input.format === "Recall2") return restoreBackup(input);
    let a = [].concat(input).map(validate);
    if (!a.length) throw Error("Empty import");
    let i = db.topics.length;
    for (let t of a)
      db.topics.push({
        id: uid(),
        created: Date.now(),
        flashOnly: !!t.flashOnly,
        topic: t.topic.trim(),
        subjectId: val("subjectId"),
        cards: t.cards.map((c) => ({ ...c, id: uid() })),
      });
    start(i);
  } catch (e) {
    err(e.message);
  }
}
let draft, idx;
function edit(i = -1, j = -1, flashOnly = false) {
  idx = i;
  draft = structuredClone(
    db.topics[i] || {
      id: uid(),
      created: Date.now(),
      subjectId: preferred(),
      flashOnly,
      topic: "",
      cards: [],
    },
  );
  editor(j);
}
function editor(j = -1) {
  let c = draft.cards[j] || {};
  popup(
    draft.flashOnly
      ? idx < 0
        ? "New flashcard deck"
        : "Edit deck"
      : idx < 0
        ? "New quiz"
        : "Edit quiz",
    subjectField(draft.subjectId) +
      field(
        draft.flashOnly ? "Deck name" : "Quiz name",
        "nameBox",
        draft.topic,
      ) +
      (j < 0 && draft.cards.length
        ? draft.cards
            .map(
              (c, i) =>
                '<div class="row item">' +
                btn("", esc(c.question), "chooseCard(" + i + ")", "bare") +
                icon("trash-2", "Delete card", "removeCard(" + i + ")") +
                "</div>",
            )
            .join("") +
          '<div class="row wrap">' +
          btn("plus", "Add card", "chooseCard(draft.cards.length)") +
          btn(
            "check",
            draft.flashOnly ? "Save deck" : "Save quiz",
            "commit()",
            "primary",
          ) +
          btn(
            "trash-2",
            draft.flashOnly ? "Delete deck" : "Delete quiz",
            "removeTopic()",
            "bare errText",
          ) +
          "</div>"
        : field("Question · Markdown and $math$", "qBox", c.question, true) +
          field("Correct answer", "aBox", c.answer) +
          (draft.flashOnly
            ? ""
            : field(
                "Wrong choices · one per line",
                "wBox",
                c.wrong?.join("\n"),
                true,
              ) + field("Why is it correct?", "whyBox", c.explanation, true)) +
          field("Mnemonic (optional)", "mnBox", c.mnemonic) +
          (draft.flashOnly
            ? ""
            : field("Shared wrong-choice pool (optional)", "poolBox", c.pool)) +
          btn(
            "check",
            draft.flashOnly ? "Save flashcard" : "Save card and quiz",
            "commit(" + Math.max(0, j) + ")",
            "primary",
          )),
  );
}
function chooseCard(j) {
  draft.subjectId = val("subjectId");
  draft.topic = val("nameBox");
  editor(j);
}
function removeCard(j) {
  if (confirm("Remove this card from the draft? Save the quiz to apply.")) {
    draft.cards.splice(j, 1);
    chooseCard(-1);
  }
}
function removeTopic() {
  if (confirm("Delete this quiz and its cards?")) {
    let id = topic()?.id;
    removeRuns(db.topics[idx].id);
    db.topics.splice(idx, 1);
    db.index = Math.max(
      0,
      db.topics.findIndex((t) => t.id === id),
    );
    rebuild();
    save();
    openLibrary("quizzes", scope);
  }
}
function commit(j) {
  draft.subjectId = val("subjectId");
  draft.topic = val("nameBox");
  if (j !== undefined)
    draft.cards[j] = {
      id: uid(),
      ...draft.cards[j],
      question: val("qBox"),
      answer: val("aBox"),
      wrong: draft.flashOnly
        ? []
        : val("wBox")
            .split("\n")
            .map((x) => x.trim())
            .filter(Boolean),
      explanation: draft.flashOnly ? "" : val("whyBox"),
      mnemonic: val("mnBox"),
      pool: draft.flashOnly ? "" : val("poolBox"),
    };
  try {
    validate(draft);
    let i = idx < 0 ? db.topics.length : idx;
    if (j !== undefined || draft.cards.length !== db.topics[i]?.cards.length)
      removeRuns(draft.id);
    db.topics[i] = draft;
    db.index = i;
    mode = 0;
    rebuild();
    save();
    openLibrary("quizzes", draft.subjectId);
  } catch (e) {
    err(e.message);
  }
}
const score = (h) => h.items.filter((x) => x.pick === x.c.answer).length;
let key = "",
  model = "gemini-3.5-flash-lite";
function readKey() {
  return persistAI(db.assistant?.bot, true);
}
function generate(note) {
  popup(
    "Generate a quiz",
    subjectField(note?.subjectId || preferred()) +
      field("Topic", "subject", note?.title) +
      field("Notes or instructions (optional)", "notes", note?.body, true) +
      "<label>Cards<input id=count type=number min=1 max=20 value=5></label>" +
      keyFields() +
      btn("sparkles", "Generate draft", "ai(true)", "primary") +
      "<div id=out></div>",
  );
}
const bots = {
  ChatGPT: "https://chatgpt.com/?q=",
  Gemini: "https://gemini.google.com/app",
  Claude: "https://claude.ai/new?q=",
  "Google AI Mode": "https://www.google.com/search?udm=50&q=",
  DeepSeek: "https://chat.deepseek.com/",
  Qwen: "https://chat.qwen.ai/",
  Grok: "https://grok.com/?q=",
};
const directBot = "Gemini API";
const defaultModel = "gemini-3.5-flash-lite";
function validAssistant(value) {
  if (!value || typeof value !== "object") return null;
  const bot = value.bot;
  const m =
    typeof value.model === "string" && /^gemini-[\w.-]{1,75}$/.test(value.model)
      ? value.model
      : defaultModel;
  return {
    bot:
      typeof bot === "string" && (bot === directBot || Object.hasOwn(bots, bot))
        ? bot
        : "",
    model: m,
  };
}
async function persistAI(bot, requireKey = false) {
  const candidate = val("modelBox") || defaultModel;
  if (!/^gemini-[\w.-]{1,75}$/.test(candidate))
    throw Error("Enter a Gemini model ID such as " + defaultModel + ".");
  const input = $("#api"),
    candidateKey = val("api");
  if (candidateKey) {
    if (input.disabled) throw Error("A key change is in progress.");
    input.disabled = true;
    try {
      await changeCredential(candidateKey);
    } finally {
      input.disabled = false;
    }
  } else if (requireKey && !key && user) await checkingKey;
  if (requireKey && !key) throw Error("Enter your Gemini API key to continue.");
  model = candidate;

  db.assistant = validAssistant({ bot, model });
  save();
}
function assistantPicker(active, settings = false) {
  return (
    '<label>Default assistant<select id=bot onchange="showRoute()">' +
    [...(settings ? [""] : []), ...Object.keys(bots), directBot]
      .map(
        (b) =>
          '<option value="' +
          b +
          '" ' +
          (active === b ? "selected" : "") +
          ">" +
          (b === directBot ? "Gemini API · in Recall" : b || "Ask each time") +
          "</option>",
      )
      .join("") +
    "</select></label><small id=routeInfo></small>"
  );
}
function showRoute() {
  const selected = val("bot"),
    api = selected === directBot;
  $("#routeInfo").textContent = api
    ? "Ask with one click and read answers here. Your prompt goes to Google using your Gemini key."
    : selected
      ? "Ask AI will copy your prompt and open " +
        selected +
        ". Paste if needed. Supported chats can include short prompts in the URL."
      : "Choose a destination each time you ask.";
  if ($("#routeKeys")) $("#routeKeys").hidden = !api;
  if ($("#sendPrompt")) {
    $("#sendPrompt").textContent = api ? "Ask Gemini" : "Copy & open";
    $("#sendPrompt").disabled = !selected;
  }
}
function assistantSettings() {
  popup(
    "AI settings",
    assistantPicker(db.assistant?.bot || "", true) +
      keyFields() +
      '<div class="row between"><small>Keys are excluded from backups.</small>' +
      btn("check", "Save", "saveAssistant()", "primary") +
      "</div>",
  );
  showRoute();
}
async function saveAssistant() {
  const origin = $("#api");
  try {
    await persistAI(val("bot"));
    if (!origin.isConnected) return;
    dlg.close();
  } catch (e) {
    err(e.message);
  }
}
function ask(prompt, title = "Ask AI", mn = false, edit = false) {
  const selected = db.assistant?.bot;
  if (!edit && selected && selected !== directBot)
    return externalBot(prompt, selected);
  const direct = !edit && selected === directBot;
  if (direct) {
    popup(
      title,
      '<div class="row between aiLine"><small>' +
        esc(model) +
        "</small>" +
        btn(
          "sliders-horizontal",
          "AI settings",
          "assistantSettings()",
          "bare",
        ) +
        "</div>" +
        "<details " +
        (key ? "" : "open") +
        "><summary>Edit prompt</summary>" +
        field("Your question", "promptBox", prompt, true) +
        "</details>" +
        keyFields() +
        btn("sparkles", "Ask Gemini", "ai(false," + mn + ")", "primary") +
        "<div id=out aria-live=polite></div>",
    );
    if (key) ai(false, mn);
    return;
  }
  popup(
    title,
    field("Review or edit your prompt", "promptBox", prompt, true) +
      assistantPicker(selected || "ChatGPT") +
      "<div id=routeKeys>" +
      keyFields() +
      '</div><div class="row between askSend"><label class="row"><input type=checkbox id=keepBot ' +
      (!db.assistant ? "checked" : "") +
      '>Use as default</label><button class=primary id=sendPrompt onclick="sendPromptToAI(' +
      mn +
      ')">Copy &amp; open</button></div><div id=out aria-live=polite></div>',
  );
  showRoute();
}
async function sendPromptToAI(mn) {
  try {
    const choice = val("bot"),
      p = val("promptBox");
    if (!choice || !p) return err("Enter a prompt and choose an assistant.");
    if (choice === directBot) {
      const input = $("#api");
      await persistAI($("#keepBot").checked ? choice : db.assistant?.bot, true);
      if (input.isConnected && dlg.open) ai(false, mn);
    } else {
      if ($("#keepBot").checked) {
        db.assistant = validAssistant({ bot: choice, model });
        save();
      }
      externalBot(p, choice);
    }
  } catch (e) {
    err(e.message);
  }
}
async function externalBot(p, bot) {
  if (!Object.hasOwn(bots, bot)) return;
  const base = bots[bot],
    q = encodeURIComponent(p);
  const url =
    base.endsWith("=") && q.length < 5500 ? base + q : base.split("?")[0];
  let copy;
  try {
    copy = navigator.clipboard?.writeText(p);
  } catch {}
  if (dlg.open) dlg.close();
  // Open synchronously inside the original gesture, including on mobile Safari.
  const dest = window.open("about:blank", "_blank");
  if (dest) {
    try {
      dest.opener = null;
      dest.location.replace(url);
    } catch {
      dest.close();
    }
  }
  let copied = false;
  try {
    if (copy) {
      await copy;
      copied = true;
    }
  } catch {}
  if (!copied || !dest || dest.closed) {
    popup(
      copied ? "Prompt copied" : "Your prompt",
      field("Paste this into " + esc(bot), "promptBox", p, true) +
        '<a class="openBot" target="_blank" rel="noopener noreferrer" href="' +
        esc(url) +
        '">Open ' +
        esc(bot) +
        "</a>",
    );
    $("#promptBox").select();
  }
}
function context(r) {
  return {
    question: r.c.question,
    choices: r.opts,
    selected: r.pick ?? "Unanswered",
    correct: r.c.answer,
    explanation: r.c.explanation,
  };
}
function review(i, edit = false) {
  ask(
    "Analyze my quiz. Explain each mistake and skipped question, identify weak concepts, then give me a short revision plan.\n" +
      JSON.stringify(db.history[i].items.map(context), null, 2),
    "Analyze quiz",
    false,
    edit,
  );
}
function askCard(edit = false) {
  ask(
    "Explain this question simply and address my choice if I answered.\n" +
      JSON.stringify(context(cur())),
    "Ask AI",
    false,
    edit,
  );
}
function memoryAid(generateNew = false) {
  let c = cur().c;
  if (c.mnemonic && !generateNew) {
    popup(
      "Mnemonic",
      "<div class=item>" +
        md(c.mnemonic) +
        "</div>" +
        btn("sparkles", "Try another", "memoryAid(true)", "primary"),
    );
    return;
  }
  ask(
    "Give one memorable short mnemonic to recall this answer. Return only the mnemonic.\n" +
      JSON.stringify(context(cur())),
    "Mnemonic",
    true,
  );
}
async function requestGemini(parts, config = {}, signal) {
  if (!key) throw Error("Add your Gemini key in AI settings first.");
  const res = user
    ? await protectedGemini(
        "text",
        { model, body: { contents: [{ parts }], generationConfig: config } },
        signal || AbortSignal.timeout(75000),
      )
    : await fetch(
        "https://generativelanguage.googleapis.com/v1beta/models/" +
          encodeURIComponent(model) +
          ":generateContent",
        {
          method: "POST",
          redirect: "error",
          credentials: "omit",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": key,
          },
          signal: signal || AbortSignal.timeout(75000),
          body: JSON.stringify({
            contents: [{ parts }],
            generationConfig: config,
          }),
        },
      );
  const data = await res.json();
  const s = data.candidates?.[0]?.content?.parts
    ?.filter((x) => !x.thought)
    .map((x) => x.text)
    .join("");
  if (!res.ok || !s)
    throw Error(
      String(
        data.error?.message || "No response from Gemini. Try another prompt.",
      )
        .replaceAll(user ? "__credential__" : key, "…")
        .slice(0, 220),
    );
  return s;
}
async function ai(gen, mn = false) {
  let out = $("#out");
  if (out.dataset.busy) return;
  try {
    out.dataset.busy = "yes";
    await readKey();
    if (!out.isConnected || !dlg.open) return;
    if (
      gen &&
      (!val("subject") || !$("#count").checkValidity() || !val("count"))
    )
      throw Error("Enter a topic and 1–20 cards.");
    let p = gen
      ? "Create " +
        val("count") +
        " unique MCQs on " +
        val("subject") +
        ". Include 3 distinct wrong answers, explanation and mnemonic for each. Markdown and $LaTeX$ allowed. Return JSON only matching this example: " +
        JSON.stringify(example) +
        " Notes: " +
        val("notes")
      : val("promptBox");
    err("");
    out.textContent = "Thinking…";
    if (!p) throw Error("Enter a prompt.");
    const s = await requestGemini(
      [{ text: p }],
      gen ? { responseMimeType: "application/json" } : {},
    );
    if (!out.isConnected || !dlg.open) return;
    if (gen) {
      importer(val("subjectId"));
      $("#jsonBox").value = s;
      $("#jsonBox").style.height = "270px";
      dlg.querySelector("h2").textContent = "Review generated cards";
      return;
    }
    out.innerHTML = "<div class=item>" + md(s) + "</div>";
    if (mn) {
      out.dataset.answer = s;
      out.innerHTML += btn("bookmark", "Save mnemonic", "saveAid()");
      paint();
    }
    dlg.scrollTop = Math.max(0, out.offsetTop - 60);
  } catch (e) {
    if (out.isConnected) {
      out.textContent = "";
      err(e.message);
    }
  } finally {
    delete out.dataset.busy;
  }
}
function saveAid() {
  cur().c.mnemonic = $("#out").dataset.answer;
  save();
  dlg.close();
}
let elapsed = 0,
  paused = false;
function clock() {
  return (
    String(Math.floor(elapsed / 60)).padStart(2, "0") +
    ":" +
    String(elapsed % 60).padStart(2, "0")
  );
}
setInterval(() => {
  if (db && !paused && !document.hidden && !page && !dlg.open && $("#clock")) {
    $("#clock").textContent = (elapsed++, clock());
    if (elapsed % 30 === 0) save();
  }
}, 1000);
function due() {
  return topic().cards.filter((c) => !c.due || c.due <= Date.now());
}
function quick() {
  return (
    '<div class="center quick">' +
    btn(
      paused ? "play" : "pause",
      "<span id=clock>" + clock() + "</span>",
      "toggleTimer()",
      "bare",
      paused ? "Resume timer" : "Pause timer",
    ) +
    btn("volume-2", "Listen", "listen()", "bare") +
    btn("calendar-clock", "Review · " + due().length, "reviewDue()", "bare") +
    "</div>"
  );
}
function reviewDue() {
  if (due().length) start(db.index, 1, true, due());
  else
    popup(
      "All caught up",
      "<p>Next review · " +
        new Date(
          Math.min(...topic().cards.map((c) => c.due)),
        ).toLocaleString() +
        "</p>",
    );
}
function days(c, i) {
  return [
    0,
    1,
    Math.max(2, Math.round((c.days || 1) * 2.4)),
    Math.max(4, Math.round((c.days || 1) * 4)),
  ][i];
}
function schedule(c, i, immediately = true) {
  c.days = Math.min(365, days(c, i));
  c.due = Date.now() + (c.days * 86400000 || 600000);
  if (immediately) save();
}
const grades = ["Again", "Hard", "Good", "Easy"];
const gradeDirections = ["down", "up", "right", "left"];
const directionIcons = ["arrow-down", "arrow-up", "arrow-right", "arrow-left"];
function gradeInterval(card, i) {
  return i ? Math.min(365, days(card, i)) + "d" : "10m";
}
function ratings(revealed = flip, index = pos) {
  if (!mode) return "";
  return (
    '<div class="center ratings ' +
    (revealed ? "shown" : "front") +
    '" role=group aria-label="Review rating">' +
    grades
      .map((a, i) =>
        btn(
          "",
          "<span>" +
            ico(directionIcons[i]) +
            a +
            "</span>" +
            (revealed
              ? "<small>" + gradeInterval(run[index].c, i) + "</small>"
              : ""),
          "navigateSheet(1," + i + ")",
          "grade" + i,
          a,
        ),
      )
      .join("") +
    "</div>"
  );
}
function rateCard(i, flight = null) {
  if (!mode || !cur() || page || dlg.open || !grades[i] || run[0].logged)
    return;
  recordGrade(i, flight);
  next();
}
async function copyFormat(b) {
  let s =
    "Create a study deck for the topic and card count specified below. Output ONE valid JSON object only. No code fences, comments, trailing commas or surrounding prose. Match the exact keys, types and nesting of this example. Replace every example value. Each card must stand alone as a flashcard and as a single-answer MCQ. Use a clear nonempty question, one correct answer, exactly three distinct plausible wrong strings, a concise explanation of why the answer is correct, and a memorable mnemonic. No A/B/C/D labels. Keep pool an empty string unless all wrong answers in the group are interchangeable and incorrect for every card in it. Markdown allowed. Wrap LaTeX in $ or $$ delimiters and escape each backslash as two backslashes in JSON. Escape quotes and newlines. Validate JSON before responding.\n" +
    JSON.stringify(example, null, 2) +
    "\nTopic: " +
    (topic()?.topic || "[topic]") +
    "\nCard count: 10";
  try {
    await navigator.clipboard.writeText(s);
    b.textContent = "Prompt copied ✓";
  } catch {
    popup("Copy prompt", field("Select and copy", "copyText", s, true));
    $("#copyText").select();
  }
}
let player,
  abort,
  cache = new Map();
function stopReader() {
  abort?.abort();
  player?.pause();
  window.speechSynthesis?.cancel();
}
dlg.addEventListener("close", stopReader);
async function listen() {
  let text = Array.from(main.querySelectorAll(".glass .md"))
      .map((x) => {
        let n = x.cloneNode(true);
        n.querySelectorAll(".katex").forEach((k) =>
          k.replaceWith(k.querySelector("annotation")?.textContent || ""),
        );
        return n.textContent;
      })
      .join(". ")
      .trim(),
    words = text.split(/\s+/);
  popup(
    "Listen",
    "<div class=item id=transcript>" +
      words.map((w) => "<span>" + esc(w) + "</span>").join(" ") +
      '</div><div class=row><select aria-label="Voice" id=voice><option>Device voice</option><option>Gemini · Professor</option><option>Gemini · Hinglish</option></select><select id=speed aria-label="Playback speed" style="width:100px"><option>0.8×</option><option selected>1×</option><option>1.25×</option><option>1.5×</option></select></div><button class=primary id=play>Play</button><small>Gemini uses the key in Settings.</small>',
  );
  if (key) $("#voice").selectedIndex = 1;
  let spans = $("#transcript").children,
    b = $("#play"),
    active = -1,
    playing = false,
    started = false;
  function hi(i) {
    if (active === i) return;
    spans[active]?.classList.remove("lit");
    spans[i]?.classList.add("lit");
    const word = spans[i],
      box = $("#transcript");
    if (word && box && box.contains(word)) {
      let r = word.getBoundingClientRect(),
        area = box.getBoundingClientRect();
      if (r.top < area.top || r.bottom > area.bottom)
        box.scrollTop += r.top - area.top - 48;
    }
    active = i;
  }
  function state(p) {
    playing = p;
    b.textContent = p ? "Pause" : started ? "Resume" : "Play";
  }
  function reset() {
    stopReader();
    started = false;
    state(false);
    hi(-1);
    b.disabled = false;
  }
  $("#voice").onchange = $("#speed").onchange = reset;
  b.onclick = async () => {
    let local = $("#voice").selectedIndex === 0,
      speed = parseFloat(val("speed"));
    try {
      err("");
      if (started) {
        if (local) playing ? speechSynthesis.pause() : speechSynthesis.resume();
        else playing ? player.pause() : await player.play();
        state(!playing);
        return;
      }
      if (local) {
        let u = new SpeechSynthesisUtterance(text);
        u.rate = speed;
        u.onboundary = (e) =>
          hi(
            text.slice(0, e.charIndex).trim().split(/\s+/).filter(Boolean)
              .length,
          );
        u.onend = reset;
        u.onerror = (e) => {
          if (
            b.isConnected &&
            e.error !== "canceled" &&
            e.error !== "interrupted"
          ) {
            reset();
            err("Device voice unavailable. Try Gemini.");
          }
        };
        speechSynthesis.speak(u);
      } else {
        if (!key) throw Error("Add a Gemini key in Settings first.");
        abort = new AbortController();
        let signal = abort.signal,
          style = val("voice").split(" · ")[1],
          id = style + text;
        b.disabled = true;
        b.textContent = "Preparing…";
        let lib = await import("./speech.js?v=6"),
          pcm =
            cache.get(id) ||
            (await (async () => {
              const chunks = lib.split(text),
                parts = [];
              for (const [i, chunk] of chunks.entries()) {
                if (signal.aborted) throw Error("Cancelled");
                b.textContent = "Preparing " + (i + 1) + " / " + chunks.length;
                parts.push(
                  await lib.synthesize(
                    chunk.text,
                    { ...lib.defaults, style },
                    user
                      ? (body, signal) =>
                          protectedGemini("speech", { body }, signal)
                      : key,
                    signal,
                  ),
                );
              }
              const pcm = new Uint8Array(
                parts.reduce((n, p) => n + p.length, 0),
              );
              let at = 0;
              for (let part of parts) {
                pcm.set(part, at);
                at += part.length;
              }
              return pcm;
            })());
        if (signal.aborted) return;
        if (cache.size >= 10) cache.delete(cache.keys().next().value);
        cache.set(id, pcm);
        let times = lib.align(
            pcm,
            words.map((word) => ({ word })),
          ).times,
          url = URL.createObjectURL(lib.wav([pcm]));
        signal.addEventListener("abort", () => URL.revokeObjectURL(url));
        player = new Audio(url);
        player.playbackRate = speed;
        player.ontimeupdate = () =>
          hi(times.findLastIndex((t) => t <= player.currentTime));
        player.onended = reset;
        await player.play();
        b.disabled = false;
      }
      started = true;
      state(true);
    } catch (e) {
      if (b.isConnected) {
        reset();
        err(e.message);
      }
    }
  };
}
let lenses = [],
  Glass;
// Optical controls are normalized here and converted to the package's
// displacement (px), RGB split and surface-depth units for each panel.
function glassRecipe(el) {
  const compact = el.matches("nav,.quick"),
    mobile = innerWidth <= 850;
  const o = opticalValues(),
    finish = viewLook().finish;
  const p = {
    blurAmount: o.frost / 260,
    refraction: o.bend / 100,
    chromAberration: o.chroma / 100,
    edgeHighlight: o.edge / 82,
    specular: o.glow / 65,
    fresnel: o.fresnel / 130,
    cornerRadius: parseFloat(getComputedStyle(el).borderRadius),
    zRadius: o.depth * (compact ? 0.72 : 1.1),
    brightness: o.light / 100 + (dark() ? 0.045 : -0.025),
    saturation: o.sat / 100,
    shadowOpacity: o.shadow / 100,
    bevelMode: o.dome ? 0 : 1,
  };
  return {
    radius: p.cornerRadius,
    depth: p.zRadius,
    brightness: p.brightness,
    saturation: p.saturation,
    shadowOpacity: p.shadowOpacity,
    bevelMode: p.bevelMode,
    tintColor:
      getComputedStyle(document.body).getPropertyValue("--pane").trim() ||
      "#fff",
    tint: Math.min(
      0.97,
      Math.max(
        0.08,
        o.tint / 100 +
          (finish === "Tinted"
            ? 0.89
            : dark()
              ? activePhoto()
                ? compact
                  ? 0.46
                  : 0.69
                : compact
                  ? 0.29
                  : 0.43
              : compact
                ? 0.58
                : el.matches("header")
                  ? 0.69
                  : 0.8),
      ),
    ),
    blur: finish === "Frosted" ? 5 + p.blurAmount * 24 : p.blurAmount * 24,
    glow: 0.036,
    edge: p.edgeHighlight,
    scale: p.refraction * (compact ? 48 : mobile ? 55 : 76),
    specAngle: 126,
    chroma: p.chromAberration,
    specular: p.specular,
    fresnel: p.fresnel,
    curvature: 2.65,
  };
}
let webScene;
function syncGlass() {
  if (!db) return;
  if (lite || !Glass) {
    if (lite) document.body.dataset.renderer = "lite";
    if (!phoneLayout.matches) prepareDock();
    return;
  }
  const mobile = innerWidth <= 850,
    body = document.body;
  prepareDock();
  const els = [
    ...document.querySelectorAll(
      mobile
        ? "main .glass,.tools nav"
        : "header,main .glass,.tools nav,.quick",
    ),
  ].filter(
    (e) =>
      !e.classList.contains("shadowFace") &&
      e.offsetHeight > 0 &&
      e.offsetHeight < (webScene ? 8000 : 1600),
  );
  const panels = els.map((e) => {
    const r = (e.closest(".stack") || e).getBoundingClientRect();
    const type = e.matches("header")
      ? "sidebar"
      : e.matches("nav")
        ? "switch"
        : e.matches(".quick")
          ? "dock"
          : "panel";
    return {
      motion: lensMotion.get(e),
      x: Math.round(r.x),
      y: Math.round(r.y),
      w: Math.round(r.width),
      h: Math.round(r.height),
      radius: parseFloat(getComputedStyle(e).borderRadius),
      type,
    };
  });
  const solid = body.classList.contains("plain");
  const wall = activePhoto();
  const cs = getComputedStyle(body);
  const scene = {
    src: solid
      ? ""
      : wall
        ? wallpaperSource(wall)
        : dark()
          ? "twilight.webp"
          : "dawn",
    x: wall ? wall.x / 100 : mobile ? 0.88 : 0.72,
    y: wall ? wall.y / 100 : 0.5,
    shade: wall ? wall.shade / 100 : 0,
    solid: solid ? (dark() ? "#09090b" : "#ffffff") : "",
    photo: !!wall,
    filter: getComputedStyle($("#scene")).filter,
    dark: dark(),
    color: cs.getPropertyValue("--pane").trim() || "#ffffff",
    finish: viewLook().finish || "Clear",
    tuning: opticalValues(),
  };
  const ready = webScene ? webScene(scene, panels) : false;
  if (ready === false)
    for (let i = els.length - 1; i >= 0; i--)
      if (panels[i].h >= 1600) {
        els.splice(i, 1);
        panels.splice(i, 1);
      }
  const use = ready === null ? [] : els;
  const nextRenderer = ready ? "webgl" : ready === null ? "pending" : "svg";
  if (body.dataset.renderer !== nextRenderer) {
    body.dataset.renderer = nextRenderer;
    updateTuner();
  }
  for (const el of document.querySelectorAll(".enhanced"))
    if (!use.includes(el)) el.classList.remove("enhanced");
  for (const el of use) el.classList.add("enhanced");
  if (ready !== false) {
    for (const old of lenses) old.g.destroy();
    lenses = [];
    return;
  }
  const before = lenses.slice();
  lenses = els.map((e, index) => {
    const { x, y, w: width, h: height, type } = panels[index];
    const k = [width, height, mobile].join("-"),
      theme = JSON.stringify(scene),
      bg = [
        scene.src,
        scene.solid,
        scene.shade,
        scene.x,
        scene.y,
        scene.filter,
      ].join("|");
    const i = before.findIndex((l) => l.type === type);
    let g;
    if (i >= 0) {
      const old = before.splice(i, 1)[0];
      g = old.g;
      if (old.bg !== bg) g._cloneBackground();
      if (k !== old.k || old.theme !== theme)
        g.set({ ...glassRecipe(e), width, height });
      g.moveTo(x, y);
    } else {
      g = new Glass({
        background: $("#scene"),
        width,
        height,
        x,
        y,
        zIndex: -2,
        draggable: false,
        ...glassRecipe(e),
      });
      g.glassEl.dataset.surface = type;
    }
    return { e, g, k, theme, type, bg };
  });
  for (const old of before) old.g.destroy();
}
// The specular rim tracks the pointer without touching the shader textures.
let lit,
  glintFrame = 0;
document.addEventListener(
  "pointermove",
  (e) => {
    if (e.pointerType !== "mouse" || dlg.open || lite || reduceMotion.matches)
      return;
    if (glintFrame) return;
    glintFrame = requestAnimationFrame(() => {
      glintFrame = 0;
      const el = e.target.closest?.(".enhanced");
      if (lit !== el) lit?.style.removeProperty("--light");
      lit = el;
      if (!el) return;
      const r = el.getBoundingClientRect();
      el.style.setProperty("--gx", e.clientX - r.left + "px");
      el.style.setProperty("--gy", e.clientY - r.top + "px");
      el.style.setProperty("--light", "1");
    });
  },
  { passive: true },
);
document.documentElement.addEventListener("pointerleave", () =>
  lit?.style.removeProperty("--light"),
);
let glassFrame = 0;
function queueGlass() {
  if (lite) return;
  if (!glassFrame)
    glassFrame = requestAnimationFrame(() => {
      glassFrame = 0;
      syncGlass();
    });
}
const sizeWatch = new ResizeObserver(queueGlass);
function releaseEffects() {
  cancelAnimationFrame(glassFrame);
  glassFrame = 0;
  window.removeEventListener("scroll", queueGlass);
  sizeWatch.disconnect();
  for (const { g } of lenses) g.destroy();
  lenses = [];
  for (const el of document.querySelectorAll(".enhanced"))
    el.classList.remove("enhanced");
  webScene?.dispose?.();
  webScene = null;
  Glass = null;
  document.body.dataset.renderer = "lite";
}
let loadingGlass;
function loadEffects() {
  if (lite || Glass || loadingGlass) return;
  loadingGlass = Promise.all([
    import("./glass.js?v=6"),
    import("./webgl/scene.js?v=6").catch(() => null),
  ])
    .then(([fallback, gpu]) => {
      if (lite) return;
      Glass = fallback.default;
      try {
        webScene = gpu?.createScene(queueGlass);
      } catch {
        webScene = null;
      }
      window.addEventListener("scroll", queueGlass, { passive: true });
      sizeWatch.observe(main);
      syncGlass();
      if (typeof updateTuner === "function") updateTuner();
    })
    .catch(() => {
      quality = "Lite";
      lite = true;
      deviceClasses();
      releaseEffects();
    })
    .finally(() => (loadingGlass = null));
}
window.addEventListener(
  "resize",
  () => {
    if (!lite) queueGlass();
    else if (!phoneLayout.matches && db) prepareDock();
  },
  { passive: true },
);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) queueGlass();
});
if (!lite)
  window.addEventListener("DOMContentLoaded", loadEffects, { once: true });
