import { origins } from "./utils/jwt";
import { protectWrites } from "./middleware/auth.middleware";
import express from "express";
import rateLimit from "express-rate-limit";
import videoRoutes from "./realtime/video";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import authRoutes from "./routes/auth.routes";
import userRoutes from "./routes/user.routes";
import transactionRoutes from "./routes/transaction.routes";
import swaggerUi from "swagger-ui-express";
import { swaggerDocument } from "./docs/swagger";
import chatRoutes from "./routes/chat.routes";
import assistantRoutes from "./routes/assistant.routes";

const app = express();

app.use(helmet());
app.use(cors({ origin: origins, credentials: true }));
app.use("/api", protectWrites);
app.use(express.json());
app.use(morgan("dev"));


app.get("/api/health", (_req, res) => {
  res.status(200).json({
    status: "ok",
  });
});

app.use(["/api/auth/register", "/api/auth/login", "/api/auth/verify", "/api/auth/refresh"],
  rateLimit({ windowMs: 15 * 60_000, limit: 30 }));
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api", transactionRoutes);
app.use("/api", videoRoutes);
const aiLimiter = rateLimit({ windowMs: 60_000, limit: 15 });
app.use("/api/chat", aiLimiter, chatRoutes);
app.use(
  "/api/assistant",
  aiLimiter, assistantRoutes
);
app.use(
  "/api-docs",
  swaggerUi.serve,
  swaggerUi.setup(swaggerDocument, { swaggerOptions: { requestInterceptor: function (req: any) { req.headers["X-NovaBank"] = "1"; return req; } } })
);

export default app;