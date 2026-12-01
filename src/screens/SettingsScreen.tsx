import React, { useState } from 'react';
import { Platform, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  Avatar, Button, Card, Chip, Input, Label, Screen, ScreenHeader, Segmented, ToggleRow, confirm, notify,
} from '../components/ui';
import { colors } from '../theme';
import { useStore } from '../store';
import { GOALS } from './OnboardingScreen';
import { sendTestNotification } from '../notifications';
import { deleteCloudData, signOutGoogle } from '../cloud';
import { parseBRL, toInputBRL } from '../utils/money';

const DAY_OPTIONS = [7, 5, 3, 2, 1, 0];
const HOUR_OPTIONS = [8, 9, 12, 18, 20];

function CardTitle({ children }: { children: string }) {
  return <Text style={{ color: colors.text, fontWeight: '800', fontSize: 16 }}>{children}</Text>;
}

export function SettingsScreen({ onLogout }: { onLogout: () => void }) {
  const { data, setProfile, updateSettings, resetAll } = useStore();
  const profile = data.profile!;
  const { settings } = data;
  const [name, setName] = useState(profile.name);
  const [income, setIncome] = useState(toInputBRL(settings.income));
  const isGoogle = profile.loggedWith === 'google';

  const saveName = () => {
    if (name.trim() && name.trim() !== profile.name) setProfile({ ...profile, name: name.trim() });
  };
  const saveIncome = () => {
    const v = parseBRL(income);
    updateSettings({ income: isNaN(v) || v <= 0 ? undefined : v });
  };

  const toggleDay = (d: number) => {
    const has = settings.reminderDays.includes(d);
    const next = has ? settings.reminderDays.filter((x) => x !== d) : [...settings.reminderDays, d];
    updateSettings({ reminderDays: next.sort((a, b) => b - a) });
  };

  // Google: sai da conta e limpa o aparelho (os dados continuam salvos na nuvem).
  const logout = () => {
    if (!isGoogle) {
      return confirm('Sair?', 'Seus dados permanecem neste aparelho e voltam ao entrar novamente sem login.', onLogout, 'Sair');
    }
    confirm('Sair da conta?', 'Seus dados continuam salvos na nuvem e são restaurados quando você entrar novamente com o Google.', async () => {
      await signOutGoogle().catch(() => {});
      resetAll();
      onLogout();
    }, 'Sair');
  };

  const wipe = () =>
    confirm(
      'Apagar todos os dados?',
      isGoogle
        ? 'Todas as contas, gastos e pagamentos serão apagados deste aparelho e da nuvem. Esta ação não pode ser desfeita.'
        : 'Todas as contas, gastos e pagamentos serão apagados deste aparelho. Esta ação não pode ser desfeita.',
      async () => {
        if (isGoogle && profile.uid) {
          try {
            await deleteCloudData(profile.uid);
          } catch {
            return notify('Erro', 'Não foi possível apagar os dados da nuvem. Verifique a conexão.');
          }
          await signOutGoogle().catch(() => {});
        }
        resetAll();
        onLogout();
      },
      'Apagar',
    );

  return (
    <Screen>
      <ScreenHeader title="Ajustes" subtitle="Perfil, aparência e lembretes" />

      <Card style={{ gap: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Avatar name={profile.name} photo={profile.photo} size={52} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={{ color: colors.text, fontWeight: '800', fontSize: 17 }}>{profile.name}</Text>
            <Text style={{ color: colors.muted, fontSize: 12 }}>{isGoogle ? profile.email : 'Dados salvos somente neste aparelho'}</Text>
            {isGoogle && (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <Ionicons name="cloud-done-outline" size={13} color={colors.primary} />
                <Text style={{ color: colors.primary, fontSize: 12, fontWeight: '700' }}>Sincronizado com a nuvem</Text>
              </View>
            )}
          </View>
        </View>
        <Input label="Nome de exibição" value={name} onChangeText={setName} onEndEditing={saveName} onBlur={saveName} />
        <View style={{ gap: 8 }}>
          <Label>Objetivo principal</Label>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {GOALS.map((g) => (
              <Chip key={g.value} label={g.title} icon={g.icon} active={profile.goal === g.value} onPress={() => setProfile({ ...profile, goal: g.value })} />
            ))}
          </View>
        </View>
      </Card>

      <Card style={{ gap: 14 }}>
        <CardTitle>Aparência</CardTitle>
        <View style={{ gap: 8 }}>
          <Label>Tema</Label>
          <Segmented
            value={settings.theme}
            onChange={(theme) => updateSettings({ theme })}
            options={[
              { value: 'dark', label: 'Escuro' },
              { value: 'light', label: 'Claro' },
            ]}
          />
        </View>
        <ToggleRow
          icon="eye-off-outline"
          title="Ocultar valores"
          subtitle="Esconde os valores nas telas (útil em público)"
          value={settings.hideValues}
          onChange={(hideValues) => updateSettings({ hideValues })}
        />
      </Card>

      <Card style={{ gap: 12 }}>
        <CardTitle>Renda mensal</CardTitle>
        <Input
          placeholder="Ex.: 3.500,00 (opcional)"
          keyboardType="decimal-pad"
          value={income}
          onChangeText={setIncome}
          onEndEditing={saveIncome}
          onBlur={saveIncome}
          hint="Usada apenas para mostrar o percentual da renda comprometido com as contas do mês."
        />
      </Card>

      <Card style={{ gap: 12 }}>
        <CardTitle>Lembretes de vencimento</CardTitle>
        <Label>Avisar com antecedência</Label>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {DAY_OPTIONS.map((d) => (
            <Chip
              key={d}
              label={d === 0 ? 'No dia' : d === 1 ? '1 dia antes' : `${d} dias antes`}
              active={settings.reminderDays.includes(d)}
              onPress={() => toggleDay(d)}
            />
          ))}
        </View>
        <Label>Horário do aviso</Label>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {HOUR_OPTIONS.map((h) => (
            <Chip key={h} label={`${h}h`} active={settings.reminderHour === h} onPress={() => updateSettings({ reminderHour: h })} />
          ))}
        </View>
        <Button
          title="Enviar notificação de teste"
          icon="notifications-outline"
          variant="outline"
          onPress={async () => {
            const err = await sendTestNotification();
            if (err) notify('Notificação', err);
            else if (Platform.OS !== 'web') notify('Enviada', 'A notificação de teste chega em alguns segundos.');
          }}
        />
      </Card>

      <Card style={{ gap: 10 }}>
        <CardTitle>Conta</CardTitle>
        <Button title="Sair" icon="log-out-outline" variant="outline" onPress={logout} />
        <Button title="Apagar todos os dados" icon="trash-outline" variant="danger" onPress={wipe} />
      </Card>

      <Text style={{ color: colors.muted, fontSize: 12, textAlign: 'center' }}>Finance.ia · versão 1.0.0</Text>
    </Screen>
  );
}
