import * as THREE from 'three';
import { buildScene } from './scene.js';
import { buildAct } from './act.js';
import { SHOTS, CAPTIONS, LABELS } from './shots.js';
import { makeGum, makeEnzymes } from './scene.js';
import { V } from './util.js';

const W = 1080, H = 1920;
const canvas = document.getElementById('stage');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(W, H, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

// ---------- build the world
const bundle = await buildScene(renderer);
const { scene, man, stomachG, gutG, bendG } = bundle;

// hero gum + dissolved sugar cloud + enzyme swarm + blockage pile
const gum = makeGum();
scene.add(gum);
const gumCoat = makeGum('#ffe9a8');       // sugary outer coating, shrinks as it "melts"
gumCoat.scale.setScalar(1.15);
gum.add(gumCoat);
const sugar = new THREE.Points(
  (() => { const g = new THREE.BufferGeometry(); const n = 90, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([(Math.random() - 0.5) * 0.05, (Math.random() - 0.5) * 0.05, (Math.random() - 0.5) * 0.05], i * 3); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); return g; })(),
  new THREE.PointsMaterial({ color: 0xffe9a8, size: 0.008, transparent: true, opacity: 0.7, depthWrite: false })
);
sugar.visible = false;
scene.add(sugar);

const enzymes = makeEnzymes(70);
const enzymeGroup = new THREE.Group();
enzymeGroup.add(enzymes.im);
enzymeGroup.visible = false;
scene.add(enzymeGroup);
const enzymeSeeds = enzymes.seeds;
function updateEnzymes(t) {
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(1, 1, 1);
  for (let i = 0; i < enzymeSeeds.length; i++) {
    const [a, b, c] = enzymeSeeds[i];
    const ang = t * (0.6 + a * 1.2) + a * Math.PI * 2;
    const rad = 0.09 + b * 0.10;
    m.setPosition(Math.cos(ang) * rad, Math.sin(ang * (0.7 + c)) * 0.05 + Math.sin(t * 0.9 + b * 6) * 0.03, Math.sin(ang) * rad * 0.8);
    enzymes.im.setMatrixAt(i, m);
  }
  enzymes.im.instanceMatrix.needsUpdate = true;
}

// blockage pile: 6 gum pieces for the RARE BLOCKAGE beat (parented to the bend, so act() moves them in bend-local space)
const pile = new THREE.Group();
for (let i = 0; i < 6; i++) pile.add(makeGum());
pile.visible = false;
bundle.bendG.add(pile);

Object.assign(bundle, { gum, gumCoat, sugar, enzymes: { group: enzymeGroup, update: updateEnzymes }, pile });

// ---------- audio: decode gum.mp3 and detect line boundaries from the waveform
const AUDIO_URL = new URL('./gum.mp3', import.meta.url).href;
const ac = new (window.AudioContext || window.webkitAudioContext)();
let AUDIO_DUR = 45;   // fallback if the voiceover cannot be decoded: even timing from word counts
let audio = null;
try {
  const resp = await fetch(AUDIO_URL);
  if (!resp.ok) throw new Error('HTTP ' + resp.status);
  audio = await ac.decodeAudioData(await resp.arrayBuffer());
  AUDIO_DUR = audio.duration;
} catch (e) {
  console.warn('[gum] gum.mp3 failed to load/decode, using estimated timing:', e);
}

function findLineGaps(nLines, weights) {
  const ch = audio.getChannelData(0), sr = audio.sampleRate, win = Math.round(sr * 0.01);
  const n = Math.floor(ch.length / win);
  const rms = new Float32Array(n);
  for (let i = 0; i < n; i++) { let s = 0; for (let j = 0; j < win; j++) { const v = ch[i * win + j]; s += v * v; } rms[i] = Math.sqrt(s / win); }
  let maxR = 0; for (const v of rms) maxR = Math.max(maxR, v);
  const thr = Math.max(0.015, maxR * 0.10);
  const runs = [];
  let s = -1;
  for (let i = 0; i < n; i++) {
    const sil = rms[i] < thr;
    if (sil && s < 0) s = i;
    if ((!sil || i === n - 1) && s >= 0) { if (i - s >= 12) runs.push([s * 0.01, i * 0.01]); s = -1; }
  }
  const inner = runs.filter(([a, b]) => a > 0.25 && b < AUDIO_DUR - 0.25);
  const sum = weights.reduce((a, b) => a + b, 0);
  const targets = []; let acc = 0;
  for (let i = 0; i < nLines - 1; i++) { acc += weights[i]; targets.push(AUDIO_DUR * acc / sum); }
  const chosen = []; let j0 = 0;
  for (let k = 0; k < nLines - 1; k++) {
    let best = -1, bd = 1e9;
    for (let j = j0; j < inner.length; j++) {
      const mid = (inner[j][0] + inner[j][1]) / 2, d = Math.abs(mid - targets[k]);
      if (d < bd) { bd = d; best = j; }
    }
    if (best < 0) break;
    chosen.push(inner[best]); j0 = best + 1;
  }
  const edges = [0, ...chosen.map(([a, b]) => (a + b) / 2)];
  const lines = [];
  for (let i = 0; i < nLines; i++) lines.push({ t0: edges[i], t1: i + 1 < nLines ? edges[i + 1] : AUDIO_DUR });
  return lines;
}

// 18 narration lines (0..17) with character-share weights for the pause matcher
const SCRIPT = [
  'Swallowed gum?', 'This man just swallowed a piece by accident.',
  'Good news: it does not stay inside him for seven years.',
  'It slides down his throat and drops into his stomach.',
  'Acid and churning muscle melt the sugar and flavor in minutes.',
  'But the rubbery gum base?', 'His body cannot break it down.', 'No enzyme in his gut can digest it.',
  'So his stomach pushes it along, wave after wave.', 'Into the small intestine, then the large intestine.',
  'Water gets pulled out, and the gum is packed in with waste.', 'The whole trip usually takes just a few days.',
  'The only real danger is swallowing lots of gum again and again.', 'In rare cases, it can clump together and block the gut.',
  'But one piece by accident?', 'His body handles it easily.', 'It comes out mostly unchanged.',
  'Seven years? Not even close.',
];
const LINES = audio ? findLineGaps(SCRIPT.length, SCRIPT.map(s => s.length + 4))
  : SCRIPT.map((s, i) => { let t = 0; for (let j = 0; j < i; j++) t += SCRIPT[j].length / 14 + 0.3; const d = s.length / 14 + 0.3; return { t0: t, t1: t + d }; });
const at = (li, f = 0) => {
  const i = Math.min(LINES.length - 1, Math.max(0, Math.floor(li)));
  const frac = li - Math.floor(li);
  const tt0 = LINES[i].t0, tt1 = LINES[i + 1 < LINES.length ? i + 1 : i].t1;
  return tt0 + (tt1 - tt0) * (frac + (1 - frac) * f);
};
console.log('[gum] line starts:', LINES.map(l => l.t0.toFixed(2)).join(' '));

// resolve captions and labels to audio times
function lineTime(li) { return at(li); }
const CAPS = CAPTIONS.map(c => {
  const i = Math.floor(c.line), frac = c.line - i;
  const t0 = LINES[i].t0, t1 = (i + 1 < LINES.length ? LINES[i + 1].t0 : AUDIO_DUR);
  return { text: c.text, t0: t0 + (t1 - t0) * frac, t1: 0 };
});
CAPS.forEach((c, i) => { c.t1 = i + 1 < CAPS.length ? CAPS[i + 1].t0 : AUDIO_DUR + 1; });
const LABS = LABELS.map(l => {
  const i = Math.floor(l.line), frac = l.line - i;
  const t0 = LINES[i].t0, t1 = (i + 1 < LINES.length ? LINES[i + 1].t0 : AUDIO_DUR);
  const start = t0 + (t1 - t0) * frac;
  const end = l.hold === 'end' ? AUDIO_DUR + 1 : Math.min(AUDIO_DUR, LINES[Math.min(LINES.length - 1, l.until)].t0);
  return { text: l.text, t0: start, t1: end };
});

// ---------- captions + labels drawn to an overlay canvas (recorded via compositor? no - drawn over WebGL)
const capCanvas = document.createElement('canvas');
capCanvas.width = W; capCanvas.height = H;
const cg = capCanvas.getContext('2d');
function drawOverlay(t) {
  cg.clearRect(0, 0, W, H);
  const cap = CAPS.find(c => t >= c.t0 && t < c.t1);
  if (cap) {
    const words = cap.text.split(/\s+/);
    const p = clamp01((t - cap.t0) / Math.max(0.001, cap.t1 - cap.t0));
    const nHi = Math.max(1, Math.ceil(words.length * p * 1.15));
    const y = H * 0.80;
    let fs = 72;
    cg.font = `600 ${fs}px "Fredoka", "Arial Rounded MT Bold", Arial, sans-serif`;
    const full = words.join(' ');
    const mw = cg.measureText(full).width;
    if (mw > W * 0.86) { fs = Math.floor(fs * (W * 0.86) / mw); cg.font = `600 ${fs}px "Fredoka", "Arial Rounded MT Bold", Arial, sans-serif`; }
    cg.textAlign = 'left'; cg.textBaseline = 'middle'; cg.lineJoin = 'round';
    const spaceW = cg.measureText(' ').width;
    const widths = words.map(w2 => cg.measureText(w2).width);
    const totalW = widths.reduce((a, b) => a + b, 0) + spaceW * (words.length - 1);
    let x = W / 2 - totalW / 2;
    for (let i = 0; i < words.length; i++) {
      const hi = i < nHi;
      cg.strokeStyle = 'rgba(38,36,36,0.95)'; cg.lineWidth = 9;
      cg.strokeText(words[i], x, y);
      cg.fillStyle = hi ? '#ffd34d' : '#ffffff';
      cg.fillText(words[i], x, y);
      x += widths[i] + spaceW;
    }
  }
  const lab = LABS.find(l => t >= l.t0 && t < l.t1);
  if (lab) {
    const a = Math.min(1, (t - lab.t0) / 0.25) * Math.min(1, (lab.t1 - 0.2 - t) / 0.2);
    if (a > 0) {
      cg.save();
      cg.globalAlpha = Math.max(0, Math.min(1, a));
      cg.textAlign = 'center'; cg.textBaseline = 'middle'; cg.lineJoin = 'round';
      cg.font = '700 96px "Fredoka", "Arial Rounded MT Bold", Arial, sans-serif';
      cg.strokeStyle = 'rgba(38,36,36,0.95)'; cg.lineWidth = 14;
      cg.strokeText(lab.text, W / 2, H * 0.30);
      cg.fillStyle = '#ffffff';
      cg.fillText(lab.text, W / 2, H * 0.30);
      cg.restore();
    }
  }
}
const clamp01 = (x) => Math.min(1, Math.max(0, x));

// ---------- camera: eased moves per shot; instant re-aim at hard station changes
function setCamera(cam3, c) {
  cam3.position.set(...c.pos);
  cam3.lookAt(...c.look);
}
const camera = new THREE.PerspectiveCamera(42, W / H, 0.01, 200);
const SHOTS_T = SHOTS.map(s => {
  const i = Math.floor(s.line), frac = s.line - i;
  const t0 = LINES[i].t0, t1 = (i + 1 < LINES.length ? LINES[i + 1].t0 : AUDIO_DUR);
  return { ...s, tA: t0 + (t1 - t0) * frac, tB: i + 1 < SHOTS.length ? null : AUDIO_DUR };
});
// fix spans: each shot runs until the next shot's start (or line end for the last)
for (let i = 0; i < SHOTS_T.length; i++) {
  const tEnd = i + 1 < SHOTS_T.length ? SHOTS_T[i + 1].tA : AUDIO_DUR;
  SHOTS_T[i].tB = tEnd;
}
function camAt(t) {
  for (let i = 0; i < SHOTS_T.length; i++) {
    const s = SHOTS_T[i];
    if (t >= s.tA && t < s.tB) {
      const p = clamp01((t - s.tA) / Math.max(0.001, s.tB - s.tA));
      const e = p * p * (3 - 2 * p);
      const mixA = (a, b, k) => a.map((v, j) => v + (b[j] - v) * k);
      return { pos: mixA(s.from.pos, s.to.pos, e), look: mixA(s.from.look, s.to.look, e), station: s.station };
    }
  }
  const s = SHOTS_T[SHOTS_T.length - 1];
  return { pos: s.to.pos, look: s.to.look };
}

// ---------- act + render loop
const act = buildAct(bundle, { at, LINES });
const audioEl = new Audio(AUDIO_URL);
audioEl.preload = 'auto';

let playing = false;
const fillEl = document.getElementById('timelineFill');
// the view canvas composites WebGL + captions every frame: what you see AND what gets recorded, identical
const view = document.createElement('canvas');
view.width = W; view.height = H;
const vg = view.getContext('2d');
view.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
document.getElementById('stageWrap').appendChild(view);
try { await document.fonts.load('600 72px "Fredoka"'); await document.fonts.load('700 96px "Fredoka"'); } catch {}

let lastT = -1;
function frame() {
  let t = audioEl.currentTime;
  if (silent !== null) {
    t = ((performance.now() - silent) / 1000) % AUDIO_DUR;
  }
  const c = camAt(t);
  setCamera(camera, c);
  act(t);
  // keep enzyme swarm and label positions tracking the gum
  if (enzymeGroup.visible) enzymeGroup.position.copy(gum.position);
  renderer.render(scene, camera);
  drawOverlay(t);
  vg.clearRect(0, 0, W, H);
  vg.drawImage(canvas, 0, 0);
  vg.drawImage(capCanvas, 0, 0);
  fillEl.style.width = (clamp01(t / AUDIO_DUR) * 100).toFixed(1) + '%';
  if (silent === null && audioEl.ended) { playing = false; playBtn.disabled = false; playBtn.textContent = 'Play'; }
  requestAnimationFrame(frame);
}

// ---------- transport UI
const playBtn = document.getElementById('playBtn');
const replayBtn = document.getElementById('replayBtn');
const recBtn = document.getElementById('recBtn');
const recNote = document.getElementById('recNote');
const chrome = document.getElementById('chrome');
const timeline = document.getElementById('timeline');
audioEl.addEventListener('ended', () => { playing = false; playBtn.disabled = false; playBtn.textContent = 'Play'; });
audioEl.addEventListener('error', () => { playBtn.textContent = 'Audio failed'; });
async function startPlayback() {
  if (ac.state === 'suspended') await ac.resume();
  try {
    audioEl.currentTime = 0;
    await audioEl.play();
  } catch (e) {
    console.warn('[gum] audio element failed, animating silently:', e);
    // animate on a manual clock so the film still plays without the audio element
    startSilent();
    return;
  }
  playing = true;
  playBtn.textContent = 'Playing…';
  playBtn.disabled = true;
  replayBtn.disabled = false;
}
// silent fallback: run the film on a wall clock (no voice, but the scene moves)
let silent = null;
function startSilent() {
  silent = performance.now();
  playing = true;
  playBtn.textContent = 'Playing (no audio)…';
  playBtn.disabled = true;
  replayBtn.disabled = false;
}
playBtn.onclick = startPlayback;
replayBtn.onclick = startPlayback;
timeline.addEventListener('click', (e) => {
  const r = timeline.getBoundingClientRect();
  audioEl.currentTime = clamp01((e.clientX - r.left) / r.width) * (AUDIO_DUR - 0.05);
});

// ---------- recorder: canvas 30fps + element audio into one stream, auto-download at the end
recBtn.onclick = async () => {
  chrome.classList.add('hidden');
  recNote.classList.remove('hidden');
  recBtn.disabled = true;
  const stream = view.captureStream(30);
  const src = ac.createMediaElementSource(audioEl);
  const dest = ac.createMediaStreamDestination();
  src.connect(dest);
  // also to speakers so the user hears it while recording
  src.connect(ac.destination);
  const atk = dest.stream.getAudioTracks()[0];
  if (atk) stream.addTrack(atk);
  const mime = MediaRecorder.isTypeSupported('video/mp4') ? 'video/mp4' : 'video/webm';
  const rec = new MediaRecorder(stream, { mimeType: mime, audioBitsPerSecond: 192000, videoBitsPerSecond: 8000000 });
  const chunks = [];
  rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
  rec.onstop = () => {
    const blob = new Blob(chunks, { type: mime });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = mime === 'video/mp4' ? 'animation.mp4' : 'animation.webm';
    document.body.appendChild(a);
    a.click();
    a.remove();
    recNote.classList.add('hidden');
    chrome.classList.remove('hidden');
    recBtn.disabled = false;
    recBtn.textContent = 'Record & Save Video';
  };
  audioEl.onended = () => setTimeout(() => rec.state !== 'inactive' && rec.stop(), 400);
  rec.start();
  await startPlayback();
};

frame();
