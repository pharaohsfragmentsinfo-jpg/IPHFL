import express from "express";
import { FRONTEND_URL, PORT } from "./config/env.js";
import dns from "node:dns";
import cors from "cors";
import cookieParser from "cookie-parser";
import connectDB from "./config/db.js";
import errorsMiddleware from "./middleware/errors.middleware.js";


dns.setServers(["8.8.8.8"]);
const app = express();

app.use(
  cors({
    origin: FRONTEND_URL,
    credentials: true,
  }),
);
app.use(express.json());
app.use(cookieParser());

app.use(errorsMiddleware)
await connectDB()
app.listen(PORT,()=>{
  console.log(`server connected on port ${PORT}`)
})