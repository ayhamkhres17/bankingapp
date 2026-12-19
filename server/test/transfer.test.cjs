const { createTransferService } = require("../dist/services/transfer.service");
const { makeHistoryHandler } = require("../dist/controllers/transaction.controller");

afterEach(() => jest.restoreAllMocks());

function setup() {
  const sender = { id: "a", email: "a@example.com", isVerified: true };
  const recipient = { id: "b", email: "b@example.com", isVerified: true };
  const tx = {
    senderById: jest.fn().mockResolvedValue(sender),
    recipientByEmail: jest.fn().mockResolvedValue(recipient),
    debitIfSufficient: jest.fn().mockResolvedValue(0),
    credit: jest.fn(),
    record: jest.fn().mockResolvedValue("transfer-1"),
  };
  const store = { run: jest.fn(work => work(tx)) };
  const notify = jest.fn();
  const send = createTransferService(store, notify);
  return { tx, store, notify, transfer: () => send("a", "B@example.com", 80) };
}

test("full balance transfer records both sides and notifies once per user after commit", async () => {
  const { tx, notify, store, transfer } = setup();
  store.run.mockImplementation(async work => {
    await work(tx); // simulate a discarded attempt
    const result = await work(tx);
    expect(notify).not.toHaveBeenCalled();
    return result;
  });
  await expect(transfer()).resolves.toEqual({
    transferId: "transfer-1", amount: 80, recipientEmail: "b@example.com", balance: 0,
  });
  expect(tx.recipientByEmail).toHaveBeenCalledWith("b@example.com");
  expect(tx.debitIfSufficient).toHaveBeenCalledWith("a", 80);
  expect(tx.credit).toHaveBeenCalledWith("b", 80);
  expect(tx.record).toHaveBeenCalledWith([
    { userId: "a", counterpartyEmail: "b@example.com", amount: 80, type: "sent" },
    { userId: "b", counterpartyEmail: "a@example.com", amount: 80, type: "received" },
  ]);
  expect(notify.mock.calls).toEqual([["a", "transfer-1", "sent"], ["b", "transfer-1", "received"]]);
});

test.each([
  [null, "Recipient not found"],
  [{ id: "a" }, "yourself"],
  [{ id: "b", isVerified: false }, "not verified"],
])("rejects recipient %j before debit", async (recipient, message) => {
  const { tx, transfer, notify } = setup();
  tx.recipientByEmail.mockResolvedValue(recipient);
  await expect(transfer()).rejects.toThrow(message);
  expect(tx.debitIfSufficient).not.toHaveBeenCalled();
  expect(notify).not.toHaveBeenCalled();
});

test("insufficient funds stops credit and history", async () => {
  const { tx, transfer, notify } = setup();
  tx.debitIfSufficient.mockResolvedValue(null);
  await expect(transfer()).rejects.toThrow("Insufficient balance");
  expect(tx.credit).not.toHaveBeenCalled();
  expect(tx.record).not.toHaveBeenCalled();
  expect(notify).not.toHaveBeenCalled();
});

test.each(["credit", "record", "commit"])("propagates %s failure without notifications", async stage => {
  const { tx, store, transfer, notify } = setup();
  if (stage === "commit") {
    store.run.mockImplementation(async work => { await work(tx); throw new Error(stage); });
  } else {
    tx[stage].mockRejectedValue(new Error(stage));
  }
  await expect(transfer()).rejects.toThrow(stage);
  expect(notify).not.toHaveBeenCalled();
});

test("one failed notification does not invalidate the receipt or skip the recipient", async () => {
  const { transfer, notify } = setup();
  jest.spyOn(console, "error").mockImplementation(() => {});
  notify.mockImplementationOnce(() => { throw new Error("delivery"); });
  await expect(transfer()).resolves.toMatchObject({ balance: 0 });
  expect(notify).toHaveBeenCalledWith("b", "transfer-1", "received");
});

test("history uses authenticated user, limits results and signs outgoing amounts", async () => {
  const recent = jest.fn().mockResolvedValue([{ type: "sent", amount: 80 }, { type: "received", amount: 5 }]);
  const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
  await makeHistoryHandler({ recent })({ userId: "a" }, res);
  expect(recent).toHaveBeenCalledWith("a", 20);
  expect(res.json).toHaveBeenCalledWith({ transactions: [{ type: "sent", amount: -80 }, { type: "received", amount: 5 }] });
});
