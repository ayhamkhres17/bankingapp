import { Router } from "express";

import {
  register,
  verifyEmail,
  login,
} from "../controllers/auth.controller";

import { clearSession, readToken, renew } from "../utils/jwt";
import { sessions } from "../repositories/sessions";
import { requireAuth } from "../middleware/auth.middleware";
import { disconnectSession } from "../realtime/socket";
const router = Router();

router.post("/register", register);

router.post("/verify", verifyEmail);

router.post("/login", login);

router.get("/session", requireAuth, (_req, res) => { res.sendStatus(204); });

router.post("/refresh", async (req, res) => {
  try {
    if (!await renew(req.headers.cookie, res)) {
      clearSession(res);
      res.status(401).json({ message: "Sign in again" });
      return;
    }
    res.sendStatus(204);
  } catch {
    res.status(503).json({ message: "Could not renew session" });
  }
});

router.post("/logout", async (req, res) => {
  try {
    const ids = new Set(["access", "refresh"].map(kind =>
      readToken(req.headers.cookie, kind as "access" | "refresh")?.sid));
    for (const id of ids) {
      if (!id) continue;
      await sessions.revoke(id);
      disconnectSession(id);
    }
    clearSession(res);
    res.sendStatus(204);
  } catch {
    res.status(503).json({ message: "Could not revoke session" });
  }
});

export default router;
