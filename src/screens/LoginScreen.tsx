import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button, IconName, Screen, notify } from '../components/ui';
import { colors } from '../theme';
import { googleConfigured } from '../config';
import { signInWithGoogle } from '../cloud';
import type { AppData } from '../types';

export interface AuthInfo {
  loggedWith: 'google' | 'local';
  uid?: string;
  email?: string;
  photo?: string;
  name?: string;
}

const FEATURES: { icon: IconName; title: string; desc: string }[] = [
  { icon: 'calendar-outline', title: 'Controle de vencimentos', desc: 'Todas as obrigações do mês em um único painel.' },
  { icon: 'notifications-outline', title: 'Avisos antecipados', desc: 'Lembretes antes de cada data de pagamento.' },
  { icon: 'bar-chart-outline', title: 'Acompanhamento mensal', desc: 'Previsto × realizado e compromissos futuros.' },
];

export function LoginScreen({ onAuth, onRestore }: {
  onAuth: (a: AuthInfo) => void;
  /** Chamado quando a conta Google já tem dados salvos na nuvem. */
  onRestore: (data: AppData) => void;
}) {
  const hasGoogle = googleConfigured();
  const [loading, setLoading] = useState(false);

  const google = async () => {
    setLoading(true);
    try {
      const res = await signInWithGoogle();
      if (!res) return; // cancelado
      if (res.saved?.profile) onRestore(res.saved);
      else onAuth({ loggedWith: 'google', uid: res.uid, email: res.email, photo: res.photo, name: res.name });
    } catch (e) {
      notify('Não foi possível entrar', e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen scroll={false}>
      <View style={{ paddingTop: 12 }}>
        <Text style={{ color: colors.primary, fontSize: 13, fontWeight: '800', letterSpacing: 3 }}>FINANCE.IA</Text>
      </View>

      <View style={{ flex: 1, justifyContent: 'center', gap: 28 }}>
        <View style={{ gap: 12 }}>
          <Text style={{ color: colors.text, fontSize: 32, fontWeight: '800', lineHeight: 38, letterSpacing: -0.5 }}>
            Gestão de contas{'\n'}e vencimentos
          </Text>
          <View style={{ width: 48, height: 3, borderRadius: 2, backgroundColor: colors.primary }} />
          <Text style={{ color: colors.muted, fontSize: 15, lineHeight: 22 }}>
            Centralize suas obrigações financeiras, acompanhe os pagamentos do mês e evite encargos por atraso.
          </Text>
        </View>

        <View style={{ gap: 16 }}>
          {FEATURES.map((f) => (
            <View key={f.title} style={{ flexDirection: 'row', gap: 14, alignItems: 'flex-start' }}>
              <View style={{ width: 36, height: 36, borderRadius: 10, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' }}>
                <Ionicons name={f.icon} size={18} color={colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.text, fontSize: 15, fontWeight: '700' }}>{f.title}</Text>
                <Text style={{ color: colors.muted, fontSize: 13 }}>{f.desc}</Text>
              </View>
            </View>
          ))}
        </View>
      </View>

      <View style={{ gap: 10, paddingBottom: 24 }}>
        <Button
          title="Entrar com Google"
          icon="logo-google"
          variant="outline"
          loading={loading}
          disabled={!hasGoogle}
          onPress={google}
        />
        <Button title="Continuar sem login" variant="ghost" onPress={() => onAuth({ loggedWith: 'local' })} />
        <Text style={{ color: colors.muted, fontSize: 11, textAlign: 'center', lineHeight: 16 }}>
          {hasGoogle
            ? 'Com o Google, seus dados ficam salvos na nuvem e são restaurados em qualquer aparelho.'
            : 'Login com Google ainda não configurado (src/config.ts).'}
        </Text>
      </View>
    </Screen>
  );
}
