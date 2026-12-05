import { Server as HttpServer } from "node:http";
import { Server } from "socket.io";
import jwt from "jsonwebtoken";
import User from "../models/User";

let io: Server | undefined;
const room = (id: string) => `user:${id}`;

export function attachSockets(server: HttpServer) {
  io = new Server(server, {
    cors: { origin: (process.env.CLIENT_ORIGIN || "http://localhost:5173").split(",") },
  });
  io.use(async (socket, next) => {
    try {
      const secret = process.env.JWT_SECRET;
      const token = socket.handshake.auth.token;
      if (!secret || typeof token !== "string") throw new Error();
      const claims = jwt.verify(token, secret, { algorithms: ["HS256"] });
      if (typeof claims === "string" || typeof claims.userId !== "string" || !claims.exp) throw new Error();
      const user = await User.exists({ _id: claims.userId, isVerified: true });
      if (!user) throw new Error();
      socket.data.userId = claims.userId;
      socket.data.expiresAt = claims.exp * 1000;
      next();
    } catch {
      next(new Error("Unauthorized"));
    }
  });
  io.on("connection", socket => {
    socket.join(room(socket.data.userId));
    const timer = setTimeout(() => socket.disconnect(true), Math.max(0, socket.data.expiresAt - Date.now()));
    socket.on("disconnect", () => clearTimeout(timer));
  });
  return io;
}

export function notifyTransfer(userId: string, transferId: string, type: "sent" | "received") {
  io?.to(room(userId)).emit("transfer:completed", { transferId, type });
}
