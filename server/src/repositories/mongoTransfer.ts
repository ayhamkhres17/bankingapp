import mongoose from "mongoose";
import User from "../models/User";
import Transaction from "../models/Transaction";
import type { TransferStore, HistoryReader } from "../services/transfer.service";

function account(user: { _id: unknown; email: string; isVerified: boolean } | null) {
  return user && { id: String(user._id), email: user.email, isVerified: user.isVerified };
}

export const mongoTransferStore: TransferStore = {
  run(work) {
    const transferId = new mongoose.Types.ObjectId();
    return mongoose.connection.transaction(async session => work({
      async senderById(id) {
        return account(await User.findById(id).session(session));
      },
      async recipientByEmail(email) {
        return account(await User.findOne({ email }).session(session));
      },
      async debitIfSufficient(id, amount) {
        const updated = await User.findOneAndUpdate(
          { _id: id, balance: { $gte: amount } },
          { $inc: { balance: -amount } },
          { returnDocument: "after", session }
        );
        return updated?.balance ?? null;
      },
      async credit(id, amount) {
        const credited = await User.findByIdAndUpdate(id, { $inc: { balance: amount } }, { session });
        if (!credited) throw new Error("Credit failed");
      },
      async record(entries) {
        await Transaction.create(
          entries.map(entry => ({ ...entry, userId: new mongoose.Types.ObjectId(entry.userId), transferId })),
          { session, ordered: true }
        );
        return transferId.toString();
      },
    }));
  },
};

export const mongoHistoryReader: HistoryReader = {
  async recent(userId, limit) {
    const rows = await Transaction.find({ userId }).sort({ createdAt: -1 }).limit(limit);
    return rows.map(row => ({
      id: String(row._id),
      transferId: String(row.transferId),
      counterpartyEmail: row.counterpartyEmail,
      amount: row.amount,
      type: row.type,
      createdAt: row.createdAt,
    }));
  },
};
