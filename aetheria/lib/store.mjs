import pg from 'pg';
import { readFile } from 'node:fs/promises';
import { createHash, randomBytes, randomUUID, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { freshPlayer, readSave, SAVE_KEY, maxHp, maxMp } from '../dist/src/engine.js';

const scrypt = promisify(scryptCallback);
export const tokenHash = token => createHash('sha256').update(token).digest('hex');
export const newToken = () => randomBytes(32).toString('hex');
export class PublicError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
export function credentials(username, password) {
  if (typeof username !== 'string' || !/^[a-zA-Z0-9_]{3,24}$/.test(username)) throw new PublicError(400, 'Tên tài khoản gồm 3–24 chữ, số hoặc dấu gạch dưới.');
  if (typeof password !== 'string' || password.length < 10 || Buffer.byteLength(password) > 128) throw new PublicError(400, 'Mật khẩu cần ít nhất 10 ký tự và tối đa 128 byte.');
  return username.toLowerCase();
}
export function restoreCharacter(data) {
  // Accept only known fields and valid world positions, never prototype properties.
  const p = readSave({getItem: key => key === SAVE_KEY ? JSON.stringify({version:1, player:data}) : null});
  if (Number.isFinite(data?.hp)) p.hp = Math.max(1, Math.min(maxHp(p), data.hp));
  if (Number.isFinite(data?.mp)) p.mp = Math.max(0, Math.min(maxMp(p), data.mp));
  p.facing = data?.facing === -1 ? -1 : 1;
  return p;
}
export function inventoryOf(player) {
  return Object.fromEntries(['weapons','weapon','pets','pet','potions','mpPotions','armor','horse','mounted','companion','healer'].filter(key => Object.hasOwn(player,key)).map(key => [key,player[key]]));
}
export class PostgresStore {
  constructor(pool) { this.pool = pool; this.persistent = true; }
  async init() {
    // A runtime role only needs DML privileges once the owner applied the schema.
    try { await this.pool.query('SELECT a.id, a.character, a.revision, a.session_hash, i.items FROM aetheria.accounts a LEFT JOIN aetheria.account_inventory i ON i.account_id=a.id LIMIT 0'); }
    catch (error) {
      if (!['42P01', '3F000'].includes(error.code)) throw error;
      await this.pool.query(await readFile(new URL('../db/schema.sql', import.meta.url), 'utf8'));
    }
  }
  async register(username, password) {
    username = credentials(username, password);
    const salt = randomBytes(16).toString('hex');
    const derived = await scrypt(password, salt, 64);
    const p = freshPlayer(); p.name = username;
    try {
      const result = await this.pool.query('WITH created AS (INSERT INTO aetheria.accounts (id, username, password_hash, character) VALUES ($1,$2,$3,$4) RETURNING *), inventory AS (INSERT INTO aetheria.account_inventory(account_id,items) SELECT id,$5::jsonb FROM created) SELECT * FROM created',
        [randomUUID(), username, `${salt}:${derived.toString('hex')}`, JSON.stringify(p), JSON.stringify(inventoryOf(p))]);
      return result.rows[0];
    } catch (error) {
      if (error.code === '23505') throw new PublicError(409, 'Tên tài khoản đã được sử dụng.');
      throw error;
    }
  }
  async login(username, password) {
    username = credentials(username, password);
    const result = await this.pool.query(`SELECT a.*, a.character || COALESCE(i.items, '{}'::jsonb) AS character FROM aetheria.accounts a LEFT JOIN aetheria.account_inventory i ON i.account_id=a.id WHERE a.username=$1`, [username]);
    const account = result.rows[0];
    const [salt, encoded] = (account?.password_hash || `${'0'.repeat(32)}:${'0'.repeat(128)}`).split(':');
    const derived = await scrypt(password, salt, 64);
    const expected = Buffer.from(encoded, 'hex');
    if (!account || expected.length !== derived.length || !timingSafeEqual(expected, derived)) throw new PublicError(401, 'Sai tài khoản hoặc mật khẩu.');
    return account;
  }
  async changePassword(username,currentPassword,newPassword,token) {
    credentials(username,newPassword);
    const account=await this.login(username,currentPassword);
    const salt=randomBytes(16).toString('hex');
    const derived=await scrypt(newPassword,salt,64);
    const result=await this.pool.query('UPDATE aetheria.accounts SET password_hash=$2, updated_at=NOW() WHERE id=$1 AND password_hash=$3 AND session_hash=$4 RETURNING id',
      [account.id,`${salt}:${derived.toString('hex')}`,account.password_hash,tokenHash(token)]);
    if(!result.rows.length) throw new PublicError(409,'Phiên đăng nhập đã thay đổi. Vui lòng đăng nhập lại.');
  }
  async issueSession(accountId, token) {
    await this.pool.query("UPDATE aetheria.accounts SET session_hash=$2, session_expires=NOW()+INTERVAL '7 days' WHERE id=$1", [accountId, tokenHash(token)]);
  }
  async getSession(token) {
    const result = await this.pool.query(`SELECT a.*, a.character || COALESCE(i.items, '{}'::jsonb) AS character FROM aetheria.accounts a LEFT JOIN aetheria.account_inventory i ON i.account_id=a.id WHERE a.session_hash=$1 AND a.session_expires>NOW()`, [tokenHash(token)]);
    return result.rows[0] || null;
  }
  async revokeSession(token) { await this.pool.query('UPDATE aetheria.accounts SET session_hash=NULL, session_expires=NULL WHERE session_hash=$1', [tokenHash(token)]); }
  async saveCharacter(id, player, revision) {
    const result = await this.pool.query('WITH saved AS (UPDATE aetheria.accounts SET character=$2, revision=revision+1, updated_at=NOW() WHERE id=$1 AND revision=$3 RETURNING id,revision), inventory AS (INSERT INTO aetheria.account_inventory(account_id,items) SELECT id,$4::jsonb FROM saved ON CONFLICT(account_id) DO UPDATE SET items=EXCLUDED.items,updated_at=NOW()) SELECT revision FROM saved', [id, JSON.stringify(player), revision, JSON.stringify(inventoryOf(player))]);
    if (!result.rows.length) throw new PublicError(409, 'Nhân vật đang được mở trên máy chủ khác. Vui lòng đăng nhập lại.');
    return result.rows[0].revision;
  }
  async listFriends(accountId) {
    const result = await this.pool.query(
      `SELECT f.status, f.requester_id, a.id, a.username
       FROM aetheria.friendships f
       JOIN aetheria.accounts a ON a.id = CASE WHEN f.user_a = $1 THEN f.user_b ELSE f.user_a END
       WHERE f.user_a = $1 OR f.user_b = $1
       ORDER BY a.username ASC`,
      [accountId]
    );
    const friends = [], incoming = [], outgoing = [];
    for (const row of result.rows) {
      const entry = { id: row.id, username: row.username };
      if (row.status === 'accepted') friends.push(entry);
      else if (row.requester_id === accountId) outgoing.push(entry);
      else incoming.push(entry);
    }
    return { friends, incoming, outgoing };
  }
  async sendFriendRequest(accountId, username) {
    const clean = String(username || '').trim();
    if (!/^[A-Za-z0-9_]{3,24}$/.test(clean)) throw new PublicError(400, 'Tên tài khoản cần 3-24 ký tự (chữ, số, _).');
    const target = await this.pool.query('SELECT id, username FROM aetheria.accounts WHERE LOWER(username)=LOWER($1)', [clean]);
    if (!target.rows.length) throw new PublicError(404, 'Không tìm thấy tài khoản.');
    const other = target.rows[0];
    if (other.id === accountId) throw new PublicError(400, 'Không thể tự kết bạn với chính mình.');
    const [a, b] = accountId < other.id ? [accountId, other.id] : [other.id, accountId];
    const existing = await this.pool.query('SELECT status, requester_id FROM aetheria.friendships WHERE user_a=$1 AND user_b=$2', [a, b]);
    if (existing.rows.length) {
      const row = existing.rows[0];
      if (row.status === 'accepted') throw new PublicError(409, 'Hai bạn đã là bạn bè.');
      if (row.requester_id === accountId) throw new PublicError(409, 'Đã gửi lời mời kết bạn rồi.');
      await this.pool.query("UPDATE aetheria.friendships SET status='accepted' WHERE user_a=$1 AND user_b=$2", [a, b]);
      return { id: other.id, username: other.username, status: 'accepted' };
    }
    await this.pool.query("INSERT INTO aetheria.friendships (user_a, user_b, requester_id, status) VALUES ($1, $2, $3, 'pending')", [a, b, accountId]);
    return { id: other.id, username: other.username, status: 'pending' };
  }
  async respondFriendRequest(accountId, targetId, accept) {
    if (typeof targetId !== 'string' || !targetId) throw new PublicError(400, 'Tài khoản không hợp lệ.');
    const [a, b] = accountId < targetId ? [accountId, targetId] : [targetId, accountId];
    if (accept) {
      const res = await this.pool.query("UPDATE aetheria.friendships SET status='accepted' WHERE user_a=$1 AND user_b=$2 AND status='pending' AND requester_id<>$3 RETURNING user_a", [a, b, accountId]);
      if (!res.rows.length) throw new PublicError(404, 'Không tìm thấy lời mời kết bạn.');
    } else {
      await this.pool.query('DELETE FROM aetheria.friendships WHERE user_a=$1 AND user_b=$2', [a, b]);
    }
  }
  async removeFriend(accountId, targetId) {
    if (typeof targetId !== 'string' || !targetId) throw new PublicError(400, 'Tài khoản không hợp lệ.');
    const [a, b] = accountId < targetId ? [accountId, targetId] : [targetId, accountId];
    await this.pool.query('DELETE FROM aetheria.friendships WHERE user_a=$1 AND user_b=$2', [a, b]);
  }
  async health() { await this.pool.query('SELECT 1'); }
  async close() { await this.pool.end(); }
}
export async function createStore(env = process.env) {
  if (!env.DATABASE_URL) {
    if (env.NODE_ENV === 'production' || env.REQUIRE_DATABASE === 'true') throw new Error('DATABASE_URL is required');
    return { persistent:false, async init() {}, async close() {}, async health() {} };
  }
  const pool = new pg.Pool({connectionString:env.DATABASE_URL, max:5, connectionTimeoutMillis:10000, idleTimeoutMillis:30000, query_timeout:10000});
  // Never log error messages that might contain a connection string or password.
  pool.on('error', () => console.error('Database connection interrupted.'));
  const store = new PostgresStore(pool);
  try { await store.init(); return store; } catch (error) { await pool.end(); throw error; }
}
