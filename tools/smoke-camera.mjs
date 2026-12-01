// Fake-camera smoke of /play/ (MP-T14): drive the served game in headless Chrome with a recorded
// face clip as the webcam, the way a player would, and report what happened.
//   npm start                      (in another window: builds and serves /play/ from the Webcam bridge)
//   node tools/smoke-camera.mjs [--url http://localhost:8787/play/] [--clip face.mjpeg] [--chrome path]
// With no --clip it makes one with ffmpeg from MindAttic.Avatar's portrait: the face held still,
// jumping to a new place on the frame every two seconds, so calibration gets still samples and the
// gaze point still moves. It clicks "Use this camera", waits for the nine-dot calibration to finish,
// then plays each control scheme (magnetic, steer, repulsor) for a few seconds and checks the puck
// moved. Exit code 0 when every step passed. A fake camera proves the path, not the accuracy:
// MS-1's sign-off still needs a real person (docs/REAL-EYE-CHECK.md).
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const value = (name, fallback) => {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};
const url = new URL(value('--url', 'http://localhost:8787/play/'));
url.searchParams.set('seed', value('--seed', '1'));
url.searchParams.set('probe', '1');
const port = Number(value('--debug-port', '9333'));
const chrome =
  value('--chrome', null) ??
  ['C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find((p) =>
    fs.existsSync(p),
  );
if (!chrome) throw new Error('No Chrome found; pass --chrome <path>.');

const work = fs.mkdtempSync(path.join(os.tmpdir(), 'mindpuck-smoke-'));
let clip = value('--clip', null);
if (!clip) {
  const portrait = path.resolve(root, '../MindAttic.Avatar/web/assets/portrait.png');
  if (!fs.existsSync(portrait)) throw new Error(`No --clip given and no portrait at ${portrait}.`);
  clip = path.join(work, 'face.mjpeg');
  const made = spawnSync('ffmpeg', [
    '-hide_banner', '-loglevel', 'error', '-y',
    '-f', 'lavfi', '-i', 'color=c=0x1a2230:s=640x480:r=15:d=20',
    '-loop', '1', '-i', portrait,
    '-filter_complex', "[1:v]scale=320:400[f];[0:v][f]overlay=x='160+140*sin(floor(t/2)*2.1)':y='40+40*cos(floor(t/2)*1.7)':shortest=1,format=yuvj420p",
    '-t', '20', '-c:v', 'mjpeg', '-q:v', '3', '-f', 'mjpeg', clip,
  ]);
  if (made.status !== 0) throw new Error(`ffmpeg could not make the face clip: ${made.stderr}`);
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
const step = (name, ok, detail) => {
  results.push({ name, ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`);
};

const browser = spawn(chrome, [
  '--headless=new',
  `--remote-debugging-port=${port}`,
  `--user-data-dir=${path.join(work, 'profile')}`,
  '--window-size=1280,720',
  '--use-fake-ui-for-media-stream',
  '--use-fake-device-for-media-stream',
  `--use-file-for-fake-video-capture=${clip}`,
  '--enable-unsafe-swiftshader',
  '--no-first-run',
  '--no-default-browser-check',
  'about:blank',
]);

let ws;
let nextId = 1;
const pending = new Map();
const console_ = [];
function send(method, params = {}) {
  const id = nextId++;
  ws.send(JSON.stringify({ id, method, params }));
  return new Promise((resolve, reject) => pending.set(id, { resolve, reject }));
}
async function evaluate(expression) {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
  return r.result.value;
}
async function until(expression, timeoutMs, everyMs = 250) {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    const v = await evaluate(expression).catch(() => null);
    if (v) return v;
    await wait(everyMs);
  }
  return null;
}
async function click(selector) {
  const box = await evaluate(`(() => { const r = document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
  for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x: box.x, y: box.y, button: 'left', clickCount: 1 });
}
async function pressF1() {
  for (const type of ['rawKeyDown', 'keyUp']) await send('Input.dispatchKeyEvent', { type, key: 'F1', code: 'F1', windowsVirtualKeyCode: 112 });
}

try {
  let target;
  for (let i = 0; i < 150 && !target; i++) {
    await wait(200);
    target = await fetch(`http://127.0.0.1:${port}/json/list`).then((r) => r.json()).then((l) => l.find((t) => t.type === 'page')).catch(() => null);
  }
  if (!target) throw new Error('Chrome did not open a debugging port.');
  ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.onopen = resolve;
    ws.onerror = reject;
  });
  ws.onmessage = (m) => {
    const msg = JSON.parse(m.data);
    if (msg.id && pending.has(msg.id)) {
      const p = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) p.reject(new Error(msg.error.message));
      else p.resolve(msg.result);
    } else if (msg.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(msg.params.type)) {
      console_.push(msg.params.args.map((a) => a.value ?? a.description).join(' '));
    } else if (msg.method === 'Runtime.exceptionThrown') {
      console_.push(`exception: ${msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text}`);
    }
  };
  await send('Runtime.enable');
  await send('Page.enable');
  await send('Page.navigate', { url: url.href });

  const loaded = await until(`!!window.mindpuck && !!document.querySelector('[data-source="camera"]')`, 20000);
  step('/play/ loads from the bridge', !!loaded, url.href);
  if (!loaded) throw new Error('stop');

  await click('[data-source="camera"]');
  const started = await until(`document.getElementById('menu').hidden || (document.getElementById('menu-note').textContent.length > 0 && !/Starting/.test(document.getElementById('menu-note').textContent) && document.getElementById('menu-note').textContent)`, 60000);
  const cameraOk = (await evaluate(`document.getElementById('menu').hidden`)) === true;
  step("'Use this camera' starts the camera and the face model", cameraOk, cameraOk ? '' : String(started));
  if (!cameraOk) throw new Error('stop');

  const face = await until(`(() => { const g = window.mindpuck.gaze; return g && g.face ? g : null; })()`, 30000);
  step('the tracker sees the face in the clip', !!face, face ? `confidence ${face.confidence.toFixed(2)}` : 'no face in any sample for 30 s');

  // Calibration opens by itself on a first visit and waits for Space (or a click) to begin; it ends
  // with a message in the status line.
  const dialog = await until(`!!document.querySelector('[aria-label="Eye tracking calibration"]')`, 15000);
  step('calibration opens on first use', !!dialog);
  if (!dialog) throw new Error('stop');
  for (const type of ['keyDown', 'keyUp']) await send('Input.dispatchKeyEvent', { type, key: ' ', code: 'Space', text: type === 'keyDown' ? ' ' : undefined, windowsVirtualKeyCode: 32 });
  const statuses = new Set();
  const end = Date.now() + 180000;
  let outcome = null;
  while (Date.now() < end && !outcome) {
    const s = await evaluate(`document.getElementById('status').textContent`).catch(() => '');
    if (s) statuses.add(s);
    if (/^Calibrat(ed|ion failed)|That calibration was poor/.test(s)) outcome = s;
    await wait(250);
  }
  const calibrated = await evaluate(`window.mindpuck.gaze?.calibrated === true`);
  step('nine-dot calibration completes', !!outcome && !/failed/.test(outcome) && calibrated, outcome ?? `no result within 180 s; status lines: ${[...statuses].slice(-3).join(' | ')}`);

  const MODE_NAMES = { attract: 'magnetic', steer: 'steer', repel: 'repulsor' };
  for (let m = 0; m < 3; m++) {
    if (m > 0) await pressF1();
    await wait(300);
    const mode = await evaluate('window.mindpuck.mode');
    // A fake face cannot aim. Repulsor and steer only act when the gaze lands near the puck, so a
    // scheme gets up to three levels (N skips), each for one loop of the clip (20 s, all ten places).
    const tries = [];
    for (let attempt = 0; attempt < 3; attempt++) {
      if (attempt > 0) {
        for (const type of ['keyDown', 'keyUp']) await send('Input.dispatchKeyEvent', { type, key: 'n', code: 'KeyN', text: type === 'keyDown' ? 'n' : undefined, windowsVirtualKeyCode: 78 });
        await wait(300);
      }
      const start = await evaluate('window.mindpuck.puck');
      let far = 0;
      let gazeSeen = 0;
      let nearest = Infinity;
      const playEnd = Date.now() + 20000;
      while (Date.now() < playEnd) {
        const s = await evaluate('({ p: window.mindpuck.puck, g: window.mindpuck.gaze, t: window.mindpuck.gazeOnTable, won: window.mindpuck.won })');
        far = Math.max(far, Math.hypot(s.p.x - start.x, s.p.y - start.y));
        if (s.g && s.g.face && s.g.confidence > 0) gazeSeen++;
        if (s.t) nearest = Math.min(nearest, Math.hypot(s.t.x - s.p.x, s.t.y - s.p.y));
        if (s.won || far > 0.5) break;
        await wait(100);
      }
      tries.push({ far, text: `moved ${far.toFixed(2)} table units from (${start.x.toFixed(1)}, ${start.y.toFixed(1)}); ${gazeSeen} tracked gaze samples, nearest ${nearest.toFixed(1)} units from the puck` });
      if (far > 0.5) break;
    }
    step(`gaze moves the puck in ${MODE_NAMES[mode] ?? mode}`, tries.at(-1).far > 0.5, `${tries.length} level(s): ${tries.map((t) => t.text).join('; ')}`);
  }
} catch (err) {
  if (err.message !== 'stop') step('smoke ran to the end', false, err.message);
} finally {
  if (console_.length) console.log(`page errors and warnings:\n  ${[...new Set(console_)].slice(0, 20).join('\n  ')}`);
  try {
    ws?.close();
  } catch {}
  // Ask Chrome to quit through its browser endpoint: its helpers outlive a killed parent on Windows.
  try {
    const { webSocketDebuggerUrl } = await fetch(`http://127.0.0.1:${port}/json/version`).then((r) => r.json());
    const b = new WebSocket(webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
      b.onopen = resolve;
      b.onerror = reject;
    });
    b.send(JSON.stringify({ id: 1, method: 'Browser.close' }));
    await wait(1500);
  } catch {
    // Already gone.
  }
  // Then end whatever is left of the tree.
  if (process.platform === 'win32') spawnSync('taskkill', ['/PID', String(browser.pid), '/T', '/F']);
  else browser.kill();
  if (process.platform === 'win32') {
    // A few helpers (crash reporter, utility processes) are not in the tree; find them by profile.
    const name = path.basename(work).replace(/'/g, '');
    spawnSync('powershell', [
      '-NoProfile',
      '-Command',
      `Get-CimInstance Win32_Process | Where-Object { $_.ProcessId -ne $PID -and $_.CommandLine -match '${name}' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }`,
    ]);
  }
  await wait(1000);
  try {
    fs.rmSync(work, { recursive: true, force: true, maxRetries: 40, retryDelay: 500 });
  } catch {
    console.log(`(Chrome was still closing; delete ${work} by hand)`);
  }
}
const failed = results.filter((r) => !r.ok).length;
console.log(failed ? `${failed} of ${results.length} steps failed` : `all ${results.length} steps passed`);
process.exit(failed ? 1 : 0);
