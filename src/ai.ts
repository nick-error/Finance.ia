/**
 * "Lançar por texto": manda a frase para o backend (worker/), que usa o Gemini
 * para transformar em um rascunho de gasto. O usuário revisa antes de salvar.
 *
 * Privacidade: só vão a frase digitada e o id/nome/tipo das contas. Nada de valores ou histórico.
 */
import { AI_ENDPOINT } from './config';
import { getIdToken } from './cloud';
import { AI_MAX_TEXT, AiAccountRef, ExpenseDraft, sanitizeDraft } from './logic/aiDraft';

export const aiConfigured = () => !!AI_ENDPOINT;

export class AiError extends Error {}

export async function parseExpenseText(text: string, accounts: AiAccountRef[], month: string): Promise<ExpenseDraft | null> {
  const token = await getIdToken().catch(() => null);
  if (!token) throw new AiError('Entre com sua conta Google para usar este recurso.');

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 20_000);
  let res: Response;
  try {
    res = await fetch(`${AI_ENDPOINT.replace(/\/$/, '')}/parse`, {
      method: 'POST',
      signal: ctrl.signal,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ text: text.slice(0, AI_MAX_TEXT), accounts, month }),
    });
  } catch {
    throw new AiError('Não foi possível falar com o servidor. Verifique a internet e tente de novo.');
  } finally {
    clearTimeout(timer);
  }

  if (res.status === 401) throw new AiError('Sua sessão expirou. Saia e entre de novo com o Google.');
  if (res.status === 429) throw new AiError('Muitas tentativas seguidas. Espere um minuto e tente de novo.');
  if (!res.ok) throw new AiError('A IA não respondeu agora. Tente de novo em instantes ou cadastre manualmente.');

  const body = (await res.json().catch(() => null)) as { draft?: unknown } | null;
  // Valida de novo aqui: o app não confia cegamente nem no próprio backend.
  return sanitizeDraft(body?.draft, accounts);
}
