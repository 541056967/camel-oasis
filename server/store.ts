import {
  mkdirSync,
  readFileSync,
  writeFileSync,
  renameSync,
  rmSync,
  readdirSync,
  statSync,
} from "node:fs";
import { join } from "node:path";
import { createPool, type RowDataPacket } from "mysql2/promise";
import type { Game, Action } from "../src/rules/index";
import type { Profile, HistoryEntry } from "../src/players";
export type Seat = Profile & {
  identity?: string;
  token: string;
  ready: boolean;
  connection?: string;
  until: number;
};
export type Room = {
  target?: number;
  level?: number;
  fast?: boolean;
  code: string;
  rev: number;
  seats: Seat[];
  history: HistoryEntry[];
  game?: Game;
  deadline?: number;
  action?: Action;
  expires: number;
};
export interface Store {
  edit(
    code: string,
    change: (room: Room | undefined) => Room | undefined,
  ): Promise<Room | undefined>;
  close(): Promise<void>;
}
export function memoryStore(): Store {
  const rooms = new Map<string, Room>();
  const sweep = setInterval(() => {
    for (const [code, r] of rooms)
      if (r.expires < Date.now()) rooms.delete(code);
  }, 600000).unref();
  return {
    async edit(code, change) {
      const old = rooms.get(code);
      const next = change(
        old && old.expires > Date.now() ? structuredClone(old) : undefined,
      );
      if (next) rooms.set(code, next);
      else rooms.delete(code);
      return next;
    },
    async close() {
      clearInterval(sweep);
      rooms.clear();
    },
  };
}
// Single-process development only. Atomic replacement keeps a complete last snapshot.
export function localStore(directory: string): Store {
  mkdirSync(directory, { recursive: true, mode: 0o700 });
  const sweep = setInterval(() => {
    try {
      for (const name of readdirSync(directory))
        if (/^\d{6}\.json$/.test(name)) {
          const file = join(directory, name);
          if (statSync(file).mtimeMs < Date.now() - 86400000)
            rmSync(file, { force: true });
        }
    } catch {
      console.warn("本地过期房间清理失败");
    }
  }, 600000).unref();
  return {
    async edit(code, change) {
      const path = join(directory, code + ".json");
      let raw: string | undefined;
      try {
        raw = readFileSync(path, "utf8");
      } catch (e) {
        if ((e as NodeJS.ErrnoException).code !== "ENOENT") throw e;
      }
      const old: Room | undefined = raw ? JSON.parse(raw) : undefined;
      const next = change(old && old.expires > Date.now() ? old : undefined);
      if (!next) {
        if (raw) rmSync(path, { force: true });
      } else {
        const text = JSON.stringify(next);
        if (raw !== text) {
          writeFileSync(path + ".tmp", text, { mode: 0o600 });
          renameSync(path + ".tmp", path);
        }
      }
      return next;
    },
    async close() {
      clearInterval(sweep);
    },
  };
}
export function roomDatabaseUrl(env: NodeJS.ProcessEnv): string | undefined {
  if (env.ROOM_DATABASE_URL) return env.ROOM_DATABASE_URL;
  const { MYSQL_ADDRESS, MYSQL_USERNAME, MYSQL_PASSWORD, MYSQL_DATABASE } = env;
  if (
    ![MYSQL_ADDRESS, MYSQL_USERNAME, MYSQL_PASSWORD, MYSQL_DATABASE].some(
      Boolean,
    )
  )
    return;
  if (!MYSQL_ADDRESS || !MYSQL_USERNAME || !MYSQL_PASSWORD || !MYSQL_DATABASE)
    throw Error(
      "请完整配置 MYSQL_ADDRESS、MYSQL_USERNAME、MYSQL_PASSWORD 和 MYSQL_DATABASE",
    );
  return (
    "mysql://" +
    encodeURIComponent(MYSQL_USERNAME) +
    ":" +
    encodeURIComponent(MYSQL_PASSWORD) +
    "@" +
    MYSQL_ADDRESS +
    "/" +
    encodeURIComponent(MYSQL_DATABASE)
  );
}
export async function mysqlStore(connectionString: string): Promise<Store> {
  const url = new URL(connectionString);
  if (url.protocol !== "mysql:" || !url.hostname || url.pathname.length < 2)
    throw Error("ROOM_DATABASE_URL 需要包含 MySQL 主机和数据库名");
  const pool = createPool({
    host: url.hostname,
    port: Number(url.port || 3306),
    database: decodeURIComponent(url.pathname.slice(1)),
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    charset: "utf8mb4",
    ssl:
      url.searchParams.get("ssl") === "true"
        ? { rejectUnauthorized: true }
        : undefined,
    connectTimeout: 5000,
    connectionLimit: 8,
  });
  try {
    await pool.query(`CREATE TABLE IF NOT EXISTS camel_rooms (
      code CHAR(6) CHARACTER SET ascii PRIMARY KEY,
      state JSON NULL,
      expires BIGINT NOT NULL,
      INDEX camel_rooms_expires (expires)
    ) ENGINE=InnoDB`);
  } catch (err) {
    await pool.end();
    throw err;
  }
  const cleanup = setInterval(() => {
    void pool
      .execute("DELETE FROM camel_rooms WHERE expires < ? LIMIT 1000", [
        Date.now(),
      ])
      .catch(() => console.warn("过期房间清理失败"));
  }, 600000).unref();
  return {
    async edit(code, change) {
      const db = await pool.getConnection();
      try {
        await db.beginTransaction();
        // Reserve even a previously unseen code. Concurrent creators serialize on its primary key.
        await db.execute(
          "INSERT INTO camel_rooms (code,state,expires) VALUES (?,NULL,0) ON DUPLICATE KEY UPDATE code=code",
          [code],
        );
        const [rows] = await db.execute<RowDataPacket[]>(
          "SELECT state FROM camel_rooms WHERE code=? FOR UPDATE",
          [code],
        );
        const value = rows[0].state;
        const old: Room | undefined =
          typeof value === "string" ? JSON.parse(value) : (value ?? undefined);
        const prior = old && JSON.stringify(old);
        const next = change(old && old.expires > Date.now() ? old : undefined);
        if (next) {
          const json = JSON.stringify(next);
          if (json !== prior)
            await db.execute(
              "UPDATE camel_rooms SET state=?, expires=? WHERE code=?",
              [json, next.expires, code],
            );
        } else await db.execute("DELETE FROM camel_rooms WHERE code=?", [code]);
        await db.commit();
        return next;
      } catch (err) {
        await db.rollback();
        throw err;
      } finally {
        db.release();
      }
    },
    async close() {
      clearInterval(cleanup);
      await pool.end();
    },
  };
}
