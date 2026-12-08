/** Remove recurring page furniture from text extracted from a PDF. */
export function preprocessPDFText(text: string): string {
  return text
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .filter((line) => !isPDFPageMarker(line))
    .join("\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n[ \t]+/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function isPDFPageMarker(line: string): boolean {
  const value = line.trim();
  const withoutMarkers = value
    .replace(/\bpage\s+\d+\s+of\s+\d+\b/gi, "")
    .replace(/--\s*\d+\s+of\s+\d+\s*--/gi, "")
    .replace(/[\s|\u00b7\u2014-]/g, "");

  return withoutMarkers.length === 0 && /\d+\s+of\s+\d+/i.test(value);
}
