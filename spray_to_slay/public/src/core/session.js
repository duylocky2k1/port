/* Một lượt chơi: state machine, điểm, đồng hồ. Không biết gì về Phaser hay DOM. */
(function (root) {
  var STS = root.STS = root.STS || {};
  var MODALS = { quiz: 1, knowledge: 1, gift: 1, paused: 1 };

  function Session(cfg) {
    this.cfg = cfg;
    this.state = 'playing';
    this.timeLeft = cfg.duration;
    this.score = 0;
    this.stats = {};   // type -> { count, points }
  }
  Session.prototype.tick = function (dt) {
    if (this.state !== 'playing') return;
    this.timeLeft = Math.max(0, this.timeLeft - dt);
    if (this.timeLeft === 0) this.state = 'ended';
  };
  /* Chế độ live: đồng hồ lấy từ giờ server, không dừng khi mở popup. */
  Session.prototype.setTime = function (t) {
    if (this.state === 'ended') return;
    this.timeLeft = Math.max(0, t);
    if (this.timeLeft === 0) this.state = 'ended';
  };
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
  /* Vào lại giữa vòng live: tiếp tục từ điểm server đang giữ. */
  Session.prototype.restore = function (stats) {
    var self = this;
    Object.keys(stats || {}).forEach(function (k) {
      self.stats[k] = { count: stats[k].count, points: stats[k].points };
      self.score += stats[k].points;
    });
  };
  STS.Session = Session;
  if (typeof module !== 'undefined') module.exports = Session;
})(typeof window !== 'undefined' ? window : globalThis);
