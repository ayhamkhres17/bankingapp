import { Router } from "express";
import { createHmac } from "node:crypto";
import mongoose from "mongoose";
import Transaction from "../models/Transaction";
import { requireAuth } from "../middleware/auth.middleware";

const router = Router();
router.get("/transfers/:id/video", requireAuth, async (req, res) => {
  if (typeof req.params.id !== "string" || !mongoose.isValidObjectId(req.params.id)) {
    res.status(400).json({ message: "Invalid transfer" }); return;
  }
  const transaction = await Transaction.exists({ transferId: req.params.id, userId: req.userId });
  if (!transaction) { res.status(404).json({ message: "Transfer not found" }); return; }
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("JWT secret missing");
  const room = createHmac("sha256", secret).update("video:" + req.params.id).digest("hex");
  res.json({ url: `https://meet.jit.si/NovaBank-${room}` });
});
export default router;
