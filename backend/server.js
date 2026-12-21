import express from "express";
import dns from "node:dns";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";

import { FRONTEND_URL, PORT } from "./config/env.js";
import connectDB from "./config/db.js";
import errorsMiddleware from "./middleware/errors.middleware.js";
import teamRoutes from "./routes/team.routes.js";

dns.setServers(["8.8.8.8"]);

const app = express();

// Security headers
app.use(helmet());

// CORS configuration
app.use(
  cors({
    origin: FRONTEND_URL,
    credentials: true,
  }),
);

// Request parsing
app.use(express.json({ limit: "10kb" }));
app.use(express.urlencoded({ extended: false, limit: "10kb" }));

// Cookie parsing
app.use(cookieParser());

// Routes
app.use("/teams", teamRoutes);

// Error handling (must be last)
app.use(errorsMiddleware);

// Start server only after database connection
const startServer = async () => {
  try {
    await connectDB();

    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error.message);
    process.exit(1);
  }
};

startServer();
