
import { readFile } from "node:fs/promises";
import { basename } from "node:path";

import { processPDF } from "./services/document.service.js";
import { storeDocumentChunks } from "./services/vector-store.service.js";

async function main() {
  const filePath = process.argv[2];

  if (!filePath) {
    throw new Error("Please provide a PDF file path");
  }

  // 1. Read PDF
  const buffer = await readFile(filePath);
  const fileName = basename(filePath);

  console.log("Processing:", fileName);

  // 2. Extract, chunk and generate embeddings
  const chunks = await processPDF(buffer, fileName);

  console.log("Total chunks generated:", chunks.length);

  // 3. Store chunks and embeddings
  const storedRecords = await storeDocumentChunks(chunks);

  console.log("Successfully stored:", storedRecords.length);

  console.log("Stored records:", storedRecords);
}

main().catch(console.error);
