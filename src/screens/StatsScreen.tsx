import React, { useMemo } from 'react';
import { Text, View } from 'react-native';
import { Card, IconBadge, IconName, MonthSwitcher, Progress, Screen, ScreenHeader } from '../components/ui';
import { colors } from '../theme';
import { useStore } from '../store';
import { ACCOUNT_TYPES, activeInstallments, minMonth, monthOverview, monthTotal, typeInfo } from '../logic/finance';
import { formatBRL } from '../utils/money';
import { addMonths, monthLabel, monthShort } from '../utils/date';

const CATEGORY: Record<string, string> = {
  fatura: 'Cartões de crédito',
  conta: 'Contas da casa',
  boleto: 'Boletos e carnês',
  emprestimo: 'Empréstimos',
  financiamento: 'Financiamentos',
  outro: 'Outros',
};

function Tile({ icon, label, value, hint }: { icon: IconName; label: string; value: string; hint?: string }) {
  return (
    <View style={{ flexBasis: '47%', flexGrow: 1, backgroundColor: colors.card, borderRadius: 18, borderWidth: 1, borderColor: colors.border, padding: 14, gap: 8 }}>
      <IconBadge icon={icon} size={32} />
      <Text style={{ color: colors.muted, fontSize: 12, fontWeight: '600' }}>{label}</Text>
      <Text style={{ color: colors.text, fontSize: 18, fontWeight: '800' }} numberOfLines={1} adjustsFontSizeToFit>{value}</Text>
      {hint && <Text style={{ color: colors.muted, fontSize: 11 }}>{hint}</Text>}
    </View>
  );
}

export function StatsScreen({ month, setMonth }: { month: string; setMonth: (m: string) => void }) {
  const { data } = useStore();

  const history = useMemo(
    () => Array.from({ length: 6 }, (_, i) => addMonths(month, i - 5)).map((m) => ({ m, total: monthTotal(data, m) })),
    [data, month],
  );
  const future = useMemo(
    () => Array.from({ length: 3 }, (_, i) => addMonths(month, i + 1)).map((m) => ({ m, total: monthTotal(data, m) })),
    [data, month],
  );
  const o = useMemo(() => monthOverview(data, month), [data, month]);
  const installments = useMemo(() => activeInstallments(data, month), [data, month]);

  const max = Math.max(1, ...history.map((h) => h.total), ...future.map((f) => f.total));
  const debtLeft = installments.reduce((s, x) => s + x.remainingValue, 0);
  const withData = history.filter((h) => h.total > 0);
  const average = withData.length ? withData.reduce((s, h) => s + h.total, 0) / withData.length : 0;
  const prev = history[history.length - 2]?.total ?? 0;
  const delta = prev > 0 ? Math.round(((o.total - prev) / prev) * 100) : null;
  const income = data.settings.income;

  const byAccount = o.summaries.filter((x) => x.total > 0).sort((a, b) => b.total - a.total);
  const byCategory = ACCOUNT_TYPES.map((t) => ({
    type: t.value,
    icon: t.icon as IconName,
    total: o.summaries.filter((s) => typeInfo(s.account.type).value === t.value).reduce((sum, s) => sum + s.total, 0),
  }))
    .filter((c) => c.total > 0)
    .sort((a, b) => b.total - a.total);

  return (
    <Screen>
      <ScreenHeader title="Relatórios" subtitle="Evolução e composição das despesas" />
      <MonthSwitcher month={month} onChange={setMonth} min={minMonth(data)} />

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
        <Tile
          icon="wallet-outline"
          label="Total do mês"
          value={formatBRL(o.total)}
          hint={delta === null ? undefined : `${delta >= 0 ? '+' : ''}${delta}% em relação ao mês anterior`}
        />
        <Tile icon="analytics-outline" label="Média mensal" value={formatBRL(average)} hint={withData.length ? `Base: ${withData.length} ${withData.length > 1 ? 'meses' : 'mês'}` : 'Sem histórico'} />
        <Tile icon="layers-outline" label="A pagar em parcelas" value={formatBRL(debtLeft)} hint={`${installments.length} parcelamento${installments.length === 1 ? '' : 's'} ativo${installments.length === 1 ? '' : 's'}`} />
        <Tile
          icon="pie-chart-outline"
          label="Renda comprometida"
          value={income && income > 0 ? `${Math.round((o.total / income) * 100)}%` : '—'}
          hint={income && income > 0 ? `de ${formatBRL(income)}` : 'Informe sua renda em Ajustes'}
        />
      </View>

      <Card>
        <Text style={{ color: colors.text, fontSize: 15, fontWeight: '800' }}>Evolução mensal</Text>
        <Text style={{ color: colors.muted, fontSize: 12 }}>Últimos 6 meses e previsão dos próximos 3</Text>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', height: 150, gap: 6, marginTop: 8 }}>
          {[...history, ...future].map(({ m, total }, i) => {
            const isFuture = i >= history.length;
            const isSel = m === month;
            return (
              <View key={m} style={{ flex: 1, alignItems: 'center', gap: 4 }}>
                <View
                  style={{
                    width: '100%', height: Math.max(3, (total / max) * 120), borderRadius: 6,
                    backgroundColor: isSel ? colors.primary : isFuture ? 'transparent' : `${colors.primary}66`,
                    borderWidth: isFuture ? 1.5 : 0, borderColor: `${colors.primary}99`, borderStyle: 'dashed',
                  }}
                />
                <Text style={{ color: isSel ? colors.text : colors.muted, fontSize: 10, fontWeight: isSel ? '800' : '500' }}>{monthShort(m)}</Text>
              </View>
            );
          })}
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 }}>
          <Text style={{ color: colors.muted, fontSize: 12 }}>
            {monthLabel(month)}: <Text style={{ color: colors.text, fontWeight: '700' }}>{formatBRL(o.total)}</Text>
          </Text>
          <Text style={{ color: colors.muted, fontSize: 12 }}>
            Próximo mês: <Text style={{ color: colors.text, fontWeight: '700' }}>{formatBRL(future[0].total)}</Text>
          </Text>
        </View>
      </Card>

      <Card style={{ gap: 14 }}>
        <Text style={{ color: colors.text, fontSize: 15, fontWeight: '800' }}>Por categoria</Text>
        {byCategory.length === 0 && <Text style={{ color: colors.muted }}>Sem despesas neste mês.</Text>}
        {byCategory.map((c) => (
          <View key={c.type} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <IconBadge icon={c.icon} size={34} />
            <View style={{ flex: 1, gap: 6 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={{ color: colors.text, fontWeight: '700', fontSize: 14 }}>{CATEGORY[c.type]}</Text>
                <Text style={{ color: colors.muted, fontSize: 13 }}>
                  {formatBRL(c.total)} · {Math.round((c.total / o.total) * 100)}%
                </Text>
              </View>
              <Progress value={c.total / o.total} height={6} />
            </View>
          </View>
        ))}
      </Card>

      <Card style={{ gap: 14 }}>
        <Text style={{ color: colors.text, fontSize: 15, fontWeight: '800' }}>Por conta</Text>
        {byAccount.length === 0 && <Text style={{ color: colors.muted }}>Sem despesas neste mês.</Text>}
        {byAccount.map((s) => (
          <View key={s.account.id} style={{ gap: 6 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ color: colors.text, fontWeight: '700', fontSize: 14, flex: 1 }} numberOfLines={1}>{s.account.name}</Text>
              <Text style={{ color: colors.muted, fontSize: 13 }}>
                {formatBRL(s.total)} · {Math.round((s.total / o.total) * 100)}%
              </Text>
            </View>
            <Progress value={s.total / o.total} color={s.account.color} height={6} />
          </View>
        ))}
      </Card>

      <Card style={{ gap: 14 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={{ color: colors.text, fontSize: 15, fontWeight: '800' }}>Parcelamentos em andamento</Text>
          <Text style={{ color: colors.muted, fontSize: 12 }}>{formatBRL(debtLeft)} restantes</Text>
        </View>
        {installments.length === 0 && <Text style={{ color: colors.muted }}>Nenhum parcelamento neste mês.</Text>}
        {installments.map((x) => {
          const acc = data.accounts.find((a) => a.id === x.accountId);
          return (
            <View key={x.id} style={{ gap: 6 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={{ color: colors.text, fontWeight: '700', fontSize: 14, flex: 1 }} numberOfLines={1}>
                  {x.description} <Text style={{ color: colors.muted, fontWeight: '400' }}>· {acc?.name}</Text>
                </Text>
                <Text style={{ color: colors.muted, fontSize: 13 }}>{x.current}/{x.total}</Text>
              </View>
              <Progress value={x.current / x.total} color={acc?.color} height={6} />
              <Text style={{ color: colors.muted, fontSize: 12 }}>
                {x.remaining === 0
                  ? 'Última parcela'
                  : `Restam ${x.remaining} · ${formatBRL(x.remainingValue)} · término em ${monthLabel(addMonths(month, x.remaining))}`}
              </Text>
            </View>
          );
        })}
      </Card>
    </Screen>
  );
}
