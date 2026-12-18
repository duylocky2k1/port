/* Luật phòng chơi, không phụ thuộc Cloudflare: test được bằng node. */
export const ROOM_TTL = 6 * 3600 * 1000;   // phòng sống 6 giờ kể từ lần hoạt động cuối
export const COUNTDOWN = 4000;             // ms đếm ngược trước khi vào chơi
export const GRACE = 5000;                 // ms nhận điểm trễ sau khi hết giờ
export const DURATION = 60;                // giây chơi thật của mỗi người (dừng khi đang đọc popup)
export const MAX_ROUND = 180;              // giây: vòng chơi tự kết thúc dù còn người chưa xong
export const MAX_NAME = 16;

const PRODUCT = { spf: 10, uv: 10, water: 10, booster: 10, spray: 10 };
const FIXED = { ...PRODUCT, quiz: 50, knowledge: 40 };
const GIFT = [5, 20];
const MIN_HIT = 0.34;        // giây: thời gian bay tối thiểu của một tia xịt
const MIN_TIP = 3;           // giây: nút "Đã hiểu" khoá 3 giây trong chế độ live

// ký tự điều khiển + ký tự vô hình (zero-width, đổi chiều chữ)
const INVISIBLE = new RegExp('[' + [[0x00, 0x1f], [0x7f, 0x9f], [0x200b, 0x200f], [0x2028, 0x202e]]
  .map(([a, b]) => String.fromCharCode(a) + '-' + String.fromCharCode(b)).join('') + ']', 'g');

export function cleanName(raw) {
  const s = String(raw ?? '').replace(INVISIBLE, '')
    .replace(/\s+/g, ' ').trim().normalize('NFC');
  return Array.from(s).slice(0, MAX_NAME).join('').trim();
}

export function uniqueName(name, taken) {
  const used = new Set([...taken].map((n) => n.toLowerCase()));
  if (!used.has(name.toLowerCase())) return name;
  for (let i = 2; ; i++) {
    const suffix = ' ' + i;
    const cand = Array.from(name).slice(0, MAX_NAME - suffix.length).join('') + suffix;
    if (!used.has(cand.toLowerCase())) return cand;
  }
}

export function cleanPid(raw) {
  const s = String(raw ?? '');
  return /^[A-Za-z0-9-]{8,64}$/.test(s) ? s : null;
}

/* Trả null nếu hợp lệ, hoặc lý do bị từ chối. elapsed: giây đã trôi kể từ lúc bắt đầu. */
export function checkScore(msg, prev, elapsed) {
  if (!msg || typeof msg.stats !== 'object' || msg.stats === null) return 'thiếu stats';
  if (!Number.isInteger(msg.score) || msg.score < 0) return 'điểm không hợp lệ';
  let sum = 0, hits = 0;
  for (const [k, v] of Object.entries(msg.stats)) {
    if (!(k in FIXED) && k !== 'gift') return 'loại lạ: ' + k;
    if (!v || !Number.isInteger(v.count) || !Number.isInteger(v.points) || v.count < 0) return 'stats hỏng';
    if (k === 'gift') {
      if (v.points < v.count * GIFT[0] || v.points > v.count * GIFT[1]) return 'điểm quà sai';
    } else if (v.points !== v.count * FIXED[k]) return 'điểm ' + k + ' sai';
    sum += v.points; hits += v.count;
  }
  if (sum !== msg.score) return 'tổng không khớp';
  if (prev && msg.score < prev.score) return 'điểm giảm';
  const t = Math.max(0, elapsed);
  if (hits > Math.floor(t / MIN_HIT) + 1) return 'quá nhanh';
  const tips = msg.stats.knowledge ? msg.stats.knowledge.count : 0;
  if (tips > Math.floor(t / MIN_TIP) + 1) return 'tip quá nhanh';
  return null;
}

/* Điểm ↓, số quiz đúng ↓, thời điểm đạt điểm đó ↑, tên. */
export function rank(players) {
  const q = (p) => (p.stats && p.stats.quiz ? p.stats.quiz.count : 0);
  return [...players].sort((a, b) =>
    b.score - a.score || q(b) - q(a) || (a.scoreAt || 0) - (b.scoreAt || 0) || a.name.localeCompare(b.name));
}
