/* RNG có seed (mulberry32): cả phòng live dùng chung seed để gặp cùng bóng, cùng câu hỏi. */
(function (root) {
  var STS = root.STS = root.STS || {};
  STS.rng = function (seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  if (typeof module !== 'undefined') module.exports = STS.rng;
})(typeof window !== 'undefined' ? window : globalThis);
