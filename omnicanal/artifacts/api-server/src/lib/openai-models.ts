// El modelo de IA por defecto, en un solo sitio. OpenAI apagó gpt-5-mini el
// 2026-12-11 y los agentes dejaron de contestar: estaba escrito en cada llamada y
// también guardado en la base, en cada agente. OPENAI_MODEL permite cambiarlo sin
// publicar código.
// Retiros: https://developers.openai.com/api/docs/deprecations
export const DEFAULT_MODEL = process.env.OPENAI_MODEL?.trim() || "gpt-6.1-terra";

const RETIRED_MODELS = /^gpt-5(-mini|-nano)?(-2025-08-07)?$/;

/** El modelo elegido para un agente, o el de por defecto si no tiene o ya no existe. */
export function resolveModel(model?: string | null): string {
  const chosen = model?.trim();
  return !chosen || RETIRED_MODELS.test(chosen) ? DEFAULT_MODEL : chosen;
}
