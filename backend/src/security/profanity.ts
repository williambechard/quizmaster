// Profanity check for player names, using the English dataset from the obscenity package.
import { RegExpMatcher, englishDataset, englishRecommendedTransformers } from "obscenity";

// Built once. Covers profanity and slurs in English, including spacing, symbol and leetspeak tricks.
const profanityMatcher = new RegExpMatcher({
  ...englishDataset.build(),
  ...englishRecommendedTransformers,
});

/**
 * True when the name contains an English profanity or slur. The name is also checked with every
 * non-letter removed, so "f.u.c.k" and "f u c k" are caught as well.
 */
export function containsProfanity(name: string): boolean {
  const lettersOnly = name.replace(/[^\p{L}\p{N}]/gu, "");
  return profanityMatcher.hasMatch(name) || profanityMatcher.hasMatch(lettersOnly);
}
