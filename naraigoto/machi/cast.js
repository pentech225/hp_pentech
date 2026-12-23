/* 教室の種類ごとのキャラクター（13種類）。水泳・ピアノ・プログラミング・学習塾は、本人の手書きの絵から（1224）。
 * 返すのは { 種類: [コマ, コマ, …] }。動くものは FRAMES の数だけコマがあり、順に見せる
 * 高さおよそ1、足もとが原点、顔は +z。服の色は下のジャンルボタンの色にそろえる。
 * 1種類 = 1つの形にまとめて返す（同じ形を教室の数だけ並べるので、面は少なめ）
 */
window.CAST = function (THREE, small, far) { // far = 街の全体を見る時の粗い形（目など小さい部品を省く）
  'use strict';
  var SG = far ? 6 : small ? 7 : 10, PI = Math.PI;
  var SKIN = '#f6cfa8', HAIR = '#4a3428', INK = '#1d2b33', WHITE = '#ffffff';
  function Kit() { this.p = []; this.n = []; this.c = []; }
  // 部品を1つ足す。o = { at:[x,y,z], rot:[x,y,z], s:[x,y,z] }、root = 全体の動き
  Kit.prototype.add = function (geo, color, o) {
    geo.computeBoundingSphere(); if (far && geo.boundingSphere.radius < .07) return this;
    o = o || {}; var a = o.at || [0, 0, 0], r = o.rot || [0, 0, 0], s = o.s || [1, 1, 1];
    var g = geo.index ? geo.toNonIndexed() : geo.clone(), c = new THREE.Color(color);
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(a[0], a[1], a[2]), new THREE.Quaternion().setFromEuler(new THREE.Euler(r[0], r[1], r[2])), new THREE.Vector3(s[0], s[1], s[2])));
    if (this.root) g.applyMatrix4(this.root);
    var P = g.attributes.position.array, N = g.attributes.normal.array;
    for (var i = 0; i < P.length; i++) { this.p.push(P[i]); this.n.push(N[i]); }
    for (i = 0; i < P.length / 3; i++) this.c.push(c.r, c.g, c.b);
    return this;
  };
  Kit.prototype.done = function () {
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    return g;
  };
  function ball(r) { return r < .08 ? new THREE.SphereGeometry(r, small ? 5 : 6, 4) : new THREE.SphereGeometry(r, SG, far ? 4 : SG - 2); }
  function dome(r, k) { return new THREE.SphereGeometry(r, SG, far ? 2 : 4, 0, PI * 2, 0, PI * k); }
  function box(x, y, z) { return new THREE.BoxGeometry(x, y, z); }
  function rod(a, b, h) { return new THREE.CylinderGeometry(a, b, h, far ? 4 : small ? 5 : 7); }
  function hang(h, r) { var g = rod(r, r, h); g.translate(0, -h / 2, 0); return g; } // 付け根が原点の腕と足

  // 基本の子ども。arms = [左の回し方, 右の回し方]（zは外へ開く向き、xは前へ）
  function kid(k, o) {
    var skin = o.skin || SKIN, legs = o.legs || [[0, 0], [0, 0]], arms = o.arms || [[.35, 0], [.35, 0]];
    [-1, 1].forEach(function (d, i) {
      k.add(hang(.24, .055), o.pants || INK, { at: [d * .085, .26, 0], rot: [-legs[i][1], 0, d * legs[i][0]] });
      k.add(hang(.27, .045), o.sleeve || o.shirt, { at: [d * .14, .5, 0], rot: [-arms[i][1], 0, d * arms[i][0]] });
      var e = new THREE.Vector3(0, -.29, 0).applyEuler(new THREE.Euler(-arms[i][1], 0, d * arms[i][0])); // 手
      k.add(ball(.055), skin, { at: [d * .14 + e.x, .5 + e.y, e.z] });
    });
    k.add(rod(.12, o.skirt ? .24 : .17, .32), o.shirt, { at: [0, .38, 0] });
    k.add(ball(.25), skin, { at: [0, .74, 0] });
    if (o.hair !== null) k.add(dome(.268, .52), o.hair || HAIR, { at: [0, .755, -.02], rot: [-.35, 0, 0] });
    [-1, 1].forEach(function (d) {
      k.add(ball(.034), INK, { at: [d * .09, .72, .232], s: [1, 1.35, .6] });
      k.add(ball(.036), '#f2a08c', { at: [d * .155, .655, .19], s: [1, .7, .5] });
    });
    return k;
  }

  // 小さなロボット（プログラミングの相棒）
  function bot(k, x, z, size, wave) {
    k.root = new THREE.Matrix4().makeScale(size, size, size).setPosition(x, 0, z);
    [-1, 1].forEach(function (d) {
      k.add(box(.13, .2, .16), '#5b6b75', { at: [d * .12, .1, 0] });
      k.add(hang(.3, .055), '#8fa3ae', { at: [d * .24, .52, 0], rot: [0, 0, d > 0 ? wave : -.4] });
      k.add(ball(.085), '#ffe27a', { at: [d * .13, .8, .2] }); k.add(ball(.075), INK, { at: [d * .13, .8, .25], s: [.6, .6, .6] });
    });
    k.add(box(.42, .38, .3), '#ffb52e', { at: [0, .38, 0] }); k.add(box(.22, .14, .02), WHITE, { at: [0, .42, .155] });
    k.add(box(.58, .4, .4), '#c3d3db', { at: [0, .8, 0] }); k.add(box(.22, .04, .02), INK, { at: [0, .67, .205] });
    k.add(rod(.025, .025, .16), '#5b6b75', { at: [0, 1.06, 0] }); k.add(ball(.08), '#e23b2e', { at: [0, 1.17, 0] });
    k.root = null;
  }
  // グランドピアノの板。弾く人から見て左がまっすぐ、右が丸くへこむ形（弾く人は +z を向く）
  function wing(h) {
    var p = new THREE.Shape(); p.moveTo(.45, 0); p.lineTo(-.45, 0); p.lineTo(-.45, .2); p.bezierCurveTo(-.42, .42, -.08, .3, .02, .52); p.bezierCurveTo(.08, .72, .42, .72, .45, .5); p.lineTo(.45, 0);
    var g = new THREE.ExtrudeGeometry(p, { depth: h, bevelEnabled: false, curveSegments: far ? 2 : small ? 4 : 8 }); g.rotateX(PI / 2); return g; // 上の面が y=0、奥が +z
  }

  var FRAMES = { 'スイミング': 8, 'ピアノ・音楽': 4, 'プログラミング': 4, '学習塾': 4 };
  var MAKE = {
    'スイミング': function (k, t) { // 青に白い線の帽子で、クロール（頭は左。腕が後ろから上を通って前へ回る）
      k.root = new THREE.Matrix4().makeScale(.86, .86, .86).setPosition(-.04, .02, 0);
      k.add(box(1.5, .2, .74), '#49aee3', { at: [.04, .1, 0] });
      [[-.52, .3], [.1, .32], [.5, -.3], [-.2, -.3]].forEach(function (v, i) { k.add(box(.24, .012, .03), '#d6f1fc', { at: [v[0] + .05 * Math.sin(2 * PI * t + i), .205, v[1]] }); });
      k.add(rod(.1, .13, .44), SKIN, { at: [.12, .27, 0], rot: [0, 0, PI / 2] }); k.add(rod(.11, .11, .18), '#1287c9', { at: [.36, .265, 0], rot: [0, 0, PI / 2] });
      [-1, 1].forEach(function (d) {
        var a = 2 * PI * t + (d > 0 ? 0 : PI), kick = PI / 2 + .32 * d * Math.sin(4 * PI * t), S0 = [-.06, .33, d * .2], q = [-d * .12, 0, a], L = Math.cos(a) > .3 ? .2 : .4; // 水の中の腕は短く（底から出ないように）
        k.add(hang(.3, .05), SKIN, { at: [.42, .26, d * .065], rot: [0, 0, kick] });
        k.add(hang(L, .052), SKIN, { at: S0, rot: q });
        var e = new THREE.Vector3(0, -L - .02, 0).applyEuler(new THREE.Euler(q[0], q[1], q[2])); k.add(ball(.065), SKIN, { at: [S0[0] + e.x, S0[1] + e.y, S0[2] + e.z] });
        k.add(ball(.07), WHITE, { at: [.74 + d * .04, .23 + .05 * Math.abs(Math.sin(2 * PI * t + d)), d * .1] });
      });
      k.add(ball(.25), SKIN, { at: [-.4, .44, 0] });
      k.add(dome(.272, .5), '#1287c9', { at: [-.4, .47, -.01], rot: [-.3, 0, 0] });
      k.add(new THREE.CylinderGeometry(.268, .279, .06, SG), WHITE, { at: [-.4, .49, -.005], rot: [-.3, 0, 0] });
      [-1, 1].forEach(function (d) { k.add(ball(.034), INK, { at: [-.4 + d * .09, .42, .232], s: [1, 1.35, .6] }); k.add(ball(.036), '#f2a08c', { at: [-.4 + d * .155, .355, .19], s: [1, .7, .5] }); });
    },
    'サッカー': function (k) { // ボールをける
      kid(k, { shirt: '#e8642c', pants: WHITE, legs: [[.1, -.2], [.1, 1]], arms: [[1, .3], [.9, -.4]] });
      k.add(ball(.15), WHITE, { at: [.12, .15, .42] });
      [[0, 0, 1], [0, .9, .4], [.85, .1, .45], [-.85, .1, .45], [0, -.7, .7]].forEach(function (v) { var l = Math.hypot(v[0], v[1], v[2]); k.add(ball(.05), INK, { at: [.12 + v[0] / l * .118, .15 + v[1] / l * .118, .42 + v[2] / l * .118] }); });
    },
    '体操': function (k) { // 逆立ち（全体をひっくり返す）
      k.root = new THREE.Matrix4().makeRotationZ(PI).setPosition(0, 1.06, 0);
      kid(k, { shirt: '#e8642c', pants: WHITE, legs: [[.75, 0], [.75, 0]], arms: [[2.62, 0], [2.62, 0]] });
      k.root = null;
      k.add(box(.95, .06, .5), '#3f9fd6', { at: [0, -.03, 0] });
    },
    'ダンス': function (k) { // 片手を上げて踊る
      kid(k, { shirt: '#e8642c', skirt: 1, pants: SKIN, legs: [[0, 0], [.55, 0]], arms: [[2.6, 0], [1.3, 0]], hair: '#7a4326' });
      [-1, 1].forEach(function (d) { k.add(ball(.1), '#7a4326', { at: [d * .25, .9, -.05] }); k.add(ball(.045), '#ffd23c', { at: [d * .2, .87, .06] }); });
    },
    '武道': function (k) { // 道着・黒帯・はちまき・突き
      kid(k, { shirt: WHITE, pants: WHITE, legs: [[.35, 0], [.35, 0]], arms: [[.6, .3], [.1, 1.5]] });
      k.add(rod(.165, .17, .06), INK, { at: [0, .36, 0] }); k.add(box(.04, .15, .03), INK, { at: [.03, .28, .17], rot: [0, 0, .3] });
      k.add(box(.03, .2, .02), '#c9d3d8', { at: [.03, .46, .125], rot: [-.15, 0, .5] });
      k.add(rod(.262, .262, .055), '#e23b2e', { at: [0, .83, 0] }); k.add(box(.05, .2, .02), '#e23b2e', { at: [-.2, .72, -.22], rot: [0, 0, -.5] });
    },
    'その他スポーツ': function (k) { // 帽子・ラケット・ボール
      kid(k, { shirt: '#e8642c', pants: WHITE, arms: [[1.9, .3], [.7, 0]] });
      k.add(dome(.275, .45), '#2a6fb0', { at: [0, .78, 0] }); k.add(box(.3, .03, .2), '#2a6fb0', { at: [0, .84, .28], rot: [.15, 0, 0] });
      k.add(rod(.022, .022, .26), INK, { at: [-.47, .7, .08], rot: [0, 0, .5] });
      k.add(new THREE.TorusGeometry(.16, .025, 5, small ? 10 : 14), '#e23b2e', { at: [-.61, .94, .08], rot: [0, 0, .5] });
      k.add(new THREE.CircleGeometry(.15, 10), '#eef5f8', { at: [-.61, .94, .08] });
      k.add(ball(.075), '#d8e84a', { at: [.42, .8, .15] });
    },
    'ピアノ・音楽': function (k, t) { // グランドピアノを置いて、ひく
      var w = Math.sin(2 * PI * t);
      k.root = new THREE.Matrix4().makeTranslation(0, 0, -.32);
      kid(k, { shirt: '#d13c78', arms: [[.3, 1.2 + .22 * w], [.3, 1.2 - .22 * w]], hair: '#2c2320' });
      k.add(ball(.09), '#d13c78', { at: [.17, .97, .05], s: [1.3, .8, .6] });
      k.add(box(.9, .07, .16), '#2b2b33', { at: [0, .33, .34] }); k.add(box(.84, .025, .13), WHITE, { at: [0, .375, .335] });
      for (var i = 0; i < 9; i++) if (i % 7 !== 2 && i % 7 !== 6) k.add(box(.045, .03, .075), INK, { at: [-.36 + i * .09, .395, .36] });
      k.add(wing(.15), '#2b2b33', { at: [0, .43, .42] }); k.add(wing(.012), '#c9973f', { at: [0, .436, .43], s: [.9, 1, .9] });
      var lid = wing(.025); lid.translate(-.45, 0, 0); k.add(lid, '#3a3a45', { at: [.45, .45, .42], rot: [0, 0, -1.25], s: [.62, 1, 1] }); // 開いたふた
      [[-.38, .5], [.38, .5], [.24, .95]].forEach(function (v) { k.add(rod(.035, .025, .3), '#2b2b33', { at: [v[0], .15, v[1]] }); });
      k.root = null;
      var y = .05 * Math.sin(2 * PI * t + 1); k.add(ball(.08), '#d13c78', { at: [-.46, .84 + y, 0], s: [1.2, .9, .7] }); k.add(rod(.02, .02, .28), '#d13c78', { at: [-.385, .98 + y, 0] }); k.add(box(.14, .05, .03), '#d13c78', { at: [-.325, 1.1 + y, 0], rot: [0, 0, -.4] });
    },
    '英会話': function (k) { // 手をふって、ふきだしに A
      kid(k, { shirt: '#7a4fc0', arms: [[.35, 0], [2.3, 0]], hair: '#c98a3a' });
      k.add(box(.46, .4, .05), WHITE, { at: [-.42, 1.08, .05] }); k.add(new THREE.ConeGeometry(.07, .16, 4), WHITE, { at: [-.28, .83, .05], rot: [0, 0, PI + .5] });
      k.add(box(.05, .3, .03), '#7a4fc0', { at: [-.48, 1.08, .085], rot: [0, 0, -.32] }); k.add(box(.05, .3, .03), '#7a4fc0', { at: [-.36, 1.08, .085], rot: [0, 0, .32] }); k.add(box(.13, .045, .03), '#7a4fc0', { at: [-.42, 1.04, .085] });
    },
    'プログラミング': function (k, t) { // 人とノートパソコンと、動き出すロボット
      var w = Math.sin(2 * PI * t);
      k.root = new THREE.Matrix4().makeTranslation(-.24, 0, -.08);
      kid(k, { shirt: '#12936a', arms: [[.15, 1.15 + .12 * w], [.15, 1.15 - .12 * w]] });
      k.add(box(.62, .04, .36), '#c99a5b', { at: [0, .3, .38] }); [-1, 1].forEach(function (d) { k.add(box(.05, .28, .3), '#a97d45', { at: [d * .26, .14, .38] }); });
      k.add(box(.46, .025, .26), '#aeb9bf', { at: [0, .335, .36] }); k.add(box(.46, .28, .025), '#39454c', { at: [0, .45, .52], rot: [.3, 0, 0] });
      k.add(box(.12, .03, .02), '#5df0b4', { at: [-.08, .48, .545], rot: [.3, 0, -.6] }); k.add(box(.12, .03, .02), '#5df0b4', { at: [-.08, .42, .53], rot: [.3, 0, .6] }); k.add(box(.12, .03, .02), '#5df0b4', { at: [.09, .385, .52], rot: [.3, 0, 0] });
      k.root = null; bot(k, .46, .2, .62, 2.3 + .45 * w);
    },
    'ロボット': function (k) { // ロボットそのもの
      [-1, 1].forEach(function (d) {
        k.add(box(.12, .2, .14), '#5b6b75', { at: [d * .11, .1, 0] }); k.add(box(.09, .28, .1), '#8fa3ae', { at: [d * .27, .42, 0], rot: [0, 0, d * .35] }); k.add(ball(.065), '#ffb52e', { at: [d * .33, .27, 0] });
        k.add(ball(.065), '#ffe27a', { at: [d * .11, .78, .2] }); k.add(ball(.03), INK, { at: [d * .11, .78, .255] }); k.add(rod(.05, .05, .06), '#ffb52e', { at: [d * .3, .76, 0], rot: [0, 0, PI / 2] });
      });
      k.add(box(.4, .36, .28), '#12936a', { at: [0, .38, 0] }); k.add(box(.22, .14, .02), WHITE, { at: [0, .42, .145] }); k.add(ball(.035), '#e23b2e', { at: [-.05, .42, .155] }); k.add(ball(.035), '#2f7fc1', { at: [.05, .42, .155] });
      k.add(box(.54, .38, .38), '#c3d3db', { at: [0, .76, 0] }); k.add(box(.22, .035, .02), INK, { at: [0, .645, .195] });
      k.add(rod(.018, .018, .16), '#5b6b75', { at: [0, 1.02, 0] }); k.add(ball(.055), '#e23b2e', { at: [0, 1.12, 0] });
    },
    '学習塾': function (k, t) { // はちまきの学生が、学習机で勉強している（汗がとぶ）
      var w = Math.sin(2 * PI * t);
      k.root = new THREE.Matrix4().makeTranslation(0, 0, -.18);
      kid(k, { shirt: '#24324a', pants: '#24324a', arms: [[.25, 1.0], [.1 + .1 * w, 1.1]] });
      k.add(ball(.022), '#ffd23c', { at: [0, .5, .13] });
      k.add(new THREE.CylinderGeometry(.27, .27, .065, SG), WHITE, { at: [0, .84, 0] }); k.add(ball(.048), '#e23b2e', { at: [0, .84, .255], s: [1, 1, .5] });
      k.add(ball(.075), WHITE, { at: [-.27, .85, -.06] }); k.add(box(.2, .06, .02), WHITE, { at: [-.38, .89 + .02 * w, -.08], rot: [0, 0, -.35] }); k.add(box(.2, .06, .02), WHITE, { at: [-.37, .79 - .02 * w, -.08], rot: [0, 0, .45] });
      k.add(box(.92, .05, .42), '#e0a93a', { at: [0, .37, .42] }); [-1, 1].forEach(function (d) { k.add(box(.06, .35, .36), '#b9821f', { at: [d * .4, .175, .42] }); }); k.add(box(.74, .1, .03), '#b9821f', { at: [0, .3, .6] });
      k.add(box(.36, .015, .24), WHITE, { at: [.04, .403, .42] }); [-.06, 0, .06].forEach(function (z) { k.add(box(.26, .006, .014), '#8fa3ae', { at: [.04, .413, .42 + z] }); });
      k.add(rod(.02, .02, .22), '#f7c52b', { at: [.17 + .04 * w, .5, .32], rot: [.35, 0, -.35] });
      [['#e23b2e', 0], ['#2f7fc1', .05], ['#12936a', .1]].forEach(function (b) { k.add(box(.2, .05, .16), b[0], { at: [-.32, .42 + b[1], .42], rot: [0, b[1] * 3, 0] }); });
      k.root = null;
      [[.34, .93, 0], [.46, 1.06, .33], [.5, .86, .66]].forEach(function (v) { var u = (t + v[2]) % 1; k.add(ball(.08), '#5fc3f0', { at: [v[0] + .1 * u, v[1] + .08 * u, -.1], s: [.55 + .2 * (1 - u), .8 + .2 * (1 - u), .6], rot: [0, 0, -.7] }); });
    },
    'そろばん': function (k) { // 大きなそろばん
      kid(k, { shirt: '#d99a00', pants: '#5a3a22', arms: [[.55, .9], [.55, .9]] });
      [.54, .24].forEach(function (y) { k.add(box(.84, .05, .07), '#6b3f1f', { at: [0, y, .32] }); }); [-1, 1].forEach(function (d) { k.add(box(.05, .35, .07), '#6b3f1f', { at: [d * .4, .39, .32] }); });
      k.add(box(.78, .24, .01), '#fbf1dc', { at: [0, .39, .3] }); k.add(box(.78, .025, .05), '#6b3f1f', { at: [0, .455, .32] });
      for (var x = 0; x < 5; x++) { k.add(ball(.05), '#e23b2e', { at: [-.28 + x * .14, .492, .33], s: [1.2, .55, .8] }); k.add(ball(.05), '#c9772b', { at: [-.28 + x * .14, x % 2 ? .41 : .37, .33], s: [1.2, .6, .8] }); k.add(ball(.05), '#c9772b', { at: [-.28 + x * .14, .3, .33], s: [1.2, .6, .8] }); }
    },
    '書道': function (k) { // 大きな筆と半紙
      kid(k, { shirt: '#3b4f7d', skirt: 1, pants: '#3b4f7d', arms: [[1.5, .3], [.3, .8]], hair: '#231c1a' });
      k.add(ball(.1), '#231c1a', { at: [0, 1.03, -.04] }); k.add(box(.3, .06, .02), '#d99a00', { at: [0, .37, .185] });
      k.add(rod(.035, .035, .62), '#c08a4a', { at: [-.45, .56, .1] }); k.add(new THREE.ConeGeometry(.07, .22, 7), INK, { at: [-.45, .16, .1], rot: [PI, 0, 0] }); k.add(rod(.07, .05, .08), WHITE, { at: [-.45, .29, .1] });
      k.add(box(.3, .42, .02), WHITE, { at: [.24, .36, .3] }); // 「大」の字
      k.add(box(.2, .035, .02), INK, { at: [.24, .42, .315] }); k.add(box(.035, .16, .02), INK, { at: [.24, .45, .315] }); k.add(box(.035, .2, .02), INK, { at: [.19, .3, .315], rot: [0, 0, -.5] }); k.add(box(.035, .2, .02), INK, { at: [.29, .3, .315], rot: [0, 0, .5] });
    }
  };
  var out = {};
  Object.keys(MAKE).forEach(function (n) { var k = new Kit(); out[n] = []; for (var f = 0, m = FRAMES[n] || 1; f < m; f++) { k = new Kit(); MAKE[n](k, f / m); out[n].push(k.done()); } });
  return out;
};
