import express from "express";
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
app.use(cors());
app.use(express.json());
app.use(morgan("dev"));


app.get("/api/health", (_req, res) => {
  res.status(200).json({
    status: "ok",
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api", transactionRoutes);
app.use("/api/chat", chatRoutes);
app.use(
  "/api/assistant",
  assistantRoutes
);
app.use(
  "/api-docs",
  swaggerUi.serve,
  swaggerUi.setup(swaggerDocument)
);

export default app;