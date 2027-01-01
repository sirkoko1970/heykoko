// Fuzzy wake-word detection for "Hey Koko" across English, French, and mobile STT spellings

const WAKE_REGEX =
  /\b(?:hey|hé|eh|et|he|hi|hello|ok|okay|yo|dis|salut|coucou|ei)?\s*(?:koko|coco|cocoa|koka|kuku|kokoa|cocco|ko\s*ko|co\s*co|heykoko|heycoco)\b[,:\s.!?—–-]*/i;

const STANDALONE_WAKE_REGEX =
  /^\s*(?:hey|hé|eh|et|he|hi|hello|ok|okay|yo|dis|salut|coucou|ei|a)?\s*(?:koko|coco|cocoa|koka|kuku|kokoa|cocco|ko\s*ko|co\s*co|heykoko|heycoco)\s*[,.!?—–-]*\s*$/i;

export interface WakeParseResult {
  detected: boolean;
  command: string;
  isStandaloneWake: boolean;
}

export function parseWakePhrase(transcript: string): WakeParseResult {
  const cleaned = transcript.trim();
  if (!cleaned) {
    return {detected: false, command: '', isStandaloneWake: false};
  }

  if (STANDALONE_WAKE_REGEX.test(cleaned)) {
    return {detected: true, command: '', isStandaloneWake: true};
  }

  const match = cleaned.match(WAKE_REGEX);
  if (!match || match.index === undefined) {
    return {detected: false, command: '', isStandaloneWake: false};
  }

  // Only treat bare "koko"/"coco" without a greeting prefix if it appears near the start of the phrase
  const matchedText = match[0].toLowerCase().trim();
  const hasGreetingPrefix =
    /\b(?:hey|hé|eh|et|he|hi|hello|ok|okay|yo|dis|salut|coucou|ei|heykoko|heycoco)\b/.test(
      matchedText
    );
  if (!hasGreetingPrefix && match.index > 10) {
    return {detected: false, command: '', isStandaloneWake: false};
  }

  const afterWake = cleaned
    .slice(match.index + match[0].length)
    .replace(/^[,.:;!?—–\-\s]+/, '')
    .trim();
  return {
    detected: true,
    command: afterWake,
    isStandaloneWake: afterWake.length === 0,
  };
}
