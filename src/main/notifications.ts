import { Notification } from 'electron';
import type { StatisticsStore } from '../services/statistics/statistics-store';

/** 完成专注或久坐到期时显示系统通知；store 不可用或平台不支持时静默跳过。 */
export function notifyFocusComplete(store: StatisticsStore | undefined): void {
  if (!store?.completeFocusIfDue() || !Notification.isSupported()) return;
  const focus = store.focus.get();
  new Notification({
    title: 'DeskPet',
    body: focus.kind === 'focus' ? '专注时间结束，休息一下吧。' : '休息时间结束。',
    silent: !focus.soundEnabled,
  }).show();
}

export function notifySedentaryDue(store: StatisticsStore | undefined): void {
  if (
    !store?.tools.isEnabled('sedentary') ||
    !store.sedentary.checkDue() ||
    !Notification.isSupported()
  )
    return;
  new Notification({
    title: 'DeskPet 久坐提醒',
    body: '你已经工作一段时间啦，起来活动一下吧！',
  }).show();
}
