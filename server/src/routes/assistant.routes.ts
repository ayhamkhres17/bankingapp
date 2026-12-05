import { Router } from "express";

import {
  assistantChat,
} from "../controllers/assistant.controller";

import {
  requireAuth,
} from "../middleware/auth.middleware";


const router = Router();


router.post(
  "/",
  requireAuth,
  assistantChat
);


export default router;