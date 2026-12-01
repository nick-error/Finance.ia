/**
 * Validação do que a IA devolve no "lançar por texto".
 *
 * A resposta da IA é tratada como entrada NÃO confiável: tudo que não passar
 * nas regras abaixo é descartado. Arquivo sem dependências de React Native
 * (também é usado pelo backend em worker/ e pelos testes).
 */
import type { AccountType, ItemKind } from '../types';

export const AI_MAX_TEXT = 300;
export const AI_MAX_ACCOUNTS = 50;
const MAX_DESCRIPTION = 60;
const MAX_AMOUNT = 10_000_000;
const MAX_INSTALLMENTS = 120;

const KINDS: readonly ItemKind[] = ['fixo', 'parcelado', 'avulso'];

/** O que o app envia sobre cada conta: só id, nome e tipo. Nunca valores ou histórico. */
export interface AiAccountRef {
  id: string;
  name: string;
  type?: AccountType;
}

/** Rascunho de gasto que preenche o formulário. O usuário sempre revisa antes de salvar. */
export interface ExpenseDraft {
  accountId?: string;
  description: string;
  kind: ItemKind;
  /** Valor da parcela ou total, conforme valueMode. */
  amount?: number;
  valueMode: 'parcela' | 'total';
  installments?: number;
  /** Parcela atual (1 = primeira). */
  current?: number;
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

function toInt(v: unknown): number | undefined {
  const n = typeof v === 'string' ? Number(v) : v;
  return typeof n === 'number' && Number.isInteger(n) ? n : undefined;
}

/** Remove caracteres de controle e corta o tamanho. */
export function cleanText(v: unknown, max: number): string {
  if (typeof v !== 'string') return '';
  return v.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
}

/**
 * Converte a resposta crua da IA num rascunho seguro.
 * Retorna null se nada útil foi entendido.
 */
export function sanitizeDraft(raw: unknown, accounts: AiAccountRef[]): ExpenseDraft | null {
  if (!isObj(raw)) return null;

  const description = cleanText(raw.description, MAX_DESCRIPTION);

  const amountNum = typeof raw.amount === 'string' ? Number(raw.amount) : raw.amount;
  const amount =
    typeof amountNum === 'number' && Number.isFinite(amountNum) && amountNum > 0 && amountNum <= MAX_AMOUNT
      ? Math.round(amountNum * 100) / 100
      : undefined;

  if (!description && amount === undefined) return null;

  const kind: ItemKind = KINDS.includes(raw.kind as ItemKind) ? (raw.kind as ItemKind) : 'avulso';
  const valueMode = raw.valueMode === 'total' ? 'total' : 'parcela';

  // Só aceita ids de contas que existem de verdade (a IA não inventa conta).
  const accountId =
    typeof raw.accountId === 'string' && accounts.some((a) => a.id === raw.accountId) ? raw.accountId : undefined;

  const draft: ExpenseDraft = { description, kind, amount, valueMode, accountId };

  if (kind === 'parcelado') {
    const inst = toInt(raw.installments);
    if (inst !== undefined && inst >= 2 && inst <= MAX_INSTALLMENTS) {
      draft.installments = inst;
      const cur = toInt(raw.current);
      draft.current = cur !== undefined && cur >= 1 && cur <= inst ? cur : 1;
    } else {
      draft.current = 1;
    }
  } else {
    draft.valueMode = 'parcela';
  }

  return draft;
}

/** Valida e limpa o que o app manda para o backend. */
export function sanitizeAccounts(raw: unknown): AiAccountRef[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(isObj)
    .slice(0, AI_MAX_ACCOUNTS)
    .map((a) => ({ id: cleanText(a.id, 40), name: cleanText(a.name, 60), type: typeof a.type === 'string' ? (cleanText(a.type, 20) as AccountType) : undefined }))
    .filter((a) => a.id && a.name);
}
