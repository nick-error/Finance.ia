import React from 'react';
import {
  ActivityIndicator, Alert, Image, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView,
  StyleProp, StyleSheet, Switch, Text, TextInput, TextInputProps, TextStyle, View, ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius } from '../theme';
import { addMonths, currentMonth, monthLabel } from '../utils/date';

export type IconName = React.ComponentProps<typeof Ionicons>['name'];

/* ---------- Estilos (refeitos quando o tema muda) ---------- */

const makeStyles = () =>
  StyleSheet.create({
    card: { backgroundColor: colors.card, borderRadius: radius.lg, padding: 18, gap: 10, borderWidth: 1, borderColor: colors.border },
    title: { color: colors.text, fontSize: 24, fontWeight: '800' },
    label: { color: colors.muted, fontSize: 13, fontWeight: '600' },
    hint: { color: colors.muted, fontSize: 12 },
    button: { height: 52, borderRadius: radius.md, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 18 },
    buttonText: { fontSize: 16, fontWeight: '700' },
    iconBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
    input: { backgroundColor: colors.cardAlt, color: colors.text, borderRadius: radius.md, paddingHorizontal: 14, height: 50, fontSize: 16, borderWidth: 1, borderColor: colors.border },
    chip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 9, borderRadius: 999, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card },
    segment: { flexDirection: 'row', backgroundColor: colors.cardAlt, borderRadius: radius.md, padding: 4 },
    segItem: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: radius.sm },
    segActive: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
    backdrop: { flex: 1, backgroundColor: colors.overlay },
    sheet: { backgroundColor: colors.bg, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, maxHeight: '90%', borderTopWidth: 1, borderColor: colors.border },
    sheetHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  });

let s = makeStyles();

/** Chame depois de applyTheme(). */
export function refreshStyles() {
  s = makeStyles();
}

/* ---------- Estrutura ---------- */

export function Screen({ children, scroll = true }: { children: React.ReactNode; scroll?: boolean }) {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top', 'left', 'right']}>
      {scroll ? (
        <ScrollView
          contentContainerStyle={{ padding: 20, paddingBottom: 110, gap: 16, width: '100%', maxWidth: 560, alignSelf: 'center' }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {children}
        </ScrollView>
      ) : (
        <View style={{ flex: 1, padding: 20, gap: 16, width: '100%', maxWidth: 560, alignSelf: 'center' }}>{children}</View>
      )}
    </SafeAreaView>
  );
}

export function Card({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[s.card, style]}>{children}</View>;
}

export function Title({ children, style }: { children: React.ReactNode; style?: StyleProp<TextStyle> }) {
  return <Text style={[s.title, style]}>{children}</Text>;
}

export function Label({ children, style }: { children: React.ReactNode; style?: StyleProp<TextStyle> }) {
  return <Text style={[s.label, style]}>{children}</Text>;
}

/** Título de tela (Relatórios, Ajustes...). */
export function ScreenHeader({ title, subtitle, onBack, right }: {
  title: string; subtitle?: string; onBack?: () => void; right?: React.ReactNode;
}) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      {onBack && <IconButton icon="arrow-back" onPress={onBack} />}
      <View style={{ flex: 1 }}>
        <Text style={{ color: colors.text, fontSize: 26, fontWeight: '800', letterSpacing: -0.3 }}>{title}</Text>
        {subtitle && <Text style={{ color: colors.muted, fontSize: 13 }}>{subtitle}</Text>}
      </View>
      {right}
    </View>
  );
}

/** Título de seção dentro de uma tela. */
export function SectionHeader({ icon, title, subtitle, right }: {
  icon?: IconName; title: string; subtitle?: string; right?: React.ReactNode;
}) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 8 }}>
      {icon && <IconBadge icon={icon} size={34} />}
      <View style={{ flex: 1 }}>
        <Text style={{ color: colors.text, fontSize: 17, fontWeight: '800' }}>{title}</Text>
        {subtitle && <Text style={{ color: colors.muted, fontSize: 12 }}>{subtitle}</Text>}
      </View>
      {right}
    </View>
  );
}

/** Ícone dentro de um quadrado arredondado. Com `color`, usa a cor como fundo suave. */
export function IconBadge({ icon, color, size = 40, solid }: { icon: IconName; color?: string; size?: number; solid?: boolean }) {
  const c = color ?? colors.primary;
  return (
    <View
      style={{
        width: size, height: size, borderRadius: size * 0.3, alignItems: 'center', justifyContent: 'center',
        backgroundColor: solid ? c : color ? `${c}26` : colors.primaryDark,
      }}
    >
      <Ionicons name={icon} size={size * 0.5} color={solid ? '#FFFFFF' : c} />
    </View>
  );
}

export function Avatar({ name, photo, size = 44 }: { name?: string; photo?: string; size?: number }) {
  if (photo) return <Image source={{ uri: photo }} style={{ width: size, height: size, borderRadius: size / 2 }} />;
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: colors.primaryDark, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ color: colors.primary, fontWeight: '800', fontSize: size * 0.42 }}>{name?.[0]?.toUpperCase() ?? '?'}</Text>
    </View>
  );
}

/** Número pequeno com rótulo (Total, Pago, Pendente...). */
export function Stat({ label, value, color, align = 'left' }: { label: string; value: string; color?: string; align?: 'left' | 'right' | 'center' }) {
  return (
    <View style={{ flex: 1, alignItems: align === 'left' ? 'flex-start' : align === 'right' ? 'flex-end' : 'center', gap: 2 }}>
      <Text style={{ color: colors.muted, fontSize: 12, fontWeight: '600' }}>{label}</Text>
      <Text style={{ color: color ?? colors.text, fontSize: 15, fontWeight: '800' }} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
    </View>
  );
}

/* ---------- Controles ---------- */

export function Button({
  title, onPress, variant = 'primary', icon, disabled, loading, style,
}: {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'ghost' | 'danger' | 'outline';
  icon?: IconName;
  disabled?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const bg = { primary: colors.primary, ghost: 'transparent', danger: colors.dangerDark, outline: 'transparent' }[variant];
  const fg = { primary: colors.onPrimary, ghost: colors.muted, danger: colors.danger, outline: colors.text }[variant];
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        s.button,
        { backgroundColor: bg, opacity: disabled ? 0.4 : pressed ? 0.8 : 1 },
        variant === 'outline' && { borderWidth: 1, borderColor: colors.border },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <>
          {icon && <Ionicons name={icon} size={18} color={fg} />}
          <Text style={[s.buttonText, { color: fg }]}>{title}</Text>
        </>
      )}
    </Pressable>
  );
}

export function IconButton({ icon, onPress, color, size = 22, bg }: {
  icon: IconName; onPress: () => void; color?: string; size?: number; bg?: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={10}
      style={({ pressed }) => [
        s.iconBtn,
        { backgroundColor: bg ?? colors.card, borderWidth: bg ? 0 : 1, borderColor: colors.border, opacity: pressed ? 0.6 : 1 },
      ]}
    >
      <Ionicons name={icon} size={size} color={color ?? colors.text} />
    </Pressable>
  );
}

export function Input(props: TextInputProps & { label?: string; hint?: string }) {
  const { label, hint, style, ...rest } = props;
  return (
    <View style={{ gap: 6 }}>
      {label && <Label>{label}</Label>}
      <TextInput placeholderTextColor={colors.muted} style={[s.input, style]} {...rest} />
      {hint && <Text style={s.hint}>{hint}</Text>}
    </View>
  );
}

export function Chip({ label, active, onPress, icon }: { label: string; active?: boolean; onPress: () => void; icon?: IconName }) {
  return (
    <Pressable onPress={onPress} style={[s.chip, active && { backgroundColor: colors.primaryDark, borderColor: colors.primary }]}>
      {icon && <Ionicons name={icon} size={14} color={active ? colors.primary : colors.muted} />}
      <Text style={{ color: active ? colors.primary : colors.muted, fontWeight: '700', fontSize: 13 }}>{label}</Text>
    </Pressable>
  );
}

export function Segmented<T extends string>({ options, value, onChange }: {
  options: { value: T; label: string }[]; value: T; onChange: (v: T) => void;
}) {
  return (
    <View style={s.segment}>
      {options.map((o) => (
        <Pressable key={o.value} onPress={() => onChange(o.value)} style={[s.segItem, value === o.value && s.segActive]}>
          <Text style={{ color: value === o.value ? colors.text : colors.muted, fontWeight: '700', fontSize: 13 }}>{o.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

/** Linha de ajuste com chave liga/desliga. */
export function ToggleRow({ icon, title, subtitle, value, onChange }: {
  icon: IconName; title: string; subtitle?: string; value: boolean; onChange: (v: boolean) => void;
}) {
  return (
    <Pressable onPress={() => onChange(!value)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <IconBadge icon={icon} size={36} />
      <View style={{ flex: 1 }}>
        <Text style={{ color: colors.text, fontSize: 15, fontWeight: '700' }}>{title}</Text>
        {subtitle && <Text style={{ color: colors.muted, fontSize: 12 }}>{subtitle}</Text>}
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ false: colors.border, true: colors.primary }}
        thumbColor="#FFFFFF"
        {...(Platform.OS === 'web' ? ({ activeThumbColor: '#FFFFFF' } as object) : {})}
      />
    </Pressable>
  );
}

export function Progress({ value, color, height = 8 }: { value: number; color?: string; height?: number }) {
  const pct = Math.max(0, Math.min(1, isFinite(value) ? value : 0));
  return (
    <View style={{ height, borderRadius: height, backgroundColor: colors.cardAlt, overflow: 'hidden' }}>
      <View style={{ width: `${pct * 100}%`, height: '100%', backgroundColor: color ?? colors.primary, borderRadius: height }} />
    </View>
  );
}

export function MonthSwitcher({ month, onChange, min }: { month: string; onChange: (m: string) => void; min?: string }) {
  const canBack = !min || addMonths(month, -1) >= min;
  const today = currentMonth();
  const isToday = month === today;
  const canToday = !isToday && (!min || today >= min);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      {canBack ? (
        <IconButton icon="chevron-back" onPress={() => onChange(addMonths(month, -1))} size={18} />
      ) : (
        <View style={{ width: 40 }} />
      )}
      <Pressable
        onPress={() => canToday && onChange(today)}
        style={{
          flex: 1, height: 40, borderRadius: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
          backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border,
        }}
      >
        <Ionicons name="calendar-outline" size={15} color={isToday ? colors.primary : colors.muted} />
        <Text style={{ color: colors.text, fontWeight: '700', fontSize: 15 }}>{monthLabel(month)}</Text>
        {canToday && <Text style={{ color: colors.primary, fontSize: 12, fontWeight: '700' }}>· ir para hoje</Text>}
      </Pressable>
      <IconButton icon="chevron-forward" onPress={() => onChange(addMonths(month, 1))} size={18} />
    </View>
  );
}

/* ---------- Navegação inferior ---------- */

export function TabBar<T extends string>({ tabs, value, onChange }: {
  tabs: { value: T; label: string; icon: IconName; iconActive: IconName }[]; value: T; onChange: (v: T) => void;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ backgroundColor: colors.card, borderTopWidth: 1, borderColor: colors.border, paddingBottom: Math.max(insets.bottom, 8), paddingTop: 8 }}>
      <View style={{ flexDirection: 'row', width: '100%', maxWidth: 560, alignSelf: 'center' }}>
        {tabs.map((t) => {
          const active = t.value === value;
          return (
            <Pressable key={t.value} onPress={() => onChange(t.value)} style={{ flex: 1, alignItems: 'center', gap: 3, paddingVertical: 4 }}>
              <View style={{ paddingHorizontal: 18, paddingVertical: 4, borderRadius: 14, backgroundColor: active ? colors.primaryDark : 'transparent' }}>
                <Ionicons name={active ? t.iconActive : t.icon} size={21} color={active ? colors.primary : colors.muted} />
              </View>
              <Text style={{ color: active ? colors.text : colors.muted, fontSize: 11, fontWeight: active ? '800' : '600' }}>{t.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/* ---------- Painéis e diálogos ---------- */

export function Sheet({ visible, onClose, title, children }: {
  visible: boolean; onClose: () => void; title: string; children: React.ReactNode;
}) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <Pressable style={s.backdrop} onPress={onClose} />
        <View style={[s.sheet, { width: '100%', maxWidth: 560, alignSelf: 'center' }]}>
          <View style={{ width: 40, height: 4, borderRadius: 2, backgroundColor: colors.border, alignSelf: 'center', marginBottom: 12 }} />
          <View style={s.sheetHeader}>
            <Text style={[s.title, { fontSize: 20 }]}>{title}</Text>
            <IconButton icon="close" onPress={onClose} size={18} />
          </View>
          <ScrollView contentContainerStyle={{ gap: 14, paddingBottom: 32 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

interface DialogState {
  title: string;
  message: string;
  yesText?: string; // ausente = só aviso (botão OK)
  onYes?: () => void;
}

let showDialog: ((d: DialogState) => void) | null = null;

/** Diálogos do próprio app (no lugar de Alert / window.confirm). Renderize uma vez na raiz. */
export function DialogHost() {
  const [d, setD] = React.useState<DialogState | null>(null);
  React.useEffect(() => {
    showDialog = setD;
    return () => {
      showDialog = null;
    };
  }, []);
  if (!d) return null;
  const close = () => setD(null);
  return (
    <Modal visible transparent animationType="fade" onRequestClose={close}>
      <View style={{ flex: 1, backgroundColor: colors.overlay, alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <View style={{ width: '100%', maxWidth: 400, backgroundColor: colors.card, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: 20, gap: 12 }}>
          <Text style={{ color: colors.text, fontSize: 18, fontWeight: '800' }}>{d.title}</Text>
          <Text style={{ color: colors.muted, fontSize: 14, lineHeight: 20 }}>{d.message}</Text>
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 8 }}>
            {d.yesText ? (
              <>
                <Button title="Cancelar" variant="outline" onPress={close} style={{ flex: 1, height: 46 }} />
                <Button
                  title={d.yesText}
                  variant="danger"
                  onPress={() => {
                    close();
                    d.onYes?.();
                  }}
                  style={{ flex: 1, height: 46 }}
                />
              </>
            ) : (
              <Button title="OK" onPress={close} style={{ flex: 1, height: 46 }} />
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
}

export function confirm(title: string, message: string, onYes: () => void, yesText = 'Confirmar') {
  if (showDialog) return showDialog({ title, message, yesText, onYes });
  Alert.alert(title, message, [
    { text: 'Cancelar', style: 'cancel' },
    { text: yesText, style: 'destructive', onPress: onYes },
  ]);
}

export function notify(title: string, message: string) {
  if (showDialog) return showDialog({ title, message });
  Alert.alert(title, message);
}
