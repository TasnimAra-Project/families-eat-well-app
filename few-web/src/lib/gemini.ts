export const GEMINI_MODEL = "gemini-3-flash-preview";

export function geminiGenerateUrl() {
  return `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;
}