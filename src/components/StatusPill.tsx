import React from 'react';
import { Text, View } from 'react-native';
import { Status } from '../logic/finance';
import { colors } from '../theme';

export function statusText(status: Status, daysLeft: number) {
  switch (status) {
    case 'pago': return 'Pago';
    case 'atrasado': return `Em atraso há ${-daysLeft} dia${daysLeft === -1 ? "" : "s"}`;
    case 'hoje': return 'Vence hoje';
    case 'proximo': return daysLeft === 1 ? 'Vence amanhã' : `Vence em ${daysLeft} dias`;
    default: return `Vence em ${daysLeft} dias`;
  }
}

export function statusColors(status: Status) {
  switch (status) {
    case 'pago': return { fg: colors.primary, bg: colors.primaryDark };
    case 'atrasado': return { fg: colors.danger, bg: colors.dangerDark };
    case 'hoje':
    case 'proximo': return { fg: colors.warning, bg: colors.warningDark };
    default: return { fg: colors.muted, bg: colors.cardAlt };
  }
}

export function StatusPill({ status, daysLeft }: { status: Status; daysLeft: number }) {
  const c = statusColors(status);
  return (
    <View style={{ backgroundColor: c.bg, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, alignSelf: 'flex-start' }}>
      <Text style={{ color: c.fg, fontSize: 12, fontWeight: '700' }}>{statusText(status, daysLeft)}</Text>
    </View>
  );
}
