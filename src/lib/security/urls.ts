/**
 * Validates external URLs against strict http/https allowlist.
 * Rejects javascript:, data:, vbscript:, file:, protocol-relative //, and malformed URIs.
 */
export function safeExternalUrl(raw?: string | null): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.startsWith('//')) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Validates Markdown link targets: allows safe app-relative paths (/foo) or http/https URLs.
 */
export function safeMarkdownHref(raw?: string | null): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('/')) {
    if (trimmed.startsWith('//')) return null;
    return trimmed;
  }
  return safeExternalUrl(trimmed);
}
