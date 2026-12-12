// Listen while the document is parsed so large figures do not start loading
// before their placeholders are ready. Without JavaScript, native lazy loading
// and the original image links continue to work.
(() => {
  if (!("IntersectionObserver" in window) || !("MutationObserver" in window)) return;
  const pending = new Set();
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) if (entry.isIntersecting) reveal(entry.target);
    },
    { rootMargin: "640px 0px" }
  );
  function reveal(image) {
    observer.unobserve(image);
    pending.delete(image);
    image.removeAttribute("srcset");
  }
  function prepare(image) {
    if (image.srcset || image.complete || image.currentSrc || !image.matches('a.paper-image img[loading="lazy"]')) return;
    const width = Number(image.getAttribute("width"));
    const height = Number(image.getAttribute("height"));
    if (!(width > 0 && height > 0)) return;
    // Preserve the figure's space and aspect ratio without changing its src.
    const box = '<svg xmlns="http://www.w3.org/2000/svg" width="' + width + '" height="' + height + '"/>';
    image.srcset = "data:image/svg+xml," + encodeURIComponent(box);
    pending.add(image);
    observer.observe(image);
  }
  const parser = new MutationObserver((records) => {
    for (const record of records) {
      for (const node of record.addedNodes) if (node instanceof HTMLImageElement) prepare(node);
    }
  });
  parser.observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener("DOMContentLoaded", () => parser.disconnect(), { once: true });
  addEventListener("beforeprint", () => {
    for (const image of pending) {
      image.loading = "eager";
      reveal(image);
    }
  });
})();

document.addEventListener("DOMContentLoaded", () => {
  "use strict";
  const $ = (query, node = document) => node.querySelector(query);
  const all = (query, node = document) => [...node.querySelectorAll(query)];
  const preference = matchMedia("(prefers-color-scheme: dark)");
  const themeKey = document.body.dataset.paper + "-theme";
  const themeButton = $("#theme-toggle");
  let preferenceOverride;
  try {
    preferenceOverride = localStorage.getItem(themeKey) || localStorage.getItem("theme");
  } catch {}
  function applyTheme() {
    const dark = ["dark", "light"].includes(preferenceOverride) ? preferenceOverride === "dark" : preference.matches;
    document.body.classList.toggle("dark-theme", dark);
    themeButton.setAttribute("aria-pressed", String(dark));
    themeButton.title = dark ? "Switch to light mode" : "Switch to dark mode";
  }
  themeButton.hidden = false;
  applyTheme();
  preference.addEventListener("change", applyTheme);
  themeButton.addEventListener("click", () => {
    preferenceOverride = document.body.classList.contains("dark-theme") ? "light" : "dark";
    try {
      localStorage.setItem(themeKey, preferenceOverride);
    } catch {}
    applyTheme();
  });

  const topButton = $("#back-to-top");
  const progress = $("#scroll-progress");
  const sections = all(".paper-links a").map((link) => ({ link, section: $(link.hash) }));
  function scrollStatus() {
    const remaining = document.documentElement.scrollHeight - innerHeight;
    progress.style.width = (remaining > 0 ? Math.min(100, (100 * scrollY) / remaining) : 0) + "%";
    topButton.hidden = scrollY < 500;
    let current;
    for (const { link, section } of sections) {
      if (section && (section.getBoundingClientRect().top < 110 || scrollY >= remaining - 2)) current = link;
    }
    for (const { link } of sections) {
      if (link === current) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    }
  }
  addEventListener("scroll", scrollStatus, { passive: true });
  addEventListener("resize", scrollStatus);
  document.addEventListener("toggle", scrollStatus, true);
  topButton.addEventListener("click", () => {
    $(".home-link").focus({ preventScroll: true });
    scrollTo({ top: 0 });
  });
  scrollStatus();
  const map = $(".visitor-map img");
  if (map) {
    const fallback = () => {
      map.parentElement.textContent = map.alt;
    };
    if (map.complete && !map.naturalWidth) fallback();
    else map.addEventListener("error", fallback, { once: true });
  }

  const copy = $(".copy");
  if (copy) {
    const citation = $("#citation");
    let timer;
    copy.hidden = false;
    copy.addEventListener("click", async () => {
      let copied = false;
      try {
        await navigator.clipboard.writeText(citation.textContent.trim());
        copied = true;
      } catch {
        getSelection().selectAllChildren(citation);
        try {
          copied = document.execCommand("copy");
        } catch {}
        if (copied) getSelection().removeAllRanges();
      }
      copy.textContent = copied ? "Copied" : "Selected";
      copy.title = copied ? "Copied to clipboard" : "Use your device’s copy command";
      clearTimeout(timer);
      timer = setTimeout(() => {
        copy.textContent = "Copy";
        copy.title = "Copy BibTeX";
      }, 2400);
    });
  }

  // Concrete percentages also survive static CSS minification.
  function bindComparison(stage, original) {
    const range = $(".comparison-range", stage);
    const before = $(".image-before", stage);
    const line = $(".slider-line", stage);
    const [left, right] = all(".label", stage);
    function paint() {
      const value = range.valueAsNumber;
      before.style.clipPath = "inset(0 " + (100 - value) + "% 0 0)";
      line.style.left = value + "%";
      left.style.visibility = value < 23 ? "hidden" : "";
      right.style.visibility = value > 69 ? "hidden" : "";
      range.setAttribute("aria-valuetext", value + "% input, " + (100 - value) + "% " + right.textContent);
      if (original) {
        original.value = range.value;
        original.dispatchEvent(new Event("input"));
      }
    }
    range.addEventListener("input", paint);
    range.addEventListener("change", paint);
    paint();
  }
  const comparisons = all(".image-comparer");
  comparisons.forEach((stage) => bindComparison(stage));

  // Keep the original links usable in older browsers and with JavaScript off.
  if (!window.HTMLDialogElement || !HTMLDialogElement.prototype.showModal) return;
  const viewer = document.createElement("dialog");
  viewer.className = "viewer";
  viewer.setAttribute("aria-label", "Figure viewer");
  viewer.setAttribute("aria-describedby", "figure-description");
  viewer.innerHTML = [
    '<div class="viewer-bar">',
    '<button type="button" class="prev" aria-label="Previous figure">←</button>',
    '<span class="position"></span>',
    '<button type="button" class="next" aria-label="Next figure">→</button>',
    '<button type="button" class="minus" aria-label="Zoom out">−</button>',
    '<button type="button" class="fit">Fit</button>',
    '<button type="button" class="plus" aria-label="Zoom in">+</button>',
    '<a class="original" target="_blank" rel="noopener">Original ↗</a>',
    '<button type="button" class="close" aria-label="Close viewer" autofocus>×</button>',
    '</div><div class="viewer-viewport"></div>',
    '<p class="viewer-description" id="figure-description" aria-live="polite"></p>',
  ].join("");
  document.body.append(viewer);
  const viewport = $(".viewer-viewport", viewer);
  const minus = $(".minus", viewer);
  const plus = $(".plus", viewer);
  const fit = $(".fit", viewer);
  const full = $(".original", viewer);
  let items, index, scale, media, ratio, isComparison;

  function resize(next = 1, anchorX = viewport.clientWidth / 2, anchorY = viewport.clientHeight / 2) {
    const width = viewport.clientWidth;
    const height = viewport.clientHeight;
    const previousWidth = media.offsetWidth || width;
    const previousHeight = media.offsetHeight || height;
    const x = (viewport.scrollLeft + anchorX - Math.max(0, width - previousWidth) / 2) / previousWidth;
    const y = (viewport.scrollTop + anchorY - Math.max(0, height - previousHeight) / 2) / previousHeight;
    scale = Math.max(1, Math.min(5, next));
    const limit = isComparison ? 890 : Infinity;
    const size = Math.floor(Math.min(width, height * ratio, limit) * scale);
    media.style.width = size + "px";
    media.style.height = Math.floor(size / ratio) + "px";
    viewport.scrollLeft = x * size - anchorX;
    viewport.scrollTop = (y * size) / ratio - anchorY;
    viewport.classList.toggle("large", scale > 1);
    minus.disabled = scale <= 1;
    plus.disabled = scale >= 5;
  }

  function show(offset) {
    index = (index + offset + items.length) % items.length;
    const source = items[index];
    isComparison = source.classList.contains("image-comparer");
    let caption;
    if (isComparison) {
      media = source.cloneNode(true);
      media.removeAttribute("id");
      const range = $(".comparison-range", source);
      $(".comparison-range", media).value = range.value;
      bindComparison(media, range);
      const image = $("img.image-before", source);
      ratio = image?.naturalWidth / image?.naturalHeight || source.offsetWidth / source.offsetHeight;
      caption = range.getAttribute("aria-label");
    } else {
      const image = $("img", source);
      media = new Image();
      media.alt = caption = image.alt;
      media.src = full.href = source.href;
      media.draggable = false;
      ratio = Number(image.getAttribute("width")) / Number(image.getAttribute("height"));
      if (!ratio) ratio = image.naturalWidth / image.naturalHeight || 1;
    }
    for (const control of [minus, plus, fit, full]) control.hidden = isComparison;
    for (const control of all(".next, .prev, .position", viewer)) control.hidden = items.length === 1;
    $(".position", viewer).textContent = index + 1 + " / " + items.length;
    $("#figure-description", viewer).textContent = caption;
    viewport.replaceChildren(media);
    if (!viewer.open) viewer.showModal();
    resize();
  }
  function openCollection(collection, at) {
    items = collection;
    index = at;
    show(0);
  }
  const figures = all("a.paper-image");
  figures.forEach((link, i) => {
    link.setAttribute("aria-haspopup", "dialog");
    link.addEventListener("click", (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
      event.preventDefault();
      openCollection(figures, i);
    });
  });
  comparisons.forEach((stage, i) => {
    const label = $(".example-dataset", stage.parentElement);
    if (!label) return;
    const enlarge = document.createElement("button");
    enlarge.type = "button";
    enlarge.className = "expand-comparison";
    enlarge.title = "Enlarge comparison";
    enlarge.setAttribute("aria-label", "Enlarge " + label.textContent + " comparison");
    enlarge.setAttribute("aria-haspopup", "dialog");
    enlarge.innerHTML =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M14 4h6v6M4 14v6h6M20 4l-7 7M4 20l7-7"/></svg>';
    enlarge.addEventListener("click", () => openCollection(comparisons, i));
    label.append(enlarge);
  });
  $(".prev", viewer).onclick = () => show(-1);
  $(".next", viewer).onclick = () => show(1);
  $(".close", viewer).onclick = () => viewer.close();
  viewer.addEventListener("close", () => {
    if (!viewer.open) viewport.replaceChildren();
  });
  viewer.addEventListener("click", (event) => {
    if (event.target === viewer) viewer.close();
  });
  plus.onclick = () => resize(scale * 1.5);
  minus.onclick = () => resize(scale / 1.5);
  fit.onclick = () => resize();
  addEventListener("resize", () => {
    if (viewer.open) resize(scale);
  });
  viewer.addEventListener("keydown", (event) => {
    if (event.target.matches("input") || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key === "ArrowLeft") show(-1);
    else if (event.key === "ArrowRight") show(1);
    else if (!isComparison && ["+", "="].includes(event.key)) resize(scale * 1.5);
    else if (!isComparison && event.key === "-") resize(scale / 1.5);
    else if (!isComparison && event.key === "0") resize();
    else return;
    event.preventDefault();
  });

  // Use native touch scrolling. Mouse users can drag a zoomed image.
  let drag;
  viewport.addEventListener("pointerdown", (event) => {
    if (isComparison || event.button || event.pointerType !== "mouse" || event.target !== media) return;
    viewport.setPointerCapture(event.pointerId);
    drag = { x: event.clientX, y: event.clientY, left: viewport.scrollLeft, top: viewport.scrollTop };
    viewport.classList.add("dragging");
  });
  viewport.addEventListener("pointermove", (event) => {
    if (!drag || scale === 1) return;
    viewport.scrollTo(drag.left + drag.x - event.clientX, drag.top + drag.y - event.clientY);
  });
  viewport.addEventListener("pointerup", (event) => {
    if (!drag || Math.hypot(event.clientX - drag.x, event.clientY - drag.y) > 4) return;
    const rect = viewport.getBoundingClientRect();
    resize(scale > 1 ? 1 : 2, event.clientX - rect.left, event.clientY - rect.top);
  });
  viewport.addEventListener("lostpointercapture", () => {
    drag = null;
    viewport.classList.remove("dragging");
  });
});
