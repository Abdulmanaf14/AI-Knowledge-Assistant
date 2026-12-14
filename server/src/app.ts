
import express from "express";
import cors from "cors";

import documentRoutes from "./routes/document.routes.js";
import chatRoutes from "./routes/chat.routes.js";
import { errorMiddleware } from "./middleware/error.middleware.js";

const app = express();

app.use(cors());
app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "AI Knowledge Assistant API is running.",
  });
});

app.use("/api/documents", documentRoutes);
app.use("/api/chat", chatRoutes);
app.use(errorMiddleware);

export default app;
