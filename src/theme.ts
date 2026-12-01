export type ThemeMode = 'dark' | 'light';

const dark = {
  bg: '#0A0E13',
  card: '#121821',
  cardAlt: '#1A222D',
  border: '#232E3D',
  text: '#EAEFF5',
  muted: '#8794A6',
  primary: '#34D399',
  primaryDark: '#0F3528', // fundo suave do primário
  onPrimary: '#04221A', // texto sobre o primário
  danger: '#F87171',
  dangerDark: '#3A1A1C',
  warning: '#FBBF24',
  warningDark: '#3A2E0E',
  info: '#60A5FA',
  infoDark: '#15263F',
  overlay: 'rgba(0,0,0,0.65)',
  scrim: 'rgba(0,0,0,0.28)', // escurece blocos sobre fundos coloridos
};

const light: typeof dark = {
  bg: '#F3F5F8',
  card: '#FFFFFF',
  cardAlt: '#EDF0F4',
  border: '#DCE2EA',
  text: '#101828',
  muted: '#5F6C7E',
  primary: '#059669',
  primaryDark: '#D7F5E8',
  onPrimary: '#FFFFFF',
  danger: '#DC2626',
  dangerDark: '#FDE8E8',
  warning: '#B45309',
  warningDark: '#FDF0D5',
  info: '#2563EB',
  infoDark: '#E1EBFD',
  overlay: 'rgba(16,24,40,0.45)',
  scrim: 'rgba(255,255,255,0.6)',
};

/** Paleta atual. É alterada no lugar por applyTheme (as telas leem a cada renderização). */
export const colors = { ...dark };

let current: ThemeMode = 'dark';
export const currentTheme = () => current;

export function applyTheme(mode: ThemeMode) {
  current = mode;
  Object.assign(colors, mode === 'light' ? light : dark);
}

export const accountColors = [
  '#8B5CF6', '#10B981', '#F59E0B', '#EF4444', '#3B82F6', '#EC4899', '#14B8A6', '#64748B',
];

export const radius = { sm: 10, md: 14, lg: 20 };
