const test = require('node:test');
const assert = require('node:assert');
const cfg = require('../public/src/config.js');
const { Bank } = require('../public/src/core/bank.js');
const Spawner = require('../public/src/core/spawner.js');
const Session = require('../public/src/core/session.js');
const rewardFor = require('../public/src/core/rewards.js');

function seeded(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const count = (xs) => xs.reduce((m, x) => ((m[x] = (m[x] || 0) + 1), m), {});

test('bảng đầu: 7 quiz, 7 knowledge, 5 sản phẩm khác nhau, 1 gift', () => {
  for (let s = 0; s < 200; s++) {
    assert.deepStrictEqual(count(new Spawner(cfg, seeded(s)).initialBoard()),
      { quiz: 7, knowledge: 7, gift: 1, spf: 1, uv: 1, water: 1, booster: 1, spray: 1 });
  }
});

test('mỗi 40 lần rút đúng 14 / 14 / 11 / 1', () => {
  const sp = new Spawner(cfg, seeded(1));
  for (let bag = 0; bag < 50; bag++) {
    const c = count(Array.from({ length: 40 }, () => sp.next(0)));
    assert.equal(c.quiz, 14); assert.equal(c.knowledge, 14); assert.equal(c.gift, 1);
    assert.equal(cfg.products.reduce((n, p) => n + (c[p] || 0), 0), 11);
  }
});

test('đang có gift thì gift bị hoãn, hết gift thì được trả ra', () => {
  const sp = new Spawner(cfg, seeded(2));
  for (let i = 0; i < 400; i++) assert.notEqual(sp.next(1), 'gift');
  assert.ok(sp.pendingGifts > 0);
  assert.equal(sp.next(0), 'gift');
});

test('loại đã hết nội dung không bao giờ spawn', () => {
  const sp = new Spawner(cfg, seeded(3));
  sp.disable('quiz');
  for (let i = 0; i < 1000; i++) assert.notEqual(sp.next(0), 'quiz');
  sp.disable('knowledge');
  for (let i = 0; i < 1000; i++) assert.ok([...cfg.products, 'gift'].includes(sp.next(0)));
});

test('bank rút hết không lặp, sau đó trả null', () => {
  const items = Array.from({ length: 29 }, (_, i) => i);
  const b = new Bank(items, seeded(4));
  const got = items.map(() => b.draw());
  assert.deepStrictEqual([...got].sort((a, c) => a - c), items);
  assert.equal(b.draw(), null);
});

test('đồng hồ chỉ chạy khi playing và tiếp tục đúng chỗ đã dừng', () => {
  for (const m of ['quiz', 'knowledge', 'gift', 'paused']) {
    const s = new Session(cfg);
    s.tick(12);
    assert.ok(s.open(m));
    s.tick(999);
    assert.equal(s.timeLeft, 48);
    assert.ok(s.resume());
    s.tick(48);
    assert.equal(s.state, 'ended');
  }
});

test('hết giờ thì không mở popup, không cộng điểm', () => {
  const s = new Session(cfg);
  s.tick(61);
  assert.equal(s.open('quiz'), false);
  assert.equal(s.resume(), false);
  s.award('spf', 10);
  assert.equal(s.score, 0);
});

test('biên hạng quà', () => {
  const at = (n) => rewardFor(n, cfg.tiers);
  assert.deepStrictEqual(at(0), { tier: null, next: 'explorer', toNext: 100 });
  assert.equal(at(99).tier, null);
  assert.equal(at(100).tier, 'explorer');
  assert.equal(at(249).tier, 'explorer');
  assert.equal(at(250).tier, 'protector');
  assert.deepStrictEqual(at(399), { tier: 'protector', next: 'master', toNext: 1 });
  assert.deepStrictEqual(at(400), { tier: 'master', next: null, toNext: 0 });
});
