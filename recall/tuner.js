// A live, disposable appearance draft keeps the library and Supabase free of
// intermediate slider values. Only Apply commits a complete set of changes.
let lookDraft = null,
  previousQuality = "",
  tuneFrame = 0;
const knobs = {
  tint: ["Tint", -22, 22, 0, "%"],
  radius: ["Corners", 12, 42, 30, " px"],
  shadow: ["Shadow", 0, 50, 20, "%"],
  edge: ["Edge light", 0, 85, 36, "%"],
  frost: ["Frost", 0, 100, 12, "%"],
  bend: ["Refraction", 0, 150, 98, "%"],
  chroma: ["Chroma", 0, 100, 75, "%"],
  glow: ["Specular light", 0, 100, 44, "%"],
  fresnel: ["Reflection", 0, 175, 120, "%"],
  depth: ["Bevel depth", 5, 36, 19, " px"],
  light: ["Brightness", -30, 30, 0, "%"],
  sat: ["Saturation", -70, 80, 15, "%"],
};
function cleanTuning(raw) {
  const values = {};
  for (const [k, [, min, max, def]] of Object.entries(knobs)) {
    const v = raw?.[k];
    values[k] = Number.isFinite(v)
      ? Math.min(max, Math.max(min, Math.round(v)))
      : def;
  }
  values.dome = raw?.dome === true;
  values.motion = raw?.motion !== false;
  return values;
}
function viewLook() {
  return lookDraft || db;
}
function opticalValues() {
  const look = viewLook();
  return cleanTuning(look?.tuning);
}
function applyTuning() {
  const o = opticalValues(),
    s = document.body.style;
  s.setProperty("--corners", o.radius + "px");
  s.setProperty("--edgeWeight", o.edge / 100);
  s.setProperty("--shadowWeight", o.shadow / 100);
  s.setProperty("--tintWeight", o.tint + "%");
  document.documentElement.classList.toggle("quiet", !o.motion);
}
function tunerSliders(keys) {
  return keys
    .map((k) => {
      const [title, min, max, , unit] = knobs[k],
        v = lookDraft.tuning[k];
      return (
        '<label class="dial"><span>' +
        title +
        "</span><output id=read" +
        k +
        ">" +
        v +
        unit +
        '</output><input type=range aria-label="' +
        title +
        '" min="' +
        min +
        '" max="' +
        max +
        '" id="set' +
        k +
        '" value="' +
        v +
        '" oninput="tuneValue(this)"></label>'
      );
    })
    .join("");
}
function tuneValue(b) {
  const k = b.id.slice(3);
  if (k === "motion" || k === "dome") lookDraft.tuning[k] = b.checked;
  else {
    const n = Number(b.value);
    lookDraft.tuning[k] = n;
    $("#read" + k).textContent = n + knobs[k][4];
  }
  applyTuning();
  if (tuneFrame) return;
  tuneFrame = requestAnimationFrame(() => {
    tuneFrame = 0;
    if (lookDraft && !lite) syncGlass();
  });
}
function segmented(labels, action, cls, active, icons = []) {
  return (
    '<div class="wallTabs ' +
    cls +
    '">' +
    labels
      .map((label, i) =>
        btn(
          icons[i] || "",
          label,
          action + "(" + i + ")",
          i === active ? "active" : "bare",
        ),
      )
      .join("") +
    "</div>"
  );
}
function selectPart(name, i) {
  document.querySelectorAll("." + name + " button").forEach((b, n) => {
    b.classList.toggle("active", i === n);
    b.classList.toggle("bare", n !== i);
    b.setAttribute("aria-pressed", i === n);
  });
}
function chooseQuality(i) {
  const old = $(".qualityChoices .active")?.getBoundingClientRect();
  changeRendering(qualityLevels[i]);
  liquidSelection($(".qualityChoices .active"), old);
}
function updateTuner() {
  if (!lookDraft || !$("#rendererLabel")) return;
  selectPart("qualityChoices", qualityLevels.indexOf(quality));
  const current = document.body.dataset.renderer;
  $("#rendererLabel").textContent = lite
    ? "Lite"
    : current === "webgl"
      ? "WebGL"
      : current === "svg"
        ? "Standard"
        : "Loading…";
  $("#gpuOptions").hidden = lite;
  $("#qualityInfo").textContent = lite
    ? "Lite keeps the tint and rounded edges without live refraction. Choose Full for optical controls."
    : current === "svg"
      ? "This browser uses the SVG fallback."
      : "Glass follows the background as you move.";
}
function updateLooks() {
  if (!lookDraft) return;
  selectPart("finishes", finishes.indexOf(lookDraft.finish));
  const buttons = document.querySelectorAll(".themePicks button");
  buttons.forEach((b) =>
    b.setAttribute(
      "aria-pressed",
      String(b.title === (activePhoto() ? "My photo" : lookDraft.theme)),
    ),
  );
  if (draftWall && $(".sw-1"))
    $(".sw-1").style.backgroundImage =
      'url("' + (draftWall.image || wallpaperSource(draftWall)) + '")';
  updateTuner();
}
function chooseTheme(i) {
  if (i === -1 && !draftWall) return tuneTab(2);
  if (i >= 0) lookDraft.theme = palettes[i];
  lookDraft.photoOff = i !== -1;
  applyPalette();
  updateLooks();
}
function chooseFinish(i) {
  const old = $(".finishes .active")?.getBoundingClientRect();
  lookDraft.finish = finishes[i];
  applyPalette();
  updateLooks();
  liquidSelection($(".finishes .active"), old);
}
function tuneTab(i) {
  const prev = $(".lookPages .active");
  const from = prev?.getBoundingClientRect();
  const before = Array.from(
    document.querySelectorAll(".lookPages button"),
  ).indexOf(prev);
  selectPart("lookPages", i);
  liquidSelection($(".lookPages .active"), from);
  document
    .querySelectorAll(".lookPage")
    .forEach((e, n) => (e.hidden = n !== i));
  $("#lookBody").scrollTop = 0;
  if (before !== i)
    springSurface($(".lookPage:not([hidden])"), Math.sign(i - before) * 16, 0);
  updateLooks();
}
function resetGlass() {
  lookDraft.finish = "Clear";
  lookDraft.tuning = cleanTuning();
  for (const k of Object.keys(knobs)) {
    const b = $("#set" + k);
    b.value = lookDraft.tuning[k];
    $("#read" + k).textContent = b.value + knobs[k][4];
  }
  $("#setmotion").checked = true;
  $("#setdome").checked = false;
  applyPalette();
  updateLooks();
}
function themes() {
  openTuner(0);
}
function backgroundMenu() {
  openTuner(2);
}
function openTuner(tab = 0) {
  if (lookDraft) return tuneTab(tab);
  popup("Appearance", "");
  previousQuality = quality;
  wallTicket++;
  draftWall = validWall(db.wallpaper);
  lookDraft = {
    theme: db.theme,
    finish: db.finish || "Clear",
    tuning: cleanTuning(db.tuning),
    wallpaper: draftWall,
    photoOff: !!db.photoOff,
  };
  dlg.classList.add("tuner");
  dlg.firstElementChild.classList.add("lookTitle");
  dlg
    .querySelector("h2")
    .insertAdjacentHTML("afterend", "<small id=rendererLabel></small>");
  const swatches = [5, 6, 1, 0, 2, 3, 4, -1]
    .map((i) => {
      const name =
        i === -1 ? (draftWall ? "My photo" : "Add photo") : palettes[i];
      return btn(
        "",
        '<span class="swatch sw' + i + '"></span><span>' + name + "</span>",
        "chooseTheme(" + i + ")",
        "choose",
        name,
      );
    })
    .join("");
  dlg
    .querySelector(".err")
    .insertAdjacentHTML(
      "beforebegin",
      segmented(["Glass", "Themes", "Photo"], "tuneTab", "lookPages", tab, [
        "sliders-horizontal",
        "palette",
        "image",
      ]) +
        '<div id=lookBody><section class="lookPage"><div class="row between"><b>Rendering</b><small>This device</small></div>' +
        segmented(
          qualityLevels,
          "chooseQuality",
          "qualityChoices",
          qualityLevels.indexOf(quality),
        ) +
        '<small id=qualityInfo></small><div class="row between tuneSub"><b>Glass finish</b>' +
        btn("rotate-ccw", "Reset", "resetGlass()", "bare resetGlass") +
        "</div>" +
        segmented(
          finishes,
          "chooseFinish",
          "finishes",
          finishes.indexOf(lookDraft.finish),
        ) +
        tunerSliders(["tint", "radius", "edge", "shadow"]) +
        "<div id=gpuOptions>" +
        tunerSliders(["frost", "bend", "chroma"]) +
        '<details class="fine"><summary>Lighting and shape</summary>' +
        tunerSliders(["glow", "fresnel", "depth", "light", "sat"]) +
        '<label class="row switchLine"><input id=setdome type=checkbox onchange="tuneValue(this)" ' +
        (lookDraft.tuning.dome ? "checked" : "") +
        ">Dome bevel</label></details></div>" +
        '<label class="row switchLine"><input id=setmotion type=checkbox onchange="tuneValue(this)" ' +
        (lookDraft.tuning.motion ? "checked" : "") +
        ">Animate controls</label>" +
        (reducedByOS.matches
          ? '<label class="row switchLine"><input type="checkbox" id="allowCardMotion" ' +
            (onDevice("allowCardMotion") === "yes" ? "checked" : "") +
            ">Full swipe animations</label><small>This device requests reduced motion. Turn this on to use the full slide and bounce for study cards.</small>"
          : "") +
        '</section><section class="lookPage" hidden><div class="themes themePicks">' +
        swatches +
        "</div></section>" +
        '<section class="lookPage" hidden>' +
        photoPage() +
        "</section></div>" +
        '<div class="row between wallSave"><span id=applyStatus>Live preview</span>' +
        btn("check", "Apply", "saveWall()", "primary") +
        "</div>",
    );
  paint();
  bindPhotoPage();
  tuneTab(tab);
  applyTuning();
  springSurface(
    dlg,
    phoneLayout.matches ? 0 : 48,
    phoneLayout.matches ? 60 : 0,
    0,
    0.986,
  );
}
function previewPhoto() {
  if (!lookDraft) return;
  lookDraft.wallpaper = draftWall;
  lookDraft.photoOff = !draftWall;
  if (draftWall && $(".sw-1")) {
    const b = $(".sw-1").parentElement;
    b.title = "My photo";
    b.setAttribute("aria-label", b.title);
    b.lastElementChild.textContent = b.title;
  }
  applyPalette();
  updateLooks();
}
function leaveTuner() {
  if (!lookDraft) return;
  lookDraft = null;
  draftWall = null;
  wallTicket++;
  dlg.classList.remove("tuner");
  if (quality !== previousQuality) changeRendering(previousQuality);
  applyPalette();
}
function commitTuner() {
  if (!lookDraft) return;
  const next = lookDraft;
  const override = $("#allowCardMotion");
  if (override) onDevice("allowCardMotion", override.checked ? "yes" : "no");
  Object.assign(db, {
    theme: next.theme,
    finish: next.finish,
    tuning: cleanTuning(next.tuning),
    photoOff: next.photoOff,
    wallpaper: validWall(draftWall),
    autoColor: $("#autoColor").checked,
  });
  onDevice("quality", quality);
  lookDraft = null;
  draftWall = null;
  wallTicket++;
  dlg.classList.remove("tuner");
  applyPalette();
  save();
  dlg.close();
}
dlg.addEventListener("close", () => {
  if (!dlg.open) leaveTuner();
});
