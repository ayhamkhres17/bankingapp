import mongoose, {
  Document,
  Schema,
} from "mongoose";

export interface ITransaction extends Document {
  userId: mongoose.Types.ObjectId;
  counterpartyEmail: string;
  amount: number;
  type: "sent" | "received";
  transferId: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const transactionSchema = new Schema<ITransaction>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    counterpartyEmail: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },

    amount: {
      type: Number,
      required: true,
      min: 1,
    },

    type: {
      type: String,
      enum: ["sent", "received"],
      required: true,
    },

    transferId: {
      type: Schema.Types.ObjectId,
      required: true,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

const Transaction =
  mongoose.model<ITransaction>(
    "Transaction",
    transactionSchema
  );

export default Transaction;