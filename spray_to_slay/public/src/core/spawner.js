/* Controlled Random Spawn: shuffle bag + trần Gift + bỏ qua loại đã hết nội dung. */
(function (root) {
  var STS = root.STS = root.STS || {};
  var shuffle = STS.shuffle || require('./bank.js').shuffle;

  function Spawner(cfg, rng) {
    this.cfg = cfg; this.rng = rng || Math.random;
    this.bag = []; this.productBag = [];
    this.pendingGifts = 0;
    this.disabled = {};
  }
  Spawner.prototype.disable = function (type) { this.disabled[type] = true; };
  Spawner.prototype.product = function () {
    if (!this.productBag.length) this.productBag = shuffle(this.cfg.products, this.rng);
    return this.productBag.shift();
  };
  Spawner.prototype.ticket = function () {
    if (!this.bag.length) {
      var t = [], b = this.cfg.bag;
      Object.keys(b).forEach(function (k) { for (var i = 0; i < b[k]; i++) t.push(k); });
      this.bag = shuffle(t, this.rng);
    }
    return this.bag.shift();
  };
  /* giftsOnScreen: số Gift Bubble đang hiện (không tính bóng sắp được thay). */
  Spawner.prototype.next = function (giftsOnScreen) {
    var room = giftsOnScreen < this.cfg.maxGiftOnScreen;
    if (room && this.pendingGifts > 0) { this.pendingGifts--; return 'gift'; }
    for (;;) {
      var k = this.ticket();
      if (k === 'gift') {
        if (room) return 'gift';
        this.pendingGifts++; continue;
      }
      if (this.disabled[k]) continue;   // trọng số tự dồn sang các loại còn lại
      return k === 'product' ? this.product() : k;
    }
  };
  Spawner.prototype.initialBoard = function () {
    var out = [], init = this.cfg.initial;
    Object.keys(init).forEach(function (k) { for (var i = 0; i < init[k]; i++) out.push(k); });
    return shuffle(out.concat(this.cfg.products), this.rng);
  };
  STS.Spawner = Spawner;
  if (typeof module !== 'undefined') module.exports = Spawner;
})(typeof window !== 'undefined' ? window : globalThis);
