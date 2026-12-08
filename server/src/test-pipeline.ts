import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { basename } from "node:path";

import { recursiveSplit } from "./chunking/recursive-text-chunker.js";
import { loadPDF } from "./ingestion/pdf-loader.js";
import { preprocessPDFText } from "./ingestion/pdf-text-preprocessor.js";
import { processPDF } from "./services/document.service.js";

const CHUNK_SIZE = 1000;
const CHUNK_OVERLAP = 150;
const OVERLAP_TOLERANCE = 80;

interface ChunkSpan {
  start: number;
  end: number;
}

async function main(): Promise<void> {
  const filePath = process.argv[2];
  if (!filePath) throw new Error("Please provide a PDF path");

  const fileName = basename(filePath);
  const buffer = await readFile(filePath);
  const extracted = await loadPDF(buffer, fileName);
  const cleanSource = preprocessPDFText(extracted.content);
  const chunks = await processPDF(buffer, fileName);

  assert.ok(chunks.length > 0, "The PDF should produce at least one chunk");
  assert.ok(
    chunks.every((chunk) => chunk.metadata.fileName === fileName),
    "Chunk metadata should use the input PDF filename"
  );

  const { spans, overlaps } = validateChunkCoverage(
    cleanSource,
    chunks.map((chunk) => chunk.content),
    CHUNK_SIZE,
    CHUNK_OVERLAP,
    "PDF pipeline"
  );

  const pageCounterFixture = [
    "First section.",
    "Page 1 of 5",
    "-- 1 of 5 --",
    "Page 2 of 5-- 2 of 5 --",
    "The page is 2 of 5 in this example.",
    "Final section."
  ].join("\n");
  const cleanedFixture = preprocessPDFText(pageCounterFixture);
  assert.equal(
    cleanedFixture,
    "First section.\nThe page is 2 of 5 in this example.\nFinal section.",
    "Common page counters should be removed without deleting ordinary prose"
  );
  assert.doesNotMatch(cleanSource, /\bPage\s+\d+\s+of\s+\d+\b|--\s*\d+\s+of\s+\d+\s*--/i);

  // No whitespace is available, so hard character boundaries are expected.
  const longUnbroken = "x".repeat(2450);
  const longChunks = recursiveSplit(longUnbroken, CHUNK_SIZE, CHUNK_OVERLAP);
  validateChunkCoverage(
    longUnbroken,
    longChunks,
    CHUNK_SIZE,
    CHUNK_OVERLAP,
    "Long unbroken string"
  );

  // Abbreviations must not be mistaken for sentence endings.
  const abbreviationText = "People met Dr. Smith yesterday. Then they left.";
  const abbreviationChunks = recursiveSplit(abbreviationText, 24, 4);
  assert.ok(
    !abbreviationChunks.some((chunk) => /\bDr\.\s*$/.test(chunk)),
    "A chunk must not end at the abbreviation in 'Dr. Smith'"
  );
  validateChunkCoverage(
    abbreviationText,
    abbreviationChunks,
    24,
    4,
    "Sentence abbreviation fixture"
  );

  console.log("Total chunks:", chunks.length);
  console.log("Chunk lengths:", chunks.map((chunk) => chunk.content.length).join(", "));
  console.log("Actual overlaps:", overlaps.join(", "));
  console.log("Content coverage: PASS (all cleaned source characters are covered in order)");
  console.log("PDF page-counter cleanup: PASS");
  console.log("Long unbroken string: PASS");
  console.log("Sentence abbreviation: PASS");
  console.log("Failed assertions: 0");

  chunks.forEach((chunk, index) => {
    console.log("\n--------------------");
    console.log("Chunk:", chunk.metadata.chunkIndex);
    console.log("Filename:", chunk.metadata.fileName);
    console.log("Content length:", chunk.content.length);
    console.log("Content:", chunk.content);
    console.log("Span:", spans[index].start, "to", spans[index].end);
  });

  console.log("Total chunks:", chunks.length);
console.log("First chunk embedding dimensions:", chunks[0]?.embedding.length);
console.log("First five embedding values:", chunks[0]?.embedding.slice(0, 5));
}

function validateChunkCoverage(
  source: string,
  chunks: string[],
  chunkSize: number,
  targetOverlap: number,
  label: string
): { spans: ChunkSpan[]; overlaps: number[] } {
  assert.ok(chunks.length > 0, `${label}: expected at least one chunk`);

  const spans: ChunkSpan[] = [];
  const overlaps: number[] = [];
  const minimumProgress = Math.max(1, Math.floor((chunkSize - targetOverlap) / 2));
  let coveredUntil = 0;

  for (let index = 0; index < chunks.length; index++) {
    const chunk = chunks[index];
    assert.ok(chunk.length <= chunkSize, `${label}: chunk ${index} exceeds ${chunkSize} characters`);
    assert.ok(chunk.length > 0, `${label}: chunk ${index} is empty`);

    let start: number;
    if (index === 0) {
      start = 0;
      assert.ok(source.startsWith(chunk), `${label}: first chunk must start at source offset zero`);
    } else {
      const previous = spans[index - 1];
      const targetStart = Math.max(previous.start + 1, previous.end - targetOverlap);
      const minimumStart = Math.max(previous.start + 1, targetStart - OVERLAP_TOLERANCE);
      const maximumStart = Math.min(previous.end - 1, targetStart + OVERLAP_TOLERANCE);
      const candidates: number[] = [];

      let match = source.indexOf(chunk, minimumStart);
      while (match !== -1 && match <= maximumStart) {
        candidates.push(match);
        match = source.indexOf(chunk, match + 1);
      }

      assert.ok(candidates.length > 0, `${label}: chunk ${index} is not a source slice near its expected overlap`);
      start = candidates.reduce((nearest, candidate) => {
        const nearestDistance = Math.abs(nearest - targetStart);
        const candidateDistance = Math.abs(candidate - targetStart);
        return candidateDistance < nearestDistance ? candidate : nearest;
      });
      assert.ok(start > previous.start, `${label}: chunk ${index} did not advance`);
      assert.ok(start <= previous.end, `${label}: content gap before chunk ${index}`);

      const availableWordBoundaries = whitespaceBoundaries(source, minimumStart, maximumStart);
      if (availableWordBoundaries.length > 0) {
        const nearestDistance = Math.min(...availableWordBoundaries.map((position) => Math.abs(position - targetStart)));
        const nearestBoundaries = availableWordBoundaries.filter(
          (position) => Math.abs(position - targetStart) === nearestDistance
        );
        assert.ok(
          nearestBoundaries.includes(start),
          `${label}: chunk ${index} did not use the nearest available word boundary`
        );
      }

      const overlap = previous.end - start;
      overlaps.push(overlap);
      assert.ok(overlap > 0, `${label}: chunk ${index} has no overlap`);
      assert.ok(
        Math.abs(overlap - targetOverlap) <= OVERLAP_TOLERANCE,
        `${label}: chunk ${index} overlap ${overlap} is not near ${targetOverlap}`
      );
    }

    const end = start + chunk.length;
    assert.equal(source.slice(start, end), chunk, `${label}: chunk ${index} does not match source text`);

    if (index < chunks.length - 1) {
      const hardEnd = Math.min(start + chunkSize, source.length);
      const minimumEnd = Math.min(hardEnd, Math.max(start + 1, coveredUntil + minimumProgress));
      const availableEndBoundaries = whitespaceBoundaries(source, minimumEnd, hardEnd);
      if (availableEndBoundaries.length > 0) {
        assert.ok(
          /\s/.test(source[end - 1] ?? ""),
          `${label}: chunk ${index} ends mid-word despite an available whitespace boundary`
        );
      } else {
        assert.equal(end, hardEnd, `${label}: hard split was not used when no whitespace boundary was available`);
      }

      assert.ok(end > coveredUntil, `${label}: chunk ${index} contributes no new source content`);
      coveredUntil = end;
    }

    spans.push({ start, end });
  }

  assert.equal(spans[0].start, 0, `${label}: source start is missing`);
  assert.equal(spans.at(-1)!.end, source.length, `${label}: final chunk does not contain the remaining source`);
  return { spans, overlaps };
}

function whitespaceBoundaries(source: string, minimum: number, maximum: number): number[] {
  const positions: number[] = [];
  for (let position = Math.max(1, minimum); position <= maximum; position++) {
    if (/\s/.test(source[position - 1] ?? "")) positions.push(position);
  }
  return positions;
}

main().catch((error: unknown) => {
  console.error("Failed assertions:", error);
  process.exitCode = 1;
});
