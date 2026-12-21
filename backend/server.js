import express from "express";
import { FRONTEND_URL, PORT } from "./config/env.js";
import dns from "node:dns";
import cors from "cors";
import cookieParser from "cookie-parser";
// import connectDB from "./config/database.js";
import errorsMiddleware from "./middleware/error.middleware.js";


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
app.listen(PORT,()=>{
  console.log("server connected")
})