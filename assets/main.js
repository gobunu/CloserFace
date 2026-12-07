'use strict';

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

// Display a lightweight visitor map with the independent counter's cumulative total.
// The map records the pageview; the second image is display-only (Stats4U's rl=1).
// Load it after the map so both show the same counter without recording a second hit.
const visitorMap = $('#visitor-map-image');
const visitorCount = $('#visitor-count-image');
const privacyOptOut = navigator.globalPrivacyControl === true ||
  ['1', 'yes'].includes(navigator.doNotTrack) || window.doNotTrack === '1';
if (visitorMap && visitorCount && !privacyOptOut) {
  visitorMap.addEventListener('load', () => {
    $('#visitor-statistics').hidden = false;
    visitorCount.addEventListener('load', () => {
      $('#visitor-total').hidden = false;
    }, { once: true });
    visitorCount.src = visitorCount.dataset.src;
  }, { once: true });
  visitorMap.src = visitorMap.dataset.src;
}
