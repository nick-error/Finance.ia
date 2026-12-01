import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button, Card, IconButton, MonthSwitcher, Progress, Screen, confirm } from '../components/ui';
import { StatusPill } from '../components/StatusPill';
import { AccountForm } from '../components/AccountForm';
import { ItemForm } from '../components/ItemForm';
import { colors, radius } from '../theme';
import { useStore } from '../store';
import type { Item } from '../types';
import {
  MonthEntry, accountActive, accountFirstMonth, accountInstallment, accountLastMonth, averageBefore, summarize, typeInfo,
} from '../logic/finance';
import { formatBRL } from '../utils/money';
import { addMonths, formatDayMonth, monthLabel } from '../utils/date';
import type { Nav } from '../../App';

const SECTIONS: { kind: MonthEntry['item']['kind']; title: string; icon: React.ComponentProps<typeof Ionicons>['name'] }[] = [
  { kind: 'fixo', title: 'Assinaturas / débito automático', icon: 'repeat' },
  { kind: 'parcelado', title: 'Compras parceladas', icon: 'layers-outline' },
  { kind: 'avulso', title: 'Compras à vista', icon: 'bag-outline' },
];

export function AccountScreen({ id, nav, back, month, setMonth }: {
  id: string; nav: Nav; back: () => void; month: string; setMonth: (m: string) => void;
}) {
  const { data, togglePaid, removeItem, deleteAccount } = useStore();
  const [editAccount, setEditAccount] = useState(false);
  const [addItem, setAddItem] = useState(false);
  const [editItem, setEditItem] = useState<Item | null>(null);
  const account = data.accounts.find((a) => a.id === id);

  const s = useMemo(() => (account ? summarize(data, account, month) : null), [data, account, month]);
  const avg = useMemo(() => averageBefore(data, id, month), [data, id, month]);

  // Abriu a conta num mês antes dela começar: pula para o primeiro mês.
  useEffect(() => {
    if (account && month < accountFirstMonth(account)) setMonth(accountFirstMonth(account));
  }, [account?.id]);

  if (!account || !s) return null;

  const info = typeInfo(account.type);
  const first = accountFirstMonth(account);
  const last = accountLastMonth(account);
  const active = accountActive(account, month);
  const inst = accountInstallment(account, month);

  const ratio = s.reference > 0 ? s.total / s.reference : 0;
  const barColor = ratio > 1 ? colors.danger : account.limit && ratio > 0.9 ? colors.warning : colors.primary;

  const onRemove = (e: MonthEntry) => {
    const isFixedOld = e.item.kind === 'fixo' && e.item.startMonth < month;
    confirm(
      'Remover gasto',
      isFixedOld
        ? `"${e.item.description}" deixará de aparecer a partir de ${monthLabel(month)}. Meses anteriores continuam iguais.`
        : `Remover "${e.item.description}"${e.item.kind === 'parcelado' ? ' e todas as suas parcelas' : ''}?`,
      () => removeItem(e.item, month),
      'Remover',
    );
  };

  const onDeleteAccount = () =>
    confirm('Excluir conta', `Excluir "${account.name}" com todos os gastos e histórico? Isso não pode ser desfeito.`, () => {
      deleteAccount(account.id);
      back();
    }, 'Excluir');

  return (
    <View style={{ flex: 1 }}>
      <Screen>
        {/* Cabeçalho com a cor da conta: deixa claro que você está DENTRO dela. */}
        <View style={{ backgroundColor: `${account.color}22`, borderColor: `${account.color}88`, borderWidth: 1, borderRadius: 24, padding: 16, gap: 14 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <IconButton icon="arrow-back" onPress={back} bg={colors.scrim} />
            <Text style={{ color: colors.muted, fontSize: 12, flex: 1 }} numberOfLines={1}>
              Painel  ›  <Text style={{ color: account.color, fontWeight: '700' }}>{account.name}</Text>
            </Text>
            <IconButton icon="create-outline" onPress={() => setEditAccount(true)} size={20} bg={colors.scrim} />
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <View style={{ width: 54, height: 54, borderRadius: 18, backgroundColor: account.color, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name={info.icon as React.ComponentProps<typeof Ionicons>['name']} size={28} color="#FFFFFF" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.text, fontSize: 24, fontWeight: '900' }} numberOfLines={1}>{account.name}</Text>
              <Text style={{ color: colors.muted, fontSize: 13 }}>
                {info.label} · {account.once
                  ? `só em ${monthLabel(first).toLowerCase()}, dia ${account.dueDay}`
                  : `vence dia ${account.dueDay}${account.dueOffset === 1 ? ' do mês seguinte' : ''}`}
              </Text>
            </View>
          </View>

          <MonthSwitcher month={month} onChange={setMonth} min={first} />

          {active && (
            <View style={{ backgroundColor: colors.scrim, borderRadius: 18, padding: 16, gap: 8 }}>
              <Text style={{ color: colors.muted, fontSize: 13, fontWeight: '600' }}>
                {account.dueOffset === 1 ? 'Fatura' : 'Total'} de {monthLabel(month).split(' ')[0].toLowerCase()}
              </Text>
              <Text style={{ color: colors.text, fontSize: 34, fontWeight: '900' }}>{formatBRL(s.total)}</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <StatusPill status={s.status} daysLeft={s.daysLeft} />
                <Text style={{ color: colors.muted, fontSize: 12 }}>
                  {s.paid && s.paidAt ? `pago em ${formatDayMonth(new Date(s.paidAt))}` : `vencimento ${formatDayMonth(s.due)}`}
                </Text>
              </View>
              <Button
                title={s.paid ? 'Desmarcar pagamento' : 'Marcar como pago'}
                icon={s.paid ? 'arrow-undo' : 'checkmark-done'}
                variant={s.paid ? 'outline' : 'primary'}
                onPress={() => togglePaid(account.id, month)}
                style={{ marginTop: 4 }}
              />
            </View>
          )}
        </View>

        {!active && (
          <Card style={{ alignItems: 'center', gap: 12 }}>
            <Ionicons name={last && month > last ? 'trophy-outline' : 'time-outline'} size={36} color={colors.primary} />
            <Text style={{ color: colors.text, textAlign: 'center', fontSize: 15 }}>
              {account.once
                ? `Esta conta é só de ${monthLabel(first)}.`
                : last && month > last
                  ? `Quitada! A última parcela foi em ${monthLabel(last)}.`
                  : `Esta conta começa em ${monthLabel(first)}.`}
            </Text>
            <Button
              title={`Ir para ${monthLabel(last && month > last ? last : first)}`}
              variant="outline"
              onPress={() => setMonth(last && month > last ? last : first)}
            />
          </Card>
        )}

        {active && (<>
        {inst && (
          <Card style={{ gap: 8 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ color: colors.muted, fontSize: 13, fontWeight: '600' }}>Parcela {inst.current} de {inst.total}</Text>
              <Text style={{ color: colors.muted, fontSize: 13 }}>
                {inst.total - inst.current === 0 ? 'Última parcela!' : `faltam ${inst.total - inst.current} · termina em ${monthLabel(last!)}`}
              </Text>
            </View>
            <Progress value={inst.current / inst.total} color={account.color} />
          </Card>
        )}

        {!account.once && <Card>
          <Text style={{ color: colors.muted, fontSize: 13, fontWeight: '600' }}>Previsto × realizado</Text>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <View>
              <Text style={{ color: colors.muted, fontSize: 12 }}>{account.limit ? 'Limite definido' : 'Fixos + parcelas'}</Text>
              <Text style={{ color: colors.text, fontSize: 18, fontWeight: '800' }}>{formatBRL(s.reference)}</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={{ color: colors.muted, fontSize: 12 }}>Realizado</Text>
              <Text style={{ color: barColor, fontSize: 18, fontWeight: '800' }}>{formatBRL(s.total)}</Text>
            </View>
          </View>
          {s.reference > 0 && <Progress value={ratio} color={barColor} />}
          <Text style={{ color: colors.muted, fontSize: 13 }}>
            {s.reference === 0
              ? 'Cadastre gastos fixos ou defina um limite para ter uma referência.'
              : ratio > 1
                ? `Acima do previsto em ${formatBRL(s.total - s.reference)} (${Math.round((ratio - 1) * 100)}%).`
                : !account.limit && s.extra === 0
                  ? 'Somente fixos e parcelas neste mês. Defina um limite (em editar) para acompanhar a folga.'
                  : `Dentro do previsto. Folga de ${formatBRL(s.reference - s.total)}.`}
          </Text>
          {avg !== null && (
            <Text style={{ color: colors.muted, fontSize: 13 }}>
              Média dos últimos meses: <Text style={{ color: colors.text, fontWeight: '700' }}>{formatBRL(avg)}</Text>
              {s.total > 0 && ` (${s.total >= avg ? '+' : ''}${Math.round(((s.total - avg) / avg) * 100)}% este mês)`}
            </Text>
          )}
        </Card>}

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 4 }}>
          <View style={{ width: 4, height: 22, borderRadius: 2, backgroundColor: account.color }} />
          <Text style={{ color: colors.text, fontWeight: '900', fontSize: 18, flex: 1 }} numberOfLines={1}>
            {account.dueOffset === 1 ? 'Lançamentos da fatura' : 'Lançamentos'}
          </Text>
        </View>

        {SECTIONS.map((sec) => {
          const entries = s.entries.filter((e) => e.item.kind === sec.kind);
          if (!entries.length) return null;
          const subtotal = entries.reduce((t, e) => t + e.amount, 0);
          return (
            <View key={sec.kind} style={{ gap: 8 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Ionicons name={sec.icon} size={16} color={colors.muted} />
                <Text style={{ color: colors.text, fontWeight: '800', fontSize: 15, flex: 1 }}>{sec.title}</Text>
                <Text style={{ color: colors.muted, fontWeight: '700' }}>{formatBRL(subtotal)}</Text>
              </View>
              {entries.map((e) => (
                <Pressable
                  key={e.item.id}
                  onPress={() => setEditItem(e.item)}
                  style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, borderLeftWidth: 3, borderLeftColor: account.color, opacity: pressed ? 0.8 : 1 })}
                >
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={{ color: colors.text, fontWeight: '600', fontSize: 15 }}>{e.item.description}</Text>
                    {e.installmentNumber && (
                      <Text style={{ color: colors.muted, fontSize: 12 }}>
                        Parcela {e.installmentNumber}/{e.item.installments}
                        {e.item.installments! - e.installmentNumber > 0
                          ? ` · termina em ${monthLabel(addMonths(month, e.item.installments! - e.installmentNumber))}`
                          : ' · última parcela!'}
                      </Text>
                    )}
                  </View>
                  <Text style={{ color: colors.text, fontWeight: '700' }}>{formatBRL(e.amount)}</Text>
                  <Pressable onPress={() => onRemove(e)} hitSlop={10}>
                    <Ionicons name="trash-outline" size={18} color={colors.muted} />
                  </Pressable>
                </Pressable>
              ))}
            </View>
          );
        })}

        {s.entries.length === 0 && (
          <Card style={{ alignItems: 'center' }}>
            <Text style={{ color: colors.muted, textAlign: 'center' }}>
              Nenhum lançamento neste mês.{'\n'}Adicione assinaturas, compras parceladas ou à vista.
            </Text>
          </Card>
        )}

        <Pressable
          onPress={() => setAddItem(true)}
          style={({ pressed }) => ({
            height: 52, borderRadius: radius.md, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
            borderWidth: 1.5, borderStyle: 'dashed', borderColor: account.color, backgroundColor: `${account.color}14`,
            opacity: pressed ? 0.7 : 1,
          })}
        >
          <Ionicons name="add" size={20} color={account.color} />
          <Text style={{ color: account.color, fontWeight: '800', fontSize: 15 }}>
            Adicionar gasto {account.dueOffset === 1 ? 'nesta fatura' : ''}
          </Text>
        </Pressable>
        </>)}
        <Button title="Excluir conta" icon="trash-outline" variant="ghost" onPress={onDeleteAccount} />
      </Screen>

      <AccountForm visible={editAccount} onClose={() => setEditAccount(false)} account={account} />
      <ItemForm visible={!!editItem} onClose={() => setEditItem(null)} item={editItem ?? undefined} accountId={account.id} month={month} maxInstallments={info.maxInstallments} accountName={account.name} accountColor={account.color} />
      <ItemForm visible={addItem} onClose={() => setAddItem(false)} accountId={account.id} month={month} maxInstallments={info.maxInstallments} accountName={account.name} accountColor={account.color} />
    </View>
  );
}
