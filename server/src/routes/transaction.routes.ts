import { Router } from "express";

import {
  transferMoney,
  getTransactions,
} from "../controllers/transaction.controller";

import { requireAuth } from "../middleware/auth.middleware";

const router = Router();

router.post(
  "/transfers",
  requireAuth,
  transferMoney
);

router.get(
  "/transactions",
  requireAuth,
  getTransactions
);

export default router;