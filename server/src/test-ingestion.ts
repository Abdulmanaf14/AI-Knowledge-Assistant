
import { readFile } from "node:fs/promises";
import { basename } from "node:path";

import { loadPDF } from "./ingestion/pdf-loader.js";

async function main() {
  const filePath = process.argv[2];

  if (!filePath) {
    throw new Error("Please provide a PDF file path.");
  }

  const fileBuffer = await readFile(filePath);

  const document = await loadPDF(
    fileBuffer,
    basename(filePath)
  );

  console.log("\n--- PDF METADATA ---");
  console.log(document.metadata);

  console.log("\n--- EXTRACTED TEXT ---");
  console.log(document.content);
  console.log("\n--- END ---");
}

main().catch(console.error);
