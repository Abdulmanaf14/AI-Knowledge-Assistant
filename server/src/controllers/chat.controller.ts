
import type { Request, Response, NextFunction } from "express";

import { answerQuestion } from "../services/rag.service.js";

export async function askQuestion(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const { question, fileName } = req.body;

    if (typeof question !== "string" || !question.trim()) {
      res.status(400).json({
        success: false,
        message: "Please provide a valid question.",
      });
      return;
    }

    if (fileName !== undefined && typeof fileName !== "string") {
      res.status(400).json({
        success: false,
        message: "Invalid file name.",
      });
      return;
    }

    const result = await answerQuestion(
      question.trim(),
      fileName?.trim() || undefined
    );

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
}
