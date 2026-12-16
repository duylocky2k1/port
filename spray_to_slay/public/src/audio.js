/* Âm thanh tổng hợp bằng WebAudio, không cần file. init() phải gọi từ một lần chạm (iOS). */
(function () {
  var STS = window.STS;
  var ctx = null, master = null, musicTimer = null, wind = null, muted = false;
  try { muted = localStorage.getItem('sts-muted') === '1'; } catch (e) {}

  function tone(freq, start, dur, vol, type) {
    var o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + start;
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + .015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + .05);
    return o;
  }
  function noiseBuffer(sec) {
    var b = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * sec), ctx.sampleRate), d = b.getChannelData(0);
    for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return b;
  }
  var sfx = {
    spray: function () {
      var s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime;
      s.buffer = noiseBuffer(.45); f.type = 'highpass'; f.frequency.value = 3200;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(.16, t + .04); g.gain.exponentialRampToValueAtTime(0.0001, t + .42);
      s.connect(f); f.connect(g); g.connect(master); s.start(t);
    },
    pop: function () { var o = tone(520, 0, .14, .18); o.frequency.exponentialRampToValueAtTime(190, ctx.currentTime + .12); },
    ting: function () { tone(1568, .05, .5, .12); tone(2349, .11, .55, .07); },
    correct: function () { [659, 831, 988, 1319].forEach(function (f, i) { tone(f, i * .09, .6, .11, 'triangle'); }); },
    wrong: function () { tone(392, 0, .45, .09, 'triangle'); tone(330, .16, .6, .08, 'triangle'); },
    bell: function () { tone(1047, 0, 1.1, .1); tone(2094, 0, .6, .04); },
    magic: function () { [784, 988, 1175, 1568, 1976, 2349].forEach(function (f, i) { tone(f, i * .08, .75, .085); }); },
    win: function () {
      [523, 659, 784, 1047].forEach(function (f, i) { tone(f, i * .16, .7, .12, 'triangle'); });
      [523, 659, 784, 1047].forEach(function (f) { tone(f, .72, 1.6, .075, 'triangle'); });
    },
  };

  /* Nhạc nền summer chill: hợp âm piano rải, chim hót thưa, gió nhẹ. */
  var chords = [[262, 330, 392, 494], [220, 262, 330, 392], [175, 220, 262, 330], [196, 247, 294, 392]];
  var bar = 0;
  function playBar() {
    if (ctx.state !== 'running' || muted) return;
    var c = chords[bar++ % chords.length];
    tone(c[0] / 2, 0, 3, .045, 'triangle');
    [0, 1, 2, 3, 2, 1].forEach(function (n, i) { tone(c[n] * 2, i * .5, 1.3, .032, 'triangle'); });
    if (Math.random() < .55) {
      var at = Math.random() * 2.2, base = 2600 + Math.random() * 900;
      for (var k = 0; k < 3; k++) {
        var o = tone(base, at + k * .16, .13, .018);
        o.frequency.exponentialRampToValueAtTime(base * 1.35, ctx.currentTime + at + k * .16 + .11);
      }
    }
  }
  function startMusic() {
    if (musicTimer) return;
    wind = ctx.createBufferSource(); wind.buffer = noiseBuffer(3); wind.loop = true;
    var f = ctx.createBiquadFilter(), g = ctx.createGain();
    f.type = 'lowpass'; f.frequency.value = 380; g.gain.value = .018;
    wind.connect(f); f.connect(g); g.connect(master); wind.start();
    playBar(); musicTimer = setInterval(playBar, 3000);
  }

  STS.audio = {
    init: function () {
      if (!ctx) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        ctx = new AC();
        master = ctx.createGain(); master.gain.value = muted ? 0 : 1; master.connect(ctx.destination);
      }
      if (ctx.state === 'suspended' && !document.hidden) ctx.resume();
      startMusic();
    },
    play: function (name) { if (ctx && !muted && sfx[name]) sfx[name](); },
    muted: function () { return muted; },
    toggle: function () {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 1;
      try { localStorage.setItem('sts-muted', muted ? '1' : '0'); } catch (e) {}
      return muted;
    },
  };
  document.addEventListener('visibilitychange', function () {
    if (!ctx) return;
    if (document.hidden) ctx.suspend(); else ctx.resume();
  });
})();
