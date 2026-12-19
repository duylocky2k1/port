/* Texture vẽ bằng Canvas 2D: khu vườn, bong bóng soft-3D, hạt sương, cánh hoa. */
(function () {
  var STS = window.STS;
  var art = STS.art = {};
  var TAU = Math.PI * 2;
  function make(scene, key, w, h, draw) {
    var t = scene.textures.createCanvas(key, w, h);
    draw(t.getContext(), w, h);
    t.refresh();
  }
  /* Theo key visual: trời xanh, nắng góc trái, hàng cây, lưới rào và sân tennis xanh. */
  function background(g, w, h) {
    var sky = g.createLinearGradient(0, 0, 0, 640);
    sky.addColorStop(0, '#1673d8'); sky.addColorStop(.6, '#63b4f4'); sky.addColorStop(1, '#d6efff');
    g.fillStyle = sky; g.fillRect(0, 0, w, h);
    var sun = g.createRadialGradient(40, 40, 5, 40, 40, 320);
    sun.addColorStop(0, 'rgba(255,255,245,.95)'); sun.addColorStop(.2, 'rgba(255,248,210,.55)'); sun.addColorStop(1, 'rgba(255,248,210,0)');
    g.fillStyle = sun; g.fillRect(0, 0, w, 420);
    var k = w / 540;                                      // khung ngang (màn host) thì giãn vạch sân, thêm cây
    var leaves = ['#6fae4a', '#8cc15a', '#5b9a3f', '#a7d272'];
    for (var i = 0; i < Math.round(260 * k); i++) {                       // hàng cây sau rào, dày ở hai bên
      var x = Math.random() * w, side = Math.abs(x - w / 2) / (w / 2);
      var y = 655 - Math.random() * (24 + side * side * 150);
      g.fillStyle = leaves[i % 4]; g.globalAlpha = .9;
      g.beginPath(); g.ellipse(x, y, 16 + Math.random() * 16, 11 + Math.random() * 9, Math.random() * TAU, 0, TAU); g.fill();
    }
    g.globalAlpha = 1;
    g.save(); g.beginPath(); g.rect(0, 565, w, 105); g.clip();   // lưới rào
    g.strokeStyle = 'rgba(70,95,120,.3)'; g.lineWidth = 1.5;
    for (var d = -110; d < w + 110; d += 16) {
      g.beginPath(); g.moveTo(d, 565); g.lineTo(d + 105, 670); g.moveTo(d + 105, 565); g.lineTo(d, 670); g.stroke();
    }
    g.restore();
    g.fillStyle = '#5b7388'; g.fillRect(0, 563, w, 5);
    for (var p = 0; p <= w; p += 108) g.fillRect(p - 3, 563, 6, 110);
    var court = g.createLinearGradient(0, 668, 0, h);
    court.addColorStop(0, '#4f9fd8'); court.addColorStop(1, '#1f68b8');
    g.fillStyle = court; g.fillRect(0, 668, w, h - 668);
    g.fillStyle = '#7fb567'; g.fillRect(0, 662, w, 8);
    g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 5;    // vạch sân theo phối cảnh
    [[-240, 90], [120, 215], [420, 325], [780, 450]].forEach(function (l) {
      g.beginPath(); g.moveTo(w / 2 + (l[0] - 270) * k, h); g.lineTo(w / 2 + (l[1] - 270) * k, 690); g.stroke();
    });
    g.beginPath(); g.moveTo(0, 690); g.lineTo(w, 690); g.moveTo(0, 800); g.lineTo(w, 800); g.stroke();
  }
  function cloud(g, w, h) {
    g.fillStyle = 'rgba(255,255,255,.88)';
    [[60, 62, 42], [112, 46, 50], [166, 64, 38], [112, 74, 56]].forEach(function (c) {
      g.beginPath(); g.ellipse(c[0], c[1], c[2], c[2] * .58, 0, 0, TAU); g.fill();
    });
  }
  var B = {
    spf:       { fill: ['#fff3c4', '#e3be62', '#b99132'], ink: '#7a5a10' },
    uv:        { fill: ['#fff0dc', '#f6c587', '#e39d53'], ink: '#935114' },
    water:     { fill: ['#eaf8ff', '#a9ddf7', '#63aedb'], ink: '#14587f' },
    booster:   { fill: ['#effdf8', '#b8ece0', '#6fc5b4'], ink: '#17685c' },
    spray:     { fill: ['#ffffff', '#fdf9ec', '#ecdca6'], ink: '#8b6b1c' },
    quiz:      { fill: ['#fff0f5', '#f7bdd3', '#e389ab'], ink: '#a13f68' },
    knowledge: { fill: ['#fffde9', '#d3ebfa', '#8fc2e6'], ink: '#8b6b1c' },
    gift:      { fill: ['#ffffff', '#eee4fb', '#c8aee8'], ink: '#8b6b1c' },
  };
  function sphere(g, c) {
    var gr = g.createRadialGradient(46, 40, 6, 64, 64, 62);
    gr.addColorStop(0, c[0]); gr.addColorStop(.62, c[1]); gr.addColorStop(1, c[2]);
    g.globalAlpha = .9; g.fillStyle = gr; g.beginPath(); g.arc(64, 64, 61, 0, TAU); g.fill();
    g.globalAlpha = 1;
    var rim = g.createLinearGradient(0, 0, 128, 128);
    rim.addColorStop(0, '#ffffff'); rim.addColorStop(.35, 'rgba(255,214,240,.9)'); rim.addColorStop(.7, 'rgba(190,235,255,.9)'); rim.addColorStop(1, '#fff6c9');
    g.strokeStyle = rim; g.lineWidth = 3; g.stroke();
  }
  function gloss(g) {
    g.save(); g.translate(38, 27); g.rotate(-.6);
    g.fillStyle = 'rgba(255,255,255,.72)'; g.beginPath(); g.ellipse(0, 0, 22, 10, 0, 0, TAU); g.fill(); g.restore();
    g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.arc(99, 96, 6, 0, TAU); g.fill();
  }
  function text(g, s, x, y, size, color, weight) {
    g.font = (weight || 800) + ' ' + size + 'px "Segoe UI", system-ui, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = color; g.fillText(s, x, y);
  }
  function pill(g, label, color) {
    g.fillStyle = 'rgba(255,255,255,.94)';
    g.beginPath(); g.roundRect(36, 93, 56, 25, 12.5); g.fill();
    text(g, label, 64, 106.5, 19, color);
  }
  function icon(g, type, ink, bottle) {
    g.lineJoin = 'round'; g.lineCap = 'round'; g.strokeStyle = ink;
    if (type === 'spf') {
      g.fillStyle = 'rgba(255,250,225,.9)'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(64, 14); g.lineTo(98, 25); g.quadraticCurveTo(100, 72, 64, 90); g.quadraticCurveTo(28, 72, 30, 25); g.closePath(); g.fill(); g.stroke();
      text(g, 'SPF', 64, 37, 21, ink); text(g, '50+', 64, 62, 29, ink);
    } else if (type === 'uv') {                          // mặt trời UV đeo kính như key visual
      g.fillStyle = '#ffb21e';
      g.beginPath();
      for (var i = 0; i < 24; i++) {
        var a = i * TAU / 24, rr = i % 2 ? 34 : 47;
        g.lineTo(64 + Math.cos(a) * rr, 54 + Math.sin(a) * rr);
      }
      g.closePath(); g.fill();
      var face = g.createRadialGradient(54, 42, 4, 64, 54, 34);
      face.addColorStop(0, '#fff3a8'); face.addColorStop(1, '#ffc629');
      g.fillStyle = face; g.beginPath(); g.arc(64, 54, 33, 0, TAU); g.fill();
      text(g, 'UV', 64, 36, 19, '#c2410c');
      g.fillStyle = '#4a2a12';
      [49, 79].forEach(function (ex) { g.beginPath(); g.roundRect(ex - 12, 48, 24, 14, 6); g.fill(); });
      g.fillRect(58, 50, 12, 3);
      g.fillStyle = '#8c1d18'; g.beginPath(); g.arc(64, 67, 11, 0, Math.PI); g.fill();
    } else if (type === 'water') {
      g.fillStyle = 'rgba(255,255,255,.92)'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(64, 10); g.bezierCurveTo(78, 30, 87, 39, 87, 51); g.arc(64, 51, 23, 0, Math.PI); g.bezierCurveTo(41, 39, 50, 30, 64, 10); g.fill(); g.stroke();
      text(g, '80', 64, 50, 25, ink);
      text(g, 'WATER', 64, 84, 17, ink);
    } else if (type === 'booster') {
      g.fillStyle = 'rgba(255,255,255,.92)'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(73, 10); g.lineTo(42, 53); g.lineTo(61, 53); g.lineTo(55, 82); g.lineTo(87, 38); g.lineTo(67, 38); g.closePath(); g.fill(); g.stroke();
      text(g, 'AUTO', 30, 70, 15, ink); text(g, 'BOOST', 96, 70, 15, ink);
    } else if (type === 'spray') {
      var h = 84, w = h * bottle.width / bottle.height;
      g.drawImage(bottle, 64 - w / 2, 9, w, h);
    } else if (type === 'quiz') {
      text(g, '?', 65, 53, 84, '#fffaf0');
      g.lineWidth = 2.5; g.strokeStyle = '#c59a3d'; g.strokeText('?', 65, 53);
    } else if (type === 'knowledge') {
      var glow = g.createRadialGradient(64, 45, 4, 64, 45, 48);
      glow.addColorStop(0, 'rgba(255,240,150,.95)'); glow.addColorStop(1, 'rgba(255,240,150,0)');
      g.fillStyle = glow; g.beginPath(); g.arc(64, 45, 48, 0, TAU); g.fill();
      g.lineWidth = 4; g.fillStyle = '#fff6bd';
      g.beginPath(); g.arc(64, 41, 27, Math.PI * .72, Math.PI * 2.28); g.lineTo(76, 74); g.lineTo(52, 74); g.closePath(); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(54, 83); g.lineTo(74, 83); g.moveTo(54, 43); g.lineTo(64, 56); g.lineTo(74, 43); g.stroke();
    } else if (type === 'gift') {
      var gg = g.createLinearGradient(28, 0, 100, 0);
      gg.addColorStop(0, '#c39a44'); gg.addColorStop(.55, '#f2dc97'); gg.addColorStop(1, '#c9a24f');
      g.fillStyle = gg;
      g.beginPath(); g.roundRect(30, 56, 68, 46, 6); g.fill();
      g.beginPath(); g.roundRect(24, 42, 80, 21, 6); g.fill();
      g.fillStyle = '#2f8fbd'; g.fillRect(58, 42, 12, 60);
      g.strokeStyle = '#2f8fbd'; g.lineWidth = 8;
      g.beginPath(); g.moveTo(64, 41); g.bezierCurveTo(20, 30, 32, 4, 64, 41); g.bezierCurveTo(96, 4, 108, 30, 64, 41); g.stroke();
    }
  }
  var LABEL = { spf: '+10', uv: '+10', water: '+10', booster: '+10', spray: '+10', quiz: '+50', knowledge: '+40' };
  art.background = background;
  art.BUBBLE_TYPES = Object.keys(B);
  art.drawBubble = function (g, type, bottle) {
    sphere(g, B[type].fill);
    icon(g, type, B[type].ink, bottle);
    gloss(g);
    if (LABEL[type]) pill(g, LABEL[type], B[type].ink);
  };
  art.build = function (scene, bottle) {
    make(scene, 'bg', 540, 960, background);
    make(scene, 'cloud', 224, 130, cloud);
    art.BUBBLE_TYPES.forEach(function (t) {
      make(scene, 'b-' + t, 128, 128, function (g) { art.drawBubble(g, t, bottle); });
    });
    make(scene, 'mist', 64, 64, function (g) {
      var gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.4, 'rgba(176,226,248,.8)'); gr.addColorStop(1, 'rgba(120,196,234,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    });
    make(scene, 'spark', 40, 40, function (g) {
      g.translate(20, 20); g.fillStyle = '#fff8cf'; g.shadowColor = '#f0c75e'; g.shadowBlur = 8;
      g.beginPath(); g.moveTo(0, -17); g.quadraticCurveTo(2, -2, 17, 0); g.quadraticCurveTo(2, 2, 0, 17); g.quadraticCurveTo(-2, 2, -17, 0); g.quadraticCurveTo(-2, -2, 0, -17); g.fill();
    });
    make(scene, 'halo', 256, 256, function (g) {
      var gr = g.createRadialGradient(128, 128, 10, 128, 128, 128);
      gr.addColorStop(0, 'rgba(255,244,180,.85)'); gr.addColorStop(1, 'rgba(255,244,180,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    });
  };
})();
