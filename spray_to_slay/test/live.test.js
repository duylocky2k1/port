const test = require('node:test');
const assert = require('node:assert');
const rng = require('../public/src/core/random.js');
let L;
test.before(async () => { L = await import('../worker/logic.js'); });

const stats = (o) => Object.fromEntries(Object.entries(o).map(([k, [c, p]]) => [k, { count: c, points: p }]));

test('cùng seed → cùng dãy số; khác seed → khác', () => {
  const a = rng(42), b = rng(42), c = rng(43);
  const xa = Array.from({ length: 50 }, a), xb = Array.from({ length: 50 }, b), xc = Array.from({ length: 50 }, c);
  assert.deepStrictEqual(xa, xb);
  assert.notDeepStrictEqual(xa, xc);
  assert.ok(xa.every((x) => x >= 0 && x < 1));
});

test('điểm hợp lệ được nhận', () => {
  const s = stats({ spf: [2, 20], quiz: [1, 50], knowledge: [1, 40], gift: [1, 13] });
  assert.equal(L.checkScore({ score: 123, stats: s }, null, 20), null);
});

test('điểm sai bị từ chối', () => {
  const ok = stats({ spf: [1, 10] });
  assert.ok(L.checkScore({ score: 20, stats: ok }, null, 30));                          // tổng không khớp
  assert.ok(L.checkScore({ score: 30, stats: stats({ uv: [1, 30] }) }, null, 30));      // điểm mỗi bóng sai
  assert.ok(L.checkScore({ score: 30, stats: stats({ gift: [1, 30] }) }, null, 30));    // quà > 20
  assert.ok(L.checkScore({ score: 4, stats: stats({ gift: [1, 4] }) }, null, 30));      // quà < 5
  assert.ok(L.checkScore({ score: 10, stats: stats({ boss: [1, 10] }) }, null, 30));    // loại lạ
  assert.ok(L.checkScore({ score: 10, stats: ok }, { score: 50 }, 30));                 // giảm điểm
  assert.ok(L.checkScore({ score: 1000, stats: stats({ spf: [100, 1000] }) }, null, 10)); // quá nhanh
  assert.ok(L.checkScore({ score: 400, stats: stats({ knowledge: [10, 400] }) }, null, 12)); // tip quá nhanh
  assert.ok(L.checkScore({ score: 10.5, stats: ok }, null, 30));
  assert.ok(L.checkScore({ score: 10 }, null, 30));
});

test('tên: làm sạch, giới hạn 16 ký tự, không trùng', () => {
  assert.equal(L.cleanName('  Ngọc\u0000  Anh \n '), 'Ngọc Anh');
  assert.equal(Array.from(L.cleanName('NguyễnThịHồngNhungXinhĐẹp')).length, 16);
  assert.equal(L.cleanName('​​'), '');
  assert.equal(L.uniqueName('An', ['an', 'An 2']), 'An 3');
  assert.equal(Array.from(L.uniqueName('Nguyễn Thị Hồng ', ['nguyễn thị hồng '])).length, 16);
});

test('pid: chỉ nhận chuỗi an toàn', () => {
  assert.equal(L.cleanPid('abc'), null);
  assert.equal(L.cleanPid('a1b2c3d4-e5f6'), 'a1b2c3d4-e5f6');
  assert.equal(L.cleanPid('<script>alert(1)</script>'), null);
});

test('xếp hạng: điểm, rồi quiz đúng, rồi ai đạt trước', () => {
  const p = (name, score, quiz, scoreAt) => ({ name, score, scoreAt, stats: quiz ? { quiz: { count: quiz, points: quiz * 50 } } : {} });
  const r = L.rank([p('D', 100, 0, 1), p('A', 300, 1, 9), p('B', 300, 2, 9), p('C', 300, 2, 5), p('E', 300, 2, 5)]);
  assert.deepStrictEqual(r.map((x) => x.name), ['C', 'E', 'B', 'A', 'D']);
});
