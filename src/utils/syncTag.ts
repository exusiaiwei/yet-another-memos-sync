export const DEFAULT_SYNC_TAG = '#daily-record';

export function normalizeSyncTag(input: string): string | null {
  const value = input.trim();
  if (!value) return DEFAULT_SYNC_TAG;
  const tag = value.replace(/^#/, '');
  if (!/^[\p{L}\p{M}\p{N}_-]+(?:\/[\p{L}\p{M}\p{N}_-]+)*$/u.test(tag) || /^\p{N}+$/u.test(tag)) {
    return null;
  }
  return '#' + tag;
}
