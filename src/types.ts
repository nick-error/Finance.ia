export type Goal = 'gastos' | 'estatisticas' | 'atrasos' | 'economizar';

export interface Profile {
  name: string;
  goal: Goal;
  /** Id do usuário no Firebase (quando entrou com Google). */
  uid?: string;
  email?: string;
  photo?: string;
  loggedWith: 'google' | 'local';
}

export type AccountType = 'fatura' | 'conta' | 'boleto' | 'emprestimo' | 'financiamento' | 'outro';

/** Uma "conta" é um dever com vencimento: cartão, boleto, aluguel... */
export interface Account {
  id: string;
  name: string;
  type?: AccountType;
  /** true (padrão) = repete todo mês sem data para acabar. false = tem número de parcelas. */
  fixed?: boolean;
  /** Só uma vez: aparece apenas em firstMonth (ex: "Pagar mãe"). */
  once?: boolean;
  /** Mês da parcela 1 (só quando fixed === false). */
  startMonth?: string;
  /** Total de parcelas (só quando fixed === false). */
  installments?: number;
  /** Primeiro mês exibido no app (o primeiro vencimento depois do cadastro). */
  firstMonth?: string;
  dueDay: number; // 1-31
  /**
   * 0 = a conta do mês vence no próprio mês (aluguel, luz).
   * 1 = vence no mês seguinte (fatura de cartão: a de novembro vence em dezembro).
   */
  dueOffset?: 0 | 1;
  color: string;
  /** Quanto você acha que deveria gastar nessa conta por mês (opcional). */
  limit?: number;
  createdAt: string;
}

/**
 * fixo: repete todo mês a partir de startMonth (até endMonth, se houver)
 * parcelado: aparece por `installments` meses a partir de startMonth
 * avulso: só em startMonth
 */
export type ItemKind = 'fixo' | 'parcelado' | 'avulso';

export interface Item {
  id: string;
  accountId: string;
  description: string;
  amount: number; // valor por mês (ou por parcela)
  kind: ItemKind;
  startMonth: string; // 'YYYY-MM'
  endMonth?: string; // só para fixo
  installments?: number; // só para parcelado
}

export interface Settings {
  reminderDays: number[]; // dias antes do vencimento (0 = no dia)
  reminderHour: number;
  theme: 'dark' | 'light';
  /** Esconde os valores na tela (privacidade). */
  hideValues: boolean;
  /** Renda mensal (opcional): usada para mostrar quanto dela está comprometido. */
  income?: number;
}

export interface AppData {
  profile: Profile | null;
  accounts: Account[];
  items: Item[];
  /** chave `${accountId}|${YYYY-MM}` -> data ISO do pagamento */
  payments: Record<string, string>;
  settings: Settings;
}
