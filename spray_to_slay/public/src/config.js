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
    initial: { quiz: 7, knowledge: 7, gift: 1 },             // + mỗi loại sản phẩm 1 bóng = 20
    maxGiftOnScreen: 1,
    grid: { cols: 5, rows: 4, gapX: 98, gapY: 100, top: 188, stagger: 20, radius: 46 },
    tiers: [                          // xét từ trên xuống
      { id: 'master',    min: 400 },
      { id: 'protector', min: 250 },
      { id: 'explorer',  min: 100 },
    ],
  };
  if (typeof module !== 'undefined') module.exports = STS.CONFIG;
})(typeof window !== 'undefined' ? window : globalThis);
