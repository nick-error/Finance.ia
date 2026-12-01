import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button, IconName, Input, Screen } from '../components/ui';
import { colors, radius } from '../theme';
import { Goal } from '../types';
import { useStore } from '../store';
import { ensurePermission } from '../notifications';
import type { AuthInfo } from './LoginScreen';

export const GOALS: { value: Goal; title: string; desc: string; icon: IconName }[] = [
  { value: 'atrasos', title: 'Evitar atrasos e juros', desc: 'Receber avisos antes de cada vencimento', icon: 'alarm-outline' },
  { value: 'gastos', title: 'Organizar despesas', desc: 'Controlar o que foi pago e o que está pendente', icon: 'list-outline' },
  { value: 'estatisticas', title: 'Acompanhar indicadores', desc: 'Analisar a evolução mensal das despesas', icon: 'stats-chart-outline' },
  { value: 'economizar', title: 'Reduzir despesas', desc: 'Manter os gastos dentro do previsto', icon: 'trending-down-outline' },
];

export function OnboardingScreen({ auth, onBack }: { auth: AuthInfo; onBack: () => void }) {
  const { setProfile } = useStore();
  const [step, setStep] = useState(0);
  const [name, setName] = useState(auth.name ?? '');
  const [goal, setGoal] = useState<Goal>('atrasos');

  const finish = async () => {
    await ensurePermission().catch(() => false);
    setProfile({ name: name.trim(), goal, uid: auth.uid, email: auth.email, photo: auth.photo, loggedWith: auth.loggedWith });
  };

  return (
    <Screen scroll={false}>
      <Pressable onPress={() => (step === 0 ? onBack() : setStep(0))} hitSlop={10}>
        <Ionicons name="arrow-back" size={24} color={colors.text} />
      </Pressable>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {[0, 1].map((i) => (
          <View key={i} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: i <= step ? colors.primary : colors.border }} />
        ))}
      </View>

      {step === 0 ? (
        <View style={{ flex: 1, gap: 18, paddingTop: 12 }}>
          <Text style={{ color: colors.muted, fontSize: 13, fontWeight: '700', letterSpacing: 1 }}>ETAPA 1 DE 2</Text>
          <Text style={{ color: colors.text, fontSize: 26, fontWeight: '800' }}>Como prefere ser identificado?</Text>
          <Text style={{ color: colors.muted, fontSize: 14, marginTop: -8 }}>Este nome será exibido no painel principal.</Text>
          <Input placeholder="Nome de exibição" value={name} onChangeText={setName} autoFocus returnKeyType="next" onSubmitEditing={() => name.trim() && setStep(1)} />
          <View style={{ flex: 1 }} />
          <Button title="Continuar" disabled={!name.trim()} onPress={() => setStep(1)} style={{ marginBottom: 24 }} />
        </View>
      ) : (
        <View style={{ flex: 1, gap: 12, paddingTop: 12 }}>
          <Text style={{ color: colors.muted, fontSize: 13, fontWeight: '700', letterSpacing: 1 }}>ETAPA 2 DE 2</Text>
          <Text style={{ color: colors.text, fontSize: 26, fontWeight: '800' }}>Qual é o seu principal objetivo?</Text>
          <Text style={{ color: colors.muted, fontSize: 14, marginTop: -4 }}>Pode ser alterado depois em Ajustes.</Text>
          {GOALS.map((g) => {
            const active = g.value === goal;
            return (
              <Pressable
                key={g.value}
                onPress={() => setGoal(g.value)}
                style={{
                  flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: radius.md,
                  backgroundColor: active ? colors.primaryDark : colors.card,
                  borderWidth: 1, borderColor: active ? colors.primary : colors.border,
                }}
              >
                <Ionicons name={g.icon} size={22} color={active ? colors.primary : colors.muted} />
                <View style={{ flex: 1 }}>
                  <Text style={{ color: colors.text, fontWeight: '700', fontSize: 16 }}>{g.title}</Text>
                  <Text style={{ color: colors.muted, fontSize: 13 }}>{g.desc}</Text>
                </View>
                {active && <Ionicons name="checkmark-circle" size={22} color={colors.primary} />}
              </Pressable>
            );
          })}
          <View style={{ flex: 1 }} />
          <Button title="Concluir cadastro" icon="checkmark" onPress={finish} style={{ marginBottom: 24 }} />
        </View>
      )}
    </Screen>
  );
}
