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
  function daisy(g, x, y, s) {
    g.save(); g.translate(x, y);
    g.strokeStyle = '#6fa35b'; g.lineWidth = 2.5 * s;
    g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(6 * s, 30 * s, -2 * s, 60 * s); g.stroke();
    g.fillStyle = '#fffdf6'; g.strokeStyle = '#eadfbe'; g.lineWidth = 1;
    for (var i = 0; i < 10; i++) {
      g.save(); g.rotate(i * TAU / 10);
      g.beginPath(); g.ellipse(0, -14 * s, 5.2 * s, 13 * s, 0, 0, TAU); g.fill(); g.stroke(); g.restore();
    }
    var c = g.createRadialGradient(-2 * s, -2 * s, 1, 0, 0, 9 * s);
    c.addColorStop(0, '#ffe27a'); c.addColorStop(1, '#e2a82c');
    g.fillStyle = c; g.beginPath(); g.arc(0, 0, 8.5 * s, 0, TAU); g.fill();
    g.restore();
  }
  function background(g, w, h) {
    var sky = g.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#79c8ee'); sky.addColorStop(.55, '#d8f0fb'); sky.addColorStop(.72, '#f4fbf3'); sky.addColorStop(1, '#cfe7bd');
    g.fillStyle = sky; g.fillRect(0, 0, w, h);
    var sun = g.createRadialGradient(470, 130, 10, 470, 130, 230);
    sun.addColorStop(0, 'rgba(255,248,205,.95)'); sun.addColorStop(.3, 'rgba(255,242,180,.55)'); sun.addColorStop(1, 'rgba(255,242,180,0)');
    g.fillStyle = sun; g.fillRect(0, 0, w, 460);
    function hill(y, c1, c2, bend) {
      var gr = g.createLinearGradient(0, y - 80, 0, h);
      gr.addColorStop(0, c1); gr.addColorStop(1, c2);
      g.fillStyle = gr; g.beginPath(); g.moveTo(0, y);
      g.bezierCurveTo(w * .3, y - bend, w * .68, y + bend * .7, w, y - bend * .6);
      g.lineTo(w, h); g.lineTo(0, h); g.fill();
    }
    hill(690, '#cfe8bd', '#b6d9a0', 90);
    hill(775, '#b9dca2', '#98c682', 70);
    // tán cây góc trên
    var leaves = ['#7fb567', '#94c678', '#6ba357', '#a8d38a'];
    for (var i = 0; i < 46; i++) {
      var x = Math.random() * 150 - 40, y = Math.random() * 120 - 40;
      if (x + y > 120) continue;
      g.fillStyle = leaves[i % 4]; g.globalAlpha = .75;
      g.beginPath(); g.ellipse(x, y, 34, 15, Math.random() * TAU, 0, TAU); g.fill();
    }
    g.globalAlpha = 1;
    [[34, 812, 1], [82, 866, 1.2], [135, 910, .95], [28, 918, 1.05], [500, 750, .85], [522, 802, 1], [395, 930, 1.05], [500, 925, 1.2], [110, 782, .7], [185, 935, .8]]
      .forEach(function (d) { daisy(g, d[0], d[1], d[2]); });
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
    } else if (type === 'uv') {
      g.lineWidth = 4;
      for (var i = 0; i < 10; i++) {
        var a = i * TAU / 10; g.beginPath();
        g.moveTo(64 + Math.cos(a) * 36, 54 + Math.sin(a) * 36); g.lineTo(64 + Math.cos(a) * 44, 54 + Math.sin(a) * 44); g.stroke();
      }
      g.fillStyle = 'rgba(255,246,224,.92)'; g.beginPath(); g.arc(64, 54, 30, 0, TAU); g.fill();
      text(g, 'UV', 64, 56, 33, ink);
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
    make(scene, 'petal', 28, 20, function (g) {
      var gr = g.createLinearGradient(0, 0, 28, 0);
      gr.addColorStop(0, '#fff'); gr.addColorStop(1, '#ffdce8');
      g.fillStyle = gr; g.beginPath(); g.ellipse(14, 10, 13, 8, 0, 0, TAU); g.fill();
    });
    make(scene, 'halo', 256, 256, function (g) {
      var gr = g.createRadialGradient(128, 128, 10, 128, 128, 128);
      gr.addColorStop(0, 'rgba(255,244,180,.85)'); gr.addColorStop(1, 'rgba(255,244,180,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    });
  };
})();
