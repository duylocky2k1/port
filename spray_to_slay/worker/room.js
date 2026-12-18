/* Một Durable Object = một phòng chơi.
   Dùng WebSocket Hibernation: phòng ngủ khi không ai gửi gì, không tốn duration.
   Lưu: meta (trạng thái phòng) + mỗi người chơi một key "p:<pid>". */
import { DurableObject } from 'cloudflare:workers';
import * as L from './logic.js';

const pub = (p) => ({ pid: p.pid, name: p.name, score: p.score, stats: p.stats, scoreAt: p.scoreAt, done: p.done });

export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.blockConcurrencyWhile(async () => {
      this.meta = (await ctx.storage.get('meta')) || null;
      this.players = new Map();
      for (const [k, v] of await ctx.storage.list({ prefix: 'p:' })) this.players.set(k.slice(2), v);
    });
  }

  /* ---------- lưu trữ ---------- */
  async saveMeta() { this.meta.touched = Date.now(); await this.ctx.storage.put('meta', this.meta); }
  async savePlayer(p) { await this.ctx.storage.put('p:' + p.pid, p); }

  async schedule() {
    const m = this.meta, next = m.state === 'playing' ? m.endsAt + L.GRACE : m.touched + L.ROOM_TTL;
    await this.ctx.storage.setAlarm(next);
  }

  /* RPC từ Worker. Trả hostToken, hoặc null nếu PIN đang có phòng hoạt động. */
  async create() {
    if (this.meta && Date.now() - this.meta.touched < L.ROOM_TTL) return null;
    await this.ctx.storage.deleteAll();
    this.players = new Map();
    this.meta = { state: 'lobby', hostToken: crypto.randomUUID(), round: 0, kicked: [], created: Date.now() };
    await this.saveMeta();
    await this.schedule();
    return this.meta.hostToken;
  }

  /* ---------- gửi tin ---------- */
  send(ws, msg) { try { ws.send(JSON.stringify(msg)); } catch (e) { /* socket đã đóng */ } }
  hosts() { return this.ctx.getWebSockets('host'); }
  toHosts(msg) { for (const ws of this.hosts()) this.send(ws, msg); }
  online(pid) { return this.ctx.getWebSockets('pid:' + pid).length > 0; }

  roomMsg(extra) {
    const m = this.meta;
    return { t: 'room', maxRound: L.MAX_ROUND, state: m.state, round: m.round, seed: m.seed, startAt: m.startAt, endsAt: m.endsAt,
      duration: L.DURATION, serverNow: Date.now(), ...extra };
  }
  playerView(p) {
    const extra = { you: { name: p.name, score: p.score, stats: p.stats, round: p.round, done: p.done } };
    if (this.meta.state === 'ended') Object.assign(extra, this.rankOf(p.pid));
    return this.roomMsg(extra);
  }
  hostView() {
    return this.roomMsg({ players: [...this.players.values()].map((p) => ({ ...pub(p), online: this.online(p.pid) })) });
  }
  rankOf(pid) {
    const order = L.rank(this.players.values());
    return { rank: order.findIndex((p) => p.pid === pid) + 1, total: order.length };
  }
  broadcast() {
    for (const ws of this.ctx.getWebSockets('player')) {
      const p = this.players.get(ws.deserializeAttachment().pid);
      if (p) this.send(ws, this.playerView(p));
    }
    this.toHosts(this.hostView());
  }

  /* ---------- kết nối ---------- */
  async fetch(req) {
    const url = new URL(req.url), q = url.searchParams;
    const [client, server] = Object.values(new WebSocketPair());
    const fail = (code, message) => {
      server.accept();
      this.send(server, { t: 'error', code, message });
      server.close(4000, code);
      return new Response(null, { status: 101, webSocket: client });
    };
    if (!this.meta || Date.now() - this.meta.touched > L.ROOM_TTL) return fail('no-room', 'Không tìm thấy phòng này.');

    if (q.get('role') === 'host') {
      if (q.get('token') !== this.meta.hostToken) return fail('bad-token', 'Sai mã host.');
      this.ctx.acceptWebSocket(server, ['host']);
      server.serializeAttachment({ role: 'host' });
      this.send(server, this.hostView());
      return new Response(null, { status: 101, webSocket: client });
    }

    const pid = L.cleanPid(q.get('pid'));
    if (!pid) return fail('bad-pid', 'Thiết bị không hợp lệ.');
    if (this.meta.kicked.includes(pid)) return fail('kicked', 'Bạn đã được mời ra khỏi phòng.');
    let p = this.players.get(pid);
    if (!p) {
      const name = L.cleanName(q.get('name'));
      if (!name) return fail('bad-name', 'Bạn chưa nhập tên.');
      if (this.players.size >= 120) return fail('full', 'Phòng đã đầy.');
      p = { pid, name: L.uniqueName(name, [...this.players.values()].map((x) => x.name)),
        score: 0, stats: {}, scoreAt: 0, done: false, round: this.meta.round, joined: Date.now() };
      this.players.set(pid, p);
      await this.savePlayer(p);
    }
    // một người chỉ giữ một kết nối: đóng tab cũ
    for (const old of this.ctx.getWebSockets('pid:' + pid)) { try { old.close(4001, 'replaced'); } catch (e) {} }
    this.ctx.acceptWebSocket(server, ['player', 'pid:' + pid]);
    server.serializeAttachment({ role: 'player', pid });
    this.send(server, this.playerView(p));
    this.toHosts({ t: 'player', player: { ...pub(p), online: true } });
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws, raw) {
    if (typeof raw !== 'string' || raw.length > 4096) return;
    let msg; try { msg = JSON.parse(raw); } catch (e) { return; }
    const who = ws.deserializeAttachment() || {};
    if (msg.t === 'ping') return this.send(ws, { t: 'pong', serverNow: Date.now() });
    if (who.role === 'host') return this.onHost(ws, msg);
    if (who.role === 'player') return this.onPlayer(ws, who.pid, msg);
  }

  async onHost(ws, msg) {
    const m = this.meta, now = Date.now();
    if (msg.t === 'start' && m.state !== 'playing') {
      m.state = 'playing'; m.round++;
      m.seed = crypto.getRandomValues(new Uint32Array(1))[0];
      m.startAt = now + L.COUNTDOWN; m.endsAt = m.startAt + L.MAX_ROUND * 1000;
      for (const p of this.players.values()) {
        Object.assign(p, { score: 0, stats: {}, scoreAt: 0, done: false, round: m.round });
        await this.savePlayer(p);
      }
      await this.saveMeta(); await this.schedule();
      this.broadcast();
    } else if (msg.t === 'end' && m.state === 'playing') {
      await this.finish();
    } else if (msg.t === 'reset') {
      m.state = 'lobby'; m.seed = m.startAt = m.endsAt = undefined;
      for (const p of this.players.values()) { Object.assign(p, { score: 0, stats: {}, scoreAt: 0, done: false }); await this.savePlayer(p); }
      await this.saveMeta(); await this.schedule();
      this.broadcast();
    } else if (msg.t === 'kick' && this.players.has(msg.pid)) {
      m.kicked.push(msg.pid);
      this.players.delete(msg.pid);
      await this.ctx.storage.delete('p:' + msg.pid);
      await this.saveMeta();
      for (const s of this.ctx.getWebSockets('pid:' + msg.pid)) {
        this.send(s, { t: 'error', code: 'kicked', message: 'Bạn đã được mời ra khỏi phòng.' });
        try { s.close(4000, 'kicked'); } catch (e) {}
      }
      this.toHosts({ t: 'gone', pid: msg.pid });
    }
  }

  async onPlayer(ws, pid, msg) {
    const p = this.players.get(pid), m = this.meta, now = Date.now();
    if (!p || msg.t !== 'score') return;
    if (m.state !== 'playing' || msg.round !== m.round || now < m.startAt || now > m.endsAt + L.GRACE) return;
    if (p.round !== m.round) { Object.assign(p, { score: 0, stats: {}, scoreAt: 0, done: false, round: m.round }); }
    const why = L.checkScore(msg, p, (now - m.startAt) / 1000);
    if (why) return this.send(ws, { t: 'rejected', reason: why, score: p.score, stats: p.stats });
    if (msg.score > p.score) p.scoreAt = now;
    p.score = msg.score; p.stats = msg.stats; p.done = p.done || !!msg.done;
    await this.savePlayer(p);
    this.toHosts({ t: 'player', player: { ...pub(p), online: true } });
    // mọi người đang online đều xong thì chốt vòng luôn, không đợi hết MAX_ROUND
    if (msg.done && [...this.players.values()].every((x) => (x.done && x.round === m.round) || !this.online(x.pid))) await this.finish();
  }

  async finish() {
    this.meta.state = 'ended';
    await this.saveMeta(); await this.schedule();
    this.broadcast();
  }

  async webSocketClose(ws) {
    const who = ws.deserializeAttachment() || {};
    try { ws.close(); } catch (e) {}
    if (who.role === 'player' && this.players.has(who.pid)) {
      this.toHosts({ t: 'player', player: { ...pub(this.players.get(who.pid)), online: this.online(who.pid) } });
    }
  }
  async webSocketError(ws) { return this.webSocketClose(ws); }

  async alarm() {
    if (!this.meta) return;
    const now = Date.now();
    if (this.meta.state === 'playing' && now >= this.meta.endsAt + L.GRACE) return this.finish();
    if (now - this.meta.touched >= L.ROOM_TTL) {
      for (const ws of this.ctx.getWebSockets()) { try { ws.close(4000, 'expired'); } catch (e) {} }
      this.meta = null; this.players = new Map();
      await this.ctx.storage.deleteAll();
      return;
    }
    await this.schedule();
  }
}
