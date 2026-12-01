import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Account, AppData, Item, Profile, Settings } from './types';
import { addMonths, diffMonths } from './utils/date';
import { payKey } from './logic/finance';
import { rescheduleAll } from './notifications';
import { saveToCloud } from './cloud';

const KEY = 'finance-ia:v1';

const defaultData: AppData = {
  profile: null,
  accounts: [],
  items: [],
  payments: {},
  settings: { reminderDays: [3, 1, 0], reminderHour: 9, theme: 'dark', hideValues: false },
};

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

/** Completa dados antigos (salvos antes de novos campos existirem). */
function normalize(parsed: AppData): AppData {
  const accounts = (parsed.accounts ?? []).map((a) => ({
    ...a,
    type: a.type ?? (a.dueOffset === 1 ? 'fatura' : 'conta'),
    firstMonth: a.firstMonth ?? a.createdAt.slice(0, 7),
  })) as Account[];
  return {
    ...defaultData,
    ...parsed,
    accounts,
    items: parsed.items ?? [],
    payments: parsed.payments ?? {},
    settings: { ...defaultData.settings, ...parsed.settings },
  };
}

interface Store {
  data: AppData;
  ready: boolean;
  setProfile: (p: Profile | null) => void;
  saveAccount: (a: Omit<Account, 'id' | 'createdAt'> & { id?: string }) => string;
  deleteAccount: (id: string) => void;
  saveItem: (i: Omit<Item, 'id'> & { id?: string }) => void;
  /** Remove um gasto. Fixos são encerrados a partir do mês visto (o histórico fica). */
  removeItem: (item: Item, viewingMonth: string) => void;
  togglePaid: (accountId: string, month: string) => void;
  updateSettings: (s: Partial<Settings>) => void;
  resetAll: () => void;
  /** Substitui tudo (ex: dados restaurados da nuvem). */
  replaceAll: (d: AppData) => void;
}

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<AppData>(defaultData);
  const [ready, setReady] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (raw) setData(normalize(JSON.parse(raw) as AppData));
      })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  const replaceAll = useCallback((d: AppData) => setData(normalize(d)), []);

  useEffect(() => {
    if (!ready) return;
    AsyncStorage.setItem(KEY, JSON.stringify(data)).catch(() => {});
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      rescheduleAll(data);
      // Entrou com Google: guarda uma cópia na nuvem.
      if (data.profile?.loggedWith === 'google' && data.profile.uid) {
        saveToCloud(data.profile.uid, data).catch((e) => console.warn('Falha ao salvar na nuvem', e));
      }
    }, 800);
  }, [data, ready]);

  const setProfile = useCallback((p: Profile | null) => setData((d) => ({ ...d, profile: p })), []);

  const saveAccount: Store['saveAccount'] = useCallback((a) => {
    const id = a.id ?? uid();
    setData((d) => {
      const exists = d.accounts.find((x) => x.id === id);
      const acc: Account = { ...(exists ?? { createdAt: new Date().toISOString() }), ...a, id } as Account;
      return { ...d, accounts: exists ? d.accounts.map((x) => (x.id === id ? acc : x)) : [...d.accounts, acc] };
    });
    return id;
  }, []);

  const deleteAccount = useCallback((id: string) => {
    setData((d) => {
      const payments = { ...d.payments };
      Object.keys(payments).forEach((k) => k.startsWith(id + '|') && delete payments[k]);
      return {
        ...d,
        accounts: d.accounts.filter((a) => a.id !== id),
        items: d.items.filter((i) => i.accountId !== id),
        payments,
      };
    });
  }, []);

  const saveItem: Store['saveItem'] = useCallback((i) => {
    const id = i.id ?? uid();
    setData((d) => {
      const item = { ...i, id } as Item;
      const exists = d.items.some((x) => x.id === id);
      return { ...d, items: exists ? d.items.map((x) => (x.id === id ? item : x)) : [...d.items, item] };
    });
  }, []);

  const removeItem = useCallback((item: Item, viewingMonth: string) => {
    setData((d) => {
      if (item.kind === 'fixo' && diffMonths(item.startMonth, viewingMonth) > 0) {
        const endMonth = addMonths(viewingMonth, -1);
        return { ...d, items: d.items.map((x) => (x.id === item.id ? { ...x, endMonth } : x)) };
      }
      return { ...d, items: d.items.filter((x) => x.id !== item.id) };
    });
  }, []);

  const togglePaid = useCallback((accountId: string, month: string) => {
    setData((d) => {
      const key = payKey(accountId, month);
      const payments = { ...d.payments };
      if (payments[key]) delete payments[key];
      else payments[key] = new Date().toISOString();
      return { ...d, payments };
    });
  }, []);

  const updateSettings = useCallback(
    (s: Partial<Settings>) => setData((d) => ({ ...d, settings: { ...d.settings, ...s } })),
    [],
  );

  const resetAll = useCallback(() => setData(defaultData), []);

  const value = useMemo(
    () => ({ data, ready, setProfile, saveAccount, deleteAccount, saveItem, removeItem, togglePaid, updateSettings, resetAll, replaceAll }),
    [data, ready, setProfile, saveAccount, deleteAccount, saveItem, removeItem, togglePaid, updateSettings, resetAll, replaceAll],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore fora do StoreProvider');
  return s;
}
