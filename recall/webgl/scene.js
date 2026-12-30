import { GlassRenderer } from "./GlassRenderer.js?v=6";
import { DEFAULTS } from "./defaults.js?v=6";

// A single, inert drawing layer. Only the artwork goes to the GPU. Study
// content and interactions stay in the DOM and never trigger DOM capture.
export function createScene(invalidate) {
  const renderer = new GlassRenderer();
  const canvas = renderer.canvas;
  const texture = document.createElement("canvas");
  const g = texture.getContext("2d", { alpha: false });
  let source = null,
    image = null,
    prepared = "",
    drawn = "",
    failed = false;
  const max = Math.min(
    4096,
    renderer.gl.getParameter(renderer.gl.MAX_TEXTURE_SIZE),
  );
  function hide() {
    canvas.style.visibility = "hidden";
    drawn = "";
    prepared = "";
  }
  canvas.addEventListener("webglcontextlost", () => {
    hide();
    invalidate();
  });
  canvas.addEventListener("webglcontextrestored", () => {
    hide();
    invalidate();
  });
  function fetchArtwork(src) {
    source = src;
    image = null;
    failed = false;
    hide();
    if (!src) return;
    const img = new Image();
    if (src === "dawn") {
      const svg = document.querySelector(".dayScene").cloneNode(true);
      svg.setAttribute("width", 1500);
      svg.setAttribute("height", 950);
      img.src =
        "data:image/svg+xml;charset=utf-8," +
        encodeURIComponent(new XMLSerializer().serializeToString(svg));
    } else img.src = src;
    img
      .decode()
      .then(() => {
        if (src === source) {
          image = img;
          invalidate();
        }
      })
      .catch(() => {
        if (src === source) {
          failed = true;
          invalidate();
        }
      });
  }
  function drawBackdrop(scene, w, h, blur) {
    texture.width = w;
    texture.height = h;
    if (source === "dawn") {
      const tilt = Math.tan((14 * Math.PI) / 180),
        l = (h + tilt * w) / (1 + tilt * tilt);
      const sky = g.createLinearGradient(
        (w - l * tilt) / 2,
        (h - l) / 2,
        (w + l * tilt) / 2,
        (h + l) / 2,
      );
      ["#b7c7f6", "#e2dbfa", "#ffe3db", "#ffbea0"].forEach((color, i) =>
        sky.addColorStop([0, 0.38, 0.66, 1][i], color),
      );
      g.fillStyle = sky;
      g.fillRect(0, 0, w, h);
      g.drawImage(image, 0, 0, w, h);
    } else if (!source) {
      g.fillStyle = scene.solid;
      g.fillRect(0, 0, w, h);
    } else {
      const scale = Math.max(w / image.naturalWidth, h / image.naturalHeight);
      const iw = image.naturalWidth * scale,
        ih = image.naturalHeight * scale;
      if (scene.filter !== "none") g.filter = scene.filter;
      g.drawImage(image, (w - iw) * scene.x, (h - ih) * scene.y, iw, ih);
      g.filter = "none";
      g.fillStyle = "rgba(0,0,0," + scene.shade + ")";
      g.fillRect(0, 0, w, h);
    }
    if (renderer.width !== w || renderer.height !== h) renderer.resize(w, h);
    renderer.uploadAndBlur(texture, w, h, blur);
    // Free the full-size staging bitmap. The two blurred textures are half-size.
    texture.width = texture.height = 1;
  }
  function draw(scene, panels) {
    if (scene.src !== source) fetchArtwork(scene.src);
    if (failed || renderer.contextLost) return false;
    if (source && !image) return null;
    const width = document.documentElement.clientWidth,
      height = innerHeight;
    if (!width || !height) return null;
    const ratio = Math.min(
      devicePixelRatio,
      1.8,
      max / width,
      max / height,
      Math.sqrt(3350000 / (width * height)),
    );
    const w = Math.round(width * ratio),
      h = Math.round(height * ratio);
    const frost = scene.finish === "Frosted",
      tinted = scene.finish === "Tinted";
    const o = scene.tuning || {
      tint: 0,
      frost: 12,
      depth: 19,
      bend: 98,
      chroma: 75,
      edge: 36,
      glow: 44,
      fresnel: 120,
      light: 0,
      sat: 15,
      shadow: 20,
    };
    // Do not recompute the backdrop when a slider changes only optical uniforms.
    const surface = JSON.stringify([
      scene.src,
      scene.solid,
      scene.filter,
      scene.x,
      scene.y,
      scene.shade,
      w,
      h,
      ratio,
    ]);
    const layout =
      surface + JSON.stringify([panels, scene.finish, scene.color, o]);
    if (layout === drawn) return true;
    if (surface !== prepared) {
      drawBackdrop(scene, w, h, 0.56 * ratio);
      prepared = surface;
    }
    renderer.clear();
    for (const r of panels) {
      if (r.y + r.h < -30 || r.y > height + 30) continue;
      const compact = r.type === "dock" || r.type === "switch";
      const rail = r.type === "sidebar";
      const onPhoto = scene.photo;
      const deep = scene.dark;
      const mix = deep
        ? onPhoto
          ? compact
            ? 0.47
            : rail
              ? 0.68
              : 0.74
          : compact
            ? 0.28
            : rail
              ? 0.44
              : 0.49
        : compact
          ? 0.67
          : rail
            ? 0.76
            : 0.84;
      const glaze = scene.color
        .match(/[0-9a-f]{2}/gi)
        .slice(0, 3)
        .map((n) => parseInt(n, 16) / 255);
      const tint = scene.solid
        ? 0.94
        : tinted
          ? 0.89
          : frost
            ? Math.min(0.9, mix + 0.08)
            : mix;
      glaze.push(Math.max(0.09, Math.min(0.98, tint + o.tint / 100)));
      const config = {
        ...DEFAULTS,
        x: r.x,
        y: r.y,
        motion: r.motion,
        glaze,
        cornerRadius: r.radius,
        zRadius: Math.min(o.depth * (compact ? 0.81 : 1.12), r.radius * 0.94),
        refraction: o.bend * (compact ? 0.011 : 0.0096),
        chromAberration: o.chroma * (compact ? 0.011 : 0.0085),
        edgeHighlight: o.edge * (compact ? 0.011 : 0.008),
        specular: o.glow * (compact ? 0.011 : 0.0075),
        fresnel: o.fresnel / 100,
        brightness: o.light / 100 + (deep ? 0.038 : -0.018),
        saturation: o.sat / 100,
        shadowOpacity: o.shadow / 100,
        shadowSpread: compact ? 10 : 13,
        shadowOffsetY: 4,
        frost: Math.min(1, (frost ? 0.75 : 0) + o.frost / 100),
        bevelMode: o.dome ? 1 : 0,
      };
      renderer.renderGlassPanel(config, r.w, r.h, ratio);
    }
    if (renderer.gl.isContextLost()) return false;
    canvas.style.visibility = "visible";
    drawn = layout;
    return true;
  }
  const paintScene = (scene, panels) => {
    try {
      return draw(scene, panels);
    } catch (error) {
      console.warn("Using the SVG glass fallback.", error);
      failed = true;
      hide();
      return false;
    }
  };
  paintScene.dispose = () => {
    source = null;
    image = null;
    renderer.destroy();
  };
  return paintScene;
}
