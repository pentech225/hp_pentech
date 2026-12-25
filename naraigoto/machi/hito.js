/* 来た人の数（今日何人目・累積何人）と、郵便番号の町の集計。
 * 数える先: 本人のスプレッドシート（edu/naraigoto/人数カウンター/Code.gs）。URL が空の間は人数を出さず、そこへはつながない。
 * 町の集計: Google アナリティクス（zip_search）と、同じスプレッドシート。送るのは町名だけで、番号そのものは送らない。
 * 同じ端末は1日に1回だけ数える。累積は、はじめて来た端末だけ増える。
 * 見本: ?hito=12,345
 */
(function () {
  'use strict';
  var URL_ = 'https://script.google.com/macros/s/AKfycbwDhES5Fo6HE0HoA21EdNpZJgqbhG9Tvyk9nPQ64nVPAtFyqjgIb7ODB4bXupVs7JOv/exec';
  var KEY = 'naraigoto_hito', Q = new URLSearchParams(location.search), el = document.getElementById('hito'), sent = {};
  function show(d) {
    if (!d || !(d.no > 0) || !(d.total > 0)) return;
    el.textContent = '今日 ' + d.no.toLocaleString() + '人目\u3000累積 ' + d.total.toLocaleString() + '人'; el.hidden = false;
  }
  function ask(q) { return fetch(URL_ + '?' + q, { cache: 'no-store' }).then(function (r) { return r.json(); }); }

  window.HITO = {
    town: function (name) { // 町名、または「見つからない番号」
      if (sent[name]) return; sent[name] = 1;
      if (window.gtag) window.gtag('event', 'zip_search', { town: name });
      if (URL_) ask('a=town&t=' + encodeURIComponent(name)).catch(function () {});
    }
  };

  if (Q.has('hito')) { var h = Q.get('hito').split(','); show({ no: +h[0], total: +h[1] }); return; }
  if (!URL_ || Q.has('t')) return;
  var today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10), me = null, keep = true;
  try { me = JSON.parse(localStorage.getItem(KEY)); localStorage.setItem(KEY + '_ok', '1'); localStorage.removeItem(KEY + '_ok'); } catch (e) { keep = false; }
  if (me && me.day === today) { show(me); return; } // 今日もう数えた人は、その時の番号のまま
  if (!keep) return; // 覚えておけない端末は、開くたびに増えてしまうので数えない
  ask('a=hit&n=' + (me ? 0 : 1)).then(function (d) {
    if (!(d.no > 0)) return;
    try { localStorage.setItem(KEY, JSON.stringify({ day: today, no: d.no, total: d.total })); } catch (e) { /* 出すだけ */ }
    show(d);
  }).catch(function () {}); // つながらない時は出さない
})();
