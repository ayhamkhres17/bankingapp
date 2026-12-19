import { Router } from "express";
import { makeTransferHandler, makeHistoryHandler } from "../controllers/transaction.controller";
import { requireAuth } from "../middleware/auth.middleware";
import { mongoTransferStore, mongoHistoryReader } from "../repositories/mongoTransfer";
import { createTransferService } from "../services/transfer.service";
import { notifyTransfer } from "../realtime/socket";

const router = Router();
const transfer = createTransferService(mongoTransferStore, notifyTransfer);

router.post("/transfers", requireAuth, makeTransferHandler(transfer));
router.get("/transactions", requireAuth, makeHistoryHandler(mongoHistoryReader));

export default router;
