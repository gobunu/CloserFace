'use strict';

// All examples reproduce the reference-guided variant in Figure 6 of the paper.
// LQ and result are the matched display tiles from the public repository;
// auxiliary reference/HQ thumbnails come from the published Figure 6.
const SAMPLES = [
  { id: 'afarface_01608', category: 'AfarFace', n: '01', title: 'Smartphone portrait I', note: 'Paired capture after smartphone imaging and on-device processing.', hasTarget: true, target: 'Color-calibrated target', focus: [.64, .43] },
  { id: 'afarface_11057', category: 'AfarFace', n: '02', title: 'Smartphone portrait II', note: 'Paired capture under real telephoto imaging and device processing.', hasTarget: true, target: 'Color-calibrated target', focus: [.56, .73] },
  { id: 'real_world_C087', category: 'Real-world', n: '01', title: 'Concert portrait I', note: 'Real-world concert image; no paired high-quality target is available.', hasTarget: false, focus: [.63, .43] },
  { id: 'real_world_C170', category: 'Real-world', n: '02', title: 'Concert portrait II', note: 'Real-world concert image; no paired high-quality target is available.', hasTarget: false, focus: [.54, .47] },
  { id: 'celeba_12724', category: 'CelebA-Test-Ref', n: '01', title: 'CelebA-Test-Ref portrait', note: 'Paired example from the official CelebA-Test-Ref evaluation.', hasTarget: true, target: 'High-quality target', focus: [.50, .56] },
  { id: 'reface_443', category: 'ReFace-Test', n: '01', title: 'ReFace-Test portrait', note: 'Paired example from the official ReFace-Test evaluation.', hasTarget: true, target: 'High-quality target', focus: [.55, .49] },
];

// Use a dedicated project-page counter rather than the GitHub README's counter.
// Set mapImage and mapPage to this site's own MapMyVisitors-generated values.
// No geographic data is fabricated and no remote widget is loaded before consent.
const VISITOR_WIDGET = Object.freeze({
  badgeUrl: 'https://visitor-badge.laobi.icu/badge?page_id=gobunu.CloserFace.project-page&right_color=green',
  mapImage: '',
  mapPage: '',
});

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => Array.from(document.querySelectorAll(selector));
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const asset = (sample, role) => `assets/examples/${sample.id}/${role}.webp`;

function setPressed(buttons, match) {
  buttons.forEach(button => button.setAttribute('aria-pressed', String(match(button))));
}

// Independent wipe controls, also operable with native range inputs.
for (const stage of $$('[data-wipe]')) {
  const range = document.getElementById(stage.dataset.wipe);
  if (!range) continue;
  const paint = () => {
    const value = clamp(Number(range.value), 0, 100);
    stage.style.setProperty('--split', `${value}%`);
    range.setAttribute('aria-valuetext', `${value}% original, ${100 - value}% CloserFace`);
  };
  range.addEventListener('input', paint);
  let pointer = null;
  const move = e => {
    const rect = stage.getBoundingClientRect();
    range.value = String(Math.round(clamp((e.clientX - rect.left) / rect.width, 0, 1) * 100));
    paint();
  };
  stage.addEventListener('pointerdown', e => {
    if (!e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0)) return;
    pointer = e.pointerId;
    stage.setPointerCapture(pointer);
    move(e);
  });
  stage.addEventListener('pointermove', e => { if (pointer === e.pointerId) move(e); });
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    stage.addEventListener(name, e => { if (e.pointerId === pointer) pointer = null; });
  }
  paint();
}

// Region-based analysis from Figure 5b (published portraits and measured maps).
const regionButtons = $$('[data-region-mode]');
const regionRoles = [
  ['input', 'device-processed input'], ['result', 'CloserFace restoration'], ['target', 'high-quality target'],
];
function setRegionMode(mode) {
  const showMap = mode === 'map';
  setPressed(regionButtons, button => button.dataset.regionMode === mode);
  for (const [role, label] of regionRoles) {
    const image = $(`#region-${role}`);
    image.src = `assets/regions/${role}${showMap ? '-map' : ''}.webp`;
    image.alt = showMap ? `Merged-region area map of the ${label}` : `Portrait: ${label}`;
  }
  $('#region-description').textContent = showMap
    ? 'Brighter colors indicate larger merged regions. The captured input shows larger flat regions; CloserFace recovers finer local variations.'
    : 'Compare the matched portraits or switch to the measured region maps. Brighter regions in the maps indicate larger merged areas.';
}
regionButtons.forEach(button => button.addEventListener('click', () => setRegionMode(button.dataset.regionMode)));

// Texture Lab: matched examples, two viewing layouts, and a shared crop window.
let selected = SAMPLES[0];
let category = selected.category;
const lastSample = new Map([[category, selected.id]]);
const categoryButtons = $$('[data-category]');
const compareButtons = $$('[data-compare-mode]');
const zoomButtons = $$('[data-zoom]');
const sampleList = $('#sample-list');
let zoom = 3;
let centerX = selected.focus[0];
let centerY = selected.focus[1];
const focusMap = $('#focus-map');

function renderFocus() {
  const area = 1 / zoom;
  const x = clamp(centerX - area / 2, 0, 1 - area);
  const y = clamp(centerY - area / 2, 0, 1 - area);
  const box = $('#focus-box');
  Object.assign(box.style, { left: `${x * 100}%`, top: `${y * 100}%`, width: `${area * 100}%`, height: `${area * 100}%` });
  for (const image of [$('#detail-before'), $('#detail-after')]) {
    image.style.setProperty('--crop-size', `${zoom * 100}%`);
    image.style.setProperty('--crop-left', `${-x * zoom * 100}%`);
    image.style.setProperty('--crop-top', `${-y * zoom * 100}%`);
  }
  $$('.zoom-caption').forEach(node => { node.textContent = `${zoom}×`; });
  setPressed(zoomButtons, button => Number(button.dataset.zoom) === zoom);
  focusMap.setAttribute('aria-label', `Move the synchronized detail window by tapping, dragging, or using arrow keys. ${zoom} times magnification.`);
}

function resetFocus() {
  zoom = 3;
  [centerX, centerY] = selected.focus;
  renderFocus();
}

function setLayout(mode) {
  const showPair = mode === 'pair';
  $('#lab-wipe').hidden = showPair;
  $('#lab-pair').hidden = !showPair;
  $('#lab-control').hidden = showPair;
  setPressed(compareButtons, button => button.dataset.compareMode === mode);
}
compareButtons.forEach(button => button.addEventListener('click', () => setLayout(button.dataset.compareMode)));

function selectSample(sample) {
  if (!sample) return;
  selected = sample;
  lastSample.set(sample.category, sample.id);
  $('#sample-tag').textContent = `${sample.category.toUpperCase()} / CASE ${sample.n}`;
  $('#sample-title').textContent = sample.title;
  $('#sample-note').textContent = sample.note;
  $('#sample-announcement').textContent = `${sample.category}, ${sample.title}, reference-guided result selected.`;
  for (const id of ['lab-before', 'pair-before', 'detail-before']) {
    const node = document.getElementById(id); node.src = asset(sample, 'input');
    node.alt = `${sample.title}: ${id.startsWith('detail') ? 'magnified region of the ' : ''}degraded input`;
  }
  for (const id of ['lab-after', 'pair-after', 'detail-after', 'focus-image']) {
    const node = document.getElementById(id); node.src = asset(sample, 'result');
    node.alt = `${sample.title}: ${id.startsWith('detail') ? 'same magnified region of the ' : ''}reference-guided CloserFace result`;
  }
  $('#lab-reference').src = asset(sample, 'reference');
  $('#lab-reference').alt = `${sample.title}: reference thumbnail from the published figure`;
  const target = $('#lab-target');
  $('#target-tile').hidden = !sample.hasTarget;
  $('#supporting-views').classList.toggle('without-target', !sample.hasTarget);
  if (sample.hasTarget) {
    target.src = asset(sample, 'target');
    target.alt = `${sample.title}: paired high-quality target thumbnail from the published figure`;
    $('#target-note').textContent = sample.target;
  } else {
    target.removeAttribute('src');
  }
  setPressed(Array.from(sampleList.querySelectorAll('button')), button => button.dataset.sample === sample.id);
  const range = $('#lab-range');
  range.value = '46';
  range.dispatchEvent(new Event('input'));
  resetFocus();
}

function selectCategory(nextCategory) {
  const candidates = SAMPLES.filter(sample => sample.category === nextCategory);
  if (!candidates.length) return;
  category = nextCategory;
  setPressed(categoryButtons, button => button.dataset.category === category);
  sampleList.replaceChildren();
  for (const sample of candidates) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'sample-button';
    button.dataset.sample = sample.id;
    button.setAttribute('aria-pressed', 'false');
    button.setAttribute('aria-label', `Show ${sample.title}`);
    button.title = sample.title;
    const image = document.createElement('img');
    image.src = asset(sample, 'result'); image.alt = ''; image.width = 40; image.height = 40;
    const number = document.createElement('span'); number.textContent = sample.n;
    button.append(image, number);
    button.addEventListener('click', () => selectSample(sample));
    sampleList.append(button);
  }
  selectSample(candidates.find(sample => sample.id === lastSample.get(category)) || candidates[0]);
}
categoryButtons.forEach(button => button.addEventListener('click', () => selectCategory(button.dataset.category)));
zoomButtons.forEach(button => button.addEventListener('click', () => {
  zoom = Number(button.dataset.zoom);
  renderFocus();
}));
$('#focus-reset').addEventListener('click', resetFocus);

function pointerControl(element, update) {
  let pointer = null;
  const move = e => {
    const box = element.getBoundingClientRect();
    update(clamp((e.clientX - box.left) / box.width, 0, 1), clamp((e.clientY - box.top) / box.height, 0, 1));
  };
  element.addEventListener('pointerdown', e => {
    if (!e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0)) return;
    pointer = e.pointerId;
    element.setPointerCapture(pointer);
    move(e);
  });
  element.addEventListener('pointermove', e => { if (e.pointerId === pointer) move(e); });
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    element.addEventListener(name, e => { if (e.pointerId === pointer) pointer = null; });
  }
}
pointerControl(focusMap, (x, y) => {
  centerX = x; centerY = y; renderFocus();
});
focusMap.addEventListener('keydown', e => {
  const d = e.shiftKey ? .12 : .035;
  if (e.key === 'ArrowLeft') centerX -= d;
  else if (e.key === 'ArrowRight') centerX += d;
  else if (e.key === 'ArrowUp') centerY -= d;
  else if (e.key === 'ArrowDown') centerY += d;
  else if (e.key === 'Home') { e.preventDefault(); resetFocus(); return; }
  else return;
  e.preventDefault();
  centerX = clamp(centerX, 0, 1); centerY = clamp(centerY, 0, 1); renderFocus();
});
selectCategory(category);

// The guidance explorer is a geometric illustration, not a model simulation.
const guideLocal = $('#guide-local');
const cellCount = 64, windowSide = 9;
let guideX = 38, guideY = 27;
function renderGuide() {
  guideX = clamp(guideX, 0, cellCount - 1);
  guideY = clamp(guideY, 0, cellCount - 1);
  const x0 = clamp(guideX - Math.floor(windowSide / 2), 0, cellCount - windowSide);
  const y0 = clamp(guideY - Math.floor(windowSide / 2), 0, cellCount - windowSide);
  Object.assign($('#guide-box').style, { left: `${x0 * 100 / cellCount}%`, top: `${y0 * 100 / cellCount}%` });
  Object.assign($('#guide-query').style, { left: `${guideX * 100 / cellCount}%`, top: `${guideY * 100 / cellCount}%` });
}
pointerControl(guideLocal, (x, y) => { guideX = Math.floor(x * cellCount); guideY = Math.floor(y * cellCount); renderGuide(); });
guideLocal.addEventListener('keydown', e => {
  const d = e.shiftKey ? 4 : 1;
  if (e.key === 'ArrowLeft') guideX -= d;
  else if (e.key === 'ArrowRight') guideX += d;
  else if (e.key === 'ArrowUp') guideY -= d;
  else if (e.key === 'ArrowDown') guideY += d;
  else if (e.key === 'Home') { guideX = 38; guideY = 27; }
  else return;
  e.preventDefault(); renderGuide();
});
renderGuide();

// Citation copy also works on a plain HTTP preview (Clipboard API fallback).
$('#copy-citation').addEventListener('click', async () => {
  const content = $('#bibtex').textContent.trim() + '\n';
  const label = $('#copy-citation span');
  const status = $('#copy-status');
  let copied = false;
  if (window.isSecureContext && navigator.clipboard && navigator.clipboard.writeText) {
    try { await navigator.clipboard.writeText(content); copied = true; } catch (_) { /* fallback */ }
  }
  if (!copied) {
    const area = document.createElement('textarea');
    area.value = content; area.setAttribute('readonly', '');
    area.style.position = 'fixed'; area.style.opacity = '0'; area.style.top = '0';
    document.body.append(area); area.select();
    try { copied = document.execCommand('copy'); } catch (_) { /* manual selection below */ }
    area.remove();
  }
  if (copied) {
    label.textContent = 'Copied'; status.textContent = 'BibTeX copied to clipboard.';
  } else {
    const range = document.createRange(); range.selectNodeContents($('#bibtex'));
    const selection = window.getSelection(); selection.removeAllRanges(); selection.addRange(range);
    status.textContent = 'BibTeX selected. Use your device’s copy command.';
  }
});

// Active section indicator in the sticky project navigation.
const navLinks = $$('.nav-links a');
const navSections = navLinks.map(link => ({ link, section: document.getElementById(link.hash.slice(1)) }));
let navPending = false;
function updateNav() {
  navPending = false;
  const threshold = $('.topbar').getBoundingClientRect().height + 80;
  let current = navSections[0];
  for (const item of navSections) if (item.section.getBoundingClientRect().top <= threshold) current = item;
  for (const item of navSections) {
    if (item === current) item.link.setAttribute('aria-current', 'location');
    else item.link.removeAttribute('aria-current');
  }
}
function requestNavUpdate() {
  if (!navPending) { navPending = true; requestAnimationFrame(updateNav); }
}
window.addEventListener('scroll', requestNavUpdate, { passive: true });
window.addEventListener('resize', requestNavUpdate, { passive: true });
updateNav();

// Opt-in visitor analytics. The decorative outline is always local and is never
// described as observed traffic. A generated site-specific map can be added
// above without modifying the rest of the page.
const visitorButton = $('#visitor-load');
const hasMap = Boolean(VISITOR_WIDGET.mapImage && VISITOR_WIDGET.mapPage);
if (hasMap) {
  visitorButton.textContent = 'Show visit count & map ↗';
  $('#map-status').textContent = 'Visitor map available on request';
}
let visitorLoaded = false;
visitorButton.addEventListener('click', () => {
  if (visitorLoaded || visitorButton.disabled) return;
  visitorButton.disabled = true;
  const counter = $('#visitor-count');
  const status = $('#counter-status');
  status.textContent = 'Loading visit count…';
  const enableRetry = () => {
    counter.hidden = true;
    status.textContent = 'Counter unavailable. Try again later.';
    visitorButton.disabled = false;
  };
  const timeout = window.setTimeout(enableRetry, 12000);
  counter.onload = () => {
    window.clearTimeout(timeout); counter.hidden = false;
    status.textContent = 'Project-page widget loads';
    visitorButton.textContent = 'Visit count loaded';
    visitorLoaded = true; visitorButton.disabled = true;
  };
  counter.onerror = () => { window.clearTimeout(timeout); enableRetry(); };
  // Distinct page_id means the repository badge traffic is not folded in.
  counter.src = VISITOR_WIDGET.badgeUrl;
  if (hasMap) {
    const image = $('#live-map'), link = $('#map-link');
    $('#map-status').textContent = 'Loading geographic map…';
    image.onload = () => {
      link.href = VISITOR_WIDGET.mapPage;
      link.hidden = false;
      $('#world-base').hidden = true;
      $('#map-status').textContent = 'Approximate locations · visitor widget loads';
    };
    image.onerror = () => { $('#map-status').textContent = 'Geographic map unavailable'; };
    image.src = VISITOR_WIDGET.mapImage;
  }
});
