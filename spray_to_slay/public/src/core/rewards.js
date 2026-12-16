/* Điểm → hạng quà. */
(function (root) {
  var STS = root.STS = root.STS || {};
  STS.rewardFor = function (score, tiers) {
    var tier = null, next = null;
    for (var i = 0; i < tiers.length; i++) {
      if (score >= tiers[i].min) { tier = tiers[i]; break; }
      next = tiers[i];
    }
    return { tier: tier ? tier.id : null, next: next ? next.id : null, toNext: next ? next.min - score : 0 };
  };
  if (typeof module !== 'undefined') module.exports = STS.rewardFor;
})(typeof window !== 'undefined' ? window : globalThis);
