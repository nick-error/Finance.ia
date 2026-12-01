import React, { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  Avatar, Button, Card, Chip, IconBadge, IconButton, IconName, MonthSwitcher, Progress, Screen, SectionHeader, Stat,
} from '../components/ui';
import { StatusPill } from '../components/StatusPill';
import { AccountForm } from '../components/AccountForm';
import { QuickAddSheet } from '../components/QuickAddSheet';
import { aiConfigured } from '../ai';
import { colors, radius } from '../theme';
import { useStore } from '../store';
import { ACCOUNT_TYPES, AccountSummary, accountInstallment, minMonth, monthOverview, typeInfo } from '../logic/finance';
import { AccountType } from '../types';
import { formatBRL } from '../utils/money';
import { formatDayMonth, monthLabel } from '../utils/date';
import type { Nav } from '../../App';

const CATEGORY_TITLES: Record<AccountType, string> = {
  fatura: 'Cartões de crédito',
  conta: 'Contas da casa',
  boleto: 'Boletos e carnês',
  emprestimo: 'Empréstimos',
  financiamento: 'Financiamentos',
  outro: 'Outros',
};

type Filter = 'todas' | 'pendentes' | 'pagas';

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Bom dia';
  if (h < 18) return 'Boa tarde';
  return 'Boa noite';
}

export function HomeScreen({ nav, month, setMonth }: { nav: Nav; month: string; setMonth: (m: string) => void }) {
  const { data, togglePaid, updateSettings } = useStore();
  const [showForm, setShowForm] = useState(false);
  const [showQuick, setShowQuick] = useState(false);
  const [filter, setFilter] = useState<Filter>('todas');
  const o = useMemo(() => monthOverview(data, month), [data, month]);
  const over = o.reference > 0 ? o.total / o.reference : 0;
  const monthName = monthLabel(month).split(' ')[0].toLowerCase();
  const paidCount = o.summaries.length - o.pendingCount;
  const allPaid = o.summaries.length > 0 && o.pendingCount === 0;
  const income = data.settings.income;
  const hidden = data.settings.hideValues;

  const visible = o.summaries.filter((s) => (filter === 'todas' ? true : filter === 'pagas' ? s.paid : !s.paid));

  // Fixos agrupados por categoria (na ordem dos tipos); não fixos à parte.
  const fixedGroups = ACCOUNT_TYPES.map((t) => {
    const items = visible.filter((s) => !s.account.once && typeInfo(s.account.type).value === t.value);
    return { type: t.value, items, total: items.reduce((sum, s) => sum + s.total, 0) };
  }).filter((g) => g.items.length > 0);
  const onceItems = visible.filter((s) => s.account.once);

  const renderRow = (s: AccountSummary) => {
    const inst = accountInstallment(s.account, month);
    return (
      <Pressable
        key={s.account.id}
        onPress={() => nav({ name: 'account', id: s.account.id })}
        style={({ pressed }) => ({
          flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14,
          backgroundColor: colors.card, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border,
          opacity: pressed ? 0.8 : 1,
        })}
      >
        <View style={{ opacity: s.paid ? 0.5 : 1 }}>
          <IconBadge icon={typeInfo(s.account.type).icon as IconName} color={s.account.color} size={42} />
        </View>
        <View style={{ flex: 1, gap: 4, opacity: s.paid ? 0.55 : 1 }}>
          <Text style={{ color: colors.text, fontSize: 15, fontWeight: '700' }} numberOfLines={1}>
            {s.account.name}
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <StatusPill status={s.status} daysLeft={s.daysLeft} />
            <Text style={{ color: colors.muted, fontSize: 12 }}>
              {formatDayMonth(s.due)}
              {inst ? ` · ${inst.current}/${inst.total}` : ''}
            </Text>
          </View>
        </View>
        <Text style={{ color: colors.text, fontWeight: '800', fontSize: 15, opacity: s.paid ? 0.55 : 1 }}>{formatBRL(s.total)}</Text>
        <Pressable onPress={() => togglePaid(s.account.id, month)} hitSlop={12}>
          <Ionicons name={s.paid ? 'checkmark-circle' : 'ellipse-outline'} size={30} color={s.paid ? colors.primary : colors.border} />
        </Pressable>
      </Pressable>
    );
  };

  return (
    <View style={{ flex: 1 }}>
      <Screen>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Avatar name={data.profile?.name} photo={data.profile?.photo} />
          <View style={{ flex: 1 }}>
            <Text style={{ color: colors.muted, fontSize: 13 }}>{greeting()},</Text>
            <Text style={{ color: colors.text, fontSize: 22, fontWeight: '800', letterSpacing: -0.3 }} numberOfLines={1}>
              {data.profile?.name}
            </Text>
          </View>
          <IconButton
            icon={hidden ? 'eye-off-outline' : 'eye-outline'}
            onPress={() => updateSettings({ hideValues: !hidden })}
            size={20}
          />
        </View>

        <MonthSwitcher month={month} onChange={setMonth} min={minMonth(data)} />

        {aiConfigured() && data.accounts.length > 0 && (
          <Pressable
            onPress={() => setShowQuick(true)}
            style={({ pressed }) => ({
              flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: radius.lg,
              backgroundColor: colors.card, borderWidth: 1, borderColor: `${colors.primary}66`, opacity: pressed ? 0.8 : 1,
            })}
          >
            <IconBadge icon="sparkles" size={38} />
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.text, fontWeight: '800', fontSize: 15 }}>Lançar por texto</Text>
              <Text style={{ color: colors.muted, fontSize: 12 }}>Ex.: "Celular de 1.200 em 10x no Nubank"</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.muted} />
          </Pressable>
        )}

        {/* Resumo do mês */}
        <View style={{ backgroundColor: colors.primaryDark, borderRadius: 24, padding: 20, gap: 14, borderWidth: 1, borderColor: `${colors.primary}55` }}>
          <View style={{ gap: 2 }}>
            <Text style={{ color: colors.muted, fontSize: 13, fontWeight: '700' }}>
              {allPaid ? `Tudo pago em ${monthName}` : `A pagar em ${monthName}`}
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Text style={{ color: colors.text, fontSize: 36, fontWeight: '900', letterSpacing: -1 }}>{formatBRL(o.pending)}</Text>
              {allPaid && <Ionicons name="checkmark-circle" size={28} color={colors.primary} />}
            </View>
          </View>
          <Progress value={o.total ? o.paid / o.total : 0} />
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Stat label="Total do mês" value={formatBRL(o.total)} />
            <Stat label="Já pago" value={formatBRL(o.paid)} color={colors.primary} align="center" />
            <Stat label="Contas" value={`${paidCount} de ${o.summaries.length} pagas`} align="right" />
          </View>
          {!!income && income > 0 && o.total > 0 && (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.scrim, borderRadius: 12, padding: 10 }}>
              <Ionicons name="pie-chart-outline" size={16} color={colors.muted} />
              <Text style={{ color: colors.text, fontSize: 13, flex: 1 }}>
                Compromete <Text style={{ fontWeight: '800' }}>{Math.round((o.total / income) * 100)}%</Text> da sua renda mensal
                {hidden ? '' : ` · sobram ${formatBRL(income - o.total)}`}
              </Text>
            </View>
          )}
        </View>

        {/* Atenção: vencendo ou em atraso */}
        {o.urgent.length > 0 && (
          <Card style={{ borderColor: o.urgent.some((u) => u.status === 'atrasado') ? colors.danger : colors.warning, gap: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Ionicons name="alert-circle" size={20} color={o.urgent.some((u) => u.status === 'atrasado') ? colors.danger : colors.warning} />
              <Text style={{ color: colors.text, fontWeight: '800', fontSize: 15 }}>Requer atenção</Text>
            </View>
            {o.urgent.map((u) => (
              <View key={u.account.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Pressable style={{ flex: 1, gap: 3 }} onPress={() => nav({ name: 'account', id: u.account.id })}>
                  <Text style={{ color: colors.text, fontWeight: '700' }} numberOfLines={1}>{u.account.name}</Text>
                  <StatusPill status={u.status} daysLeft={u.daysLeft} />
                </Pressable>
                <Text style={{ color: colors.text, fontWeight: '800' }}>{formatBRL(u.total)}</Text>
                <Pressable
                  onPress={() => togglePaid(u.account.id, month)}
                  style={{ paddingHorizontal: 12, height: 34, borderRadius: 17, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}
                >
                  <Text style={{ color: colors.onPrimary, fontWeight: '800', fontSize: 13 }}>Pagar</Text>
                </Pressable>
              </View>
            ))}
          </Card>
        )}

        {/* Previsto x realizado */}
        {o.reference > 0 && (
          <Card>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={{ color: colors.text, fontSize: 15, fontWeight: '800' }}>Previsto × realizado</Text>
              <Text style={{ color: over > 1 ? colors.danger : colors.primary, fontWeight: '800', fontSize: 14 }}>{Math.round(over * 100)}%</Text>
            </View>
            <Progress value={over} color={over > 1 ? colors.danger : over > 0.9 && over < 1 ? colors.warning : colors.primary} />
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Stat label="Previsto" value={formatBRL(o.reference)} />
              <Stat label="Realizado" value={formatBRL(o.total)} align="center" />
              <Stat
                label={over > 1 ? 'Acima' : 'Folga'}
                value={formatBRL(Math.abs(o.reference - o.total))}
                color={over > 1 ? colors.danger : colors.primary}
                align="right"
              />
            </View>
          </Card>
        )}

        {o.summaries.length === 0 && (
          <Card style={{ alignItems: 'center', paddingVertical: 32, gap: 12 }}>
            <IconBadge icon="receipt-outline" size={56} />
            <Text style={{ color: colors.text, fontWeight: '800', fontSize: 17 }}>
              {data.accounts.length ? 'Nada a pagar neste mês' : 'Nenhuma conta cadastrada'}
            </Text>
            <Text style={{ color: colors.muted, textAlign: 'center', lineHeight: 20 }}>
              {data.accounts.length
                ? 'Cadastre uma conta ou um lembrete para este mês.'
                : 'Comece cadastrando sua primeira conta.\nExemplo: Cartão Nubank, vencimento dia 9.'}
            </Text>
            <Button title="Cadastrar conta" icon="add" onPress={() => setShowForm(true)} style={{ alignSelf: 'stretch' }} />
          </Card>
        )}

        {o.summaries.length > 0 && (
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
            <Chip label={`Todas · ${o.summaries.length}`} active={filter === 'todas'} onPress={() => setFilter('todas')} />
            <Chip label={`Pendentes · ${o.pendingCount}`} active={filter === 'pendentes'} onPress={() => setFilter('pendentes')} />
            <Chip label={`Pagas · ${paidCount}`} active={filter === 'pagas'} onPress={() => setFilter('pagas')} />
          </View>
        )}

        {o.summaries.length > 0 && visible.length === 0 && (
          <Card style={{ alignItems: 'center', paddingVertical: 24 }}>
            <Ionicons name={filter === 'pendentes' ? 'checkmark-done-circle-outline' : 'time-outline'} size={32} color={colors.muted} />
            <Text style={{ color: colors.muted }}>
              {filter === 'pendentes' ? 'Nenhuma conta pendente neste mês.' : 'Nenhuma conta paga neste mês ainda.'}
            </Text>
          </Card>
        )}

        {fixedGroups.length > 0 && (
          <SectionHeader
            icon="repeat"
            title="Gastos fixos"
            subtitle="Recorrentes, todo mês"
            right={<Text style={{ color: colors.text, fontWeight: '800' }}>{formatBRL(fixedGroups.reduce((t, g) => t + g.total, 0))}</Text>}
          />
        )}
        {fixedGroups.map((g) => (
          <View key={g.type} style={{ gap: 8 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 4 }}>
              <Text style={{ color: colors.muted, fontWeight: '700', fontSize: 12, flex: 1, textTransform: 'uppercase', letterSpacing: 0.6 }}>
                {CATEGORY_TITLES[g.type]}
              </Text>
              <Text style={{ color: colors.muted, fontWeight: '700', fontSize: 12 }}>{formatBRL(g.total)}</Text>
            </View>
            {g.items.map(renderRow)}
          </View>
        ))}

        {onceItems.length > 0 && (
          <>
            <SectionHeader
              icon="flash-outline"
              title="Gastos eventuais"
              subtitle="Somente neste mês"
              right={<Text style={{ color: colors.text, fontWeight: '800' }}>{formatBRL(onceItems.reduce((t, s) => t + s.total, 0))}</Text>}
            />
            {onceItems.map(renderRow)}
          </>
        )}
      </Screen>

      {o.summaries.length > 0 && (
        <Pressable
          onPress={() => setShowForm(true)}
          style={({ pressed }) => ({
            position: 'absolute', right: 20, bottom: 16, width: 56, height: 56, borderRadius: 28,
            alignItems: 'center', justifyContent: 'center',
            backgroundColor: colors.primary, opacity: pressed ? 0.85 : 1, elevation: 6,
            shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 10, shadowOffset: { width: 0, height: 4 },
          })}
        >
          <Ionicons name="add" size={28} color={colors.onPrimary} />
        </Pressable>
      )}

      <QuickAddSheet visible={showQuick} onClose={() => setShowQuick(false)} month={month} />
      <AccountForm visible={showForm} onClose={() => setShowForm(false)} onSaved={(id) => nav({ name: 'account', id })} />
    </View>
  );
}
