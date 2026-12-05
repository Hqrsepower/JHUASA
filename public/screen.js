import { api, esc, icon, watch } from './common.js';
import { ruleScenes, showTutorialSlide, tutorialTrack } from './tutorial.js';

const app = document.querySelector('#app');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

const screenIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 7h3v3M7 10V7h3m7 7v3h-3m-4 0H7v-3"/><rect x="3" y="3" width="18" height="18" rx="3"/></svg>';
const exitIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 5H6a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1h7m-2-7h10m-4-4 4 4-4 4"/></svg>';
const arrowIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 6-6 6 6 6"/></svg>';
const soundOnIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5 6 9H2v6h4l5 4V5Z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.8 5.2a9.5 9.5 0 0 1 0 13.6"/></svg>';
const soundOffIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5 6 9H2v6h4l5 4V5Z"/><path d="m22 9-6 6m0-6 6 6"/></svg>';
const boltIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 2 4 14h7l-1 8 10-12h-7l0-8Z"/></svg>';
const bootIcon = '<svg viewBox="0 0 88 88" aria-hidden="true"><path d="M22 14h26l-3 28c6 5 16 8 24 6 5-1 9 2 8 7-1 8-12 16-28 17H22c-6 0-10-4-10-10V24c0-6 4-10 10-10Z" fill="#c92620" stroke="#ffe2a8" stroke-width="4" stroke-linejoin="round"/><path d="M16 24c4-5 11-5 15 0 4-5 11-5 15 0 3 4 4 7 4 7H12s1-3 4-7Z" fill="#fff6df" stroke="#ffe2a8" stroke-width="2.5" stroke-linejoin="round"/><circle cx="77" cy="49" r="5" fill="#f5ca84"/><path d="M16 66h46" stroke="#6a1210" stroke-width="4" stroke-linecap="round"/></svg>';
const ornamentIcon = '<svg viewBox="0 0 56 72" fill="none" aria-hidden="true"><path d="M28 1v22M22 25h12v8H22z"/><circle cx="28" cy="49" r="17"/><path d="M24 49h8m-4-4v8M12 44h8m16 0h8m-32 10h8m16 0h8"/></svg>';
const flakeIcon = '<svg viewBox="0 0 40 40" fill="none" aria-hidden="true"><path d="M20 5v30M7 12.5l26 15m0-15-26 15M15 9l5 5 5-5m-10 22 5-5 5 5m8-14-7-2 2-7M7 23l7 2-2 7M7 17l7-2-2-7m21 15-7 2 2 7"/></svg>';

const phaseLabel = {
  lobby: 'Lobby open',
  live: 'Game live',
  paused: 'Game paused',
  ended: 'Round complete',
};

let snapshot;
let serverOffset = 0;
let lastClock = 0;
let phase;
let view = '';
let notice = '';
let stopWatching;

let displayRoot;
let stage;
let status;
let connection;
let headerTimer;
let countdown;
let lastCountdownSec = null;

let currentSceneKind = '';
let currentWinnerId = null;
let renderedVerdict = undefined;
let summaryLayout;
let summaryPage = 0;
let summaryPageCount = 1;
let lastSummaryActivity = 0;
let gameOverStartedAt = new Map();
let hasPaintedOnce = false;
let lobbyRosterKey = '';
let seenLobbyIds = new Set();
let lobbyRosterRoundId = '';
let activeSceneTimers = [];
let lastPlayedAlert = null;

function clearSceneTimers() {
  while (activeSceneTimers.length) {
    window.clearTimeout(activeSceneTimers.pop());
  }
}

function scheduleSceneCue(fn, delayMs) {
  if (!Number.isFinite(delayMs) || delayMs < 0) return;
  const timerId = window.setTimeout(fn, delayMs);
  activeSceneTimers.push(timerId);
}

// --- Optional Web Audio API Synthesized Sound Effects ---
let soundEnabled = false;
let audioCtx = null;

function ensureAudioContext() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === 'suspended') {
      void audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  } catch {
    return null;
  }
}

function playTone(ctx, { type = 'triangle', freq, endFreq, start = 0, duration = 0.25, gain = 0.08, filterFreq = 2600 }) {
  try {
    const t0 = ctx.currentTime + start;
    const t1 = t0 + duration;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq && endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t1);
    }

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(filterFreq, t0);

    env.gain.setValueAtTime(0.0001, t0);
    env.gain.linearRampToValueAtTime(gain, t0 + Math.min(0.025, duration * 0.2));
    env.gain.exponentialRampToValueAtTime(0.0001, t1);

    osc.connect(filter);
    filter.connect(env);
    env.connect(ctx.destination);

    osc.start(t0);
    osc.stop(t1 + 0.02);
  } catch {}
}

function playSound(kind) {
  if (!soundEnabled) return;
  const ctx = ensureAudioContext();
  if (!ctx) return;

  try {
    if (kind === 'toggle') {
      playTone(ctx, { type: 'sine', freq: 523.25, start: 0, duration: 0.14, gain: 0.055 });
      playTone(ctx, { type: 'sine', freq: 783.99, start: 0.08, duration: 0.22, gain: 0.055 });
    } else if (kind === 'compromised' || kind === 'eliminated') {
      // Dramatic Among Us-inspired emergency alert stab
      playTone(ctx, { type: 'sine', freq: 130, endFreq: 52, start: 0, duration: 0.55, gain: 0.14, filterFreq: 420 });
      playTone(ctx, { type: 'sawtooth', freq: 440, start: 0.01, duration: 0.22, gain: 0.065, filterFreq: 1600 });
      playTone(ctx, { type: 'sawtooth', freq: 466.16, start: 0.01, duration: 0.22, gain: 0.055, filterFreq: 1500 });
      playTone(ctx, { type: 'sawtooth', freq: 622.25, start: 0.24, duration: 0.34, gain: 0.06, filterFreq: 1800 });
      playTone(ctx, { type: 'triangle', freq: 220, endFreq: 146.83, start: 0.26, duration: 0.52, gain: 0.08, filterFreq: 900 });
    } else if (kind === 'game_over') {
      // Deep festive gong & warm golden resolving chord
      playTone(ctx, { type: 'sine', freq: 146.83, endFreq: 130.81, start: 0, duration: 1.5, gain: 0.13, filterFreq: 700 });
      [261.63, 329.63, 392.0, 493.88, 587.33].forEach((freq, i) => {
        playTone(ctx, { type: 'triangle', freq, start: 0.06 + i * 0.07, duration: 1.25 - i * 0.08, gain: 0.05, filterFreq: 2400 });
      });
    } else if (kind === 'winner') {
      // Joyful festive fanfare arpeggio
      [523.25, 659.25, 783.99, 987.77, 1046.5].forEach((freq, i) => {
        playTone(ctx, { type: 'triangle', freq, start: i * 0.085, duration: i === 4 ? 0.85 : 0.34, gain: 0.065, filterFreq: 3200 });
        playTone(ctx, { type: 'sine', freq: freq * 2, start: i * 0.085 + 0.01, duration: 0.22, gain: 0.018, filterFreq: 4500 });
      });
    } else if (kind === 'awards') {
      // Prestigious golden award triad
      [392.0, 523.25, 659.25, 783.99].forEach((freq, i) => {
        playTone(ctx, { type: 'triangle', freq, start: i * 0.09, duration: i === 3 ? 0.9 : 0.4, gain: 0.06, filterFreq: 2800 });
      });
    } else if (kind === 'verified') {
      // Sparkling victory confirmation chime
      [587.33, 739.99, 880.0, 1174.66].forEach((freq, i) => {
        playTone(ctx, { type: 'sine', freq, start: i * 0.065, duration: 0.45, gain: 0.065, filterFreq: 3800 });
      });
    } else if (kind === 'disputed') {
      // Playful descending "busted" motif
      playTone(ctx, { type: 'triangle', freq: 349.23, endFreq: 329.63, start: 0, duration: 0.22, gain: 0.08, filterFreq: 1400 });
      playTone(ctx, { type: 'triangle', freq: 311.13, endFreq: 277.18, start: 0.22, duration: 0.26, gain: 0.08, filterFreq: 1200 });
      playTone(ctx, { type: 'sawtooth', freq: 246.94, endFreq: 207.65, start: 0.46, duration: 0.48, gain: 0.055, filterFreq: 900 });
    } else if (kind === 'approved') {
      // Dramatic gavel slam + triumphant match-confirmed chord
      playTone(ctx, { type: 'sine', freq: 165, endFreq: 68, start: 0, duration: 0.28, gain: 0.13, filterFreq: 480 });
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
        playTone(ctx, { type: 'triangle', freq, start: 0.04 + i * 0.055, duration: 0.42, gain: 0.065, filterFreq: 3400 });
      });
    } else if (kind === 'eject') {
      // Boot thwack + comic ejection swoosh out of the game
      playTone(ctx, { type: 'sine', freq: 190, endFreq: 52, start: 0, duration: 0.22, gain: 0.14, filterFreq: 520 });
      playTone(ctx, { type: 'triangle', freq: 380, endFreq: 980, start: 0.04, duration: 0.24, gain: 0.07, filterFreq: 2800 });
      playTone(ctx, { type: 'sine', freq: 920, endFreq: 165, start: 0.26, duration: 0.62, gain: 0.07, filterFreq: 2200 });
    } else if (kind === 'tick') {
      playTone(ctx, { type: 'sine', freq: 880, start: 0, duration: 0.08, gain: 0.04, filterFreq: 2200 });
    } else if (kind === 'tick-final') {
      playTone(ctx, { type: 'triangle', freq: 1174.66, start: 0, duration: 0.25, gain: 0.065, filterFreq: 3000 });
    }
  } catch {}
}

function updateSoundButton() {
  const button = document.querySelector('#projection-sound');
  if (!button) return;
  button.innerHTML = soundEnabled ? soundOnIcon : soundOffIcon;
  button.setAttribute('aria-pressed', String(soundEnabled));
  const label = soundEnabled ? 'Mute sound effects' : 'Enable sound effects';
  button.setAttribute('aria-label', label);
  button.title = label;
  button.classList.toggle('is-active', soundEnabled);
}

function toggleSound() {
  soundEnabled = !soundEnabled;
  updateSoundButton();
  if (soundEnabled) {
    ensureAudioContext();
    playSound('toggle');
  }
}

// --- Utilities ---
function isUnauthorized(error) {
  return error?.status === 401 || error?.statusCode === 401;
}

function clock(value) {
  if (typeof value === 'number') return value;
  if (typeof value === 'string') return Date.parse(value);
  return NaN;
}

function getNow() {
  lastClock = Math.max(lastClock, Date.now() + serverOffset);
  return lastClock;
}

function avatarSrc(avatar, fallback = 'agent') {
  const safe = typeof avatar === 'string' && /^[a-z0-9-]+$/i.test(avatar.trim()) ? avatar.trim() : fallback;
  return `/art/${safe}.svg`;
}

function extractMission(mission, missionTitle) {
  const rawTitle = typeof mission === 'object' && mission ? mission.title : missionTitle;
  const rawDesc = typeof mission === 'object' && mission ? mission.description : mission;
  const title = typeof rawTitle === 'string' ? rawTitle.trim() : '';
  const desc = typeof rawDesc === 'string' ? rawDesc.trim() : '';
  return {
    title: title && title !== desc ? title : '',
    description: desc || title,
  };
}

function formatClockMs(ms) {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const hours = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (hours > 0) {
    return `${hours}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function formatElapsed(ms) {
  if (!Number.isFinite(ms) || ms < 0) return '';
  const totalSec = Math.max(0, Math.round(ms / 1000));
  const hours = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (hours > 0) return `${hours}h ${mins}m ${secs}s`;
  if (mins > 0) return `${mins}m ${secs}s`;
  return `${secs}s`;
}

function computeTimerState(round, now) {
  const timer = round?.timer;
  if (!timer?.enabled) return null;
  const currentPhase = round.phase;
  if (currentPhase === 'ended') return null;

  let remainingMs;
  if (timer.running && timer.endsAt) {
    const endMs = clock(timer.endsAt);
    remainingMs = Number.isFinite(endMs) ? Math.max(0, endMs - now) : Math.max(0, Number(timer.remainingMs) || 0);
  } else if (Number.isFinite(timer.remainingMs)) {
    remainingMs = Math.max(0, timer.remainingMs);
  } else {
    remainingMs = Math.max(0, (Number(timer.durationSec) || 0) * 1000);
  }

  const expired = Boolean(timer.expired || (remainingMs <= 0 && (currentPhase === 'live' || currentPhase === 'paused')));
  const running = Boolean(!expired && timer.running && currentPhase === 'live');
  const paused = Boolean(!expired && (currentPhase === 'paused' || (!timer.running && currentPhase === 'live')));
  const lobby = currentPhase === 'lobby';
  const urgent = Boolean(running && remainingMs > 0 && remainingMs <= 60000);
  const text = expired ? '00:00' : formatClockMs(remainingMs);
  const mode = expired ? 'expired' : urgent ? 'urgent' : paused ? 'paused' : lobby ? 'lobby' : 'running';

  return { remainingMs, text, expired, running, paused, lobby, urgent, mode };
}

function elapsedStyle(elapsed) {
  return `style="--elapsed:${-Math.min(180, Math.max(0, elapsed) / 1000)}s"`;
}

// --- Ambient Stage Fittings ---
function fittings() {
  const lights = Array.from({ length: 23 }, (_, index) => (
    `<i style="--order:${index};--strand:${Math.sin((index / 22) * Math.PI) * 18}px"></i>`
  )).join('');
  const snow = Array.from({ length: 42 }, (_, index) => {
    const x = ((index * 227 + 31) % 997) / 10;
    const duration = 10 + ((index * 53) % 16);
    const delay = -((index * 87) % 191) / 10;
    const size = 2 + ((index * 5) % 7);
    return `<i style="--snow-x:${x}%;--snow-s:${size}px;--snow-d:${duration}s;--snow-delay:${delay}s"></i>`;
  }).join('');
  return `<div class="projection-fittings" aria-hidden="true">
    <div class="projection-aurora"></div>
    <div class="projection-lights">${lights}</div>
    <i class="projection-ornament projection-ornament-left">${ornamentIcon}</i>
    <i class="projection-ornament projection-ornament-right">${ornamentIcon}</i>
    <i class="projection-flake projection-flake-left">${flakeIcon}</i>
    <i class="projection-flake projection-flake-right">${flakeIcon}</i>
    <div class="projection-snow">${snow}</div>
    <div class="projection-frame"></div>
  </div>`;
}

function confettiBurst(count = 36, extraClass = '') {
  return `<div class="projection-confetti ${extraClass}" aria-hidden="true">${Array.from({ length: count }, (_, index) => {
    const x = ((index * 277 + 17) % 1000) / 10;
    const delay = ((index * 19) % 14) / 16;
    const rotate = (index * 137) % 360;
    const drift = ((index % 7) - 3) * 3.5;
    return `<i style="--confetti-x:${x}%;--confetti-delay:${delay}s;--confetti-rotate:${rotate}deg;--confetti-drift:${drift}vw"></i>`;
  }).join('')}</div>`;
}

function sparkles(count = 10) {
  return `<div class="projection-sparkles" aria-hidden="true">${Array.from({ length: count }, (_, index) => {
    const angle = (index / count) * 360;
    const radius = 48 + (index % 3) * 8;
    const delay = (index * 0.37) % 2.6;
    return `<i style="--sp-angle:${angle}deg;--sp-radius:${radius}%;--sp-delay:${delay}s">✦</i>`;
  }).join('')}</div>`;
}

function embers(count = 28) {
  return `<div class="projection-embers" aria-hidden="true">${Array.from({ length: count }, (_, index) => {
    const x = ((index * 313 + 29) % 991) / 10;
    const size = 3 + (index % 6);
    const dur = 5 + ((index * 23) % 7);
    const delay = -((index * 47) % 70) / 10;
    return `<i style="--em-x:${x}%;--em-s:${size}px;--em-d:${dur}s;--em-delay:${delay}s"></i>`;
  }).join('')}</div>`;
}

// --- Gate & Shell ---
function openGate(errorText = '') {
  stopWatching?.();
  stopWatching = undefined;
  clearSceneTimers();
  lastPlayedAlert = null;
  snapshot = undefined;
  lastClock = 0;
  phase = undefined;
  displayRoot = undefined;
  stage = undefined;
  status = undefined;
  connection = undefined;
  headerTimer = undefined;
  countdown = undefined;
  summaryLayout = undefined;
  currentSceneKind = '';
  currentWinnerId = null;
  renderedVerdict = undefined;
  hasPaintedOnce = false;
  view = 'gate';

  app.innerHTML = `<main class="projection projection-gate">
    ${fittings()}
    <section class="projection-gate-card">
      <img src="/art/emblem.svg" alt="" width="78" height="78">
      <p class="eyebrow">JHU ASA presents</p>
      <h1>Presentation<br>screen</h1>
      <p>Enter the presentation password from your event organizer.</p>
      <form id="projection-login">
        <label for="projection-password">Presentation password</label>
        <input id="projection-password" type="password" name="password" required autocomplete="current-password" aria-describedby="projection-auth-error">
        <p id="projection-auth-error" class="projection-auth-error" role="alert">${esc(errorText)}</p>
        <button class="button primary" type="submit">Open presentation</button>
      </form>
      <a href="/">Back to player entry</a>
    </section>
  </main>`;

  const form = document.querySelector('#projection-login');
  const errorNode = document.querySelector('#projection-auth-error');
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const button = form.querySelector('button');
    errorNode.textContent = '';
    button.disabled = true;
    button.textContent = 'Opening presentation…';
    try {
      await api('/api/screen/login', { password: new FormData(form).get('password') });
      openProjection();
    } catch (error) {
      errorNode.textContent = error.message || 'The presentation could not be opened. Try again.';
      form.querySelector('input').focus();
    } finally {
      button.disabled = false;
      button.textContent = 'Open presentation';
    }
  });
}

function openProjection() {
  stopWatching?.();
  view = '';
  hasPaintedOnce = false;
  currentSceneKind = '';
  currentWinnerId = null;
  renderedVerdict = undefined;

  app.innerHTML = `<main class="projection projection-display" data-mode="default">
    ${fittings()}
    <header class="projection-header">
      <span class="projection-brand">JHU ASA <span>presents</span></span>
      <div id="projection-header-timer" class="projection-header-timer" hidden aria-live="off">
        <span class="projection-timer-dot" aria-hidden="true"></span>
        <span class="projection-timer-digits">00:00</span>
        <span class="projection-timer-tag"></span>
      </div>
      <div class="projection-controls">
        <span id="projection-connection" class="projection-connection" role="status"></span>
        <button class="projection-tool" id="projection-sound" type="button" aria-pressed="false" title="Enable sound effects" aria-label="Enable sound effects">${soundOffIcon}</button>
        <button class="projection-tool" id="projection-fullscreen" type="button" title="Enter full screen" aria-label="Enter full screen">${screenIcon}</button>
        <button class="projection-tool" id="projection-exit" type="button" title="Sign out of presentation" aria-label="Sign out of presentation">${exitIcon}</button>
        <button class="projection-tool" id="projection-help" type="button" title="How to play" aria-label="How to play" aria-haspopup="dialog">${icon('help')}</button>
      </div>
    </header>
    <div id="projection-stage" class="projection-stage" aria-live="polite" aria-atomic="false">
      <p class="projection-connecting" role="status">Connecting to Santa’s workshop…</p>
    </div>
    <footer class="projection-footer">
      <span class="projection-year">Christmas 2026</span>
      <span class="projection-status" id="projection-status" role="status"><i></i><span>Connecting</span></span>
    </footer>
  </main>`;

  displayRoot = document.querySelector('.projection-display');
  stage = document.querySelector('#projection-stage');
  status = document.querySelector('#projection-status');
  connection = document.querySelector('#projection-connection');
  headerTimer = document.querySelector('#projection-header-timer');
  notice = '';

  // CSP-safe avatar image fallback handler
  stage.addEventListener('error', (event) => {
    const img = event.target;
    if (!(img instanceof HTMLImageElement)) return;
    const fallback = img.dataset.fallback;
    if (fallback && !img.dataset.fallbackApplied) {
      img.dataset.fallbackApplied = '1';
      img.src = fallback;
    }
  }, true);

  updateSoundButton();
  document.querySelector('#projection-sound').addEventListener('click', toggleSound);

  const fullButton = document.querySelector('#projection-fullscreen');
  if (!document.documentElement.requestFullscreen && !document.documentElement.webkitRequestFullscreen) {
    fullButton.hidden = true;
  }
  fullButton.addEventListener('click', toggleFullscreen);
  document.querySelector('#projection-help').addEventListener('click', openRules);

  const exitButton = document.querySelector('#projection-exit');
  exitButton.addEventListener('click', async () => {
    exitButton.disabled = true;
    try {
      await api('/api/screen/logout', {});
      if (document.fullscreenElement || document.webkitFullscreenElement) {
        try { await (document.exitFullscreen || document.webkitExitFullscreen).call(document); } catch {}
      }
      openGate();
    } catch (error) {
      if (isUnauthorized(error)) openGate();
      else setConnection(error.message || 'Sign-out failed. Try again.');
    } finally {
      exitButton.disabled = false;
    }
  });

  stopWatching = watch('/api/screen', update, (error) => {
    if (isUnauthorized(error)) openGate();
    else setConnection('Reconnecting to game…');
  });
}

function openRules() {
  const dialog = document.createElement('dialog');
  dialog.className = 'projection-rules';
  dialog.setAttribute('aria-label', 'How to play');
  dialog.innerHTML = `<button class="projection-tool projection-rules-close" type="button" aria-label="Close tutorial" autofocus>${icon('close')}</button>
    ${tutorialTrack(([title, description, art], index) => `<div class="projection-rules-slide">
      <img src="${art}" alt="" width="384" height="384" draggable="false">
      <div><p class="eyebrow">${index + 1} of ${ruleScenes.length}</p>
      <h2>${esc(title)}</h2><p>${esc(description)}</p></div></div>`)}
    <div class="projection-rules-nav">
      <button class="button secondary" type="button" data-rules-back disabled>Back</button>
      <button class="button primary" type="button" data-rules-next>Next</button>
    </div>`;

  const back = dialog.querySelector('[data-rules-back]');
  const next = dialog.querySelector('[data-rules-next]');
  let index = 0;
  function showStep() {
    showTutorialSlide(dialog, index);
    back.disabled = index === 0;
    next.textContent = index === ruleScenes.length - 1 ? 'Done' : 'Next';
  }

  dialog.querySelector('.projection-rules-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => dialog.remove(), { once: true });
  back.addEventListener('click', () => { index -= 1; showStep(); });
  next.addEventListener('click', () => {
    if (index === ruleScenes.length - 1) dialog.close();
    else { index += 1; showStep(); }
  });
  app.append(dialog);
  dialog.showModal();
}

async function toggleFullscreen() {
  try {
    if (document.fullscreenElement || document.webkitFullscreenElement) {
      await (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    } else {
      const root = document.documentElement;
      await (root.requestFullscreen || root.webkitRequestFullscreen).call(root);
    }
  } catch {
    setConnection('Full screen is unavailable in this browser.');
  }
}

function updateFullscreenButton() {
  const button = document.querySelector('#projection-fullscreen');
  if (!button) return;
  const fullscreen = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
  const label = fullscreen ? 'Exit full screen' : 'Enter full screen';
  button.setAttribute('aria-label', label);
  button.title = label;
}

function setConnection(message) {
  if (message === notice || !connection) return;
  notice = message;
  connection.textContent = message;
}

function update(data) {
  if (!stage) return;
  snapshot = data;
  const serverTime = clock(data.serverTime);
  if (Number.isFinite(serverTime)) serverOffset = serverTime - Date.now();

  const currentPhase = data.round?.phase;
  if (currentPhase !== phase) {
    phase = currentPhase;
    status.dataset.phase = phase || '';
    status.lastElementChild.textContent = phaseLabel[phase] || 'Connected';
  }
  setConnection('');
  paint();
}

// --- Scenes ---
function logo() {
  return `<h1 class="projection-logo"><span class="projection-logo-first">Santa’s</span><span class="projection-logo-main">Secret</span><span class="projection-logo-last">Mission</span></h1>`;
}

function idleScene() {
  const isLobby = phase === 'lobby';
  const label = phase === 'live' ? 'Who’s hiding a secret?' :
    phase === 'ended' ? 'Round complete' : 'Waiting for Santa’s signal';
  return `<section class="projection-idle projection-scene ${isLobby ? 'is-lobby' : ''}">
    <div class="projection-idle-hero">
      <div class="projection-idle-copy">
        ${logo()}
        <p class="projection-subtitle"><i></i>${label}<i></i></p>
        <div id="projection-stage-timer" class="projection-stage-timer" hidden aria-live="off">
          <span class="projection-stage-timer-dot" aria-hidden="true"></span>
          <span class="projection-stage-timer-digits">00:00</span>
          <span class="projection-stage-timer-tag"></span>
        </div>
      </div>
      <img class="projection-idle-art" src="/art/agent.svg" alt="" width="680" height="610">
    </div>
    ${isLobby ? `<aside id="projection-lobby-roster" class="projection-lobby-roster" aria-label="Joined agents">
      <div class="projection-lobby-bar">
        <span class="projection-lobby-count" data-lobby-count><i></i><b>0</b> Agents joined</span>
        <span class="projection-lobby-hint">Join on your phone to appear on screen</span>
      </div>
      <ul class="projection-lobby-grid" data-lobby-grid></ul>
    </aside>` : ''}
  </section>`;
}

function pausedScene(pausedByAlert) {
  if (pausedByAlert) {
    return `<section class="projection-message projection-scene projection-paused-alert">
      <div class="projection-alert-badge-icon" aria-hidden="true">${icon('alert')}</div>
      <p class="projection-kicker projection-kicker-alert">Mission alert · Paused</p>
      <h1>Game paused</h1>
      <p>Cover blown! Take a breath — waiting for Santa’s signal to resume.</p>
    </section>`;
  }
  return `<section class="projection-message projection-scene">
    <img class="projection-message-icon" src="/art/emblem.svg" alt="" width="100" height="100">
    <h1>Game paused</h1>
    <p>Stay undercover. Your mission will resume soon.</p>
  </section>`;
}

function alertRibbon(text) {
  const chunk = `<span>${esc(text)}</span><i>✦</i>`;
  return `<div class="projection-alert-ribbon-track">${chunk.repeat(10)}</div>`;
}

function eliminationScene(event, age, durationMs) {
  const compromised = event.type === 'compromised';
  const missionInfo = extractMission(event.mission, event.missionTitle);
  const accusation = typeof event.accusation === 'string' ? event.accusation.trim() : '';
  const quip = (typeof event.quip === 'string' && event.quip.trim())
    ? event.quip.trim()
    : (compromised ? 'Sucks to suck — better luck next year!' : 'Two strikes, you’re out — better luck next year!');
  const ribbonText = compromised ? '⚠ MISSION ALERT · AGENT REPORTED ⚠' : '⚠ AGENT ELIMINATED · OUT OF LIVES ⚠';
  const impactTitle = compromised ? 'MISSION ALERT' : 'AGENT ELIMINATED';
  const impactSub = compromised ? 'AGENT REPORTED!' : 'OUT OF LIVES!';
  const impactNote = compromised ? 'Anonymous tip under review…' : 'Final life lost!';
  const portraitSrc = avatarSrc(event.avatar, 'caught');
  const stampText = compromised ? 'CAUGHT!' : 'ELIMINATED';
  const statusPill = compromised ? 'Anonymous report · Target exposed' : 'Out of lives';
  const durationSec = Number.isFinite(durationMs) && durationMs > 0 ? durationMs / 1000 : 10;
  const pace = Math.min(1, Math.max(0.45, durationSec / 8));
  const sceneStyle = `style="--elapsed:${-Math.min(180, Math.max(0, age) / 1000)}s;--pace:${pace.toFixed(3)}"`;
  const hasAccusation = Boolean(compromised && accusation);

  return `<section class="projection-alert-scene projection-scene ${compromised ? 'is-compromised' : 'is-eliminated'} ${hasAccusation ? 'has-accusation' : ''}" ${sceneStyle}>
    <div class="projection-alert-vignette" aria-hidden="true"></div>
    <div class="projection-alert-ribbon projection-alert-ribbon-top" aria-hidden="true">${alertRibbon(ribbonText)}</div>
    <div class="projection-alert-ribbon projection-alert-ribbon-bottom" aria-hidden="true">${alertRibbon(ribbonText)}</div>

    <div class="projection-alert-impact" aria-hidden="true">
      <div class="projection-alert-flash"></div>
      <div class="projection-alert-rings"><i></i><i></i><i></i></div>
      <div class="projection-alert-impact-banner">
        <span class="projection-alert-impact-kicker">⚠ ${impactTitle} ⚠</span>
        <strong>${impactSub}</strong>
        <em class="projection-alert-impact-note">${impactNote}</em>
      </div>
      <div class="projection-envelope">
        <div class="projection-envelope-back"></div>
        <div class="projection-envelope-letter"><span></span><span></span><span></span></div>
        <div class="projection-envelope-front"></div>
        <div class="projection-envelope-flap"></div>
        <span class="projection-envelope-seal">✦</span>
      </div>
    </div>

    <div class="projection-alert-reveal">
      <div class="projection-alert-portrait-wrap">
        <div class="projection-alert-medallion">
          <div class="projection-ejected-hole" aria-hidden="true">
            <span class="projection-ejected-x">✕</span>
            <strong>EJECTED</strong>
            <span>Kicked out of the game</span>
          </div>
          <div class="projection-eject-impact" aria-hidden="true">
            <span class="projection-eject-burst"></span>
            <i class="projection-eject-spark s1">✦</i>
            <i class="projection-eject-spark s2">✸</i>
            <i class="projection-eject-spark s3">★</i>
            <i class="projection-eject-spark s4">✦</i>
            <b class="projection-eject-word">BOOTED!</b>
          </div>
          <div class="projection-eject-boot" aria-hidden="true">${bootIcon}</div>
          <div class="projection-alert-elf-actor">
            <img src="${portraitSrc}" data-fallback="/art/caught.svg" alt="" width="340" height="340">
          </div>
        </div>
        <span class="projection-slammed-stamp">${stampText}</span>
      </div>

      <div class="projection-alert-details">
        <p class="projection-alert-status-pill">${statusPill}</p>
        <h1>${esc(event.name || 'Agent')}</h1>

        ${compromised ? `<div class="projection-report-case">
          ${hasAccusation ? `<div class="projection-accusation-card">
            <div class="projection-accusation-head">
              <span class="projection-accusation-label">Reported For</span>
              <span class="projection-anon-chip">Anonymous tip</span>
            </div>
            <p class="projection-accusation-text">“${esc(accusation)}”</p>
          </div>` : ''}

          <div class="projection-approved-verdict" role="status">
            <span class="projection-approved-glow" aria-hidden="true"></span>
            <span class="projection-approved-badge">✓ APPROVED · MATCH CONFIRMED!</span>
          </div>

          ${missionInfo.description ? `<div class="projection-revealed-mission">
            <span class="projection-dossier-label">The Real Secret Mission</span>
            ${missionInfo.title ? `<strong class="projection-dossier-title">${esc(missionInfo.title)}</strong>` : ''}
            <p>${esc(missionInfo.description)}</p>
          </div>` : ''}
        </div>` : `<div class="projection-classified-badge">
          ${icon('lock')}
          <div>
            <strong>Classified</strong>
            <span>Secret mission remains classified</span>
          </div>
        </div>`}

        <p class="projection-alert-quip">“${esc(quip)}”</p>
      </div>
    </div>

    <div class="projection-alert-pause-note" aria-live="polite">
      <i></i><span>Game paused · Waiting for Santa’s signal to resume</span>
    </div>
  </section>`;
}

function announcementScene(event, age) {
  return `<section class="projection-message projection-scene projection-announcement" ${elapsedStyle(age)}>
    <img class="projection-message-icon" src="/art/emblem.svg" alt="" width="100" height="100">
    <h1>${esc(event.title || 'Workshop announcement')}</h1>
    ${event.message ? `<p>${esc(event.message)}</p>` : ''}
  </section>`;
}

function countdownScene() {
  return `<section class="projection-message projection-scene projection-countdown">
    <h1>Countdown</h1>
    <p id="projection-countdown" class="projection-countdown-number" role="timer" aria-live="off"></p>
  </section>`;
}

function gameOverSummaryMarkup(summary) {
  if (!summary) return '';
  const players = summary.players;
  const survivors = summary.survivors;
  if (players == null && survivors == null) return '';
  return `<div class="projection-gameover-pill">
    <span><b>${esc(players ?? 0)}</b> Agents</span>
    <i>✦</i>
    <span><b>${esc(survivors ?? 0)}</b> Undercover Survivors</span>
  </div>`;
}

function gameOverScene(event, summary, age) {
  const subtitle = (event?.type === 'game_over' && typeof event.message === 'string' && event.message.trim())
    ? event.message.trim()
    : 'Time’s up! Eyes on the stage — winner reveal coming up next.';
  return `<section class="projection-gameover projection-scene" ${elapsedStyle(age)}>
    <div class="projection-sunburst" aria-hidden="true"></div>
    ${embers(28)}
    <div class="projection-gameover-burst" aria-hidden="true"><i></i><i></i></div>
    <div class="projection-gameover-body">
      <p class="projection-kicker projection-gameover-kicker">Santa’s Secret Mission · Round Complete</p>
      <h1 class="projection-gameover-title">GAME OVER</h1>
      <p class="projection-gameover-sub">${esc(subtitle)}</p>
      <div id="projection-gameover-summary" class="projection-gameover-summary">
        ${gameOverSummaryMarkup(summary)}
      </div>
    </div>
  </section>`;
}

function verdictMarkup(verdict) {
  if (verdict === 'verified') {
    return `<div class="projection-verdict-stamp is-verified" role="status"><span>✦ CROWD VERIFIED ✦</span></div>`;
  }
  if (verdict === 'disputed') {
    return `<div class="projection-verdict-stamp is-disputed" role="status"><span>✗ BUSTED BY THE CROWD</span></div>`;
  }
  return '';
}

function winnerSpotlightScene(results, finale) {
  const winners = Array.isArray(results?.winners) ? results.winners : [];
  if (!winners.length) {
    return `<section class="projection-spotlight projection-spotlight-empty projection-scene">
      <div class="projection-spotlight-beams" aria-hidden="true"><i></i><i></i></div>
      <div class="projection-empty-winner-card">
        <img class="projection-message-icon" src="/art/emblem.svg" alt="" width="108" height="108">
        <p class="projection-kicker">Santa’s Secret Mission · Final Reveal</p>
        <h1>No Undercover Winners This Round</h1>
        <p class="projection-no-winner">To win, an agent had to finish their mission and stay undercover until the end.</p>
        ${results ? `<div class="projection-result-summary">
          <span><b>${esc(results.players ?? 0)}</b> Players</span>
          <span><b>${esc(results.survivors ?? 0)}</b> Survivors</span>
          <span><b>0</b> Winners</span>
        </div>` : ''}
      </div>
    </section>`;
  }

  const index = Math.max(0, Math.min(winners.length - 1, Number(finale?.winnerIndex) || 0));
  const winner = winners[index];
  const missionInfo = extractMission(winner.mission, winner.missionTitle);
  const portraitSrc = avatarSrc(winner.avatar, 'celebrate');
  const elapsedText = formatElapsed(winner.elapsedMs);
  const verdict = finale?.verdicts?.[winner.id] ?? null;

  return `<section class="projection-spotlight projection-scene">
    <div class="projection-spotlight-beams" aria-hidden="true"><i></i><i></i></div>
    <div class="projection-spotlight-ring-pulse" aria-hidden="true"></div>
    ${embers(22)}
    <div id="projection-verdict-confetti" class="projection-verdict-confetti-layer" aria-hidden="true"></div>

    <div class="projection-spotlight-top">
      <span class="projection-finalist-badge">✦ FINALIST ${index + 1} OF ${winners.length} ✦</span>
    </div>

    <div class="projection-spotlight-grid">
      <div class="projection-hero-column">
        <div class="projection-hero-medallion">
          <div class="projection-hero-halo" aria-hidden="true"></div>
          ${sparkles(10)}
          <img src="${portraitSrc}" data-fallback="/art/celebrate.svg" alt="" width="360" height="360">
        </div>
        ${elapsedText ? `<span class="projection-hero-time">${icon('clock')} Completed in ${esc(elapsedText)}</span>` : ''}
      </div>

      <div class="projection-stage-column">
        <p class="projection-kicker">Undercover Finalist</p>
        <h1 class="projection-winner-name">${esc(winner.name || 'Agent')}</h1>

        ${missionInfo.description ? `<div class="projection-mission-dossier">
          <span class="projection-dossier-label">Secret Mission</span>
          ${missionInfo.title ? `<strong class="projection-dossier-title">${esc(missionInfo.title)}</strong>` : ''}
          <p>${esc(missionInfo.description)}</p>
        </div>` : ''}

        <div class="projection-stage-callout">
          <span class="projection-callout-star" aria-hidden="true">✦</span>
          <p>Step up to the stage! Explain how you pulled it off — crowd votes if it counts!</p>
        </div>

        <div id="projection-verdict-slot" class="projection-verdict-slot">
          ${verdictMarkup(verdict)}
        </div>
      </div>
    </div>
  </section>`;
}

function fastestAwardCard(fastest, isSolo) {
  if (!fastest) {
    return `<article class="projection-award-card is-fastest ${isSolo ? 'is-solo' : 'is-duo'} is-empty">
      <div class="projection-award-badge">${boltIcon}<span>Fastest Mission Completion</span></div>
      <div class="projection-award-empty-body">
        <img src="/art/emblem.svg" alt="" width="88" height="88">
        <h2>No Completions This Round</h2>
        <p>No agent finished their secret mission before the clock ran out.</p>
      </div>
    </article>`;
  }

  const missionInfo = extractMission(fastest.mission, fastest.missionTitle);
  const elapsedText = formatElapsed(fastest.elapsedMs);
  const portraitSrc = avatarSrc(fastest.avatar, 'celebrate');

  return `<article class="projection-award-card is-fastest ${isSolo ? 'is-solo' : 'is-duo'}">
    <div class="projection-award-badge">${boltIcon}<span>Fastest Mission Completion</span></div>
    <div class="projection-award-body">
      <div class="projection-award-medallion">
        <div class="projection-hero-halo" aria-hidden="true"></div>
        <img src="${portraitSrc}" data-fallback="/art/celebrate.svg" alt="" width="280" height="280">
      </div>
      <div class="projection-award-copy">
        <h2>${esc(fastest.name || 'Agent')}</h2>
        <p class="projection-award-metric">${elapsedText ? `Completed in ${esc(elapsedText)}` : 'First to Complete'}</p>
        ${missionInfo.description ? `<div class="projection-award-dossier">
          ${missionInfo.title ? `<strong>${esc(missionInfo.title)}</strong>` : ''}
          <p>${esc(missionInfo.description)}</p>
        </div>` : ''}
        ${fastest.status === 'eliminated' ? '<span class="projection-award-note">Caught later — still the fastest finish!</span>' : ''}
      </div>
    </div>
  </article>`;
}

function detectiveAwardCard(detective, isSolo) {
  const winners = Array.isArray(detective?.winners) ? detective.winners : [];
  if (!detective || !winners.length) {
    return `<article class="projection-award-card is-detective ${isSolo ? 'is-solo' : 'is-duo'} is-empty">
      <div class="projection-award-badge">${icon('search')}<span>Best Detective · Most Approved</span></div>
      <div class="projection-award-empty-body">
        <img src="/art/detective.svg" alt="" width="110" height="110">
        <h2>Every Agent Stayed Hidden</h2>
        <p>No reports were approved during this round.</p>
      </div>
    </article>`;
  }

  const count = Number(detective.count) || 0;
  const countLabel = `${count} ${count === 1 ? 'Agent' : 'Agents'} Caught`;
  const isTie = winners.length > 1;

  if (!isTie) {
    const solo = winners[0];
    const portraitSrc = avatarSrc(solo.avatar, 'detective');
    return `<article class="projection-award-card is-detective ${isSolo ? 'is-solo' : 'is-duo'}">
      <div class="projection-award-badge">${icon('search')}<span>Best Detective · Most Approved</span></div>
      <div class="projection-award-body">
        <div class="projection-award-medallion is-detective-ring">
          <div class="projection-hero-halo" aria-hidden="true"></div>
          <img src="${portraitSrc}" data-fallback="/art/detective.svg" alt="" width="280" height="280">
        </div>
        <div class="projection-award-copy">
          <h2>${esc(solo.name || 'Detective')}</h2>
          <p class="projection-award-metric">${esc(countLabel)}</p>
          <p class="projection-award-subcopy">Sharpest eyes in the room — most approved catches of the night.</p>
        </div>
      </div>
    </article>`;
  }

  const tiedHtml = winners.map((person) => {
    const portraitSrc = avatarSrc(person.avatar, 'detective');
    return `<li class="projection-tied-winner">
      <div class="projection-tied-avatar">
        <img src="${portraitSrc}" data-fallback="/art/detective.svg" alt="" width="150" height="150">
      </div>
      <strong>${esc(person.name || 'Detective')}</strong>
    </li>`;
  }).join('');

  return `<article class="projection-award-card is-detective ${isSolo ? 'is-solo' : 'is-duo'} is-tied">
    <div class="projection-award-badge">${icon('search')}<span>Best Detective · Most Approved</span></div>
    <div class="projection-award-tied-wrap">
      <p class="projection-award-metric">${esc(countLabel)} · ${winners.length}-Way Tie!</p>
      <ul class="projection-tied-list">${tiedHtml}</ul>
    </div>
  </article>`;
}

function awardsScene(results, finale) {
  const awardIndex = finale?.awardIndex ?? 'all';
  const fastest = results?.awards?.fastestCompletion ?? null;
  const detective = results?.awards?.bestDetective ?? null;

  let content;
  let layoutClass = 'is-duo-layout';
  if (awardIndex === 0) {
    content = fastestAwardCard(fastest, true);
    layoutClass = 'is-solo-layout';
  } else if (awardIndex === 1) {
    content = detectiveAwardCard(detective, true);
    layoutClass = 'is-solo-layout';
  } else {
    content = `${fastestAwardCard(fastest, false)}${detectiveAwardCard(detective, false)}`;
  }

  return `<section class="projection-awards projection-scene ${layoutClass}">
    <div class="projection-spotlight-beams" aria-hidden="true"><i></i><i></i></div>
    ${confettiBurst(28, 'projection-confetti-soft')}
    <div class="projection-awards-header">
      <p class="projection-kicker">Santa’s Secret Mission · Special Awards</p>
      <h1>${awardIndex === 0 ? 'Fastest Mission Completion' : awardIndex === 1 ? 'Best Detective · Most Approved' : 'Special Awards'}</h1>
    </div>
    <div class="projection-awards-stage">${content}</div>
  </section>`;
}

function summaryVerdictPill(verdict) {
  if (verdict === 'verified') return '<span class="projection-summary-verdict is-verified">✓ Verified</span>';
  if (verdict === 'disputed') return '<span class="projection-summary-verdict is-disputed">✗ Busted</span>';
  return '';
}

function summaryAwardsStrip(awards) {
  if (!awards) return '';
  const pills = [];
  if (awards.fastestCompletion) {
    const timeStr = formatElapsed(awards.fastestCompletion.elapsedMs);
    pills.push(`<span class="projection-summary-award-pill">${boltIcon}<b>Fastest Mission Completion:</b> ${esc(awards.fastestCompletion.name)}${timeStr ? ` (${esc(timeStr)})` : ''}</span>`);
  }
  if (awards.bestDetective?.winners?.length) {
    const names = awards.bestDetective.winners.map((w) => w.name).join(' & ');
    const count = awards.bestDetective.count ?? 0;
    pills.push(`<span class="projection-summary-award-pill">${icon('search')}<b>Best Detective:</b> ${esc(names)} (${esc(count)} caught)</span>`);
  }
  if (!pills.length) return '';
  return `<div class="projection-summary-awards">${pills.join('')}</div>`;
}

function summaryScene(results) {
  const winners = Array.isArray(results?.winners) ? results.winners : [];
  return `<section class="projection-summary projection-scene">
    <div class="projection-spotlight-beams" aria-hidden="true"><i></i><i></i></div>
    ${confettiBurst(30, 'projection-confetti-soft')}
    <div class="projection-summary-content">
      <p class="projection-kicker">Santa’s Secret Mission · Grand Finale</p>
      <h1>${winners.length ? 'Hall of Champions' : 'Round Summary'}</h1>
      <div id="projection-summary-layout" class="projection-summary-layout"></div>
      ${winners.length ? '' : '<p class="projection-no-winner">No undercover winners this round — better luck next year!</p>'}
      ${summaryAwardsStrip(results?.awards)}
      ${results ? `<div class="projection-result-summary">
        <span><b>${esc(results.players ?? 0)}</b> Players</span>
        <span><b>${esc(results.survivors ?? 0)}</b> Survivors</span>
        <span><b>${winners.length}</b> Winners</span>
      </div>` : ''}
    </div>
  </section>`;
}

function summaryPerPage() {
  const total = snapshot?.results?.winners?.length || 0;
  if (window.innerWidth < 720) return 2;
  if (window.innerHeight < 620) return 4;
  if (total <= 6) return 6;
  return 6;
}

function renderSummaryPage(page) {
  if (!summaryLayout || !snapshot?.results) return;
  const winners = snapshot.results.winners || [];
  if (!winners.length) {
    summaryLayout.innerHTML = '';
    summaryPageCount = 1;
    return;
  }

  const size = summaryPerPage();
  summaryPageCount = Math.max(1, Math.ceil(winners.length / size));
  summaryPage = (page + summaryPageCount) % summaryPageCount;
  const batch = winners.slice(summaryPage * size, (summaryPage + 1) * size);
  const verdicts = snapshot.finale?.verdicts || {};
  const colsClass = batch.length === 1 ? 'cols-1' : batch.length === 2 ? 'cols-2' : batch.length <= 4 ? 'cols-2' : 'cols-3';

  const cards = batch.map((winner) => {
    const missionInfo = extractMission(winner.mission, winner.missionTitle);
    const portraitSrc = avatarSrc(winner.avatar, 'celebrate');
    const verdict = verdicts[winner.id] ?? null;
    return `<li class="projection-summary-card" data-winner-id="${esc(winner.id)}">
      <div class="projection-summary-avatar">
        <img src="${portraitSrc}" data-fallback="/art/celebrate.svg" alt="" width="76" height="76">
      </div>
      <div class="projection-summary-meta">
        <div class="projection-summary-head">
          <strong>${esc(winner.name || 'Agent')}</strong>
          <span data-summary-verdict="${esc(winner.id)}">${summaryVerdictPill(verdict)}</span>
        </div>
        ${missionInfo.description ? `<p>${esc(missionInfo.title ? `${missionInfo.title} — ${missionInfo.description}` : missionInfo.description)}</p>` : ''}
      </div>
    </li>`;
  }).join('');

  const paging = summaryPageCount > 1 ? `<nav class="projection-pages" aria-label="Champion pages">
    <button type="button" data-direction="-1" aria-label="Previous champions">${arrowIcon}</button>
    <span>Page ${summaryPage + 1} of ${summaryPageCount}</span>
    <button type="button" data-direction="1" aria-label="Next champions">${arrowIcon}</button>
  </nav>` : '';

  const focusedDirection = summaryLayout.contains(document.activeElement) ? document.activeElement.dataset.direction : undefined;
  summaryLayout.innerHTML = `<ul class="projection-summary-grid ${colsClass}">${cards}</ul>${paging}`;
  summaryLayout.querySelectorAll('button[data-direction]').forEach((button) => {
    button.addEventListener('click', () => {
      lastSummaryActivity = getNow();
      renderSummaryPage(summaryPage + Number(button.dataset.direction));
    });
  });
  if (focusedDirection === '-1' || focusedDirection === '1') {
    summaryLayout.querySelector(`[data-direction="${focusedDirection}"]`)?.focus({ preventScroll: true });
  }
}

// --- Live In-Place Updaters ---
function applyTimerNode(node, timerState, isHero) {
  if (!node) return;
  if (!timerState) {
    node.hidden = true;
    return;
  }
  node.hidden = false;
  node.dataset.timerState = timerState.mode;

  const digits = node.querySelector(isHero ? '.projection-stage-timer-digits' : '.projection-timer-digits');
  const tag = node.querySelector(isHero ? '.projection-stage-timer-tag' : '.projection-timer-tag');
  if (digits && digits.textContent !== timerState.text) {
    digits.textContent = timerState.text;
  }
  let tagText = '';
  if (timerState.expired) tagText = 'TIME’S UP';
  else if (timerState.paused) tagText = 'PAUSED';
  else if (timerState.urgent) tagText = 'FINAL MINUTE';
  else if (timerState.lobby) tagText = 'ROUND TIMER';
  else if (isHero) tagText = 'TIME LEFT';

  if (tag && tag.textContent !== tagText) {
    tag.textContent = tagText;
    tag.hidden = !tagText;
  }
}

function updateTimers(now) {
  const timerState = computeTimerState(snapshot?.round, now);
  const stageTimerNode = stage?.querySelector('#projection-stage-timer');
  const onIdle = currentSceneKind === 'idle';

  if (stageTimerNode) {
    applyTimerNode(stageTimerNode, onIdle ? timerState : null, true);
  }
  if (headerTimer) {
    const showHeaderPill = Boolean(
      timerState &&
      !onIdle &&
      (snapshot?.round?.phase === 'live' || snapshot?.round?.phase === 'paused'),
    );
    applyTimerNode(headerTimer, showHeaderPill ? timerState : null, false);
  }
}

function updateWinnerVerdictInPlace() {
  if (currentSceneKind !== 'winner' || !currentWinnerId || !stage) return;
  const nextVerdict = snapshot?.finale?.verdicts?.[currentWinnerId] ?? null;
  if (nextVerdict === renderedVerdict) return;

  const prevVerdict = renderedVerdict;
  renderedVerdict = nextVerdict;
  const slot = stage.querySelector('#projection-verdict-slot');
  if (slot) {
    slot.innerHTML = verdictMarkup(nextVerdict);
  }
  if (prevVerdict !== undefined && nextVerdict) {
    if (nextVerdict === 'verified') {
      const layer = stage.querySelector('#projection-verdict-confetti');
      if (layer) {
        layer.innerHTML = confettiBurst(42, 'projection-confetti-instant');
      }
      playSound('verified');
    } else if (nextVerdict === 'disputed') {
      playSound('disputed');
    }
  }
}

function updateSummaryVerdictsInPlace() {
  if (currentSceneKind !== 'summary' || !stage) return;
  const verdicts = snapshot?.finale?.verdicts || {};
  stage.querySelectorAll('[data-summary-verdict]').forEach((node) => {
    const id = node.dataset.summaryVerdict;
    const html = summaryVerdictPill(verdicts[id] ?? null);
    if (node.innerHTML !== html) node.innerHTML = html;
  });
}

function updateGameOverSummaryInPlace() {
  if (currentSceneKind !== 'gameover' || !stage) return;
  const slot = stage.querySelector('#projection-gameover-summary');
  if (!slot) return;
  const summary = snapshot?.finale?.roundSummary || (snapshot?.results ? {
    players: snapshot.results.players,
    survivors: snapshot.results.survivors,
  } : null);
  const html = gameOverSummaryMarkup(summary);
  if (slot.innerHTML !== html) slot.innerHTML = html;
}

function updateLobbyRosterInPlace() {
  if (currentSceneKind !== 'idle' || phase !== 'lobby' || !stage) return;
  const box = stage.querySelector('#projection-lobby-roster');
  if (!box) return;
  const roundId = snapshot?.round?.id || '';
  if (roundId !== lobbyRosterRoundId) {
    lobbyRosterRoundId = roundId;
    seenLobbyIds = new Set();
    lobbyRosterKey = '';
  }
  const roster = Array.isArray(snapshot?.roster) ? snapshot.roster : [];
  const nextKey = `${roundId}:${roster.map((p) => `${p.id}|${p.name}|${p.avatar}`).join(',')}`;
  if (nextKey === lobbyRosterKey) return;
  const hadBaseline = lobbyRosterKey !== '';
  lobbyRosterKey = nextKey;

  const countNode = box.querySelector('[data-lobby-count]');
  if (countNode) {
    const label = roster.length === 1 ? 'Agent joined' : 'Agents joined';
    countNode.innerHTML = `<i></i><b>${roster.length}</b> ${label}`;
  }

  const grid = box.querySelector('[data-lobby-grid]');
  if (!grid) return;

  if (!roster.length) {
    grid.className = 'projection-lobby-grid is-empty';
    grid.innerHTML = '<li class="projection-lobby-empty">Waiting for the first undercover agent to sign in…</li>';
    seenLobbyIds = new Set();
    return;
  }

  const maxVisible = 36;
  const visible = roster.slice(0, maxVisible);
  const overflow = roster.length - visible.length;
  const density = roster.length > 20 ? 'is-dense' : roster.length > 10 ? 'is-medium' : '';
  grid.className = `projection-lobby-grid ${density}`.trim();

  let newlyAdded = 0;
  const itemsHtml = visible.map((player) => {
    const isNew = hadBaseline && !seenLobbyIds.has(player.id);
    if (isNew) newlyAdded += 1;
    const src = avatarSrc(player.avatar, 'agent');
    return `<li class="projection-lobby-chip ${isNew ? 'is-popping' : ''}">
      <img src="${src}" data-fallback="/art/agent.svg" alt="" width="56" height="56">
      <span>${esc(player.name)}</span>
    </li>`;
  }).join('');
  const overflowHtml = overflow > 0
    ? `<li class="projection-lobby-chip is-overflow"><span>+${overflow} more</span></li>`
    : '';

  grid.innerHTML = itemsHtml + overflowHtml;
  seenLobbyIds = new Set(roster.map((p) => p.id));
  if (newlyAdded > 0) playSound('tick');
}

// --- Main Paint Loop ---
function resolveScene(now) {
  const event = snapshot.event;
  const start = clock(event?.startAt);
  const end = clock(event?.endAt);
  const active = Boolean(event && now >= start && (!Number.isFinite(end) || now < end));
  const finale = snapshot.finale;
  const results = snapshot.results;
  const round = snapshot.round;
  const roundId = round?.id || 'round';

  // Interrupt events (alerts, announcements, countdowns) always take top priority when ready.
  if (active && event.type === 'countdown') {
    return { kind: 'countdown', key: `event/${event.id}`, mode: 'default', event, age: now - start, end };
  }
  if (active && (event.type === 'compromised' || event.type === 'eliminated')) {
    if (event.name || event.title || event.message) {
      const durationMs = Number.isFinite(end) && Number.isFinite(start) ? Math.max(2000, end - start) : 10000;
      return {
        kind: event.type,
        key: `event/${event.id}`,
        mode: 'alert',
        event,
        age: now - start,
        durationMs,
        start,
        end: Number.isFinite(end) ? end : start + durationMs,
        holding: false,
      };
    }
  }
  if (active && event.type === 'announcement') {
    if (event.title || event.message) {
      return { kind: 'announcement', key: `event/${event.id}`, mode: 'default', event, age: now - start };
    }
  }

  // Finale progression controlled by staff (Step B / C / D take priority over lingering game_over banner).
  const resultsTag = results
    ? `${results.endedAt || results.roundId || 'ok'}:${results.winners?.length ?? 0}:${results.survivors ?? 0}:${results.awards?.fastestCompletion?.id ?? ''}:${results.awards?.bestDetective?.count ?? 0}`
    : 'pending';
  if (finale?.stage === 'winner') {
    const winners = Array.isArray(results?.winners) ? results.winners : [];
    const index = Math.max(0, Math.min(winners.length - 1, Number(finale.winnerIndex) || 0));
    const winner = winners[index];
    const winnerKey = winner
      ? `${finale.revealToken ?? ''}/${index}/${winner.id}/${winner.name ?? ''}/${winner.mission ?? ''}`
      : `none/${resultsTag}`;
    return {
      kind: 'winner',
      key: `finale/${roundId}/winner/${winnerKey}`,
      mode: 'spotlight',
      winnerId: winner?.id ?? null,
    };
  }
  if (finale?.stage === 'awards') {
    return {
      kind: 'awards',
      key: `finale/${roundId}/awards/${finale.revealToken ?? ''}/${String(finale.awardIndex ?? 'all')}/${resultsTag}`,
      mode: 'spotlight',
    };
  }
  if (finale?.stage === 'summary') {
    return {
      kind: 'summary',
      key: `finale/${roundId}/summary/${finale.revealToken ?? ''}/${resultsTag}`,
      mode: 'spotlight',
    };
  }

  // Step A: GAME OVER burst & hold screen (unified key so game_over event seamlessly settles into finale.stage === 'ended')
  if ((active && event.type === 'game_over') || finale?.stage === 'ended') {
    if (!gameOverStartedAt.has(roundId)) {
      const origin = (active && event.type === 'game_over' && Number.isFinite(start))
        ? start
        : (clock(results?.endedAt) || now);
      gameOverStartedAt.set(roundId, origin);
    }
    const startedAt = gameOverStartedAt.get(roundId) ?? now;
    return {
      kind: 'gameover',
      key: `finale/${roundId}/ended`,
      mode: 'gameover',
      event: active && event.type === 'game_over' ? event : null,
      age: Math.max(0, now - startedAt),
    };
  }

  gameOverStartedAt.delete(roundId);

  // Legacy fallback if results exist without finale object
  if (results && (active && event?.type === 'winners')) {
    return { kind: 'summary', key: `finale/${roundId}/summary`, mode: 'spotlight' };
  }

  // Paused (regular vs alert-paused; holds settled catch reveal until resumed)
  if (phase === 'paused') {
    const byAlert = Boolean(round?.pausedByAlert);
    if (
      byAlert &&
      lastPlayedAlert &&
      lastPlayedAlert.roundId === roundId &&
      !active &&
      !event &&
      now >= lastPlayedAlert.end
    ) {
      return {
        kind: lastPlayedAlert.event.type,
        key: `event/${lastPlayedAlert.event.id}`,
        mode: 'alert',
        event: lastPlayedAlert.event,
        age: now - lastPlayedAlert.start,
        durationMs: Math.max(2000, lastPlayedAlert.end - lastPlayedAlert.start),
        start: lastPlayedAlert.start,
        end: lastPlayedAlert.end,
        holding: true,
      };
    }
    return {
      kind: 'paused',
      key: `round/${roundId}/paused/${byAlert ? 'alert' : 'manual'}`,
      mode: byAlert ? 'paused-alert' : 'default',
      pausedByAlert: byAlert,
    };
  }

  lastPlayedAlert = null;

  // Idle (lobby / live)
  return {
    kind: 'idle',
    key: `round/${roundId}/idle/${phase}`,
    mode: 'default',
  };
}

function paint() {
  if (!stage || !snapshot) return;
  const now = getNow();
  const scene = resolveScene(now);

  if (displayRoot && displayRoot.dataset.mode !== scene.mode) {
    displayRoot.dataset.mode = scene.mode;
  }

  if (scene.key !== view) {
    const isFreshTransition = hasPaintedOnce;
    clearSceneTimers();
    view = scene.key;
    currentSceneKind = scene.kind;
    countdown = undefined;
    lastCountdownSec = null;
    summaryLayout = undefined;
    currentWinnerId = null;
    renderedVerdict = undefined;

    if (scene.kind === 'compromised' || scene.kind === 'eliminated') {
      lastPlayedAlert = {
        roundId: snapshot.round?.id || 'round',
        event: scene.event,
        start: scene.start,
        end: scene.end,
      };
      stage.innerHTML = eliminationScene(scene.event, scene.age, scene.durationMs);
      if (isFreshTransition && !scene.holding) {
        const pace = Math.min(1, Math.max(0.45, (scene.durationMs || 8000) / 8000));
        const hasAccusation = Boolean(typeof scene.event.accusation === 'string' && scene.event.accusation.trim());
        if (scene.age < 2500) playSound(scene.kind);
        if (scene.kind === 'compromised') {
          scheduleSceneCue(() => playSound('approved'), Math.round((hasAccusation ? 3150 : 1950) * pace) - scene.age);
          scheduleSceneCue(() => playSound('eject'), Math.round((hasAccusation ? 5200 : 4100) * pace) - scene.age);
        } else {
          scheduleSceneCue(() => playSound('eject'), Math.round(3100 * pace) - scene.age);
        }
      }
    } else if (scene.kind === 'announcement') {
      stage.innerHTML = announcementScene(scene.event, scene.age);
    } else if (scene.kind === 'countdown') {
      stage.innerHTML = countdownScene();
      countdown = stage.querySelector('#projection-countdown');
    } else if (scene.kind === 'gameover') {
      const summary = snapshot.finale?.roundSummary || (snapshot.results ? {
        players: snapshot.results.players,
        survivors: snapshot.results.survivors,
      } : null);
      stage.innerHTML = gameOverScene(scene.event, summary, scene.age);
      if (isFreshTransition && scene.age < 3000) playSound('game_over');
    } else if (scene.kind === 'winner') {
      currentWinnerId = scene.winnerId;
      renderedVerdict = currentWinnerId ? (snapshot.finale?.verdicts?.[currentWinnerId] ?? null) : null;
      stage.innerHTML = winnerSpotlightScene(snapshot.results, snapshot.finale);
      if (isFreshTransition && currentWinnerId) playSound('winner');
    } else if (scene.kind === 'awards') {
      stage.innerHTML = awardsScene(snapshot.results, snapshot.finale);
      if (isFreshTransition) playSound('awards');
    } else if (scene.kind === 'summary') {
      stage.innerHTML = summaryScene(snapshot.results);
      summaryLayout = stage.querySelector('#projection-summary-layout');
      lastSummaryActivity = now;
      renderSummaryPage(0);
    } else if (scene.kind === 'paused') {
      stage.innerHTML = pausedScene(scene.pausedByAlert);
    } else {
      lobbyRosterKey = '';
      stage.innerHTML = idleScene();
    }
  }

  hasPaintedOnce = true;

  // In-place live updates (zero flicker)
  if (scene.kind === 'compromised' || scene.kind === 'eliminated') {
    const alertNode = stage.querySelector('.projection-alert-scene');
    if (alertNode) alertNode.classList.toggle('is-paused-hold', Boolean(scene.holding));
  }
  updateTimers(now);
  updateWinnerVerdictInPlace();
  updateSummaryVerdictsInPlace();
  updateGameOverSummaryInPlace();
  updateLobbyRosterInPlace();

  if (countdown && Number.isFinite(scene.end)) {
    const remaining = Math.max(0, Math.ceil((scene.end - now) / 1000));
    const minutes = Math.floor(remaining / 60);
    const seconds = remaining % 60;
    const value = minutes ? `${minutes}:${String(seconds).padStart(2, '0')}` : String(seconds);
    if (countdown.textContent !== value) {
      countdown.textContent = value;
      if (lastCountdownSec !== null && remaining !== lastCountdownSec && remaining <= 5) {
        playSound(remaining === 0 ? 'tick-final' : 'tick');
      }
      lastCountdownSec = remaining;
    }
  }

  if (summaryLayout && summaryPageCount > 1 && !reducedMotion.matches &&
      !summaryLayout.contains(document.activeElement) && now - lastSummaryActivity >= 12000) {
    lastSummaryActivity = now;
    renderSummaryPage(summaryPage + 1);
  }
}

document.addEventListener('fullscreenchange', updateFullscreenButton);
document.addEventListener('webkitfullscreenchange', updateFullscreenButton);
window.addEventListener('resize', () => {
  if (summaryLayout && snapshot?.results) {
    const maxPage = Math.max(0, Math.ceil((snapshot.results.winners?.length || 1) / summaryPerPage()) - 1);
    renderSummaryPage(Math.min(summaryPage, maxPage));
  }
});
window.setInterval(() => {
  if (!document.hidden) paint();
}, 200);

openProjection();
