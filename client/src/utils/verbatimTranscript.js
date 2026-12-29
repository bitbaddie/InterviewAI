// Deterministic intelligent verbatim transcription utilities.
// Preserves exact candidate wording, sentence structure, vocabulary, and
// conversational expressions while removing non-lexical hesitations,
// accidental stutters, and immediate repetitions. Never paraphrases or rewrites.

export const SENTENCE_PAUSE_MS = 1200;
export const LONG_SENTENCE_PAUSE_MS = 2200;
export const COMMA_PAUSE_MS = 500;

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

const DANGLING_END_WORDS = new Set([
  "a", "an", "the", "to", "of", "in", "on", "at", "for", "with", "by", "from",
  "as", "into", "onto", "about", "between", "through", "during", "before",
  "after", "and", "but", "or", "nor", "yet", "so", "because", "although",
  "though", "while", "if", "unless", "until", "since", "that", "which", "who",
  "whom", "whose", "my", "your", "our", "their", "his", "her", "its", "this",
  "these", "those", "is", "are", "was", "were", "be", "been", "being", "have",
  "has", "had", "do", "does", "did", "will", "would", "can", "could", "should",
  "may", "might", "must", "like", "very", "really", "just",
]);

const SINGLE_START_MARKERS = new Set([
  "well", "actually", "basically", "honestly", "obviously", "personally",
  "generally", "usually", "initially", "eventually", "finally", "fortunately",
  "unfortunately", "however", "therefore", "meanwhile", "otherwise", "anyway",
  "anyways", "secondly", "thirdly", "lastly", "overall", "plus", "yeah", "yes",
  "yep", "no", "nope", "okay", "ok", "sure",
]);

const CONDITIONAL_START_MARKERS = {
  first: new Set(["i", "we", "you", "they", "he", "she", "it", "there", "let's"]),
  second: new Set(["i", "we", "you", "they", "he", "she", "it", "there", "let's"]),
  third: new Set(["i", "we", "you", "they", "he", "she", "it", "there", "let's"]),
  right: null, // handled with exclusion set below
};

const RIGHT_NO_COMMA_NEXT = new Set([
  "now", "after", "away", "here", "there", "before", "back", "into", "onto",
  "out", "up", "down", "around", "next", "then", "on", "in", "at", "to",
  "from", "with", "off", "over", "under", "through", "about", "so", "as",
]);

const MULTI_START_MARKERS = [
  ["at", "the", "end", "of", "the", "day"],
  ["on", "the", "other", "hand"],
  ["at", "the", "same", "time"],
  ["in", "the", "meantime"],
  ["other", "than", "that"],
  ["apart", "from", "that"],
  ["to", "be", "honest"],
  ["to", "be", "fair"],
  ["in", "my", "opinion"],
  ["in", "my", "experience"],
  ["by", "the", "way"],
  ["as", "a", "result"],
  ["first", "of", "all"],
  ["second", "of", "all"],
  ["in", "addition"],
  ["for", "example"],
  ["for", "instance"],
  ["in", "fact"],
  ["in", "general"],
  ["in", "short"],
  ["in", "conclusion"],
  ["of", "course"],
  ["so", "basically"],
  ["so", "yeah"],
  ["so", "actually"],
  ["you", "know"],
  ["i", "mean"],
  ["after", "that"],
];

const SENTENCE_BREAK_PHRASES = [
  ["on", "the", "other", "hand"],
  ["in", "the", "meantime"],
  ["first", "of", "all"],
  ["second", "of", "all"],
  ["by", "the", "way"],
  ["as", "a", "result"],
  ["in", "addition"],
  ["for", "example"],
  ["for", "instance"],
  ["in", "conclusion"],
];

const MID_CLAUSE_DISCOURSE_PHRASES = [
  ["at", "the", "end", "of", "the", "day"],
  ["at", "the", "same", "time"],
  ["in", "my", "experience"],
  ["in", "my", "opinion"],
  ["to", "be", "honest"],
  ["to", "be", "fair"],
  ["so", "basically"],
  ["so", "actually"],
  ["so", "yeah"],
  ["in", "fact"],
  ["i", "mean"],
];

const YOU_KNOW_PREV_BLOCK = new Set([
  "do", "did", "does", "if", "that", "let", "lets", "let's", "as", "would",
  "could", "should", "will", "can", "don't", "didn't", "doesn't", "won't",
  "can't", "couldn't", "wouldn't", "shouldn't", "all", "what", "who", "when",
  "where", "why", "how", "to", "which", "since", "because", "once", "until",
  "whether", "when", "whenever",
]);

const YOU_KNOW_NEXT_BLOCK = new Set([
  "what", "how", "why", "that", "when", "where", "who", "whom", "whose",
  "which", "whether", "if", "about", "the", "a", "an", "this", "these",
  "those", "my", "our", "your", "his", "her", "their", "its", "him", "them",
  "me", "us", "more", "better", "everything", "nothing", "something",
]);

const CONJUNCTIONS = new Set(["and", "but", "or", "nor", "yet", "so"]);

const CLAUSE_SUBJECTS = new Set([
  "i", "i'm", "i've", "i'll", "i'd", "we", "we're", "we've", "we'll", "we'd",
  "you", "you're", "you've", "you'll", "you'd", "they", "they're", "they've",
  "they'll", "they'd", "he", "he's", "she", "she's", "it", "it's", "that",
  "that's", "this", "there", "there's", "our", "my", "the", "a", "an", "when",
  "if", "in", "actually", "eventually", "unfortunately",
]);

const SO_NO_COMMA_NEXT = new Set([
  "basically", "yeah", "actually", "that", "much", "many", "far", "good",
  "fast", "slow", "well", "long", "really", "very", "hard", "easy", "big",
  "small", "high", "low", "on", "forth", "called",
]);

const QUESTION_WH_WORDS = new Set([
  "who", "what", "when", "where", "why", "how", "which", "whose", "whom",
]);

const QUESTION_WH_CONTRACTIONS = new Set([
  "what's", "who's", "where's", "when's", "why's", "how's",
  "what're", "who're", "where're", "when're", "why're", "how're",
  "what'd", "who'd", "where'd", "when'd", "why'd", "how'd",
]);

const QUESTION_WH_AUX = new Set([
  "is", "are", "was", "were", "do", "does", "did", "can", "could", "would",
  "should", "will", "shall", "have", "has", "had", "about", "else", "if",
  "kind", "sort", "type", "time", "long", "many", "much", "often", "far",
]);

const QUESTION_YN_AUX = new Set([
  "can", "could", "would", "should", "will", "shall", "do", "does", "did",
  "is", "are", "was", "were", "have", "has", "had", "don't", "doesn't",
  "didn't", "can't", "couldn't", "wouldn't", "shouldn't", "won't", "isn't",
  "aren't", "wasn't", "weren't",
]);

const QUESTION_YN_SUBJECTS = new Set([
  "you", "we", "i", "it", "that", "this", "they", "he", "she", "there",
  "your", "my", "our", "the", "a", "an", "anyone", "anybody", "everyone",
  "everybody", "someone", "somebody",
]);

const TAG_QUESTION_ENDINGS = [
  ["don't", "you", "think"],
  ["isn't", "that", "right"],
  ["wouldn't", "you", "say"],
  ["isn't", "it"],
  ["doesn't", "it"],
  ["didn't", "it"],
  ["won't", "it"],
  ["can't", "we"],
  ["aren't", "they"],
  ["makes", "sense"],
  ["make", "sense"],
  ["right"],
  ["correct"],
];

function splitToken(raw) {
  const match = raw.match(/^([^A-Za-z0-9']*)([A-Za-z0-9'’\-\u00C0-\u024F]*)([^A-Za-z0-9']*)$/);
  if (!match) return { lead: "", core: raw, trail: "" };
  return { lead: match[1], core: match[2], trail: match[3] };
}

export function normalizeWord(word) {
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

function hasTrailingSentencePunct(token) {
  return /[.!?]["')\]]*$/.test(token);
}

function hasAnyTrailingPunct(token) {
  return /[.,!?;:]["')\]]*$/.test(token);
}

function capitalizeWord(word) {
  if (!word) return word;
  const match = word.match(/^([^A-Za-z\u00C0-\u024F]*)([A-Za-z\u00C0-\u024F])(.*)$/);
  if (!match) return word;
  const [, lead, first, rest] = match;
  // Preserve intentional lowercase-start identifiers like iOS, macOS, eBay, useState.
  if (first === first.toLowerCase() && /[A-Z]/.test(rest)) return word;
  return lead + first.toUpperCase() + rest;
}

function isCapitalized(word) {
  const match = word.match(/^[^A-Za-z\u00C0-\u024F]*([A-Za-z\u00C0-\u024F])/);
  return !!match && match[1] === match[1].toUpperCase() && match[1] !== match[1].toLowerCase();
}

function matchesPhrase(norms, start, phrase) {
  if (start + phrase.length > norms.length) return false;
  for (let i = 0; i < phrase.length; i++) {
    if (norms[start + i] !== phrase[i]) return false;
  }
  return true;
}

export function isHesitationToken(token, prevNorm = "") {
  const core = getCoreRaw(token);
  if (!core || core.includes("-") || core.includes("_")) return false;
  if (!HESITATION_PATTERN.test(core)) return false;
  const lower = core.toLowerCase();
  // Preserve uppercase acronym "ER" (Emergency Room).
  if (core === "ER") return false;
  // Preserve the verb "err" in phrases like "to err".
  if (lower === "err" && prevNorm === "to") return false;
  return true;
}

function cleanHyphenStutter(token) {
  const { lead, core, trail } = splitToken(token);
  if (!core || !core.includes("-") || core.startsWith("-") || core.endsWith("-")) {
    return { token, stutterCount: 0 };
  }
  if (LEGITIMATE_REDUPLICATIONS.has(core.toLowerCase())) {
    return { token, stutterCount: 0 };
  }
  const parts = core.split("-");
  if (
    parts.length < 2 ||
    parts.some((p, idx) => !p || !(idx === parts.length - 1 ? /^[A-Za-z][A-Za-z']*$/ : /^[A-Za-z]+$/).test(p))
  ) {
    return { token, stutterCount: 0 };
  }

  let kept = [...parts];
  let stutterCount = 0;
  let inheritCap = false;

  let i = 0;
  while (i < kept.length - 1) {
    const a = kept[i];
    const b = kept[i + 1];
    const aLow = a.toLowerCase();
    const bLow = b.toLowerCase();

    const exactShortRepeat = aLow === bLow && aLow.length <= 3;
    const isPrefixRestart =
      aLow.length >= 1 &&
      aLow.length <= 3 &&
      bLow.length > aLow.length &&
      bLow.startsWith(aLow) &&
      !(aLow === "re" && bLow.length >= 3);

    if (exactShortRepeat || isPrefixRestart) {
      if (isCapitalized(a)) inheritCap = true;
      kept.splice(i, 1);
      stutterCount++;
      // Keep index to catch chains like "st-st-state" or "w-w-we".
    } else {
      i++;
    }
  }

  if (stutterCount === 0) return { token, stutterCount: 0 };
  let rebuilt = kept.join("-");
  if (inheritCap) rebuilt = capitalizeWord(rebuilt);
  return { token: lead + rebuilt + trail, stutterCount };
}

function removeSpaceStutters(tokens) {
  const out = [...tokens];
  let stutterCount = 0;
  let i = 0;
  while (i < out.length - 1) {
    const rawCurr = out[i];
    const rawNext = out[i + 1];
    const currHasTrailingHyphen = /^[A-Za-z]+-$/.test(rawCurr);
    const currClean = getCoreRaw(rawCurr).toLowerCase();
    const nextClean = getCoreRaw(rawNext).toLowerCase();

    if (!currClean || !nextClean || !/^[a-z]+$/.test(currClean) || !/^[a-z]/.test(nextClean)) {
      i++;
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
      const cap = isCapitalized(rawCurr);
      out[i + 1] = cap ? capitalizeWord(rawNext) : rawNext;
      out.splice(i, 1);
      stutterCount++;
      // Re-check backward in case of "s s so"
      if (i > 0) i--;
    } else {
      i++;
    }
  }
  return { tokens: out, stutterCount };
}

function isPureNumber(norm) {
  return /^\d+$/.test(norm);
}

function removeImmediateRepetitions(tokens) {
  let out = [...tokens];
  let repetitionCount = 0;
  let changed = true;

  while (changed) {
    changed = false;

    // Multi-word immediate repetitions (3-word, then 2-word)
    for (const span of [3, 2]) {
      for (let i = 0; i <= out.length - span * 2; i++) {
        let match = true;
        let hasPunct = false;
        let allNums = true;
        for (let k = 0; k < span; k++) {
          const left = out[i + k];
          const right = out[i + span + k];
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
          if (isCapitalized(out[i])) {
            out[i + span] = capitalizeWord(out[i + span]);
          }
          out.splice(i, span);
          repetitionCount++;
          changed = true;
          break;
        }
      }
      if (changed) break;
    }
    if (changed) continue;

    // Single-word immediate repetitions
    for (let i = 0; i < out.length - 1; i++) {
      const left = out[i];
      const right = out[i + 1];
      const ln = normalizeWord(left);
      const rn = normalizeWord(right);
      if (!ln || ln !== rn) continue;
      if (hasAnyTrailingPunct(left)) continue;
      if (isPureNumber(ln)) continue;
      if (INTENTIONAL_SINGLE_REPEATS.has(ln)) continue;
      if (ln === "so") {
        const prevNorm = i > 0 ? normalizeWord(out[i - 1]) : "";
        const nextIsEnd = i + 2 >= out.length;
        if (
          nextIsEnd ||
          ["was", "is", "are", "were", "be", "been", "felt", "feels", "looks", "looked", "seems", "seemed", "just", "pretty"].includes(prevNorm)
        ) {
          continue;
        }
      }
      if (isCapitalized(left)) {
        out[i + 1] = capitalizeWord(right);
      }
      out.splice(i, 1);
      repetitionCount++;
      changed = true;
      break;
    }
  }

  return { tokens: out, repetitionCount };
}

// Trim immediate repetitions at the boundary between a finalized segment
// (kept immutable) and a newly arriving segment.
function trimBoundaryRepetition(previousFormattedText, incomingTokens) {
  if (!previousFormattedText || incomingTokens.length === 0) {
    return { tokens: incomingTokens, repetitionCount: 0 };
  }
  const prevTrimmed = previousFormattedText.trim();
  if (/[.,!?;:]["')\]]*$/.test(prevTrimmed)) {
    return { tokens: incomingTokens, repetitionCount: 0 };
  }
  const prevWords = prevTrimmed.split(/\s+/).filter(Boolean).map(normalizeWord).filter(Boolean);
  if (prevWords.length === 0) return { tokens: incomingTokens, repetitionCount: 0 };

  const incomingNorms = incomingTokens.map(normalizeWord);
  for (let span = Math.min(3, prevWords.length, incomingTokens.length); span >= 1; span--) {
    const tail = prevWords.slice(-span);
    const head = incomingNorms.slice(0, span);
    if (!head.every((w, i) => w && w === tail[i])) continue;
    if (head.every(isPureNumber)) continue;
    if (span === 1 && INTENTIONAL_SINGLE_REPEATS.has(head[0])) continue;
    if (span === 1 && head[0] === "so" && incomingTokens.length === 1) continue;
    // Avoid trimming across punctuation inside the repeated incoming span.
    if (span > 1 && incomingTokens.slice(0, span - 1).some(hasAnyTrailingPunct)) continue;
    return {
      tokens: incomingTokens.slice(span),
      repetitionCount: 1,
    };
  }
  return { tokens: incomingTokens, repetitionCount: 0 };
}

export function cleanRawTokens(rawText) {
  const rawTokens = String(rawText || "").trim().split(/\s+/).filter(Boolean);
  const fillerWords = [];
  let stutterCount = 0;

  // 1. Remove non-lexical hesitation sounds
  const withoutFillers = [];
  for (let i = 0; i < rawTokens.length; i++) {
    const prevNorm = withoutFillers.length > 0 ? normalizeWord(withoutFillers[withoutFillers.length - 1]) : "";
    const tok = rawTokens[i];
    if (isHesitationToken(tok, prevNorm)) {
      fillerWords.push(getCoreRaw(tok).toLowerCase());
      continue;
    }
    const { token: destuttered, stutterCount: sc } = cleanHyphenStutter(tok);
    stutterCount += sc;
    withoutFillers.push(destuttered);
  }

  // 2. Remove space-separated stutter fragments
  const spaceRes = removeSpaceStutters(withoutFillers);
  stutterCount += spaceRes.stutterCount;

  // 3. Remove immediate word and short-phrase repetitions
  const repRes = removeImmediateRepetitions(spaceRes.tokens);

  return {
    tokens: repRes.tokens,
    fillerWords,
    fillerCount: fillerWords.length,
    stutterCount,
    repetitionCount: repRes.repetitionCount,
    rawWordCount: rawTokens.length,
    cleanedWordCount: repRes.tokens.length,
  };
}

function normalizePronounI(token) {
  return token.replace(/^([^A-Za-z']*)i(?=(?:'(?:m|ve|ll|d|ma))?[^A-Za-z']*$)/, "$1I");
}

function appendPunct(token, punct) {
  if (!token) return token;
  if (/[.,!?;:]["')\]]*$/.test(token)) return token;
  const closeMatch = token.match(/^(.*?)([)"'\]]*)$/);
  return closeMatch[1] + punct + closeMatch[2];
}

function replaceTrailingComma(token, punct) {
  return token.replace(/,([)"'\]]*)$/, punct + "$1");
}

function endsOnDanglingWord(text) {
  const words = String(text || "").trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return false;
  const last = normalizeWord(words[words.length - 1]);
  return DANGLING_END_WORDS.has(last);
}

export function isQuestionSentence(text) {
  const trimmed = String(text || "").trim();
  if (!trimmed) return false;
  if (/\?["')\]]*$/.test(trimmed)) return true;

  // Take only the last sentence fragment
  const parts = trimmed.split(/(?<=[.!])\s+/);
  const lastSentence = parts[parts.length - 1].replace(/[.!,;:]+$/, "").trim();
  const words = lastSentence.split(/\s+/).map(normalizeWord).filter(Boolean);
  if (words.length < 2) return false;

  // Tag questions at the end of a sentence
  if (words.length >= 3) {
    for (const tag of TAG_QUESTION_ENDINGS) {
      if (words.length > tag.length && tag.every((w, i) => words[words.length - tag.length + i] === w)) {
        // Ensure a comma or short pause before single-word "right" / "correct"
        if (tag.length === 1) {
          const rawWords = lastSentence.split(/\s+/).filter(Boolean);
          const beforeTag = rawWords[rawWords.length - 2] || "";
          if (beforeTag.endsWith(",")) return true;
        } else {
          return true;
        }
      }
    }
  }

  const first = words[0];
  const second = words[1];
  if (QUESTION_WH_CONTRACTIONS.has(first)) return true;
  if (QUESTION_WH_WORDS.has(first) && QUESTION_WH_AUX.has(second)) return true;
  if (QUESTION_YN_AUX.has(first) && QUESTION_YN_SUBJECTS.has(second)) return true;
  return false;
}

function applyPunctuationAndCapitalization(tokens, { startOfSentence = true } = {}) {
  if (tokens.length === 0) return [];
  const out = tokens.map(normalizePronounI);
  const norms = out.map(normalizeWord);

  let sentenceStart = startOfSentence;
  let wordsInSentence = 0;

  for (let i = 0; i < out.length; i++) {
    const norm = norms[i];
    const prevNorm = i > 0 ? norms[i - 1] : "";
    const prevHasPunct = i > 0 && hasAnyTrailingPunct(out[i - 1]);
    const prevHasSentPunct = i > 0 && hasTrailingSentencePunct(out[i - 1]);

    if (prevHasSentPunct) {
      sentenceStart = true;
      wordsInSentence = 0;
    }

    // Capitalize sentence start
    if (sentenceStart) {
      out[i] = capitalizeWord(out[i]);
    }

    // Multi-word sentence-start discourse markers (add comma after)
    if (sentenceStart) {
      let matched = false;
      for (const phrase of MULTI_START_MARKERS) {
        if (matchesPhrase(norms, i, phrase)) {
          const endIdx = i + phrase.length - 1;
          // Guard "you know" when acting as literal verb ("You know the answer", "You know what...")
          if (phrase.length === 2 && phrase[0] === "you" && phrase[1] === "know") {
            const nextNorm = endIdx + 1 < norms.length ? norms[endIdx + 1] : "";
            if (!nextNorm || YOU_KNOW_NEXT_BLOCK.has(nextNorm)) {
              break;
            }
          }
          if (endIdx < out.length - 1 && !hasAnyTrailingPunct(out[endIdx])) {
            out[endIdx] = appendPunct(out[endIdx], ",");
          }
          i = endIdx;
          wordsInSentence += phrase.length;
          sentenceStart = false;
          matched = true;
          break;
        }
      }
      if (matched) continue;

      // Single-word sentence-start discourse markers
      if (i < out.length - 1 && !hasAnyTrailingPunct(out[i])) {
        const nextNorm = norms[i + 1];
        if (SINGLE_START_MARKERS.has(norm)) {
          out[i] = appendPunct(out[i], ",");
        } else if (norm === "right" && !RIGHT_NO_COMMA_NEXT.has(nextNorm)) {
          out[i] = appendPunct(out[i], ",");
        } else if (CONDITIONAL_START_MARKERS[norm]?.has(nextNorm)) {
          out[i] = appendPunct(out[i], ",");
        }
      }
      sentenceStart = false;
      wordsInSentence = 1;
      continue;
    }

    // Mid-sentence strong sentence-break phrases (when preceded by a substantive clause)
    if (wordsInSentence >= 5 && !prevHasPunct && !CONJUNCTIONS.has(prevNorm) && !DANGLING_END_WORDS.has(prevNorm)) {
      let brokeSentence = false;
      for (const phrase of SENTENCE_BREAK_PHRASES) {
        if (matchesPhrase(norms, i, phrase)) {
          const endIdx = i + phrase.length - 1;
          const prevTerm = isQuestionSentence(out.slice(0, i).join(" ")) ? "?" : ".";
          out[i - 1] = appendPunct(out[i - 1], prevTerm);
          out[i] = capitalizeWord(out[i]);
          if (endIdx < out.length - 1 && !hasAnyTrailingPunct(out[endIdx])) {
            out[endIdx] = appendPunct(out[endIdx], ",");
          }
          i = endIdx;
          wordsInSentence = phrase.length;
          sentenceStart = false;
          brokeSentence = true;
          break;
        }
      }
      if (brokeSentence) continue;
    }

    // Mid-sentence conversational discourse phrases (retain verbatim, bracket with commas)
    if (wordsInSentence >= 2 && !prevHasSentPunct) {
      let matchedMid = false;
      for (const phrase of MID_CLAUSE_DISCOURSE_PHRASES) {
        if (matchesPhrase(norms, i, phrase)) {
          const endIdx = i + phrase.length - 1;
          if (!prevHasPunct && !CONJUNCTIONS.has(prevNorm) && wordsInSentence >= 3) {
            out[i - 1] = appendPunct(out[i - 1], ",");
          }
          if (endIdx < out.length - 1 && !hasAnyTrailingPunct(out[endIdx])) {
            out[endIdx] = appendPunct(out[endIdx], ",");
          }
          i = endIdx;
          wordsInSentence += phrase.length;
          matchedMid = true;
          break;
        }
      }
      if (matchedMid) continue;

      // Mid-sentence/trailing "you know" as conversational expression
      if (
        norm === "you" &&
        i + 1 < norms.length &&
        norms[i + 1] === "know" &&
        !YOU_KNOW_PREV_BLOCK.has(prevNorm)
      ) {
        const nextNorm = i + 2 < norms.length ? norms[i + 2] : "";
        const isTrailing = i + 2 === out.length;
        const isParenthetical = !isTrailing && !YOU_KNOW_NEXT_BLOCK.has(nextNorm);
        if (isTrailing && !prevHasPunct && wordsInSentence >= 3) {
          out[i - 1] = appendPunct(out[i - 1], ",");
        } else if (isParenthetical) {
          if (!prevHasPunct && !CONJUNCTIONS.has(prevNorm) && wordsInSentence >= 3) {
            out[i - 1] = appendPunct(out[i - 1], ",");
          }
          if (!hasAnyTrailingPunct(out[i + 1])) {
            out[i + 1] = appendPunct(out[i + 1], ",");
          }
          i = i + 1;
          wordsInSentence += 2;
          continue;
        }
      }
    }

    // Comma before coordinating conjunctions joining clauses ("..., but we...", "..., so I...")
    if (i > 0 && i < out.length - 1 && !prevHasPunct && !CONJUNCTIONS.has(prevNorm)) {
      const nextNorm = norms[i + 1];
      if ((norm === "but" || norm === "yet") && wordsInSentence >= 4 && CLAUSE_SUBJECTS.has(nextNorm)) {
        out[i - 1] = appendPunct(out[i - 1], ",");
      } else if (
        norm === "so" &&
        wordsInSentence >= 5 &&
        !SO_NO_COMMA_NEXT.has(nextNorm) &&
        CLAUSE_SUBJECTS.has(nextNorm) &&
        !DANGLING_END_WORDS.has(prevNorm)
      ) {
        out[i - 1] = appendPunct(out[i - 1], ",");
      }
    }

    // Trailing tag question comma (", right", ", correct", ", isn't it", etc.)
    if (i === out.length - 1 && wordsInSentence >= 3 && !prevHasPunct) {
      if (norm === "right" || norm === "correct") {
        out[i - 1] = appendPunct(out[i - 1], ",");
      }
    }
    if (
      i === out.length - 2 &&
      wordsInSentence >= 3 &&
      !prevHasPunct &&
      ((norm === "isn't" && norms[i + 1] === "it") ||
        (norm === "doesn't" && norms[i + 1] === "it") ||
        (norm === "didn't" && norms[i + 1] === "it") ||
        (norm === "won't" && norms[i + 1] === "it"))
    ) {
      out[i - 1] = appendPunct(out[i - 1], ",");
    }

    wordsInSentence++;
  }

  return out;
}

function closeSegmentPunctuation(text, { forceTerminal = false, pauseMs = 0 } = {}) {
  const trimmed = String(text || "").trim();
  if (!trimmed) return { text: "", endsSentence: false };
  if (/[.!?]["')\]]*$/.test(trimmed)) {
    return { text: trimmed, endsSentence: true };
  }

  const wordCount = trimmed.split(/\s+/).filter(Boolean).length;
  const dangling = endsOnDanglingWord(trimmed);
  const shouldCloseSentence =
    forceTerminal ||
    (pauseMs >= LONG_SENTENCE_PAUSE_MS && wordCount >= 2) ||
    (pauseMs >= SENTENCE_PAUSE_MS && wordCount >= 3 && !dangling);

  if (shouldCloseSentence) {
    const term = isQuestionSentence(trimmed) ? "?" : ".";
    if (/,["')\]]*$/.test(trimmed)) {
      return { text: replaceTrailingComma(trimmed, term), endsSentence: true };
    }
    return { text: appendPunct(trimmed, term), endsSentence: true };
  }

  if (pauseMs >= COMMA_PAUSE_MS && !/[,;:]["')\]]*$/.test(trimmed)) {
    return { text: appendPunct(trimmed, ","), endsSentence: false };
  }

  return { text: trimmed, endsSentence: false };
}

export function formatIntelligentVerbatim(rawText, options = {}) {
  const { finalize = true, startOfSentence = true } = options;
  const cleaned = cleanRawTokens(rawText);
  if (cleaned.tokens.length === 0) return "";
  const formatted = applyPunctuationAndCapitalization(cleaned.tokens, { startOfSentence }).join(" ");
  if (!finalize) return formatted;
  return closeSegmentPunctuation(formatted, { forceTerminal: true }).text;
}

export function joinTranscript(previous, incoming) {
  const a = String(previous || "").trim().split(/\s+/).filter(Boolean);
  const b = String(incoming || "").trim().split(/\s+/).filter(Boolean);
  if (a.length === 0) return b.join(" ");
  if (b.length === 0) return a.join(" ");
  const left = a.map(normalizeWord);
  const right = b.map(normalizeWord);
  for (let n = Math.min(a.length, b.length); n >= 4; n--) {
    if (left.slice(-n).every((word, i) => word === right[i])) {
      return [...a, ...b.slice(n)].join(" ");
    }
  }
  return [...a, ...b].join(" ");
}

function trimOverlapIncoming(previousText, incomingText) {
  const a = String(previousText || "").trim().split(/\s+/).filter(Boolean);
  const b = String(incomingText || "").trim().split(/\s+/).filter(Boolean);
  if (a.length === 0 || b.length === 0) return b.join(" ");
  const left = a.map(normalizeWord);
  const right = b.map(normalizeWord);
  for (let n = Math.min(a.length, b.length); n >= 4; n--) {
    if (left.slice(-n).every((word, i) => word === right[i])) {
      return b.slice(n).join(" ");
    }
  }
  return b.join(" ");
}

export function readRecognitionResults(results) {
  let final = "", draft = "";
  for (let i = 0; i < results.length; i++) {
    const text = results[i][0]?.transcript || "";
    if (results[i].isFinal) final = joinTranscript(final, text);
    else draft = joinTranscript(draft, text);
  }
  return joinTranscript(final, draft);
}

// Compute fluency metrics directly from raw transcript & pause metadata.
export function computeFluencyMetrics(rawTranscript, transcriptSegments = [], timeTakenSeconds = 0) {
  const cleaned = cleanRawTokens(rawTranscript);
  const pauses = [];
  for (const seg of transcriptSegments) {
    if (typeof seg?.pauseBeforeMs === "number" && seg.pauseBeforeMs >= COMMA_PAUSE_MS) {
      pauses.push(seg.pauseBeforeMs);
    }
  }
  const longPauseCount = pauses.filter((p) => p >= SENTENCE_PAUSE_MS).length;
  const longestPauseMs = pauses.length ? Math.max(...pauses) : 0;
  const fillerRate = cleaned.rawWordCount > 0
    ? Number((cleaned.fillerCount / cleaned.rawWordCount).toFixed(3))
    : 0;
  const wordsPerMinute = timeTakenSeconds > 0 && cleaned.rawWordCount > 0
    ? Math.round((cleaned.rawWordCount / timeTakenSeconds) * 60)
    : 0;

  return {
    fillerCount: cleaned.fillerCount,
    fillerWords: cleaned.fillerWords,
    stutterCount: cleaned.stutterCount,
    repetitionCount: cleaned.repetitionCount,
    rawWordCount: cleaned.rawWordCount,
    cleanedWordCount: cleaned.cleanedWordCount,
    fillerRate,
    pauseCount: pauses.length,
    longPauseCount,
    longestPauseMs,
    wordsPerMinute,
  };
}

// Progressive live transcript session that preserves stable finalized segments,
// tracks pause durations between utterances, and maintains raw vs intelligent
// verbatim transcripts separately.
export function createTranscriptSession() {
  let rawFinalSegments = [];
  let formattedFinalSegments = [];
  let rawInterim = "";
  let interimStartedAt = null;
  let lastSpeechEndedAt = null;
  let pendingSpeechStartAt = null;
  let committedFinalIndex = 0;

  function getLastRawText() {
    return rawFinalSegments.map((s) => s.rawText).join(" ").trim();
  }

  function getRawTranscript() {
    const finalized = getLastRawText();
    if (!rawInterim) return finalized;
    return joinTranscript(finalized, rawInterim);
  }

  function sealPreviousBoundary(pauseMs) {
    if (formattedFinalSegments.length === 0) return;
    const lastIdx = formattedFinalSegments.length - 1;
    const lastSeg = formattedFinalSegments[lastIdx];
    if (lastSeg.endsSentence) return;
    const closed = closeSegmentPunctuation(lastSeg.text, { pauseMs });
    if (closed.text !== lastSeg.text || closed.endsSentence !== lastSeg.endsSentence) {
      formattedFinalSegments[lastIdx] = {
        ...lastSeg,
        text: closed.text,
        endsSentence: closed.endsSentence,
      };
    }
  }

  function commitFinalSegment(rawText, now) {
    const trimmed = trimOverlapIncoming(getLastRawText(), rawText).trim();
    if (!trimmed) return;

    const startedAt = interimStartedAt ?? pendingSpeechStartAt ?? now;
    const pauseBeforeMs = lastSpeechEndedAt != null ? Math.max(0, startedAt - lastSpeechEndedAt) : 0;

    // Only finalize the immediately preceding open boundary once.
    // All earlier finalized segments remain completely immutable.
    if (formattedFinalSegments.length > 0 && pauseBeforeMs >= COMMA_PAUSE_MS) {
      sealPreviousBoundary(pauseBeforeMs);
    }

    const prevFormatted = formattedFinalSegments.length > 0
      ? formattedFinalSegments[formattedFinalSegments.length - 1]
      : null;
    const startOfSentence = !prevFormatted || prevFormatted.endsSentence;

    const cleaned = cleanRawTokens(trimmed);
    const trimmedBoundary = prevFormatted && !prevFormatted.endsSentence && pauseBeforeMs < SENTENCE_PAUSE_MS
      ? trimBoundaryRepetition(prevFormatted.text, cleaned.tokens)
      : { tokens: cleaned.tokens, repetitionCount: 0 };

    const formattedText = trimmedBoundary.tokens.length > 0
      ? applyPunctuationAndCapitalization(trimmedBoundary.tokens, { startOfSentence }).join(" ")
      : "";

    const rawRecord = {
      rawText: trimmed,
      formattedText,
      startedAt,
      endedAt: now,
      pauseBeforeMs,
      isFinal: true,
    };
    rawFinalSegments.push(rawRecord);

    if (formattedText) {
      formattedFinalSegments.push({
        text: formattedText,
        endsSentence: hasTrailingSentencePunct(formattedText),
      });
    }

    rawInterim = "";
    interimStartedAt = null;
    pendingSpeechStartAt = null;
    lastSpeechEndedAt = now;
  }

  function getSnapshot() {
    const finalizedText = formattedFinalSegments.map((s) => s.text).join(" ").trim();
    const lastSeg = formattedFinalSegments.length > 0
      ? formattedFinalSegments[formattedFinalSegments.length - 1]
      : null;

    let interimFormatted = "";
    if (rawInterim) {
      const cleanedDraft = trimOverlapIncoming(getLastRawText(), rawInterim).trim();
      if (cleanedDraft) {
        const startAt = interimStartedAt ?? pendingSpeechStartAt ?? Date.now();
        const pauseBeforeMs = lastSpeechEndedAt != null ? Math.max(0, startAt - lastSpeechEndedAt) : 0;
        const prevEndsSentence = !lastSeg || lastSeg.endsSentence ||
          (pauseBeforeMs >= SENTENCE_PAUSE_MS && !endsOnDanglingWord(lastSeg.text));

        const cleaned = cleanRawTokens(cleanedDraft);
        const deduped = lastSeg && !lastSeg.endsSentence && pauseBeforeMs < SENTENCE_PAUSE_MS
          ? trimBoundaryRepetition(lastSeg.text, cleaned.tokens)
          : { tokens: cleaned.tokens };

        interimFormatted = deduped.tokens.length > 0
          ? applyPunctuationAndCapitalization(deduped.tokens, { startOfSentence: prevEndsSentence }).join(" ")
          : "";

        // Preview pause-based boundary before interim without mutating finalized segments
        if (lastSeg && !lastSeg.endsSentence && interimFormatted && pauseBeforeMs >= COMMA_PAUSE_MS) {
          const previewPrev = closeSegmentPunctuation(lastSeg.text, { pauseMs: pauseBeforeMs }).text;
          const earlier = formattedFinalSegments.slice(0, -1).map((s) => s.text).join(" ").trim();
          const combinedFinal = [earlier, previewPrev].filter(Boolean).join(" ");
          return {
            formattedTranscript: [combinedFinal, interimFormatted].filter(Boolean).join(" ").trim(),
            finalizedTranscript: combinedFinal,
            interimTranscript: interimFormatted,
            rawTranscript: getRawTranscript(),
            finalSegments: [...formattedFinalSegments],
            segments: [...rawFinalSegments],
          };
        }
      }
    }

    return {
      formattedTranscript: [finalizedText, interimFormatted].filter(Boolean).join(" ").trim(),
      finalizedTranscript: finalizedText,
      interimTranscript: interimFormatted,
      rawTranscript: getRawTranscript(),
      finalSegments: [...formattedFinalSegments],
      segments: [...rawFinalSegments],
    };
  }

  return {
    // Call whenever a new SpeechRecognition instance begins so per-instance indices reset
    // while all previously finalized segments remain intact.
    startRecognizer() {
      committedFinalIndex = 0;
    },

    markSpeechStart(now = Date.now()) {
      if (pendingSpeechStartAt == null) pendingSpeechStartAt = now;
    },

    markSpeechEnd(now = Date.now()) {
      if (!rawInterim && lastSpeechEndedAt == null) {
        lastSpeechEndedAt = now;
      }
    },

    processRecognitionResults(results, now = Date.now()) {
      let draftParts = [];
      for (let i = 0; i < results.length; i++) {
        const text = results[i]?.[0]?.transcript || "";
        if (!text.trim()) continue;
        if (results[i].isFinal) {
          if (i >= committedFinalIndex) {
            commitFinalSegment(text, now);
            committedFinalIndex = i + 1;
          }
        } else {
          draftParts.push(text);
        }
      }

      const nextInterim = draftParts.reduce((acc, part) => joinTranscript(acc, part), "").trim();
      if (nextInterim) {
        if (!rawInterim) {
          interimStartedAt = pendingSpeechStartAt ?? now;
        }
        rawInterim = nextInterim;
      } else {
        rawInterim = "";
        interimStartedAt = null;
      }
      return getSnapshot();
    },

    finalizePending(now = Date.now()) {
      if (rawInterim) {
        commitFinalSegment(rawInterim, now);
      }
      if (formattedFinalSegments.length > 0) {
        sealPreviousBoundary(LONG_SENTENCE_PAUSE_MS);
        const lastIdx = formattedFinalSegments.length - 1;
        const last = formattedFinalSegments[lastIdx];
        if (!last.endsSentence) {
          formattedFinalSegments[lastIdx] = {
            ...last,
            ...closeSegmentPunctuation(last.text, { forceTerminal: true }),
          };
        }
      }
      return getSnapshot();
    },

    // Replace session state when the candidate manually edits the transcript textarea.
    setManualText(text, { preserveRaw = false } = {}) {
      const value = String(text ?? "");
      const previousRaw = getRawTranscript();
      rawFinalSegments = value.trim()
        ? [{
            rawText: preserveRaw && previousRaw ? previousRaw : value.trim(),
            formattedText: value.trim(),
            startedAt: Date.now(),
            endedAt: Date.now(),
            pauseBeforeMs: 0,
            isFinal: true,
          }]
        : [];
      formattedFinalSegments = value.trim()
        ? [{
            text: value.trim(),
            endsSentence: hasTrailingSentencePunct(value.trim()),
          }]
        : [];
      rawInterim = "";
      interimStartedAt = null;
      pendingSpeechStartAt = null;
      lastSpeechEndedAt = null;
      committedFinalIndex = 0;
      return getSnapshot();
    },

    reset() {
      rawFinalSegments = [];
      formattedFinalSegments = [];
      rawInterim = "";
      interimStartedAt = null;
      lastSpeechEndedAt = null;
      pendingSpeechStartAt = null;
      committedFinalIndex = 0;
    },

    getSnapshot,
  };
}
