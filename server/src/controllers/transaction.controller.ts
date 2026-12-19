import { Request, Response } from "express";
import { z } from "zod";
import {
  TransferError, maxTransferAmount, type HistoryReader, type createTransferService,
} from "../services/transfer.service";

const transferSchema = z.object({
  recipientEmail: z
    .string()
    .email("Invalid recipient email"),

  amount: z
    .number()
    .int("Amount must be a whole number")
    .positive("Amount must be greater than zero")
    .max(maxTransferAmount, "Amount is too large"),
});

export const makeTransferHandler = (transfer: ReturnType<typeof createTransferService>) =>
  async (req: Request, res: Response): Promise<void> => {
    try {
      if (!req.userId) {
        res.status(401).json({
          message: "Authentication required",
        });

        return;
      }

      const validationResult =
        transferSchema.safeParse(req.body);

      if (!validationResult.success) {
        res.status(400).json({
          message: "Validation failed",
          errors:
            validationResult.error.flatten().fieldErrors,
        });

        return;
      }

      const {
        recipientEmail,
        amount,
      } = validationResult.data;

      const receipt = await transfer(req.userId, recipientEmail, amount);
      res.status(200).json({
        message: "Transfer completed successfully",
        transfer: receipt,
      });
    } catch (error) {
      if (error instanceof TransferError) {
        res.status(error.kind === "missing" ? 404 : 400).json({
          message: error.message,
        });

        return;
      }

      console.error("Transfer error:", error);

      res.status(500).json({
        message: "Internal server error",
      });
    }
  };

export const makeHistoryHandler = (history: HistoryReader) =>
  async (req: Request, res: Response): Promise<void> => {
    if (!req.userId) {
      res.status(401).json({ message: "Authentication required" });
      return;
    }
    try {
      const rows = await history.recent(req.userId, 20);
      res.status(200).json({
        transactions: rows.map(row => ({
          ...row,
          amount: row.type === "sent" ? -row.amount : row.amount,
        })),
      });
    } catch (error) {
      console.error("Get transactions error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  };
