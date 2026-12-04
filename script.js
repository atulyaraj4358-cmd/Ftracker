// ===== Settings (tune detection here) =====
const CONFIG = {
  checksPerSecond: 12, handPhoneSec: 6, talkEnergy: 0.8, returnMs: 1000, calibFrames: 36, holdGraceMs: 500, smooth: 0.5,
  eyesClosedSeconds: 2, blinkDelta: 0.5, recoverSeconds: 2,
  away2MinSeconds: 120, away30MinSeconds: 1800,
  calmMs: 1200, minPlayMs: 3000, hideAfterSec: 0.6,   // face covered/hidden for this long -> sound right away
  talkTransitions: 8, talkWindowSec: 6, jawOpen: 0.12, jawClose: 0.05,
  laughSmile: 0.3, laughJaw: 0.12, laughSec: 0.4,
  smileLong: 0.3, smileLongSec: 5, zoneOutSec: 8, lookUpDelta: 0.25,
  lookMove: 0.12, lookAroundMoves: 2, lookAroundWindowSec: 5, lookDwellMs: 150,
  awayLook: 0.3, awayLookSec: 4,
  phoneScore: 0.25, phoneSeenMs: 600,
  sillySec: 0.35, proudSec: 1, proudPitch: -0.06,
  distractTrigger: 3, screenSec: 4, screenPitch: 0.06, screenEyeDown: 0.18, stillVar: 0.0015, gazeVar: 0.05, hourlyMin: 60, cooldownSec: 12, cooldownByKey: { hide: 4, motivation: 60 }, downPitch: 0.08, downHoldMs: 600, openSec: 0.4, downAway2Seconds: 300, raiseDelta: 0.07, raiseDeltaNoPose: 0.15, pitchSign: 1
};

const SOUNDS = {
  away30: "sounds/away30.mp3", hide: "sounds/hide.mp3", talking: "sounds/talking.mp3",
  away2: "sounds/away2.mp3", laugh: "sounds/laugh.mp3", hourly: "sounds/hourly.mp3",
  lookaround: ["sounds/america.mp3", "sounds/talking.mp3"],
  phone: ["sounds/phone.mp3", "sounds/zoneout.mp3"],   // phone seen: "ale le le" or "something is fishy"
  zoneout: ["sounds/zoneout.mp3", "sounds/depression.mp3", "sounds/lekin.mp3"],
  distracted: "sounds/lekin.mp3",
  silly: "sounds/silly.mp3",
  distract3: ["sounds/distract3.mp3", "sounds/gareeb.mp3"],
  proud: ["sounds/proud.mp3", "sounds/happy.mp3"],
  start: "sounds/start.mp3", click: "sounds/click.mp3", calibrated: "sounds/calibrated.mp3",
  levelup: "sounds/levelup.mp3", sleepy: "sounds/sleepy.mp3", back: "sounds/back.mp3",
  beautiful: "sounds/beautiful.mp3", motivation: "sounds/motivation.mp3", namaste: "sounds/namaste.mp3", screen: "sounds/screen.mp3"
};
const LABELS = { away30: "30 min away", hide: "Hiding face", talking: "Talking", away2: "2 min away", laugh: "Laughing", hourly: "1 hour done", lookaround: "Looking around", phone: "Phone seen", zoneout: "Zoning out", distracted: "Distracted", silly: "Silly face", distract3: "3 distractions", proud: "Proud / complete", start: "Session start", click: "Face locked", calibrated: "Calibrated", levelup: "Level up!", sleepy: "Eyes closed", back: "Welcome back", beautiful: "Looking good", namaste: "Namaste", screen: "Staring at screen", motivation: "Motivation mode" };
const DISTRACTIONS = ["hide", "talking", "away2", "laugh", "lookaround", "phone", "zoneout", "distracted", "silly", "beautiful", "screen"];

const MP = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14";
const FACE_MODEL = "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";
const DET_MODEL = "https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite";
const HAND_MODEL = "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";
const POSE_MODEL = "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task";
const OBJ_MODEL = "https://storage.googleapis.com/mediapipe-models/object_detector/efficientdet_lite0/float16/1/efficientdet_lite0.tflite";

const $ = (id) => document.getElementById(id);
const screens = { setup: $("setup"), summary: $("summary") };
let selectedMin = 120, landmarker = null, objDet = null, faceDet = null, handDet = null, poseDet = null, stream = null, wakeLock = null, s = null;

function show(name) { Object.entries(screens).forEach(([k, el]) => el.classList.toggle("active", k === name)); }

// ===== Storage (XP + theme) =====
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
};
const RANKS = ["Rookie", "Student", "Scholar", "Focused", "Achiever", "Mastermind", "Legend"];
const levelOf = (xp) => Math.floor(Math.sqrt(xp / 100)) + 1;
function renderXp() {
  const { xp, mins } = store.get("fg_progress", { xp: 0, mins: 0 });
  const lv = levelOf(xp), lo = (lv - 1) ** 2 * 100, hi = lv ** 2 * 100;
  $("rank").textContent = RANKS[Math.min(lv - 1, RANKS.length - 1)];
  $("lvl").textContent = `Lv ${lv}`;
  $("xpFill").style.width = `${((xp - lo) / (hi - lo)) * 100}%`;
  $("xpText").textContent = `${xp} / ${hi} XP`;
  $("totalStudy").textContent = `${mins >= 60 ? `${Math.floor(mins / 60)} hr ${mins % 60} min` : `${mins} min`} studied in total`;
}
function dayKey(d = new Date()) { return d.toLocaleDateString("en-CA"); }
function renderStats() {
  const days = store.get("fg_days", {}), goal = store.get("fg_goal", 120);
  const st = store.get("fg_stats", { sessions: 0, perfect: 0, goalDays: 0 }), prog = store.get("fg_progress", { xp: 0, mins: 0 });
  const today = days[dayKey()] || 0;
  $("goalNum").textContent = today; $("goalText").textContent = `Goal ${goal} min`;
  $("goalRing").style.setProperty("--p", Math.min(100, (today / goal) * 100));
  let streak = 0; const d = new Date();
  if (!days[dayKey(d)]) d.setDate(d.getDate() - 1);
  while (days[dayKey(d)] > 0) { streak++; d.setDate(d.getDate() - 1); }
  $("streak").textContent = `🔥 ${streak} day streak`;
  const arr = [];
  for (let i = 6; i >= 0; i--) { const x = new Date(); x.setDate(x.getDate() - i); arr.push({ v: days[dayKey(x)] || 0, l: x.toLocaleDateString("en", { weekday: "narrow" }), t: i === 0 }); }
  const mx = Math.max(goal, ...arr.map((a) => a.v));
  $("week").innerHTML = arr.map((a, ix) => `<div class="${a.t ? "t" : ""}"><b><i style="--i:${ix};height:${Math.max(5, (a.v / mx) * 100)}%"></i></b><small>${a.l}</small></div>`).join("");
  const lv = levelOf(prog.xp);
  const B = [["🌱", "First step", st.sessions >= 1], ["⏱️", "1 hour", prog.mins >= 60], ["🔥", "3-day streak", streak >= 3], ["💎", "Flawless", st.perfect >= 1], ["🏆", "Goal hit", st.goalDays >= 1], ["🎓", "Level 3", lv >= 3]];
  $("badges").innerHTML = B.map(([i, n, on], ix) => `<span style="--i:${ix}" class="${on ? "on" : ""}">${i}<small>${n}</small></span>`).join("");
}
const setGoal = (delta) => { store.set("fg_goal", Math.min(720, Math.max(30, store.get("fg_goal", 120) + delta))); renderStats(); };
$("goalPlus").addEventListener("click", () => setGoal(30));
$("goalMinus").addEventListener("click", () => setGoal(-30));

function setTheme(t) {
  document.documentElement.dataset.theme = t;
  document.querySelectorAll("#themes button").forEach((b) => b.classList.toggle("on", b.dataset.t === t));
  store.set("fg_theme", t);
}
$("themes").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) setTheme(b.dataset.t); });
setTheme(store.get("fg_theme", "aurora"));
renderXp(); renderStats();

// ===== Duration =====
$("durations").addEventListener("click", (e) => {
  const chip = e.target.closest(".chip");
  if (!chip) return;
  document.querySelectorAll(".chip").forEach((c) => c.classList.remove("selected"));
  chip.classList.add("selected"); selectedMin = Number(chip.dataset.min); $("customMin").value = "";
});
$("customMin").addEventListener("input", () => {
  const v = Number($("customMin").value);
  if (v > 0) { document.querySelectorAll(".chip").forEach((c) => c.classList.remove("selected")); selectedMin = v; }
});

// ===== Sound player (Web Audio: plays on top of other apps instead of pausing them) =====
try { if (navigator.audioSession) navigator.audioSession.type = "ambient"; } catch {}
const prefs = Object.assign({ on: true, vol: 0.8, off: [] }, store.get("fg_audio", {}));
let master = null;
const applyVol = () => { if (master) master.gain.value = prefs.on ? prefs.vol : 0; };
const bufCache = {};
let queue = [], busy = false, cur = null;
const STOPPABLE = new Set(["hide", "talking", "away2", "away30", "laugh", "lookaround", "phone", "zoneout", "distracted", "silly", "beautiful", "screen", "distract3", "sleepy"]);

function actx() {
  if (!beepCtx) { beepCtx = new (window.AudioContext || window.webkitAudioContext)(); master = beepCtx.createGain(); master.connect(beepCtx.destination); applyVol(); }
  return beepCtx;
}
async function loadBuf(src) {
  if (bufCache[src]) return bufCache[src];
  const r = await fetch(src);
  if (!r.ok) throw new Error(`missing ${src}`);
  return (bufCache[src] = await actx().decodeAudioData(await r.arrayBuffer()));
}
function preloadSounds() { return Promise.all([...new Set(Object.values(SOUNDS).flat())].map((u) => loadBuf(u).catch(() => {}))); }

async function playNext() {
  if (busy || !queue.length) return;
  busy = true;
  const key = queue.shift(), v = SOUNDS[key], src = Array.isArray(v) ? v[Math.floor(Math.random() * v.length)] : v;
  try {
    const c = actx(); if (c.state === "suspended") await c.resume();
    const node = c.createBufferSource(); node.buffer = await loadBuf(src); node.connect(master);
    cur = { key, node, t0: performance.now() };
    node.onended = () => { if (cur && cur.node === node) { cur = null; busy = false; playNext(); } };
    node.start();
  } catch (e) { busy = false; cur = null; $("setupError").textContent = `Sound failed: ${src}`; if (s) setStatus(`Sound failed: ${src.split("/").pop()}`, true, 4000); playNext(); }
}
function stopCurrent() { if (cur) { const n = cur.node; cur = null; busy = false; try { n.stop(); } catch {} } }
function silence() { queue = []; stopCurrent(); }
function playSound(key, urgent) {
  if (!prefs.on || prefs.off.includes(key)) return;
  if (cur && cur.key === "motivation" && key !== "motivation") return;   // motivation plays fully
  if (urgent) { queue = []; stopCurrent(); queue.push(key); playNext(); return; }
  if (queue.length < 4) { queue.push(key); playNext(); }
}
// ----- Sound controls UI -----
function syncAudioUI() {
  const pct = Math.round(prefs.vol * 100);
  $("soundSwitch").classList.toggle("on", prefs.on); $("soundSwitch").setAttribute("aria-checked", prefs.on);
  $("vol").value = pct; $("vol").style.setProperty("--v", `${pct}%`); $("volNum").textContent = `${pct}%`;
  $("volIcon").textContent = !prefs.on || pct === 0 ? "🔇" : pct < 50 ? "🔉" : "🔊";
  $("muteBtn").textContent = prefs.on ? "🔊" : "🔇";
  document.querySelectorAll("#swGrid .switch").forEach((b) => b.classList.toggle("on", !prefs.off.includes(b.dataset.k)));
  applyVol();
}
const savePrefs = () => { store.set("fg_audio", prefs); syncAudioUI(); };
const toggleSound = () => { prefs.on = !prefs.on; if (!prefs.on) silence(); savePrefs(); };
$("soundSwitch").addEventListener("click", toggleSound);
$("muteBtn").addEventListener("click", toggleSound);
$("vol").addEventListener("input", () => { prefs.vol = Number($("vol").value) / 100; savePrefs(); });
$("vol").addEventListener("change", () => playSound("click"));
for (const key of Object.keys(LABELS)) {
  const row = document.createElement("div"); row.className = "sw-item";
  row.innerHTML = `<span>${LABELS[key]}</span><button type="button" class="switch mini" role="switch" data-k="${key}" aria-label="${LABELS[key]}"><i></i></button>`;
  row.querySelector("button").addEventListener("click", () => {
    prefs.off = prefs.off.includes(key) ? prefs.off.filter((k) => k !== key) : [...prefs.off, key]; savePrefs();
  });
  $("swGrid").appendChild(row);
}
syncAudioUI();

// Focus is back: cut the distraction sound short
function calmDown() {
  queue = queue.filter((k) => !STOPPABLE.has(k));
  if (cur && STOPPABLE.has(cur.key) && performance.now() - cur.t0 > CONFIG.minPlayMs) { stopCurrent(); playNext(); }
}

// ===== Beep alarm (eyes closed) =====
let beepCtx = null, beepTimer = null;
function beepOnce() {
  const o = beepCtx.createOscillator(), g = beepCtx.createGain();
  o.type = "square"; o.frequency.value = 880; g.gain.value = 0.4;
  o.connect(g).connect(beepCtx.destination); o.start(); o.stop(beepCtx.currentTime + 0.25);
}
function startAlarm() {
  if (s.alarmOn) return;
  s.alarmOn = true; s.alarmSince = performance.now();
  playSound("sleepy", true); beepTimer = setInterval(() => playSound("sleepy", true), 6000);
}
function stopAlarm() {
  if (!s || !s.alarmOn) return;
  s.alarmMs += performance.now() - s.alarmSince; s.alarmOn = false; s.okSince = null;
  clearInterval(beepTimer); beepTimer = null;
}

// ===== Camera + models =====
async function loadModels() {
  if (landmarker) return;
  const mod = await import(`${MP}/vision_bundle.mjs`);
  const fileset = await mod.FilesetResolver.forVisionTasks(`${MP}/wasm`);
  loadStep("Loading face model…", 50);
  const make = (Cls, path, extra) => async (delegate) => Cls.createFromOptions(fileset, { baseOptions: { modelAssetPath: path, delegate }, runningMode: "VIDEO", ...extra });
  const face = make(mod.FaceLandmarker, FACE_MODEL, { numFaces: 1, outputFaceBlendshapes: true, minFaceDetectionConfidence: 0.65, minFacePresenceConfidence: 0.65, minTrackingConfidence: 0.65 });
  try { landmarker = await face("GPU"); } catch { landmarker = await face("CPU"); }
  loadStep("Loading face detector…", 68);
  try { faceDet = await make(mod.FaceDetector, DET_MODEL, { minDetectionConfidence: 0.5 })("GPU"); } catch { try { faceDet = await make(mod.FaceDetector, DET_MODEL, { minDetectionConfidence: 0.5 })("CPU"); } catch { faceDet = null; } }
  loadStep("Loading phone & hand detection…", 82);
  const objMake = make(mod.ObjectDetector, OBJ_MODEL, { scoreThreshold: CONFIG.phoneScore, categoryAllowlist: ["cell phone", "remote"] });
  try { objDet = await objMake("GPU"); } catch { try { objDet = await objMake("CPU"); } catch { objDet = null; } }
  try { handDet = await make(mod.HandLandmarker, HAND_MODEL, { numHands: 2, minHandDetectionConfidence: 0.3, minHandPresenceConfidence: 0.3, minTrackingConfidence: 0.3 })("CPU"); } catch { handDet = null; }
  try { poseDet = await make(mod.PoseLandmarker, POSE_MODEL, { numPoses: 1, minPoseDetectionConfidence: 0.4, minPosePresenceConfidence: 0.4, minTrackingConfidence: 0.4 })("CPU"); } catch { poseDet = null; }
  loadStep("Almost ready…", 95);
}
async function startCamera() {
  stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
  $("video").srcObject = stream; await $("video").play();
}
function stopCamera() { if (stream) stream.getTracks().forEach((t) => t.stop()); stream = null; $("video").srcObject = null; }
async function keepAwake() { try { wakeLock = await navigator.wakeLock.request("screen"); } catch {} }
document.addEventListener("visibilitychange", () => { if (s && document.visibilityState === "visible") keepAwake(); });

// ===== Helpers =====
function countUp(el, to, f) {
  const t0 = performance.now();
  (function step(n) { const k = Math.min(1, (n - t0) / 900); el.textContent = f(Math.round(to * (1 - (1 - k) ** 3))); if (k < 1) requestAnimationFrame(step); })(t0);
}
const pad = (n) => String(n).padStart(2, "0");
const fmt = (ms) => { const t = Math.max(0, Math.round(ms / 1000)); return `${pad(Math.floor(t / 3600))}:${pad(Math.floor((t % 3600) / 60))}:${pad(t % 60)}`; };
const fmtShort = (ms) => { const m = Math.round(ms / 60000); return m >= 60 ? `${Math.floor(m / 60)} hr ${m % 60} min` : `${m} min`; };

let statusUntil = 0;
function setStatus(text, warn = false, holdMs = 0) {
  const n = performance.now();
  if (!holdMs && n < statusUntil) return;
  if (holdMs) statusUntil = n + holdMs;
  $("status").textContent = text;
  $("statusPill").classList.toggle("warn", warn);
}
function renderHud() {
  const elapsed = s.totalMs - Math.max(0, s.endAt - Date.now());
  const focusMs = Math.max(0, elapsed - s.alarmMs - (s.alarmOn ? performance.now() - s.alarmSince : 0));
  const gain = Math.max(0, Math.floor(focusMs / 6000) - s.distractions * 5);
  const xp = s.baseProg.xp + gain, lv = levelOf(xp), lo = (lv - 1) ** 2 * 100, hi = lv ** 2 * 100;
  $("hRank").textContent = RANKS[Math.min(lv - 1, RANKS.length - 1)];
  $("hLvl").textContent = `Lv ${lv}`;
  if (lv > s.lastLv) { s.lastLv = lv; playSound("levelup"); $("hud").classList.add("lvl"); setTimeout(() => $("hud").classList.remove("lvl"), 1900); }
  $("hGain").textContent = `+${gain} XP`;
  $("hXpFill").style.width = `${((xp - lo) / (hi - lo)) * 100}%`;
  $("hXpText").textContent = `${xp} / ${hi} XP`;
}

// Face box: runs on every camera frame so it follows you without lag
function drawLoop() {
  if (!s) return;
  const v = $("video"), c = $("overlay");
  if (v.videoWidth && c.width !== v.videoWidth) { c.width = v.videoWidth; c.height = v.videoHeight; }
  const W = c.width, H = c.height, ctx = c.getContext("2d"), now = performance.now();
  ctx.clearRect(0, 0, W, H);

  let tg = null;
  if (faceDet && v.readyState >= 2 && now - s.tFace > 140) {
    s.tFace = now;
    try {
      const d = faceDet.detectForVideo(v, now).detections[0], sc = d?.categories?.[0]?.score ?? 0;
      if (d && sc >= 0.5) { s.pct = Math.round(sc * 100); if (sc >= 0.6) s.faceSeenAt = now; }
    } catch {}
  }
  if (s.target) { const q = s.target; tg = { x: q.x0 * W, y: q.y0 * H, w: (q.x1 - q.x0) * W, h: (q.y1 - q.y0) * H }; }
  if (tg) {
    const b = (s.box ??= { ...tg }); s.boxAt = now;
    for (const k of ["x", "y", "w", "h"]) b[k] += (tg[k] - b[k]) * 0.75;
  } else if (s.box && now - (s.boxAt || 0) > 250) { s.box = null; s.pct = null; }

  $("statusPill").hidden = false;
  const b = s.box;
  if (b) {
    const warn = $("statusPill").classList.contains("warn"), col = warn ? "#ff6b5e" : s.accent;
    const pad = b.w * 0.08, x = W - (b.x + b.w) - pad, y = b.y - pad * 1.4, w = b.w + pad * 2, h = b.h + pad * 2.4;
    const lw = Math.max(2, W / 240), fs = Math.round(W / 26), lh = fs * 1.7;
    const rr = (X, Y, A, B, R) => { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(X, Y, A, B, R) : ctx.rect(X, Y, A, B); };
    ctx.lineWidth = lw; ctx.strokeStyle = col; ctx.shadowColor = col; ctx.shadowBlur = lw * (5 + 3 * Math.sin(now / 280));
    rr(x, y, w, h, w * 0.12); ctx.stroke(); ctx.shadowBlur = 0;
    ctx.font = `700 ${fs}px "Bricolage Grotesque", system-ui, sans-serif`; ctx.textBaseline = "middle";
    const pill = (text, px, py, fill) => {
      const pw = ctx.measureText(text).width + fs;
      rr(px, py, pw, lh, lh / 2); ctx.fillStyle = fill; ctx.fill();
      ctx.lineWidth = 1.5; ctx.strokeStyle = "rgba(255,255,255,0.6)"; ctx.stroke();
      ctx.fillStyle = "#fff"; ctx.fillText(text, px + fs / 2, py + lh / 2 + 1);
      return pw;
    };
    pill(s.pct ? `${s.pct}%` : "Face", x, Math.max(4, y - lh - lw * 2), "rgba(255,255,255,0.22)");  // percent: top-left
  }
  v.requestVideoFrameCallback ? v.requestVideoFrameCallback(drawLoop) : requestAnimationFrame(drawLoop);
}

function fire(key) {
  const now = performance.now();
  const cd = (CONFIG.cooldownByKey[key] ?? CONFIG.cooldownSec) * 1000;
  if (s.lastFire[key] && now - s.lastFire[key] < cd) return;
  s.lastFire[key] = now; s.lastKey = key; if (DISTRACTIONS.includes(key)) s.cleanSince = null; playSound(key, key === "hide" || key === "motivation");
  setStatus(LABELS[key], true, 3000);
  if (DISTRACTIONS.includes(key)) {
    s.distractions++; s.distractRun++;
    if (s.distractRun >= CONFIG.distractTrigger) { s.distractRun = 0; playSound("distract3"); }
  }
}
// true once when cond stays true for `sec` seconds
const graceMs = () => Math.max(CONFIG.holdGraceMs, 2.5 * ((s && s.dt) || 0));
function hold(key, cond, sec, now) {
  if (cond) { s.holds[key] ??= now; s.lastTrue[key] = now; }
  else if (s.holds[key] !== undefined && now - s.lastTrue[key] > graceMs()) { delete s.holds[key]; delete s.fired[key]; }
  if (!cond || s.holds[key] === undefined || s.fired[key]) return false;
  if (now - s.holds[key] >= sec * 1000) { s.fired[key] = true; return true; }
  return false;
}

const avg = (a) => a.reduce((x, y) => x + y, 0) / (a.length || 1);
const variance = (a) => { const m = avg(a); return avg(a.map((x) => (x - m) ** 2)); };

// ===== Main check =====
function check() {
  const video = $("video");
  if (!landmarker || video.readyState < 2) return;
  const now = performance.now();
  s.dt = s.lastCheck ? (s.dt || 0) * 0.8 + (now - s.lastCheck) * 0.2 : 0; s.lastCheck = now;

  // heavy models run on their own timers, so the face check never gets stuck behind them
  if (handDet && s.calibDone && now - s.tHand > 150) { s.tHand = now; handleHands(now, video); }
  if (poseDet && s.calibDone && now - s.tPose > 350) { s.tPose = now; handlePose(now, video); }
  if (objDet && s.calibDone && now - s.tObj > 500) {
    s.tObj = now;
    let seen = false;
    try { seen = objDet.detectForVideo(video, now).detections.length > 0; } catch {}
    if (seen) s.phoneHits.push(now);
    s.phoneHits = s.phoneHits.filter((q) => now - q < 2500);
    s.phoneSince = s.phoneHits.length >= 1 ? (s.phoneSince ?? now) : null;
    if (s.phoneHits.length >= 2) fire("phone");          // seen on 2 checks within 2.5 s (flicker is fine)
  }

  const res = landmarker.detectForVideo(video, now);
  if (!res.faceLandmarks || !res.faceLandmarks.length) return onAbsent(now);
  onPresent(now, res);
}

function runLoop() {
  if (!s) return;
  const t0 = performance.now();
  try { check(); } catch (e) { s.err = String((e && e.message) || e).slice(0, 70); }
  s.checkTimer = setTimeout(runLoop, Math.max(4, 1000 / CONFIG.checksPerSecond - (performance.now() - t0)));
}

function openGesture(now, yes) {
  if (yes) { s.openSince ??= now; if (!s.openFired && now - s.openSince >= CONFIG.openSec * 1000) { s.openFired = true; fire("motivation"); } }
  else { s.openSince = null; s.openFired = false; }
}

function handlePose(now, video) {
  let r; try { r = poseDet.detectForVideo(video, now); } catch { return; }
  const p = r.landmarks?.[0]; if (!p) return openGesture(now, false);
  const sw = Math.abs(p[11].x - p[12].x); if (sw < 0.05) return;
  const out = (sh, el) => Math.abs(el.x - sh.x) > 0.7 * sw && Math.abs(el.y - sh.y) < 0.9 * sw;
  const ang = (a, b, c) => { const u = [a.x - b.x, a.y - b.y], v = [c.x - b.x, c.y - b.y]; return Math.acos((u[0] * v[0] + u[1] * v[1]) / ((Math.hypot(...u) * Math.hypot(...v)) || 1)) * 180 / Math.PI; };
  // biceps flex: upper arm out to the side, forearm up, elbow bent
  const flex = (sh, el, wr) => Math.abs(el.x - sh.x) > 0.45 * sw && Math.abs(el.y - sh.y) < 0.8 * sw && wr.y < el.y - 0.25 * sw && ang(sh, el, wr) < 115;
  const flexing = flex(p[11], p[13], p[15]) || flex(p[12], p[14], p[16]);
  openGesture(now, (out(p[11], p[13]) && out(p[12], p[14])) || flexing);
}

function gHold(key, cond, sec, now) {
  s.g ??= {};
  const g = (s.g[key] ??= { since: null, last: 0, fired: false });
  if (cond) { g.since ??= now; g.last = now; }
  else if (g.since !== null && now - g.last > graceMs()) { g.since = null; g.fired = false; }
  if (!cond || g.since === null || g.fired) return false;
  if (now - g.since >= sec * 1000) { g.fired = true; return true; }
  return false;
}

function handleHands(now, video) {
  let r; try { r = handDet.detectForVideo(video, now); } catch { return; }
  const hs = r.landmarks || [], tg = s.target;
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), ref = tg || s.lastTarget;
  {
    const downNow = (s.absentSince != null && s.absentDown) || (s.downSeenAt && now - s.downSeenAt < 800);
    const hc = hs[0] ? hs[0][9] : null;
    const handLow = hs.some((h) => h[9].y > 0.45);
    const still = !!hc && !!s.hpPrev && Math.hypot(hc.x - s.hpPrev.x, hc.y - s.hpPrev.y) < 0.02;
    s.hpPrev = hc;
    if (gHold("phoneHand", downNow && handLow && still, CONFIG.handPhoneSec, now)) fire("phone");
  }
  for (const hd of hs) {
    const open = [[8, 6], [12, 10], [16, 14], [20, 18]].every(([a, b]) => dist(hd[a], hd[0]) > dist(hd[b], hd[0]) * 1.05);
    if (open && hd[9].y > (ref ? ref.y1 : 0.6)) s.handLowAt = now;
  }
  if (!poseDet) openGesture(now, hs.length === 2 && Math.abs(hs[0][9].x - hs[1][9].x) > 0.5);
  const up = (h) => h[12].y < h[0].y - 0.06;
  const nam = hs.length === 2 && Math.hypot(hs[0][9].x - hs[1][9].x, hs[0][9].y - hs[1][9].y) < 0.14 && hs.every(up);
  if (hold("namaste", nam, 1, now)) fire("namaste");
  const fb = tg || s.lastTarget;
  if (!fb) return;
  const w = fb.x1 - fb.x0, ht = fb.y1 - fb.y0, cx = (fb.x0 + fb.x1) / 2;
  let hair = false, salute = false;
  for (const hd of hs) {
    const p = hd[9], dx = Math.abs(p.x - cx);
    if (p.y < fb.y0 + 0.15 * ht && p.y > fb.y0 - 1.0 * ht && dx < w * 1.4) hair = true;
    else if (hs.length === 1 && p.y < fb.y0 + 0.45 * ht && dx > w * 0.35 && dx < w * 1.2) salute = true;
  }
  s.gAct = hair || salute;
  if (gHold("hair", hair, 0.8, now)) fire("beautiful");
  if (gHold("salute", salute, 1, now)) fire("namaste");
}

function onAbsent(now) {
  s.presentSince = null;
  s.target = null;
  s.eyesSince = null; s.okSince = null; s.holds = {}; s.fired = {};
  if (s.absentSince === null || s.absentSince === undefined) { s.absentSince = now; s.absentDown = !!s.downSeenAt && now - s.downSeenAt < 2500; }
  const secs = (now - s.absentSince) / 1000, down = s.absentDown;
  if (secs > 0.4) s.cleanSince = null;
  setStatus(down ? "Looking down" : "Face not visible", !down);
  if (!down && s.calibDone && !s.hideFired && secs >= CONFIG.hideAfterSec && secs < CONFIG.away2MinSeconds) { s.hideFired = true; fire("hide"); }
  const a2 = down ? CONFIG.downAway2Seconds : CONFIG.away2MinSeconds;
  if (secs >= CONFIG.away30MinSeconds) { if (!s.a30) { s.a30 = true; fire("away30"); } }
  else if (secs >= a2) { if (!s.a2) { s.a2 = true; fire("away2"); } }
}

const KEYS = ["lookDown", "blink", "smile", "jaw", "lookUp", "tongue", "puff", "asym", "gazeX", "pitch", "yaw"];

function onPresent(now, res) {
  if (!s.firstSeen) { s.firstSeen = true; playSound("click"); }
  s.presentSince ??= now;
  if (s.absentSince && now - s.presentSince >= CONFIG.returnMs) { if (s.a2) playSound("back"); s.absentSince = null; s.a2 = false; s.a30 = false; s.hideFired = false; }

  const lm = res.faceLandmarks[0];
  const cats = res.faceBlendshapes?.[0]?.categories || [];
  const b = (n) => cats.find((c) => c.categoryName === n)?.score ?? 0;
  let x0 = 1, y0 = 1, x1 = 0, y1 = 0;
  for (const p of lm) { if (p.x < x0) x0 = p.x; if (p.x > x1) x1 = p.x; if (p.y < y0) y0 = p.y; if (p.y > y1) y1 = p.y; }
  s.target = { x0, y0, x1, y1 }; s.lastTarget = s.target;
  const nose = lm[1], le = lm[33], re = lm[263], chin = lm[152], eyeMidY = (le.y + re.y) / 2;

  const raw = {
    blink: (b("eyeBlinkLeft") + b("eyeBlinkRight")) / 2,
    smile: (b("mouthSmileLeft") + b("mouthSmileRight")) / 2,
    jaw: b("jawOpen"),
    lookDown: (b("eyeLookDownLeft") + b("eyeLookDownRight")) / 2,
    lookUp: (b("eyeLookUpLeft") + b("eyeLookUpRight")) / 2,
    tongue: b("tongueOut"), puff: b("cheekPuff"),
    asym: Math.abs(b("mouthSmileLeft") - b("mouthSmileRight")),
    gazeX: (b("eyeLookInLeft") + b("eyeLookOutRight")) - (b("eyeLookOutLeft") + b("eyeLookInRight")),
    pitch: CONFIG.pitchSign * (nose.y - eyeMidY) / (chin.y - eyeMidY),
    yaw: (nose.x - (le.x + re.x) / 2) / Math.abs(re.x - le.x)
  };
  // smoothing cuts jitter and false triggers
  for (const k of KEYS) s.sm[k] = s.sm[k] === undefined ? raw[k] : s.sm[k] * CONFIG.smooth + raw[k] * (1 - CONFIG.smooth);
  s.jawE.push({ t: now, v: s.lastJaw === undefined ? 0 : Math.abs(raw.jaw - s.lastJaw) }); s.lastJaw = raw.jaw;
  while (s.jawE.length && now - s.jawE[0].t > 3000) s.jawE.shift();

  // silent calibration: learn the person's neutral face
  if (!s.calibDone) {
    setStatus("Calibrating — look straight at the camera");
    for (const k of KEYS) s.calib[k] = (s.calib[k] || 0) + s.sm[k];
    if (++s.calibN >= CONFIG.calibFrames) { for (const k of KEYS) s.base[k] = s.calib[k] / s.calibN; 
      const B = s.base; B.smile = Math.min(B.smile, 0.12); B.jaw = Math.min(B.jaw, 0.08); B.blink = Math.min(B.blink, 0.2);
      B.lookUp = Math.min(B.lookUp, 0.15); B.asym = Math.min(B.asym, 0.1); B.tongue = 0; B.puff = 0;
      s.calibDone = true; playSound("calibrated"); }
    return;
  }
  const d = {}; for (const k of KEYS) d[k] = s.sm[k] - s.base[k];
  const smile = Math.max(0, d.smile), jaw = Math.max(0, d.jaw);
  if (d.pitch > CONFIG.downPitch) { s.downSince ??= now; if (now - s.downSince > CONFIG.downHoldMs) s.downSeenAt = now; } else s.downSince = null;


  // Eyes closed (not while laughing/squinting)
  if (d.blink > CONFIG.blinkDelta && smile < CONFIG.laughSmile) {
    s.cleanSince = null;
    s.eyesSince ??= now; s.okSince = null;
    setStatus("Eyes closed", true);
    if ((now - s.eyesSince) / 1000 >= CONFIG.eyesClosedSeconds) startAlarm();
    debug(d); return;
  }
  s.eyesSince = null;
  if (s.alarmOn) { s.okSince ??= now; if ((now - s.okSince) / 1000 >= CONFIG.recoverSeconds) stopAlarm(); }

  setStatus("Focused");
  if (hold("laugh", smile > CONFIG.laughSmile && jaw > CONFIG.laughJaw, CONFIG.laughSec, now)) fire("laugh");

  const still = Math.abs(d.yaw) < CONFIG.lookMove && Math.abs(d.pitch) < 0.05;
  if (hold("smileLong", smile > CONFIG.smileLong, CONFIG.smileLongSec, now) ||
      hold("zone", d.lookUp > CONFIG.lookUpDelta && still, CONFIG.zoneOutSec, now)) fire("zoneout");

  if (hold("silly", d.tongue > 0.4 || d.puff > 0.5 || d.asym > 0.6, CONFIG.sillySec, now)) fire("silly");
  if (hold("proud", smile > 0.15 && smile < CONFIG.smileLong && jaw < 0.15 && d.pitch < CONFIG.proudPitch, CONFIG.proudSec, now)) fire("proud");

  // Talking: lots of mouth movement, no big smile
  if (s.jawE.reduce((a, e) => a + e.v, 0) > CONFIG.talkEnergy && smile < CONFIG.laughSmile) { s.jawE = []; fire("talking"); }

  // Looking around: head swings left/right, each side held briefly
  const side = d.yaw > CONFIG.lookMove ? 1 : d.yaw < -CONFIG.lookMove ? -1 : 0;
  if (side !== s.candSide) { s.candSide = side; s.candSince = now; }
  if (side !== 0 && side !== s.lastSide && now - s.candSince >= CONFIG.lookDwellMs) {
    if (s.lastSide !== 0) s.lookT.push(now);
    s.lastSide = side;
  }
  s.lookT = s.lookT.filter((t) => now - t < CONFIG.lookAroundWindowSec * 1000);
  if (s.lookT.length >= CONFIG.lookAroundMoves) { s.lookT = []; fire("lookaround"); }

  // Staring down at a screen without moving
  s.hist.push({ y: d.yaw, p: d.pitch, g: d.gazeX }); if (s.hist.length > Math.round(CONFIG.checksPerSecond * 2.5)) s.hist.shift();
  const calm = s.hist.length >= Math.round(CONFIG.checksPerSecond * 2.5) && variance(s.hist.map((a) => a.y)) < CONFIG.stillVar && variance(s.hist.map((a) => a.p)) < CONFIG.stillVar && variance(s.hist.map((a) => a.g)) < CONFIG.gazeVar;
  if (hold("screen", d.pitch > CONFIG.screenPitch && d.lookDown > CONFIG.screenEyeDown && calm, CONFIG.screenSec, now)) fire("screen");

  // Focus is back? Stop the distraction sound
  // (reading with your head down counts as focused, so it does not block this)
  const bad = (smile > CONFIG.laughSmile && jaw > CONFIG.laughJaw) || smile > CONFIG.smileLong || d.tongue > 0.4 || d.puff > 0.5 || d.asym > 0.6 ||
    s.jawE.reduce((a, e) => a + e.v, 0) > CONFIG.talkEnergy * 0.6 || side !== 0 || Math.abs(d.yaw) > CONFIG.awayLook || d.lookUp > CONFIG.lookUpDelta ||
    (!!s.phoneSince && cur && cur.key === "phone") || !!s.gAct || Object.keys(s.holds).some((k) => k !== "proud");
  if (bad) s.cleanSince = null;
  else { s.cleanSince ??= now; if (now - s.cleanSince > CONFIG.calmMs) calmDown(); }

  // Turned away for a long time
  if (hold("away", Math.abs(d.yaw) > CONFIG.awayLook, CONFIG.awayLookSec, now)) fire("distracted");
  debug(d);
}

let lastDbg = 0;
function debug(d) {
  if (!$("debugOn").checked || performance.now() - lastDbg < 300) return;
  lastDbg = performance.now();
  $("debug").hidden = false;
  const extra = `sound:${prefs.on ? "on" : "off"} ctx:${beepCtx ? beepCtx.state : "-"} playing:${cur ? cur.key : "-"} queue:${queue.length} last:${s.lastKey || "-"} hands:${s.gAct ? "near-head" : "-"} phoneHits:${s.phoneHits.length} fps:${s.dt ? Math.round(1000 / s.dt) : "-"} err:${s.err || "-"}\n`;
  $("debug").textContent = extra + Object.entries(d).map(([k, v]) => `${k} ${v.toFixed(2)}`).join("  ");
}

// ===== Timer =====
function tick() {
  const left = s.endAt - Date.now();
  $("timeLeft").textContent = fmt(left);
  renderHud();
  const elapsed = s.totalMs - Math.max(0, left);
  const hours = Math.floor(elapsed / (CONFIG.hourlyMin * 60000));
  if (hours > s.hoursDone && left > 0) { s.hoursDone = hours; playSound("hourly"); }
  if (left <= 0) endSession(true);
}

// ===== Start / End =====
const TIPS = ["Keep your face well lit for better detection", "Look straight at the camera for the first 3 seconds", "Cover your face and a sound will play instantly", "Every focused minute earns you XP", "Distractions cost you XP, stay locked in"];
let loadCur = 0, loadTarget = 0, loadStart = 0, loadTimer = null;
function loadStep(msg, pct) { if (msg) $("loadText").textContent = msg; if (pct) loadTarget = Math.max(loadTarget, pct); }
function loaderOn() {
  loadCur = 0; loadTarget = 8; loadStart = performance.now(); let n = 0;
  $("loader").hidden = false; $("loadTip").textContent = TIPS[0];
  loadTimer = setInterval(() => {
    loadCur += (loadTarget - loadCur) * 0.12;
    $("loadPct").textContent = `${Math.round(loadCur)}%`; $("loadFill").style.width = `${loadCur}%`;
    $("loadTime").textContent = `${((performance.now() - loadStart) / 1000).toFixed(1)}s`;
    if (++n % 28 === 0) $("loadTip").textContent = TIPS[(n / 28) % TIPS.length];
  }, 100);
}
function loaderOff() { clearInterval(loadTimer); $("loader").hidden = true; }

async function startSession() {
  $("setupError").textContent = "";
  const btn = $("startBtn"); btn.disabled = true; btn.textContent = "Loading camera…";
  try { await actx().resume(); } catch {}
  loaderOn(); loadStep("Starting camera…", 10);
  try {
    const cam = startCamera().then(() => loadStep(null, 40));
    await Promise.all([cam, loadModels(), preloadSounds()]);
    loadStep("Almost ready…", 100); await new Promise((r) => setTimeout(r, 500));
  }
  catch (err) {
    stopCamera(); loaderOff();
    $("setupError").textContent = err.name === "NotAllowedError" ? "Allow camera access to continue." : "Could not load the camera or models. Check your internet and open the page via localhost or https.";
    btn.disabled = false; btn.textContent = "Start studying"; return;
  }
  btn.disabled = false; btn.textContent = "Start studying";

  const totalMs = selectedMin * 60000;
  s = { totalMs, endAt: Date.now() + totalMs, alarmOn: false, alarmSince: 0, alarmMs: 0, eyesSince: null, okSince: null,
    absentSince: null, a2: false, a30: false, hides: [], holds: {}, fired: {}, lastTrue: {}, lastFire: {},
    hist: [], hf: 0, pitchHist: [], handLowAt: 0, armsOutAt: 0, pf: 0, downSeenAt: 0, absentDown: false, lastTarget: null, firstSeen: false, lastLv: levelOf(store.get("fg_progress", { xp: 0, mins: 0 }).xp),
    target: null, box: null, pct: null, fd: 0, baseProg: store.get("fg_progress", { xp: 0, mins: 0 }),
    accent: getComputedStyle(document.documentElement).getPropertyValue("--b").trim() || "#35c4ff",
    talkT: [], jawE: [], mouthOpen: false, lookT: [], lastSide: 0, candSide: 0, candSince: 0,
    sm: {}, calib: {}, base: {}, calibN: 0, calibDone: false, frame: 0, phoneSince: null, phoneHits: [], hpPrev: null,
    distractions: 0, distractRun: 0, hoursDone: 0,
    checkTimer: 0, tickTimer: setInterval(tick, 250), tHand: 0, tPose: 0, tObj: 0, tFace: 0, lastCheck: 0, dt: 0, err: "" };
  $("setup").classList.remove("active"); $("session").hidden = false; document.body.classList.add("cam"); loaderOff(); playSound("start");
  try { await document.documentElement.requestFullscreen?.(); } catch {}
  keepAwake(); tick(); requestAnimationFrame(drawLoop); runLoop();
}

function endSession(completed) {
  if (!s) return;
  clearInterval(s.checkTimer); clearInterval(s.tickTimer); stopAlarm(); stopCamera(); silence();
  if (wakeLock) { wakeLock.release().catch(() => {}); wakeLock = null; }
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});

  const elapsed = Math.min(s.totalMs, s.totalMs - Math.max(0, s.endAt - Date.now()));
  const focusMs = Math.max(0, elapsed - s.alarmMs), focusMin = Math.floor(focusMs / 60000);
  const gained = Math.max(0, Math.floor(focusMs / 6000) - s.distractions * 5) + (completed ? 50 : 0);
  const prog = store.get("fg_progress", { xp: 0, mins: 0 });
  const before = levelOf(prog.xp);
  prog.xp += gained; prog.mins += focusMin; store.set("fg_progress", prog);

  $("sumTitle").textContent = completed ? "Session complete" : "Session ended";
  $("sumTotal").textContent = fmtShort(elapsed); $("sumFocus").textContent = fmtShort(focusMs);
  $("sumAlarms").textContent = s.distractions; countUp($("sumXp"), gained, (n) => `+${n} XP`);
  const up = levelOf(prog.xp) > before; $("levelUp").hidden = !up;
  if (up) $("levelUp").textContent = `Level up! You are now Lv ${levelOf(prog.xp)}.`;
  const days = store.get("fg_days", {}), k = dayKey(), st = store.get("fg_stats", { sessions: 0, perfect: 0, goalDays: 0 });
  days[k] = (days[k] || 0) + focusMin; store.set("fg_days", days);
  st.sessions++; if (completed && s.distractions === 0) st.perfect++;
  if (days[k] >= store.get("fg_goal", 120) && st.lastGoal !== k) { st.goalDays++; st.lastGoal = k; }
  store.set("fg_stats", st);
  renderXp(); renderStats(); s = null;
  $("session").hidden = true; document.body.classList.remove("cam"); $("debug").hidden = true; show("summary");
  if (completed) playSound("proud");
}

$("startBtn").addEventListener("click", startSession);
$("stopBtn").addEventListener("click", () => endSession(false));
$("againBtn").addEventListener("click", () => { silence(); show("setup"); });

// ===== Splash =====
(() => {
  const sp = $("splash"); if (!sp) return;
  const done = () => { sp.classList.add("hide"); setTimeout(() => sp.remove(), 700); };
  const timer = setTimeout(done, 2800);
  sp.addEventListener("click", () => { clearTimeout(timer); done(); });
})();

// ===== Study AI (ZenMux, OpenAI-compatible). The key lives only in this phone's storage, never in the code. =====
// Built-in key (visible to anyone who opens this file, so only use a key you are fine losing; it can be replaced in Settings).
const AI_DEFAULT_KEY = "sk-payg-SU0IbtPyQnwC5DXL2MK-_gUVBNsNg81Y--9BtSmTZqOB28YMbUBIHi9-ImMA63xUwL7bcijJOs21vntLP4-OLj1l8EQk1iPK0HvGsAAO4jRsuU6wKvg-3kC9QKJqHTaKr1GDO_cpZv9Nk9SM311tHdLA41M1";
const aiCfg = Object.assign({ key: "", url: "https://zenmux.ai/api/v1", model: "anthropic/claude-fable-5.2" }, store.get("fg_ai", {}));
if (!aiCfg.key) aiCfg.key = AI_DEFAULT_KEY;
const aiHist = [];
function aiShowSettings(on) { $("aiSettings").hidden = !on; $("aiKey").value = aiCfg.key; $("aiModel").value = aiCfg.model; }
function aiOpen(on) {
  $("aiSheet").hidden = !on; $("aiFab").classList.toggle("off", on);
  if (on) { if (!aiCfg.key) aiShowSettings(true); setTimeout(() => $("aiText").focus(), 400); }
}
function aiMsg(role, text) {
  const m = document.createElement("div"); m.className = `ai-msg ${role}`; m.textContent = text;
  $("aiLog").appendChild(m); $("aiLog").scrollTop = $("aiLog").scrollHeight; return m;
}
function aiSystem() {
  const p = store.get("fg_progress", { xp: 0, mins: 0 });
  return `You are Study AI, a friendly and motivating study buddy inside a focus-tracker app. The student is level ${levelOf(p.xp)} and has studied ${p.mins} minutes in total. Reply in the same language the student writes in (Hinglish if they write Hinglish). Keep answers short and clear (under 120 words unless asked for more), use simple steps, and do not use markdown tables.`;
}
async function aiAsk(text) {
  aiHist.push({ role: "user", content: text });
  if (aiHist.length > 16) aiHist.splice(0, aiHist.length - 16);
  const r = await fetch(`${aiCfg.url}/chat/completions`, {
    method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${aiCfg.key}` },
    body: JSON.stringify({ model: aiCfg.model, max_tokens: 700, messages: [{ role: "system", content: aiSystem() }, ...aiHist] })
  });
  if (!r.ok) { aiHist.pop(); throw new Error(`${r.status}: ${(await r.text()).slice(0, 140)}`); }
  const j = await r.json(), out = j.choices?.[0]?.message?.content || "(empty reply)";
  aiHist.push({ role: "assistant", content: out });
  return out;
}
async function aiSend(text) {
  text = (text || $("aiText").value).trim();
  if (!text) return;
  if (!aiCfg.key) { aiShowSettings(true); return; }
  $("aiText").value = ""; aiMsg("me", text);
  const typing = aiMsg("bot typing", ""); typing.innerHTML = "<i></i><i></i><i></i>";
  $("aiSend").disabled = true;
  try { const out = await aiAsk(text); typing.remove(); aiMsg("bot", out); }
  catch (e) { typing.remove(); aiMsg("bot err", `Could not reach the AI. ${e.message}\nCheck the key, the model name and your internet.`); }
  $("aiSend").disabled = false;
}
async function aiLoadModels() {
  $("aiStatus").textContent = "Loading models…";
  try {
    const r = await fetch(`${aiCfg.url}/models`, { headers: { Authorization: `Bearer ${$("aiKey").value.trim()}` } });
    if (!r.ok) throw new Error(r.status);
    const ids = ((await r.json()).data || []).map((m) => m.id).sort((a, b) => (/fable/.test(b) - /fable/.test(a)) || a.localeCompare(b));
    const sel = $("aiModelSel"); sel.innerHTML = "";
    for (const id of ids) { const o = document.createElement("option"); o.value = id; o.textContent = id; sel.appendChild(o); }
    sel.hidden = false; $("aiModel").value = ids.includes($("aiModel").value) ? $("aiModel").value : (ids[0] || $("aiModel").value);
    $("aiStatus").textContent = `${ids.length} models found. Pick one and press Save.`;
  } catch (e) { $("aiStatus").textContent = `Could not load models (${e.message}). Type the model name by hand.`; }
}
$("aiFab").addEventListener("click", () => aiOpen(true));
$("aiClose").addEventListener("click", () => aiOpen(false));
$("aiGear").addEventListener("click", () => aiShowSettings($("aiSettings").hidden));
$("aiLoad").addEventListener("click", aiLoadModels);
$("aiModelSel").addEventListener("change", () => { $("aiModel").value = $("aiModelSel").value; });
$("aiSave").addEventListener("click", () => {
  aiCfg.key = $("aiKey").value.trim(); aiCfg.model = $("aiModel").value.trim() || aiCfg.model;
  store.set("fg_ai", aiCfg); $("aiStatus").textContent = "Saved on this phone."; if (aiCfg.key) setTimeout(() => aiShowSettings(false), 600);
});
$("aiSend").addEventListener("click", () => aiSend());
$("aiText").addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); aiSend(); } });
document.querySelectorAll(".ai-chips button").forEach((b) => b.addEventListener("click", () => {
  if (b.dataset.send) aiSend(b.dataset.send); else { $("aiText").value = b.dataset.fill; $("aiText").focus(); }
}));
aiMsg("bot", "Hi! I am your study buddy. Ask me a doubt, or tap a button below.");
