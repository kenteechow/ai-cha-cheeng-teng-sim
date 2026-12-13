/* p_sound.js — 聲音（WebAudio 合成）。用戶未畀音樂，所以背景音樂用合成 lo-fi 循環（見 KNOWN_ISSUES）。
   背景音樂同音效各有開關同音量拉條；瀏覽器要撳過一下先出聲；按掣聲只喺玩家真係撳先響；快進期間細聲啲。 */
var SND = { ctx: null, mg: null, sg: null, bgm: null, started: false };
function sndCtx() {
  if (SND.ctx) return SND.ctx;
  var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
  SND.ctx = new AC(); SND.mg = SND.ctx.createGain(); SND.sg = SND.ctx.createGain(); SND.mg.connect(SND.ctx.destination); SND.sg.connect(SND.ctx.destination);
  soundApply(); return SND.ctx;
}
function soundApply() {
  if (!SND.ctx) return;
  var duck = (G && SPEEDS[G.speed] >= 10) ? 0.5 : 1;
  SND.mg.gain.value = SET.music ? SET.musicVol * 0.35 * duck : 0;
  SND.sg.gain.value = SET.sfx ? SET.sfxVol * 0.6 : 0;
}
function tone(f, t0, dur, type, vol, dest) {
  var c = SND.ctx, o = c.createOscillator(), g = c.createGain();
  o.type = type || 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol || 0.3, t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(dest || SND.sg); o.start(t0); o.stop(t0 + dur + 0.05);
}
var SFX = {
  click: function (t) { tone(880, t, 0.06, 'triangle', 0.18); }, open: function (t) { tone(660, t, 0.08, 'sine', 0.15); tone(990, t + 0.05, 0.1, 'sine', 0.12); },
  close: function (t) { tone(700, t, 0.07, 'sine', 0.12); tone(470, t + 0.05, 0.09, 'sine', 0.1); }, cash: function (t) { tone(1320, t, 0.12, 'square', 0.08); tone(1760, t + 0.08, 0.22, 'square', 0.07); },
  err: function (t) { tone(220, t, 0.18, 'sawtooth', 0.08); }, event: function (t) { [660, 830, 990].forEach(function (f, i) { tone(f, t + i * 0.09, 0.25, 'triangle', 0.14); }); },
  month: function (t) { [523, 659, 784, 1046].forEach(function (f, i) { tone(f, t + i * 0.11, 0.4, 'sine', 0.14); }); }, win: function (t) { [523, 659, 784, 1046, 1318].forEach(function (f, i) { tone(f, t + i * 0.09, 0.5, 'triangle', 0.15); }); },
  pour: function (t) { tone(300 + Math.random() * 80, t, 0.12, 'sine', 0.06); }
};
function sfxPlay(k, force) {
  if (!SND.started && !force) return;
  var c = sndCtx(); if (!c || !SFX[k] || (!SET.sfx && !force)) return;
  SFX[k](c.currentTime + 0.01);
}
/* 背景音樂：四個和弦循環，輕鬆午後感 */
function bgmLoop() {
  var c = SND.ctx; if (!c) return;
  var chords = [[220, 277, 330], [196, 247, 294], [175, 220, 262], [196, 247, 311]], beat = 0.6, t0 = c.currentTime + 0.05;
  chords.forEach(function (ch, i) {
    ch.forEach(function (f) { tone(f, t0 + i * beat * 4, beat * 3.8, 'sine', 0.05, SND.mg); });
    for (var b = 0; b < 4; b++) tone(ch[(b + i) % 3] * 2, t0 + i * beat * 4 + b * beat, beat * 0.9, 'triangle', 0.025, SND.mg);
  });
  SND.bgm = setTimeout(bgmLoop, chords.length * beat * 4 * 1000);
}
function soundStart() {
  if (SND.started) { soundApply(); return; }
  var go = function () {
    if (SND.started) return; SND.started = true; var c = sndCtx(); if (!c) return; if (c.resume) c.resume(); soundApply(); bgmLoop();
    document.removeEventListener('pointerdown', go, true);
  };
  document.addEventListener('pointerdown', go, true);
}
document.addEventListener('pointerdown', function () { if (SND.ctx) soundApply(); }, true);
