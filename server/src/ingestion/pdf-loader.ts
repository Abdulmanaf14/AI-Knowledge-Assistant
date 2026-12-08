
import { PDFParse } from "pdf-parse";

import type { ExtractedDocument } from "../types/document.js";

export async function loadPDF(
  fileBuffer: Buffer,
  fileName: string
): Promise<ExtractedDocument> {

  const parser = new PDFParse({
    data: fileBuffer
  });

  try {
    const result = await parser.getText();

    return {
      content: result.text.trim(),
      metadata: {
        fileName,
        totalPages: result.total
      }
    };

  } finally {
    await parser.destroy();
  }
}
