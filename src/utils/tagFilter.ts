import { Memo, TagFilter, TagFilterMode } from '../types';

const TAG_PATTERN = /^[\p{L}\p{M}\p{N}_-]+(?:\/[\p{L}\p{M}\p{N}_-]+)*$/u;
const DIGITS_ONLY_PATTERN = /^\p{N}+$/u;
const CONTENT_TAG_REGEX = /(?:^|\s)#([\p{L}\p{M}\p{N}_-]+(?:\/[\p{L}\p{M}\p{N}_-]+)*)/gu;

export function isTagFilterMode(value: unknown): value is TagFilterMode {
  return value === 'none' || value === 'include' || value === 'exclude';
}

export function normalizeFilterTag(input: string): string | null {
  const value = input.trim().replace(/^#/, '');
  if (!value || !TAG_PATTERN.test(value) || DIGITS_ONLY_PATTERN.test(value)) {
    return null;
  }
  return value;
}

export function parseTagFilterInput(input: string): { tags: string[]; invalid: string[] } {
  const tags: string[] = [];
  const invalid: string[] = [];
  const seen = new Set<string>();

  for (const part of input.split(/[,，\r\n]+/)) {
    const raw = part.trim();
    if (!raw) continue;
    const normalized = normalizeFilterTag(raw);
    if (!normalized) {
      invalid.push(raw);
      continue;
    }
    const key = normalized.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      tags.push(normalized);
    }
  }

  return { tags, invalid };
}

export function normalizeTagFilterList(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const tags: string[] = [];
  const seen = new Set<string>();

  for (const item of raw) {
    if (typeof item !== 'string') continue;
    const normalized = normalizeFilterTag(item);
    if (!normalized) continue;
    const key = normalized.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      tags.push(normalized);
    }
  }

  return tags;
}

export function extractMemoTags(memo: Pick<Memo, 'content' | 'tags'>): string[] {
  if (Array.isArray(memo.tags)) {
    const tags: string[] = [];
    for (const item of memo.tags) {
      if (typeof item !== 'string') continue;
      const cleaned = item.trim().replace(/^#/, '');
      if (cleaned) tags.push(cleaned);
    }
    return tags;
  }

  const stripped = memo.content
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`\r\n]*`/g, ' ');
  const tags: string[] = [];
  for (const match of stripped.matchAll(CONTENT_TAG_REGEX)) {
    const tag = match[1];
    if (tag && !DIGITS_ONLY_PATTERN.test(tag)) {
      tags.push(tag);
    }
  }
  return tags;
}

export function matchesTagFilter(
  memo: Pick<Memo, 'content' | 'tags'>,
  filter?: TagFilter,
): boolean {
  if (!filter || filter.mode === 'none' || filter.tags.length === 0) {
    return true;
  }

  const rules = filter.tags.map(tag => tag.toLowerCase());
  const memoTags = extractMemoTags(memo).map(tag => tag.toLowerCase());
  const matched = memoTags.some(tag =>
    rules.some(rule => tag === rule || tag.startsWith(`${rule}/`)),
  );

  return filter.mode === 'include' ? matched : !matched;
}
