export function isValidWebUrl(input: string, allowMissingProtocol = true): boolean {
  const trimmed = input?.trim();
  if (!trimmed) {
    return false;
  }

  // Prepend https:// if the user typed "yourbusiness.com" without a protocol
  const candidate =
    allowMissingProtocol && !/^[a-zA-Z][a-zA-Z\d+\-.]*:\/\//.test(trimmed)
      ? `https://${trimmed}`
      : trimmed;

  try {
    const parsed = new URL(candidate);

    // 1. Only allow standard web protocols (blocks javascript:, mailto:, ftp:, etc.)
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return false;
    }

    // 2. Ensure the hostname contains at least one dot and a valid 2+ letter TLD (e.g., .com, .co.jm)
    const hostname = parsed.hostname;
    if (!hostname.includes('.') || hostname.startsWith('.') || hostname.endsWith('.')) {
      return false;
    }

    const parts = hostname.split('.');
    const tld = parts[parts.length - 1];
    if (!/^[a-zA-Z]{2,}$/.test(tld)) {
      return false;
    }

    return true;
  } catch {
    return false;
  }
}