import { markNotificationReadAction } from '@/features/notifications/actions';
import { getNotifications } from '@/features/notifications/queries';
import { requireUser } from '@/server/auth/session';

export default async function NotificationsPage() {
  const user = await requireUser();
  const isEnglish = user.locale === 'en-US';
  const copy = isEnglish ? { title: 'Notifications', markRead: 'Mark read', empty: 'No notifications yet.' } : { title: 'Thông báo', markRead: 'Đánh dấu đã đọc', empty: 'Chưa có thông báo.' };
  const notifications = await getNotifications(user.id);
  return <div className='mx-auto max-w-3xl space-y-4'><h1 className='text-3xl font-black text-slate-900'>{copy.title}</h1>{notifications.map((notification) => <div key={notification.id} className='rounded-2xl border border-slate-100 bg-white p-5'><p className='font-black text-slate-900'>{notification.title}</p><p className='mt-1 text-sm font-semibold text-slate-500'>{notification.messageText}</p>{!notification.isRead ? <form action={markNotificationReadAction} className='mt-3'><input type='hidden' name='id' value={notification.id} /><button className='text-sm font-black text-gela-green'>{copy.markRead}</button></form> : null}</div>)}{notifications.length === 0 ? <p className='text-sm font-semibold text-slate-500'>{copy.empty}</p> : null}</div>;
}
