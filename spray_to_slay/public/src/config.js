/* Mọi con số có thể cần chỉnh khi cân game đều nằm ở đây. */
(function (root) {
  var STS = root.STS = root.STS || {};
  STS.CONFIG = {
    duration: 60,                    // giây
    width: 540, height: 960,         // kích thước logic, 9:16
    points: { spf: 10, uv: 10, water: 10, booster: 10, spray: 10, quiz: 50, knowledge: 40 },
    gift: { min: 5, max: 20 },       // số nguyên, xác suất đều
    products: ['spf', 'uv', 'water', 'booster', 'spray'],
    bag: { quiz: 14, knowledge: 14, product: 11, gift: 1 },  // 40 vé = 35% / 35% / 27,5% / 2,5%
    initial: { quiz: 5, knowledge: 4, gift: 1 },             // + mỗi loại sản phẩm 1 bóng = 15 (3 hàng)
    maxGiftOnScreen: 1,
    lives: 3,
    grid: { cols: 5, rows: 3, gapX: 98, rowH: 88, top: 188, stagger: 20, radius: 46 },
    // speed: rơi thường; fillSpeed: khi không còn bóng nào thấp hơn minY (bắn nhanh quá thì bóng xuống bù); line: vạch mất tim
    fall: { speed: 18, fillSpeed: 110, minY: 320, line: 575 },
    shot: { speed: 1150, cooldown: .35, hitRadius: 50, maxAngle: 1.25, minX: 22, maxX: 518, minY: 120 },
    tiers: [                          // xét từ trên xuống
      { id: 'master',    min: 400 },
      { id: 'protector', min: 250 },
      { id: 'explorer',  min: 100 },
    ],
  };
  if (typeof module !== 'undefined') module.exports = STS.CONFIG;
})(typeof window !== 'undefined' ? window : globalThis);
