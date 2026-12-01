import { Account, AccountType, AppData, Item } from '../types';
import { addMonths, currentMonth, daysUntil, diffMonths, dueDate, startOfToday } from '../utils/date';

export const ACCOUNT_TYPES: {
  value: AccountType;
  label: string;
  hint: string;
  icon: string;
  maxInstallments: number;
  /** Fixo (todo mês) ou só uma vez, por padrão. */
  fixedByDefault: boolean;
  /** Se fixo: tem número de parcelas por padrão? */
  installmentsByDefault: boolean;
  dueOffset: 0 | 1;
}[] = [
  { value: 'fatura', label: 'Fatura de cartão', hint: 'Nubank, Itaú, Inter...', icon: 'card-outline', maxInstallments: 24, fixedByDefault: true, installmentsByDefault: false, dueOffset: 1 },
  { value: 'conta', label: 'Conta fixa', hint: 'Aluguel, luz, internet...', icon: 'home-outline', maxInstallments: 24, fixedByDefault: true, installmentsByDefault: false, dueOffset: 0 },
  { value: 'boleto', label: 'Boleto / carnê', hint: 'Compras no boleto', icon: 'barcode-outline', maxInstallments: 24, fixedByDefault: true, installmentsByDefault: true, dueOffset: 0 },
  { value: 'emprestimo', label: 'Empréstimo', hint: 'Pessoal, consignado...', icon: 'cash-outline', maxInstallments: 96, fixedByDefault: true, installmentsByDefault: true, dueOffset: 0 },
  { value: 'financiamento', label: 'Financiamento', hint: 'Carro, moto, imóvel...', icon: 'car-outline', maxInstallments: 120, fixedByDefault: true, installmentsByDefault: true, dueOffset: 0 },
  { value: 'outro', label: 'Outro / lembrete', hint: 'Pagar mãe, IPVA...', icon: 'notifications-outline', maxInstallments: 24, fixedByDefault: false, installmentsByDefault: false, dueOffset: 0 },
];

export const typeInfo = (t?: AccountType) => ACCOUNT_TYPES.find((x) => x.value === t) ?? ACCOUNT_TYPES[1];

/** Primeiro mês cujo vencimento ainda não passou (este mês ou o próximo). */
export function firstOpenMonth(dueDay: number, dueOffset: 0 | 1) {
  const cur = currentMonth();
  return dueDate(addMonths(cur, dueOffset), dueDay) >= startOfToday() ? cur : addMonths(cur, 1);
}

export const accountFirstMonth = (a: Account) => a.firstMonth ?? a.createdAt.slice(0, 7);

/** Número da parcela da conta no mês (contas não fixas). */
export function accountInstallment(a: Account, month: string) {
  if (a.once || a.fixed !== false || !a.installments || !a.startMonth) return null;
  return { current: diffMonths(a.startMonth, month) + 1, total: a.installments };
}

export function accountLastMonth(a: Account) {
  if (a.once) return accountFirstMonth(a);
  if (a.fixed !== false || !a.installments || !a.startMonth) return null;
  return addMonths(a.startMonth, a.installments - 1);
}

/** A conta existe nesse mês? (depois do cadastro e antes da última parcela) */
export function accountActive(a: Account, month: string) {
  if (diffMonths(accountFirstMonth(a), month) < 0) return false;
  const last = accountLastMonth(a);
  return !last || diffMonths(month, last) >= 0;
}

/** Mês mais antigo que dá para ver no app. */
export function minMonth(data: AppData) {
  return data.accounts.map(accountFirstMonth).reduce((min, m) => (m < min ? m : min), currentMonth());
}

export interface MonthEntry {
  item: Item;
  amount: number;
  installmentNumber?: number; // 3 (de 10)
}

export type Status = 'pago' | 'atrasado' | 'hoje' | 'proximo' | 'aberto';

export interface AccountSummary {
  account: Account;
  entries: MonthEntry[];
  total: number;
  planned: number; // fixos + parcelas
  extra: number; // avulsos
  reference: number; // quanto "deveria" gastar (limite ou planejado)
  paid: boolean;
  paidAt?: string;
  due: Date;
  daysLeft: number;
  status: Status;
}

export const payKey = (accountId: string, month: string) => `${accountId}|${month}`;

/** Data de vencimento da conta/fatura do mês `month`. */
export const accountDueDate = (account: Account, month: string) =>
  dueDate(addMonths(month, account.dueOffset ?? 0), account.dueDay);

export function entriesForMonth(items: Item[], accountId: string, month: string): MonthEntry[] {
  const out: MonthEntry[] = [];
  for (const item of items) {
    if (item.accountId !== accountId) continue;
    if (item.kind === 'fixo') {
      if (diffMonths(item.startMonth, month) >= 0 && (!item.endMonth || diffMonths(month, item.endMonth) >= 0)) {
        out.push({ item, amount: item.amount });
      }
    } else if (item.kind === 'parcelado') {
      const n = diffMonths(item.startMonth, month) + 1;
      if (n >= 1 && n <= (item.installments ?? 1)) {
        out.push({ item, amount: item.amount, installmentNumber: n });
      }
    } else if (item.startMonth === month) {
      out.push({ item, amount: item.amount });
    }
  }
  return out;
}

export function summarize(data: AppData, account: Account, month: string, soonDays = 3): AccountSummary {
  const entries = entriesForMonth(data.items, account.id, month);
  let planned = 0;
  let extra = 0;
  for (const e of entries) {
    if (e.item.kind === 'avulso') extra += e.amount;
    else planned += e.amount;
  }
  const total = planned + extra;
  const paidAt = data.payments[payKey(account.id, month)];
  const due = accountDueDate(account, month);
  const daysLeft = daysUntil(due);
  let status: Status;
  if (paidAt) status = 'pago';
  else if (daysLeft < 0) status = 'atrasado';
  else if (daysLeft === 0) status = 'hoje';
  else if (daysLeft <= soonDays) status = 'proximo';
  else status = 'aberto';

  return {
    account,
    entries,
    total,
    planned,
    extra,
    // Gasto de uma vez só já é o "previsto": não conta como gasto além do planejado.
    reference: account.limit && account.limit > 0 ? account.limit : account.once ? total : planned,
    paid: !!paidAt,
    paidAt,
    due,
    daysLeft,
    status,
  };
}

export function monthOverview(data: AppData, month: string) {
  const soon = Math.max(3, ...data.settings.reminderDays);
  const summaries = data.accounts
    .filter((a) => accountActive(a, month))
    .map((a) => summarize(data, a, month, soon))
    .sort((a, b) => {
      if (a.paid !== b.paid) return a.paid ? 1 : -1;
      return a.due.getTime() - b.due.getTime();
    });
  const total = summaries.reduce((s, x) => s + x.total, 0);
  const paid = summaries.filter((x) => x.paid).reduce((s, x) => s + x.total, 0);
  const reference = summaries.reduce((s, x) => s + x.reference, 0);
  const pendingCount = summaries.filter((x) => !x.paid).length;
  const urgent = summaries.filter((x) => x.status === 'atrasado' || x.status === 'hoje' || x.status === 'proximo');
  return { summaries, total, paid, pending: total - paid, reference, pendingCount, urgent };
}

/** Média do total da conta nos `n` meses anteriores que tiveram gastos. */
export function averageBefore(data: AppData, accountId: string, month: string, n = 3) {
  const values: number[] = [];
  const acc = data.accounts.find((a) => a.id === accountId);
  // Só conta meses desde que a conta foi criada no app (parcelas antigas distorceriam a média).
  const firstMonth = acc ? accountFirstMonth(acc) : null;
  for (let i = 1; i <= 12 && values.length < n; i++) {
    const m = addMonths(month, -i);
    if (firstMonth && diffMonths(firstMonth, m) < 0) break;
    const total = entriesForMonth(data.items, accountId, m).reduce((s, e) => s + e.amount, 0);
    if (total > 0) values.push(total);
  }
  if (!values.length) return null;
  return values.reduce((s, v) => s + v, 0) / values.length;
}

/** Parcelas ativas no mês (compras parceladas + empréstimos/financiamentos), com quantas faltam. */
export function activeInstallments(data: AppData, month: string) {
  const fromItems = data.items
    .filter((i) => i.kind === 'parcelado')
    .map((i) => {
      const n = diffMonths(i.startMonth, month) + 1;
      const total = i.installments ?? 1;
      return { id: i.id, description: i.description, accountId: i.accountId, current: n, total, remaining: total - n, remainingValue: (total - n) * i.amount };
    });
  const fromAccounts = data.accounts
    .filter((a) => accountActive(a, month))
    .map((a) => {
      const inst = accountInstallment(a, month);
      if (!inst) return null;
      const monthly = entriesForMonth(data.items, a.id, month).reduce((s, e) => s + e.amount, 0);
      const remaining = inst.total - inst.current;
      return { id: a.id, description: typeInfo(a.type).label, accountId: a.id, ...inst, remaining, remainingValue: remaining * monthly };
    })
    .filter((x): x is NonNullable<typeof x> => !!x);
  return [...fromItems, ...fromAccounts]
    .filter((x) => x.current >= 1 && x.current <= x.total)
    .sort((a, b) => a.remaining - b.remaining);
}

export function monthTotal(data: AppData, month: string) {
  return data.accounts.filter((a) => accountActive(a, month)).reduce(
    (s, a) => s + entriesForMonth(data.items, a.id, month).reduce((t, e) => t + e.amount, 0),
    0,
  );
}
