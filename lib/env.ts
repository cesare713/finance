/** 서버 전용. 클라이언트에 노출하지 않음. */

export function getOpendartKey(): string | undefined {
  return process.env.OPENDART_API_KEY?.trim() || undefined;
}

export function requireOpendartKey(): string {
  const k = getOpendartKey();
  if (!k) throw new Error("OPENDART_API_KEY_MISSING");
  return k;
}

export function getAnthropicKey(): string | undefined {
  return process.env.ANTHROPIC_API_KEY?.trim() || undefined;
}

export function requireAnthropicKey(): string {
  const k = getAnthropicKey();
  if (!k) throw new Error("ANTHROPIC_API_KEY_MISSING");
  return k;
}

/** Claude Haiku 4.5 (별칭). 필요 시 ANTHROPIC_MODEL 로 고정 버전 지정. */
export function getAnthropicModel(): string {
  return process.env.ANTHROPIC_MODEL?.trim() || "claude-haiku-4-5";
}
