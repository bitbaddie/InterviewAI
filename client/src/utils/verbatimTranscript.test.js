import test from "node:test";
import assert from "node:assert/strict";
import {
  cleanRawTokens,
  formatIntelligentVerbatim,
  computeFluencyMetrics,
  createTranscriptSession,
  isQuestionSentence,
  joinTranscript,
} from "./verbatimTranscript.js";

test("removes non-lexical hesitation sounds without altering legitimate words", () => {
  assert.equal(
    formatIntelligentVerbatim("um I uh think erm we er used umm Redis uhh here"),
    "I think we used Redis here."
  );
  assert.equal(
    formatIntelligentVerbatim("hmm let's mm check ah that"),
    "Let's check that."
  );
  // Preserve legitimate acronyms, verbs, affirmations, and interjections
  assert.equal(
    formatIntelligentVerbatim("oh uh-huh we built an ER app and to err is human mm-hmm"),
    "Oh uh-huh we built an ER app and to err is human mm-hmm."
  );
});

test("removes accidental stuttering while keeping real hyphenated words and tech identifiers", () => {
  assert.equal(
    formatIntelligentVerbatim("s-so th-this w-w-we pr- project I-I'm sure"),
    "So this we project I'm sure."
  );
  assert.equal(
    formatIntelligentVerbatim("s s so we fixed it"),
    "So we fixed it."
  );
  assert.equal(
    formatIntelligentVerbatim("we need to re-render the co-op page with a C compiler and it felt so-so"),
    "We need to re-render the co-op page with a C compiler and it felt so-so."
  );
});

test("removes immediate word and phrase repetitions including across hesitations", () => {
  assert.equal(
    formatIntelligentVerbatim("the the API was was slow"),
    "The API was slow."
  );
  assert.equal(
    formatIntelligentVerbatim("I um I think we uh we built it"),
    "I think we built it."
  );
  assert.equal(
    formatIntelligentVerbatim("we had to we had to rebuild the cache"),
    "We had to rebuild the cache."
  );
  assert.equal(
    formatIntelligentVerbatim("I think I think it worked"),
    "I think it worked."
  );
  // Preserve intentional emphasis and valid English duplicates
  assert.equal(
    formatIntelligentVerbatim("it was very very important and really really fast"),
    "It was very very important and really really fast."
  );
  assert.equal(
    formatIntelligentVerbatim("I had had that that issue before"),
    "I had had that that issue before."
  );
});

test("retains meaningful conversational expressions verbatim", () => {
  const output = formatIntelligentVerbatim(
    "so basically like I think you know we actually cached it so yeah"
  );
  assert.match(output, /So basically,/i);
  assert.match(output, /\blike\b/i);
  assert.match(output, /\bI think\b/);
  assert.match(output, /\byou know\b/i);
  assert.match(output, /\bactually\b/i);
  assert.match(output, /so yeah\.$/i);

  // Do not force awkward commas around "like" or after "I think"
  assert.equal(
    formatIntelligentVerbatim("I like React and I think it works like a charm"),
    "I like React and I think it works like a charm."
  );
  // Guard literal verb "you know"
  assert.equal(
    formatIntelligentVerbatim("you know the database gets slow"),
    "You know the database gets slow."
  );
});

test("preserves exact wording, grammar errors, and technical mistakes without rewriting", () => {
  const raw = "um React use a virtual dom and uh I think it store data in use state forever";
  const formatted = formatIntelligentVerbatim(raw);
  assert.equal(
    formatted,
    "React use a virtual dom and I think it store data in use state forever."
  );
  // Preserves lowercase-start technical casing and pronoun I capitalization
  assert.equal(
    formatIntelligentVerbatim("i used useState on iOS and i'm happy with API"),
    "I used useState on iOS and I'm happy with API."
  );
});

test("infers punctuation, sentence boundaries, and questions from linguistic context", () => {
  assert.equal(
    formatIntelligentVerbatim("what is the time limit"),
    "What is the time limit?"
  );
  assert.equal(
    formatIntelligentVerbatim("does that make sense"),
    "Does that make sense?"
  );
  assert.equal(
    formatIntelligentVerbatim("we added caching so it became faster right"),
    "We added caching so it became faster, right?"
  );
  assert.equal(
    formatIntelligentVerbatim("we added indexes to the table for example we indexed user id"),
    "We added indexes to the table. For example, we indexed user id."
  );
  assert.equal(
    formatIntelligentVerbatim("we tried polling first but it was too slow"),
    "We tried polling first, but it was too slow."
  );
  assert.equal(isQuestionSentence("what I did was cache the response"), false);
  assert.equal(isQuestionSentence("how do you scale Redis"), true);
});

test("progressive live session keeps finalized segments stable and raw transcript separate", () => {
  const session = createTranscriptSession();
  const makeResults = (entries) =>
    entries.map(([transcript, isFinal]) => Object.assign([{ transcript }], { isFinal }));

  // Live interim formatting (no premature trailing period)
  let snap = session.processRecognitionResults(
    makeResults([["um I I think we used Redis", false]]),
    1000
  );
  assert.equal(snap.formattedTranscript, "I think we used Redis");
  assert.equal(snap.finalSegments.length, 0);
  assert.equal(snap.rawTranscript, "um I I think we used Redis");

  // Segment 0 finalized
  snap = session.processRecognitionResults(
    makeResults([["um I I think we used Redis", true]]),
    2000
  );
  assert.equal(snap.formattedTranscript, "I think we used Redis");
  assert.equal(snap.finalSegments.length, 1);
  assert.equal(snap.rawTranscript, "um I I think we used Redis");

  // After a 1.6s pause, interim segment 1 triggers live sentence boundary preview
  snap = session.processRecognitionResults(
    makeResults([
      ["um I I think we used Redis", true],
      ["so basically uh it cut latency", false],
    ]),
    3600
  );
  assert.equal(snap.formattedTranscript, "I think we used Redis. So basically, it cut latency");
  // Previous finalized segment stays untouched in raw storage
  assert.equal(snap.segments.length, 1);
  assert.equal(snap.rawTranscript, "um I I think we used Redis so basically uh it cut latency");

  // Segment 1 finalized: segment 0 sealed with period, segment 1 stable
  snap = session.processRecognitionResults(
    makeResults([
      ["um I I think we used Redis", true],
      ["so basically uh it cut latency", true],
    ]),
    5000
  );
  assert.equal(snap.formattedTranscript, "I think we used Redis. So basically, it cut latency");
  assert.equal(snap.finalSegments.length, 2);
  assert.equal(snap.finalSegments[0].text, "I think we used Redis.");
  assert.equal(snap.segments[1].pauseBeforeMs, 1600);

  // Segment 2 arrives with immediate boundary repetition; seg 0 and seg 1 stay immutable
  const seg0Before = snap.finalSegments[0].text;
  const seg1Before = snap.finalSegments[1].text;
  snap = session.processRecognitionResults(
    makeResults([
      ["um I I think we used Redis", true],
      ["so basically uh it cut latency", true],
      ["cut latency by half", true],
    ]),
    5300
  );
  assert.equal(snap.finalSegments[0].text, seg0Before);
  assert.equal(snap.finalSegments[1].text, seg1Before);
  assert.equal(snap.formattedTranscript, "I think we used Redis. So basically, it cut latency by half");

  // Recognizer restart preserves finalized segments and trims 4+ word overlap
  session.startRecognizer();
  snap = session.processRecognitionResults(
    makeResults([["cut latency by half and um saved costs", true]]),
    5600
  );
  assert.equal(snap.finalSegments[0].text, seg0Before);
  assert.equal(snap.finalSegments[1].text, seg1Before);
  assert.match(snap.formattedTranscript, /saved costs$/);

  // Finalize pending closes the last sentence with terminal punctuation
  snap = session.finalizePending(6000);
  assert.ok(snap.formattedTranscript.endsWith("."));
  assert.match(snap.rawTranscript, /\bum\b/);
  assert.match(snap.rawTranscript, /\buh\b/);
});

test("dangling pause keeps comma instead of forcing a broken period", () => {
  const session = createTranscriptSession();
  const makeResults = (entries) =>
    entries.map(([transcript, isFinal]) => Object.assign([{ transcript }], { isFinal }));

  session.processRecognitionResults(makeResults([["I worked on the", true]]), 1000);
  const snap = session.processRecognitionResults(
    makeResults([
      ["I worked on the", true],
      ["payment service", true],
    ]),
    2500
  );
  assert.equal(snap.formattedTranscript, "I worked on the, payment service");
});

test("manual edit preserves raw speech transcript unless cleared", () => {
  const session = createTranscriptSession();
  const makeResults = (entries) =>
    entries.map(([transcript, isFinal]) => Object.assign([{ transcript }], { isFinal }));

  session.processRecognitionResults(makeResults([["um I used reddis", true]]), 1000);
  const edited = session.setManualText("I used Redis.", { preserveRaw: true });
  assert.equal(edited.formattedTranscript, "I used Redis.");
  assert.equal(edited.rawTranscript, "um I used reddis");

  const cleared = session.setManualText("", { preserveRaw: true });
  assert.equal(cleared.formattedTranscript, "");
  assert.equal(cleared.rawTranscript, "");
});

test("computes fluency metrics accurately from raw transcript and pause metadata", () => {
  const raw = "um I I think s-so uh we used Redis";
  const cleaned = cleanRawTokens(raw);
  assert.equal(cleaned.fillerCount, 2);
  assert.deepEqual(cleaned.fillerWords, ["um", "uh"]);
  assert.equal(cleaned.stutterCount, 1);
  assert.equal(cleaned.repetitionCount, 1);

  const metrics = computeFluencyMetrics(
    raw,
    [{ pauseBeforeMs: 600 }, { pauseBeforeMs: 1500 }],
    6
  );
  assert.equal(metrics.fillerCount, 2);
  assert.equal(metrics.pauseCount, 2);
  assert.equal(metrics.longPauseCount, 1);
  assert.equal(metrics.longestPauseMs, 1500);
  assert.ok(metrics.wordsPerMinute > 0);
});

test("joinTranscript keeps substantial overlap trimming behavior", () => {
  assert.equal(
    joinTranscript("one two three four five", "two three four five six"),
    "one two three four five six"
  );
});
