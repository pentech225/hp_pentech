/*
 * QR中継ページの動き（www.pentech.info/q/<名前>/ で読み込む）
 * 住所から<名前>を取り出し、飛び先の表（/q/links.js）の行き先へ移る。
 * LOG_URL を入れると、「名前」と「飛び先」だけを記録係に送る（個人情報は送らない）。
 */
(function () {
  'use strict';
  var LOG_URL = '';
  var FALLBACK = 'https://www.pentech.info/';

  var m = location.pathname.match(/\/q\/([a-z0-9-]{1,30})\/?(?:index\.html)?$/);
  var name = m ? m[1] : '';
  var links = window.QR_LINKS || {};
  var to = (name && Object.prototype.hasOwnProperty.call(links, name)) ? links[name] : '';

  if (to && LOG_URL && navigator.sendBeacon) {
    try {
      navigator.sendBeacon(LOG_URL, new Blob([JSON.stringify({ n: name, t: to })], { type: 'text/plain' }));
    } catch (e) { /* 記録に失敗しても飛ぶ */ }
  }
  location.replace(to || FALLBACK);
})();
