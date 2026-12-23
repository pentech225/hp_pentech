/* いまの尼崎の空（天気と明るさ）。
 * 天気: 気象庁の観測（アメダス）をブラウザが直接読む。尼崎に観測所はないので、近い所を組み合わせる。
 *   雨と気温 = 豊中（約5.5km）、雨 = 西宮（約7.5km）、日照と雪 = 大阪（約11km）、夜の晴れ・くもり = 神戸（約19km）
 * 明るさ: 端末の時刻から太陽の高さを計算する。予報はしない。取れない時は天気を書かず、明るさだけ合わせる。
 * 確認用: ?wx=sun|part|cloud|rain|snow  ?sun=太陽の高さ（度）
 */
window.SORA = (function () {
  'use strict';
  var J = 'https://www.jma.go.jp/bosai/amedas/data/', Q = new URLSearchParams(location.search);
  var PRE = {
    sun: { label: '晴れ', cloud: .08, rain: 0, snow: 0 }, part: { label: '晴れ時々くもり', cloud: .45, rain: 0, snow: 0 },
    cloud: { label: 'くもり', cloud: .9, rain: 0, snow: 0 }, rain: { label: '雨', cloud: 1, rain: .6, snow: 0 }, snow: { label: '雪', cloud: .95, rain: 0, snow: .8 }
  };
  function sunHeight(ms) {
    if (Q.has('sun')) return parseFloat(Q.get('sun'));
    var r = Math.PI / 180, d = ms / 864e5 - 10957.5, g = (357.529 + .98560028 * d) * r, l = (280.459 + .98564736 * d + 1.915 * Math.sin(g) + .02 * Math.sin(2 * g)) * r, e = 23.439 * r;
    var ra = Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l)), dec = Math.asin(Math.sin(e) * Math.sin(l));
    var h = (280.46062 + 360.98564737 * d + 135.415) * r - ra, la = 34.7375 * r;
    return Math.asin(Math.sin(la) * Math.sin(dec) + Math.cos(la) * Math.cos(dec) * Math.cos(h)) / r;
  }
  function val(o, k) { var v = o && o[k]; return v && v[1] === 0 && typeof v[0] === 'number' ? v[0] : null; } // 品質が正常の値だけ使う
  function judge(o, sun) {
    var a = o['62051'], b = o['63477'], c = o['62078'], d = o['63518'], temp = val(a, 'temp');
    var ps = [val(a, 'precipitation10m'), val(b, 'precipitation10m')].filter(function (v) { return v !== null; }), p = Math.max.apply(null, ps.concat(0));
    var r = null, s10 = val(c, 'sun10m'), code = val(d, 'weather');
    if (p > 0) {
      if ((temp !== null && temp <= 1.5) || val(c, 'snow1h') > 0) r = Object.assign({}, PRE.snow);
      else r = { label: p >= 3 ? '強い雨' : '雨', cloud: 1, rain: Math.min(1, .4 + p * .2), snow: 0 };
    } else if (sun > 8 && s10 !== null) r = Object.assign({}, s10 >= 7 ? PRE.sun : s10 > 0 ? PRE.part : PRE.cloud);
    else if (code !== null) r = Object.assign({}, code === 0 ? PRE.sun : PRE.cloud);
    if (!r) return null;
    r.temp = temp; return r;
  }
  function get(u) { return fetch(u, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r; }); }
  function load() {
    if (Q.has('wx')) return Promise.resolve(Object.assign({ temp: null, at: '確認用' }, PRE[Q.get('wx')]));
    return get(J + 'latest_time.txt').then(function (r) { return r.text(); }).then(function (t) {
      t = t.trim(); if (Math.abs(Date.now() - Date.parse(t)) > 90 * 6e4) throw new Error('観測が古い');
      var h = Math.floor(+t.slice(11, 13) / 3) * 3, f = t.slice(0, 10).replace(/-/g, '') + '_' + (h < 10 ? '0' : '') + h + '.json', o = {};
      return Promise.all(['62051', '63477', '62078', '63518'].map(function (id) {
        return get(J + 'point/' + id + '/' + f).then(function (r) { return r.json(); }).then(function (j) {
          var ks = Object.keys(j).sort(), last = o[id] = j[ks[ks.length - 1]];
          if (last.weather === undefined) ks.forEach(function (k) { if (j[k].weather) last.weather = j[k].weather; }); // 天気は1時間ごと
        }).catch(function () { /* 1か所欠けても、ほかで決める */ });
      })).then(function () { var w = judge(o, sunHeight(Date.now())); if (w) w.at = t.slice(11, 16); return w; });
    });
  }
  return { load: load, sunHeight: sunHeight, judge: judge };
})();
