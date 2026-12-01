import React, { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button, IconName, Input, Label, Segmented, Sheet, notify } from './ui';
import { colors, radius } from '../theme';
import { Item, ItemKind } from '../types';
import type { ExpenseDraft } from '../logic/aiDraft';
import { useStore } from '../store';
import { formatBRLRaw, parseBRL, toInputBRL } from '../utils/money';
import { addMonths, diffMonths, monthLabel } from '../utils/date';

/**
 * Cadastro de um gasto dentro de uma conta. Com `item`, edita um gasto existente.
 * Com `draft`, abre já preenchido (lançamento por texto com IA) para o usuário revisar.
 */
export function ItemForm({ visible, onClose, accountId, month, maxInstallments = 24, accountName, accountColor, item, draft }: {
  visible: boolean; onClose: () => void; accountId: string; month: string; maxInstallments?: number;
  accountName?: string; accountColor?: string; item?: Item; draft?: ExpenseDraft;
}) {
  const { saveItem, removeItem } = useStore();
  const tint = accountColor ?? colors.primary;
  const [description, setDescription] = useState('');
  const [kind, setKind] = useState<ItemKind>('fixo');
  const [amount, setAmount] = useState('');
  const [valueMode, setValueMode] = useState<'parcela' | 'total'>('parcela');
  const [installments, setInstallments] = useState('');
  const [current, setCurrent] = useState('1');

  const KINDS: { value: ItemKind; title: string; desc: string; icon: IconName }[] = [
    { value: 'fixo', title: 'Assinatura / débito automático', desc: 'Todo mês, sem data para acabar. Ex.: streaming, seguro, IA', icon: 'repeat' },
    { value: 'parcelado', title: 'Compra parcelada', desc: `Dividida em parcelas (até ${maxInstallments}x). Ex.: celular, compra em 2x`, icon: 'layers-outline' },
    { value: 'avulso', title: 'Compra à vista', desc: `Somente em ${monthLabel(month).toLowerCase()}. Ex.: mercado, delivery`, icon: 'bag-outline' },
  ];

  useEffect(() => {
    if (!visible) return;
    if (!item && draft) {
      setDescription(draft.description);
      setKind(draft.kind);
      setAmount(toInputBRL(draft.amount));
      setValueMode(draft.valueMode);
      setInstallments(draft.installments ? String(draft.installments) : '');
      setCurrent(String(draft.current ?? 1));
      return;
    }
    setDescription(item?.description ?? '');
    setKind(item?.kind ?? 'fixo');
    setAmount(item ? toInputBRL(item.amount) : '');
    setValueMode('parcela');
    setInstallments(item?.installments ? String(item.installments) : '');
    setCurrent(item?.kind === 'parcelado' ? String(Math.max(1, diffMonths(item.startMonth, month) + 1)) : '1');
  }, [visible, item, draft]);

  const value = parseBRL(amount);
  const total = Number(installments);
  const cur = Number(current);
  const perInstallment = kind === 'parcelado' && valueMode === 'total' && total > 0 ? value / total : value;
  const finalAmount = Math.round(perInstallment * 100) / 100;

  const submit = () => {
    if (!description.trim()) return notify('Descrição obrigatória', 'Exemplo: Seguro do celular, Internet, Assinatura.');
    if (isNaN(value) || value <= 0) return notify('Valor inválido', 'Informe um valor maior que zero.');
    if (kind === 'parcelado') {
      if (!Number.isInteger(total) || total < 2 || total > maxInstallments)
        return notify('Parcelas', `Informe de 2 a ${maxInstallments} parcelas.`);
      if (!Number.isInteger(cur) || cur < 1 || cur > total) return notify('Parcela atual', `Deve estar entre 1 e ${total}.`);
    }
    const base = {
      accountId,
      description: description.trim(),
      kind,
      amount: finalAmount,
      startMonth: kind === 'parcelado' ? addMonths(month, -(cur - 1)) : month,
      installments: kind === 'parcelado' ? total : undefined,
    };
    if (!item) {
      saveItem(base);
    } else if (item.kind === 'fixo' && item.startMonth < month && finalAmount !== item.amount) {
      // Reajuste de um gasto fixo antigo: vale deste mês em diante, o histórico fica como estava.
      removeItem(item, month);
      saveItem(base);
    } else {
      saveItem({ ...item, ...base, startMonth: item.kind === 'parcelado' ? base.startMonth : item.startMonth });
    }
    onClose();
  };

  const remaining = kind === 'parcelado' && total > 0 && cur >= 1 ? total - cur : 0;
  const kindInfo = KINDS.find((k) => k.value === kind)!;

  return (
    <Sheet visible={visible} onClose={onClose} title={item ? 'Editar gasto' : 'Novo gasto'}>
      {accountName && (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'flex-start', backgroundColor: `${tint}22`, borderColor: tint, borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 }}>
          <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: tint }} />
          <Text style={{ color: colors.text, fontSize: 13, fontWeight: '700' }}>
            em {accountName} · {monthLabel(month).toLowerCase()}
          </Text>
        </View>
      )}

      {draft && !item && (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.cardAlt, borderRadius: radius.md, padding: 10 }}>
          <Ionicons name="sparkles" size={16} color={tint} />
          <Text style={{ color: colors.muted, fontSize: 12, flex: 1 }}>Preenchido pela IA a partir do seu texto. Confira antes de salvar.</Text>
        </View>
      )}

      {item ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Ionicons name={kindInfo.icon} size={18} color={tint} />
          <Text style={{ color: colors.muted, fontSize: 13, fontWeight: '600' }}>{kindInfo.title}</Text>
        </View>
      ) : (
        <View style={{ gap: 8 }}>
          <Label>Tipo de gasto</Label>
          {KINDS.map((k) => {
            const active = k.value === kind;
            return (
              <Pressable
                key={k.value}
                onPress={() => setKind(k.value)}
                style={{
                  flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: radius.md,
                  backgroundColor: active ? `${tint}22` : colors.card,
                  borderWidth: 1, borderColor: active ? tint : colors.border,
                }}
              >
                <Ionicons name={k.icon} size={22} color={active ? tint : colors.muted} />
                <View style={{ flex: 1 }}>
                  <Text style={{ color: colors.text, fontWeight: '700', fontSize: 15 }}>{k.title}</Text>
                  <Text style={{ color: colors.muted, fontSize: 12 }}>{k.desc}</Text>
                </View>
                {active && <Ionicons name="checkmark-circle" size={20} color={tint} />}
              </Pressable>
            );
          })}
        </View>
      )}

      <Input
        label="Descrição"
        placeholder={kind === 'fixo' ? 'Ex.: Assinatura Claude' : kind === 'parcelado' ? 'Ex.: Celular' : 'Ex.: Mercado'}
        value={description}
        onChangeText={setDescription}
      />

      {kind === 'parcelado' && !item && (
        <Segmented
          value={valueMode}
          onChange={setValueMode}
          options={[
            { value: 'parcela', label: 'Valor da parcela' },
            { value: 'total', label: 'Valor total' },
          ]}
        />
      )}
      <Input
        label={kind === 'parcelado' ? (valueMode === 'total' ? 'Valor total da compra' : 'Valor de cada parcela') : kind === 'fixo' ? 'Valor mensal' : 'Valor'}
        placeholder="Ex.: 49,90"
        keyboardType="decimal-pad"
        value={amount}
        onChangeText={setAmount}
      />
      {item?.kind === 'fixo' && item.startMonth < month && (
        <Text style={{ color: colors.muted, fontSize: 12 }}>
          Ao alterar o valor, o novo valor vale de {monthLabel(month).toLowerCase()} em diante. Os meses anteriores permanecem como estavam.
        </Text>
      )}
      {kind === 'parcelado' && (
        <>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <View style={{ flex: 1 }}>
              <Input label="Total de parcelas" placeholder={`Até ${maxInstallments}`} keyboardType="number-pad" maxLength={3} value={installments} onChangeText={setInstallments} />
            </View>
            <View style={{ flex: 1 }}>
              <Input label={`Parcela em ${monthLabel(month).split(' ')[0].toLowerCase()}`} placeholder="Ex.: 3" keyboardType="number-pad" maxLength={3} value={current} onChangeText={setCurrent} />
            </View>
          </View>
          {total > 1 && !isNaN(value) && value > 0 && (
            <Text style={{ color: colors.primary, fontSize: 13, fontWeight: '600' }}>
              {total}x de {formatBRLRaw(perInstallment)} · restam {Math.max(0, remaining)} após esta
              {remaining > 0 ? ` (última em ${monthLabel(addMonths(month, remaining))})` : ''}
            </Text>
          )}
        </>
      )}
      <Button title={item ? 'Salvar alterações' : 'Adicionar gasto'} icon={item ? 'checkmark' : 'add'} onPress={submit} />
    </Sheet>
  );
}
