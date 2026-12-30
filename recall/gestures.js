// Respect the app's explicit off switch. System reduced motion keeps the
// direct drag, then crossfades instead of throwing the sheet across the screen.
function cardMotionOff() {
  return document.documentElement.classList.contains("quiet");
}
// Keep only the schedule fields needed to restore each rating. A new run
// or an incoming deck revision invalidates the trail, never other edits.
const reviewTrail = [];
function lastReview() {
  const record = reviewTrail.at(-1);
  if (
    !mode ||
    !record ||
    run[record.index] !== record.item ||
    !topic()?.cards.includes(record.item.c)
  )
    return null;
  const card = record.item.c;
  return card.due === record.savedDue && card.days === record.savedDays
    ? record
    : null;
}
function reviewUndoButton(completed = false) {
  const prev = lastReview();
  if (!prev) return "";
  return btn(
    "undo-2",
    completed ? "Undo last rating" : "Undo",
    "undoReview()",
    completed ? "block undoDone" : "undoReview",
    "Undo last rating",
  );
}
function recordGrade(i, flight) {
  const item = cur(),
    card = item.c;
  const before = {};
  for (const field of ["days", "due"])
    if (Object.hasOwn(card, field)) before[field] = card[field];
  const entry = {
    item,
    before,
    index: pos,
    faceUp: flip,
    scroll: window.scrollY,
    dir: gradeDirections[i],
    flight,
  };
  schedule(card, i, false);
  entry.savedDue = card.due;
  entry.savedDays = card.days;
  reviewTrail.push(entry);
  if (reviewTrail.length > 40) reviewTrail.shift();
}
function undoReview() {
  if (page || swipe || (dlg.open && !dlg.querySelector(".undoDone"))) return;
  const prev = lastReview();
  if (!prev) return;
  endRebound();
  const beneath =
    pos !== prev.index && !cardMotionOff()
      ? $(".studyCard")?.cloneNode(true)
      : null;
  if (dlg.open) dlg.close();
  reviewTrail.pop();
  for (const field of ["days", "due"]) {
    if (Object.hasOwn(prev.before, field))
      prev.item.c[field] = prev.before[field];
    else delete prev.item.c[field];
  }
  delete run[0].logged;
  pos = prev.index;
  flip = prev.faceUp;
  save();
  render();
  window.scrollTo({ top: prev.scroll, left: 0, behavior: "instant" });
  const card = $(".studyCard");
  if (!card || cardMotionOff()) return;
  const lift = { card, stack: card.closest(".stack") };
  liftCard(lift);
  if (beneath) attachPeek(lift, beneath);
  const flight = prev.flight || { x: 0, y: 0, angle: 0, stretch: 0 };
  const edge = exitPoint(lift.box, prev.dir, flight.x, flight.y);
  const axis = prev.dir === "down" || prev.dir === "up";
  lift.axis = axis;
  if (lift.soft) {
    lift.reveal = true;
    return animateBack(
      lift,
      [sheetFrame(0, 0, 0, 0, axis, 0), sheetFrame(0, 0, 0, 0, axis, 1)],
      185,
    );
  }
  const frames = [
    sheetFrame(
      edge.x,
      edge.y,
      edge.angle,
      0,
      axis,
      0,
      "cubic-bezier(.28,.05,.55,1)",
    ),
  ];
  const entry = prev.flight || {
    x: edge.x * 0.15,
    y: edge.y * 0.15,
    angle: edge.angle * 0.15,
    stretch: 0.027,
  };
  frames.push(...elasticFrames(entry, axis, 0.39, true));
  animateBack(lift, frames, lite ? 475 : 580);
}

function deckControls() {
  const noun = mode ? "card" : "question";
  return (
    '<div class="deckControls">' +
    btn(
      "chevron-left",
      "",
      "navigateSheet(-1)",
      "round",
      "Previous " + noun,
    ).replace("<button", pos ? "<button" : "<button disabled") +
    '<div class="swipeHandle"><span>' +
    ico("grip-horizontal") +
    "Swipe or drag</span><small>" +
    (pos + 1) +
    " / " +
    run.length +
    "</small></div>" +
    btn(
      "chevron-right",
      "",
      "navigateSheet(1)",
      "round",
      "Next " + noun,
    ).replace(
      "<button",
      pos + 1 < run.length ? "<button" : "<button disabled",
    ) +
    "</div>"
  );
}
function afterView() {
  const deck = $(".stack");
  if (deck) deck.dataset.remaining = Math.min(2, run.length - pos - 1);
  updateDeckCue();
  watchFlashArea();
  document.body.classList.toggle("withTools", !!$(".quick"));
  if (!phoneLayout.matches) prepareDock();
  for (const a of document.querySelectorAll(
    ".sideNav button,#mobileNav button,.tools nav button",
  )) {
    if (a.classList.contains("active")) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  }
  if (deck)
    deck
      .querySelector(".studyCard")
      .setAttribute(
        "aria-label",
        (mode ? "Card " : "Question ") + (pos + 1) + " of " + run.length,
      );
}
// The compact navigation and rating buttons follow the same exit path as a
// swipe. Keep direct next()/rateCard() for the actual commit after animation.
function navigateSheet(step, grade = -1) {
  if (page || dlg.open || swipe || !run.length || (step < 0 && !pos)) return;
  if (!phoneLayout.matches || cardMotionOff()) {
    if (grade >= 0) rateCard(grade);
    else if (step === 1) next();
    else moveCard(-1);
    return;
  }
  endRebound();
  const card = $(".studyCard");
  const dir =
    grade >= 0 ? gradeDirections[grade] : step === 1 ? "left" : "right";
  const s = (swipe = {
    card,
    stack: card.closest(".stack"),
    mode,
    origin: cur(),
    active: true,
    control: true,
    kind: "touch",
    tx: 0,
    ty: 0,
    angle: 0,
    stretch: 0,
    axis: dir === "up" || dir === "down",
  });
  liftCard(s);
  makePeek(s, step);
  paint();
  fling(s, { step, dir, grade, ready: true });
}
function moveCard(delta) {
  if (
    page ||
    dlg.open ||
    !run.length ||
    pos + delta < 0 ||
    pos + delta >= run.length
  )
    return;
  if (delta > 0) next();
  else {
    pos--;
    flip = false;
    save();
    render();
    window.scrollTo(0, 0);
  }
  if (delta < 0 && !swipeAdvance) arriveCard(delta);
}
// On both phone and desktop the flashcard itself is a four-way rating pad. When an
// explanation is long, leave it scrollable and keep the handle four-way.
let swipe = null,
  swipeAdvance = false,
  blockTapUntil = 0;
const flashResize = new ResizeObserver(fitFlash);
function fitFlash() {
  const area = main.querySelector(".stack > .studyCard .flash");
  if (!area) {
    main.querySelector(".studyCard")?.classList.remove("swipeFace");
    return;
  }
  const scrollable =
    area.offsetHeight > innerHeight * 0.52 ||
    [...area.querySelectorAll("pre,table,.katex-display")].some(
      (el) => el.scrollWidth > el.clientWidth + 1,
    );
  area.classList.toggle("gradePad", !scrollable);
  area
    .closest(".studyCard")
    .classList.toggle(
      "swipeFace",
      !scrollable && document.documentElement.scrollHeight <= innerHeight + 2,
    );
  const cue = $(".swipeHandle span");
  if (cue)
    cue.lastChild.textContent = scrollable
      ? "Swipe here to rate"
      : phoneLayout.matches
        ? "Swipe to rate"
        : "Swipe or drag to rate";
}
function watchFlashArea() {
  flashResize.disconnect();
  const area = main.querySelector(".flash");
  if (area) flashResize.observe(area);
  fitFlash();
}
function updateDeckCue() {
  const handle = $(".swipeHandle");
  if (!handle) return;
  const ahead =
    pos === run.length - 1
      ? "Results"
      : cur()?.pick === undefined
        ? "Skip"
        : "Next";
  const cue = handle.querySelector("span");
  handle.classList.toggle("gradePad", !!mode);
  const firstCue = {
    Skip: "Swipe to skip",
    Next: "Swipe for next",
    Results: "Swipe for results",
  };
  cue.innerHTML = mode
    ? ico("move") + "Swipe to rate"
    : ico("arrow-left") +
      (pos
        ? ahead + '<i class="cueDot"></i>Back' + ico("arrow-right")
        : firstCue[ahead]);
  handle.title = mode
    ? "Left for Easy, right for Good, up for Hard, down for Again"
    : firstCue[ahead].replace("Swipe", "Swipe left") +
      (pos ? ", right to go back" : "");
  paint();
}
phoneLayout.addEventListener("change", () => {
  cancelSwipe();
  updateDeckCue();
  fitFlash();
});
window.addEventListener("resize", fitFlash, { passive: true });
function actionFor(s, dir) {
  if (s.grade) {
    const grade = gradeDirections.indexOf(dir);
    return {
      step: 1,
      grade,
      label: grades[grade] + " · " + gradeInterval(s.origin.c, grade),
      icon: directionIcons[grade],
    };
  }
  const step = dir === "left" ? 1 : -1;
  const end = pos === run.length - 1;
  if (step < 0 && !pos) return null;
  return {
    step,
    grade: -1,
    label:
      step < 0
        ? "Previous"
        : end
          ? "Results"
          : !mode && s.origin.pick === undefined
            ? "Skip"
            : "Next",
    icon: step < 0 ? "arrow-right" : "arrow-left",
  };
}
function intent(s, dx, dy, dt) {
  const ax = Math.abs(dx),
    ay = Math.abs(dy),
    vertical = ay > ax;
  if ((vertical && !s.vertical) || Math.max(ax, ay) < 1.24 * Math.min(ax, ay))
    return null;
  const dir = vertical ? (dy < 0 ? "up" : "down") : dx < 0 ? "left" : "right";
  const action = actionFor(s, dir);
  if (!action) return null;
  const dist = vertical ? ay : ax,
    limit = Math.min(
      98,
      (vertical ? Math.min(s.box.height, innerHeight) : s.box.width) * 0.21,
    );
  return {
    ...action,
    dir,
    vertical,
    ready: dist >= Math.max(58, limit) || (dist > 45 && dt < 255),
  };
}
function makePeek(s, step) {
  if (s.target === step) return;
  s.peek?.remove();
  s.peek = null;
  s.target = step;
  if (!step || cardMotionOff() || !run[pos + step]) return;
  // Inert preview only. Don't select, grade, or advance until pointer release.
  const template = document.createElement("template");
  template.innerHTML = study(pos + step, false);
  const nextFace = template.content.querySelector(".studyCard");
  attachPeek(s, nextFace);
}
function attachPeek(s, nextFace) {
  nextFace.classList.add("shadowFace");
  for (const el of nextFace.querySelectorAll("[onclick]"))
    el.removeAttribute("onclick");
  s.peek = document.createElement("div");
  s.peek.className = "nextSheet";
  s.peek.inert = true;
  s.peek.setAttribute("aria-hidden", "true");
  s.peek.append(nextFace);
  s.stack.append(s.peek);
}
function engageSwipe(s) {
  s.active = true;
  liftCard(s);
  if (!s.trackpad && !s.native) {
    try {
      s.card.setPointerCapture(s.id);
    } catch {
      /* A fast flick can finish before an initial move. */
    }
  }
  s.cue = document.createElement("div");
  s.cue.className = "swipeCue";
  s.cue.setAttribute("aria-hidden", "true");
  s.cue.style.top =
    Math.max(64, Math.min(s.box.top + 18, innerHeight - 155)) + "px";
  s.cue.style.left = s.box.left + s.box.width / 2 + "px";
  document.body.append(s.cue);
}
function liftCard(s) {
  s.soft = reducedByOS.matches && onDevice("allowCardMotion") !== "yes";
  s.card._arrival?.cancel();
  s.box = s.card.getBoundingClientRect();
  s.stack.style.height = s.box.height + "px";
  s.stack.classList.add("dragging");
  Object.assign(s.card.style, {
    position: "fixed",
    top: s.box.top + "px",
    left: s.box.left + "px",
    width: s.box.width + "px",
    height: s.box.height + "px",
  });
}
function placeCard(s) {
  s.peek?.remove();
  s.stack.classList.remove("dragging", "returning");
  s.stack.style.removeProperty("height");
  for (const attr of [
    "width",
    "height",
    "left",
    "top",
    "position",
    "transform",
    "opacity",
  ])
    s.card.style.removeProperty(attr);
}
function transformCard(x, y, r, strain = 0, vertical = false) {
  const along = 1 + strain,
    across = 1 / Math.sqrt(along);
  return (
    "translate3d(" +
    x +
    "px," +
    y +
    "px,0) rotate(" +
    r +
    "deg) scale(" +
    (vertical ? across : along) +
    "," +
    (vertical ? along : across) +
    ")"
  );
}
function exitPoint(box, dir, dx, dy) {
  const vertical = dir === "up" || dir === "down";
  const sign = dir === "up" || dir === "left" ? -1 : 1;
  let x = dx * 1.4,
    y = dy * 1.4;
  if (vertical)
    y =
      (sign < 0 ? -box.bottom : innerHeight - box.top) +
      sign * (box.width * 0.2 + 45);
  else
    x =
      (sign < 0 ? -box.right : innerWidth - box.left) +
      sign * (box.height * 0.21 + 45);
  return { x, y, angle: sign * (vertical ? 7 : 17) };
}
// Motion samples are generated just once. A faster, separate spring controls
// the amount of stretch, so the card compresses as it returns to center.
const returnCurve = springPath(42, 312, 16);
const shapeCurve = springPath(42, 480, 14);
const undoCurve = springPath(42, 315, 22);
// Keep the pose with every transform so touch devices can draw a whole
// release even if layout work took longer than the first animation frame.
function sheetFrame(x, y, r, stretch, vertical, offset, easing = "linear") {
  return {
    offset,
    easing,
    transform: transformCard(x, y, r, stretch, vertical),
    pose: [x, y, r, stretch],
  };
}
function playSheet(s, frames, timing, vertical) {
  if (!s.soft && !phoneLayout.matches && s.kind !== "touch" && s.card.animate) {
    return s.card.animate(
      frames.map(({ pose, ...keyframe }) => keyframe),
      timing,
    );
  }
  // One compositor transform per paint. Start the clock on the first paint,
  // rather than when the finger lifts on a busy phone. No idle frame loop.
  let id,
    previous,
    t = 0,
    segment = 0;
  const player = {
    cancel() {
      cancelAnimationFrame(id);
    },
  };
  const tick = (now) => {
    // An Android browser can pause between paints while the next sheet is
    // rendered. Never consume the whole fling, or the first spring peak,
    // in that single frame. At normal frame rates timing is unchanged.
    const delta = (now - (previous ?? now)) / timing.duration;
    previous = now;
    const maxStep = s.soft ? 0.25 : t < 0.3 ? 0.15 : 0.35;
    t = Math.min(1, t + Math.max(0, Math.min(maxStep, delta)));
    while (segment < frames.length - 2 && frames[segment + 1].offset < t)
      segment++;
    const a = frames[segment],
      b = frames[segment + 1];
    let u = (t - a.offset) / (b.offset - a.offset);
    if (timing.easing !== "linear") u = 1 - Math.pow(1 - u, 1.8);
    else if (a.easing !== "linear") u = u * u * (3 - 2 * u);
    const [x, y, angle, stretch] = a.pose.map(
      (v, i) => v + (b.pose[i] - v) * u,
    );
    s.card.style.transform = transformCard(x, y, angle, stretch, vertical);
    if (s.soft && (s.reveal || s.action))
      s.card.style.opacity = s.reveal ? t : 1 - t;
    if (t < 1) id = requestAnimationFrame(tick);
    else player.onfinish?.();
  };
  if (s.reveal) s.card.style.opacity = "0";
  s.card.style.transform = frames[0].transform;
  id = requestAnimationFrame(tick);
  return player;
}
function elasticFrames(entry, vertical, start = 0, undo = false) {
  const path = undo ? undoCurve : returnCurve,
    frames = [];
  for (let i = 0; i < path.length; i += lite ? 2 : 1) {
    const k = 1 - path[i],
      shape = entry.stretch * (1 - shapeCurve[i]);
    frames.push(
      sheetFrame(
        entry.x * k,
        entry.y * k,
        entry.angle * k,
        shape,
        vertical,
        start + ((1 - start) * i) / (path.length - 1),
      ),
    );
  }
  return frames;
}
function liftedState(s) {
  return {
    x: s.tx || 0,
    y: s.ty || 0,
    angle: s.angle || 0,
    stretch: s.stretch || 0,
  };
}
let rebound = null;
function endRebound() {
  const held = rebound;
  if (!held) return;
  rebound = null;
  held.animation?.cancel();
  placeCard(held);
}
function animateBack(s, frames, duration) {
  s.stack.classList.add("returning");
  rebound = s;
  if (!s.soft && s.peek?.animate)
    s.peek.animate(
      [
        { transform: s.peek.style.transform || "none" },
        { transform: "translateY(12px) scale(.94) rotate(-1.25deg)" },
      ],
      { duration: duration * 0.7, easing: "ease-out", fill: "forwards" },
    );
  s.animation = playSheet(s, frames, { duration, easing: "linear" }, s.axis);
  const done = () => {
    if (rebound === s) endRebound();
  };
  s.animation.onfinish = done;
  s.animation.oncancel = done;
}
function dragTo(s, ev) {
  const dx = ev.clientX - s.x,
    dy = ev.clientY - s.y;
  const a = intent(s, dx, dy, ev.timeStamp - s.start);
  if (s.lastTime && ev.timeStamp > s.lastTime && ev.type !== "pointerup") {
    const speed =
      Math.hypot(dx - s.lastX, dy - s.lastY) /
      Math.max(1, ev.timeStamp - s.lastTime);
    s.speed = 0.55 * (s.speed || 0) + 0.45 * Math.min(2.4, speed);
  }
  if (ev.type !== "pointerup") {
    s.lastTime = ev.timeStamp;
    s.lastX = dx;
    s.lastY = dy;
  }
  if (s.direction !== a?.dir) {
    s.direction = a?.dir;
    makePeek(s, a?.step);
    if (a) {
      s.cue.innerHTML = ico(a.icon) + a.label;
      s.cue.dataset.grade = a.grade;
      paint();
    }
  }
  s.cue.hidden = !a;
  s.cue.classList.toggle("ready", !!a?.ready);
  if (s.soft || cardMotionOff()) {
    // Follow the finger without tilt, stretch or independent movement.
    s.tx = dx * (a ? 1 : 0.24);
    s.ty = dy * (s.vertical ? 1 : 0.16);
    s.axis = a?.vertical || false;
    s.card.style.transform = transformCard(s.tx, s.ty, 0);
    return a;
  }
  const vertical = a?.vertical ?? (s.vertical && Math.abs(dy) > Math.abs(dx));
  const drag = vertical ? dy : dx;
  const extent = vertical ? Math.min(innerHeight, s.box.height) : s.box.width;
  const limit = Math.max(105, extent * 0.82);
  const offset =
    Math.sign(drag) *
    limit *
    Math.tanh(drag === 0 ? 0 : (Math.abs(drag) * (a?.dir ? 1 : 0.35)) / limit);
  s.tx = vertical ? dx * 0.24 : offset;
  s.ty = vertical ? offset : dy * 0.24;
  s.angle = Math.max(
    -14,
    Math.min(14, (s.tx / s.box.width) * 16 + (vertical ? offset * 0.009 : 0)),
  );
  s.axis = vertical;
  s.stretch = Math.min(0.055, (Math.abs(drag) / Math.max(240, extent)) * 0.27);
  s.card.style.transform = transformCard(
    s.tx,
    s.ty,
    s.angle,
    s.stretch,
    vertical,
  );
  if (s.peek) {
    const p = Math.max(
      0,
      1 - Math.abs(offset) / Math.min(205, s.box.width * 0.55),
    );
    s.peek.style.transform =
      "translate3d(0," +
      p * 11 +
      "px,0) rotate(" +
      p * -1.2 +
      "deg) scale(" +
      (1 - p * 0.055) +
      ")";
  }
  return a;
}
function finishSwipe(s, action, immediate = false) {
  if (swipe !== s) return;
  swipe = null;
  if (!s.active) return;
  if (s.animation) {
    s.animation.oncancel = null;
    s.animation.cancel();
  }
  s.cue?.remove();
  if (
    !s.trackpad &&
    !s.native &&
    !s.control &&
    s.card.hasPointerCapture?.(s.id)
  )
    s.card.releasePointerCapture(s.id);
  const same =
    s.card.isConnected &&
    s.origin === cur() &&
    !page &&
    !dlg.open &&
    mode === s.mode;
  if (!action && same && !immediate && !cardMotionOff() && !document.hidden) {
    if (s.soft)
      animateBack(
        s,
        [
          sheetFrame(s.tx || 0, s.ty || 0, 0, 0, s.axis, 0),
          sheetFrame(0, 0, 0, 0, s.axis, 1),
        ],
        155,
      );
    else
      animateBack(s, elasticFrames(liftedState(s), s.axis), lite ? 525 : 570);
    return;
  }
  placeCard(s);
  if (!action || !same) return;
  swipeAdvance = true;
  try {
    if (action.grade >= 0)
      rateCard(action.grade, s.control ? null : liftedState(s));
    else if (action.step > 0) next();
    else moveCard(-1);
  } finally {
    swipeAdvance = false;
  }
  if (!page && !dlg.open) {
    const card = $(".studyCard");
    if (lite) springSurface(card, 0, 4, -0.3, 0.987);
    else wave(card);
    springSurface($(".underCards"), 0, 6, 0.65, 0.986);
  }
}
function cancelSwipe(immediate = false) {
  if (swipe) finishSwipe(swipe, null, immediate);
}
function fling(s, a) {
  if (!a?.ready) return cancelSwipe();
  if (cardMotionOff()) return finishSwipe(s, a);
  // Carry the actual lifted sheet entirely outside the viewport. A separate
  // inert copy of the next face underneath it settles into the same bounds.
  const { x, y, angle } = s.soft
    ? { x: s.tx, y: s.ty, angle: 0 }
    : exitPoint(s.box, a.dir, s.tx, s.ty);
  const duration =
    s.kind === "touch" || phoneLayout.matches
      ? Math.round(350 - Math.min(70, (s.speed || 0) * 35))
      : Math.round((lite ? 255 : 285) - Math.min(90, (s.speed || 0) * 50));

  const timing = {
    duration: s.soft ? 190 : duration,
    easing: "cubic-bezier(.22,.54,.48,1)",
    fill: "forwards",
  };
  const start = liftedState(s);
  s.animation = playSheet(
    s,
    [
      sheetFrame(start.x, start.y, start.angle, start.stretch, s.axis, 0),
      sheetFrame(x, y, angle, 0, s.axis, 1),
    ],
    timing,
    s.axis,
  );
  if (!s.soft && s.peek?.animate)
    s.peek.animate(
      [
        { transform: s.peek.style.transform || "translateY(10px) scale(.95)" },
        { transform: "none" },
      ],
      timing,
    );
  s.action = a;
  s.animation.onfinish = () => finishSwipe(s, a);
  s.animation.oncancel = () => finishSwipe(s, null);
}
// A finger may produce both Pointer Events and Touch Events. Promote a
// pending pointer to its native touch stream before the browser can cancel
// the pointer for panning. Mouse, pen and pointer-only devices use the same
// motion path. Only a claimed card drag blocks the browser's own scrolling.
function beginContact(target, point, time, kind, native = false) {
  if (dlg.open || page || !run.length) return;
  if (swipe?.animation) return;
  if (swipe) {
    if (swipe.native && !native) return;
    if (!swipe.trackpad && !(native && swipe.kind === "touch" && !swipe.active))
      return;
    cancelSwipe(true);
  }
  endRebound();
  blockTapUntil = 0;
  const el = target.closest ? target : target.parentElement;
  if (
    !el?.closest(".studyCard,.swipeHandle") ||
    el.closest(
      "button:not(.answer),a,input,textarea,select,.ratings,.foot,.nextSheet",
    )
  )
    return;
  const scrollBox =
    el.closest("pre,table,.katex-display") || el.closest(".md p");
  if (scrollBox && scrollBox.scrollWidth > scrollBox.clientWidth + 1) return;
  if (
    kind === "touch" &&
    (point.clientX < 14 || point.clientX > innerWidth - 14)
  )
    return;
  const card = $(".studyCard");
  swipe = {
    card,
    stack: card.closest(".stack"),
    mode,
    grade: !!mode,
    vertical:
      !!mode && (kind === "mouse" || !!el.closest(".gradePad,.swipeFace")),
    origin: cur(),
    kind,
    native,
    id: native ? point.identifier : point.pointerId,
    start: time,
    x: point.clientX,
    y: point.clientY,
    active: false,
  };
}
function trackContact(s, point, event, up = false) {
  if (!s.card.isConnected || s.origin !== cur() || page || dlg.open)
    return cancelSwipe(true);
  const dx = point.clientX - s.x,
    dy = point.clientY - s.y;
  const ax = Math.abs(dx),
    ay = Math.abs(dy);
  if (!s.active) {
    const distance = Math.max(ax, ay);
    if (distance < (s.kind === "touch" ? 6 : 10)) {
      if (up) cancelSwipe();
      return;
    }
    if (!s.vertical && ay > ax * 1.08) {
      blockTapUntil = performance.now() + 420;
      return cancelSwipe();
    }
    // Wait for direction to settle before locking a diagonal movement.
    if (!up && Math.max(ax, ay) < Math.min(ax, ay) * 1.18) return;
    if (s.native && event.cancelable) event.preventDefault();
    engageSwipe(s);
  } else if (s.native && event.cancelable) event.preventDefault();
  const release = dragTo(s, {
    clientX: point.clientX,
    clientY: point.clientY,
    timeStamp: event.timeStamp,
    type: up ? "pointerup" : "pointermove",
  });
  if (up) {
    blockTapUntil = performance.now() + 450;
    fling(s, release);
  }
}
function cancelContact() {
  if (!swipe || swipe.animation || swipe.trackpad) return;
  if (swipe.active) blockTapUntil = performance.now() + 450;
  cancelSwipe();
}
main.addEventListener(
  "pointerdown",
  (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    beginContact(e.target, e, e.timeStamp, e.pointerType);
  },
  { passive: true },
);
for (const type of ["pointermove", "pointerup", "pointercancel"]) {
  window.addEventListener(
    type,
    (e) => {
      const s = swipe;
      if (!s || s.animation || s.native || s.trackpad || s.id !== e.pointerId)
        return;
      if (type === "pointercancel") return cancelContact();
      trackContact(s, e, e, type === "pointerup");
    },
    { passive: true },
  );
}
main.addEventListener(
  "touchstart",
  (e) => {
    if (e.touches.length !== 1) return cancelContact();
    beginContact(e.target, e.touches[0], e.timeStamp, "touch", true);
  },
  { capture: true, passive: true },
);
function touchContact(e) {
  const s = swipe;
  if (!s?.native || s.animation) return;
  if (e.touches.length > 1 || e.type === "touchcancel") return cancelContact();
  const up = e.type === "touchend";
  const points = up ? e.changedTouches : e.touches;
  for (let i = 0; i < points.length; i++) {
    const point = points[i];
    if (point.identifier === s.id) return trackContact(s, point, e, up);
  }
  if (up && !e.touches.length) cancelContact();
}
main.addEventListener("touchmove", touchContact, {
  capture: true,
  passive: false,
});
main.addEventListener("touchend", touchContact, {
  capture: true,
  passive: false,
});
main.addEventListener("touchcancel", touchContact, {
  capture: true,
  passive: true,
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) endRebound();
  if (document.hidden && swipe) finishSwipe(swipe, swipe.action || null);
});
window.addEventListener("blur", cancelContact);
main.addEventListener(
  "click",
  (e) => {
    if (
      (swipe?.active || (e.detail > 0 && performance.now() < blockTapUntil)) &&
      e.target.closest(".stack,.deckControls")
    ) {
      blockTapUntil = 0;
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  },
  true,
);
// Precision touchpads generate a train of pixel deltas. Group each gesture
// and its inertial tail into a single swipe, without a mouse button. Ordinary
// mouse wheel ticks and vertical page scrolling remain browser controls.
let wheelUntil = 0,
  wheelJob;
function stopWheel() {
  clearTimeout(wheelJob);
  const s = swipe;
  if (!s?.trackpad || s.animation) return;
  if (!s.active) {
    swipe = null;
    return;
  }
  if (s.ticks >= 2 && s.candidate?.ready) {
    wheelUntil = performance.now() + 260;
    fling(s, s.candidate);
  } else cancelSwipe();
}
main.addEventListener(
  "wheel",
  (e) => {
    if (
      e.ctrlKey ||
      e.metaKey ||
      e.altKey ||
      e.shiftKey ||
      e.deltaMode !== 0 ||
      dlg.open ||
      page ||
      !run.length
    )
      return;
    const now = performance.now();
    if (now < wheelUntil) {
      wheelUntil = now + 180;
      if (e.cancelable && Math.abs(e.deltaX) > Math.abs(e.deltaY))
        e.preventDefault();
      return;
    }
    if (swipe && (!swipe.trackpad || swipe.animation)) return;
    const handle = e.target.closest(".swipeHandle");
    const horizontal = Math.abs(e.deltaX) > Math.abs(e.deltaY);
    if (!swipe) {
      if (!handle && !e.target.closest(".studyCard")) return;
      if (
        e.target.closest(
          "input,select,textarea,pre,table,.katex-display,.ratings,.foot,button:not(.answer)",
        )
      )
        return;
      const scrollRoom =
        document.documentElement.scrollHeight > innerHeight + 2;
      if (
        !horizontal &&
        (!mode || (!handle && (scrollRoom || !e.target.closest(".flash"))))
      )
        return;
      if (
        !horizontal &&
        (Math.abs(e.deltaY) >= 75 ||
          (!e.deltaX && Number.isInteger(e.deltaY) && Math.abs(e.deltaY) >= 40))
      )
        return;
      endRebound();
      const card = $(".studyCard");
      swipe = {
        card,
        stack: card.closest(".stack"),
        origin: cur(),
        trackpad: true,
        mode,
        grade: !!mode,
        vertical: !!mode && !horizontal,
        start: e.timeStamp,
        x: 0,
        y: 0,
        sumX: 0,
        sumY: 0,
        ticks: 0,
      };
    }
    const s = swipe;
    if (e.cancelable) e.preventDefault();
    clearTimeout(wheelJob);
    wheelJob = setTimeout(stopWheel, 105);
    s.sumX -= e.deltaX * 0.82;
    s.sumY -= e.deltaY * 0.82;
    s.ticks++;
    if (!s.active) {
      if (s.ticks < 2 || Math.max(Math.abs(s.sumX), Math.abs(s.sumY)) < 10)
        return;
      engageSwipe(s);
    }
    s.candidate = dragTo(s, {
      clientX: s.sumX,
      clientY: s.sumY,
      timeStamp: e.timeStamp,
      type: "wheel",
    });
    if (
      s.candidate?.ready &&
      Math.max(Math.abs(s.sumX), Math.abs(s.sumY)) >= 108
    )
      stopWheel();
  },
  { passive: false },
);

function toggleRail() {
  const folded = document.body.classList.toggle("folded");
  onDevice("folded", folded ? "yes" : "no");
  updateRail();
  queueGlass();
}
function updateRail() {
  const fold = document.body.classList.contains("folded"),
    b = $("#railToggle");
  if (!b) return;
  b.title = fold ? "Expand sidebar" : "Collapse sidebar";
  b.setAttribute("aria-label", b.title);
  b.setAttribute("aria-expanded", !fold);
}
document.body.classList.toggle("folded", onDevice("folded") === "yes");
let lastListY = 0,
  backPage = 1;
// Keep focused inputs above the phone keyboard. A modal has its own scrolling
// surface, so the document doesn't move underneath it.
function fitScreen() {
  const v = window.visualViewport;
  if (!v || !phoneLayout.matches) return;
  const open = innerHeight - v.height > 115 && v.scale <= 1.05;
  document.documentElement.classList.toggle("typing", open);
  document.documentElement.style.setProperty(
    "--usable",
    Math.round(v.height) + "px",
  );
  document.documentElement.style.setProperty(
    "--viewY",
    Math.round(v.offsetTop) + "px",
  );
  if (
    open &&
    dlg.open &&
    dlg.contains(document.activeElement) &&
    document.activeElement.matches("input,textarea")
  ) {
    const el = document.activeElement;
    requestAnimationFrame(() => {
      if (document.activeElement === el)
        el.scrollIntoView({ block: "nearest" });
    });
  }
}
if (window.visualViewport) {
  visualViewport.addEventListener("resize", fitScreen, { passive: true });
  phoneLayout.addEventListener("change", fitScreen);
  fitScreen();
}
dlg.addEventListener("click", (e) => {
  if (e.target !== dlg) return;
  const r = dlg.getBoundingClientRect();
  if (
    e.clientX < r.left ||
    e.clientX > r.right ||
    e.clientY < r.top ||
    e.clientY > r.bottom
  ) {
    if (!dlg.querySelector("input,textarea") || lookDraft) dlg.close();
  }
});
