/* 把一場會議變成 LINE 卡片（Flex Message）。純函式，不連網路、不保存資料。 */
(function (root) {
  var BASE = 'https://theberly.github.io/line-meeting-card/';
  var C = { gray: '#AEB0B4', blue: '#A1BCCF', khaki: '#E7D59E', ink: '#363535', soft: '#5A6669', line: '#D5D8DA', sky: '#EEF3F6', cream: '#FAF5E4' };
  function clip(s, n) { s = String(s == null ? '' : s).trim(); var a = Array.from(s); return a.length > n ? a.slice(0, n - 1).join('') + '…' : s; }
  function http(u) { try { return /^https?:$/.test(new URL(u).protocol) && !/\s/.test(u) && u.length <= 1000; } catch (e) { return false; } }

  /** 連結裡的資料（base64url 的 JSON）→ 檢查過的會議；格式不對回 null */
  function decode(d) {
    try {
      var b = atob(String(d).replace(/-/g, '+').replace(/_/g, '/'));
      var j = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(b, function (c) { return c.charCodeAt(0); })));
      var day = /^\d{4}-\d{2}-\d{2}$/, hm = /^([01]\d|2[0-3]):[0-5]\d$/;
      var m = { title: clip(j.t, 80), day: j.d, start: j.s, endDay: j.x || j.d, end: j.e, url: String(j.u || '').trim(), place: clip(j.p, 100), host: clip(j.h, 40), note: clip(j.n, 80) };
      if (!m.title || !day.test(m.day) || !day.test(m.endDay) || !hm.test(m.start) || !hm.test(m.end)) return null;
      if (m.url && !http(m.url)) return null;
      if (!m.url && !m.place) return null;
      if (m.endDay + m.end <= m.day + m.start) return null;
      return m;
    } catch (e) { return null; }
  }
  function service(u) {
    if (!u) return '';
    var h = new URL(u).hostname, is = function (d) { return h === d || h.slice(-d.length - 1) === '.' + d; };
    return is('meet.google.com') ? 'Google Meet' : is('zoom.us') ? 'Zoom' : is('teams.microsoft.com') || is('teams.live.com') ? 'Microsoft Teams' : '線上會議';
  }
  function when(m) {
    var p = m.day.split('-').map(Number), q = m.endDay.split('-').map(Number);
    var w = '日一二三四五六'[new Date(Date.UTC(p[0], p[1] - 1, p[2])).getUTCDay()];
    return p.join('/') + '（' + w + '）' + m.start + '–' + (m.endDay === m.day ? '' : q[1] + '/' + q[2] + ' ') + m.end;
  }
  function calendarUrl(m) {
    var t = function (d, h) { return d.replace(/-/g, '') + 'T' + h.replace(':', '') + '00'; };
    var mk = function (x) {
      return 'https://calendar.google.com/calendar/render?' + new URLSearchParams(Object.assign({ action: 'TEMPLATE', text: m.title, dates: t(m.day, m.start) + '/' + t(m.endDay, m.end), ctz: 'Asia/Taipei' }, x, { openExternalBrowser: '1' }));
    };
    // LINE 按鈕的網址上限是 1000 字，太長就依序省略
    var list = [mk({ location: m.place || m.url, details: m.url ? '會議連結：' + m.url : '' }), mk({ location: m.url || m.place }), mk({})];
    return list.filter(function (u) { return u.length <= 1000; })[0] || null;
  }
  function row(a, b) {
    return { type: 'box', layout: 'horizontal', spacing: 'md', contents: [{ type: 'text', text: a, size: 'sm', color: C.soft, flex: 2 }, { type: 'text', text: b, size: 'sm', color: C.ink, flex: 9, wrap: true }] };
  }
  function btn(label, uri, color) { return { type: 'button', style: 'secondary', height: 'sm', color: color, action: { type: 'uri', label: label, uri: uri } }; }

  function flex(m) {
    var rows = [row('時間', when(m)), row('地點', m.place || service(m.url))];
    if (m.host) rows.push(row('主辦', m.host));
    var b = [];
    if (m.url) b.push(btn('前往會議', m.url, C.blue));
    if (m.place) {
      var map = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(m.place);
      if (map.length <= 1000) b.push(btn('Google Map 導航', map, m.url ? C.sky : C.blue));
    }
    var cal = calendarUrl(m);
    if (cal) b.push(btn('加入 Google 行事曆', cal, C.sky));
    var body = [{ type: 'text', text: m.title, size: 'xl', weight: 'bold', color: C.ink, wrap: true }, { type: 'separator', margin: 'lg', color: C.line }, { type: 'box', layout: 'vertical', spacing: 'sm', margin: 'lg', contents: rows }];
    if (m.note) body.push({ type: 'box', layout: 'vertical', margin: 'lg', paddingAll: '10px', cornerRadius: '8px', backgroundColor: C.cream, contents: [{ type: 'text', text: m.note, size: 'sm', color: C.ink, wrap: true }] });
    return {
      type: 'bubble', size: 'mega',
      header: {
        type: 'box', layout: 'horizontal', backgroundColor: C.gray, paddingAll: '16px', alignItems: 'center', contents: [
          { type: 'image', url: BASE + 'logo.png', size: '110px', aspectRatio: '5:1', aspectMode: 'fit', align: 'start', flex: 1 },
          { type: 'box', layout: 'vertical', width: '84px', height: '28px', cornerRadius: '14px', backgroundColor: C.khaki, justifyContent: 'center', contents: [{ type: 'text', text: '會議邀請', size: 'sm', weight: 'bold', color: C.ink, align: 'center' }] },
        ],
      },
      body: { type: 'box', layout: 'vertical', paddingAll: '20px', backgroundColor: '#FFFFFF', contents: body },
      footer: { type: 'box', layout: 'vertical', spacing: 'sm', paddingAll: '16px', backgroundColor: '#FFFFFF', contents: b },
    };
  }
  function message(m) { return { type: 'flex', altText: clip('會議邀請：' + m.title + '｜' + when(m), 380), contents: flex(m) }; }
  var api = { decode: decode, when: when, message: message };
  if (typeof module !== 'undefined') module.exports = api; else root.MeetingCard = api;
})(typeof window === 'undefined' ? globalThis : window);
