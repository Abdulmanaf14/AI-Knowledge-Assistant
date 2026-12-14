
import { answerQuestion } from "./services/rag.service.js";
import { searchSimilarChunks } from "./services/retrieval.service.js";

async function main() {
 const question = "What steps should an organization take to manage information security risks?";

 const results = await searchSimilarChunks(question, 5);

console.log("\nRetrieved chunks:");

for (const [index, chunk] of results.entries()) {
  console.log(`\nResult ${index + 1}`);
  console.log("File:", chunk.file_name);
  console.log("Chunk:", chunk.chunk_index);
  console.log("Distance:", chunk.distance);
  console.log("Content:", chunk.content.slice(0, 300));
}


  const answer = await answerQuestion(question);


console.log("\nAnswer:");
console.log(answer.answer);

console.log("\nSources:");
console.log(JSON.stringify(answer.sources, null, 2));
  
  

  console.log("\nUser Question:", question);
  console.log("\nRAG Answer:", answer);
}

main().catch(console.error);
