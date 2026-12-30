// The choice belongs to each device. An older phone and a workstation can use
// the same synced study library without changing each other's renderer.
function onDevice(name, value) {
  try {
    if (value === undefined) return localStorage.getItem("recall:" + name);
    localStorage.setItem("recall:" + name, value);
  } catch {}
}
const phoneLayout = matchMedia("(max-width: 850px)");
const smallTouch = matchMedia("(pointer:coarse) and (max-width: 1150px)");
const slowDevice =
  !!navigator.connection?.saveData ||
  navigator.deviceMemory <= 3 ||
  navigator.hardwareConcurrency <= 3;
const qualityLevels = ["Auto", "Lite", "Full"];
let quality = onDevice("quality");
if (!qualityLevels.includes(quality)) quality = "Auto";
const useLite = () =>
  quality === "Lite" ||
  (quality === "Auto" &&
    (phoneLayout.matches || smallTouch.matches || slowDevice));
let lite = useLite();
function deviceClasses() {
  document.documentElement.classList.toggle("lite", lite);
  document.documentElement.dataset.quality = quality;
}
deviceClasses();
function changeRendering(next) {
  if (!qualityLevels.includes(next)) return;
  quality = next;
  const old = lite;
  lite = useLite();
  deviceClasses();
  if (old !== lite) {
    if (lite) releaseEffects();
    else loadEffects();
    if (db) {
      applyWallpaper();
      syncGlass();
    }
  }
  if (typeof updateTuner === "function") updateTuner();
}
for (const media of [phoneLayout, smallTouch])
  media.addEventListener("change", () => changeRendering(quality));
let libraries = {};
function loadAsset(name, css = false) {
  if (libraries[name]) return libraries[name];
  return (libraries[name] = new Promise((resolve, reject) => {
    const el = document.createElement(css ? "link" : "script");
    if (css) {
      el.rel = "stylesheet";
      el.href = name;
    } else el.src = name;
    el.onload = resolve;
    el.onerror = () => {
      delete libraries[name];
      el.remove();
      reject(Error("Could not load " + name + ". Please retry."));
    };
    document.head.append(el);
  }));
}
let mathPending = false;
function mathHTML(expression, displayMode) {
  if (window.katex)
    return window.katex.renderToString(expression, {
      displayMode,
      throwOnError: false,
    });
  if (!mathPending) {
    mathPending = true;
    Promise.all([loadAsset("katex.min.css", true), loadAsset("katex.min.js")])
      .then(() => {
        for (const m of document.querySelectorAll(".pendingMath")) {
          m.innerHTML = mathHTML(m.textContent, m.dataset.block === "1");
          m.classList.remove("pendingMath");
        }
        queueGlass();
      })
      .catch(() => {})
      .finally(() => {
        mathPending = false;
      });
  }
  return (
    '<span class="pendingMath" data-block="' +
    Number(displayMode) +
    '">' +
    esc(expression) +
    "</span>"
  );
}
