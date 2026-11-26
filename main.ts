// One-Liner Laughs — a single funny line, delivered to /output/entry.txt.
//
// The joke: a smart speaker answers a request for life advice with the
// oldest IT-support line in the book, aimed at a person instead of a device.
// Setup: "I asked my smart speaker for life advice." Payoff: "Have you
// tried turning yourself off and on again?" The surprise is the twist —
// the troubleshooting script, applied to a human life.

import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { join, resolve } from "node:path";

// The entry itself, kept as two halves so the setup and the payoff stay
// visible as separate beats of the joke.
const SETUP = "I asked my smart speaker for life advice.";
const PAYOFF = "It said, 'Have you tried turning yourself off and on again?'";

// Boundaries for the gate: one line, 1-200 characters, real content.
const JOKE_BOUNDS = Object.freeze({
  minChars: 1,
  maxChars: 200,
  outFile: "entry.txt",
});

// Stitch the two beats into the single line the judge reads.
function stitchJoke(setup: string, payoff: string): string {
  return `${setup} ${payoff}`;
}

// Guard the line before it ships: one line, within the gate, no blanks,
// no stray control characters, and both beats present.
function guardJoke(line: string): void {
  const len = [...line].length;
  if (len < JOKE_BOUNDS.minChars || len > JOKE_BOUNDS.maxChars) {
    throw new Error(`joke is ${len} chars, outside ${JOKE_BOUNDS.minChars}-${JOKE_BOUNDS.maxChars}`);
  }
  if (line.trim().length === 0) {
    throw new Error("joke is only whitespace");
  }
  if (line.includes("\n") || line.includes("\r")) {
    throw new Error("joke must be a single line");
  }
  if (/[\u0000-\u001f\u007f]/.test(line)) {
    throw new Error("joke contains a control character");
  }
  if (!line.includes(SETUP) || !line.includes(PAYOFF)) {
    throw new Error("joke is missing one of its beats");
  }
}

// Where the entry lands: $MAKEFUN_OUTPUT_DIR, else /output.
function outFolder(): string {
  return resolve(process.env.MAKEFUN_OUTPUT_DIR ?? "/output");
}

// Fingerprint the bytes we wrote, for the round-trip check below.
function fingerprint(text: string): string {
  return createHash("sha256").update(text, "utf8").digest("hex");
}

// Write the line, then read it back and confirm it is byte-identical.
async function publishJoke(line: string): Promise<void> {
  const folder = outFolder();
  await mkdir(folder, { recursive: true });
  const target = join(folder, JOKE_BOUNDS.outFile);
  await writeFile(target, line, "utf8");
  const back = await readFile(target, "utf8");
  if (back !== line) {
    throw new Error("round-trip check failed: entry.txt does not match the joke");
  }
  console.log(`wrote ${target} (${[...line].length} chars, sha256 ${fingerprint(line)})`);
}

async function main(): Promise<void> {
  const line = stitchJoke(SETUP, PAYOFF);
  guardJoke(line);
  await publishJoke(line);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
