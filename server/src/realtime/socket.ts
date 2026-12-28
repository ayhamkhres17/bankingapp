import { Server as HttpServer } from "node:http";
import { Server } from "socket.io";
import User from "../models/User";
import { origins, readToken } from "../utils/jwt";
import { sessions } from "../repositories/sessions";

let io: Server | undefined;
const room = (id: string) => `user:${id}`;

export function attachSockets(server: HttpServer) {
  io = new Server(server, {
    cors: { origin: origins, credentials: true },
    allowRequest: (req, done) => done(null, Boolean(req.headers.origin && origins.includes(req.headers.origin))),
  });
  io.use(async (socket, next) => {
    try {
      const claims = readToken(socket.handshake.headers.cookie, "access");
      if (!claims || !await sessions.active(claims.sid)) throw new Error();
      const user = await User.exists({ _id: claims.userId, isVerified: true });
      if (!user) throw new Error();
      socket.data.userId = claims.userId;
      socket.data.sid = claims.sid;
      socket.data.expiresAt = claims.exp * 1000;
      next();
    } catch {
      next(new Error("Unauthorized"));
    }
  });
  io.on("connection", socket => {
    socket.join(room(socket.data.userId));
    socket.join("session:" + socket.data.sid);
    const timer = setTimeout(() => socket.disconnect(true), Math.max(0, socket.data.expiresAt - Date.now()));
    socket.on("disconnect", () => clearTimeout(timer));
  });
  return io;
}

export function disconnectSession(sid: string) {
  io?.in("session:" + sid).disconnectSockets(true);
}

export function notifyTransfer(userId: string, transferId: string, type: "sent" | "received") {
  const server = io;
  if (!server) return;
  for (const id of server.sockets.adapter.rooms.get(room(userId)) ?? []) {
    const socket = server.sockets.sockets.get(id);
    if (!socket) continue;
    void sessions.active(socket.data.sid).then(active => {
      if (active && socket.data.expiresAt > Date.now()) {
        socket.emit("transfer:completed", { transferId, type });
      } else socket.disconnect(true);
    }).catch(() => socket.disconnect(true));
  }
}
