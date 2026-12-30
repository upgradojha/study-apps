// One small sprite of Motion spring frames. The resting PNG also works with
// scripts disabled, pinned bookmarks, and browsers that cache their tab icon.
(() => {
  const icon = document.getElementById("recall-icon");
  if (!icon || window.top !== window.self) return;
  const rest = icon.href;
  let frames, timer, playing = false, last = 0;
  const allowed = () => !document.hidden && !reduceMotion.matches &&
    !navigator.connection?.saveData;

  async function prepare() {
    const strip = new Image();
    strip.src = "recall-fan.png";
    await strip.decode();
    const size = strip.naturalHeight;
    if (size !== 32 || strip.naturalWidth !== size * 19) throw Error("Invalid icon");
    const tile = document.createElement("canvas");
    tile.width = tile.height = size;
    const ctx = tile.getContext("2d");
    const urls = [rest];
    for (let i = 0; i < 19; i++) {
      ctx.clearRect(0, 0, size, size);
      ctx.drawImage(strip, i * size, 0, size, size, 0, 0, size, size);
      const url = tile.toDataURL("image/png");
      if (!url.startsWith("data:image/png;")) throw Error("No PNG encoder");
      urls.push(url);
    }
    return urls;
  }

  function reset() {
    clearTimeout(timer);
    playing = false;
    if (icon.href !== rest) icon.href = rest;
  }

  function play(repeat = false) {
    if (playing || !allowed() || (repeat && lite)) return;
    if (last && performance.now() - last < 2400) return;
    clearTimeout(timer);
    playing = true;
    frames ??= prepare();
    frames.then((urls) => {
      if (!playing || !allowed()) return reset();
      last = performance.now();
      let index = 1;
      function step() {
        if (!allowed() || index >= urls.length) {
          reset();
          if (allowed() && !lite) timer = setTimeout(() => play(true), 24000);
          return;
        }
        icon.href = urls[index];
        index += lite ? 2 : 1;
        timer = setTimeout(step, lite ? 112 : 65);
      }
      step();
    }).catch(reset);
  }

  window.playRecallIcon = play;
  function visibility() {
    reset();
    if (allowed()) timer = setTimeout(play, 550);
  }
  document.addEventListener("visibilitychange", visibility);
  reducedByOS.addEventListener("change", visibility);
  window.addEventListener("pagehide", reset);
  window.addEventListener("pageshow", visibility);
})();
