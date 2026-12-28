import { randomUUID } from "node:crypto";
import type { CookieOptions, Response } from "express";
import jwt from "jsonwebtoken";
import { sessions } from "../repositories/sessions";

export const origins = (process.env.CLIENT_ORIGIN || "http://localhost:5173")
  .split(",").map(value => value.trim()).filter(Boolean);
const secure = process.env.NODE_ENV === "production" || process.env.COOKIE_SECURE === "true";
const crossSite = process.env.COOKIE_CROSS_SITE === "true";
if (crossSite && !secure) throw new Error("Cross-site cookies require HTTPS");
const options: CookieOptions = { httpOnly: true, secure, sameSite: crossSite ? "none" : "lax" };
const access = { ...options, path: "/" };
const refresh = { ...options, path: "/api/auth" };
const now = () => Math.floor(Date.now() / 1000);
const lifetime = 7 * 86400;

type Identity = { userId: string; sid: string };
type Kind = "access" | "refresh";
function secret() {
  if (!process.env.JWT_SECRET) throw new Error("JWT_SECRET is required");
  return process.env.JWT_SECRET;
}

export function readToken(header: string | undefined, kind: Kind) {
  const raw = header?.split(";").map(s => s.trim()).find(s => s.startsWith("nb_" + kind + "="));
  if (!raw) return null;
  const key = secret();
  try {
    const data = jwt.verify(raw.slice(raw.indexOf("=") + 1), key,
      { algorithms: ["HS256"], issuer: "novabank", audience: kind });
    if (typeof data === "string" || typeof data.exp !== "number" ||
        typeof data.userId !== "string" || typeof data.sid !== "string" ||
        typeof data.jti !== "string") return null;
    return { userId: data.userId, sid: data.sid, jti: data.jti, exp: data.exp };
  } catch { return null; }
}

function issue(res: Response, identity: Identity, version: string, expires: number) {
  const { userId, sid } = identity;
  const ttl = expires - now();
  if (ttl <= 0) throw new Error("Session expired");
  function sign(audience: Kind, jwtid: string, exp: number) {
    return jwt.sign({ userId, sid, exp }, secret(), { algorithm: "HS256", issuer: "novabank", audience, jwtid });
  }
  const short = Math.min(expires, now() + 600);
  res.set("Cache-Control", "no-store");
  res.cookie("nb_access", sign("access", randomUUID(), short), { ...access, maxAge: Math.min(ttl, 600) * 1000 });
  res.cookie("nb_refresh", sign("refresh", version, expires), { ...refresh, maxAge: ttl * 1000 });
}

export async function startSession(res: Response, userId: string) {
  const sid = randomUUID(), version = randomUUID(), expires = now() + lifetime;
  await sessions.create(sid, version, expires);
  issue(res, { userId, sid }, version, expires);
}

export async function renew(header: string | undefined, res: Response) {
  const old = readToken(header, "refresh");
  if (!old) return false;
  const next = randomUUID();
  if (!await sessions.rotate(old.sid, old.jti, next)) {
    // Reuse of a signed stale token invalidates this login, including its access JWTs.
    await sessions.revoke(old.sid);
    return false;
  }
  issue(res, old, next, old.exp);
  return true;
}

export function clearSession(res: Response) {
  res.clearCookie("nb_access", access);
  res.clearCookie("nb_refresh", refresh);
}
