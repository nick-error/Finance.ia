import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { AppData } from './types';
import { addMonths, currentMonth, monthKey, startOfToday } from './utils/date';
import { accountActive, accountDueDate, entriesForMonth, payKey } from './logic/finance';
import { formatBRLRaw as formatBRL } from './utils/money';

const supported = Platform.OS !== 'web';

if (supported) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

/** Canal próprio no Android; se não der para criar (ex: Expo Go), usa o canal padrão. */
let channelId: string | undefined;
let channelTried = false;

async function ensureChannel() {
  if (Platform.OS !== 'android' || channelTried) return;
  channelTried = true;
  try {
    await Notifications.setNotificationChannelAsync('vencimentos', {
      name: 'Vencimentos',
      importance: Notifications.AndroidImportance.HIGH,
    });
    channelId = 'vencimentos';
  } catch (e) {
    console.warn('Canal de notificação indisponível, usando o padrão.', e);
    channelId = undefined;
  }
}

const channel = () => (channelId ? { channelId } : {});

export async function ensurePermission() {
  if (!supported) return false;
  try {
    await ensureChannel();
    const current = await Notifications.getPermissionsAsync();
    if (current.granted) return true;
    const asked = await Notifications.requestPermissionsAsync();
    return asked.granted;
  } catch (e) {
    console.warn('Falha ao pedir permissão de notificação', e);
    return false;
  }
}

function whenText(days: number) {
  if (days === 0) return 'vence hoje';
  if (days === 1) return 'vence amanhã';
  return `vence em ${days} dias`;
}

/** Reagenda todos os lembretes do mês atual e do próximo para contas não pagas. */
export async function rescheduleAll(data: AppData) {
  if (!supported || !data.profile) return;
  try {
    const perm = await Notifications.getPermissionsAsync();
    if (!perm.granted) return;
    await ensureChannel();
    await Notifications.cancelAllScheduledNotificationsAsync();

    const now = Date.now();
    const { reminderDays, reminderHour } = data.settings;
    const thisMonth = currentMonth();

    // Mês anterior incluso: faturas de cartão vencem no mês seguinte.
    for (const month of [addMonths(thisMonth, -1), thisMonth, addMonths(thisMonth, 1)]) {
      for (const acc of data.accounts) {
        if (!accountActive(acc, month) || data.payments[payKey(acc.id, month)]) continue;
        const total = entriesForMonth(data.items, acc.id, month).reduce((s, e) => s + e.amount, 0);
        const due = accountDueDate(acc, month);
        const valueText = total > 0 ? ` (${formatBRL(total)})` : '';

        for (const d of reminderDays) {
          const at = new Date(due);
          at.setDate(at.getDate() - d);
          at.setHours(reminderHour, 0, 0, 0);
          if (at.getTime() <= now) continue;
          await Notifications.scheduleNotificationAsync({
            content: {
              title: `${acc.name} ${whenText(d)}`,
              body: `Não esqueça de pagar${valueText} para evitar juros.`,
              data: { accountId: acc.id, month },
            },
            trigger: {
              type: Notifications.SchedulableTriggerInputTypes.DATE,
              date: at,
              ...channel(),
            },
          });
        }

        // Conta já vencida e ainda não paga: lembra de novo amanhã.
        if (monthKey(due) === thisMonth && due < startOfToday()) {
          const at = new Date();
          at.setDate(at.getDate() + 1);
          at.setHours(reminderHour, 0, 0, 0);
          await Notifications.scheduleNotificationAsync({
            content: {
              title: `${acc.name} está atrasada`,
              body: `Venceu dia ${String(due.getDate()).padStart(2, '0')}/${String(due.getMonth() + 1).padStart(2, '0')}. Pague o quanto antes${valueText}.`,
              data: { accountId: acc.id, month },
            },
            trigger: {
              type: Notifications.SchedulableTriggerInputTypes.DATE,
              date: at,
              ...channel(),
            },
          });
        }
      }
    }
  } catch (e) {
    console.warn('Falha ao agendar notificações', e);
  }
}

/** Retorna null se deu certo, ou a mensagem de erro. */
export async function sendTestNotification(): Promise<string | null> {
  if (!supported) return 'Notificações funcionam apenas no celular.';
  const ok = await ensurePermission();
  if (!ok) return 'Ative as notificações do app nas configurações do celular.';
  try {
    await Notifications.scheduleNotificationAsync({
      content: { title: 'Finance.ia', body: 'Assim chegarão seus lembretes de vencimento.' },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: 3,
        ...channel(),
      },
    });
    return null;
  } catch (e) {
    console.warn('Falha na notificação de teste', e);
    return `Não foi possível agendar: ${e instanceof Error ? e.message : String(e)}`;
  }
}
