import { searchSimilarChunks } from "./services/retrieval.service.js";

const SIMILARITY_THRESHOLD = 0.40;

type EvaluationCase = {
  question: string;
  expectedFile: string;
  expectedKeywords: string[];
};

const testQuestions: EvaluationCase[] = [
  {
    question: "What is information security risk assessment?",
    expectedFile: "iso27001.pdf",
    expectedKeywords: ["risk assessment", "risk owners"],
  },
  {
    question: "What are the requirements for risk treatment?",
    expectedFile: "iso27001.pdf",
    expectedKeywords: ["risk treatment", "controls"],
  },
  {
    question: "What is the governing law and disputes policy?",
    expectedFile: "terms-and-condition.pdf",
    expectedKeywords: ["governed by", "jurisdiction"],
  },
  {
    question: "What is the employee leave policy?",
    expectedFile: "not-found",
    expectedKeywords: [],
  },
  {
    question: "What is the capital of France?",
    expectedFile: "not-found",
    expectedKeywords: [],
  },
];

async function main(): Promise<void> {
  let passedQuestions = 0;

  for (const test of testQuestions) {
    console.log("\n--------------------------------");
    console.log("Question:", test.question);

    const results = await searchSimilarChunks(test.question, 5);
    // Only chunks at or below the experimental threshold count as retrieved.
    const relevantResults = results.filter(
      (chunk) => chunk.distance <= SIMILARITY_THRESHOLD
    );

    console.log("Best distance:", results[0]?.distance ?? "none");
    console.log("Retrieved chunks (distance <=", SIMILARITY_THRESHOLD, "):");
    if (relevantResults.length === 0) {
      console.log("  none");
    } else {
      for (const chunk of relevantResults) {
        console.log(
          `  file=${chunk.file_name}, chunk=${chunk.chunk_index}, distance=${chunk.distance}`
        );
      }
    }

    // A not-found case passes only when retrieval returns no threshold-qualified chunks.
    const isNotFoundCase = test.expectedFile === "not-found";
    const documentPassed = isNotFoundCase
      ? relevantResults.length === 0
      : relevantResults.some((chunk) => chunk.file_name === test.expectedFile);

    // Keyword coverage is checked only in chunks from the expected document.
    // Any one expected keyword in any retrieved chunk is sufficient.
    const expectedFileChunks = relevantResults.filter(
      (chunk) => chunk.file_name === test.expectedFile
    );
    const matchedKeywords = test.expectedKeywords.filter((keyword) =>
      expectedFileChunks.some((chunk) =>
        chunk.content.toLocaleLowerCase().includes(keyword.toLocaleLowerCase())
      )
    );
    const keywordPassed = isNotFoundCase || matchedKeywords.length > 0;
    const questionPassed = documentPassed && keywordPassed;

    console.log(
      "Document-level evaluation:",
      documentPassed ? "PASS" : "FAIL"
    );
    console.log(
      "Chunk-level keyword evaluation:",
      isNotFoundCase
        ? "N/A (not-found case)"
        : `${keywordPassed ? "PASS" : "FAIL"} (matched: ${matchedKeywords.length > 0 ? matchedKeywords.join(", ") : "none"})`
    );
    console.log("Overall:", questionPassed ? "PASS" : "FAIL");

    if (questionPassed) passedQuestions += 1;
  }

  const totalQuestions = testQuestions.length;
  const failedQuestions = totalQuestions - passedQuestions;
  const passPercentage =
    totalQuestions === 0 ? 0 : (passedQuestions / totalQuestions) * 100;

  console.log("\n========== Final summary ==========");
  console.log("Total questions:", totalQuestions);
  console.log("Passed questions:", passedQuestions);
  console.log("Failed questions:", failedQuestions);
  console.log("Overall pass percentage:", `${passPercentage.toFixed(1)}%`);
}

main().catch((error: unknown) => {
  console.error("Retrieval evaluation failed:", error);
  process.exitCode = 1;
});
