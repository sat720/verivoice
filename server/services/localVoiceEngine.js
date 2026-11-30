/**
 * Local Deterministic Voice Cleanup, Transliteration, Translation & CPV Engine.
 * Runs 100% offline in Node.js with zero external API dependencies.
 */

const TELUGU_SCRIPT_RE = /[\u0C00-\u0C7F]/;
const HINDI_SCRIPT_RE = /[\u0900-\u097F]/;

const TENGLISH_KEYWORDS = [
  'intiki',
  'vellanu',
  'velanu',
  'kalisanu',
  'ledu',
  'untunnaru',
  'nunchi',
  'pakkinti',
  'vallu',
  'chesaru',
  'antha',
  'undi',
  'kaadu',
  'kadu',
  'ikkade',
  'chepparu',
  'kuda',
  'avunu',
  'illu',
  'sontha',
  'vachanu',
  'garu',
];

const HINGLISH_KEYWORDS = [
  'ghar',
  'gaye',
  'gaya',
  'nahi',
  'mila',
  'mili',
  'padosi',
  'apna',
  'kiraye',
  'saal',
  'rehte',
  'hain',
  'theek',
  'dukan',
  'band',
  'khali',
  'baat',
  'kiya',
  'bola',
  'bole',
  'biwi',
  'pati',
  'maalik',
  'bhai',
];

// Telugu Unicode -> Roman phonetic tables
const TE_VOWELS = {
  '\u0C05': 'a', '\u0C06': 'aa', '\u0C07': 'i', '\u0C08': 'ee',
  '\u0C09': 'u', '\u0C0A': 'oo', '\u0C0B': 'ru', '\u0C0E': 'e',
  '\u0C0F': 'e', '\u0C10': 'ai', '\u0C12': 'o', '\u0C13': 'o', '\u0C14': 'au',
};
const TE_CONSONANTS = {
  '\u0C15': 'k', '\u0C16': 'kh', '\u0C17': 'g', '\u0C18': 'gh', '\u0C19': 'ng',
  '\u0C1A': 'ch', '\u0C1B': 'chh', '\u0C1C': 'j', '\u0C1D': 'jh', '\u0C1E': 'ny',
  '\u0C1F': 't', '\u0C20': 'th', '\u0C21': 'd', '\u0C22': 'dh', '\u0C23': 'n',
  '\u0C24': 'th', '\u0C25': 'th', '\u0C26': 'd', '\u0C27': 'dh', '\u0C28': 'n',
  '\u0C2A': 'p', '\u0C2B': 'ph', '\u0C2C': 'b', '\u0C2D': 'bh', '\u0C2E': 'm',
  '\u0C2F': 'y', '\u0C30': 'r', '\u0C31': 'r', '\u0C32': 'l', '\u0C33': 'l',
  '\u0C35': 'v', '\u0C36': 'sh', '\u0C37': 'sh', '\u0C38': 's', '\u0C39': 'h',
};
const TE_MATRAS = {
  '\u0C3E': 'a', '\u0C3F': 'i', '\u0C40': 'ee', '\u0C41': 'u', '\u0C42': 'oo',
  '\u0C43': 'ru', '\u0C46': 'e', '\u0C47': 'e', '\u0C48': 'ai', '\u0C4A': 'o',
  '\u0C4B': 'o', '\u0C4C': 'au', '\u0C4D': '',
};
const TE_DIGITS = {
  '\u0C66': '0', '\u0C67': '1', '\u0C68': '2', '\u0C69': '3', '\u0C6A': '4',
  '\u0C6B': '5', '\u0C6C': '6', '\u0C6D': '7', '\u0C6E': '8', '\u0C6F': '9',
};

// Devanagari Hindi Unicode -> Roman phonetic tables
const HI_VOWELS = {
  '\u0905': 'a', '\u0906': 'aa', '\u0907': 'i', '\u0908': 'ee',
  '\u0909': 'u', '\u090A': 'oo', '\u090B': 'ri', '\u090F': 'e',
  '\u0910': 'ai', '\u0913': 'o', '\u0914': 'au',
};
const HI_CONSONANTS = {
  '\u0915': 'k', '\u0916': 'kh', '\u0917': 'g', '\u0918': 'gh', '\u0919': 'ng',
  '\u091A': 'ch', '\u091B': 'chh', '\u091C': 'j', '\u091D': 'jh', '\u091E': 'ny',
  '\u091F': 't', '\u0920': 'th', '\u0921': 'd', '\u0922': 'dh', '\u0923': 'n',
  '\u0924': 't', '\u0925': 'th', '\u0926': 'd', '\u0927': 'dh', '\u0928': 'n',
  '\u092A': 'p', '\u092B': 'ph', '\u092C': 'b', '\u092D': 'bh', '\u092E': 'm',
  '\u092F': 'y', '\u0930': 'r', '\u0932': 'l', '\u0935': 'v', '\u0936': 'sh',
  '\u0937': 'sh', '\u0938': 's', '\u0939': 'h', '\u095C': 'd', '\u095D': 'dh',
  '\u095E': 'f', '\u095B': 'z',
};
const HI_MATRAS = {
  '\u093E': 'a', '\u093F': 'i', '\u0940': 'ee', '\u0941': 'u', '\u0942': 'oo',
  '\u0943': 'ri', '\u0947': 'e', '\u0948': 'ai', '\u094B': 'o', '\u094C': 'au',
  '\u094D': '',
};
const HI_DIGITS = {
  '\u0966': '0', '\u0967': '1', '\u0968': '2', '\u0969': '3', '\u096A': '4',
  '\u096B': '5', '\u096C': '6', '\u096D': '7', '\u096E': '8', '\u096F': '9',
};

function transliterateSyllables(text, vowels, consonants, matras, virama, anusvara, digits, nukta) {
  let out = '';
  const chars = Array.from(text);

  for (let i = 0; i < chars.length; i += 1) {
    const ch = chars[i];
    if (digits[ch]) {
      out += digits[ch];
    } else if (vowels[ch]) {
      out += vowels[ch];
    } else if (consonants[ch]) {
      let base = consonants[ch];
      let next = chars[i + 1];
      if (nukta && next === nukta) {
        i += 1;
        next = chars[i + 1];
      }
      if (next && matras[next] !== undefined) {
        out += base + matras[next];
        i += 1;
      } else if (next === virama) {
        out += base;
        i += 1;
      } else {
        // Inherent 'a' unless at end of word before space/punctuation
        const isWordEnd = !next || /[\s,.;:!?]/.test(next);
        out += isWordEnd && virama === '\u094D' ? base : `${base}a`;
      }
    } else if (ch === anusvara) {
      out += 'n';
    } else if (ch === '\u0901') {
      out += 'n';
    } else if (ch === '\u0964') {
      out += '.';
    } else {
      out += ch;
    }
  }
  return out;
}

/**
 * Converts Telugu or Hindi Unicode script into readable Romanized phonetic Tenglish/Hinglish
 * so internal raw capture is always legible in English characters.
 */
export function transliterateToRoman(text) {
  let out = text || '';
  if (TELUGU_SCRIPT_RE.test(out)) {
    out = transliterateSyllables(
      out,
      TE_VOWELS,
      TE_CONSONANTS,
      TE_MATRAS,
      '\u0C4D',
      '\u0C02',
      TE_DIGITS,
      null
    );
  }
  if (HINDI_SCRIPT_RE.test(out)) {
    out = transliterateSyllables(
      out,
      HI_VOWELS,
      HI_CONSONANTS,
      HI_MATRAS,
      '\u094D',
      '\u0902',
      HI_DIGITS,
      '\u093C'
    );
  }
  return out.replace(/\s{2,}/g, ' ').trim();
}

const UNICODE_PHRASE_MAP = [
  // Telugu Unicode common CPV phrases
  [/ఇంటికి వెళ్ళాను|ఇంటికి వెళ్లాను|ఇంటికి వచ్చాను/g, 'intiki vellanu'],
  [/ఆఫీస్\s*కి వెళ్ళాను|ఆఫీసుకి వెళ్ళాను/g, 'office vellanu'],
  [/దరఖాస్తుదారుడు లేరు|అప్లికెంట్ లేరు|అప్లికెంట్ లేదు/g, 'applicant ledu'],
  [/తల్లిని కలిశాను|అమ్మని కలిశాను/g, 'mother ni kalisanu'],
  [/తండ్రిని కలిశాను|నాన్నని కలిశాను/g, 'father ni kalisanu'],
  [/భార్యని కలిశాను/g, 'wife ni kalisanu'],
  [/భర్తని కలిశాను/g, 'husband ni kalisanu'],
  [/ని కలిశాను/g, ' ni kalisanu'],
  [/సొంత ఇల్లు|స్వంత ఇల్లు/g, 'own house'],
  [/అద్దె ఇల్లు/g, 'rented house'],
  [/సంవత్సరాలు|ఏళ్లు|ఏళ్ళు/g, 'years'],
  [/నెలలు/g, 'months'],
  [/నుండి ఇక్కడే ఉంటున్నారు|నుంచి ఇక్కడే ఉంటున్నారు/g, 'nunchi ikkade untunnaru'],
  [/పక్కింటి వాళ్ళు|పక్కింటి వారు/g, 'pakkinti vallu'],
  [/వాచ్\s*మెన్|సెక్యూరిటీ/g, 'watchman'],
  [/నిర్ధారించారు|కన్ఫర్మ్ చేశారు/g, 'confirm chesaru'],
  [/అంతా సరిగ్గా ఉంది|అంతా కరెక్ట్ గా ఉంది/g, 'antha correct ga undi'],
  [/షాప్ మూసి ఉంది|తాళం వేసి ఉంది/g, 'shop was locked'],
  [/ఖాళీ చేశారు/g, 'vacated'],
  [/కాదు/g, 'kaadu'],

  // Hindi Devanagari common CPV phrases
  [/घर गए थे|घर गया था|घर गई थी/g, 'ghar gaye the'],
  [/दुकान बंद थी|ऑफिस बंद था|ताला लगा था/g, 'shop was locked'],
  [/खाली कर दिया/g, 'vacated'],
  [/अपना घर|खुद का घर/g, 'own house'],
  [/किराए का घर|किराये का घर/g, 'rented house'],
  [/पड़ोसी ने कन्फर्म किया|पड़ोसी ने बताया/g, 'padosi ne confirm kiya'],
  [/चौकीदार ने बताया|वॉचमैन ने बताया/g, 'watchman told'],
  [/से मिलना हुआ|से मिले|से मिला/g, 'se mila'],
  [/साल से रह रहे हैं|साल/g, 'years'],
  [/महीने/g, 'months'],
  [/सब ठीक है/g, 'sab theek hai'],
  [/नहीं/g, 'nahi'],
];

const FILLER_REGEX =
  /\b(?:um+|uh+|er+|ah+|hmm+|you know|basically|literally|kind of|sort of|actually)\b/gi;

const STRONG_CORRECTION_TRIGGERS = [
  'sorry',
  'no wait',
  'wait no',
  'i mean',
  'actually no',
  'not really',
];

function countMatches(lowerText, vocabList) {
  let hits = 0;
  for (const word of vocabList) {
    const re = new RegExp(`\\b${word}\\b`, 'i');
    if (re.test(lowerText)) hits += 1;
  }
  return hits;
}

export function detectLanguage(text) {
  const input = (text || '').trim();
  if (!input) return 'English (en-IN)';

  const hasTeluguScript = TELUGU_SCRIPT_RE.test(input);
  const hasHindiScript = HINDI_SCRIPT_RE.test(input);
  const lower = input.toLowerCase();

  const tenglishHits = countMatches(lower, TENGLISH_KEYWORDS);
  const hinglishHits = countMatches(lower, HINGLISH_KEYWORDS);

  if (hasTeluguScript) return 'Telugu (te-IN)';
  if (hasHindiScript) return 'Hindi (hi-IN)';
  if (tenglishHits >= 2 && hinglishHits < tenglishHits) return 'Telugu / Tenglish';
  if (hinglishHits >= 2 && tenglishHits < hinglishHits) return 'Hindi / Hinglish';
  if (tenglishHits === 1) return 'Mixed English & Tenglish';
  if (hinglishHits === 1) return 'Mixed English & Hinglish';
  return 'English (en-IN)';
}

function normalizeUnicodeRegionalPhrases(text) {
  let out = text;
  for (const [pattern, replacement] of UNICODE_PHRASE_MAP) {
    out = out.replace(pattern, replacement);
  }
  // Transliterate any remaining Telugu/Hindi words cleanly into Romanized form
  return transliterateToRoman(out);
}

/**
 * Resolves mid-sentence self-corrections cleanly even when speech recognition omits commas.
 */
export function resolveSelfCorrections(text) {
  // Normalize comma-separated correction triggers like ", sorry," or "no, wait,"
  const normalizedInput = text
    .replace(/\bno,\s*wait\b/gi, 'no wait')
    .replace(/\bwait,\s*no\b/gi, 'wait no')
    .replace(/\b(sorry|no wait|wait no|i mean|actually no)\s*[,;:]+\s*/gi, '$1 ');

  const rawClauses = normalizedInput
    .split(/(?<=[,;])|\s+(?=(?:sorry|no wait|wait no|i mean|actually no)\b)/i)
    .map((c) => c.trim())
    .filter(Boolean);

  const resolved = [];

  for (let clause of rawClauses) {
    clause = clause.replace(
      /\b(?:[a-z]+\s+){1,4}(?:kaadu|kadu|nahi)\s+(?=[a-z])/i,
      ''
    );

    const triggerPattern = new RegExp(
      `^(?:${STRONG_CORRECTION_TRIGGERS.join('|')})\\b[,:\\s]*`,
      'i'
    );

    if (triggerPattern.test(clause)) {
      const corrected = clause.replace(triggerPattern, '').trim();
      if (!corrected) continue;

      if (resolved.length > 0) {
        const prev = resolved[resolved.length - 1];
        const merged = replaceConflictingTail(prev, corrected);
        if (merged !== null) {
          resolved[resolved.length - 1] = merged;
        } else {
          resolved.push(corrected);
        }
      } else {
        resolved.push(corrected);
      }
      continue;
    }

    const inlineTrigger = new RegExp(
      `\\b(${STRONG_CORRECTION_TRIGGERS.join('|')})\\b[,:\\s]+`,
      'i'
    );
    const match = clause.match(inlineTrigger);
    if (match && match.index !== undefined) {
      const before = clause.slice(0, match.index).trim();
      const after = clause.slice(match.index + match[0].length).trim();
      if (after) {
        const merged = replaceConflictingTail(before, after);
        resolved.push(merged !== null ? merged : `${before} ${after}`.trim());
        continue;
      }
    }

    resolved.push(clause);
  }

  return resolved.join(' ').replace(/\s{2,}/g, ' ').trim();
}

function replaceConflictingTail(prevClause, correctedClause) {
  const prevClean = prevClause.replace(/[,;]+$/, '').trim();
  const prevWords = prevClean.split(/\s+/);
  const corrFirst = correctedClause.split(/\s+/)[0]?.toLowerCase() || '';

  // Case 1: Repeated verb anchor ("... met wife" -> "met husband Rajesh Kumar ...")
  if (corrFirst && ['met', 'visited', 'stayed', 'staying', 'rented', 'own', 'father', 'mother', 'husband', 'wife'].includes(corrFirst)) {
    const idx = prevWords.findIndex((w) => w.toLowerCase() === corrFirst);
    if (idx >= 0) {
      return `${prevWords.slice(0, idx).join(' ')} ${correctedClause}`.trim();
    }
  }

  // Case 2: Tenure replacement ("... rented house" -> "own house ...")
  if (
    /\b(own|self-owned|rented|lease|kiraye|apna)\b/i.test(correctedClause) &&
    /\b(own|self-owned|rented|lease|kiraye|apna)\s*(?:house|flat|home|residence|apartment|office|shop)?\s*$/i.test(
      prevClean
    )
  ) {
    const prefix = prevClean
      .replace(
        /\b(?:own|self-owned|rented|lease|kiraye\s+ka|apna)\s*(?:house|flat|home|residence|apartment|office|shop)?\s*$/i,
        ''
      )
      .trim();
    return prefix ? `${prefix} ${correctedClause}` : correctedClause;
  }

  // Case 3: Person / relationship replacement ("... mother ni kalisanu" -> "father Venkat Rao ni kalisanu")
  const relationRegex = /\b(wife|husband|mother|father|brother|sister|son|daughter|uncle|aunt|manager|owner|watchman|security)\b/i;
  if (relationRegex.test(correctedClause) && relationRegex.test(prevClean)) {
    const prefix = prevClean
      .replace(
        /\b(?:met\s+)?(?:the\s+)?(?:wife|husband|mother|father|brother|sister|son|daughter|uncle|aunt|manager|owner|watchman|security)(?:\s+[a-z]+){0,3}(?:\s+ni\s+kalisanu|\s+se\s+mila)?\s*$/i,
        ''
      )
      .trim();
    return prefix ? `${prefix} ${correctedClause}` : correctedClause;
  }

  return null;
}

export function stripFillers(text) {
  return text
    .replace(FILLER_REGEX, ' ')
    .replace(/\s+,/g, ',')
    .replace(/,{2,}/g, ',')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function capitalizeName(rawName) {
  return rawName
    .trim()
    .split(/\s+/)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

export function suggestStatus(cleanedText, rawText) {
  const combined = `${cleanedText} ${rawText}`.toLowerCase();

  const hasNegativeSignal =
    /\b(vacated|vacate|vacant|khali|address mismatch|wrong address|fake|fraud|forged|not staying|never stayed|does not work|left the job|refused verification|negative)\b/i.test(
      combined
    ) ||
    (/\b(locked|band|taala|closed)\b/i.test(combined) &&
      /\b(vacated|vacate|not reachable|switched off|months|mismatch|closed)\b/i.test(combined));

  if (hasNegativeSignal) {
    return 'Negative';
  }

  const hasReferSignal =
    /\b(refer to credit|refer|inconclusive|partial|unable to verify|nobody present|no one available)\b/i.test(
      combined
    ) ||
    (/\b(locked|closed|not available|unavailable|ledu|nahi mila)\b/i.test(combined) &&
      !/\b(met|kalisanu|mila|confirm|confirmed|own house|rented house|staying)\b/i.test(
        cleanedText
      ));

  if (hasReferSignal) {
    return 'Refer to Credit';
  }

  const hasPositiveConfirmation =
    /\b(positive|confirm|confirmed|chesaru|kiya|correct|theek|good|own house|rented house|staying|residing|met|kalisanu|mila)\b/i.test(
      combined
    );

  return hasPositiveConfirmation ? 'Positive' : 'Refer to Credit';
}

function cleanCapturedPersonName(rawFragment) {
  if (!rawFragment) return '';
  const stopWords = new Set([
    'he', 'she', 'who', 'and', 'the', 'they', 'confirmed', 'confirm', 'told', 'said',
    'stays', 'staying', 'here', 'is', 'was', 'ni', 'se', 'also', 'kuda', 'for', 'in',
    'vallu', 'varu', 'ne', 'garu', 'ko', 'bhi', 'chesaru', 'kiya', 'corroborated',
    'present', 'available', 'informed', 'reported', 'stated', 'ledu', 'nahi', 'met',
    'father', 'mother', 'wife', 'husband', 'brother', 'sister', 'spouse', 'applicant',
  ]);
  const words = rawFragment.trim().split(/\s+/);
  const kept = [];
  for (const w of words) {
    const clean = w.replace(/[^a-zA-Z]/g, '').toLowerCase();
    if (!clean || stopWords.has(clean)) break;
    kept.push(w.replace(/[,.;:]+$/, ''));
    if (kept.length >= 2) break;
  }
  return kept.length > 0 ? capitalizeName(kept.join(' ')) : '';
}

function buildFormalFindings(cleanedText, context = {}) {
  const text = cleanedText;
  const lower = text.toLowerCase();
  const verificationLabel =
    context.verificationType === 'Office' || /\b(office|shop|dukan|business|firm|company)\b/i.test(lower)
      ? 'office'
      : 'residence';
  const areaSuffix = context.area ? ` in ${context.area}` : '';

  const sentences = [];

  // 1. Site visited
  const flatMatch = text.match(
    /\b((?:flat|shop|plot|unit|house)\s+(?:no\.?\s*|number\s+)?\d+[a-z]?|h\.?no\.?\s*[\d-]+)(?:\s+(?:at|in)?\s*([a-z0-9\s]{2,40}?))?(?=,|\s+(?:met|spoke|talked|in\s+[a-z]+|where|shop|office|flat\s+was|house\s+was|was|is|applicant|rented|own|he|she|watchman|neighbor|neighbour|phone)|$)/i
  );
  const inAreaMatch = text.match(
    /\b(?:(?:in|at)\s+(Kukatpally|Madhapur|Hitech City|Kondapur|Secunderabad|Begumpet|Ameerpet|Miyapur|Bachupally)|(Kukatpally|Madhapur|Hitech City|Kondapur|Secunderabad|Begumpet|Ameerpet|Miyapur|Bachupally)\s+(?:mein|lo|la))\b/i
  );
  const matchedAreaName = inAreaMatch ? inAreaMatch[1] || inAreaMatch[2] : '';
  const resolvedArea = matchedAreaName ? ` in ${capitalizeName(matchedAreaName)}` : areaSuffix;

  if (flatMatch) {
    const unit = capitalizeName(flatMatch[1]);
    let buildingRaw = flatMatch[2]?.trim() || '';
    const areaWord = (matchedAreaName || context.area || '').trim().toLowerCase();
    if (areaWord && buildingRaw.toLowerCase().endsWith(areaWord)) {
      buildingRaw = buildingRaw.slice(0, -areaWord.length).trim();
    }
    const skipBuilding = new Set(['in', 'at', 'met', 'madhapur', 'kukatpally', 'kondapur', 'secunderabad', 'begumpet', 'ameerpet', 'miyapur', 'bachupally', 'hitech city']);
    const building =
      buildingRaw && !skipBuilding.has(buildingRaw.toLowerCase())
        ? `, ${capitalizeName(buildingRaw)}`
        : '';
    sentences.push(`Visited the applicant’s ${verificationLabel} at ${unit}${building}${resolvedArea}.`);
  } else {
    sentences.push(`Visited the declared ${verificationLabel} address${resolvedArea}.`);
  }

  // 2. Person met (handles comma-free & lowercase names!)
  const applicantAbsent = /\b(applicant\s+(?:ledu|unavailable|not available|was not present|nahi mila)|applicant\s+absent)\b/i.test(
    lower
  );

  const tenglishMetMatch = text.match(
    /\b(wife|husband|father|mother|brother|sister|spouse|manager|owner|watchman|security)(?:\s+([a-z]+(?:\s+[a-z]+){0,1}))?\s+(?:ni\s+kalis(?:anu|amu|ina)|se\s+mil(?:a|i|e)|se\s+baat\s+hui)\b/i
  );
  const englishMetMatch = text.match(
    /\b(?:met(?:\s+with)?|spoke\s+(?:to|with)|talked\s+(?:to|with))\s+(?:the\s+)?(?:applicant(?:'s)?\s+)?(wife|husband|father|mother|brother|sister|spouse|applicant|manager|owner|watchman|security)(?:\s+([a-z]+(?:\s+[a-z]+){0,2}))?/i
  );
  const relationSpokeMatch = text.match(
    /\b(wife|husband|father|mother|brother|sister|spouse)\s+([a-z]+(?:\s+[a-z]+){0,2})?\s*(?:confirmed|told|said|corroborated|was\s+present)\b/i
  );
  const relationOnlyTenglish = text.match(
    /\b(wife|husband|father|mother|brother|sister|spouse)\s+ni\s+kalis(?:anu|amu|ina)\b/i
  );

  const metMatch = englishMetMatch || tenglishMetMatch || relationSpokeMatch || relationOnlyTenglish;
  if (metMatch) {
    const relation = metMatch[1].toLowerCase();
    const cleanName = cleanCapturedPersonName(metMatch[2]);
    const namePart = cleanName ? `, ${cleanName}` : '';
    const prefix = applicantAbsent ? 'The applicant was unavailable during the visit; met' : 'Met';
    const relationPhrase = relation === 'applicant' ? 'the applicant' : `the applicant’s ${relation}`;
    sentences.push(`${prefix} ${relationPhrase}${namePart}, who corroborated the verification details.`);
  } else if (applicantAbsent) {
    sentences.push('The applicant was not available at the premises at the time of visit.');
  }

  // 3. Premises status / Watchman / Ownership / Stay duration
  const isLocked = /\b(locked|band|taala)\b/i.test(lower);
  const vacatedMatch = text.match(/\b(vacat(?:ed|e)|khali)\b/i);
  const watchmanTold = text.match(/\b(watchman|security|guard)\s+(?:told|said|reported|confirmed|informed|stated)?\s*([^,.]+)?/i);

  if (isLocked || vacatedMatch) {
    const lockClause = isLocked ? 'The premises were found locked upon inspection' : 'The premises appeared vacated';
    if (vacatedMatch) {
      const durationMatch = text.match(/vacat(?:ed|e)\s+(?:approximately\s+)?(\d+\s+(?:months?|years?|weeks?))/i);
      const durationText = durationMatch ? ` approximately ${durationMatch[1]} ago` : '';
      const source = watchmanTold ? 'the building watchman/security' : 'local enquiry';
      sentences.push(`${lockClause}, and ${source} reported that the occupant vacated${durationText}.`);
    } else if (watchmanTold) {
      sentences.push(`${lockClause}; spoke with the building watchman/security on site.`);
    } else {
      sentences.push(`${lockClause}.`);
    }
  } else {
    const isOwn = /\b(own\s+house|self-owned|apna\s+ghar|khud\s+ka\s+ghar|sontha\s+illu)\b/i.test(lower);
    const isRented = /\b(rented\s+house|rented|kiraye\s+ka|kiraye|lease)\b/i.test(lower);
    const stayDurationMatch = text.match(/(\d+\s+(?:years?|yrs?|months?|saal|mahine))/i);
    const durationText = stayDurationMatch
      ? ` for ${stayDurationMatch[1]
          .replace(/\byrs?\b/i, 'years')
          .replace(/\bsaal\b/i, 'years')
          .replace(/\bmahine\b/i, 'months')}`
      : '';

    if (isOwn) {
      sentences.push(`Occupancy was verified as a self-owned ${verificationLabel}${durationText}.`);
    } else if (isRented) {
      sentences.push(`Occupancy was verified as a rented ${verificationLabel}${durationText}.`);
    } else if (durationText && /\b(staying|residing|living|untunnaru|rehte|stays|occupancy)\b/i.test(lower)) {
      sentences.push(`Confirmed continuous occupancy at the premises${durationText}.`);
    }

    if (watchmanTold && /\b(confirm|confirmed|chesaru|kiya|verified|staying)\b/i.test(lower)) {
      sentences.push('Building watchman/security corroborated the applicant’s occupancy.');
    }
  }

  // 4. Neighbor confirmation
  const neighborMatch = text.match(/\b(neighbor|neighbour|pakkinti|padosi)\b(?:\s+([a-z]+))?/i);
  if (neighborMatch && /\b(confirm|confirmed|chesaru|kiya|verified|told|stated)\b/i.test(lower)) {
    const neighborName = cleanCapturedPersonName(neighborMatch[2]);
    const nameBadge = neighborName ? ` (${neighborName})` : '';
    sentences.push(`Independent neighbor check${nameBadge} confirmed the applicant’s occupancy and identity.`);
  }

  // 5. Red flags or positive wrap-up
  const redFlags = [];
  if (/\b(phone.*not reachable|not reachable|switched off|phone kalavaledu)\b/i.test(lower)) {
    redFlags.push('the applicant’s contact number was unreachable');
  }
  if (/\b(address mismatch|wrong address|mismatch)\b/i.test(lower)) {
    redFlags.push('an address mismatch was observed');
  }

  if (redFlags.length > 0) {
    sentences.push(`Adverse observations noted: ${redFlags.join(' and ')}.`);
  } else if (/\b(antha correct ga undi|sab theek hai|everything looks good|verified satisfactorily)\b/i.test(lower)) {
    sentences.push('All physical verification parameters were found satisfactory.');
  }

  // Fallback sentence if speech was free-form without matched CPV patterns
  if (sentences.length <= 1) {
    const polished = cleanedText
      .replace(/\b(positive|negative|refer to credit)\s*\.?$/i, '')
      .trim();
    if (polished) {
      const capitalized = polished.charAt(0).toUpperCase() + polished.slice(1);
      sentences.push(/[.!?]$/.test(capitalized) ? capitalized : `${capitalized}.`);
    }
  }

  return sentences.join(' ');
}

/**
 * Processes raw captured voice text through the full Wispr-style local cleanup pipeline.
 */
export function processVoiceLocally({ transcript = '', verificationType, area, customerName } = {}) {
  const originalInput = transcript.trim();
  if (!originalInput) {
    return {
      cleanFindings: '',
      recommendedStatus: 'Refer to Credit',
      detectedLanguage: 'English (en-IN)',
      rawTranscript: '',
      mode: 'local',
    };
  }

  const detectedLanguage = detectLanguage(originalInput);
  // Keep rawTranscript in readable Romanized Tenglish/Hinglish/English characters
  const readableRaw = transliterateToRoman(originalInput);
  const normalized = normalizeUnicodeRegionalPhrases(originalInput);
  const corrected = resolveSelfCorrections(normalized);
  const stripped = stripFillers(corrected);
  const cleanFindings = buildFormalFindings(stripped, {
    verificationType,
    area,
    customerName,
  });
  const recommendedStatus = suggestStatus(stripped, originalInput);

  return {
    cleanFindings,
    recommendedStatus,
    detectedLanguage,
    rawTranscript: readableRaw,
    mode: 'local',
  };
}
