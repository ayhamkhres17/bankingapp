import {
  Request,
  Response,
} from "express";

import mongoose from "mongoose";
import { z } from "zod";

import User from "../models/User";
import Transaction from "../models/Transaction";
import { notifyTransfer } from "../realtime/socket";

const transferSchema = z.object({
  recipientEmail: z
    .string()
    .email("Invalid recipient email"),

  amount: z
    .number()
    .int("Amount must be a whole number")
    .positive("Amount must be greater than zero")
    .max(1000000, "Amount is too large"),
});

class TransferError extends Error {
  statusCode: number;

  constructor(
    statusCode: number,
    message: string
  ) {
    super(message);
    this.statusCode = statusCode;
  }
}

export const transferMoney = async (
  req: Request,
  res: Response
): Promise<void> => {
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

    const normalizedRecipientEmail =
      recipientEmail.toLowerCase();

    let senderBalanceAfterTransfer = 0;
    let recipientId = "";

    const transferId =
      new mongoose.Types.ObjectId();

    await mongoose.connection.transaction(
      async (session) => {
        const sender = await User.findById(
          req.userId
        ).session(session);

        if (!sender) {
          throw new TransferError(
            404,
            "Sender not found"
          );
        }

        const recipient = await User.findOne({
          email: normalizedRecipientEmail,
        }).session(session);

        if (!recipient) {
          throw new TransferError(
            404,
            "Recipient not found"
          );
        }

        if (
          sender._id.toString() ===
          recipient._id.toString()
        ) {
          throw new TransferError(
            400,
            "You cannot transfer money to yourself"
          );
        }

        if (!recipient.isVerified) {
          throw new TransferError(
            400,
            "Recipient account is not verified"
          );
        }

        const updatedSender =
          await User.findOneAndUpdate(
            {
              _id: sender._id,
              balance: {
                $gte: amount,
              },
            },
            {
              $inc: {
                balance: -amount,
              },
            },
            {
              returnDocument: "after",
              session,
            }
          );

        if (!updatedSender) {
          throw new TransferError(
            400,
            "Insufficient balance"
          );
        }

        await User.findByIdAndUpdate(
          recipient._id,
          {
            $inc: {
              balance: amount,
            },
          },
          {
            session,
          }
        );

        await Transaction.create(
          [
            {
              userId: sender._id,
              counterpartyEmail:
                recipient.email,
              amount,
              type: "sent",
              transferId,
            },

            {
              userId: recipient._id,
              counterpartyEmail:
                sender.email,
              amount,
              type: "received",
              transferId,
            },
          ],
          {
            session,
            ordered: true,
          }
        );

        senderBalanceAfterTransfer =
          updatedSender.balance;
        recipientId = recipient._id.toString();
      }
    );

    // Notify only after the transaction has committed.
    notifyTransfer(req.userId, transferId.toString(), "sent");
    notifyTransfer(recipientId, transferId.toString(), "received");

    res.status(200).json({
      message: "Transfer completed successfully",

      transfer: {
        transferId,
        recipientEmail:
          normalizedRecipientEmail,
        amount,
        balance:
          senderBalanceAfterTransfer,
      },
    });
  } catch (error) {
    if (error instanceof TransferError) {
      res.status(error.statusCode).json({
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

export const getTransactions = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    if (!req.userId) {
      res.status(401).json({
        message: "Authentication required",
      });

      return;
    }

    const transactions =
      await Transaction.find({
        userId: req.userId,
      })
        .sort({
          createdAt: -1,
        })
        .limit(20);

    const formattedTransactions =
      transactions.map((transaction) => ({
        id: transaction._id,

        transferId:
          transaction.transferId,

        counterpartyEmail:
          transaction.counterpartyEmail,

        amount:
          transaction.type === "sent"
            ? -transaction.amount
            : transaction.amount,

        type: transaction.type,

        createdAt:
          transaction.createdAt,
      }));

    res.status(200).json({
      transactions:
        formattedTransactions,
    });
  } catch (error) {
    console.error(
      "Get transactions error:",
      error
    );

    res.status(500).json({
      message: "Internal server error",
    });
  }
};