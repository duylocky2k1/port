/* Màn Phaser duy nhất: nền luôn chạy; khi có session thì thêm bong bóng, tay, tia xịt.
   Bóng rơi chậm theo từng hàng; người chơi chọn hướng rồi bắn. Mọi chữ dài và popup do src/ui/ui.js vẽ. */
(function () {
  var STS = window.STS, C = STS.CONFIG;
  var REST = { x: 270, y: 360 };
  var AIM = { minX: 24, maxX: 516, minY: 135, maxY: 590 };
  var CANCEL_Y = 640;   // ngón tay ở vùng chai (dưới mức này) rồi thả thì không bắn
  /* Rung máy (Android); iPhone không hỗ trợ trên web. */
  var buzz = function (ms) { if (navigator.vibrate && !STS.audio.muted()) navigator.vibrate(ms); };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };

  class Garden extends Phaser.Scene {
    constructor() { super('Garden'); }

    create() {
      var self = this;
      this.session = null; this.bubbles = []; this.shot = null; this.ending = false;
      STS.loadImages(function (imgs) {
        STS.art.build(self, imgs.bottle);
        self.textures.addImage('h-body', imgs.body);
        ['back', 'nozzle', 'front', 'index'].forEach(function (k) { self.textures.addImage('h-' + k, imgs[k]); });
        self.build();
        self.ready = true;
        STS.ui.boot(self);
      });
    }

    build() {
      var H = STS.HAND, S = this.handScale = .72;
      this.add.image(0, 0, 'bg').setOrigin(0);
      this.clouds = [[80, 205, .9, 9], [400, 330, 1.15, 14], [250, 520, .8, 7]].map(function (c) {
        var s = this.add.image(c[0], c[1], 'cloud').setScale(c[2]).setAlpha(.8); s.speed = c[3]; return s;
      }, this);
      // vạch mất tim
      var line = this.add.graphics().setDepth(5);
      for (var x = 8; x < 540; x += 30) { line.fillStyle(0xe2557a, .75); line.fillRoundedRect(x, C.fall.line - 2, 18, 5, 2.5); }
      this.danger = line.setVisible(false);
      this.guide = this.add.graphics().setDepth(20);
      this.reticle = { x: REST.x, y: REST.y };

      var px = H.pivot.x, py = H.pivot.y;
      var img = (key) => this.add.image(-px, -py, key).setOrigin(0);
      this.glow = this.add.image(0, -270, 'halo').setScale(1.9, 2.5).setAlpha(0);
      this.nozzle = img('h-nozzle');
      var body = this.add.image(H.BODY.x - px, H.BODY.y - py, 'h-body').setOrigin(0);
      this.finger = this.add.image(0, 0, 'h-index').setOrigin(245 / H.W, 285 / H.H).setPosition(245 - px, 285 - py);
      this.hand = this.add.container(270, 1000, [this.glow, img('h-back'), this.nozzle, body, img('h-front'), this.finger])
        .setScale(S).setDepth(30).setVisible(false);
      this.nozzleBaseY = -py;

      this.input.addPointer(2);
      this.input.on('pointerdown', this.onDown, this);
      this.input.on('pointermove', this.onMove, this);
      this.input.on('pointerup', this.onUp, this);
      this.input.on('pointerupoutside', this.onCancel, this);
      this.input.keyboard.on('keydown-SPACE', () => this.spray());
    }

    /* ---------- vòng đời lượt chơi ---------- */
    startRun(opts) {
      this.clearRun();
      var o = opts || {};
      this.live = !!o.live;
      this.session = new STS.Session(Object.assign({}, C, o.duration ? { duration: o.duration } : {}, { live: this.live }));
      if (o.resume) this.session.restore(o.resume);
      this.session.onChange = o.onChange;
      this.onProgress = o.onProgress; this.onFinish = o.onFinish;
      // live: cả phòng chung seed → cùng bảng bóng, cùng thứ tự câu hỏi, tips, điểm quà
      var seed = o.seed != null ? o.seed >>> 0 : Math.floor(Math.random() * 4294967296);
      this.giftRng = STS.rng(seed + 3);
      this.spawner = new STS.Spawner(C, STS.rng(seed));
      this.quizBank = new STS.Bank(STS.QUIZ.filter(function (q) { return q.use; }), STS.rng(seed + 1));
      this.tipBank = new STS.Bank(STS.KNOWLEDGE, STS.rng(seed + 2));
      // vào lại giữa vòng: bỏ qua những câu đã rút để không được làm lại
      for (var q = (o.resume && o.resume.quizDrawn) || 0; q > 0; q--) this.quizBank.draw();
      for (var k = (o.resume && o.resume.tipDrawn) || 0; k > 0; k--) this.tipBank.draw();
      this.quizDrawn = (o.resume && o.resume.quizDrawn) || 0;
      this.tipDrawn = (o.resume && o.resume.tipDrawn) || 0;
      if (!this.quizBank.remaining()) this.spawner.disable('quiz');
      if (!this.tipBank.remaining()) this.spawner.disable('knowledge');
      this.cheer = 0; this.combo = 0; this.cool = 0; this.lastSecond = null;
      this.reticle.x = REST.x; this.reticle.y = REST.y;

      var G = C.grid, types = this.spawner.initialBoard();
      this.rows = 0; this.topY = G.top;
      for (var r = G.rows - 1; r >= 0; r--) {          // hàng dưới cùng tạo trước để so le đều
        this.addRow(G.top + r * G.rowH, types.slice(r * G.cols, (r + 1) * G.cols), r * 90);
      }
      this.hand.setVisible(true); this.danger.setVisible(true);
      if (this.session.state === 'ended') this.finish();
    }

    addRow(y, types, delay) {
      var G = C.grid, parity = this.rows++ % 2;
      for (var col = 0; col < G.cols; col++) {
        var type = (types && types[col]) || this.spawner.next(this.giftsOnScreen());
        var b = {
          x: 270 + (col - (G.cols - 1) / 2) * G.gapX + (parity ? G.stagger : -G.stagger),
          y: y, ph: Math.random() * 6, type: null, ready: false,
          img: this.add.image(0, 0, 'b-spf').setDepth(10),
        };
        this.bubbles.push(b);
        this.place(b, type, (delay || 0) + col * 28);
      }
    }

    clearRun() {
      this.bubbles.forEach(function (b) { b.img.destroy(); });
      this.bubbles = []; this.session = null; this.ending = false;
      this.dropShot();
      this.aimPointer = null;
      this.guide.clear(); this.hand.setVisible(false); this.danger.setVisible(false);
      this.time.removeAllEvents();
    }

    place(b, type, delay) {
      b.type = type; b.ready = false; b.pop = 0;
      b.img.setTexture('b-' + type).setVisible(true).setAlpha(1).setPosition(b.x, b.y).setScale(0);
      this.tweens.killTweensOf(b);
      this.tweens.add({ targets: b, pop: 1, delay: delay || 0, duration: 380, ease: 'Back.Out', onComplete: function () { b.ready = true; } });
    }

    giftsOnScreen(except) {
      return this.bubbles.filter(function (b) { return b !== except && b.type === 'gift'; }).length;
    }

    remove(b) {
      var i = this.bubbles.indexOf(b);
      if (i >= 0) this.bubbles.splice(i, 1);
      this.tweens.killTweensOf(b);
      b.img.destroy();
    }

    exhaust(type) {
      this.spawner.disable(type);
      this.bubbles.forEach(function (b) {
        if (b.type === type) { b.type = null; this.place(b, this.spawner.next(this.giftsOnScreen(b))); }
      }, this);
    }

    /* ---------- input ---------- */
    playing() { return this.session && this.session.state === 'playing'; }

    /* Chạm giữ + kéo để ngắm, thả tay để xịt. */
    onDown(p) {
      if (!this.playing() || this.aimPointer) return;
      this.aimPointer = { id: p.id, cancel: false };
      this.onMove(p);
    }
    onMove(p) {
      var a = this.aimPointer;
      if (!a || a.id !== p.id || !this.playing()) return;
      a.cancel = p.y > CANCEL_Y;
      if (!a.cancel) this.setAim(p.x, p.y);
    }
    onUp(p) {
      var a = this.aimPointer;
      if (!a || a.id !== p.id) return;
      this.onMove(p);
      this.aimPointer = null;
      if (!a.cancel && !p.wasCanceled) this.spray();   // wasCanceled: hệ điều hành cắt ngang cú chạm
    }
    onCancel(p) { if (this.aimPointer && this.aimPointer.id === p.id) this.aimPointer = null; }
    setAim(x, y) { this.reticle.x = clamp(x, AIM.minX, AIM.maxX); this.reticle.y = clamp(y, AIM.minY, AIM.maxY); }

    targets() { return this.bubbles.filter(function (b) { return b.ready; }); }

    handAngle() { return clamp(Math.atan2(this.reticle.x - this.hand.x, this.hand.y - this.reticle.y), -.42, .42); }

    shotAngle(from) { return STS.aim.angle(from, this.reticle, C.shot.maxAngle); }

    nozzlePos() {
      var H = STS.HAND, r = this.hand.rotation, s = this.handScale;
      var dx = (H.nozzle.x - H.pivot.x) * s, dy = (H.nozzle.y - H.pivot.y) * s;
      return { x: this.hand.x + dx * Math.cos(r) - dy * Math.sin(r), y: this.hand.y + dx * Math.sin(r) + dy * Math.cos(r) };
    }

    /* ---------- xịt ---------- */
    spray() {
      if (!this.playing() || this.shot || this.cool > 0) return;
      this.hand.rotation = this.handAngle();           // đầu chai quay đúng hướng trước khi phun
      var n = this.nozzlePos();
      this.shot = STS.aim.shot(n, this.shotAngle(n));
      this.shot.head = this.add.image(n.x, n.y, 'mist').setDepth(27).setScale(.75);
      this.cool = C.shot.cooldown;
      STS.audio.play('spray');
      this.tweens.add({ targets: this.hand, y: 1020, duration: 80, yoyo: true, ease: 'Quad.Out' });   // giật lùi
      for (var i = 0; i < 10; i++) this.mistParticle(n, this.shot);
      this.tweens.add({ targets: this.finger, rotation: -.075, duration: 90, yoyo: true, hold: 160 });
      this.tweens.add({ targets: this.nozzle, y: this.nozzleBaseY + 7, duration: 90, yoyo: true, hold: 160 });
      STS.ui.firstSpray();
    }

    dropShot() {
      if (this.shot) this.shot.head.destroy();
      this.shot = null;
    }

    fly(dt) {
      var shot = this.shot, hit = STS.aim.advance(shot, C.shot.speed * dt, this.targets(), C.shot);
      shot.head.setPosition(shot.x, shot.y);
      var p = this.add.image(shot.x + (Math.random() - .5) * 14, shot.y + (Math.random() - .5) * 14, 'mist').setDepth(25).setScale(.5).setAlpha(.8);
      this.tweens.add({ targets: p, alpha: 0, scale: .15, duration: 300, onComplete: function () { p.destroy(); } });
      if (hit === null) return;
      this.dropShot();
      if (hit) this.land(hit);                         // false = bay mất: không trừ điểm
      else this.combo = 0;
    }

    mistParticle(from, shot) {
      var ang = Math.atan2(shot.vy, shot.vx) + (Math.random() - .5) * .5, dist = 50 + Math.random() * 90;
      var p = this.add.image(from.x, from.y, 'mist').setDepth(25).setScale(.25).setAlpha(.9);
      this.tweens.add({
        targets: p, x: from.x + Math.cos(ang) * dist, y: from.y + Math.sin(ang) * dist,
        scale: .8 + Math.random(), alpha: 0, duration: 420 + Math.random() * 240, ease: 'Quad.Out',
        onComplete: function () { p.destroy(); },
      });
    }

    burst(x, y) {
      for (var i = 0; i < 16; i++) {
        var p = this.add.image(x, y, i % 2 ? 'spark' : 'mist').setDepth(26).setScale(.35 + Math.random() * .5);
        var a = Math.random() * Math.PI * 2, d = 40 + Math.random() * 85;
        this.tweens.add({
          targets: p, x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, alpha: 0, rotation: a, scale: .08,
          duration: 450 + Math.random() * 350, ease: 'Cubic.Out',
          onComplete: (function (s) { return function () { s.destroy(); }; })(p),
        });
      }
    }

    land(b) {
      var type = b.type, self = this, s = this.session;
      var x = b.img.x, y = b.img.y;
      this.burst(x, y);
      this.remove(b);
      STS.audio.play('pop');
      buzz(25);
      if (++this.combo >= 2) STS.ui.combo(this.combo);   // chỉ để vui, không cộng điểm

      if (C.products.indexOf(type) >= 0) {
        s.award(type, C.points[type]);
        STS.audio.play('ting');
        STS.ui.points(C.points[type], x, y, STS.TEXT.cheers[this.cheer++ % STS.TEXT.cheers.length]);
        return;
      }
      this.aimPointer = null;
      s.open(type);                                    // từ đây đồng hồ và bóng rơi đứng lại
      var done = function () { s.resume(); };
      if (type === 'quiz') {
        var q = this.quizBank.draw();
        if (!this.quizBank.remaining()) this.exhaust('quiz');
        if (!q) return done();
        this.quizDrawn++;
        var seen = { kind: 'quiz', q: q.q, options: q.options, answer: q.answer, explain: q.explain, chosen: null };
        s.seen.push(seen); this.progress();
        STS.ui.quiz(q, function (correct, chosen) {
          seen.chosen = chosen;
          if (correct) s.award('quiz', C.points.quiz);
          self.progress();
        }, done);
      } else if (type === 'knowledge') {
        var tip = this.tipBank.draw();
        if (!this.tipBank.remaining()) this.exhaust('knowledge');
        if (!tip) return done();
        this.tipDrawn++;
        s.seen.push({ kind: 'tip', text: tip.text, source: tip.source }); this.progress();
        STS.ui.knowledge(tip, function () { s.award('knowledge', C.points.knowledge); done(); });
      } else {
        var pts = C.gift.min + Math.floor(this.giftRng() * (C.gift.max - C.gift.min + 1));
        STS.ui.gift(pts, function () { s.award('gift', pts); done(); });
      }
    }

    /* Ảnh chụp tiến độ: live lưu lại để refresh không được chơi lại từ đầu. */
    progress() {
      var s = this.session;
      if (this.onProgress && s) this.onProgress({ timeLeft: s.timeLeft, lives: s.lives, seen: s.seen, quizDrawn: this.quizDrawn, tipDrawn: this.tipDrawn });
    }

    /* Bóng nào chạm vạch thì cả hàng đó biến mất, mỗi lần mất 1 tim. */
    checkLine() {
      var r = C.grid.radius;
      var low = this.bubbles.filter(function (b) { return b.y + r >= C.fall.line; });
      if (!low.length) return;
      var y = Math.max.apply(null, low.map(function (b) { return b.y; }));
      this.bubbles.filter(function (b) { return Math.abs(b.y - y) < 1 || b.y + r >= C.fall.line; }).forEach(function (b) {
        this.burst(b.img.x, b.img.y);
        this.remove(b);
      }, this);
      var lives = this.session.loseLife();
      this.cameras.main.shake(220, .008);
      this.combo = 0; buzz(120);
      STS.audio.play('wrong');
      STS.ui.lifeLost(lives);
      this.progress();
    }

    pauseRun() {
      if (this.session && this.session.open('paused')) { this.aimPointer = null; STS.ui.pause(); return true; }
      return false;
    }

    /* Host kết thúc vòng khi người chơi còn đang chơi (kể cả đang mở popup). */
    forceEnd() {
      if (!this.session || this.ending) return;
      this.session.end();
      STS.ui.closeModal();
      this.finish();
    }

    finish() {
      var self = this, s = this.session;
      this.ending = true; this.aimPointer = null;
      this.dropShot();
      this.guide.clear();
      STS.ui.timeUp(s.lives > 0 ? '00:00' : STS.TEXT.hud.outOfLives);
      this.progress();
      if (this.onFinish) this.onFinish(s);
      this.bubbles.forEach(function (b, i) {
        b.ready = false;
        self.tweens.killTweensOf(b);
        self.tweens.add({ targets: b.img, alpha: 0, scale: b.img.scale * 1.35, delay: i * 35, duration: 550 });
      });
      var sun = this.add.image(470, 130, 'halo').setDepth(5).setScale(1).setAlpha(0);
      this.tweens.add({ targets: sun, alpha: 1, scale: 7, duration: 900, yoyo: true, hold: 250, onComplete: function () { sun.destroy(); } });
      this.time.delayedCall(1800, function () { self.hand.setVisible(false); self.danger.setVisible(false); STS.ui.result(s); });
    }

    /* ---------- loop ---------- */
    update(time, delta) {
      if (!this.ready) return;
      var dt = Math.min(delta, 100) / 1000, t = time / 1000;
      this.clouds.forEach(function (c) { c.x += c.speed * dt; if (c.x > 700) c.x = -160; });
      var s = this.session;
      if (!s || this.ending) return;

      var frozen = s.state !== 'playing';
      if (!frozen) {
        // rơi: chậm; nếu bóng thấp nhất còn ở cao (bắn nhanh quá) thì xuống bù cho có mục tiêu
        var lowest = this.bubbles.reduce(function (m, b) { return Math.max(m, b.y); }, 0);
        var dy = (lowest < C.fall.minY ? C.fall.fillSpeed : C.fall.speed) * dt;
        this.bubbles.forEach(function (b) { b.y += dy; });
        this.topY += dy;
        while (this.topY >= C.grid.top + C.grid.rowH) { this.topY -= C.grid.rowH; this.addRow(this.topY); }
      }

      this.hand.rotation += (this.handAngle() - this.hand.rotation) * Math.min(1, dt * 12);
      var n = this.nozzlePos(), g = this.guide;
      var path = frozen || this.shot || (this.aimPointer && this.aimPointer.cancel) ? null : STS.aim.trace(n, this.shotAngle(n), this.targets(), C.shot);
      this.bubbles.forEach(function (b) {
        var hover = path && path.hit === b;
        b.img.setPosition(b.x, b.y + Math.sin(t * 2 + b.ph) * 1.5);
        b.img.setScale((C.grid.radius * 2 / 128) * b.pop * (hover ? 1.1 : 1));
      }, this);

      g.clear();
      if (path) {
        var held = !!this.aimPointer, pts = path.points, gap = 4;   // mỗi 4 bước (24px) một chấm
        for (var i = 3 + Math.floor(t * 8) % gap; i < pts.length; i += gap) {
          g.fillStyle(0xffffff, held ? 1 : .7);
          g.fillCircle(pts[i].x, pts[i].y, held ? 5 : 4);
        }
        var end = path.hit || pts[pts.length - 1];
        if (path.hit) { g.lineStyle(4, 0xf2c94c, 1); g.strokeCircle(end.x, end.y, C.grid.radius + 4); }
      }

      if (frozen) return;
      s.tick(dt);
      this.cool = Math.max(0, this.cool - dt);
      if (s.state === 'playing') this.checkLine();
      STS.ui.hud(s);
      var second = Math.ceil(s.timeLeft);
      if (second !== this.lastSecond) { this.lastSecond = second; this.progress(); }
      if (s.state === 'ended') return this.finish();
      if (this.shot) this.fly(dt);
    }
  }
  STS.Garden = Garden;
})();
