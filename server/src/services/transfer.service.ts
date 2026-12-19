export const maxTransferAmount = 1_000_000;

type Account = { id: string; email: string; isVerified: boolean };
type Direction = "sent" | "received";
type Entry = { userId: string; counterpartyEmail: string; amount: number; type: Direction };

export interface TransferTransaction {
  senderById(id: string): Promise<Account | null>;
  recipientByEmail(email: string): Promise<Account | null>;
  /** Atomic conditional debit. Return the new balance, or null if rejected. */
  debitIfSufficient(id: string, amount: number): Promise<number | null>;
  /** Reject if the account cannot be credited. */
  credit(id: string, amount: number): Promise<void>;
  record(entries: [Entry, Entry]): Promise<string>;
}

// The callback may run again on conflict. Resolve only after commit,
// roll back all changes on failure and never emit events inside it.
export interface TransferStore {
  run<T>(work: (tx: TransferTransaction) => Promise<T>): Promise<T>;
}

export interface HistoryReader {
  recent(userId: string, limit: number): Promise<Array<Omit<Entry, "userId"> & {
    id: string; transferId: string; createdAt: Date;
  }>>;
}

type Notify = (userId: string, transferId: string, type: Direction) => void;

export class TransferError extends Error {
  constructor(message: string, readonly kind: "missing" | "invalid" = "invalid") {
    super(message);
  }
}

export function createTransferService(store: TransferStore, notify: Notify) {
  return async (senderId: string, email: string, amount: number) => {
    if (!Number.isInteger(amount) || amount <= 0 || amount > maxTransferAmount) {
      throw new TransferError("Invalid transfer amount");
    }
    const recipientEmail = email.toLowerCase();
    const { transferId, recipientId, balance } = await store.run(async tx => {
      const sender = await tx.senderById(senderId);
      if (!sender) throw new TransferError("Sender not found", "missing");
      const recipient = await tx.recipientByEmail(recipientEmail);
      if (!recipient) throw new TransferError("Recipient not found", "missing");
      if (sender.id === recipient.id) throw new TransferError("You cannot transfer money to yourself");
      if (!recipient.isVerified) throw new TransferError("Recipient account is not verified");

      const balance = await tx.debitIfSufficient(sender.id, amount);
      if (balance === null) throw new TransferError("Insufficient balance");
      await tx.credit(recipient.id, amount);
      const transferId = await tx.record([
        { userId: sender.id, counterpartyEmail: recipient.email, amount, type: "sent" },
        { userId: recipient.id, counterpartyEmail: sender.email, amount, type: "received" },
      ]);
      return { transferId, recipientId: recipient.id, balance };
    });

    // A delivery failure cannot undo a committed transfer.
    for (const [id, type] of [[senderId, "sent"], [recipientId, "received"]] as const) {
      try {
        notify(id, transferId, type);
      } catch (error) {
        console.error("Transfer notification failed", error);
      }
    }
    return { transferId, recipientEmail, amount, balance };
  };
}
