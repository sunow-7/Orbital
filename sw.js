// ORBITAL 알림 일꾼(service worker): 서버가 보낸 푸시 신호를 받아 알림을 띄운다. 화면 파일은 건드리지 않는다(캐시 없음).
// v3.292: 서버가 써 둔 일정 알림·아침 브리핑(msgs)을 먼저 띄운다. 매시 알림은 서버가 방금 쓴 「눈길 끄는 제목」을 받아 와 보여 주고 누르면 앱에서 이야기를 연다. 이야기가 없으면 약한 곳 문제를 그대로 보여 주고 누르면 그 기록(답)을 연다.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
function nextQ(){
  const ac = typeof AbortController === 'function' ? new AbortController() : null, tm = ac ? setTimeout(() => ac.abort(), 5000) : 0;
  return fetch('/api/push/next', { credentials: 'same-origin', cache: 'no-store', signal: ac ? ac.signal : undefined })
    .then(r => r.ok ? r.json() : null).catch(() => null).then(o => { clearTimeout(tm); o = o || {};
      return { msgs: Array.isArray(o.msgs) ? o.msgs.filter(m => m && m.title) : [], q: (o.story && o.story.title) ? o.story : (o.item && o.item.q) ? o.item : null, any: !!(o.story || o.item || o.msgs) }; });
}
self.addEventListener('push', e => {
  const now = new Date(), h = now.getHours(), m = now.getMinutes();
  const quiz = (h === 6 || h === 16) && m >= 25 && m <= 55;
  const hh = (h < 12 ? '오전 ' : '오후 ') + (h % 12 || 12) + '시', stamp = (h < 12 ? '오전 ' : '오후 ') + (h % 12 || 12) + ':' + String(m).padStart(2, '0');
  // 알림마다 새 꼬리표(tag)를 줘서 매번 소리·진동과 함께 새로 뜨게 한다(같은 꼬리표로 덮어쓰면 조용히 바뀌기만 함). 앞서 띄운 공부 알림은 먼저 지운다.
  // v3.292: 일정 알림·아침 브리핑(서버가 써 둔 msgs)은 지우지 않고 남겨 둔다(꼬리표 orbital-m-…, 같은 글은 한 번만).
  const show = (title, body, data) => self.registration.getNotifications().then(list => { list.forEach(n => { try { if (!String(n.tag || '').startsWith('orbital-m-')) n.close(); } catch (err) {} }); }, () => {})
    .then(() => self.registration.showNotification(title, { body, data: data || {}, tag: 'orbital-' + now.getTime(), timestamp: now.getTime(), vibrate: [200, 100, 200] }));
  const showM = m => self.registration.showNotification(m.title, { body: m.body || '', data: m.data || {}, tag: 'orbital-m-' + m.id, renotify: true, timestamp: now.getTime(), vibrate: [300, 100, 300], requireInteraction: !!(m.data && m.data.sch) });
  const study = q => quiz ? show('ORBITAL 평가 시간', '무작위 5문제를 풀 차례예요 · 2~3분이면 돼요 · ' + stamp, { lv: 1 })
    : q && q.sid ? show('📰 ' + (q.pn || 'ORBITAL') + ' · ' + hh, q.title + '\n(눌러서 읽기)', { sid: q.sid })
    : q ? show('❓ ' + (q.pn ? q.pn + ' · ' : '') + hh + ' 문제', q.q + '\n(눌러서 답 보기)', { id: q.id })
    : show('ORBITAL · ' + hh, '레벨 탭에서 오늘 할 공부를 이어 가세요 · ' + stamp, { lv: 1 });
  e.waitUntil(nextQ().then(r => {
    const hourly = m < 4 && h >= 7;   // 정각이면 공부 알림도 함께
    if (!r.msgs.length) return (quiz || hourly || (r.q && r.q.sid)) ? study(r.q) : show('⏰ ORBITAL 일정', '곧 일정이 있어요 · 눌러서 확인해 주세요', { sch: 1 });
    return Promise.all(r.msgs.map(showM).concat(hourly ? [study(r.q)] : []));
  }));
});
self.addEventListener('notificationclick', e => {
  const d = e.notification.data || {}; e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    for (const c of list) if ('focus' in c) { try { c.postMessage({ orb: 1, q: d.id || '', s: d.sid || '', lv: d.lv ? 1 : 0, sch: d.sch ? 1 : 0 }); } catch (err) {} return c.focus(); }
    return self.clients.openWindow(d.sid ? '/?s=' + encodeURIComponent(d.sid) : d.id ? '/?q=' + encodeURIComponent(d.id) : d.lv ? '/?lv=1' : d.sch ? '/?sch=1' : '/');
  }));
});
