// ORBITAL 알림 일꾼(service worker): 서버가 보낸 푸시 신호를 받아 알림을 띄운다. 화면 파일은 건드리지 않는다(캐시 없음).
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('push', e => {
  const now = new Date(), h = now.getHours(), m = now.getMinutes();
  const quiz = (h === 6 || h === 16) && m >= 25 && m <= 55;
  const hh = (h < 12 ? '오전 ' : '오후 ') + (h % 12 || 12) + '시';
  const title = quiz ? 'ORBITAL 평가 시간' : 'ORBITAL · ' + hh;
  const body = quiz ? '무작위 5문제를 풀 차례예요 · 2~3분이면 돼요' : '레벨 탭에서 오늘 할 공부를 이어 가세요';
  // 알림마다 새 꼬리표(tag)를 줘서 매번 소리·진동과 함께 새로 뜨게 한다. 같은 꼬리표로 덮어쓰면 두 번째부터 조용히 바뀌기만 해서 안 온 것처럼 보인다.
  // 쌓이지 않게 앞서 띄운 ORBITAL 알림은 먼저 지운다.
  const mm = String(m).padStart(2, '0'), stamp = (h < 12 ? '오전 ' : '오후 ') + (h % 12 || 12) + ':' + mm;
  e.waitUntil(self.registration.getNotifications().then(list => { list.forEach(n => { try { n.close(); } catch (err) {} }); }, () => {})
    .then(() => self.registration.showNotification(title, { body: body + ' · ' + stamp, tag: 'orbital-' + now.getTime(), timestamp: now.getTime(), vibrate: [200, 100, 200] })));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    for (const c of list) if ('focus' in c) return c.focus();
    return self.clients.openWindow('/');
  }));
});
