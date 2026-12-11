const GEMINI_KEY_STORAGE = "mrvn_user_gemini_api_key_v1";
const GROQ_KEY_STORAGE = "mrvn_user_groq_api_key_v1";

export function getUserGeminiApiKey(): string | null {
  try {
    const val = localStorage.getItem(GEMINI_KEY_STORAGE)?.trim();
    return val || null;
  } catch {
    return null;
  }
}

export function setUserGeminiApiKey(key: string): void {
  try {
    localStorage.setItem(GEMINI_KEY_STORAGE, key.trim());
  } catch {
    // Ignore storage error
  }
}

export function clearUserGeminiApiKey(): void {
  try {
    localStorage.removeItem(GEMINI_KEY_STORAGE);
  } catch {
    // Ignore
  }
}

export function hasUserGeminiApiKey(): boolean {
  return Boolean(getUserGeminiApiKey());
}

export function isValidGeminiKeyFormat(key: string): boolean {
  const trimmed = key.trim();
  return trimmed.length >= 16 && trimmed.length <= 256 && !/\s/.test(trimmed);
}

export function getUserGroqApiKey(): string | null {
  try {
    const val = localStorage.getItem(GROQ_KEY_STORAGE)?.trim();
    return val || null;
  } catch {
    return null;
  }
}

export function setUserGroqApiKey(key: string): void {
  try {
    localStorage.setItem(GROQ_KEY_STORAGE, key.trim());
  } catch {
    // Ignore
  }
}

export function clearUserGroqApiKey(): void {
  try {
    localStorage.removeItem(GROQ_KEY_STORAGE);
  } catch {
    // Ignore
  }
}

export function hasUserGroqApiKey(): boolean {
  return Boolean(getUserGroqApiKey());
}

export function isValidGroqKeyFormat(key: string): boolean {
  const trimmed = key.trim();
  return trimmed.length >= 16 && trimmed.length <= 256 && !/\s/.test(trimmed);
}

export function buildAuthHeaders(): Record<string, string> {
  const headers: Record<string, string> = {};
  const gKey = getUserGeminiApiKey();
  if (gKey) headers["x-gemini-api-key"] = gKey;
  const groqKey = getUserGroqApiKey();
  if (groqKey) headers["x-groq-api-key"] = groqKey;
  return headers;
}
