import { Router } from "express";
import {rateLimit} from "express-rate-limit";

import { registerTeam } from "../controllers/team.controller.js";

const router = Router();

// Limit registration attempts
const registrationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: "TOO_MANY_REQUESTS",
    message: "Too many registration attempts. Please try again later.",
  },
});

router.post("/register", registrationLimiter, registerTeam);

export default router;
