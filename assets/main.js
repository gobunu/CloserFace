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

// Show the same-origin aggregate snapshot immediately, even when third-party
// images are unavailable. A browser with an explicit privacy opt-out sees the
// snapshot without contacting the external statistics service.
const visitorMap = $('#visitor-map-image');
const visitorCount = $('#visitor-count-image');
const snapshotStatus = $('#visitor-snapshot-status');
const privacyOptOut = navigator.globalPrivacyControl === true ||
  ['1', 'yes'].includes(navigator.doNotTrack) || window.doNotTrack === '1';

if (visitorMap && visitorCount && snapshotStatus) {
  // A timestamp describes the read-only cache, not the date of an individual visit.
  if (location.protocol === 'https:' || location.protocol === 'http:') {
    fetch('assets/audience-snapshot.json', { cache: 'no-store' })
      .then(response => response.ok ? response.json() : null)
      .then(snapshot => {
        if (!snapshot || !snapshot.display_only || !snapshot.fetched_at) return;
        const date = new Date(snapshot.fetched_at);
        if (Number.isNaN(date.getTime())) return;
        snapshotStatus.title = 'Saved at ' + date.toISOString().replace('T', ' ').replace('Z', ' UTC');
      })
      .catch(() => { /* The saved images remain visible. */ });
  }

  // Fetch into detached images and reuse those exact elements, so swapping the
  // live map into the page never issues a second counting request. The total
  // uses the provider's read-only rl=1 parameter.
  const loadLiveImage = target => new Promise((resolve, reject) => {
    const image = new Image();
    image.id = target.id;
    image.alt = target.alt;
    image.referrerPolicy = 'no-referrer';
    if (target.hasAttribute('width')) image.width = target.width;
    image.onload = () => image.naturalWidth > 0 ? resolve(image) : reject(new Error('Invalid image'));
    image.onerror = () => reject(new Error('Statistics image unavailable'));
    image.src = target.dataset.src;
  });
  const refreshLive = async () => {
    if (privacyOptOut) return;
    try {
      const liveMap = await loadLiveImage(visitorMap);
      const liveTotal = await loadLiveImage(visitorCount);
      visitorMap.replaceWith(liveMap);
      visitorCount.replaceWith(liveTotal);
      snapshotStatus.hidden = true;
    } catch (_) { /* Keep the genuine saved snapshot; do not retry or bypass blocking. */ }
  };
  if (document.readyState === 'complete') refreshLive();
  else window.addEventListener('load', refreshLive, { once: true });
}
