/* Chế độ LIVE phía người chơi: vào phòng, chờ, đếm ngược, gửi điểm, tự nối lại.
   Màn hình dựng bằng các hàm HTML của src/ui/ui.js (STS.ui.h). */
(function () {
  var STS = window.STS, T = STS.TEXT, L = T.live;
  var ws = null, retry = 0, retryTimer = null, offset = 0;
  var room = null, rankInfo = null, runRound = 0, closedOnPurpose = false;
  var lastSent = null;

  function store(k, v) { try { v === undefined ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} }
  function load(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  /* crypto.randomUUID chỉ có ở https/localhost; trên http://IP-LAN thì không → tự sinh. */
  function pid() {
    var id = load('sts-pid');
    if (!id) {
      var b = new Uint8Array(12); crypto.getRandomValues(b);
      id = 'p' + Array.from(b, function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
      store('sts-pid', id);
    }
    return id;
  }
  function now() { return Date.now() + offset; }
  function fill(s, o) { return s.replace(/\{(\w+)\}/g, function (_, k) { return o[k]; }); }

  var live = STS.live = {
    active: false, pin: null,
    available: function () { return /^https?:$/.test(location.protocol); },
    joinScreen: joinScreen,
    resumeIfSaved: function (urlPin) {
      var saved = load('sts-live');
      if (!saved) return false;
      try { saved = JSON.parse(saved); } catch (e) { return false; }
      if (!saved || (urlPin && saved.pin !== urlPin)) return false;
      connect(saved.pin, saved.name);
      return true;
    },
  };

  /* ---------- màn vào phòng ---------- */
  function joinScreen(pin) {
    var h = STS.ui.h, saved = {};
    try { saved = JSON.parse(load('sts-live') || '{}'); } catch (e) {}
    var n = h.show(h.el('<div class="screen scrim join" data-screen="join"><div class="card"><div class="head"><span>' + L.joinTitle + '</span></div><div class="body">' +
      '<label>' + L.pin + '<input data-f="pin" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off"></label>' +
      '<label>' + L.name + '<input data-f="name" maxlength="16" autocomplete="nickname" placeholder="' + h.esc(L.namePlaceholder) + '"></label>' +
      '<p class="err" hidden></p></div>' +
      '<div class="foot"><button class="btn glow" data-a="join">' + L.join + '</button><button class="btn ghost" data-a="back">' + L.back + '</button></div></div></div>'));
    var fPin = n.querySelector('[data-f=pin]'), fName = n.querySelector('[data-f=name]'), err = n.querySelector('.err');
    fPin.value = pin || ''; fName.value = saved.name || load('sts-name') || '';
    (fPin.value ? fName : fPin).focus();
    function go() {
      var p = fPin.value.replace(/\D/g, ''), name = fName.value.trim();
      err.hidden = false;
      if (p.length !== 4) { err.textContent = L.needPin; return fPin.focus(); }
      if (!name) { err.textContent = L.needName; return fName.focus(); }
      err.hidden = true;
      store('sts-name', name);
      connect(p, name);
    }
    n.addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); });
    h.on(n, '[data-a=join]', go);
    h.on(n, '[data-a=back]', function () { leave(); STS.ui.welcome(); });
  }

  function message(text, buttons) {
    var h = STS.ui.h;
    var n = h.show(h.el('<div class="screen scrim" data-screen="live-msg"><div class="card"><div class="body"><p class="livemsg">' + h.esc(text) + '</p></div>' +
      (buttons ? '<div class="foot"><button class="btn" data-a="home">' + L.home + '</button></div>' : '') + '</div></div>'));
    if (buttons) h.on(n, '[data-a=home]', function () { leave(); STS.ui.welcome(); });
  }

  function banner(text) {
    var b = document.querySelector('.livebanner');
    if (!text) { if (b) b.remove(); return; }
    if (!b) { b = document.createElement('div'); b.className = 'livebanner'; document.getElementById('ui').appendChild(b); }
    b.textContent = text;
  }

  /* ---------- kết nối ---------- */
  function connect(pin, name) {
    clearTimeout(retryTimer);
    closedOnPurpose = false;
    live.active = true; live.pin = pin; live.name = name;
    if (!room) message(L.connecting);
    var url = (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/api/rooms/' + pin + '/ws' +
      '?role=player&pid=' + encodeURIComponent(pid()) + '&name=' + encodeURIComponent(name);
    var sock = ws = new WebSocket(url), gotAny = false;
    sock.onmessage = function (e) {
      var m; try { m = JSON.parse(e.data); } catch (x) { return; }
      gotAny = true;
      if (m.serverNow) offset = m.serverNow - Date.now();
      if (m.t === 'room') { retry = 0; banner(null); store('sts-live', JSON.stringify({ pin: pin, name: name })); onRoom(m); }
      else if (m.t === 'error') { closedOnPurpose = true; try { sock.close(); } catch (x) {} fail(m); }
    };
    sock.onclose = function (e) {
      if (sock !== ws || closedOnPurpose) return;
      if (e.code === 4001) { closedOnPurpose = true; live.active = false; return message(L.replaced, true); }
      if (!gotAny && !room) { live.active = false; store('sts-live'); return message(L.error, true); }
      banner(L.reconnecting);
      retryTimer = setTimeout(function () { connect(pin, name); }, Math.min(5000, 500 * Math.pow(2, retry++)));
    };
  }

  function fail(m) {
    live.active = false; room = null; store('sts-live');
    STS.ui.h.hudHide();
    if (STS.ui.scene().session) STS.ui.scene().clearRun();
    message(m.message || L.error, true);
  }

  function leave() {
    closedOnPurpose = true; live.active = false; room = null; rankInfo = null; runRound = 0;
    clearTimeout(retryTimer); banner(null);
    store('sts-live');
    if (ws) { try { ws.close(); } catch (e) {} ws = null; }
  }

  function send(msg) { if (ws && ws.readyState === 1) ws.send(JSON.stringify(msg)); }

  function report(s, done) {
    lastSent = { t: 'score', round: runRound, score: s.score, stats: s.stats, done: !!done };
    send(lastSent);
  }

  /* Đồng hồ chạy riêng từng người (dừng khi mở popup) nên tiến độ lưu trên máy: refresh không được chơi lại. */
  function savedProgress(m) {
    try {
      var p = JSON.parse(load('sts-run') || 'null');
      return p && p.pin === live.pin && p.round === m.round && p.seed === m.seed ? p : null;
    } catch (e) { return null; }
  }
  function saveProgress(m, p) {
    p.pin = live.pin; p.round = m.round; p.seed = m.seed;
    store('sts-run', JSON.stringify(p));
  }

  /* ---------- trạng thái phòng ---------- */
  function onRoom(m) {
    var prev = room; room = m;
    var scene = STS.ui.scene();
    if (m.state === 'lobby') {
      rankInfo = null; runRound = 0;
      if (scene.session) scene.clearRun();
      STS.ui.h.hudHide();
      STS.ui.howto({ waiting: fill(L.waiting, { pin: live.pin }), you: m.you.name });
      return;
    }
    if (m.state === 'playing') {
      if (runRound === m.round) {                       // đang chơi vòng này: nối lại, gửi lại điểm mới nhất
        if (lastSent && lastSent.round === m.round && (lastSent.score > m.you.score || (lastSent.done && !m.you.done))) send(lastSent);
        return;
      }
      runRound = m.round; rankInfo = null; lastSent = null;
      var resume = savedProgress(m);
      if (m.you.round === m.round && (m.you.score > 0 || m.you.done)) {
        resume = resume || {};
        resume.stats = m.you.stats;
        if (m.you.done) resume.timeLeft = 0;
      }
      if (now() < m.startAt) countdown(m, resume); else start(m, resume);
      return;
    }
    // ended
    if (m.rank) { rankInfo = { rank: m.rank, total: m.total }; STS.ui.liveRank(rankInfo); }
    if (runRound === m.round && scene.session) scene.forceEnd();   // host kết thúc sớm / hết 3 phút
    else {
      if (!prev || prev.state !== 'ended') message(L.ended + (m.rank ? '\n\n' + fill(L.rank, m) : ''));
    }
  }

  function countdown(m, resume) {
    var h = STS.ui.h;
    STS.ui.h.hudHide();
    var n = h.show(h.el('<div class="screen countdown" data-screen="countdown"><div class="ready">' + L.ready + '</div><div class="num"></div></div>'));
    var num = n.querySelector('.num'), shown = null;
    (function tick() {
      if (room !== m) return;                           // trạng thái đã đổi
      var left = (m.startAt - now()) / 1000;
      if (left <= 0) return start(m, resume);
      var v = Math.ceil(left) > 3 ? '' : String(Math.ceil(left));
      if (v !== shown) {
        shown = v; num.textContent = v;
        num.classList.remove('pop'); void num.offsetWidth; num.classList.add('pop');
        if (v) STS.audio.play('ting');
      }
      requestAnimationFrame(tick);
    })();
  }

  function start(m, resume) {
    STS.audio.play('correct');
    STS.ui.play({
      live: true, seed: m.seed, duration: m.duration, resume: resume, onChange: report,
      onProgress: function (p) { saveProgress(m, p); },
      onFinish: function (s) { report(s, true); },
    });
  }

  live.rankInfo = function () { return rankInfo; };
  live.leave = leave;
})();
