/* Đường đạn: bay thẳng, dội hai tường bên, dừng ở bóng đầu tiên chạm phải hoặc ra khỏi mép trên.
   Đường ngắm và viên đạn thật dùng chung hàm advance nên luôn khớp nhau. */
(function (root) {
  var STS = root.STS = root.STS || {};
  var STEP = 6;

  /* Góc bắn (0 = thẳng lên, dương = sang phải), không cho bắn ngang hoặc xuống. */
  function angle(from, to, max) {
    return Math.max(-max, Math.min(max, Math.atan2(to.x - from.x, Math.max(1, from.y - to.y))));
  }
  function shot(from, ang) { return { x: from.x, y: from.y, vx: Math.sin(ang), vy: -Math.cos(ang) }; }

  /* targets: [{x, y, ...}]. Trả về target bị trúng, false nếu bay mất, null nếu còn đang bay. */
  function advance(s, dist, targets, cfg) {
    while (dist > 0) {
      var d = Math.min(STEP, dist); dist -= d;
      s.x += s.vx * d; s.y += s.vy * d;
      if (s.x < cfg.minX) { s.x = 2 * cfg.minX - s.x; s.vx = -s.vx; }
      else if (s.x > cfg.maxX) { s.x = 2 * cfg.maxX - s.x; s.vx = -s.vx; }
      var best = null, bd = cfg.hitRadius;
      for (var i = 0; i < targets.length; i++) {
        var h = Math.hypot(targets[i].x - s.x, targets[i].y - s.y);
        if (h < bd) { bd = h; best = targets[i]; }
      }
      if (best) return best;
      if (s.y < cfg.minY) return false;
    }
    return null;
  }

  /* Toàn bộ đường bay (để vẽ đường ngắm): { points, hit }. */
  function trace(from, ang, targets, cfg) {
    var s = shot(from, ang), points = [{ x: s.x, y: s.y }], hit = null;
    for (var i = 0; i < 400 && hit === null; i++) {
      hit = advance(s, STEP, targets, cfg);
      points.push({ x: s.x, y: s.y });
    }
    return { points: points, hit: hit || null };
  }

  STS.aim = { angle: angle, shot: shot, advance: advance, trace: trace };
  if (typeof module !== 'undefined') module.exports = STS.aim;
})(typeof window !== 'undefined' ? window : globalThis);
