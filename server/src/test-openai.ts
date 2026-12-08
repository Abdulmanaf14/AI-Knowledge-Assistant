
import "dotenv/config";
import OpenAI from "openai";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

async function main() {
  const response = await openai.embeddings.create({
    model: "text-embedding-3-small",
    input: "How can I reset my password?",
  });

  console.log("Embedding dimensions:", response.data[0].embedding.length);
  console.log("First five values:", response.data[0].embedding.slice(0, 5));
}

main().catch(console.error);
