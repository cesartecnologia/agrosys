export function userMessage(error: unknown, fallback: string) {
  const message = error instanceof Error ? error.message : "";
  const code = error && typeof error === "object" && "code" in error ? String(error.code) : "";
  const description = `${code} ${message}`;
  if (/permission-denied|insufficient permissions|missing.*permissions/i.test(description)) return "Você não tem permissão para esta ação.";
  if (/unauthenticated|auth\/user-token-expired/i.test(description)) return "Entre novamente para continuar.";
  if (/unavailable|network|failed to fetch|offline/i.test(description)) return "Não foi possível conectar. Tente novamente.";
  if (code || !message || /firebase|firestore|auth\/|index|undefined|null|exception|internal|failed.precondition|\.env|SDK|XML|parser|declaração/i.test(message)) return fallback;
  return message;
}
