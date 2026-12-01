import React, { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button, IconBadge, IconName, Input, Label, Sheet, notify } from './ui';
import { ItemForm } from './ItemForm';
import { colors, radius } from '../theme';
import { useStore } from '../store';
import { accountActive, typeInfo } from '../logic/finance';
import { AI_MAX_TEXT, ExpenseDraft } from '../logic/aiDraft';
import { AiError, parseExpenseText } from '../ai';
import { formatBRLRaw } from '../utils/money';

const EXAMPLES = ['Gastei 80 no mercado no Nubank', 'Celular de 1.200 em 10x no cartão Inter', 'Netflix 44,90 por mês'];

/** Lançar um gasto escrevendo uma frase. A IA preenche o formulário e o usuário confere. */
export function QuickAddSheet({ visible, onClose, month }: { visible: boolean; onClose: () => void; month: string }) {
  const { data } = useStore();
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [draft, setDraft] = useState<ExpenseDraft | null>(null);
  const [accountId, setAccountId] = useState<string | null>(null);

  const accounts = useMemo(() => data.accounts.filter((a) => accountActive(a, month)), [data.accounts, month]);
  const account = accounts.find((a) => a.id === accountId);
  const loggedIn = data.profile?.loggedWith === 'google';

  const reset = () => {
    setText('');
    setDraft(null);
    setAccountId(null);
    setLoading(false);
  };
  const close = () => {
    reset();
    onClose();
  };

  const interpret = async () => {
    if (!text.trim()) return notify('Escreva o gasto', 'Exemplo: "Gastei 80 no mercado no Nubank".');
    setLoading(true);
    try {
      const d = await parseExpenseText(
        text.trim(),
        accounts.map((a) => ({ id: a.id, name: a.name, type: a.type })),
        month,
      );
      if (!d) return notify('Não entendi', 'Tente escrever com o valor e onde foi o gasto. Ex.: "Mercado 80 no Nubank".');
      setDraft(d);
      setAccountId(d.accountId ?? (accounts.length === 1 ? accounts[0].id : null));
    } catch (e) {
      notify('Lançar por texto', e instanceof AiError ? e.message : 'Algo deu errado. Tente de novo.');
    } finally {
      setLoading(false);
    }
  };

  const formOpen = visible && !!draft && !!account;

  return (
    <>
      <Sheet visible={visible && !formOpen} onClose={close} title={draft ? 'Em qual conta?' : 'Lançar por texto'}>
        {!loggedIn ? (
          <View style={{ alignItems: 'center', gap: 10, paddingVertical: 12 }}>
            <IconBadge icon="sparkles" size={52} />
            <Text style={{ color: colors.text, fontWeight: '800', fontSize: 16, textAlign: 'center' }}>Disponível ao entrar com Google</Text>
            <Text style={{ color: colors.muted, textAlign: 'center', lineHeight: 20 }}>
              O lançamento por texto usa um servidor que confere quem você é. No modo sem login, cadastre os gastos pela tela da conta.
            </Text>
          </View>
        ) : !draft ? (
          <>
            <Input
              label="Descreva o gasto"
              placeholder="Ex.: Celular de 1.200 em 10x no Nubank"
              value={text}
              onChangeText={setText}
              maxLength={AI_MAX_TEXT}
              multiline
              style={{ height: 90, paddingTop: 12, textAlignVertical: 'top' }}
              autoFocus
            />
            <View style={{ gap: 6 }}>
              <Label>Exemplos</Label>
              {EXAMPLES.map((ex) => (
                <Pressable key={ex} onPress={() => setText(ex)} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 4 }}>
                  <Ionicons name="chatbubble-ellipses-outline" size={14} color={colors.muted} />
                  <Text style={{ color: colors.muted, fontSize: 13 }}>{ex}</Text>
                </Pressable>
              ))}
            </View>
            <Button title="Interpretar" icon="sparkles" onPress={interpret} loading={loading} />
            <Text style={{ color: colors.muted, fontSize: 11, lineHeight: 16 }}>
              O texto que você digitar e os nomes das suas contas são processados pelo Google Gemini. Valores e histórico não são enviados.
            </Text>
          </>
        ) : (
          <>
            <Text style={{ color: colors.muted, lineHeight: 20 }}>
              Entendi <Text style={{ color: colors.text, fontWeight: '700' }}>{draft.description || 'o gasto'}</Text>
              {draft.amount !== undefined ? ` de ${formatBRLRaw(draft.amount)}` : ''}. Escolha a conta onde ele entra:
            </Text>
            {accounts.length === 0 && (
              <Text style={{ color: colors.text }}>Nenhuma conta ativa neste mês. Cadastre uma conta primeiro.</Text>
            )}
            {accounts.map((a) => (
              <Pressable
                key={a.id}
                onPress={() => setAccountId(a.id)}
                style={({ pressed }) => ({
                  flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: radius.md,
                  backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, opacity: pressed ? 0.8 : 1,
                })}
              >
                <IconBadge icon={typeInfo(a.type).icon as IconName} color={a.color} size={36} />
                <Text style={{ color: colors.text, fontWeight: '700', flex: 1 }} numberOfLines={1}>{a.name}</Text>
                <Ionicons name="chevron-forward" size={18} color={colors.muted} />
              </Pressable>
            ))}
            <Button title="Escrever de novo" variant="ghost" icon="arrow-back" onPress={() => setDraft(null)} />
          </>
        )}
      </Sheet>

      {account && draft && (
        <ItemForm
          visible={formOpen}
          onClose={close}
          accountId={account.id}
          month={month}
          maxInstallments={typeInfo(account.type).maxInstallments}
          accountName={account.name}
          accountColor={account.color}
          draft={draft}
        />
      )}
    </>
  );
}
