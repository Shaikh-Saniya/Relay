
import "dotenv/config";

import http from "node:http";
import app from "./app.js";
import { connectDatabase } from "./config/database.js";
import { initializeChatSocket } from "./sockets/chat.socket.js";

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await connectDatabase();

    const server = http.createServer(app);

    const io = initializeChatSocket(server);

    app.set("io", io);

    server.listen(PORT, () => {
      console.log(`Exchango API running on port ${PORT}`);
      console.log("Socket.IO server is ready");
    });
  } catch (error) {
    console.error("Server startup failed:", error);
    process.exit(1);
  }
};

startServer();
