// Packaged landscape choices from images.unsplash.com/photo-{id}.
// Imported images are decoded here, resized once, and saved without EXIF data.
const scenes = [
  ["Blue peaks", "1464822759023-fed622ff2c3b"],
  ["Highlands", "1470071459604-3b5ec3a7fe05"],
  ["Lake house", "1470770841072-f978cf4d019e"],
  ["Tide", "1518837695005-2083093ee35b"],
  ["Neon city", "1519608487953-e999c86e7455"],
  ["Starlight", "1519681393784-d120267933ba"],
];
let draftWall = null,
  wallTicket = 0,
  wallURL = "",
  lastImage = "";
const defaultDarkness = 18;
function validWall(w) {
  if (!w || typeof w !== "object") return null;
  const index = scenes.findIndex(([, id]) => id === w.scene);
  if (
    index === -1 &&
    !(
      typeof w.image === "string" &&
      w.image.length < 1150000 &&
      /^data:image\/(webp|jpeg);base64,[a-zA-Z0-9+/]+=*$/.test(w.image)
    )
  )
    return null;
  const settings = {
    tone: w.tone === "light" ? "light" : w.tone === "dark" ? "dark" : undefined,
    colors: cleanColors(w.colors),
    edits: paletteOverrides(w.edits),
    ai: w.ai === true && !!cleanColors(w.colors),
    shade: Math.max(0, Math.min(78, Number(w.shade) || 0)),
    x: Math.max(0, Math.min(100, Number(w.x) || 0)),
    y: Math.max(0, Math.min(100, Number(w.y) || 0)),
  };
  return index < 0
    ? { image: w.image, ...settings }
    : { scene: scenes[index][1], ...settings };
}
function wallTitle(w) {
  return w?.image
    ? "Your photo"
    : scenes.find(([, id]) => id === w?.scene)?.[0] || "Theme landscape";
}
function wallpaperSource(w) {
  if (!w) return "";
  if (w.scene) return (lite ? "walls/lite/" : "walls/") + w.scene + ".webp";
  if (w.image !== lastImage) {
    const s = atob(w.image.split(",")[1]),
      bytes = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) bytes[i] = s.charCodeAt(i);
    if (wallURL) URL.revokeObjectURL(wallURL);
    wallURL = URL.createObjectURL(
      new Blob([bytes], { type: w.image.split(";")[0].slice(5) }),
    );
    lastImage = w.image;
  }
  return wallURL;
}
function applyWallpaper() {
  const w = validWall(activePhoto());
  document.body.classList.toggle("wallpaper", !!w);
  if (!w?.image && wallURL) {
    URL.revokeObjectURL(wallURL);
    lastImage = "";
    wallURL = "";
  }
  const style = document.body.style;
  if (w) {
    style.setProperty("--paper", 'url("' + wallpaperSource(w) + '")');
    style.setProperty("--shade", w.shade / 100);
    style.setProperty("--anchor", w.x + "% " + w.y + "%");
  } else {
    for (let p of ["--paper", "--shade", "--anchor"]) style.removeProperty(p);
  }
}
function photoPage() {
  return (
    "<div class=wallGallery>" +
    scenes
      .map(([name, id], i) =>
        btn(
          "",
          '<img alt="" src="walls/thumbs/' +
            id +
            '.webp"><span>' +
            esc(name) +
            "</span>",
          "previewWall(" + i + ")",
          "landscape",
          name,
        ),
      )
      .join("") +
    "</div>" +
    '<div class="row between wallSource"><small>Landscapes from <a href="https://unsplash.com/?utm_source=recall_study&utm_medium=referral" target="_blank" rel="noopener noreferrer">Unsplash</a></small>' +
    btn(
      "rotate-ccw",
      "Reset",
      "previewWall(-1)",
      "bare",
      "Restore theme landscape",
    ) +
    "</div>" +
    '<details class=wallInput><summary>Upload or find a photo · Unsplash &amp; Pixabay</summary><div class="row wallSearch"><input id=wallSearch aria-label="Search photos on Unsplash or Pixabay" placeholder="Mountains, oceans, cities…" onkeydown="if(event.key===&quot;Enter&quot;)findPhoto(0)">' +
    btn("external-link", "Unsplash", "findPhoto(0)") +
    btn("external-link", "Pixabay", "findPhoto(1)") +
    "</div>" +
    "<small>Search opens the photo site. Download an image and choose it below, or paste the image here.</small>" +
    '<div class="row uploadRow">' +
    btn(
      "image-up",
      "Choose photo",
      "document.getElementById('photoFile').click()",
    ) +
    '<input type=file id=photoFile hidden accept="image/jpeg,image/webp,image/png,image/avif" onchange="loadPhoto(this.files[0])"><span>or drop an image here</span></div>' +
    '<div class=row><input type=url id=photoURL placeholder="Direct image URL" aria-label="Direct image URL" onkeydown="if(event.key===&quot;Enter&quot;)loadURL()">' +
    btn("link", "Load", "loadURL()") +
    "</div>" +
    "</details><small id=wallMessage role=status></small>" +
    '<div class="wallPreview" id=wallPreview><div><b>Recall</b><small>Study preview</small></div></div>' +
    '<div id="photoControls"><div class="wallTabs toneTabs">' +
    btn("sun", "Light", "chooseTone('light')", "bare") +
    btn("moon", "Dark", "chooseTone('dark')", "bare") +
    "</div>" +
    '<small id="colorSource">Photo colors</small>' +
    colorEditor() +
    '<label class="row autoLabel"><input type="checkbox" id="autoColor" onchange="showColorKey()" ' +
    (db.autoColor ? "checked" : "") +
    ">Match colors with Gemini</label>" +
    '<div id="photoAI" hidden><small>Send a small preview to Google for light and dark colors. Custom edits are preserved. Uses your Gemini key and may incur charges.</small>' +
    btn("sparkles", "Preview Gemini colors", "saveWall(true)", "block") +
    (!key ? keyFields() : "") +
    '</div><small id="colorStatus" role="status"></small></div>' +
    "<details id=adjustments><summary>Dimming and position</summary>" +
    slider("shade", "Dimming", 78) +
    slider("x", "Horizontal focus", 100) +
    slider("y", "Vertical focus", 100) +
    "</details>"
  );
}
function bindPhotoPage() {
  $("#photoURL").oninput = () => {
    wallTicket++;
    const typed = !!val("photoURL");
    setPhotoStatus(typed ? "Select Load to preview this image." : "", typed);
  };
  const panel = $(".wallInput");
  panel.ondragover = (e) => {
    e.preventDefault();
    panel.classList.add("dropActive");
  };
  panel.ondragleave = () => panel.classList.remove("dropActive");
  panel.ondrop = (e) => {
    e.preventDefault();
    panel.classList.remove("dropActive");
    const file = e.dataTransfer.files[0];
    if (file) loadPhoto(file);
    else {
      $("#photoURL").value = (
        e.dataTransfer.getData("text/uri-list") ||
        e.dataTransfer.getData("text/plain")
      ).split("\n")[0];
      loadURL();
    }
  };
  updateWallPreview();
  samplePhoto(draftWall);
}
function slider(id, label, max) {
  return (
    "<label class=wallControl>" +
    label +
    "<input type=range min=0 max=" +
    max +
    " id=wall" +
    id +
    ' oninput="wallAdjust()"><output id=label' +
    id +
    "></output></label>"
  );
}
function wallAdjust() {
  if (!draftWall) return;
  for (const k of ["shade", "x", "y"])
    draftWall[k] = Number($("#wall" + k).value);
  updateWallPreview();
  previewPhoto();
}
function updateWallPreview() {
  let w = draftWall,
    area = $("#wallPreview");
  const source = w?.image || (w ? wallpaperSource(w) : "");
  if (area.dataset.picture !== (w?.scene || "") || area._image !== source) {
    area.dataset.picture = w?.scene || "";
    area._image = source;
    area.style.backgroundImage = source ? 'url("' + source + '")' : "";
  }
  area.style.setProperty("--previewShade", w ? w.shade / 100 : 0);
  area.style.backgroundPosition = w ? w.x + "% " + w.y + "%" : "";
  $("#adjustments").hidden = !w;
  displayColors();
  if (!w) {
    area.querySelector("b").removeAttribute("style");
    area.querySelector("small").removeAttribute("style");
    area.firstElementChild.removeAttribute("style");
    area.style.backgroundColor = document.body.classList.contains("plain")
      ? dark()
        ? "#09090b"
        : "#ffffff"
      : "";
    if (document.body.classList.contains("plain"))
      area.style.backgroundImage = "none";
  }
  if (w)
    for (const k of ["shade", "x", "y"]) {
      $("#wall" + k).value = w[k];
      $("#label" + k).textContent = w[k] + "%";
    }
  document
    .querySelectorAll(".landscape")
    .forEach((b, i) =>
      b.setAttribute("aria-pressed", String(w?.scene === scenes[i][1])),
    );
}
function previewWall(i) {
  $("#photoURL").value = "";
  $(".wallInput").open = false;
  wallTicket++;
  setPhotoStatus(
    i < 0 ? "Theme background selected." : scenes[i][0] + " selected.",
  );
  draftWall =
    i < 0
      ? null
      : { scene: scenes[i][1], shade: defaultDarkness, x: 50, y: 50 };
  updateWallPreview();
  previewPhoto();
  samplePhoto(draftWall);
  $("#colorStatus").textContent = "";
}
function showColorKey() {
  const checked = $("#autoColor").checked;
  $("#photoAI").hidden = !checked;
  if (checked) $("#photoAI").scrollIntoView({ block: "nearest" });
  $("#colorStatus").textContent = "";
}
function chooseTone(tone) {
  const old = $(".toneTabs .active")?.getBoundingClientRect();
  draftWall.tone = tone;
  updateWallPreview();
  previewPhoto();
  liquidSelection($(".toneTabs .active"), old);
}
function displayColors() {
  const w = draftWall;
  $("#photoControls").hidden = !w;
  if (!w) return;
  w.tone = w.tone || (dark() ? "dark" : "light");
  document.querySelectorAll(".toneTabs button").forEach((b, i) => {
    const active = w.tone === (i ? "dark" : "light");
    b.classList.toggle("active", active);
    b.classList.toggle("bare", !active);
    b.setAttribute("aria-pressed", active);
  });
  $("#photoAI").hidden = !$("#autoColor").checked;
  const p = paletteFor(w, w.tone),
    area = $("#wallPreview");
  fillEditor(w, p);
  $("#chips").innerHTML = p
    ? colorRoles
        .map(
          (k) =>
            '<i title="' +
            k +
            " " +
            p[k] +
            '" style="background:' +
            p[k] +
            '"></i>',
        )
        .join("")
    : "";
  if (p) {
    area.firstElementChild.style.background = p.pane + "ca";
    area.querySelector("b").style.color = p.text;
    area.querySelector("small").style.color = p.accent;
    area.querySelector("small").style.background = p.primary;
    area.querySelector("small").style.color = p.onPrimary;
  }
}
async function samplePhoto(w) {
  if (!w || w.colors) return;
  try {
    const c = await swatchCanvas(w);
    if (w !== draftWall || !$("#photoControls") || !dlg.open) return;
    w.colors = extractColors(c.getContext("2d"), c.width, c.height);
    displayColors();
    if (activePhoto() === w) previewPhoto();
  } catch {
    if (w === draftWall && $("#colorStatus"))
      $("#colorStatus").textContent =
        "Unable to sample this image. Try another photo.";
  }
}
async function saveWall(previewOnly = false) {
  const w = draftWall,
    opt = $("#autoColor").checked,
    panel = $("#photoControls"),
    ticket = wallTicket;
  if ($(".wallSave button").disabled || !lookDraft) return;
  if (previewOnly && w && lookDraft.photoOff) previewPhoto();
  if (w && !lookDraft.photoOff) {
    if (!w.colors) await samplePhoto(w);
    if (
      ticket !== wallTicket ||
      !panel.isConnected ||
      w !== draftWall ||
      !dlg.open
    )
      return;
    if (opt && (!w.ai || previewOnly)) {
      const message = $("#colorStatus");
      try {
        $(".wallSave button").disabled = true;
        if ($("#api")) await readKey();
        if (ticket !== wallTicket || !panel.isConnected || !dlg.open) return;
        $("#applyStatus").textContent = "Matching colors…";
        message.textContent = "Matching colors with Gemini…";
        $(".wallSave button").disabled = true;
        const colors = await geminiColors(await swatchCanvas(w));
        if (
          ticket !== wallTicket ||
          !panel.isConnected ||
          w !== draftWall ||
          !dlg.open
        )
          return;
        if ($("#autoColor").checked) {
          w.colors = colors;
          w.ai = true;
          displayColors();
          previewPhoto();
          message.classList.remove("danger");
          message.textContent =
            "Gemini colors ready. You can adjust each color.";
          $("#applyStatus").textContent = "Live preview";
          if (previewOnly) {
            $("#colorEditor").open = true;
            $("#colorEditor").scrollIntoView({ block: "nearest" });
            return;
          }
        }
      } catch (e) {
        if (ticket === wallTicket && panel.isConnected && w === draftWall) {
          tuneTab(2);
          $("#applyStatus").textContent = "Check Gemini settings";
          message.textContent =
            e.message + " Turn off Gemini to use photo colors on this device.";
          message.classList.add("danger");
          message.scrollIntoView({ block: "center" });
        }
        return;
      } finally {
        if (ticket === wallTicket && panel.isConnected)
          $(".wallSave button").disabled = !!val("photoURL");
      }
    }
  }
  if (!previewOnly) commitTuner();
}
function findPhoto(i) {
  const text = val("wallSearch") || "nature wallpaper";
  let target = i
    ? "https://pixabay.com/images/search/" + encodeURIComponent(text) + "/"
    : "https://unsplash.com/s/photos/" +
      encodeURIComponent(text.replace(/\s+/g, "-"));
  window.open(target, "_blank", "noopener,noreferrer");
}
function setPhotoStatus(str, loading = false, error = false) {
  const node = $("#wallMessage");
  if (!node) return;
  node.textContent = str;
  node.classList.toggle("danger", error);
  $(".wallSave button").disabled = loading || !!val("photoURL");
}
function validPhotoLink(s) {
  const u = new URL(s);
  if (
    u.protocol !== "https:" ||
    u.username ||
    u.password ||
    u.port ||
    ![
      "images.unsplash.com",
      "plus.unsplash.com",
      "cdn.pixabay.com",
      "pixabay.com",
      "www.pixabay.com",
    ].includes(u.hostname)
  )
    throw Error(
      "Use the direct image address, or download the photo and choose the file.",
    );
  if (
    u.hostname.endsWith("pixabay.com") &&
    !/\.(jpe?g|webp|png|avif)$/i.test(u.pathname)
  )
    throw Error(
      "This looks like a photo page. Download the image and choose the file.",
    );
  return u;
}
async function loadURL() {
  const ticket = ++wallTicket;
  let url;
  try {
    url = validPhotoLink(val("photoURL"));
  } catch (e) {
    setPhotoStatus(
      "Use a direct Unsplash or Pixabay image URL. For a photo page, download and choose the file.",
      false,
      true,
    );
    return;
  }
  setPhotoStatus("Reading image…", true);
  try {
    const r = await fetch(url, {
      credentials: "omit",
      referrerPolicy: "no-referrer",
      signal: AbortSignal.timeout(18000),
    });
    if (!r.ok || !r.headers.get("content-type")?.startsWith("image/"))
      throw Error();
    const blob = await r.blob();
    if (ticket === wallTicket && dlg.open && $("#wallPreview"))
      await loadPhoto(blob);
  } catch {
    if (ticket === wallTicket)
      setPhotoStatus(
        "This image could not be loaded directly. Download the photo and select Choose photo.",
        false,
        true,
      );
  }
}
async function loadPhoto(file) {
  if (!file) return;
  $("#photoURL").value = "";
  const ticket = ++wallTicket;
  setPhotoStatus("Preparing image…", true);
  let obj;
  try {
    if (!/^image\/(jpeg|png|webp|avif)$/i.test(file.type))
      throw Error("Choose a JPG, PNG, WebP or AVIF image.");
    if (file.size > 32 * 1024 * 1024)
      throw Error("Choose an image smaller than 32 MB.");
    const img = new Image();
    img.src = obj = URL.createObjectURL(file);
    await img.decode();
    const canvas = document.createElement("canvas"),
      context = canvas.getContext("2d", { alpha: false });
    let scale = Math.min(
      1,
      (lite ? 1440 : 2400) / Math.max(img.naturalWidth, img.naturalHeight),
    );
    let image;
    for (let i = 0; i < 6; i++) {
      canvas.width = Math.max(1, Math.round(scale * img.naturalWidth));
      canvas.height = Math.max(1, Math.round(scale * img.naturalHeight));
      context.imageSmoothingQuality = "high";
      context.drawImage(img, 0, 0, canvas.width, canvas.height);
      image = canvas.toDataURL("image/webp", 0.89 - i * 0.04);
      if (!image.startsWith("data:image/webp"))
        image = canvas.toDataURL("image/jpeg", 0.86 - i * 0.04);
      if (image.length < 1050000) break;
      scale *= 0.88;
    }
    if (ticket !== wallTicket || !dlg.open || !$("#wallPreview")) return;
    const w = validWall({ image, shade: defaultDarkness, x: 50, y: 50 });
    if (!w) throw Error("Try a smaller photo.");
    $("#photoURL").value = "";
    $(".wallInput").open = false;
    draftWall = w;
    updateWallPreview();
    previewPhoto();
    samplePhoto(w);
    $("#colorStatus").textContent = "";
    setPhotoStatus("Photo ready · " + canvas.width + " × " + canvas.height);
    $("#wallPreview").scrollIntoView({ block: "nearest" });
  } catch (e) {
    if (ticket === wallTicket)
      setPhotoStatus(e.message || "Choose a different photo.", false, true);
  } finally {
    if (obj) URL.revokeObjectURL(obj);
    if ($("#photoFile")) $("#photoFile").value = "";
  }
}
document.addEventListener("paste", (e) => {
  if (!dlg.open || !$("#wallPreview") || $("#wallPreview").closest("[hidden]"))
    return;
  const file = e.clipboardData?.files[0];
  if (file) {
    e.preventDefault();
    loadPhoto(file);
  }
});
dlg.addEventListener("close", () => {
  if (!dlg.open) {
    wallTicket++;
    draftWall = null;
  }
});
