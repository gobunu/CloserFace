'use strict';

// Use a dedicated project-page counter rather than the GitHub README's counter.
// Set mapImage and mapPage to this site's own MapMyVisitors-generated values.
// No geographic data is fabricated and no remote widget is loaded before consent.
const VISITOR_WIDGET = Object.freeze({
  badgeUrl: 'https://visitor-badge.laobi.icu/badge?page_id=gobunu.CloserFace.project-page&right_color=green',
  mapImage: '',
  mapPage: '',
});

const $ = selector => document.querySelector(selector);
const $$ = selector => Array.from(document.querySelectorAll(selector));
const clamp = (v,min,max) => Math.min(max,Math.max(min,v));

// The image and its dividing line provide one accessible comparison control.
for (const stage of $$('[data-wipe]')) {
  let value = Number(stage.dataset.wipe);
  const paint = next => {
    value = Math.round(clamp(next, 0, 100));
    stage.style.setProperty('--split', `${value}%`);
    stage.setAttribute('aria-valuenow', String(value));
    stage.setAttribute('aria-valuetext', `${value}% original, ${100 - value}% CloserFace`);
  };
  let pointer = null;
  const move = e => {
    const rect = stage.getBoundingClientRect();
    paint((e.clientX - rect.left) / rect.width * 100);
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
  stage.addEventListener('keydown', e => {
    let next;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') next = value - 1;
    else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') next = value + 1;
    else if (e.key === 'PageDown') next = value - 10;
    else if (e.key === 'PageUp') next = value + 10;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = 100;
    else return;
    e.preventDefault();
    paint(next);
  });
  paint(value);
}

// Citation copy also works on a plain HTTP preview (Clipboard API fallback).
$('#copy-citation').addEventListener('click', async () => {
  const content = $('#citation').textContent.trim() + '\n';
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
    const range = document.createRange(); range.selectNodeContents($('#citation'));
    const selection = window.getSelection(); selection.removeAllRanges(); selection.addRange(range);
    status.textContent = 'BibTeX selected. Use your device’s copy command.';
  }
});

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
