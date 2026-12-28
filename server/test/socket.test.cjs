const { createServer } = require("node:http");
const { io: connect } = require("socket.io-client");
const jwt = require("jsonwebtoken");
const User = require("../dist/models/User").default;
const { attachSockets, notifyTransfer } = require("../dist/realtime/socket");

const { sessions } = require("../dist/repositories/sessions");
const sender = "507f1f77bcf86cd799439011";
const receiver = "507f1f77bcf86cd799439012";
const stranger = "507f1f77bcf86cd799439013";
let server, io, url;
const clients = [];
const token = id => jwt.sign({ userId: id, sid: id, jti: "jti", iss: "novabank", aud: "access" }, process.env.JWT_SECRET, { expiresIn: "1h" });
const event = (socket, name) => new Promise(resolve => socket.once(name, resolve));
function client(auth) {
  const socket = connect(url, { transports: ["websocket"], extraHeaders: { Origin: "http://localhost:5173", Cookie: "nb_access=" + (auth.token || "") }, autoConnect: false, reconnection: false, forceNew: true });
  clients.push(socket);
  return socket;
}
beforeAll(async () => {
  process.env.JWT_SECRET = "socket-test-secret";
  jest.spyOn(sessions, "active").mockResolvedValue(true);
  jest.spyOn(User, "exists").mockResolvedValue({ _id: "verified" });
  server = createServer();
  io = attachSockets(server);
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  url = "http://127.0.0.1:" + server.address().port;
});
afterAll(async () => {
  clients.forEach(socket => socket.disconnect());
  await new Promise(resolve => io.close(resolve));
  jest.restoreAllMocks();
});
test("rejects an unauthenticated socket", async () => {
  const socket = client({});
  const failure = event(socket, "connect_error");
  socket.connect();
  expect((await failure).message).toBe("Unauthorized");
});
test("notifies only the two authenticated transfer participants", async () => {
  const sockets = [sender, receiver, stranger].map(id => client({ token: token(id) }));
  await Promise.all(sockets.map(socket => {
    const ready = event(socket, "connect"); socket.connect(); return ready;
  }));
  const unrelated = jest.fn();
  sockets[2].on("transfer:completed", unrelated);
  const sent = event(sockets[0], "transfer:completed");
  const received = event(sockets[1], "transfer:completed");
  notifyTransfer(sender, "transfer-123", "sent");
  notifyTransfer(receiver, "transfer-123", "received");
  expect(await sent).toEqual({ transferId: "transfer-123", type: "sent" });
  expect(await received).toEqual({ transferId: "transfer-123", type: "received" });
  await new Promise(resolve => setTimeout(resolve, 100));
  expect(unrelated).not.toHaveBeenCalled();
});
