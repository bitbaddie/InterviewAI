// Deterministic fluency analysis computed strictly from the raw speech transcript
// and segment pause metadata. Used for communication/confidence evaluation without
// rewriting or altering the candidate's words.

const COMMA_PAUSE_MS = 500;
const SENTENCE_PAUSE_MS = 1200;

const HESITATION_PATTERN = /^(?:u+h+m*|u+m+|e+r+m+|e+r+|e+h+|h+m+|m+m+|a+h+m*)$/i;

const INTENTIONAL_SINGLE_REPEATS = new Set([
  "very",
  "really",
  "many",
  "much",
  "long",
  "way",
  "far",
  "super",
  "had",
  "that",
  "ha",
  "bye",
]);

const LEGITIMATE_REDUPLICATIONS = new Set([
  "no-no",
  "so-so",
  "ha-ha",
  "go-go",
  "bye-bye",
  "yo-yo",
  "hi-fi",
  "wi-fi",
]);

function normalizeWord(word) {
  return String(word || "")
    .toLowerCase()
    .replace(/’/g, "'")
    .replace(/[^\p{L}\p{N}']/gu, "")
    .replace(/^'+|'+$/g, "");
}

function getCoreRaw(token) {
  return String(token || "")
    .replace(/^[.,!?;:"()[\]{}—–-]+/, "")
    .replace(/[.,!?;:"()[\]{}—–-]+$/, "");
}

function hasAnyTrailingPunct(token) {
  return /[.,!?;:]["')\]]*$/.test(token);
}

function isPureNumber(norm) {
  return /^\d+$/.test(norm);
}

function isHesitationToken(token, prevNorm = "") {
  const core = getCoreRaw(token);
  if (!core || core.includes("-") || core.includes("_")) return false;
  if (!HESITATION_PATTERN.test(core)) return false;
  if (core === "ER") return false;
  if (core.toLowerCase() === "err" && prevNorm === "to") return false;
  return true;
}

function countHyphenStutters(token) {
  const core = getCoreRaw(token);
  if (!core || !core.includes("-") || core.startsWith("-") || core.endsWith("-")) {
    return 0;
  }
  if (LEGITIMATE_REDUPLICATIONS.has(core.toLowerCase())) return 0;
  const parts = core.split("-");
  if (
    parts.length < 2 ||
    parts.some((p, idx) => !p || !(idx === parts.length - 1 ? /^[A-Za-z][A-Za-z']*$/ : /^[A-Za-z]+$/).test(p))
  ) {
    return 0;
  }
  let count = 0;
  const kept = [...parts];
  let i = 0;
  while (i < kept.length - 1) {
    const aLow = kept[i].toLowerCase();
    const bLow = kept[i + 1].toLowerCase();
    const exactShortRepeat = aLow === bLow && aLow.length <= 3;
    const isPrefixRestart =
      aLow.length >= 1 &&
      aLow.length <= 3 &&
      bLow.length > aLow.length &&
      bLow.startsWith(aLow) &&
      !(aLow === "re" && bLow.length >= 3);
    if (exactShortRepeat || isPrefixRestart) {
      kept.splice(i, 1);
      count++;
    } else {
      i++;
    }
  }
  return count;
}

export function sanitizeTranscriptSegments(segments) {
  if (!Array.isArray(segments)) return [];
  return segments
    .slice(0, 500)
    .filter((seg) => seg && typeof seg === "object")
    .map((seg) => ({
      rawText: typeof seg.rawText === "string" ? seg.rawText : "",
      formattedText: typeof seg.formattedText === "string" ? seg.formattedText : "",
      startedAt: Number.isFinite(seg.startedAt) ? seg.startedAt : 0,
      endedAt: Number.isFinite(seg.endedAt) ? seg.endedAt : 0,
      pauseBeforeMs: Number.isFinite(seg.pauseBeforeMs) ? Math.max(0, seg.pauseBeforeMs) : 0,
      isFinal: Boolean(seg.isFinal),
    }));
}

export function computeFluencyMetrics(rawTranscript, transcriptSegments = [], timeTakenSeconds = 0) {
  const rawTokens = String(rawTranscript || "").trim().split(/\s+/).filter(Boolean);
  const fillerWords = [];
  let stutterCount = 0;
  const withoutFillers = [];

  for (const tok of rawTokens) {
    const prevNorm = withoutFillers.length > 0 ? normalizeWord(withoutFillers[withoutFillers.length - 1]) : "";
    if (isHesitationToken(tok, prevNorm)) {
      fillerWords.push(getCoreRaw(tok).toLowerCase());
      continue;
    }
    stutterCount += countHyphenStutters(tok);
    withoutFillers.push(tok);
  }

  // Space-separated stutter fragments
  const afterStutters = [...withoutFillers];
  let idx = 0;
  while (idx < afterStutters.length - 1) {
    const rawCurr = afterStutters[idx];
    const rawNext = afterStutters[idx + 1];
    const currHasTrailingHyphen = /^[A-Za-z]+-$/.test(rawCurr);
    const currClean = getCoreRaw(rawCurr).toLowerCase();
    const nextClean = getCoreRaw(rawNext).toLowerCase();
    if (!currClean || !nextClean || !/^[a-z]+$/.test(currClean) || !/^[a-z]/.test(nextClean)) {
      idx++;
      continue;
    }
    const isTrailingHyphenFragment =
      currHasTrailingHyphen &&
      currClean.length <= 4 &&
      nextClean.startsWith(currClean) &&
      !(currClean === "re" && nextClean.length >= 3);
    const isBareSingleLetterStutter =
      !currHasTrailingHyphen &&
      currClean.length === 1 &&
      currClean !== "a" &&
      currClean !== "i" &&
      !/[.,!?;:]/.test(rawCurr) &&
      rawCurr === rawCurr.toLowerCase() &&
      nextClean.startsWith(currClean);
    if (isTrailingHyphenFragment || isBareSingleLetterStutter) {
      afterStutters.splice(idx, 1);
      stutterCount++;
      if (idx > 0) idx--;
    } else {
      idx++;
    }
  }

  // Immediate word & short phrase repetitions
  const deduped = [...afterStutters];
  let repetitionCount = 0;
  let changed = true;
  while (changed) {
    changed = false;
    for (const span of [3, 2]) {
      for (let i = 0; i <= deduped.length - span * 2; i++) {
        let match = true;
        let hasPunct = false;
        let allNums = true;
        for (let k = 0; k < span; k++) {
          const left = deduped[i + k];
          const right = deduped[i + span + k];
          const ln = normalizeWord(left);
          const rn = normalizeWord(right);
          if (!ln || !rn || ln !== rn) {
            match = false;
            break;
          }
          if (!isPureNumber(ln)) allNums = false;
          if (hasAnyTrailingPunct(left) || (k < span - 1 && hasAnyTrailingPunct(right))) {
            hasPunct = true;
            break;
          }
        }
        if (match && !hasPunct && !allNums) {
          deduped.splice(i, span);
          repetitionCount++;
          changed = true;
          break;
        }
      }
      if (changed) break;
    }
    if (changed) continue;
    for (let i = 0; i < deduped.length - 1; i++) {
      const left = deduped[i];
      const right = deduped[i + 1];
      const ln = normalizeWord(left);
      const rn = normalizeWord(right);
      if (!ln || ln !== rn || hasAnyTrailingPunct(left) || isPureNumber(ln)) continue;
      if (INTENTIONAL_SINGLE_REPEATS.has(ln)) continue;
      if (ln === "so") {
        const prevNorm = i > 0 ? normalizeWord(deduped[i - 1]) : "";
        const nextIsEnd = i + 2 >= deduped.length;
        if (
          nextIsEnd ||
          ["was", "is", "are", "were", "be", "been", "felt", "feels", "looks", "looked", "seems", "seemed", "just", "pretty"].includes(prevNorm)
        ) {
          continue;
        }
      }
      deduped.splice(i, 1);
      repetitionCount++;
      changed = true;
      break;
    }
  }

  const pauses = [];
  for (const seg of transcriptSegments) {
    if (typeof seg?.pauseBeforeMs === "number" && seg.pauseBeforeMs >= COMMA_PAUSE_MS) {
      pauses.push(seg.pauseBeforeMs);
    }
  }

  const rawWordCount = rawTokens.length;
  const cleanedWordCount = deduped.length;
  const fillerCount = fillerWords.length;
  const fillerRate = rawWordCount > 0 ? Number((fillerCount / rawWordCount).toFixed(3)) : 0;
  const longPauseCount = pauses.filter((p) => p >= SENTENCE_PAUSE_MS).length;
  const longestPauseMs = pauses.length ? Math.max(...pauses) : 0;
  const wordsPerMinute = timeTakenSeconds > 0 && rawWordCount > 0
    ? Math.round((rawWordCount / timeTakenSeconds) * 60)
    : 0;

  return {
    fillerCount,
    fillerWords,
    stutterCount,
    repetitionCount,
    rawWordCount,
    cleanedWordCount,
    fillerRate,
    pauseCount: pauses.length,
    longPauseCount,
    longestPauseMs,
    wordsPerMinute,
  };
}
