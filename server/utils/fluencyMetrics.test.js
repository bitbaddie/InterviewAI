import test from "node:test";
import assert from "node:assert/strict";
import { computeFluencyMetrics, sanitizeTranscriptSegments } from "./fluencyMetrics.js";

test("computeFluencyMetrics counts fillers, stutters, repetitions, and pauses from raw transcript", () => {
  const raw = "um I I think s-so uh we erm used very very fast Redis";
  const segments = [
    { rawText: "um I I think", pauseBeforeMs: 0, isFinal: true },
    { rawText: "s-so uh we erm used", pauseBeforeMs: 650, isFinal: true },
    { rawText: "very very fast Redis", pauseBeforeMs: 1450, isFinal: true },
  ];

  const metrics = computeFluencyMetrics(raw, segments, 12);
  assert.equal(metrics.fillerCount, 3);
  assert.deepEqual(metrics.fillerWords, ["um", "uh", "erm"]);
  assert.equal(metrics.stutterCount, 1);
  assert.equal(metrics.repetitionCount, 1); // "I I" collapsed, "very very" preserved
  assert.equal(metrics.pauseCount, 2);
  assert.equal(metrics.longPauseCount, 1);
  assert.equal(metrics.longestPauseMs, 1450);
  assert.ok(metrics.fillerRate > 0);
  assert.ok(metrics.wordsPerMinute > 0);
});

test("computeFluencyMetrics handles empty and technical inputs safely", () => {
  const empty = computeFluencyMetrics("", [], 0);
  assert.equal(empty.fillerCount, 0);
  assert.equal(empty.rawWordCount, 0);
  assert.equal(empty.wordsPerMinute, 0);

  const tech = computeFluencyMetrics("We re-render the ER view with C code", [], 10);
  assert.equal(tech.fillerCount, 0);
  assert.equal(tech.stutterCount, 0);
  assert.equal(tech.repetitionCount, 0);
});

test("sanitizeTranscriptSegments filters malformed items and normalizes fields", () => {
  const result = sanitizeTranscriptSegments([
    null,
    "invalid",
    { rawText: "um hi", formattedText: "Hi.", startedAt: 10, endedAt: 20, pauseBeforeMs: -5, isFinal: 1 },
  ]);
  assert.equal(result.length, 1);
  assert.deepEqual(result[0], {
    rawText: "um hi",
    formattedText: "Hi.",
    startedAt: 10,
    endedAt: 20,
    pauseBeforeMs: 0,
    isFinal: true,
  });
});
