import React, { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button, IconName, Input, Label, MonthSwitcher, Segmented, Sheet, notify } from './ui';
import { accountColors, colors, radius } from '../theme';
import { Account, AccountType } from '../types';
import { useStore } from '../store';
import { parseBRL, toInputBRL, formatBRL } from '../utils/money';
import { addMonths, currentMonth, monthLabel } from '../utils/date';
import { ACCOUNT_TYPES, accountFirstMonth, accountInstallment, firstOpenMonth, typeInfo } from '../logic/finance';

type Fixed = 'sim' | 'nao';
type Ends = 'sem' | 'com';

export function AccountForm({ visible, onClose, account, onSaved }: {
  visible: boolean;
  onClose: () => void;
  account?: Account;
  onSaved?: (id: string) => void;
}) {
  const { saveAccount, saveItem } = useStore();
  const [type, setType] = useState<AccountType>('fatura');
  const [name, setName] = useState('');
  const [dueDay, setDueDay] = useState('');
  const [dueOffset, setDueOffset] = useState<'0' | '1'>('1');
  const [fixed, setFixed] = useState<Fixed>('sim');
  const [ends, setEnds] = useState<Ends>('sem');
  const [onceMonth, setOnceMonth] = useState<string | null>(null); // null = automático
  const [installments, setInstallments] = useState('');
  const [current, setCurrent] = useState('1');
  const [value, setValue] = useState('');
  const [color, setColor] = useState(accountColors[0]);
  const [limit, setLimit] = useState('');

  // Mês de referência para "próxima parcela": hoje, ou o 1º mês da conta se for depois.
  const refMonth = account
    ? (accountFirstMonth(account) > currentMonth() ? accountFirstMonth(account) : currentMonth())
    : null;

  useEffect(() => {
    if (!visible) return;
    const t = account?.type ?? (account ? 'conta' : 'fatura');
    const ti = typeInfo(t);
    setType(t);
    setName(account?.name ?? '');
    setDueDay(account ? String(account.dueDay) : '');
    setDueOffset(String(account ? account.dueOffset ?? 0 : ti.dueOffset) as '0' | '1');
    setFixed(account ? (account.once ? 'nao' : 'sim') : ti.fixedByDefault ? 'sim' : 'nao');
    setEnds(account ? (account.fixed === false && !account.once ? 'com' : 'sem') : ti.installmentsByDefault ? 'com' : 'sem');
    setOnceMonth(account?.once ? accountFirstMonth(account) : null);
    const inst = account && refMonth ? accountInstallment(account, refMonth) : null;
    setInstallments(inst ? String(inst.total) : '');
    setCurrent(inst ? String(Math.max(1, inst.current)) : '1');
    setValue('');
    setColor(account?.color ?? accountColors[Math.floor(Math.random() * accountColors.length)]);
    setLimit(toInputBRL(account?.limit));
  }, [visible, account]);

  const info = typeInfo(type);
  const isFixed = fixed === 'sim';
  // Fatura e conta fixa sempre vêm: parcelas ficam nos gastos dentro delas.
  const askInstallments = isFixed && type !== 'fatura' && type !== 'conta';
  const hasInstallments = askInstallments && ends === 'com';
  const total = Number(installments);
  const cur = Number(current);
  const day = Number(dueDay);
  const validDay = Number.isInteger(day) && day >= 1 && day <= 31;
  const offset = isFixed && dueOffset === '1' ? 1 : 0;
  const autoFirst = validDay ? firstOpenMonth(day, offset) : currentMonth();
  const first = !isFixed ? onceMonth ?? autoFirst : account ? accountFirstMonth(account) : autoFirst;
  const base = refMonth && isFixed ? refMonth : first;
  const lastMonth = hasInstallments && total >= 1 && cur >= 1 && cur <= total ? addMonths(base, total - cur) : null;
  const monthly = parseBRL(value);

  const pickType = (t: AccountType) => {
    const ti = typeInfo(t);
    setType(t);
    setDueOffset(String(ti.dueOffset) as '0' | '1');
    setFixed(ti.fixedByDefault ? 'sim' : 'nao');
    setEnds(ti.installmentsByDefault ? 'com' : 'sem');
  };

  const submit = () => {
    if (!name.trim()) return notify('Falta o nome', 'Dê um nome, ex: Cartão Nubank ou Pagar mãe.');
    if (!validDay) return notify('Dia inválido', 'O vencimento deve ser um dia entre 1 e 31.');
    if (hasInstallments) {
      if (!Number.isInteger(total) || total < 1 || total > info.maxInstallments)
        return notify('Parcelas', `Informe de 1 a ${info.maxInstallments} parcelas para ${info.label.toLowerCase()}.`);
      if (!Number.isInteger(cur) || cur < 1 || cur > total)
        return notify('Próxima parcela', `Deve ser entre 1 e ${total}.`);
    }
    const lim = parseBRL(limit);
    const id = saveAccount({
      id: account?.id,
      name: name.trim(),
      type,
      dueDay: day,
      dueOffset: offset,
      once: !isFixed,
      fixed: !hasInstallments && isFixed,
      installments: hasInstallments ? total : !isFixed ? 1 : undefined,
      startMonth: hasInstallments ? addMonths(base, -(cur - 1)) : !isFixed ? first : undefined,
      firstMonth: first,
      color,
      limit: isFixed && !isNaN(lim) && lim > 0 ? lim : undefined,
    });
    if (!account && !isNaN(monthly) && monthly > 0) {
      saveItem({
        accountId: id,
        description: hasInstallments ? `Parcela ${info.label.toLowerCase()}` : name.trim(),
        amount: monthly,
        kind: isFixed ? 'fixo' : 'avulso',
        startMonth: first,
      });
    }
    onClose();
    onSaved?.(id);
  };

  return (
    <Sheet visible={visible} onClose={onClose} title={account ? 'Editar conta' : 'Nova conta'}>
      <Label>O que é?</Label>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {ACCOUNT_TYPES.map((t) => {
          const active = t.value === type;
          return (
            <Pressable
              key={t.value}
              onPress={() => pickType(t.value)}
              style={{
                width: '48%', flexGrow: 1, padding: 12, borderRadius: radius.md, gap: 4,
                backgroundColor: active ? colors.primaryDark : colors.card,
                borderWidth: 1, borderColor: active ? colors.primary : colors.border,
              }}
            >
              <Ionicons name={t.icon as IconName} size={20} color={active ? colors.primary : colors.muted} />
              <Text style={{ color: colors.text, fontWeight: '700', fontSize: 14 }}>{t.label}</Text>
              <Text style={{ color: colors.muted, fontSize: 11 }}>{t.hint}</Text>
            </Pressable>
          );
        })}
      </View>

      <Input
        label="Nome"
        placeholder={
          type === 'fatura' ? 'Ex: Cartão Nubank'
            : type === 'financiamento' ? 'Ex: Financiamento do carro'
              : type === 'outro' ? 'Ex: Pagar mãe'
                : 'Ex: Aluguel'
        }
        value={name}
        onChangeText={setName}
      />

      <View style={{ gap: 6 }}>
        <Label>É um gasto fixo?</Label>
        <Segmented
          value={fixed}
          onChange={setFixed}
          options={[
            { value: 'sim', label: 'Sim, todo mês' },
            { value: 'nao', label: 'Não, só uma vez' },
          ]}
        />
        <Text style={{ color: colors.muted, fontSize: 12 }}>
          {isFixed
            ? 'Aparece em todos os meses, a partir do próximo vencimento.'
            : 'Aparece só no mês escolhido, para você lembrar de pagar.'}
        </Text>
      </View>

      {!isFixed && (
        <View style={{ gap: 6 }}>
          <Label>Em qual mês?</Label>
          <MonthSwitcher month={first} onChange={setOnceMonth} min={currentMonth()} />
        </View>
      )}

      <Input label="Vence no dia" placeholder="Ex: 9" keyboardType="number-pad" maxLength={2} value={dueDay} onChangeText={setDueDay} />

      {isFixed && (
        <View style={{ gap: 6 }}>
          <Label>A conta de um mês vence</Label>
          <Segmented
            value={dueOffset}
            onChange={setDueOffset}
            options={[
              { value: '1', label: 'No mês seguinte' },
              { value: '0', label: 'No mesmo mês' },
            ]}
          />
          <Text style={{ color: colors.muted, fontSize: 12 }}>
            {dueOffset === '1'
              ? `Como cartão: a fatura de novembro vence dia ${dueDay || 'X'} de dezembro.`
              : `A conta de novembro vence dia ${dueDay || 'X'} de novembro.`}
          </Text>
        </View>
      )}

      {askInstallments && (
        <View style={{ gap: 6 }}>
          <Label>Tem um número de parcelas?</Label>
          <Segmented
            value={ends}
            onChange={setEnds}
            options={[
              { value: 'sem', label: 'Não, sem fim' },
              { value: 'com', label: 'Sim, parcelado' },
            ]}
          />
          {hasInstallments && (
            <Text style={{ color: colors.muted, fontSize: 12 }}>
              Some sozinho depois da última parcela (máximo {info.maxInstallments}x para {info.label.toLowerCase()}).
            </Text>
          )}
        </View>
      )}

      {hasInstallments && (
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <View style={{ flex: 1 }}>
            <Input
              label="Total de parcelas"
              placeholder={`Até ${info.maxInstallments}`}
              keyboardType="number-pad"
              maxLength={3}
              value={installments}
              onChangeText={setInstallments}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Input label="Próxima a pagar" placeholder="Ex: 1" keyboardType="number-pad" maxLength={3} value={current} onChangeText={setCurrent} />
          </View>
        </View>
      )}
      {hasInstallments && total > info.maxInstallments && (
        <Text style={{ color: colors.danger, fontSize: 12 }}>Máximo de {info.maxInstallments} parcelas para {info.label.toLowerCase()}.</Text>
      )}

      {!account && (type !== 'fatura' || !isFixed || hasInstallments) && (
        <Input
          label={hasInstallments ? 'Valor de cada parcela' : isFixed ? 'Valor mensal (opcional)' : 'Valor (opcional)'}
          placeholder="Ex: 450,00"
          keyboardType="decimal-pad"
          value={value}
          onChangeText={setValue}
        />
      )}
      {!account && type === 'fatura' && isFixed && !hasInstallments && (
        <Text style={{ color: colors.muted, fontSize: 12 }}>
          Depois de criar, adicione os gastos da fatura: assinaturas, seguros, compras parceladas...
        </Text>
      )}

      {lastMonth && total <= info.maxInstallments && (
        <Text style={{ color: colors.primary, fontSize: 13 }}>
          {total - cur + 1} parcela{total - cur + 1 > 1 ? 's' : ''} restante{total - cur + 1 > 1 ? 's' : ''}
          {!isNaN(monthly) && monthly > 0 ? ` · ${formatBRL(monthly * (total - cur + 1))} no total` : ''} · última em {monthLabel(lastMonth)}
        </Text>
      )}

      {isFixed && !hasInstallments && (
        <Input
          label="Quanto deveria gastar por mês (opcional)"
          placeholder="Ex: 800,00"
          keyboardType="decimal-pad"
          value={limit}
          onChangeText={setLimit}
          hint="Se vazio, usamos a soma dos fixos + parcelas como referência."
        />
      )}

      <View style={{ gap: 8 }}>
        <Label>Cor</Label>
        <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
          {accountColors.map((c) => (
            <Pressable
              key={c}
              onPress={() => setColor(c)}
              style={{
                width: 36, height: 36, borderRadius: 18, backgroundColor: c,
                alignItems: 'center', justifyContent: 'center',
                borderWidth: 2, borderColor: color === c ? colors.text : 'transparent',
              }}
            >
              {color === c && <Ionicons name="checkmark" size={18} color="#000" />}
            </Pressable>
          ))}
        </View>
      </View>

      {!account && validDay && isFixed && (
        <Text style={{ color: colors.muted, fontSize: 12, textAlign: 'center' }}>
          Começa a aparecer em {monthLabel(first)} (próximo vencimento ainda não pago).
        </Text>
      )}
      {!isFixed && validDay && (
        <Text style={{ color: colors.muted, fontSize: 12, textAlign: 'center' }}>
          Aparece só em {monthLabel(first)}, vencendo dia {day}.
        </Text>
      )}
      <Button title={account ? 'Salvar' : 'Adicionar'} onPress={submit} icon="checkmark" />
    </Sheet>
  );
}
