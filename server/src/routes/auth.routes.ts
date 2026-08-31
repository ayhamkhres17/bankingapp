import { Router } from "express";
import {
  register,
  verifyEmail,
} from "../controllers/auth.controller";

const router = Router();

router.post("/register", register);

router.post("/verify", verifyEmail);

export default router;