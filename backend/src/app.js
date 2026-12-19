
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";

import userRoutes from "./modules/users/routes.js";
import authRoutes from "./modules/auth/routes.js";
import chatRoutes from "./modules/chat/routes.js";
import contactRoutes from "./modules/contacts/contact.routes.js";
import notificationRoutes from "./modules/notifications/routes.js";
import statusRoutes from "./modules/status/routes.js";
import broadcastRoutes from "./modules/broadcast/broadcast.routes.js";

import { errorHandler } from "./middleware/error.js";

const app = express();

app.use(helmet());

app.use(cors({
  origin: process.env.FRONTEND_URL || "http://localhost:3000",
  credentials: true
}));

app.use(express.json({ limit: "1mb" }));

app.use(cookieParser());

app.use("/api/auth", rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  standardHeaders: "draft-7",
  legacyHeaders: false
}));

app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/chat", chatRoutes);
app.use("/api/contacts", contactRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/statuses", statusRoutes);
app.use("/api/broadcasts", broadcastRoutes);

app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Exchango API is running"
  });
});

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found"
  });
});

app.use(errorHandler);

export default app;
