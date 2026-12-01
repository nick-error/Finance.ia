import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, BackHandler, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StoreProvider, useStore } from './src/store';
import { DialogHost, TabBar, refreshStyles } from './src/components/ui';
import { applyTheme, colors, currentTheme } from './src/theme';
import { setMoneyHidden } from './src/utils/money';
import { currentMonth } from './src/utils/date';
import { AuthInfo, LoginScreen } from './src/screens/LoginScreen';
import { OnboardingScreen } from './src/screens/OnboardingScreen';
import { HomeScreen } from './src/screens/HomeScreen';
import { AccountScreen } from './src/screens/AccountScreen';
import { StatsScreen } from './src/screens/StatsScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';

export type Route =
  | { name: 'home' }
  | { name: 'account'; id: string }
  | { name: 'stats' }
  | { name: 'settings' };

export type Nav = (r: Route) => void;

type Tab = 'home' | 'stats' | 'settings';

function Root() {
  const { data, ready, setProfile, replaceAll } = useStore();
  const [auth, setAuth] = useState<AuthInfo | null>(null);
  const [tab, setTab] = useState<Tab>('home');
  const [accountId, setAccountId] = useState<string | null>(null);
  const [month, setMonth] = useState(currentMonth());

  // Preferências aplicadas antes de desenhar as telas.
  const theme = ready && data.profile ? data.settings.theme : 'dark';
  if (theme !== currentTheme()) {
    applyTheme(theme);
    refreshStyles();
  }
  setMoneyHidden(!!data.settings.hideValues);

  const nav: Nav = useCallback((r) => {
    if (r.name === 'account') setAccountId(r.id);
    else {
      setAccountId(null);
      setTab(r.name);
    }
  }, []);
  const back = useCallback(() => setAccountId(null), []);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (accountId) {
        setAccountId(null);
        return true;
      }
      if (tab !== 'home') {
        setTab('home');
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [accountId, tab]);

  const logout = () => {
    setProfile(null);
    setAuth(null);
    setAccountId(null);
    setTab('home');
    setMonth(currentMonth());
  };

  let content: React.ReactNode;
  if (!ready) {
    content = (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  } else if (!data.profile) {
    content = !auth ? (
      <LoginScreen onAuth={setAuth} onRestore={replaceAll} />
    ) : (
      <OnboardingScreen auth={auth} onBack={() => setAuth(null)} />
    );
  } else if (accountId && data.accounts.some((a) => a.id === accountId)) {
    content = <AccountScreen id={accountId} nav={nav} back={back} month={month} setMonth={setMonth} />;
  } else {
    content = (
      <>
        <View style={{ flex: 1 }}>
          {tab === 'home' && <HomeScreen nav={nav} month={month} setMonth={setMonth} />}
          {tab === 'stats' && <StatsScreen month={month} setMonth={setMonth} />}
          {tab === 'settings' && <SettingsScreen onLogout={logout} />}
        </View>
        <TabBar<Tab>
          value={tab}
          onChange={setTab}
          tabs={[
            { value: 'home', label: 'Painel', icon: 'grid-outline', iconActive: 'grid' },
            { value: 'stats', label: 'Relatórios', icon: 'bar-chart-outline', iconActive: 'bar-chart' },
            { value: 'settings', label: 'Ajustes', icon: 'settings-outline', iconActive: 'settings' },
          ]}
        />
      </>
    );
  }

  return (
    // key: remonta tudo quando o tema muda, para todas as telas pegarem as cores novas.
    <View key={theme} style={{ flex: 1, backgroundColor: colors.bg }}>
      <StatusBar style={theme === 'light' ? 'dark' : 'light'} />
      {content}
      <DialogHost />
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <StoreProvider>
        <Root />
      </StoreProvider>
    </SafeAreaProvider>
  );
}
