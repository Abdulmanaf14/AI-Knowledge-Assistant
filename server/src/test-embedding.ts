
import { generateEmbeddings } from "./services/embedding.service.js";

async function main() {
  const texts = [
    "How can I reset my password?",
    "How do I change my account password?",
    "What is the weather today?",
  ];

  const embeddings = await generateEmbeddings(texts);

  console.log("Total embeddings:", embeddings.length);

  embeddings.forEach((embedding, index) => {
    console.log(`Text ${index + 1}:`);
    console.log("Dimensions:", embedding.length);
    console.log("First five values:", embedding.slice(0, 5));
  });
}

main().catch(console.error);
