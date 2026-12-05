import { Request, Response } from "express";
import { z } from "zod";
import { traceAssistant } from "../ai/tracing";

import { runBankingAssistant } from "../ai/bankingAssistant.graph";


const assistantSchema = z.object({
  message: z
    .string()
    .trim()
    .min(1)
    .max(2000),
});


export const assistantChat = async (
  req: Request,
  res: Response
) => {
  const parsed = assistantSchema.safeParse(
    req.body
  );

  if (!parsed.success) {
    return res.status(400).json({
      message: "Invalid assistant request",
    });
  }

  if (!req.userId) {
    return res.status(401).json({
      message: "Authentication required",
    });
  }

  try {
    const userId = req.userId;
    const reply = await traceAssistant(() => runBankingAssistant(userId, parsed.data.message));

    return res.status(200).json({
      reply,
    });
  } catch (error) {
    console.error(
      "Banking assistant error:",
      error
    );

    return res.status(500).json({
      message:
        "Banking assistant is temporarily unavailable",
    });
  }
};