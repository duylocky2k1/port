/* Màn Phaser duy nhất: nền luôn chạy; khi có session thì thêm bong bóng, tay, tia xịt.
   Mọi chữ dài và popup do src/ui/ui.js vẽ. */
(function () {
  var STS = window.STS, C = STS.CONFIG;
  var REST = { x: 270, y: 360 };
  var AIM = { minX: 24, maxX: 516, minY: 135, maxY: 590 };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };

  class Garden extends Phaser.Scene {
    constructor() { super('Garden'); }

    create() {
      var self = this;
      this.session = null; this.bubbles = []; this.flight = null; this.ending = false;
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
      this.clouds = [[80, 205, .9, 9], [400, 330, 1.15, 14], [250, 560, .8, 7]].map(function (c) {
        var s = this.add.image(c[0], c[1], 'cloud').setScale(c[2]).setAlpha(.8); s.speed = c[3]; return s;
      }, this);
      this.petals = [];
      for (var i = 0; i < 14; i++) {
        var p = this.add.image(Math.random() * 540, Math.random() * 960, 'petal').setAlpha(.8).setScale(.5 + Math.random() * .6);
        p.vx = 12 + Math.random() * 25; p.vy = 18 + Math.random() * 28; p.vr = -1 + Math.random() * 2; p.ph = Math.random() * 6;
        this.petals.push(p);
      }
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
      this.input.on('pointerupoutside', this.onUp, this);
      this.input.keyboard.on('keydown-SPACE', () => this.spray());
    }

    /* ---------- vòng đời lượt chơi ---------- */
    startRun(opts) {
      this.clearRun();
      var o = opts || {};
      this.live = !!o.live;
      this.session = new STS.Session(Object.assign({}, C, o.duration ? { duration: o.duration } : {}, { live: this.live }));
      if (o.resume) this.session.restore(o.resume);
      if (o.onChange) this.session.onChange = o.onChange;
      // live: cả phòng chung seed → cùng bảng bóng, cùng thứ tự câu hỏi, tips, điểm quà
      var seed = o.seed != null ? o.seed >>> 0 : Math.floor(Math.random() * 4294967296);
      this.giftRng = STS.rng(seed + 3);
      this.spawner = new STS.Spawner(C, STS.rng(seed));
      this.quizBank = new STS.Bank(STS.QUIZ.filter(function (q) { return q.use; }), STS.rng(seed + 1));
      this.tipBank = new STS.Bank(STS.KNOWLEDGE, STS.rng(seed + 2));
      this.cheer = 0;
      this.reticle.x = REST.x; this.reticle.y = REST.y;
      var G = C.grid, types = this.spawner.initialBoard();
      for (var i = 0; i < G.cols * G.rows; i++) {
        var row = Math.floor(i / G.cols), col = i % G.cols;
        var b = {
          x: 270 + (col - (G.cols - 1) / 2) * G.gapX + (row % 2 ? G.stagger : -G.stagger),
          y: G.top + row * G.gapY, ph: Math.random() * 6, type: null, ready: false,
          img: this.add.image(0, 0, 'b-spf').setDepth(10),
        };
        this.bubbles.push(b);
        this.place(b, types[i], i * 28);
      }
      this.hand.setVisible(true);
    }

    clearRun() {
      this.bubbles.forEach(function (b) { b.img.destroy(); });
      this.bubbles = []; this.flight = null; this.ending = false; this.session = null;
      this.aimPointer = null;
      this.guide.clear(); this.hand.setVisible(false);
      this.time.removeAllEvents();
    }

    place(b, type, delay) {
      b.type = type; b.ready = false; b.pop = 0;
      b.img.setTexture('b-' + type).setVisible(true).setAlpha(1);
      this.tweens.killTweensOf(b);
      this.tweens.add({ targets: b, pop: 1, delay: delay || 0, duration: 380, ease: 'Back.Out', onComplete: function () { b.ready = true; } });
    }

    giftsOnScreen(except) {
      return this.bubbles.filter(function (b) { return b !== except && b.type === 'gift'; }).length;
    }

    refill(b) {
      if (this.ending || this.session.state === 'ended') return;   // hết giờ: ngừng tạo vật phẩm
      this.place(b, this.spawner.next(this.giftsOnScreen(b)), 120);
    }

    exhaust(type, except) {
      this.spawner.disable(type);
      this.bubbles.forEach(function (b) {
        if (b !== except && b.type === type) { b.type = null; this.refill(b); }
      }, this);
    }

    /* ---------- input ---------- */
    playing() { return this.session && this.session.state === 'playing'; }

    onDown(p) {
      if (!this.playing() || this.aimPointer) return;
      this.aimPointer = { id: p.id, relative: p.y > AIM.maxY + 20, x: p.x, y: p.y };
      if (this.aimPointer.relative) this.tweens.add({ targets: this.glow, alpha: .8, duration: 180, yoyo: true, hold: 120 });
      else this.setAim(p.x, p.y);
    }
    onMove(p) {
      var a = this.aimPointer;
      if (!a || a.id !== p.id || !this.playing()) return;
      if (a.relative) { this.setAim(this.reticle.x + (p.x - a.x) * 1.7, this.reticle.y + (p.y - a.y) * 1.7); a.x = p.x; a.y = p.y; }
      else this.setAim(p.x, p.y);
    }
    onUp(p) { if (this.aimPointer && this.aimPointer.id === p.id) this.aimPointer = null; }
    setAim(x, y) { this.reticle.x = clamp(x, AIM.minX, AIM.maxX); this.reticle.y = clamp(y, AIM.minY, AIM.maxY); }

    bubbleAt(x, y) {
      var best = null, bd = C.grid.radius * 1.12;
      this.bubbles.forEach(function (b) {
        if (!b.ready || b === (this.flight && this.flight.target)) return;
        var d = Math.hypot(b.img.x - x, b.img.y - y);
        if (d < bd) { bd = d; best = b; }
      }, this);
      return best;
    }

    nozzlePos() {
      var H = STS.HAND, r = this.hand.rotation, s = this.handScale;
      var dx = (H.nozzle.x - H.pivot.x) * s, dy = (H.nozzle.y - H.pivot.y) * s;
      return { x: this.hand.x + dx * Math.cos(r) - dy * Math.sin(r), y: this.hand.y + dx * Math.sin(r) + dy * Math.cos(r) };
    }

    /* ---------- xịt ---------- */
    spray() {
      if (!this.playing() || this.flight) return;
      var target = this.bubbleAt(this.reticle.x, this.reticle.y);
      if (target) target.ready = false;               // khoá ngay: mỗi bóng chỉ tính một lần
      this.flight = { t: 0, target: target, x: this.reticle.x, y: this.reticle.y, emit: 0 };
      STS.audio.play('spray');
      this.tweens.add({ targets: this.finger, rotation: -.075, duration: 90, yoyo: true, hold: 160 });
      this.tweens.add({ targets: this.nozzle, y: this.nozzleBaseY + 7, duration: 90, yoyo: true, hold: 160 });
      STS.ui.firstSpray();
    }

    mistParticle(from, to, progress) {
      var ang = Math.atan2(to.y - from.y, to.x - from.x) + (Math.random() - .5) * .34;
      var dist = Math.hypot(to.x - from.x, to.y - from.y) * (.55 + Math.random() * .5) * progress;
      var p = this.add.image(from.x, from.y, 'mist').setDepth(25).setScale(.25).setAlpha(.9);
      this.tweens.add({
        targets: p, x: from.x + Math.cos(ang) * dist, y: from.y + Math.sin(ang) * dist,
        scale: .9 + Math.random() * 1.1, alpha: 0, duration: 520 + Math.random() * 260, ease: 'Quad.Out',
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

    land() {
      var f = this.flight, b = f.target;
      this.flight = null;
      if (!b) return;                                  // xịt trượt: không trừ điểm
      var type = b.type, self = this, s = this.session;
      this.burst(b.img.x, b.img.y);
      b.img.setVisible(false);
      STS.audio.play('pop');
      var done = function () { s.resume(); if (self.session === s) self.refill(b); };

      if (C.products.indexOf(type) >= 0) {
        s.award(type, C.points[type]);
        STS.audio.play('ting');
        STS.ui.points(C.points[type], b.img.x, b.img.y, STS.TEXT.cheers[this.cheer++ % STS.TEXT.cheers.length]);
        this.time.delayedCall(420, function () { self.refill(b); });
        return;
      }
      this.aimPointer = null;
      s.open(type);
      if (type === 'quiz') {
        var q = this.quizBank.draw();
        if (!this.quizBank.remaining()) this.exhaust('quiz', b);
        if (!q) return done();
        STS.ui.quiz(q, function (correct) { if (correct) s.award('quiz', C.points.quiz); }, done);
      } else if (type === 'knowledge') {
        var tip = this.tipBank.draw();
        if (!this.tipBank.remaining()) this.exhaust('knowledge', b);
        if (!tip) return done();
        STS.ui.knowledge(tip, function () { s.award('knowledge', C.points.knowledge); done(); });
      } else {
        var pts = C.gift.min + Math.floor(this.giftRng() * (C.gift.max - C.gift.min + 1));
        STS.ui.gift(pts, function () { s.award('gift', pts); done(); });
      }
    }

    pauseRun() {
      if (this.session && this.session.open('paused')) { this.aimPointer = null; STS.ui.pause(); return true; }
      return false;
    }

    finish() {
      var self = this, s = this.session;
      this.ending = true; this.flight = null; this.aimPointer = null;
      this.guide.clear();
      STS.ui.timeUp();
      this.bubbles.forEach(function (b, i) {
        b.ready = false;
        self.tweens.killTweensOf(b);
        self.tweens.add({ targets: b.img, alpha: 0, scale: b.img.scale * 1.35, delay: i * 35, duration: 550 });
      });
      var sun = this.add.image(470, 130, 'halo').setDepth(5).setScale(1).setAlpha(0);
      this.tweens.add({ targets: sun, alpha: 1, scale: 7, duration: 900, yoyo: true, hold: 250, onComplete: function () { sun.destroy(); } });
      this.time.delayedCall(1800, function () { self.hand.setVisible(false); STS.ui.result(s); });
    }

    /* ---------- loop ---------- */
    update(time, delta) {
      if (!this.ready) return;
      var dt = Math.min(delta, 100) / 1000, t = time / 1000;
      this.clouds.forEach(function (c) { c.x += c.speed * dt; if (c.x > 700) c.x = -160; });
      this.petals.forEach(function (p) {
        p.x += (p.vx + Math.sin(t + p.ph) * 18) * dt; p.y += p.vy * dt; p.rotation += p.vr * dt;
        if (p.y > 980 || p.x > 575) { p.y = -20; p.x = Math.random() * 540 - 80; }
      });
      var s = this.session;
      if (!s || this.ending) return;

      var frozen = s.state !== 'playing';
      var hover = frozen ? null : this.bubbleAt(this.reticle.x, this.reticle.y);
      this.bubbles.forEach(function (b) {
        var bob = Math.sin(t * 1.6 + b.ph) * 4, shake = 0;
        if (this.flight && this.flight.target === b) shake = Math.sin(t * 55) * 2.5;
        b.img.setPosition(b.x + Math.cos(t * 1.1 + b.ph) * 2.5 + shake, b.y + bob);
        b.img.setScale((C.grid.radius * 2 / 128) * b.pop * (b === hover ? 1.09 : 1));
      }, this);

      var want = clamp(Math.atan2(this.reticle.x - this.hand.x, this.hand.y - this.reticle.y), -.42, .42);
      this.hand.rotation += (want - this.hand.rotation) * Math.min(1, dt * 12);

      var n = this.nozzlePos(), g = this.guide, r = this.reticle;
      g.clear();
      if (!frozen) {
        var held = !!this.aimPointer, len = Math.hypot(r.x - n.x, r.y - n.y), step = 22;
        for (var d = 14 + (t * 40) % step; d < len - 26; d += step) {
          g.fillStyle(0xffffff, held ? .95 : .55);
          g.fillCircle(n.x + (r.x - n.x) * d / len, n.y + (r.y - n.y) * d / len, held ? 4.5 : 3.5);
        }
        g.lineStyle(3, hover ? 0xd2a63f : 0xffffff, held ? 1 : .75);
        g.strokeCircle(r.x, r.y, 23);
        g.lineBetween(r.x - 33, r.y, r.x - 15, r.y); g.lineBetween(r.x + 15, r.y, r.x + 33, r.y);
        g.lineBetween(r.x, r.y - 33, r.x, r.y - 15); g.lineBetween(r.x, r.y + 15, r.x, r.y + 33);
      }

      if (this.live) {
        s.setTime(STS.live.remaining());          // giờ server, chạy cả khi đang mở popup
        STS.ui.hud(s);
        if (s.state === 'ended') { STS.ui.closeModal(); return this.finish(); }
        if (frozen) return;
      } else {
        if (frozen) return;
        s.tick(dt);
        STS.ui.hud(s);
        if (s.state === 'ended') return this.finish();
      }
      var f = this.flight;
      if (f) {
        f.t += dt; f.emit += dt;
        if (f.emit > .025 && f.t < .26) { f.emit = 0; for (var k = 0; k < 7; k++) this.mistParticle(n, f, 1); }
        if (f.t >= .34) this.land();
      }
    }
  }
  STS.Garden = Garden;
})();
