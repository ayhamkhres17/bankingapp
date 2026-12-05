import "dotenv/config";
import app from "./app";
import { initializeTracing } from "./ai/tracing";
import { createServer } from "node:http";
import { initializeAssistant } from "./ai/bankingAssistant.graph";
import { attachSockets } from "./realtime/socket";
import { connectDB } from "./config/db";

const PORT = Number(process.env.PORT) || 5000;

const startServer = async (): Promise<void> => {
  try {
    initializeTracing();
    await connectDB();
    await initializeAssistant();

    const server = createServer(app);
    attachSockets(server);
    server.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
};

startServer();