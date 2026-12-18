/* Một lượt chơi: state machine, điểm, đồng hồ. Không biết gì về Phaser hay DOM. */
(function (root) {
  var STS = root.STS = root.STS || {};
  var MODALS = { quiz: 1, knowledge: 1, gift: 1, paused: 1 };

  function Session(cfg) {
    this.cfg = cfg;
    this.state = 'playing';
    this.timeLeft = cfg.duration;
    this.lives = cfg.lives;
    this.score = 0;
    this.stats = {};   // type -> { count, points }
    this.seen = [];    // câu hỏi và kiến thức đã gặp, để xem lại cuối lượt
  }
  Session.prototype.tick = function (dt) {
    if (this.state !== 'playing') return;    // đang mở popup thì đồng hồ đứng
    this.timeLeft = Math.max(0, this.timeLeft - dt);
    if (this.timeLeft === 0) this.state = 'ended';
  };
  /* Bóng chạm vạch: mất 1 tim; hết tim thì kết thúc lượt. */
  Session.prototype.loseLife = function () {
    if (this.state !== 'playing') return this.lives;
    this.lives = Math.max(0, this.lives - 1);
    if (this.lives === 0) this.state = 'ended';
    return this.lives;
  };
  Session.prototype.end = function () { this.state = 'ended'; };
  Session.prototype.open = function (modal) {
    if (this.state !== 'playing' || !MODALS[modal]) return false;
    if (this.cfg.live && modal === 'paused') return false;
    this.state = modal; return true;
  };
  Session.prototype.resume = function () {
    if (!MODALS[this.state]) return false;
    this.state = 'playing'; return true;
  };
  Session.prototype.award = function (type, points) {
    if (this.state === 'ended') return;
    var s = this.stats[type] = this.stats[type] || { count: 0, points: 0 };
    s.count++; s.points += points; this.score += points;
    if (this.onChange) this.onChange(this);
  };
  /* Vào lại giữa vòng live: điểm lấy từ server, giờ / tim / nội dung đã gặp lấy từ máy người chơi. */
  Session.prototype.restore = function (r) {
    var self = this;
    Object.keys(r.stats || {}).forEach(function (k) {
      self.stats[k] = { count: r.stats[k].count, points: r.stats[k].points };
      self.score += r.stats[k].points;
    });
    if (typeof r.timeLeft === 'number') this.timeLeft = r.timeLeft;
    if (typeof r.lives === 'number') this.lives = r.lives;
    if (r.seen) this.seen = r.seen.slice();
    if (this.timeLeft <= 0 || this.lives <= 0) this.state = 'ended';
  };
  STS.Session = Session;
  if (typeof module !== 'undefined') module.exports = Session;
})(typeof window !== 'undefined' ? window : globalThis);
