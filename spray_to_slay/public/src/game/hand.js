/* Bàn tay nữ cầm chai, vẽ bằng SVG, tách layer để ngón trỏ nhấn được.
   Mọi layer dùng chung hệ toạ độ 300 x 600; thân chai (ảnh thật) đặt tại BODY. */
(function () {
  var STS = window.STS;
  var W = 300, H = 600;
  var BODY = { x: 77.5, y: 122, w: 145, h: 438 };
  var defs = '<defs>' +
    '<linearGradient id="skin" x1="0" x2="1"><stop offset="0" stop-color="#f7d3bf"/><stop offset=".6" stop-color="#f1bfa6"/><stop offset="1" stop-color="#e3a58b"/></linearGradient>' +
    '<linearGradient id="skinV" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#f8d7c4"/><stop offset="1" stop-color="#e9ae94"/></linearGradient>' +
    '<linearGradient id="nail" x1="0" x2="1" y2="1"><stop offset="0" stop-color="#f3d9cf"/><stop offset="1" stop-color="#d9a99a"/></linearGradient>' +
    '<linearGradient id="cap" x1="0" x2="1"><stop offset="0" stop-color="#0f6f9f"/><stop offset=".35" stop-color="#4bb8df"/><stop offset=".7" stop-color="#1c8dbd"/><stop offset="1" stop-color="#0d5e88"/></linearGradient>' +
    '<linearGradient id="metal" x1="0" x2="1"><stop offset="0" stop-color="#b89a5e"/><stop offset=".3" stop-color="#fff6d8"/><stop offset=".65" stop-color="#d9bd7c"/><stop offset="1" stop-color="#a48445"/></linearGradient>' +
    '</defs>';
  function svg(inner) {
    return '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '">' + defs + inner + '</svg>';
  }
  var line = 'stroke="#cf917a" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"';
  function finger(x, y, len, th, rot) {
    return '<g transform="translate(' + x + ' ' + y + ') rotate(' + rot + ')">' +
      '<rect x="0" y="' + (-th / 2) + '" width="' + len + '" height="' + th + '" rx="' + (th / 2) + '" fill="url(#skinV)" ' + line + '/>' +
      '<rect x="5" y="' + (-th * .29) + '" width="' + (th * .62) + '" height="' + (th * .58) + '" rx="' + (th * .25) + '" fill="url(#nail)" stroke="#c99585" stroke-width="1"/>' +
      '<path d="M' + (th * 1.25) + ' ' + (-th * .22) + ' q4 ' + (th * .22) + ' 0 ' + (th * .44) + '" fill="none" stroke="#d99d86" stroke-width="1.3" stroke-linecap="round"/>' +
      '</g>';
  }
  var back = svg(
    '<path d="M168 238 C232 226 270 262 278 330 C288 408 284 486 262 540 L258 600 L142 600 L146 520 C120 470 118 330 168 238 Z" fill="url(#skin)" ' + line + '/>'
  );
  var nozzle = svg(
    '<rect x="103" y="106" width="94" height="22" rx="9" fill="url(#metal)"/>' +
    '<path d="M116 110 L116 70 Q116 54 132 54 L168 54 Q184 54 184 70 L184 110 Z" fill="url(#cap)"/>' +
    '<ellipse cx="150" cy="73" rx="10" ry="7" fill="#08496b"/><ellipse cx="150" cy="72" rx="4" ry="3" fill="#e9fbff"/>' +
    '<path d="M126 66 Q126 60 134 60" fill="none" stroke="#c9f0ff" stroke-width="4" stroke-linecap="round" opacity=".8"/>'
  );
  var front = svg(
    finger(60, 338, 68, 40, -5) + finger(59, 388, 71, 41, -4) + finger(64, 437, 63, 37, -2) +
    /* ngón cái ôm mép phải */
    '<path d="M258 470 C262 408 248 330 222 278 C210 254 184 258 184 284 C186 336 196 400 206 452 C214 500 252 512 258 470 Z" fill="url(#skin)" ' + line + '/>' +
    '<path d="M196 275 C198 265 213 265 217 275 L220 295 C215 306 202 306 198 296 Z" fill="url(#nail)" stroke="#c99585"/>'
  );
  var index = svg(
    '<path d="M267 292 C282 210 276 126 246 74 C222 34 176 18 134 27 C112 32 105 46 110 59 C116 75 138 75 158 69 C189 61 212 74 224 104 C238 146 236 216 222 278 C232 304 258 312 267 292 Z" fill="url(#skin)" ' + line + '/>' +
    '<path d="M117 41 C122 31 139 30 148 34 L149 50 C139 57 123 57 117 52 Z" fill="url(#nail)" stroke="#c99585"/>' +
    '<path d="M197 44 q-10 12 -12 24 M243 137 q-11 5 -19 5" fill="none" stroke="#d99d86" stroke-width="1.3" stroke-linecap="round"/>'
  );
  STS.HAND = {
    W: W, H: H, BODY: BODY,
    pivot: { x: 150, y: 560 },      // tâm xoay (cổ tay)
    nozzle: { x: 150, y: 72 },      // lỗ phun
    layers: { back: back, nozzle: nozzle, front: front, index: index },
  };
})();
