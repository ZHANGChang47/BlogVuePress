import { DurableObject } from "cloudflare:workers";

const SITE_ORIGIN = "https://zhangchang47.github.io";
const BASE_PATH = "/BlogVuePress/";
const DAY_MS = 86_400_000;

function chinaDay(ts) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(ts));
  const part = (type) => parts.find((p) => p.type === type).value;
  return `${part("year")}-${part("month")}-${part("day")}`;
}

function normalizePath(raw) {
  if (typeof raw !== "string" || raw.length > 300) return null;
  let url;
  try {
    url = new URL(raw, SITE_ORIGIN);
  } catch {
    return null;
  }
  if (url.origin !== SITE_ORIGIN) return null;
  let path = url.pathname;
  if (!path.startsWith(BASE_PATH) || path.includes("..")) return null;
  path = path.replace(/\/+$/, "") + "/";
  return path.length <= 240 ? path : null;
}

function isValidUid(uid) {
  return typeof uid === "string" && /^[A-Za-z0-9_-]{16,64}$/.test(uid);
}

function isAllowedOrigin(origin, env) {
  if (!origin) return false;
  const extra = (env.ALLOWED_ORIGINS || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  return (
    origin === SITE_ORIGIN ||
    origin === "http://localhost:4321" ||
    origin === "http://127.0.0.1:4321" ||
    extra.includes(origin)
  );
}

function corsHeaders(origin) {
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    Vary: "Origin",
    "Cache-Control": "no-store",
  };
}

function json(body, status = 200, headers = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...headers,
    },
  });
}

export class ViewCounter extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(`
      CREATE TABLE IF NOT EXISTS pages (
        path  TEXT PRIMARY KEY,
        pv    INTEGER NOT NULL DEFAULT 0,
        today INTEGER NOT NULL DEFAULT 0,
        day   TEXT NOT NULL
      );
    `);
    this.sql.exec(`
      CREATE TABLE IF NOT EXISTS visitors (
        uid  TEXT PRIMARY KEY,
        seen INTEGER NOT NULL
      );
    `);
  }

  async count(path, uid, now) {
    const sql = this.sql;
    const day = chinaDay(now);

    sql.exec("UPDATE pages SET today = 0, day = ? WHERE day != ?", day, day);

    const existing = sql
      .exec("SELECT pv FROM pages WHERE path = ?", path)
      .toArray()[0];
    if (!existing) {
      sql.exec(
        "INSERT INTO pages (path, pv, today, day) VALUES (?, 0, 0, ?)",
        path,
        day,
      );
    }
    sql.exec(
      "UPDATE pages SET pv = pv + 1, today = today + 1 WHERE path = ?",
      path,
    );

    const seen = sql
      .exec(
        "SELECT seen FROM visitors WHERE uid = ? AND seen > ?",
        uid,
        now - DAY_MS,
      )
      .toArray()[0];
    if (!seen) {
      sql.exec(
        `INSERT INTO visitors (uid, seen) VALUES (?, ?)
         ON CONFLICT(uid) DO UPDATE SET seen = excluded.seen`,
        uid,
        now,
      );
    }
    if (now % 97 < 3) {
      sql.exec("DELETE FROM visitors WHERE seen < ?", now - DAY_MS);
    }

    const page = sql
      .exec("SELECT pv, today FROM pages WHERE path = ?", path)
      .toArray()[0];
    const site = sql
      .exec(
        "SELECT COALESCE(SUM(pv), 0) AS pv, COALESCE(SUM(today), 0) AS today FROM pages",
      )
      .toArray()[0];
    const uv = sql
      .exec("SELECT COUNT(*) AS uv FROM visitors WHERE seen > ?", now - DAY_MS)
      .toArray()[0].uv;

    return {
      page: { pv: Number(page.pv), today: Number(page.today) },
      site: {
        pv: Number(site.pv),
        today: Number(site.today),
        uv: Number(uv),
      },
    };
  }
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    if (!isAllowedOrigin(origin, env)) {
      return json({ error: "origin_not_allowed" }, 403);
    }
    const headers = corsHeaders(origin);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers });
    }
    if (request.method === "GET") {
      return json({ ok: true, service: "blog-view-counter" }, 200, headers);
    }
    if (request.method !== "POST") {
      return json({ error: "method_not_allowed" }, 405, headers);
    }

    let input;
    try {
      input = await request.json();
    } catch {
      return json({ error: "invalid_json" }, 400, headers);
    }

    const path = normalizePath(input.path);
    if (!path || !isValidUid(input.uid)) {
      return json({ error: "invalid_payload" }, 400, headers);
    }

    const id = env.VIEW_COUNTER.idFromName("global");
    const stub = env.VIEW_COUNTER.get(id);
    const data = await stub.count(path, input.uid, Date.now());

    return json({ ok: true, path, ...data }, 200, headers);
  },
};
