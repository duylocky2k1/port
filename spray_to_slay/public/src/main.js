(function () {
  var STS = window.STS;
  /* Giải mã ảnh sản phẩm + các layer SVG của bàn tay trước khi Phaser dùng làm texture. */
  STS.loadImages = function (done) {
    var src = { bottle: STS.ASSETS.bottle.uri, body: STS.ASSETS.body.uri }, out = {};
    Object.keys(STS.HAND.layers).forEach(function (k) {
      src[k] = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(STS.HAND.layers[k]);
    });
    var left = Object.keys(src).length;
    Object.keys(src).forEach(function (k) {
      var im = new Image();
      im.onload = function () { out[k] = im; if (--left === 0) done(out); };
      im.onerror = function () { console.error('Không tải được ảnh: ' + k); };
      im.src = src[k];
    });
  };
  new Phaser.Game({
    type: Phaser.AUTO, parent: 'game', width: STS.CONFIG.width, height: STS.CONFIG.height,
    transparent: true, banner: false, audio: { noAudio: true },
    scale: { mode: Phaser.Scale.FIT },
    scene: [STS.Garden],
  });
})();
