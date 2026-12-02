// ===== Settings: yahan se sensitivity badal sakte ho =====
const CONFIG = {
  checksPerSecond: 8,
  eyesClosedSeconds: 2, blinkThreshold: 0.55, recoverSeconds: 2,   // aankh band = beep alarm
  away2MinSeconds: 120, away30MinSeconds: 1800,                     // chehra nahi dikha
  hideMinSec: 0.7, hideMaxSec: 20, hideCountTrigger: 2, hideWindowMin: 10, // muh chhupana
  talkTransitions: 8, talkWindowSec: 6,                             // baat karna
  laughSmile: 0.5, laughJaw: 0.25, laughSec: 0.6,                   // hasna
  smileLong: 0.35, smileLongSec: 8,                                 // der tak hasna
  zoneOutSec: 15,                                                   // soch mein dubna
  lookMove: 0.12, lookAroundMoves: 3, lookAroundWindowSec: 6,       // idhar-udhar dekhna
  phoneSec: 10, phonePitch: 0.08, phoneEyeDown: 0.4, phoneGazeVar: 0.02, // phone chalana
  sillySec: 0.5,                                                    // bekar sa muh
  proudSec: 1.5, proudPitch: -0.06,                                 // proud
  distractTrigger: 3,                                               // 3 baar distract
  hourlyMin: 60,
  cooldownSec: 25
};

const SOUNDS = {
  away30: "sounds/away30.mp3",       // 30 min se zyada nahi dikhe
  hide: "sounds/hide.mp3",           // muh chhupana (2-3 baar)
  talking: "sounds/talking.mp3",     // baat karna
  away2: "sounds/away2.mp3",         // 2 min se nahi dikhe
  laugh: "sounds/laugh.mp3",         // hasna
  hourly: "sounds/hourly.mp3",       // har 1 ghanta
  lookaround: "sounds/lookaround.mp3", // idhar-udhar dekhna
  phone: "sounds/phone.mp3",         // phone chalana
  zoneout: "sounds/zoneout.mp3",     // na padhna / hasna / soch mein dubna
  silly: "sounds/silly.mp3",         // bekar sa muh
  distract3: "sounds/distract3.mp3", // 3 baar distract
  proud: "sounds/proud.mp3"          // proud / time complete
};
const LABELS = {
  away30: "30 min gayab", hide: "Muh chhupana", talking: "Baat karna", away2: "2 min gayab",
  laugh: "Hasna", hourly: "1 ghanta poora", lookaround: "Idhar-udhar", phone: "Phone",
  zoneout: "Soch / hansi", silly: "Bekar muh", distract3: "3 baar distract", proud: "Proud / complete"
};
const DISTRACTIONS = ["hide", "talking", "away2", "laugh", "lookaround", "phone", "zoneout", "silly"];

const MP = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14";
const MODEL_URL = "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";

const $ = (id) => document.getElementById(id);
const screens = { setup: $("setup"), session: $("session"), summary: $("summary") };
let selectedMin = 120, landmarker = null, stream = null, wakeLock = null, s = null;

function show(name) { Object.entries(screens).forEach(([k, el]) => el.classList.toggle("active", k === name)); }

// ===== Duration =====
$("durations").addEventListener("click", (e) => {
  const chip = e.target.closest(".chip");
  if (!chip) return;
  document.querySelectorAll(".chip").forEach((c) => c.classList.remove("selected"));
  chip.classList.add("selected");
  selectedMin = Number(chip.dataset.min);
  $("customMin").value = "";
});
$("customMin").addEventListener("input", () => {
  const v = Number($("customMin").value);
  if (v > 0) { document.querySelectorAll(".chip").forEach((c) => c.classList.remove("selected")); selectedMin = v; }
});

// ===== Sound player (ek hi audio element, queue ke saath) =====
const player = new Audio();
player.preload = "auto";
let queue = [], busy = false;

function playNext() {
  if (busy || !queue.length) return;
  const key = queue.shift();
  busy = true;
  player.src = SOUNDS[key];
  player.currentTime = 0;
  player.play().catch((e) => { busy = false; $("setupError").textContent = `Sound nahi baji (${e.name}): ${player.getAttribute("src")}`; playNext(); });
}
player.addEventListener("ended", () => { busy = false; playNext(); });
player.addEventListener("error", () => {
  busy = false;
  const msg = `Sound file nahi mili: ${player.getAttribute("src")}. sounds folder aur naam check karo.`;
  $("setupError").textContent = msg;
  if (s) setStatus(msg, true, 5000);
  playNext();
});

function playSound(key) {
  if (queue.length >= 2) return;
  queue.push(key);
  playNext();
}

for (const key of Object.keys(SOUNDS)) {
  const b = document.createElement("button");
  b.type = "button"; b.className = "ghost"; b.textContent = LABELS[key];
  b.addEventListener("click", () => { queue = []; busy = false; playSound(key); });
  $("soundTests").appendChild(b);
}

// ===== Beep alarm (aankh band hone par) =====
let beepCtx = null, beepTimer = null;
function beepOnce() {
  const o = beepCtx.createOscillator(), g = beepCtx.createGain();
  o.type = "square"; o.frequency.value = 880; g.gain.value = 0.4;
  o.connect(g).connect(beepCtx.destination);
  o.start(); o.stop(beepCtx.currentTime + 0.25);
}
function startAlarm() {
  if (s.alarmOn) return;
  s.alarmOn = true; s.alarmSince = performance.now();
  $("alarm").hidden = false;
  if (beepCtx) { beepCtx.resume(); beepOnce(); beepTimer = setInterval(beepOnce, 500); }
}
function stopAlarm() {
  if (!s.alarmOn) return;
  s.alarmMs += performance.now() - s.alarmSince;
  s.alarmOn = false; s.okSince = null;
  $("alarm").hidden = true;
  clearInterval(beepTimer); beepTimer = null;
}

// ===== Camera + model =====
async function loadDetector() {
  if (landmarker) return;
  const mod = await import(`${MP}/vision_bundle.mjs`);
  const fileset = await mod.FilesetResolver.forVisionTasks(`${MP}/wasm`);
  const make = (delegate) => mod.FaceLandmarker.createFromOptions(fileset, {
    baseOptions: { modelAssetPath: MODEL_URL, delegate },
    runningMode: "VIDEO", numFaces: 1, outputFaceBlendshapes: true
  });
  try { landmarker = await make("GPU"); } catch { landmarker = await make("CPU"); }
}
async function startCamera() {
  stream = await navigator.mediaDevices.getUserMedia({
    video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } }, audio: false
  });
  $("video").srcObject = stream;
  await $("video").play();
}
function stopCamera() {
  if (stream) stream.getTracks().forEach((t) => t.stop());
  stream = null; $("video").srcObject = null;
}
async function keepAwake() { try { wakeLock = await navigator.wakeLock.request("screen"); } catch {} }
document.addEventListener("visibilitychange", () => { if (s && document.visibilityState === "visible") keepAwake(); });

// ===== Helpers =====
const pad = (n) => String(n).padStart(2, "0");
const fmt = (ms) => { const t = Math.max(0, Math.round(ms / 1000)); return `${pad(Math.floor(t / 3600))}:${pad(Math.floor((t % 3600) / 60))}:${pad(t % 60)}`; };
const fmtShort = (ms) => { const m = Math.round(ms / 60000); return m >= 60 ? `${Math.floor(m / 60)} ghanta ${m % 60} min` : `${m} min`; };
let statusTimer = null;
function setStatus(text, warn = false, holdMs = 0) {
  if (s && s.statusLockUntil > performance.now() && !holdMs) return;
  if (s && holdMs) s.statusLockUntil = performance.now() + holdMs;
  $("status").textContent = text;
  $("status").classList.toggle("warn", warn);
}

// Event fire karo (cooldown ke saath)
function fire(key) {
  const now = performance.now();
  if (s.lastFire[key] && now - s.lastFire[key] < CONFIG.cooldownSec * 1000) return;
  s.lastFire[key] = now;
  playSound(key);
  setStatus(`Sound: ${LABELS[key]}`, true, 3000);
  if (DISTRACTIONS.includes(key)) {
    s.distractions++; s.distractRun++;
    $("alarmCount").textContent = s.distractions;
    if (s.distractRun >= CONFIG.distractTrigger) { s.distractRun = 0; s.lastFire.distract3 = now; playSound("distract3"); }
  }
}

// cond lagatar sec tak true rahe to ek baar true deta hai
function hold(key, cond, sec, now) {
  if (!cond) { delete s.holds[key]; delete s.fired[key]; return false; }
  s.holds[key] ??= now;
  if (!s.fired[key] && now - s.holds[key] >= sec * 1000) { s.fired[key] = true; return true; }
  return false;
}

const avg = (a) => a.reduce((x, y) => x + y, 0) / (a.length || 1);
const variance = (a) => { const m = avg(a); return avg(a.map((x) => (x - m) ** 2)); };

// ===== Main check =====
function check() {
  const video = $("video");
  if (!landmarker || video.readyState < 2) return;
  const now = performance.now();
  const res = landmarker.detectForVideo(video, now);

  if (!res.faceLandmarks || !res.faceLandmarks.length) return onAbsent(now);
  onPresent(now, res);
}

function onAbsent(now) {
  s.eyesSince = null; s.okSince = null; s.holds = {}; s.fired = {};
  s.absentSince ??= now;
  const secs = (now - s.absentSince) / 1000;
  setStatus("Chehra nahi dikh raha…", true);
  if (secs >= CONFIG.away30MinSeconds) { if (!s.a30) { s.a30 = true; fire("away30"); } }
  else if (secs >= CONFIG.away2MinSeconds) { if (!s.a2) { s.a2 = true; fire("away2"); } }
}

function onPresent(now, res) {
  // wapas aaye: muh chhupana count karo
  if (s.absentSince) {
    const d = (now - s.absentSince) / 1000;
    if (d >= CONFIG.hideMinSec && d <= CONFIG.hideMaxSec) {
      s.hides.push(now);
      s.hides = s.hides.filter((t) => now - t < CONFIG.hideWindowMin * 60000);
      if (s.hides.length >= CONFIG.hideCountTrigger) { s.hides = []; fire("hide"); }
    }
    s.absentSince = null; s.a2 = false; s.a30 = false;
  }

  const lm = res.faceLandmarks[0];
  const cats = res.faceBlendshapes?.[0]?.categories || [];
  const b = (n) => cats.find((c) => c.categoryName === n)?.score ?? 0;

  const blink = (b("eyeBlinkLeft") + b("eyeBlinkRight")) / 2;
  const smile = (b("mouthSmileLeft") + b("mouthSmileRight")) / 2;
  const jaw = b("jawOpen");
  const lookDown = (b("eyeLookDownLeft") + b("eyeLookDownRight")) / 2;
  const lookUp = (b("eyeLookUpLeft") + b("eyeLookUpRight")) / 2;
  const gazeX = (b("eyeLookInLeft") + b("eyeLookOutRight")) - (b("eyeLookOutLeft") + b("eyeLookInRight"));

  // sar ki position (image landmarks se)
  const nose = lm[1], le = lm[33], re = lm[263], chin = lm[152];
  const eyeMidY = (le.y + re.y) / 2;
  const pitchRaw = (nose.y - eyeMidY) / (chin.y - eyeMidY);
  const yawRaw = (nose.x - (le.x + re.x) / 2) / Math.abs(re.x - le.x);

  // calibration: shuru ke kuch frames seedha dekho
  if (s.calib.n < 20) {
    s.calib.p += pitchRaw; s.calib.y += yawRaw; s.calib.n++;
    setStatus("Seedha camera ki taraf dekho, calibrate ho raha hai…");
    if (s.calib.n === 20) { s.basePitch = s.calib.p / 20; s.baseYaw = s.calib.y / 20; }
    return;
  }
  const dp = pitchRaw - s.basePitch;      // + = neeche, - = upar
  const dy = yawRaw - s.baseYaw;

  // --- Aankh band: beep alarm ---
  if (blink > CONFIG.blinkThreshold) {
    s.eyesSince ??= now; s.okSince = null;
    setStatus("Aankhein band ho rahi hain…", true);
    if ((now - s.eyesSince) / 1000 >= CONFIG.eyesClosedSeconds) startAlarm();
    updateDebug({ blink, smile, jaw, lookDown, lookUp, dp, dy });
    return;
  }
  s.eyesSince = null;
  if (s.alarmOn) {
    s.okSince ??= now;
    if ((now - s.okSince) / 1000 >= CONFIG.recoverSeconds) stopAlarm();
  }
  setStatus("Sab theek hai, padhte raho");

  // --- Hasna ---
  const laughing = smile > CONFIG.laughSmile && jaw > CONFIG.laughJaw;
  if (hold("laugh", laughing, CONFIG.laughSec, now)) fire("laugh");

  // --- Der tak muskurana ya soch mein dubna ---
  const smilingLong = smile > CONFIG.smileLong;
  const stillMs = Math.abs(dy) < CONFIG.lookMove && Math.abs(dp) < 0.05;
  const zoning = lookUp > 0.25 && stillMs;
  if (hold("smileLong", smilingLong, CONFIG.smileLongSec, now) ||
      hold("zone", zoning, CONFIG.zoneOutSec, now)) fire("zoneout");

  // --- Bekar sa muh ---
  const silly = b("tongueOut") > 0.4 || b("cheekPuff") > 0.5 || b("mouthPucker") > 0.7 ||
                b("mouthFunnel") > 0.7 || Math.abs(b("mouthSmileLeft") - b("mouthSmileRight")) > 0.5;
  if (hold("silly", silly, CONFIG.sillySec, now)) fire("silly");

  // --- Proud: halki muskaan + thodi thuddi upar ---
  const proud = smile > 0.2 && smile < CONFIG.laughSmile && jaw < 0.2 && dp < CONFIG.proudPitch;
  if (hold("proud", proud, CONFIG.proudSec, now)) fire("proud");

  // --- Baat karna: muh baar-baar khulna band hona ---
  const open = s.mouthOpen ? jaw > 0.08 : jaw > 0.18;
  if (open !== s.mouthOpen) { s.mouthOpen = open; s.talkT.push(now); }
  s.talkT = s.talkT.filter((t) => now - t < CONFIG.talkWindowSec * 1000);
  if (s.talkT.length >= CONFIG.talkTransitions && smile < CONFIG.laughSmile) { s.talkT = []; fire("talking"); }

  // --- Idhar-udhar dekhna: sar baar-baar left-right ---
  const side = dy > CONFIG.lookMove ? 1 : dy < -CONFIG.lookMove ? -1 : 0;
  if (side !== 0 && side !== s.lastSide) {
    if (s.lastSide !== 0) s.lookT.push(now);
    s.lastSide = side;
  }
  s.lookT = s.lookT.filter((t) => now - t < CONFIG.lookAroundWindowSec * 1000);
  if (s.lookT.length >= CONFIG.lookAroundMoves) { s.lookT = []; fire("lookaround"); }

  // --- Phone: sar neeche + nazar neeche + nazar ek jagah tiki (padhne mein nazar left-right hoti hai) ---
  s.gazeHist.push(gazeX);
  if (s.gazeHist.length > CONFIG.checksPerSecond * 5) s.gazeHist.shift();
  const phoneLike = dp > CONFIG.phonePitch && lookDown > CONFIG.phoneEyeDown &&
                    s.gazeHist.length >= CONFIG.checksPerSecond * 4 && variance(s.gazeHist) < CONFIG.phoneGazeVar;
  if (hold("phone", phoneLike, CONFIG.phoneSec, now)) fire("phone");

  updateDebug({ blink, smile, jaw, lookDown, lookUp, dp, dy, gv: variance(s.gazeHist) });
}

let lastDebug = 0;
function updateDebug(v) {
  if (!$("debugOn").checked) return;
  const n = performance.now();
  if (n - lastDebug < 300) return;
  lastDebug = n;
  $("debug").hidden = false;
  $("debug").textContent = Object.entries(v).map(([k, x]) => `${k}: ${x.toFixed(2)}`).join("   ");
}

// ===== Timer =====
function tick() {
  const left = s.endAt - Date.now();
  const total = s.totalMs;
  $("timeLeft").textContent = fmt(left);
  $("barFill").style.width = `${Math.min(100, ((total - left) / total) * 100)}%`;

  const elapsed = total - Math.max(0, left);
  const alarmNow = s.alarmOn ? performance.now() - s.alarmSince : 0;
  $("focusPct").textContent = elapsed > 0 ? `${Math.round((1 - Math.min(1, (s.alarmMs + alarmNow) / elapsed)) * 100)}%` : "100%";

  const hours = Math.floor(elapsed / (CONFIG.hourlyMin * 60000));
  if (hours > s.hoursDone && left > 0) { s.hoursDone = hours; playSound("hourly"); }

  if (left <= 0) endSession(true);
}

// ===== Start / End =====
async function startSession() {
  $("setupError").textContent = "";
  const btn = $("startBtn");
  btn.disabled = true; btn.textContent = "Camera aur model load ho raha hai…";

  // audio ko tap par unlock karo
  try { player.src = SOUNDS.proud; player.muted = true; await player.play(); player.pause(); player.muted = false; busy = false; } catch { player.muted = false; }
  try { beepCtx = beepCtx || new (window.AudioContext || window.webkitAudioContext)(); await beepCtx.resume(); } catch {}

  try { await Promise.all([loadDetector(), startCamera()]); }
  catch (err) {
    stopCamera();
    $("setupError").textContent = err.name === "NotAllowedError"
      ? "Camera ki permission do, tabhi kaam karega."
      : "Camera ya model load nahi hua. Internet check karo aur page ko localhost ya https se kholo.";
    btn.disabled = false; btn.textContent = "Padhai shuru karo";
    return;
  }
  btn.disabled = false; btn.textContent = "Padhai shuru karo";

  const totalMs = selectedMin * 60000;
  s = {
    totalMs, endAt: Date.now() + totalMs,
    alarmOn: false, alarmSince: 0, alarmMs: 0, eyesSince: null, okSince: null,
    absentSince: null, a2: false, a30: false, hides: [],
    holds: {}, fired: {}, lastFire: {}, statusLockUntil: 0,
    talkT: [], mouthOpen: false, lookT: [], lastSide: 0, gazeHist: [],
    calib: { p: 0, y: 0, n: 0 }, basePitch: 0, baseYaw: 0,
    distractions: 0, distractRun: 0, hoursDone: 0,
    checkTimer: setInterval(check, 1000 / CONFIG.checksPerSecond),
    tickTimer: setInterval(tick, 250)
  };
  $("alarmCount").textContent = "0";
  $("focusPct").textContent = "100%";
  $("debug").hidden = true;
  setStatus("Seedha camera ki taraf dekho, calibrate ho raha hai…");
  show("session");
  keepAwake();
  tick();
}

function endSession(completed) {
  if (!s) return;
  clearInterval(s.checkTimer); clearInterval(s.tickTimer);
  stopAlarm(); stopCamera();
  if (wakeLock) { wakeLock.release().catch(() => {}); wakeLock = null; }
  const elapsed = Math.min(s.totalMs, s.totalMs - Math.max(0, s.endAt - Date.now()));
  $("sumTitle").textContent = completed ? "Shabaash, session poora hua!" : "Session band kiya";
  $("sumTotal").textContent = fmtShort(elapsed);
  $("sumFocus").textContent = fmtShort(Math.max(0, elapsed - s.alarmMs));
  $("sumAlarms").textContent = s.distractions;
  s = null;
  $("debug").hidden = true;
  show("summary");
  if (completed) playSound("proud");
}

$("startBtn").addEventListener("click", startSession);
$("stopBtn").addEventListener("click", () => endSession(false));
$("againBtn").addEventListener("click", () => show("setup"));
