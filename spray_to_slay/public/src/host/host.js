/* Màn host (chiếu lên máy chiếu): tạo phòng, phòng chờ + QR, bảng xếp hạng live, bục top 3. */
(function () {
  var STS = window.STS, H = STS.TEXT.host;
  var app = document.getElementById('app'), toastEl = document.getElementById('toast');
  var ws = null, retry = 0, offset = 0, room = null, players = new Map(), screen = '', pending = false, ticking = false;

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function fill(s, o) { return s.replace(/\{(\w+)\}/g, function (_, k) { return o[k]; }); }
  function now() { return Date.now() + offset; }
  function fmt(sec) { var s = Math.max(0, Math.ceil(sec)); return ('0' + Math.floor(s / 60)).slice(-2) + ':' + ('0' + s % 60).slice(-2); }
  function toast(t) { toastEl.textContent = t || ''; toastEl.hidden = !t; }
  function saved() { try { return JSON.parse(sessionStorage.getItem('sts-host') || 'null'); } catch (e) { return null; } }
  function save(v) { try { v ? sessionStorage.setItem('sts-host', JSON.stringify(v)) : sessionStorage.removeItem('sts-host'); } catch (e) {} }
  function send(m) { if (ws && ws.readyState === 1) ws.send(JSON.stringify(m)); }
  function joinUrl(pin) { return location.origin + '/?pin=' + pin; }

  /* Cùng luật với worker/logic.js: điểm ↓, quiz đúng ↓, ai đạt điểm đó trước, tên. Sửa thì sửa cả hai. */
  function ranked() {
    var q = function (p) { return p.stats && p.stats.quiz ? p.stats.quiz.count : 0; };
    return Array.from(players.values()).sort(function (a, b) {
      return b.score - a.score || q(b) - q(a) || (a.scoreAt || 0) - (b.scoreAt || 0) || a.name.localeCompare(b.name);
    });
  }

  function topBar(extra) {
    return '<div class="top"><img class="logo" alt="ANESSA" src="assets/logo.png"><span class="title">' + H.title + '</span><span class="spacer"></span>' +
      (extra || '') + '<button class="icon" data-a="mute" title="Âm thanh">' + (STS.audio.muted() ? '🔇' : '🔊') + '</button></div>';
  }
  function wire() {
    var m = app.querySelector('[data-a=mute]');
    if (m) m.onclick = function () { STS.audio.init(); m.textContent = STS.audio.toggle() ? '🔇' : '🔊'; };
  }

  /* ---------- màn đầu ---------- */
  function home(note) {
    screen = 'home';
    app.innerHTML = topBar() + '<div class="home"><h1>SPRAY TO SLAY</h1><img class="hero" alt="" src="' + STS.ASSETS.bottle.uri + '">' +
      (note ? '<p class="muted">' + esc(note) + '</p>' : '') + '<button class="btn big" data-a="create">' + H.create + '</button></div>';
    wire();
    app.querySelector('[data-a=create]').onclick = create;
  }

  function create() {
    STS.audio.init();
    var b = app.querySelector('[data-a=create]');
    b.disabled = true; b.textContent = H.creating;
    fetch('/api/rooms', { method: 'POST' }).then(function (r) { return r.json(); }).then(function (d) {
      if (!d.pin) throw new Error(d.error || 'Lỗi tạo phòng');
      save(d); players = new Map(); room = null; connect(d);
    }).catch(function (e) { home(e.message); });
  }

  /* ---------- kết nối ---------- */
  function connect(d) {
    var url = (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/api/rooms/' + d.pin + '/ws?role=host&token=' + encodeURIComponent(d.hostToken);
    var sock = ws = new WebSocket(url);
    sock.onmessage = function (e) {
      var m = JSON.parse(e.data);
      if (m.serverNow) offset = m.serverNow - Date.now();
      if (m.t === 'error') { save(null); sock.onclose = null; return home(m.code === 'no-room' ? H.noRoom : m.message); }
      retry = 0; toast(null);
      if (m.t === 'room') {
        players = new Map(m.players.map(function (p) { return [p.pid, p]; }));
        var changed = !room || room.state !== m.state || room.round !== m.round;
        room = m; room.pin = d.pin;
        if (changed) render(); else refresh();
      } else if (m.t === 'player') {
        var old = players.get(m.player.pid);
        m.player.bumped = old && m.player.score > old.score;
        players.set(m.player.pid, m.player); refresh();
      } else if (m.t === 'gone') { players.delete(m.pid); refresh(); }
    };
    sock.onclose = function () {
      if (sock !== ws) return;
      toast(H.lost);
      setTimeout(function () { connect(d); }, Math.min(5000, 500 * Math.pow(2, retry++)));
    };
  }

  function render() {
    if (room.state === 'lobby') lobby();
    else if (room.state === 'playing') playing();
    else podium();
  }
  /* Gom nhiều cập nhật điểm vào một lần vẽ. */
  function refresh() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(function () {
      pending = false;
      if (screen === 'lobby') chips();
      else if (screen === 'playing') rows();
      // bục top 3: kết quả đã chốt, không vẽ lại để khỏi cắt ngang hiệu ứng
    });
  }

  /* ---------- phòng chờ ---------- */
  function lobby() {
    screen = 'lobby';
    var qr = qrcode(0, 'M'); qr.addData(joinUrl(room.pin)); qr.make();
    app.innerHTML = topBar() + '<div class="lobby"><div class="panel join"><div class="muted">' + H.joinAt + '</div>' +
      '<div class="url">' + esc(location.host) + '</div><div class="muted">PIN</div><div class="pin">' + room.pin + '</div>' +
      '<div class="muted">' + H.orScan + '</div><div class="qr">' + qr.createSvgTag({ scalable: true, margin: 0 }) + '</div>' +
      (/^(localhost|127\.|\[::1\])/.test(location.hostname) ? '<div class="warn">' + H.localhost + '</div>' : '') + '</div>' +
      '<div class="panel people"><h2 data-k="count"></h2><div class="muted">' + H.kickHint + '</div><div class="chips"></div>' +
      '<div class="bar"><button class="btn big" data-a="start">' + H.start + '</button></div></div></div>';
    wire();
    app.querySelector('[data-a=start]').onclick = function () { STS.audio.init(); send({ t: 'start' }); };
    app.querySelector('.chips').onclick = function (e) {
      var c = e.target.closest('.chip'); if (!c) return;
      var p = players.get(c.dataset.pid);
      if (p && confirm(fill(H.kickConfirm, { name: p.name }))) send({ t: 'kick', pid: p.pid });
    };
    chips();
  }
  function chips() {
    var box = app.querySelector('.chips'), list = Array.from(players.values()).sort(function (a, b) { return (a.joined || 0) - (b.joined || 0); });
    var have = new Set(Array.from(box.children, function (c) { return c.dataset.pid; }));
    Array.from(box.children).forEach(function (c) { if (!players.has(c.dataset.pid)) c.remove(); });
    list.forEach(function (p) {
      var c = have.has(p.pid) ? box.querySelector('[data-pid="' + p.pid + '"]') : null;
      if (!c) { c = document.createElement('button'); c.className = 'chip'; c.dataset.pid = p.pid; box.appendChild(c); STS.audio.play('pop'); }
      c.textContent = p.name; c.classList.toggle('off', !p.online);
    });
    app.querySelector('[data-k=count]').textContent = players.size ? fill(H.players, { n: players.size }) : H.noPlayers;
    app.querySelector('[data-a=start]').disabled = players.size === 0;
  }

  /* ---------- đang chơi ---------- */
  function playing() {
    screen = 'playing';
    app.innerHTML = topBar('<span class="muted" data-k="online"></span><button class="btn ghost" data-a="end">' + H.endEarly + '</button>') +
      '<div class="panel board"><div class="top"><h2 style="margin:0;color:#9b7527">' + H.leaderboard + '</h2><span class="muted" data-k="done"></span><span class="spacer"></span>' +
      '<span class="muted">' + H.autoEnd + '</span><span class="clock"></span></div><div class="rows"></div></div>';
    wire();
    app.querySelector('[data-a=end]').onclick = function () { if (confirm(H.endConfirm)) send({ t: 'end' }); };
    rows();
    if (!ticking) { ticking = true; requestAnimationFrame(tick); }
  }
  function tick() {
    if (screen !== 'playing') { ticking = false; return; }
    var cd = app.querySelector('.count'), before = (room.startAt - now()) / 1000;
    if (before > 0) {
      if (!cd) { cd = document.createElement('div'); cd.className = 'count'; cd.innerHTML = '<span>' + STS.TEXT.live.ready + '</span><b></b>'; app.appendChild(cd); }
      var v = Math.ceil(before) > 3 ? '' : String(Math.ceil(before));
      if (cd.querySelector('b').textContent !== v) { cd.querySelector('b').textContent = v; if (v) STS.audio.play('ting'); }
    } else if (cd) { cd.remove(); STS.audio.play('correct'); }
    var left = Math.min(room.maxRound, (room.endsAt - now()) / 1000), c = app.querySelector('.clock');
    c.textContent = fmt(left); c.classList.toggle('low', left <= 10);
    requestAnimationFrame(tick);
  }
  var TOP = 10;
  function rows() {
    var box = app.querySelector('.rows'), list = ranked(), top = list.slice(0, TOP), max = Math.max(1, list[0] ? list[0].score : 1);
    var h = box.clientHeight / TOP, keep = new Set(top.map(function (p) { return p.pid; }));
    box.style.setProperty('--h', (h - 8) + 'px');
    Array.from(box.children).forEach(function (r) { if (!keep.has(r.dataset.pid)) r.remove(); });
    top.forEach(function (p, i) {
      var r = box.querySelector('[data-pid="' + p.pid + '"]');
      if (!r) {
        r = document.createElement('div'); r.className = 'row'; r.dataset.pid = p.pid;
        r.innerHTML = '<span class="n"></span><span class="name"><i class="fill"></i><span></span></span><span class="s"></span>';
        r.style.transform = 'translateY(' + (TOP * h) + 'px)'; box.appendChild(r); void r.offsetWidth;
      }
      r.querySelector('.n').textContent = i + 1;
      r.querySelector('.name span').textContent = p.name + (p.done ? ' ✔' : '');
      r.querySelector('.fill').style.width = (p.score / max * 100) + '%';
      r.querySelector('.s').textContent = p.score;
      r.classList.toggle('r1', i === 0 && p.score > 0);
      if (p.bumped) { r.classList.remove('bump'); void r.offsetWidth; r.classList.add('bump'); p.bumped = false; }
      r.style.transform = 'translateY(' + (i * h) + 'px)';
    });
    var on = list.filter(function (p) { return p.online; }).length;
    app.querySelector('[data-k=online]').textContent = fill(H.online, { n: on });
    app.querySelector('[data-k=done]').textContent = fill(H.doneCount, { n: list.filter(function (p) { return p.done; }).length, total: list.length });
  }

  /* ---------- bục top 3 ---------- */
  function podium() {
    var list = ranked(), first = screen !== 'podium';
    screen = 'podium';
    var slot = function (p, k) {
      var prize = STS.TEXT.prizes[k - 1];
      return '<div class="place p' + k + '">' + '<div class="who">' + (p ? esc(p.name) : '—') + '</div><div class="pts">' + (p ? p.score + ' ' + H.pts : '') + '</div>' +
        '<figure class="prize"><img alt="" src="' + prize.img + '"><figcaption>' + esc(prize.name) + '</figcaption></figure><div class="step">' + k + '</div></div>';
    };
    app.innerHTML = topBar('<button class="btn ghost" data-a="room">' + H.newRoom + '</button><button class="btn" data-a="again">' + H.newRound + '</button>') +
      '<h1 class="headline">' + H.podium + '</h1>' +
      '<div class="podium">' + slot(list[1], 2) + slot(list[0], 1) + slot(list[2], 3) + '</div>' +
      '<div class="panel"><div class="muted" style="margin-bottom:.4em">' + H.fullList + ' (' + list.length + ')</div><div class="list">' +
      list.map(function (p, i) { return '<div><b>#' + (i + 1) + '</b><span>' + esc(p.name) + '</span><span>' + p.score + '</span></div>'; }).join('') + '</div></div>';
    wire();
    app.querySelector('[data-a=again]').onclick = function () { send({ t: 'reset' }); };
    app.querySelector('[data-a=room]').onclick = function () { save(null); if (ws) { ws.onclose = null; ws.close(); } home(); };
    var places = { 3: app.querySelector('.p3'), 2: app.querySelector('.p2'), 1: app.querySelector('.p1') };
    if (!first) { [1, 2, 3].forEach(function (k) { places[k].classList.add('in'); }); return; }
    [3, 2, 1].forEach(function (k, i) {
      setTimeout(function () {
        places[k].classList.add('in');
        STS.audio.play(k === 1 ? 'win' : 'ting');
        if (k === 1) confetti();
      }, 900 + i * 1300);
    });
  }
  function confetti() {
    var colors = ['#e4b93f', '#f7bdd3', '#8fc2e6', '#ffffff', '#b8ece0'];
    for (var i = 0; i < 120; i++) {
      var c = document.createElement('i'); c.className = 'confetti';
      c.style.left = Math.random() * 100 + 'vw'; c.style.background = colors[i % colors.length];
      c.style.setProperty('--dx', (Math.random() * 20 - 10) + 'vw');
      c.style.animationDuration = (3 + Math.random() * 3) + 's'; c.style.animationDelay = Math.random() * 1.5 + 's';
      document.body.appendChild(c);
      setTimeout(c.remove.bind(c), 8000);
    }
  }

  /* Nền sân tennis giống trong game, vẽ lại khi đổi cỡ cửa sổ. */
  function court() {
    var c = document.getElementById('court'), w = window.innerWidth, hh = window.innerHeight;
    c.width = w; c.height = hh;
    var g = c.getContext('2d'), k = hh / 960;
    g.scale(k, k);
    STS.art.background(g, w / k, 960);
  }
  window.addEventListener('resize', court);
  court();

  var s = saved();
  if (s) connect(s); else home();
})();
