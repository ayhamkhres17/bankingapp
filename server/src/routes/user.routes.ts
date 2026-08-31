import { Router } from "express";

import { requireAuth } from "../middleware/auth.middleware";
import { getCurrentUser } from "../controllers/user.controller";

const router = Router();

router.get(
  "/me",
  requireAuth,
  getCurrentUser
);

export default router;