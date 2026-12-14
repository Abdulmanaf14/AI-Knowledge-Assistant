import { generateAnswer } from "./services/llm.service.js";

async function main() {
 const question = "What is your refund policy?";

const context = [
  `Customers must notify the company about damaged products.
   Products should be inspected upon delivery.
   Customers should contact support for assistance.`,
];

  const answer = await generateAnswer(question, context);

  console.log("\nUser Question:", question);
  console.log("\nGenerated Answer:", answer);
}

main().catch(console.error);