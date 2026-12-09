import { searchSimilarChunks } from "./services/retrieval.service.js";

async function main() {
  const question = "What should I do if someone accesses my account without permission?";

  console.log("User question:", question);

  const results = await searchSimilarChunks(question, 5);

  console.log("\nMatching chunks:");

  results.forEach((result: any, index: number) => {
    console.log(`\nResult ${index + 1}`);
    console.log("Filename:", result.file_name);
    console.log("Chunk index:", result.chunk_index);
    console.log("Distance:", result.distance);
    console.log("Content:", result.content);
  });
}

main().catch(console.error);