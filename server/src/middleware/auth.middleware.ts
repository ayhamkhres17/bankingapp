import type { RequestHandler } from "express";
import { origins, readToken } from "../utils/jwt";
import { sessions } from "../repositories/sessions";

export const protectWrites: RequestHandler = (req, res, next) => {
  if (!["GET", "HEAD", "OPTIONS"].includes(req.method)) {
    const origin = req.get("Origin");
    if ((origin && !origins.includes(origin)) || req.get("X-NovaBank") !== "1") {
      res.status(403).json({ message: "Request origin or header rejected" });
      return;
    }
  }
  next();
};

export const requireAuth: RequestHandler = async (req, res, next) => {
  res.set("Cache-Control", "no-store");
  try {
    const claims = readToken(req.headers.cookie, "access");
    if (!claims || !await sessions.active(claims.sid)) {
      res.status(401).json({ message: "Authentication required", code: "ACCESS_REQUIRED" });
      return;
    }
    req.userId = claims.userId;
  } catch {
    res.status(503).json({ message: "Session store unavailable" });
    return;
  }
  next();
};
