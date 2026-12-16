/* Worker: file tĩnh do Cloudflare phát trực tiếp; Worker chỉ chạy cho /api/*. */
import { Room } from './room.js';
export { Room };

const json = (data, status = 200) => Response.json(data, { status, headers: { 'cache-control': 'no-store' } });

export default {
  async fetch(req, env) {
    const url = new URL(req.url);

    if (url.pathname === '/api/rooms' && req.method === 'POST') {
      for (let i = 0; i < 30; i++) {
        const pin = String(1000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 9000));
        const token = await env.ROOMS.get(env.ROOMS.idFromName(pin)).create();
        if (token) return json({ pin, hostToken: token });
      }
      return json({ error: 'Không còn mã phòng trống, thử lại sau.' }, 503);
    }

    const m = url.pathname.match(/^\/api\/rooms\/(\d{4})\/ws$/);
    if (m) {
      if (req.headers.get('Upgrade') !== 'websocket') return json({ error: 'Cần WebSocket' }, 426);
      return env.ROOMS.get(env.ROOMS.idFromName(m[1])).fetch(req);
    }

    return json({ error: 'Không tìm thấy' }, 404);
  },
};
