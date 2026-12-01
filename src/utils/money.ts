let hidden = false;

/** Liga/desliga o modo "ocultar valores" (definido em Ajustes ou no olho do painel). */
export function setMoneyHidden(v: boolean) {
  hidden = v;
}

/** Sempre mostra o valor (formulários, notificações). */
export function formatBRLRaw(v: number) {
  const neg = v < 0;
  const [int, dec] = Math.abs(v).toFixed(2).split('.');
  const intFmt = int.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${neg ? '-' : ''}R$ ${intFmt},${dec}`;
}

/** Valor para exibição nas telas: respeita o modo "ocultar valores". */
export function formatBRL(v: number) {
  return hidden ? 'R$ ••••' : formatBRLRaw(v);
}

/** Aceita "1.234,56", "1234,56" ou "1234.56". */
export function parseBRL(s: string): number {
  const clean = s.replace(/[^\d,.-]/g, '');
  if (!clean) return NaN;
  if (clean.includes(',')) return Number(clean.replace(/\./g, '').replace(',', '.'));
  return Number(clean);
}

export function toInputBRL(v: number | undefined) {
  if (v === undefined || isNaN(v)) return '';
  return v.toFixed(2).replace('.', ',');
}
