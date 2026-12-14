
import type { Request, Response, NextFunction } from "express";
import { processPDF } from "../services/document.service.js";
import { storeDocumentChunks } from "../services/vector-store.service.js";

export async function uploadDocument(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const file = req.file;

    if (!file) {
      res.status(400).json({
        success: false,
        message: "Please upload a PDF file.",
      });
      return;
    }

    const fileSignature = file.buffer.subarray(0, 5).toString();

    if (fileSignature !== "%PDF-") {
      res.status(400).json({
        success: false,
        message: "Invalid PDF file.",
      });
      return;
    }

    const chunks = await processPDF(file.buffer, file.originalname);

    if (chunks.length === 0) {
      res.status(422).json({
        success: false,
        message: "No extractable text found in the PDF.",
      });
      return;
    }

    const storedRecords = await storeDocumentChunks(chunks);

    res.status(201).json({
      success: true,
      message: "Document uploaded and processed successfully.",
      data: {
        fileName: file.originalname,
        totalChunks: chunks.length,
        storedChunks: storedRecords.length,
      },
    });
  } catch (error) {
    next(error);
  }
}
