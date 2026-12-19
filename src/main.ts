import {
  EyeTracker,
  MouseGazeSource,
  POOR_CALIBRATION,
  RemoteGazeSource,
  runCalibration,
  type GazeSample,
  type GazeSource,
} from '@mindattic/webcam';
import {
  DEFAULT_BOT,
  DEFAULT_PARAMS,
  GAZE_MODES,
  PuckSim,
  SolverBot,
  generateLevel,
  type GazeMode,
  type Level,
  type Vec,
} from './core/index.js';
import { GameAudio } from './game/audio.js';
import { TableRenderer } from './game/renderer.js';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const query = new URLSearchParams(location.search);
const params = DEFAULT_PARAMS;
/** ?tour: the hands-free demo the MindAttic TourGroup plays (MP-T24). */
const touring = query.has('tour');

// ---------- run state: which seed and level, kept between visits ----------
const SAVE_KEY = 'mindpuck.run';
function loadRun(): { seed: number; index: number } {
  if (query.has('seed')) return { seed: Number(query.get('seed')) | 0, index: Math.max(0, Number(query.get('level') ?? 1) - 1) };
  try {
    const saved = JSON.parse(localStorage.getItem(SAVE_KEY) ?? 'null');
    if (saved && Number.isFinite(saved.seed) && Number.isFinite(saved.index)) return saved;
  } catch {
    // No saved run.
  }
  return { seed: (Math.random() * 0x7fffffff) | 0, index: 0 };
}
const run = loadRun();
function saveRun(): void {
  if (touring) return; // A tour never overwrites the visitor's own run.
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(run));
  } catch {
    // Storage is optional.
  }
}

// ---------- gaze mode: magnetic (the default) or repulsor, switched with F1 ----------
const MODE_KEY = 'mindpuck.mode';
let mode: GazeMode = 'attract';
try {
  const saved = localStorage.getItem(MODE_KEY) as GazeMode | null;
  if (saved && GAZE_MODES.includes(saved)) mode = saved;
} catch {
  // Storage is optional.
}
if (GAZE_MODES.includes(query.get('mode') as GazeMode)) mode = query.get('mode') as GazeMode;
else if (touring) mode = 'attract';
const newBot = () => new SolverBot(level, params, { ...DEFAULT_BOT, mode });
const parOf = () => (mode === 'attract' ? level.parAttract : mode === 'steer' ? level.parSteer : level.par);
const MODE_NAME: Record<GazeMode, string> = { attract: 'Magnetic', steer: 'Steer', repel: 'Repulsor' };
const MODE_COLOR: Record<GazeMode, string> = { attract: '#ff9ad5', steer: '#5fe3a1', repel: '#7fd4ff' };
const MODE_HELP: Record<GazeMode, string> = {
  attract: 'Magnetic: the puck goes to where you look.',
  steer: 'Steer: keep your eyes on the puck, and shift them toward the edge on the side it should go.',
  repel: 'Repulsor: the puck is pushed away from where you look.',
};

// ---------- world ----------
const canvas = $<HTMLCanvasElement>('table');
const renderer = new TableRenderer(canvas, params);
const audio = new GameAudio();
let level: Level;
let sim: PuckSim;
let bot: SolverBot | null = null;
let paused = true;
let winAt = 0;
/** The puck is held still until this time: a moment to find it before the gaze starts pushing. */
let holdUntil = 0;
const HOLD_MS = 900;
/** Steer needs the player's eyes on the puck before it starts, so its hold is longer. */
const STEER_HOLD_MS = 1700;
const holdMs = () => (mode === 'steer' ? STEER_HOLD_MS : HOLD_MS);

/**
 * Steer mode works from where the gaze is relative to the puck, and an eye tracker is rarely
 * accurate to within a puck's width. But in steer mode the player is, by definition, looking at
 * the puck. So the game measures the standing offset between the gaze point and the puck and takes
 * it out: quickly while the puck is held at the start, slowly during play. What is left is the
 * part that matters, the small movement of the eyes toward one edge of the puck.
 */
const steerOffset: Vec = { x: 0, y: 0 };
let hinted = false;

function loadLevel(): void {
  level = generateLevel(run.seed, run.index, params);
  sim = new PuckSim(level, params);
  sim.mode = mode;
  bot = bot ? newBot() : null;
  renderer.setLevel(level);
  renderer.setPath(null);
  winAt = 0;
  holdUntil = performance.now() + holdMs();
  hinted = false;
  $('level').textContent = `Level ${run.index + 1}`;
  showMode();
  $('banner').hidden = true;
  saveRun();
}

function showMode(): void {
  $('par').textContent = `${parOf().toFixed(1)} s`;
  const button = document.querySelector<HTMLButtonElement>('[data-act="mode"]')!;
  button.textContent = MODE_NAME[mode];
  // The label at the bottom centre always says which control scheme is live.
  const label = $('mode-label');
  label.style.setProperty('--mode', MODE_COLOR[mode]);
  label.replaceChildren(
    `Mode ${GAZE_MODES.indexOf(mode) + 1} of ${GAZE_MODES.length}`,
    Object.assign(document.createElement('strong'), { textContent: MODE_NAME[mode] }),
    'F1 next',
  );
}

function toggleMode(): void {
  mode = GAZE_MODES[(GAZE_MODES.indexOf(mode) + 1) % GAZE_MODES.length];
  try {
    if (!touring) localStorage.setItem(MODE_KEY, mode);
  } catch {
    // Storage is optional.
  }
  sim.mode = mode;
  showMode();
  restart();
  flash(MODE_HELP[mode]);
}

function restart(): void {
  sim.reset();
  if (bot) bot = newBot();
  renderer.setPath(null);
  winAt = 0;
  holdUntil = performance.now() + holdMs();
  hinted = false;
  $('banner').hidden = true;
}

/** Levels finished in this tour; every TOUR_LEVELS_PER_MODE of them the tour moves to the next gaze mode. */
let tourLevels = 0;
const TOUR_LEVELS_PER_MODE = 2;

function nextLevel(): void {
  run.index++;
  loadLevel();
  if (touring && ++tourLevels % TOUR_LEVELS_PER_MODE === 0) toggleMode();
}

function toggleBot(): void {
  bot = bot ? null : newBot();
  renderer.setPath(null);
  document.querySelector('[data-act="bot"]')!.setAttribute('aria-pressed', String(!!bot));
  restart();
  refreshStatus();
}

// ---------- gaze sources ----------
type SourceKind = 'camera' | 'phone' | 'mouse';
let source: GazeSource | null = null;
let sourceKind: SourceKind | null = null;
let stopSource: () => void = () => {};
let offGaze: () => void = () => {};
let latest: GazeSample | null = null;
let latestAt = 0;
let remoteTrackers = 0;

interface BridgeConfig {
  wasmBaseUrl?: string;
  modelUrl?: string;
  tlsPort?: number | null;
  addresses?: string[];
}
/** When the game is served by the Webcam bridge it can load everything from it; otherwise it uses the CDN. */
const bridgeConfig: BridgeConfig = await fetch('/config.json')
  .then((r) => (r.ok ? r.json() : {}))
  .catch(() => ({}));
const onBridge = !!bridgeConfig.wasmBaseUrl;
const bridgeHost = onBridge ? location.host : 'localhost:8787';
const bridgeWs = query.get('bridge') ?? `${onBridge && location.protocol === 'https:' ? 'wss' : 'ws'}://${bridgeHost}/gaze`;

function adopt(next: GazeSource, kind: SourceKind, stop: () => void): void {
  offGaze();
  stopSource();
  source = next;
  sourceKind = kind;
  stopSource = stop;
  latest = null;
  offGaze = next.on('gaze', (g) => {
    latest = g;
    latestAt = performance.now();
  });
  refreshStatus();
}

async function choose(kind: SourceKind): Promise<void> {
  const note = $('menu-note');
  note.textContent = '';
  audio.unlock();
  if (kind === 'mouse') {
    const mouse = new MouseGazeSource();
    mouse.start();
    adopt(mouse, 'mouse', () => mouse.stop());
    closeMenu();
    return;
  }
  if (kind === 'phone') {
    const remote = new RemoteGazeSource(bridgeWs, { name: 'MindPuck' });
    remote.on('peers', (p) => {
      remoteTrackers = p.trackers;
      refreshStatus();
    });
    remote.on('connection', () => {
      remoteTrackers = remote.trackers;
      refreshStatus();
    });
    adopt(remote, 'phone', () => remote.close());
    closeMenu();
    return;
  }
  note.textContent = 'Starting the camera and loading the face model...';
  const tracker = new EyeTracker({
    storageKey: 'mindpuck',
    camera: onBridge ? { wasmBaseUrl: bridgeConfig.wasmBaseUrl, modelUrl: bridgeConfig.modelUrl } : {},
  });
  try {
    await tracker.start();
  } catch {
    note.textContent = tracker.status.error ?? 'The camera could not be started.';
    return;
  }
  adopt(tracker, 'camera', () => tracker.stop());
  closeMenu();
  if (!tracker.calibrated) await calibrate();
}

async function calibrate(): Promise<void> {
  if (!source || sourceKind === 'mouse') {
    flash('Calibration is for eye tracking. Choose a camera first.');
    return;
  }
  if (sourceKind === 'phone' && remoteTrackers === 0) {
    flash('No tracker is connected yet.');
    return;
  }
  const wasPaused = paused;
  paused = true;
  const result = await runCalibration(source, { points: 9 });
  paused = wasPaused;
  if (result.ok && result.crossError > POOR_CALIBRATION) flash('That calibration was poor. Face the light, keep your head still, and press C to try again.');
  else if (result.ok) flash(`Calibrated: about ${Math.round(result.crossError * 100)}% of the screen off, typically.`);
  else if (result.reason !== 'cancelled') flash(`Calibration failed: ${result.reason}.`);
  restart();
}

// ---------- status line ----------
let flashUntil = 0;
function flash(text: string): void {
  const el = $('status');
  el.textContent = text;
  el.className = 'status warn';
  flashUntil = performance.now() + 4500;
}

function phoneAddress(): string {
  const ip = bridgeConfig.addresses?.[0];
  return ip && bridgeConfig.tlsPort ? `https://${ip}:${bridgeConfig.tlsPort}/tracker/` : `https://<this computer's address>:8788/tracker/`;
}

function refreshStatus(): void {
  if (performance.now() < flashUntil) return;
  const el = $('status');
  let text = '';
  let warn = false;
  if (bot) {
    text =
      mode === 'attract'
        ? 'The solver is playing. Watch where it looks: along the route, a step ahead of the puck.'
        : mode === 'steer'
          ? 'The solver is playing. Watch where it looks: just off the puck, on the side it wants it to go.'
          : 'The solver is playing. Watch where it looks: behind the puck, never at the goal.';
  } else if (sourceKind === 'mouse') text = `The pointer is your gaze. ${MODE_HELP[mode]}`;
  else if (sourceKind === 'phone' && remoteTrackers === 0) {
    text = `Waiting for a camera. Start the bridge, then open ${phoneAddress()} on your phone (or http://${bridgeHost}/tracker/ in another window).`;
    warn = true;
  } else if (latest && !latest.face) {
    text = 'Your face is out of view of the camera.';
    warn = true;
  } else if (latest && !latest.calibrated) {
    text = 'Not calibrated yet: press C. Until then the gaze point is a rough guess.';
    warn = true;
  } else if (sourceKind) text = `${MODE_HELP[mode]} F1 changes the mode.`;
  else text = 'Choose how to play';
  el.textContent = text;
  el.className = warn ? 'status warn' : 'status';
}

// ---------- menu and controls ----------
function openMenu(): void {
  paused = true;
  $('menu').hidden = false;
}
function closeMenu(): void {
  $('menu').hidden = true;
  paused = false;
  restart();
}

document.querySelectorAll<HTMLButtonElement>('[data-source]').forEach((b) =>
  b.addEventListener('click', () => void choose(b.dataset.source as SourceKind)),
);

const actions: Record<string, () => void> = {
  restart,
  skip: nextLevel,
  bot: toggleBot,
  mode: toggleMode,
  calibrate: () => void calibrate(),
  menu: openMenu,
};
document.querySelectorAll<HTMLButtonElement>('[data-act]').forEach((b) =>
  b.addEventListener('click', () => {
    audio.unlock();
    actions[b.dataset.act!]?.();
    b.blur();
  }),
);

addEventListener('keydown', (ev) => {
  if (ev.repeat || ev.ctrlKey || ev.metaKey || ev.altKey) return;
  const menuOpen = !$('menu').hidden;
  const key = ev.key.toLowerCase();
  if (key === 'f1') {
    // F1 is the browser's help key; this game uses it for the mode switch.
    ev.preventDefault();
    toggleMode();
    return;
  }
  if (key === 'escape') {
    if (menuOpen && source) closeMenu();
    else if (!menuOpen) openMenu();
    return;
  }
  if (menuOpen) return;
  if (key === 'r') restart();
  else if (key === 'n') nextLevel();
  else if (key === 'b') toggleBot();
  else if (key === 'c') void calibrate();
  else if (key === 'f') void (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen());
});

// ---------- loop ----------
function resize(): void {
  renderer.resize(innerWidth, innerHeight);
}
addEventListener('resize', resize);

/** The table point the player is looking at right now, or null when the eyes are not tracked. */
function playerGaze(now: number): Vec | null {
  if (!latest || latest.confidence <= 0 || now - latestAt > 400) return null;
  return renderer.screenToTable(latest.x, latest.y);
}

let last = performance.now();
let accumulator = 0;
let statusTick = 0;

function frame(now: number): void {
  const elapsed = Math.min((now - last) / 1000, 0.1);
  last = now;
  let gaze: Vec | null = null;

  const held = !paused && !sim.won && now < holdUntil;
  const looking = bot || paused ? null : playerGaze(now);
  let steered: Vec | null = looking;
  if (mode === 'steer' && looking) {
    const ox = looking.x - sim.pos.x;
    const oy = looking.y - sim.pos.y;
    // Fast while the puck waits at the start (the player is finding it), slow in play, so that a
    // deliberate look at one edge is not absorbed before it has done its work.
    const follow = 1 - Math.exp(-elapsed / (held ? 0.3 : 6));
    if (held || Math.hypot(ox - steerOffset.x, oy - steerOffset.y) < 4) {
      steerOffset.x += (ox - steerOffset.x) * follow;
      steerOffset.y += (oy - steerOffset.y) * follow;
    }
    steered = { x: looking.x - steerOffset.x, y: looking.y - steerOffset.y };
    // The player is looking at the puck: that is a free calibration point for the tracker.
    if (held && !hinted && holdUntil - now < 500) {
      hinted = true;
      const at = renderer.tableToScreen(sim.pos.x, sim.pos.y);
      source?.hint?.(at.x, at.y, 0.3);
    }
  }

  if (held) {
    accumulator = 0;
    gaze = steered;
  } else if (!paused && !sim.won) {
    gaze = bot ? bot.gaze : steered;
    accumulator += elapsed;
    sim.impact = 0;
    while (accumulator >= params.dt && !sim.won) {
      accumulator -= params.dt;
      if (bot) gaze = bot.update(sim);
      sim.step(gaze);
    }
    if (sim.impact > 0) audio.bounce(sim.impact);
    if (bot) renderer.setPath(bot.path);
    if (sim.won) {
      winAt = now;
      audio.goal();
      const banner = $('banner');
      const beat = !bot && sim.time <= parOf();
      banner.innerHTML = '';
      banner.append('GOAL');
      const detail = document.createElement('small');
      detail.textContent = bot
        ? `The solver took ${sim.time.toFixed(1)} s`
        : `${sim.time.toFixed(1)} s${beat ? ', under par' : ` (par ${parOf().toFixed(1)} s)`}`;
      banner.append(detail);
      banner.hidden = false;
    }
  } else if (!paused) {
    gaze = bot ? null : steered;
  }

  if (winAt && now - winAt > 1900) nextLevel();

  $('time').textContent = sim.time.toFixed(1);
  $('time').parentElement!.classList.toggle('beat', sim.won && sim.time <= parOf());
  if (now - statusTick > 500) {
    statusTick = now;
    refreshStatus();
  }
  renderer.render(sim, gaze, now / 1000);
  requestAnimationFrame(frame);
}

loadLevel();
resize();
requestAnimationFrame(frame);

// For automated checks (tools/smoke-camera.mjs): ?probe=1 exposes a read-only view of the game.
if (query.has('probe')) {
  Object.assign(globalThis, {
    mindpuck: {
      get puck(): Vec {
        return { x: sim.pos.x, y: sim.pos.y };
      },
      get mode(): GazeMode {
        return mode;
      },
      get won(): boolean {
        return sim.won;
      },
      get gaze(): GazeSample | null {
        return latest;
      },
      /** Where the player's gaze is on the table, in table units, or null when it is not tracked. */
      get gazeOnTable(): Vec | null {
        return playerGaze(performance.now());
      },
    },
  });
}

// For development and automated checks: ?auto=mouse|camera|phone skips the menu, ?bot=1 starts the solver.
// ?tour does both (pointer, solver) and starts in Magnetic mode unless ?mode says otherwise.
if (query.has('auto') || touring) await choose(touring ? 'mouse' : (query.get('auto') as SourceKind));
if (query.has('bot') || touring) toggleBot();
