/* Lớp HTML/CSS phủ trên canvas: welcome, hướng dẫn, HUD, popup, tổng kết, đổi quà. */
(function () {
  var STS = window.STS, C = STS.CONFIG, T = STS.TEXT;
  var root, scene, hudEl, layer, run = {};
  var params = new URLSearchParams(location.search);
  var dev = params.get('dev') === '1';

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function el(html) { var d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstElementChild; }
  function show(node) { layer.replaceChildren(node); return node; }
  function close() { layer.replaceChildren(); }
  function on(node, sel, fn) {
    node.querySelector(sel).addEventListener('click', function (e) { STS.audio.init(); fn(e); });
  }
  var ICON = {
    pause: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="5" y="4" width="5" height="16" rx="1.5"/><rect x="14" y="4" width="5" height="16" rx="1.5"/></svg>',
    on: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M17 9a4 4 0 0 1 0 6M19.5 6.5a8 8 0 0 1 0 11"/></svg>',
    off: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M17 9l5 6M22 9l-5 6"/></svg>',
  };
  function fmt(sec) { var s = Math.ceil(sec); return ('0' + Math.floor(s / 60)).slice(-2) + ':' + ('0' + s % 60).slice(-2); }

  function sparkles(host, n) {
    for (var i = 0; i < n; i++) {
      var s = el('<span class="spark">✦</span>');
      s.style.left = (10 + Math.random() * 80) + '%'; s.style.top = (20 + Math.random() * 55) + '%';
      s.style.fontSize = (3 + Math.random() * 4) + 'cqw';
      s.style.setProperty('--dx', (Math.random() * 16 - 8) + 'cqw'); s.style.setProperty('--dy', (-5 - Math.random() * 15) + 'cqw');
      s.style.animationDelay = Math.random() * .35 + 's';
      host.appendChild(s);
      setTimeout(s.remove.bind(s), 1700);
    }
  }
  function confetti(host) {
    var colors = ['#e4b93f', '#f7bdd3', '#8fc2e6', '#ffffff', '#b8ece0'];
    for (var i = 0; i < 46; i++) {
      var c = el('<span class="confetti"></span>');
      c.style.left = Math.random() * 100 + '%'; c.style.background = colors[i % colors.length];
      c.style.setProperty('--dx', (Math.random() * 30 - 15) + 'cqw');
      c.style.animationDuration = (2.4 + Math.random() * 2.2) + 's'; c.style.animationDelay = Math.random() * .9 + 's';
      host.appendChild(c);
      setTimeout(c.remove.bind(c), 5800);
    }
  }

  /* ---------- welcome + hướng dẫn ---------- */
  function welcome() {
    hudEl.hidden = true;
    // nút CHƠI NGAY thật đặt đè đúng lên nút vẽ sẵn trong key visual
    var n = show(el('<div class="screen welcome" data-screen="welcome">' +
      '<div class="kv"><img alt="' + esc(T.brand + ' ' + T.title) + '" src="assets/key-visual.jpg">' +
      '<button class="kvplay" data-a="start" aria-label="' + T.playNow + '">' + T.playNow + ' ›</button></div>' +
      '<div class="actions">' +
      (STS.live.available() ? '<button class="btn ghost" data-a="live">' + T.live.playWithClass + '</button>' : '') +
      '<button class="btn ghost" data-a="how">' + T.howtoButton + '</button></div></div>'));
    function go() {
      var v = el('<div class="veil"></div>');
      root.appendChild(v);
      setTimeout(v.remove.bind(v), 1150);
      n.style.pointerEvents = 'none';
      setTimeout(howto, 480);
    }
    on(n, '[data-a=start]', go);
    on(n, '[data-a=how]', go);
    if (STS.live.available()) on(n, '[data-a=live]', function () { STS.live.joinScreen(); });
  }

  function howto(opts) {
    var H = T.howto, wait = opts && opts.waiting;
    var foot = wait
      ? '<div class="waiting"><span>' + T.live.you + ' <b>' + esc(opts.you) + '</b></span><span>' + esc(wait) + '</span></div>'
      : '<button class="btn glow" data-a="play">' + T.start + '</button>';
    var n = show(el('<div class="screen howto" data-screen="howto"><div class="card"><div class="body">' +
      '<h2>' + esc(H.heading) + '</h2>' +
      H.paragraphs.map(function (p, i) {
        if (wait && i === 0) return '<p class="rule">' + esc(T.live.rule) + '</p><p>' + esc(p) + '</p>';
        return '<p' + (i === H.paragraphs.length - 1 ? ' class="now"' : '') + '>' + esc(p) + '</p>';
      }).join('') +
      '<h3>' + esc(H.bubblesHeading) + '</h3><div class="items"></div>' +
      '<p class="muted" style="text-align:center;margin-top:3cqw">' + esc(H.control) + '</p>' +
      '</div><div class="foot">' + foot + '</div></div></div>'));
    var list = n.querySelector('.items');
    ['spf', 'uv', 'water', 'booster', 'spray', 'quiz', 'knowledge', 'gift'].forEach(function (t, i) {
      var b = T.bubbles[t];
      var it = el('<div class="item"><canvas width="128" height="128"></canvas><div><b>' + esc(b.name) + '</b><small>' + esc(b.desc) + '</small></div><span class="pts">' + esc(b.points) + '</span></div>');
      it.style.animationDelay = (.15 + i * .13) + 's';
      it.querySelector('canvas').getContext('2d').drawImage(scene.textures.get('b-' + t).getSourceImage(), 0, 0);
      list.appendChild(it);
    });
    if (!wait) on(n, '[data-a=play]', function () { play(); });
  }

  /* ---------- HUD ---------- */
  function buildHud() {
    hudEl = el('<div class="hud" hidden><div class="top"><div class="brand">' + T.brand + '</div><div class="row">' +
      '<div class="stat score"><small>' + T.hud.points + '</small><b>0</b></div>' +
      '<div class="stat hearts"><small>' + T.hud.lives + '</small><b></b></div>' +
      '<div class="stat time"><small>' + T.hud.time + '</small><b>01:00</b></div>' +
      '<button class="round" data-a="pause" aria-label="Tạm dừng">' + ICON.pause + '</button>' +
      '<button class="round" data-a="mute" aria-label="Âm thanh"></button></div></div>' +
      '<div class="hint">' + T.hud.hint + '</div>' +
      '<button class="fire" data-a="fire">' + T.hud.spray + '</button></div>');
    root.insertBefore(hudEl, layer);
    var fire = hudEl.querySelector('.fire');
    fire.addEventListener('pointerdown', function (e) {
      e.preventDefault(); STS.audio.init(); fire.classList.add('down'); scene.spray();
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) {
      fire.addEventListener(ev, function () { fire.classList.remove('down'); });
    });
    on(hudEl, '[data-a=pause]', function (e) { e.currentTarget.blur(); scene.pauseRun(); });
    var mute = hudEl.querySelector('[data-a=mute]');
    mute.innerHTML = STS.audio.muted() ? ICON.off : ICON.on;
    mute.addEventListener('click', function () {
      STS.audio.init(); mute.innerHTML = STS.audio.toggle() ? ICON.off : ICON.on; mute.blur();
    });
  }

  function play(liveOpts) {
    close();
    run = {};
    hudEl.hidden = false;
    hudEl.querySelector('.hint').style.opacity = 1;
    hudEl.querySelector('.fire').hidden = false;
    var opts = liveOpts && liveOpts.live ? liveOpts : {};
    hudEl.querySelector('[data-a=pause]').hidden = !!opts.live;
    if (!opts.live && dev && +params.get('time') > 0) opts.duration = +params.get('time');
    scene.startRun(opts);
    hud(scene.session);
  }

  function hud(s) {
    hudEl.querySelector('.score b').textContent = s.score;
    var hb = hudEl.querySelector('.hearts b');
    if (hb.dataset.n !== String(s.lives)) {
      hb.dataset.n = s.lives;
      hb.innerHTML = [0, 1, 2].map(function (i) { return '<i class="' + (i < s.lives ? 'on' : '') + '">♥</i>'; }).join('');
    }
    var t = hudEl.querySelector('.time');
    t.querySelector('b').textContent = fmt(s.timeLeft);
    t.classList.toggle('low', s.timeLeft <= 10);
  }

  function lifeLost(lives) {
    var f = el('<div class="lost">' + T.hud.lifeLost + '</div>');
    hudEl.appendChild(f);
    setTimeout(f.remove.bind(f), 1200);
    var h = hudEl.querySelector('.hearts');
    h.classList.remove('bump'); void h.offsetWidth; h.classList.add('bump');
    hud(scene.session);
  }

  function points(n, x, y, cheer) {
    var f = el('<div class="float">+' + n + ' SUN POINTS</div>');
    f.style.left = Math.max(30, Math.min(70, x / C.width * 100)) + '%'; f.style.top = y / C.height * 100 + '%';
    hudEl.appendChild(f);
    setTimeout(function () { f.style.left = '20%'; f.style.top = '10%'; f.classList.add('go'); }, 520);
    setTimeout(function () {
      f.remove();
      var b = hudEl.querySelector('.score');
      b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump');
    }, 1090);
    hudEl.querySelectorAll('.cheer').forEach(function (c) { c.remove(); });
    var c = el('<div class="cheer">' + esc(cheer) + '</div>');
    hudEl.appendChild(c);
    setTimeout(c.remove.bind(c), 1350);
  }

  function firstSpray() { hudEl.querySelector('.hint').style.opacity = 0; }

  function timeUp(text) {
    hudEl.querySelector('.fire').hidden = true;
    hud(scene.session);
    var t = el('<div class="timeup">' + esc(text) + '</div>');
    hudEl.appendChild(t);
    setTimeout(t.remove.bind(t), 1750);
  }

  /* ---------- popup ---------- */
  function pause() {
    var n = show(el('<div class="screen scrim" data-screen="pause"><div class="card"><div class="body"><h2 class="gold">' + T.pause.title + '</h2></div>' +
      '<div class="foot"><button class="btn" data-a="resume">' + T.pause.resume + '</button></div></div></div>'));
    on(n, '[data-a=resume]', function () { close(); scene.session.resume(); });
  }

  function quiz(q, onAnswer, onDone) {
    var X = T.quiz;
    var n = show(el('<div class="screen scrim quiz" data-screen="quiz"><div class="card"><div class="head"><span>' + X.header + '</span>' +
'<span>❚❚ ' + fmt(scene.session.timeLeft) + '</span></div>' +
      '<div class="body"><div class="icon">?</div><div class="gold">' + X.reward + '</div><div class="muted">' + X.paused + '</div>' +
      '<div class="q">' + esc(q.q) + '</div><div class="opts"></div><div class="after"></div></div>' +
      '<div class="foot" hidden><button class="btn" data-a="next">' + X.next + '</button></div></div></div>'));
    var opts = n.querySelector('.opts'), answered = false;
    q.options.forEach(function (o, i) {
      var b = el('<button class="opt" data-i="' + i + '"><i>' + 'ABCD'[i] + '.</i><span>' + esc(o) + '</span></button>');
      b.addEventListener('click', function () {
        if (answered) return;
        answered = true;
        var ok = i === q.answer;
        opts.querySelectorAll('.opt').forEach(function (x) { x.disabled = true; });
        opts.children[q.answer].classList.add('right');
        if (!ok) b.classList.add('wrong');
        STS.audio.play(ok ? 'correct' : 'wrong');
        onAnswer(ok, i);
        hud(scene.session);
        var after = n.querySelector('.after');
        after.innerHTML = '<div class="verdict ' + (ok ? 'ok' : 'no') + '">' + esc(ok ? X.correct : X.wrong) + '</div>' +
          '<div class="explain"><b>💡 ' + X.didYouKnow + '</b>' + esc(q.explain) + '</div>';
        if (ok) sparkles(n, 16);
        n.querySelector('.foot').hidden = false;
        var body = n.querySelector('.body');
        requestAnimationFrame(function () { body.scrollTo({ top: body.scrollHeight, behavior: 'smooth' }); });
      });
      opts.appendChild(b);
    });
    on(n, '[data-a=next]', function () { close(); onDone(); });
  }

  function knowledge(tip, onDone) {
    var X = T.knowledge;
    STS.audio.play('bell');
    var n = show(el('<div class="screen scrim tip" data-screen="knowledge"><div class="card"><div class="head"><span>' + X.header + '</span><button class="x" data-a="x" aria-label="Đóng">×</button></div>' +
      '<div class="body"><div class="icon">💡</div><div class="label">' + X.label + '</div><div class="text">' + esc(tip.text) + '</div>' +
      '<div class="muted">' + esc(X.source + tip.source) + '</div><p class="gold">' + X.reward + '</p></div>' +
      '<div class="foot"><button class="btn" data-a="next">' + X.next + '</button></div></div></div>'));
    var done = false;
    function fin() { if (done) return; done = true; close(); onDone(); }
    on(n, '[data-a=next]', fin);
    on(n, '[data-a=x]', fin);
    if (scene.live) {                      // live: phải đọc ít nhất 3 giây mới nhận +40
      var next = n.querySelector('[data-a=next]'), x = n.querySelector('[data-a=x]');
      next.disabled = true; x.hidden = true; next.classList.add('locked');
      setTimeout(function () { next.disabled = false; x.hidden = false; next.classList.remove('locked'); }, 3000);
    }
  }

  function gift(pts, onDone) {
    var X = T.gift;
    var n = show(el('<div class="screen scrim" data-screen="gift"><div class="card"><div class="head"><span>' + X.header + '</span><span>✦</span></div>' +
      '<div class="body"><h2 class="gold">' + X.title + '</h2><div class="box fly" style="--fx:0cqw;--fy:-40cqw"><div class="light"></div><div class="base"></div><div class="rib"></div><div class="lid"></div>' +
      '<svg class="bow" viewBox="0 0 120 46"><path d="M60 38C-6 34 6 -8 60 38C114 -8 126 34 60 38Z" fill="none" stroke="#2f8fbd" stroke-width="10" stroke-linejoin="round"/></svg>' +
      '<div class="prize">+' + pts + '</div></div><p class="say">' + esc(X.before) + '</p></div>' +
      '<div class="foot"><button class="btn glow" data-a="open">' + X.open + '</button><button class="btn" data-a="next" hidden>' + X.next + '</button></div></div></div>'));
    var box = n.querySelector('.box');
    setTimeout(function () { box.classList.remove('fly'); }, 620);
    on(n, '[data-a=open]', function (e) {
      var btn = e.currentTarget;
      btn.hidden = true;
      box.classList.remove('fly'); box.classList.add('shake');
      setTimeout(function () { box.classList.remove('shake'); box.classList.add('untie'); }, 1300);
      setTimeout(function () { box.classList.add('open'); STS.audio.play('magic'); sparkles(n, 20); }, 1750);
      setTimeout(function () {
        box.classList.add('reveal');
        n.querySelector('.say').textContent = X.after;
        n.querySelector('[data-a=next]').hidden = false;
      }, 2350);
    });
    on(n, '[data-a=next]', function () { close(); onDone(); });
  }

  /* ---------- tổng kết + đổi quà ---------- */
  function review(s) {
    var X = T.review;
    var items = s.seen.map(function (it, i) {
      if (it.kind === 'tip') {
        return '<div class="rv"><small>' + (i + 1) + ' · 💡 ' + X.tip + '</small><p>' + esc(it.text) + '</p><em>' + esc(T.knowledge.source + it.source) + '</em></div>';
      }
      var ok = it.chosen === it.answer;
      var mine = it.chosen == null ? '<p class="no">' + X.skipped + '</p>'
        : '<p class="' + (ok ? 'ok' : 'no') + '">' + (ok ? '✔ ' : '✘ ') + X.yours + esc(it.options[it.chosen]) + '</p>';
      return '<div class="rv"><small>' + (i + 1) + ' · ? ' + X.quiz + '</small><p><b>' + esc(it.q) + '</b></p>' + mine +
        (ok ? '' : '<p class="ok">' + X.right + esc(it.options[it.answer]) + '</p>') + '<em>' + esc(it.explain) + '</em></div>';
    }).join('');
    var n = show(el('<div class="screen result" data-screen="review"><div class="card"><div class="head"><span>' + X.title + '</span></div>' +
      '<div class="body">' + items + '</div><div class="foot"><button class="btn" data-a="back">' + X.back + '</button></div></div></div>'));
    on(n, '[data-a=back]', function () { result(s, true); });
  }

  /* quiet: quay lại từ màn khác thì không phát lại nhạc + pháo giấy. */
  function result(s, quiet) {
    var R = T.result, r = STS.rewardFor(s.score, C.tiers);
    hudEl.hidden = true;
    var order = ['spf', 'uv', 'water', 'booster', 'spray', 'quiz', 'knowledge', 'gift'];
    var rows = order.filter(function (k) { return s.stats[k]; }).map(function (k) {
      return '<div><span>' + esc(R.rows[k]) + '</span><span>×' + s.stats[k].count + '</span><span>' + s.stats[k].points + '</span></div>';
    }).join('');
    var top = C.tiers[0].min;
    var ticks = [0].concat(C.tiers.map(function (t) { return t.min; }).reverse()).map(function (v) {
      return '<span style="left:' + (v / top * 100) + '%">' + v + '</span>';
    }).join('');
    var isLive = STS.live.active;
    var n = show(el('<div class="screen result" data-screen="result"><div class="card"><div class="body">' +
      (isLive ? '<div class="liverank">' + T.live.rankWaiting + '</div><div class="myprize" hidden></div>' : '') +
      '<div class="trophy">🏆</div><h2>' + R.title + '</h2><div class="muted">' + R.total + '</div>' +
      '<div class="total">' + s.score + '</div><div class="rank">' + (r.tier ? T.reward.tiers[r.tier].name : R.noTier) + '</div>' +
      (rows ? '<div class="rows">' + rows + '</div>' : '') +
      '<div class="muted">' + R.progress + '</div><div class="bar"><i style="width:0%"></i></div><div class="ticks">' + ticks + '</div>' +
      '<p class="gold" style="font-size:3.4cqw">' + (r.next ? R.toNext.replace('{n}', r.toNext) : R.maxed) + '</p>' +
      '<div class="msg"><b>' + esc(R.congrats) + '</b><br>' + esc(r.tier ? R.reminder : R.encourage) + '</div></div>' +
      '<div class="foot">' + (s.seen.length ? '<button class="btn review" data-a="review">' + T.review.button + ' (' + s.seen.length + ')</button>' : '') +
      (r.tier ? '<button class="btn glow" data-a="claim">' + R.claim + '</button>' : '') +
      (isLive ? '<p class="muted">' + T.live.nextRound + '</p>' : '<button class="btn' + (r.tier ? ' ghost' : ' glow') + '" data-a="replay">' + R.replay + '</button>') + '</div></div></div>'));
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { n.querySelector('.bar i').style.width = Math.min(100, s.score / top * 100) + '%'; });
    });
    if (!quiet) { STS.audio.play('win'); confetti(n); }
    if (isLive) liveRank(STS.live.rankInfo()); else on(n, '[data-a=replay]', function () { play(); });
    if (s.seen.length) on(n, '[data-a=review]', function () { review(s); });
    if (r.tier) on(n, '[data-a=claim]', function () { reward(s, r.tier); });
  }

  function code() {
    var abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', out = '';
    for (var i = 0; i < 8; i++) out += abc[Math.floor(Math.random() * abc.length)] + (i === 3 ? '-' : '');
    return 'DEMO-' + out;
  }

  function reward(s, tier) {
    var X = T.reward, info = X.tiers[tier], first = !run.code;
    if (first) {
      run.code = code();
      var d = new Date(), day = d.getDate();
      d.setDate(1); d.setMonth(d.getMonth() + 3);
      d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()));
      run.expires = d.toLocaleDateString('vi-VN');
    }
    var n = show(el('<div class="screen reward" data-screen="reward"><div class="card"><div class="head"><span>' + X.header + '</span><span>✦</span></div>' +
      '<div class="body"><div class="box"><div class="light"></div><div class="base"></div><div class="rib"></div><div class="lid"></div>' +
      '<svg class="bow" viewBox="0 0 120 46"><path d="M60 38C-6 34 6 -8 60 38C114 -8 126 34 60 38Z" fill="none" stroke="#2f8fbd" stroke-width="10" stroke-linejoin="round"/></svg></div>' +
      '<p class="muted say">' + X.opening + '</p>' +
      '<div class="info" hidden><h2>' + esc(info.name) + '</h2><div class="muted">' + esc(info.range) + '</div>' +
      '<p class="prizeText">' + esc(info.prize) + '</p><div class="muted">' + X.codeLabel + '</div><div class="code">' + run.code + '</div>' +
      '<div class="valid">' + esc(X.validity) + '<br><b>' + esc(X.expires + run.expires) + '</b></div>' +
      '<div class="demo">' + esc(X.disclaimer) + '</div></div></div>' +
      '<div class="foot" hidden>' + (STS.live.active ? '' : '<button class="btn" data-a="replay">' + X.replay + '</button>') + '<button class="btn ghost" data-a="back">' + X.back + '</button></div></div></div>'));
    var box = n.querySelector('.box');
    function reveal() {
      box.hidden = true; n.querySelector('.say').hidden = true;
      n.querySelector('.info').hidden = false; n.querySelector('.foot').hidden = false;
    }
    if (first) {
      box.classList.add('shake');
      setTimeout(function () { box.classList.remove('shake'); box.classList.add('untie'); }, 1300);
      setTimeout(function () { box.classList.add('open'); STS.audio.play('magic'); sparkles(n, 22); }, 1750);
      setTimeout(function () { reveal(); confetti(n); }, 2700);
    } else reveal();
    if (!STS.live.active) on(n, '[data-a=replay]', function () { play(); });
    on(n, '[data-a=back]', function () { result(s, true); });
  }

  function liveRank(info) {
    var b = layer.querySelector('.liverank');
    if (!b || !info) return;
    b.textContent = T.live.rank.replace('{rank}', info.rank).replace('{total}', info.total) + (info.rank <= 3 ? ' · ' + T.live.top3 : '');
    b.classList.toggle('top', info.rank <= 3);
    var box = layer.querySelector('.myprize'), prize = T.prizes[info.rank - 1];
    box.hidden = !prize;
    if (prize) box.innerHTML = '<div class="gold">' + T.prizeTitle + '</div><img alt="" src="' + prize.img + '"><b>' + esc(prize.name) + '</b>';
    if (info.rank <= 3) sparkles(b.parentNode, 18);
  }

  STS.ui = {
    boot: function (sc) {
      scene = sc;
      root = document.getElementById('ui');
      layer = document.createElement('div');
      root.appendChild(layer);
      buildHud();
      document.addEventListener('visibilitychange', function () { if (document.hidden) scene.pauseRun(); });
      if (dev && params.has('score')) {
        var s = new STS.Session(C);
        s.award('quiz', +params.get('score') || 0);
        run = {}; result(s);
      } else if (STS.live.available()) {
        // refresh khi đang ở trong phòng → tự nối lại; link ?pin= của phòng khác → màn vào phòng
        var urlPin = /^\d{4}$/.test(params.get('pin') || '') ? params.get('pin') : null;
        if (!STS.live.resumeIfSaved(urlPin)) urlPin ? STS.live.joinScreen(urlPin) : welcome();
      } else welcome();
      if (dev) window.__sts = { scene: scene };
    },
    hud: hud, lifeLost: lifeLost, points: points, firstSpray: firstSpray, timeUp: timeUp,
    pause: pause, quiz: quiz, knowledge: knowledge, gift: gift, result: result,
    welcome: welcome, howto: howto, play: play, liveRank: liveRank, closeModal: close,
    scene: function () { return scene; },
    h: { el: el, show: show, esc: esc, on: on, hudHide: function () { hudEl.hidden = true; } },
  };
})();
