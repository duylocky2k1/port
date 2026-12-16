/* Ngân hàng nội dung: xáo một lần mỗi lượt chơi, rút không lặp. */
(function (root) {
  var STS = root.STS = root.STS || {};
  function shuffle(list, rng) {
    var a = list.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(rng() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function Bank(items, rng) { this.queue = shuffle(items, rng || Math.random); }
  Bank.prototype.draw = function () { return this.queue.length ? this.queue.shift() : null; };
  Bank.prototype.remaining = function () { return this.queue.length; };
  STS.shuffle = shuffle;
  STS.Bank = Bank;
  if (typeof module !== 'undefined') module.exports = { Bank: Bank, shuffle: shuffle };
})(typeof window !== 'undefined' ? window : globalThis);
