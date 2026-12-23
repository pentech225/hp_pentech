/* 雲の始まり（試作）
 * 市の形と教室683件の位置は本物のデータ。建物・線路・お城はイメージ。
 * 触り方: 1本指（左ドラッグ）で向きと高さ / 2本指でつまんで拡大・縮小と移動 / PCはホイールで拡大、右ドラッグで移動
 * 確認用: ?z=5&x=-2&y=1.8 で拡大した所を写す / ?t=2.5 で開き具合を止める / ?mode=swim で遊びを選んだ状態にする
 */
(function () {
  'use strict';
  var Q = new URLSearchParams(location.search);
  var FIX = Q.has('t') ? parseFloat(Q.get('t')) : null;
  var CALM = window.matchMedia('(prefers-reduced-motion: reduce)').matches && FIX === null;
  var SMALL = Math.min(innerWidth, innerHeight) < 600;
  var $ = function (id) { return document.getElementById(id); };

  var GROUPS = [
    { id: 'swim', name: '水泳', color: '#1287c9', cats: ['スイミング'] },
    { id: 'sport', name: 'スポーツ', color: '#e8642c', cats: ['サッカー', '体操', 'ダンス', '武道', 'その他スポーツ'] },
    { id: 'music', name: '音楽', color: '#d13c78', cats: ['ピアノ・音楽'] },
    { id: 'english', name: '英語', color: '#7a4fc0', cats: ['英会話'] },
    { id: 'code', name: 'プログラミング', color: '#12936a', cats: ['プログラミング', 'ロボット'] },
    { id: 'study', name: '勉強', color: '#d99a00', cats: ['学習塾', 'そろばん', '書道'] }
  ];
  var STATIONS = { '武庫之荘': [34.7537, 135.3922], '塚口': [34.7528, 135.4167], '園田': [34.7587, 135.4362], '立花': [34.7386, 135.3985], 'JR尼崎': [34.7333, 135.4290], '阪神尼崎': [34.7185, 135.4174], '出屋敷': [34.7178, 135.3952] };
  var KX = 111.32 * Math.cos(34.7375 * Math.PI / 180), KY = 110.95;
  Object.keys(STATIONS).forEach(function (k) { var s = STATIONS[k]; STATIONS[k] = [(s[1] - 135.4150) * KX, (s[0] - 34.7375) * KY]; });

  var seed = 7;
  function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
  function gauss() { return Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(6.2832 * rnd()); }
  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function smooth(a, b, v) { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); }
  function pop(v) { v = clamp(v); return v === 0 ? 0 : 1 + 2.2 * Math.pow(v - 1, 3) + 1.2 * Math.pow(v - 1, 2); }

  var ring = AMA.rings[0];
  function inside(x, y) {
    var c = false;
    for (var i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      var a = ring[i], b = ring[j];
      if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c;
    }
    return c;
  }

  var renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: FIX !== null }); }
  catch (e) { document.body.classList.add('ready'); return; } // 3Dが使えない端末は文字とボタンだけ出す
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, SMALL ? 1.75 : 2));
  document.body.insertBefore(renderer.domElement, document.body.firstChild);
  var scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(38, 1, 0.1, 200);
  scene.add(camera);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xb9c7b4, 0.72));
  var sun = new THREE.DirectionalLight(0xfff1d8, 0.5); sun.position.set(-6, 9, 5); scene.add(sun);

  (function sky() {
    var c = document.createElement('canvas'); c.width = 4; c.height = 256;
    var g = c.getContext('2d'), k = g.createLinearGradient(0, 0, 0, 256);
    k.addColorStop(0, '#9fcdea'); k.addColorStop(.45, '#d5e9f5'); k.addColorStop(1, '#f1f6fa');
    g.fillStyle = k; g.fillRect(0, 0, 4, 256); scene.background = new THREE.CanvasTexture(c);
  })();

  /* ---- 街の土台 ---- */
  var shape = new THREE.Shape(ring.map(function (p) { return new THREE.Vector2(p[0], p[1]); }));
  var slab = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: .4, bevelEnabled: false }),
    [new THREE.MeshLambertMaterial({ color: 0xb4cf9c }), new THREE.MeshLambertMaterial({ color: 0xc4ae8c })]);
  slab.rotation.x = -Math.PI / 2; slab.position.y = -.4;
  var city = new THREE.Group(); city.add(slab); scene.add(city);

  /* ---- 線路と電車（イメージ） ---- */
  var LINES = [
    { st: ['武庫之荘', '塚口', '園田'], color: 0x6b2431 },
    { st: ['立花', 'JR尼崎'], color: 0x2f7fc1 },
    { st: ['出屋敷', '阪神尼崎'], color: 0xe08a1e }
  ];
  var segs = [], trains = [];
  LINES.forEach(function (l) {
    var p = l.st.map(function (n) { return STATIONS[n]; });
    function ext(a, b) { // 市の外へ出る手前まで伸ばす
      var dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy), q = b, s = .05;
      while (s < 6 && inside(b[0] + dx / n * s, b[1] + dy / n * s)) { q = [b[0] + dx / n * s, b[1] + dy / n * s]; s += .05; }
      return q;
    }
    p = [ext(p[1], p[0])].concat(p, [ext(p[p.length - 2], p[p.length - 1])]);
    var len = [0];
    for (var i = 1; i < p.length; i++) {
      var a = p[i - 1], b = p[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]);
      len.push(len[i - 1] + d); segs.push([a, b]);
      var m = new THREE.Mesh(new THREE.BoxGeometry(d + .03, .02, .05), new THREE.MeshLambertMaterial({ color: 0x8b8f8c }));
      m.position.set((a[0] + b[0]) / 2, .012, -(a[1] + b[1]) / 2); m.rotation.y = Math.atan2(b[1] - a[1], b[0] - a[0]); city.add(m);
    }
    [0, .5].forEach(function (off) {
      var cars = [0, 1, 2].map(function () {
        var c = new THREE.Mesh(new THREE.BoxGeometry(.17, .075, .06), new THREE.MeshLambertMaterial({ color: l.color })); city.add(c); return c;
      });
      trains.push({ p: p, len: len, cars: cars, off: off });
    });
  });
  function along(t, s) {
    var L = t.len[t.len.length - 1], i = 1; s = Math.max(0, Math.min(L, s));
    while (i < t.len.length - 1 && t.len[i] < s) i++;
    var a = t.p[i - 1], b = t.p[i], k = (s - t.len[i - 1]) / ((t.len[i] - t.len[i - 1]) || 1);
    return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, Math.atan2(b[1] - a[1], b[0] - a[0])];
  }
  function nearRail(x, y) {
    return segs.some(function (s) {
      var a = s[0], b = s[1], dx = b[0] - a[0], dy = b[1] - a[1], k = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy));
      return Math.hypot(x - a[0] - dx * k, y - a[1] - dy * k) < .1;
    });
  }

  /* ---- お城（イメージ。阪神尼崎の南東） ---- */
  var castle = new THREE.Group(), CX = STATIONS['阪神尼崎'][0] + .3, CY = STATIONS['阪神尼崎'][1] - .32;
  (function () {
    var wall = new THREE.MeshLambertMaterial({ color: 0xffffff }), roof = new THREE.MeshLambertMaterial({ color: 0x47535c }), stone = new THREE.MeshLambertMaterial({ color: 0xa79f90 });
    function add(g, m, y, r) { var o = new THREE.Mesh(g, m); o.position.y = y; if (r) o.rotation.y = Math.PI / 4; castle.add(o); }
    add(new THREE.CylinderGeometry(.24, .3, .12, 4), stone, .06, 1);
    [[.32, .12], [.25, .28], [.18, .43]].forEach(function (f) {
      add(new THREE.BoxGeometry(f[0], .12, f[0]), wall, f[1] + .06);
      add(new THREE.CylinderGeometry(f[0] * .55, f[0] * .84, .045, 4), roof, f[1] + .135, 1);
    });
    add(new THREE.ConeGeometry(.12, .1, 4), roof, .64, 1);
    castle.position.set(CX, 0, -CY); city.add(castle);
  })();

  /* ---- 建物（イメージ） ---- */
  var N = SMALL ? 3000 : 5200, bPos = [], bSize = [], bCol = [], st = Object.keys(STATIONS).map(function (k) { return STATIONS[k]; });
  var WALL = ['#ffffff', '#f7f1e6', '#eef1f2', '#f3e3d0', '#e6ecef', '#e9b99a', '#c9d8e0'];
  for (var n = 0, guard = 0; n < N && guard < N * 12; guard++) {
    var x, y;
    if (rnd() < .4) { var s0 = st[Math.floor(rnd() * st.length)]; x = s0[0] + gauss() * .55; y = s0[1] + gauss() * .5; }
    else { x = -4.3 + rnd() * 8.5; y = -6.8 + rnd() * 11.7; }
    if (!inside(x, y) || nearRail(x, y) || Math.hypot(x - CX, y - CY) < .36) continue;
    var near = Math.min.apply(null, st.map(function (s) { return Math.hypot(s[0] - x, s[1] - y); }));
    var port = y < -3.4, h = .05 + rnd() * .09 + (near < .7 ? Math.pow(rnd(), 3) * .5 * (1 - near / .8) : 0);
    bPos.push(x, -y, rnd());
    bSize.push(port ? .12 + rnd() * .16 : .05 + rnd() * .07, port ? .05 + rnd() * .07 : h, port ? .1 + rnd() * .1 : .05 + rnd() * .06);
    var c0 = new THREE.Color(WALL[Math.floor(rnd() * WALL.length)]); bCol.push(c0.r, c0.g, c0.b); n++;
  }
  var box = new THREE.BoxGeometry(1, 1, 1); box.translate(0, .5, 0);
  var bg = new THREE.InstancedBufferGeometry(); bg.index = box.index; bg.attributes.position = box.attributes.position; bg.attributes.normal = box.attributes.normal;
  bg.setAttribute('aPos', new THREE.InstancedBufferAttribute(new Float32Array(bPos), 3));
  bg.setAttribute('aSize', new THREE.InstancedBufferAttribute(new Float32Array(bSize), 3));
  bg.setAttribute('aCol', new THREE.InstancedBufferAttribute(new Float32Array(bCol), 3));
  bg.instanceCount = n;
  var U = { uT: { value: 0 }, uGrow: { value: 0 }, uMusic: { value: 0 }, uHide: { value: 0 }, uCode: { value: 0 }, uLow: { value: 1 }, uHit: { value: new THREE.Vector3(0, 0, 99) } };
  var builds = new THREE.Mesh(bg, new THREE.ShaderMaterial({
    uniforms: U,
    vertexShader: [
      'attribute vec3 aPos,aSize,aCol; uniform float uT,uGrow,uMusic,uCode,uHide,uLow; uniform vec3 uHit; varying vec3 vC;',
      'void main(){ float r=length(aPos.xy);',
      ' float g=clamp(uGrow*1.7-r*.1-aPos.z*.15,0.,1.); g=(1.-pow(1.-g,3.))*(1.-uHide);',
      ' float h=aSize.y;',
      ' float eq=.08+.55*pow(abs(sin(uT*3.2+floor(aPos.x*1.8)*1.7)*sin(uT*1.9+floor(aPos.x*1.8)*2.9)),1.2)*(.6+.4*aPos.z);',
      ' h=mix(h,eq,uMusic);',
      ' float w=fract(uT*.28)*13.-7.; float band=1.-smoothstep(0.,.9,abs(aPos.y-w));',
      ' h=mix(h,(floor(aPos.z*4.)+1.)*.07+band*.3,uCode);',
      ' float d=distance(aPos.xy,uHit.xy); h+=.35*exp(-pow((d-uHit.z*3.)*2.2,2.))*exp(-uHit.z*1.6);',
      ' vec3 p=position*vec3(aSize.x,h*g*uLow,aSize.z)+vec3(aPos.x,0.,aPos.y);',
      ' float l=.8+.2*normal.y+.1*normal.z-.09*normal.x;',
      ' vec3 c=mix(aCol,mix(vec3(.72,.9,.82),vec3(.07,.58,.42),band),uCode*.9);',
      ' c=mix(c,mix(vec3(1.,.86,.91),vec3(.82,.24,.47),clamp(h*1.6,0.,1.)),uMusic*.85);',
      ' vC=c*l*(.86+.14*position.y);',
      ' gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); if(g<=0.) gl_Position=vec4(2.,2.,2.,1.); }'
    ].join('\n'),
    fragmentShader: 'varying vec3 vC; void main(){ gl_FragColor=vec4(vC,1.); }'
  }));
  builds.frustumCulled = false; city.add(builds);

  /* ---- 教室683件の目印（位置は本物） ---- */
  var catG = {}; GROUPS.forEach(function (g, i) { g.cats.forEach(function (c) { catG[c] = i; }); });
  var S = AMA.schools.map(function (s) { return { x: s[0], y: s[1], cat: s[2], name: s[3], area: s[4], g: catG[s[2]], d: rnd(), k: 1 }; });
  var pinGeo = new THREE.OctahedronGeometry(.062, 0); pinGeo.scale(1, 1.5, 1);
  var pins = new THREE.InstancedMesh(pinGeo, new THREE.MeshLambertMaterial({ emissive: 0x222222 }), S.length);
  S.forEach(function (s, i) { pins.setColorAt(i, new THREE.Color(GROUPS[s.g].color)); });
  pins.frustumCulled = false; city.add(pins);
  var M = new THREE.Matrix4(), P = new THREE.Vector3(), E = new THREE.Quaternion(), V = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);

  /* ---- 雲 ---- */
  function cloudTex() {
    var z = 256, c = document.createElement('canvas'); c.width = c.height = z;
    var g = c.getContext('2d'), im = g.createImageData(z, z), tb = []; for (var i = 0; i < 4096; i++) tb.push(rnd());
    function vn(x, y) {
      var a = Math.floor(x), b = Math.floor(y), u = x - a, v = y - b; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
      function h(i, j) { return tb[((i & 63) + (j & 63) * 64)]; }
      return (h(a, b) * (1 - u) + h(a + 1, b) * u) * (1 - v) + (h(a, b + 1) * (1 - u) + h(a + 1, b + 1) * u) * v;
    }
    function f(x, y) { var s = 0, k = .5; for (var o = 0; o < 5; o++) { s += k * vn(x, y); x *= 2.03; y *= 2.03; k *= .5; } return s; }
    for (var y = 0; y < z; y++) for (var x = 0; x < z; x++) {
      var dx = (x / z - .5) * 2, dy = (y / z - .5) * 2, r = Math.sqrt(dx * dx + dy * dy), q = f(x / 40, y / 40);
      var a = clamp((1 - r) * 1.7 + (q - .5) * 1.9 - .22); a = a * a * (3 - 2 * a) * smooth(1, .75, r);
      var lit = clamp(.62 + (f(x / 40 + .25, y / 40 + .3) - q) * -1.8 - dy * .3), o = (y * z + x) * 4;
      im.data[o] = 206 + 49 * lit; im.data[o + 1] = 221 + 34 * lit; im.data[o + 2] = 235 + 20 * lit; im.data[o + 3] = a * 255;
    }
    g.putImageData(im, 0, 0); return new THREE.CanvasTexture(c);
  }
  var tex = cloudTex(), quad = new THREE.PlaneGeometry(1, 1);
  var FRAG = 'uniform sampler2D map; varying vec2 vUv; varying float vA; void main(){ vec4 c=texture2D(map,vUv); gl_FragColor=vec4(c.rgb,c.a*vA); if(gl_FragColor.a<.004) discard; }';
  function cloudMesh(list, vert, uni, front) {
    var g = new THREE.InstancedBufferGeometry(); g.index = quad.index; g.attributes.position = quad.attributes.position; g.attributes.uv = quad.attributes.uv;
    g.setAttribute('aP', new THREE.InstancedBufferAttribute(new Float32Array([].concat.apply([], list.map(function (c) { return c.slice(0, 3); }))), 3));
    g.setAttribute('aQ', new THREE.InstancedBufferAttribute(new Float32Array([].concat.apply([], list.map(function (c) { return c.slice(3, 6); }))), 3));
    g.instanceCount = list.length; uni.map = { value: tex };
    var m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: uni, vertexShader: vert, fragmentShader: FRAG, transparent: true, depthWrite: false, depthTest: !front }));
    m.frustumCulled = false; m.renderOrder = front ? 50 : 5; return m;
  }
  // 目の前の雲：真ん中から外へ押し開かれる
  var F = { uOpen: { value: 0 }, uAsp: { value: 1 }, uT: U.uT }, fl = [], FN = SMALL ? 90 : 130;
  for (var i = 0; i < FN; i++) { var z = 14 - 11 * i / FN; fl.push([(rnd() * 2 - 1) * 1.15, (rnd() * 2 - 1) * 1.15, z, .75 + rnd() * .6, rnd() * 6.28, rnd()]); }
  camera.add(cloudMesh(fl, [
    'attribute vec3 aP,aQ; uniform float uOpen,uAsp,uT; varying vec2 vUv; varying float vA;',
    'void main(){ vUv=uv; float d=aP.z, hh=d*.3443; vec2 b=aP.xy; float r=length(b);',
    ' float k=clamp(uOpen*2.25-r*.72-aQ.z*.12,0.,1.); float e=k*k*(3.-2.*k);',
    ' vec2 dir=normalize(b+vec2(.001)); b+=dir*e*(1.3+aQ.z*.6); b.x+=sin(uT*.15+aQ.y)*.05;',
    ' float s=hh*2.*aQ.x*(1.+e*.7)*max(.66,uAsp*.72); float a=aQ.y+uT*.02*(aQ.z-.5)+e*.5*(aQ.z-.5);',
    ' vec2 q=mat2(cos(a),sin(a),-sin(a),cos(a))*position.xy*s;',
    ' vA=1.-smoothstep(.45,1.,k); gl_Position=projectionMatrix*vec4(b.x*hh*uAsp+q.x,b.y*hh+q.y,-d*(1.-e*.35),1.); }'
  ].join('\n'), F, true));
  var veil = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshBasicMaterial({ color: 0xeaf2f8, transparent: true, depthTest: false, depthWrite: false }));
  veil.position.z = -16; veil.renderOrder = 49; camera.add(veil);
  // 街のまわりの雲海
  var wl = [];
  for (i = 0; i < 300 && wl.length < (SMALL ? 110 : 190); i++) {
    var a = rnd() * 6.283, rr = 1.12 + Math.pow(rnd(), 1.4) * 1.9, wx = Math.cos(a) * 4.6 * rr, wy = Math.sin(a) * 6.2 * rr - .9;
    if (inside(wx, wy)) continue;
    wl.push([wx, -.95 - rnd() * .7, -wy, 2 + rnd() * 2.8, rnd() * 6.28, rnd()]);
  }
  wl.sort(function (a, b) { return a[2] - b[2]; });
  scene.add(cloudMesh(wl, [
    'attribute vec3 aP,aQ; uniform float uT; varying vec2 vUv; varying float vA;',
    'void main(){ vUv=uv; vA=.88; vec4 m=viewMatrix*vec4(aP+vec3(sin(uT*.08+aQ.y)*.35,0.,0.),1.); float a=(aQ.z-.5)*.7;',
    ' m.xy+=mat2(cos(a),sin(a),-sin(a),cos(a))*position.xy*aQ.x*vec2(1.25,.8); gl_Position=projectionMatrix*m; }'
  ].join('\n'), { uT: U.uT }, false));

  /* ---- ジャンルごとの遊び ---- */
  function lam(c, o) { return new THREE.MeshLambertMaterial(Object.assign({ color: c }, o || {})); }
  var acts = {}, amt = {};
  // 水泳：建物が引っこみ、街の形のプールになる（建物が水に沈む絵は水害に見えるので出さない）
  acts.swim = (function () {
    var g = new THREE.Group(), WU = { uT: U.uT, uA: { value: 0 } }, ropes = new THREE.Group(); g.add(ropes);
    var wg = new THREE.ShapeGeometry(shape), pool = new THREE.Mesh(wg, new THREE.ShaderMaterial({
      uniforms: WU, transparent: true, depthWrite: false,
      vertexShader: 'varying vec2 p; void main(){ p=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'varying vec2 p; uniform float uT,uA; void main(){ vec2 q=p*3.; for(int i=0;i<3;i++){ q+=.55*sin(q.yx*1.35+uT*vec2(.9,.7)+float(i)*1.7);} float c=pow(1.-abs(sin(q.x)*.5+cos(q.y)*.5),7.); gl_FragColor=vec4(mix(vec3(.13,.62,.84),vec3(.93,1.,1.),c*.6),uA); }'
    }));
    pool.rotation.x = -Math.PI / 2; pool.renderOrder = 2; g.add(pool);
    // コースロープ：市の形の中だけに浮きを並べる
    var fl2 = [];
    [3.95, 2.42, .87, -.68, -2.23].forEach(function (y) { for (var x = -4.2; x < 4.2; x += .11) if (inside(x - .1, y) && inside(x + .1, y)) fl2.push([x, y]); });
    var fm = new THREE.InstancedMesh(new THREE.SphereGeometry(.042, 8, 6), lam(0xffffff), fl2.length), fx = new THREE.Matrix4();
    fl2.forEach(function (f, i) { fx.makeTranslation(f[0], .06, -f[1]); fm.setMatrixAt(i, fx); fm.setColorAt(i, new THREE.Color(Math.floor((f[0] + 9) / .44) % 2 ? '#e23b2e' : '#ffffff')); });
    fm.frustumCulled = false; ropes.add(fm);
    var sw = ['#e8642c', '#ffd23c', '#d13c78', '#ffffff', '#12936a'].map(function (col, i) {
      var k = new THREE.Group(), skin = lam(0xf2c39b);
      var hd = new THREE.Mesh(new THREE.SphereGeometry(.15, 16, 12), skin); k.add(hd);
      var cap = new THREE.Mesh(new THREE.SphereGeometry(.16, 16, 8, 0, 6.3, 0, 1.45), lam(col)); cap.rotation.z = .35; k.add(cap);
      var bd = new THREE.Mesh(new THREE.SphereGeometry(.15, 14, 10), skin); bd.scale.set(2, .7, 1); bd.position.set(-.36, -.05, 0); k.add(bd);
      var arms = [-1, 1].map(function (sd) {
        var pv = new THREE.Group(), ar = new THREE.Mesh(new THREE.CylinderGeometry(.045, .05, .38, 8), skin); ar.position.y = .19; pv.add(ar); pv.position.set(-.2, 0, sd * .17); k.add(pv); return pv;
      });
      var foam = new THREE.Mesh(new THREE.SphereGeometry(.12, 10, 8), lam(0xffffff)); foam.position.x = -.78; k.add(foam);
      g.add(k); return { k: k, arms: arms, foam: foam, y: 3.2 - i * 1.55, v: .55 + i * .07, o: i * 1.9 };
    });
    g.userData.tick = function (t, a) {
      pool.position.y = .03; WU.uA.value = smooth(.45, 1, a); ropes.visible = a > .6;
      sw.forEach(function (s, i) {
        var q = (t * s.v + s.o) % 5.2, back = q > 2.6, x = back ? 3.9 - q : q - 1.3, f = back ? -1 : 1;
        s.k.position.set(x * 1.1, pool.position.y + .04 + .03 * Math.sin(t * 5 + i), -s.y); s.k.rotation.y = back ? Math.PI : 0; s.k.scale.setScalar(a * 1.15 + .001);
        s.arms[0].rotation.z = -t * 6; s.arms[1].rotation.z = -t * 6 + Math.PI; s.foam.scale.setScalar(.7 + .5 * Math.abs(Math.sin(t * 14 + f)));
      });
    };
    return g;
  })();
  // スポーツ：大きなボールが街を弾み、着地で建物が波打つ
  acts.sport = (function () {
    var g = new THREE.Group(), R = .5, ball = new THREE.Mesh(new THREE.IcosahedronGeometry(R, 3), lam(0xffffff)); g.add(ball);
    var ico = new THREE.IcosahedronGeometry(1, 0).attributes.position, seen = {};
    for (var i = 0; i < ico.count; i++) {
      var v = new THREE.Vector3().fromBufferAttribute(ico, i).normalize(), key = v.toArray().map(function (n) { return n.toFixed(2); }).join();
      if (seen[key]) continue; seen[key] = 1;
      var d = new THREE.Mesh(new THREE.CircleGeometry(.17, 5), lam(0x1d2b33)); d.position.copy(v).multiplyScalar(R * 1.006); d.lookAt(v.clone().multiplyScalar(3)); ball.add(d);
    }
    var sh = new THREE.Mesh(new THREE.CircleGeometry(.45, 28), new THREE.MeshBasicMaterial({ color: 0x17303f, transparent: true, opacity: .25, depthWrite: false })); sh.rotation.x = -Math.PI / 2; g.add(sh);
    var pt = [[-1.7, 1.9], [-.2, 1.6], [1.3, 2.3], [.9, .4], [.1, -1.2], [-1.4, -1.9], [-1.2, 0]], T = 1.15;
    g.userData.tick = function (t, a) {
      var q = t / T, i = Math.floor(q), f = q - i, A = pt[i % pt.length], B = pt[(i + 1) % pt.length], x = A[0] + (B[0] - A[0]) * f, y = A[1] + (B[1] - A[1]) * f;
      var sq = f < .08 || f > .94 ? .82 : 1;
      ball.position.set(x, R * sq + .06 + 4 * f * (1 - f) * 1.7, -y); ball.rotation.set(t * 2.4, 0, -t * 2); ball.scale.setScalar(a * sq + .001);
      sh.position.set(x, .2, -y); sh.scale.setScalar((1 - 2 * f * (1 - f)) * a + .001);
      U.uHit.value.set(A[0], -A[1], a > .5 ? f * T : 99);
    };
    return g;
  })();
  // 英語：紙飛行機が街を回る
  acts.english = (function () {
    var g = new THREE.Group(), geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute([.5, 0, 0, -.35, .06, -.34, -.35, .06, -.04, .5, 0, 0, -.35, .06, .04, -.35, .06, .34, .5, 0, 0, -.35, .06, -.04, -.35, -.16, 0, .5, 0, 0, -.35, -.16, 0, -.35, .06, .04], 3)); geo.computeVertexNormals();
    var ps = [0, 1, 2, 3, 4, 5, 6].map(function (i) { var m = new THREE.Mesh(geo, lam(i % 2 ? 0xffffff : 0xb79be6, { side: THREE.DoubleSide, emissive: 0x333333 })); g.add(m); return m; });
    g.userData.tick = function (t, a) {
      ps.forEach(function (m, i) {
        var w = t * (.42 + i * .03) + i * .9, rx = 1.5 + (i % 3) * .6, ry = 2 + (i % 4) * .6;
        m.position.set(Math.cos(w) * rx, .9 + .16 * i + .15 * Math.sin(t * 1.3 + i), -Math.sin(w) * ry + .3);
        m.rotation.set(-.35, Math.atan2(Math.cos(w) * ry, -Math.sin(w) * rx), 0, 'YXZ'); m.scale.setScalar(a * 1.25 + .001);
      });
    };
    return g;
  })();
  // 勉強：大きな鉛筆が街に花丸を描く
  acts.study = (function () {
    var g = new THREE.Group(), pts = [], k;
    for (k = 0; k <= 110; k++) { var a1 = k / 110 * 6.283 * 2.25, r1 = .15 + 1.15 * k / 110; pts.push(new THREE.Vector3(Math.cos(a1) * r1, 0, -Math.sin(a1) * r1)); }
    for (k = 1; k <= 160; k++) { var a2 = 6.283 * 2.25 + k / 160 * 6.283, r2 = 1.36 + .5 * Math.abs(Math.sin((k / 160) * Math.PI * 7)); pts.push(new THREE.Vector3(Math.cos(a2) * r2, 0, -Math.sin(a2) * r2)); }
    var cv = new THREE.CatmullRomCurve3(pts), tb = new THREE.TubeGeometry(cv, 520, .055, 6), tm = new THREE.Mesh(tb, new THREE.MeshBasicMaterial({ color: 0xe23b2e })); g.add(tm);
    var pen = new THREE.Group(), body = new THREE.Mesh(new THREE.CylinderGeometry(.12, .12, 1.3, 6), lam(0xf2b705)); body.position.y = 1; pen.add(body);
    var wood = new THREE.Mesh(new THREE.ConeGeometry(.12, .3, 6), lam(0xf0d3a6)); wood.rotation.x = Math.PI; wood.position.y = .2; pen.add(wood);
    var tip = new THREE.Mesh(new THREE.ConeGeometry(.05, .12, 6), lam(0xe23b2e)); tip.rotation.x = Math.PI; tip.position.y = .07; pen.add(tip);
    var er = new THREE.Mesh(new THREE.CylinderGeometry(.12, .12, .16, 12), lam(0xe58a9c)); er.position.y = 1.72; pen.add(er);
    pen.rotation.set(.25, 0, -.45); g.add(pen); g.position.set(.1, .55, -.9); g.scale.setScalar(1.25);
    g.userData.tick = function (t, a) {
      var q = clamp((t % 7) / 4.6), e = q; tb.setDrawRange(0, Math.floor(e * 520) * 36);
      pen.position.copy(cv.getPointAt(Math.min(.9999, e))); pen.scale.setScalar(a + .001); tm.visible = a > .3;
    };
    return g;
  })();
  Object.keys(acts).forEach(function (k) { acts[k].visible = false; city.add(acts[k]); });
  GROUPS.forEach(function (g) { amt[g.id] = 0; });

  /* ---- 文字とボタン ---- */
  var mode = GROUPS.some(function (g) { return g.id === Q.get('mode'); }) ? Q.get('mode') : null, modeT = 0;
  $('chips').innerHTML = GROUPS.map(function (g) { return '<button type="button" data-id="' + g.id + '" aria-pressed="' + (g.id === mode) + '"><i style="background:' + g.color + '"></i>' + g.name + '</button>'; }).join('');
  $('vcat').innerHTML = GROUPS.map(function (g) { return '<option>' + g.name + '</option>'; }).join('');
  $('chips').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    mode = mode === b.dataset.id ? null : b.dataset.id; modeT = now; hideTip();
    $('chips').querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x.dataset.id === mode); });
  });
  var labels = Object.keys(STATIONS).map(function (k) { var d = document.createElement('div'); d.className = 'st'; d.textContent = k; $('labels').appendChild(d); return { el: d, p: new THREE.Vector3(STATIONS[k][0], .5, -STATIONS[k][1]) }; });
  function place(el, p, dy) {
    V.copy(p).project(camera);
    if (V.z > 1 || Math.abs(V.x) > 1.02 || Math.abs(V.y) > 1.02) { el.style.visibility = 'hidden'; return; }
    el.style.visibility = '';
    var x = (V.x + 1) / 2 * innerWidth, y = (1 - V.y) / 2 * innerHeight + (dy || 0), w = el.offsetWidth / 2;
    x = Math.max(w + 6, Math.min(innerWidth - w - 6, x));
    el.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) translate(-50%,-100%)';
  }

  /* 声：書いた人の文だけを出す（見本の口コミは作らない） */
  var voices = [];
  $('write').onclick = function () { $('dlg').showModal(); };
  $('vclose').onclick = function () { $('dlg').close(); };
  $('vsend').addEventListener('click', function () {
    var gi = $('vcat').selectedIndex, txt = $('vtext').value.trim(); if (!txt) return $('vtext').focus();
    $('dlg').close();
    var el = document.createElement('div'); el.className = 'voice'; el.textContent = txt;
    var sm = document.createElement('small'); sm.textContent = GROUPS[gi].name + '・' + $('vage').value; el.appendChild(sm); $('voices').appendChild(el);
    var bl = new THREE.Mesh(new THREE.SphereGeometry(.17, 18, 14), lam(GROUPS[gi].color)); bl.scale.y = 1.2; city.add(bl);
    var spot = [[-1.3, 1.6], [1.4, 1.2], [-.2, -.6], [1, -2], [-1.2, -1.8]][voices.length % 5];
    voices.push({ el: el, b: bl, x: spot[0], y: spot[1], t: now }); $('vtext').value = '';
    if (voices.length > 5) { var o = voices.shift(); o.el.remove(); city.remove(o.b); }
  });

  /* ---- 触る：回す・傾ける・拡大する・動かす・目印を押すと教室名 ---- */
  var ZMAX = 14, yaw = 0, yawTo = 0, tilt = 0, tiltTo = 0, zoom = 1, zoomTo = 1, dx = 0, dz = 0, dxTo = 0, dzTo = 0;
  var drag = null, tipS = null, cv = renderer.domElement, fingers = {}, pair = null, zoomAt = -1e9;
  if (Q.has('z')) { zoom = zoomTo = parseFloat(Q.get('z')); dx = dxTo = parseFloat(Q.get('x') || 0); dz = dzTo = -parseFloat(Q.get('y') || 0) - (innerWidth < innerHeight ? 1.1 : 1.75); }
  function hideTip() { tipS = null; $('tip').hidden = true; }
  function setCam(w, el, dist, x, z) {
    camera.position.set(x + Math.sin(w) * Math.cos(el) * dist, Math.sin(el) * dist, z + Math.cos(w) * Math.cos(el) * dist); camera.lookAt(x, 0, z); camera.updateMatrixWorld();
  }
  function elev(v) { return Math.max(.4, Math.min(1.45, v)); }
  // 画面の点の下にある地面の場所（動かし終わった時のカメラで計算する）
  function ground(px, py) {
    setCam(yawTo + Math.sin(now * .12) * .05 / zoomTo, elev(EL + tiltTo), D / zoomTo, dxTo, LZ + dzTo);
    V.set(px / innerWidth * 2 - 1, 1 - py / innerHeight * 2, .5).unproject(camera).sub(camera.position);
    if (V.y > -1e-4) return null;
    var k = -camera.position.y / V.y; return [camera.position.x + V.x * k, camera.position.z + V.z * k];
  }
  // 指の下の場所がずれないように、拡大と移動を一度にする
  function grab(x0, y0, x1, y1, k) {
    var a = ground(x0, y0); zoomTo = Math.max(1, Math.min(ZMAX, zoomTo * k)); var b = ground(x1, y1);
    if (a && b) { dxTo += a[0] - b[0]; dzTo += a[1] - b[1]; }
    var f = 1 - 1 / zoomTo; // 引いた時は街の全体に戻る
    dxTo = Math.max(-4.6 * f, Math.min(4.6 * f, dxTo)); dzTo = Math.max((-5.2 - LZ) * f, Math.min((7 - LZ) * f, dzTo));
    zoomAt = performance.now();
  }
  function pairNow() { var k = Object.keys(fingers), a = fingers[k[0]], b = fingers[k[1]]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)) }; }
  function release(e) { delete fingers[e.pointerId]; pair = null; }
  cv.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  cv.addEventListener('pointerdown', function (e) {
    try { cv.setPointerCapture(e.pointerId); } catch (x) { /* 確認用の合成イベントでは取れない */ }
    fingers[e.pointerId] = { x: e.clientX, y: e.clientY };
    var many = Object.keys(fingers).length; if (clock < 3) skip = true;
    if (many === 1) drag = { x: e.clientX, y: e.clientY, px: e.clientX, py: e.clientY, mv: 0, pan: e.button === 2 || e.shiftKey };
    else { drag = null; pair = many === 2 ? pairNow() : null; }
  });
  addEventListener('pointermove', function (e) {
    var f = fingers[e.pointerId]; if (!f) return; f.x = e.clientX; f.y = e.clientY;
    if (pair) { var q = pairNow(); if (clock >= END) grab(pair.x, pair.y, q.x, q.y, q.d / pair.d); pair = q; return; }
    if (!drag) return;
    drag.mv = Math.max(drag.mv, Math.hypot(e.clientX - drag.x, e.clientY - drag.y));
    if (drag.pan) { if (clock >= END) grab(drag.px, drag.py, e.clientX, e.clientY, 1); }
    else { yawTo -= (e.clientX - drag.px) * .005; tiltTo = elev(EL + tiltTo + (e.clientY - drag.py) * .004) - EL; }
    drag.px = e.clientX; drag.py = e.clientY;
  });
  addEventListener('pointercancel', function (e) { release(e); drag = null; });
  cv.addEventListener('wheel', function (e) {
    // いちばん引いた所でさらに下へ回したら、ページの下へ進めるようにする
    if (e.deltaY > 0 && zoomTo <= 1 && !e.ctrlKey && performance.now() - zoomAt > 500) return;
    e.preventDefault(); if (zoomTo <= 1 && e.deltaY > 0) { zoomAt = performance.now(); return; }
    if (clock < END) return;
    var v = e.deltaY * (e.deltaMode === 1 ? 33 : 1);
    grab(e.clientX, e.clientY, e.clientX, e.clientY, Math.exp(-Math.max(-160, Math.min(160, v)) * (e.ctrlKey ? .01 : .0022)));
  }, { passive: false });
  [['zin', 1.7], ['zout', 1 / 1.7]].forEach(function (b) { $(b[0]).onclick = function () { if (clock >= END) grab(innerWidth / 2, innerHeight / 2, innerWidth / 2, innerHeight / 2, b[1]); }; });

  /* 近づくと、教室の名前が1軒ずつ出る */
  var names = [], nameTick = 0;
  for (i = 0; i < (SMALL ? 9 : 18); i++) { var nd = document.createElement('div'); nd.className = 'nm'; nd.hidden = true; $('labels').appendChild(nd); names.push({ el: nd, s: null }); }
  function pickNames() {
    var got = [], box = [], cx = innerWidth / 2, cy = innerHeight / 2;
    if (zoom > 3.2) {
      S.map(function (s) { V.set(s.x, s.top, -s.y).project(camera); return { s: s, x: (V.x + 1) * cx, y: (1 - V.y) * cy, z: V.z }; })
        .filter(function (c) { return c.z < 1 && c.x > 40 && c.x < innerWidth - 40 && c.y > 110 && c.y < innerHeight - 150 && (!mode || GROUPS[c.s.g].id === mode) && c.s !== tipS; })
        .sort(function (a, b) { return Math.hypot(a.x - cx, a.y - cy) - Math.hypot(b.x - cx, b.y - cy); })
        .forEach(function (c) {
          var w = Math.min(170, c.s.name.length * 12 + 14) / 2 + 4;
          if (got.length >= names.length || box.some(function (o) { return Math.abs(o.x - c.x) < o.w + w && Math.abs(o.y - c.y) < 26; })) return;
          box.push({ x: c.x, y: c.y, w: w }); got.push(c.s);
        });
    }
    names.forEach(function (n) { if (n.s && got.indexOf(n.s) < 0) { n.s = null; n.el.hidden = true; } });
    got.forEach(function (s) {
      if (names.some(function (n) { return n.s === s; })) return;
      var n = names.filter(function (m) { return !m.s; })[0]; n.s = s; n.el.textContent = s.name; n.el.hidden = false;
    });
  }
  addEventListener('pointerup', function (e) {
    var d = drag; release(e); drag = null; if (!d || d.pan || d.mv > 8 || clock < END) return;
    var best = 26, hit = null;
    S.forEach(function (s) {
      if (mode && GROUPS[s.g].id !== mode) return;
      V.set(s.x, s.top || .3, -s.y).project(camera);
      var r = Math.hypot((V.x + 1) / 2 * innerWidth - e.clientX, (1 - V.y) / 2 * innerHeight - e.clientY); if (r < best) { best = r; hit = s; }
    });
    if (!hit) return hideTip();
    tipS = hit; $('tip').textContent = hit.name; var sm = document.createElement('small'); sm.textContent = hit.cat + '・' + hit.area; $('tip').appendChild(sm); $('tip').hidden = false;
  });

  /* ---- 時間 ---- */
  var END = 5.4, clock = CALM ? END : 0, now = 0, last = 0, skip = false, D = 14, EL = .6, LZ = 0;
  $('again').onclick = function () { clock = 0; skip = false; yawTo = tiltTo = dxTo = dzTo = 0; zoomTo = 1; mode = null; hideTip(); $('chips').querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', false); }); };
  function size() {
    var w = innerWidth, h = innerHeight, asp = w / h; renderer.setSize(w, h); camera.aspect = asp; camera.updateProjectionMatrix(); F.uAsp.value = asp;
    if (asp < 1) { EL = .98; D = Math.max(17.5, 5.1 / (.3443 * asp)); LZ = 1.1; } else { EL = .7; D = 16.6; LZ = 1.75; }
  }
  addEventListener('resize', function () { size(); draw(0); }); size();

  function draw(dt) {
    var t = clock, i;
    U.uT.value = now;
    var open = smooth(.6, 4.1, t); F.uOpen.value = open; veil.material.opacity = 1 - smooth(.9, 2.3, t); veil.visible = open < 1;
    camera.children[0].visible = open < 1;
    U.uGrow.value = clamp((t - 1.9) / 2.3); castle.scale.setScalar(pop((t - 3) / .8) * 1.25 + .001);
    // 真上の高い所から、斜めに見わたす位置へ降りる
    var q0 = Math.min(1, dt * 9);
    yaw += (yawTo - yaw) * q0; tilt += (tiltTo - tilt) * q0; zoom += (zoomTo - zoom) * q0; dx += (dxTo - dx) * q0; dz += (dzTo - dz) * q0;
    var c = smooth(.5, 4.9, t), el = 1.45 + (elev(EL + tilt) - 1.45) * c, dist = D * (1.75 - .75 * c) / zoom;
    setCam(yaw + (1 - c) * -.55 + Math.sin(now * .12) * .05 * c / zoom, el, dist, dx * c, (LZ + dz) * c);
    var near = Math.pow(zoom, -.62), lift = .3 * (.4 + .6 / zoom);
    U.uLow.value = 1 - .62 * smooth(2, 6, zoom); // 近づいたら建物を低くして、目印が隠れないようにする
    document.body.classList.toggle('close', zoom > 2);

    GROUPS.forEach(function (g) {
      var to = g.id === mode && t >= END - .6 ? 1 : 0; amt[g.id] = FIX !== null ? to : amt[g.id] + (to - amt[g.id]) * Math.min(1, dt * 4.5);
      if (acts[g.id]) { acts[g.id].visible = amt[g.id] > .01; if (acts[g.id].visible) acts[g.id].userData.tick(now - modeT, amt[g.id]); }
    });
    if (amt.sport < .01) U.uHit.value.z = 99;
    U.uHide.value = smooth(0, .55, amt.swim); castle.scale.multiplyScalar(1 - U.uHide.value * .999); U.uMusic.value = amt.music; U.uCode.value = amt.code;

    for (i = 0; i < S.length; i++) {
      var s = S[i], on = !mode || GROUPS[s.g].id === mode, k = pop((t - 3.3 - s.d * 1.1) / .6);
      s.k = FIX !== null ? (on ? 1 : 0) : s.k + ((on ? 1 : 0) - s.k) * Math.min(1, dt * 6);
      var z = k * s.k * (mode && on ? 1.75 : 1); z *= near; s.top = lift + ((mode && on ? .14 : 0) + .03 * Math.sin(now * 2 + s.d * 40)) * near;
      P.set(s.x, s.top, -s.y); E.setFromAxisAngle(UP, now + s.d * 6); V.set(z + .0001, z + .0001, z + .0001); M.compose(P, E, V); pins.setMatrixAt(i, M);
    }
    pins.instanceMatrix.needsUpdate = true;

    trains.forEach(function (r) {
      var L = r.len[r.len.length - 1] - .5, q = (now * .05 + r.off) % 1 * 2, a = q > 1 ? 2 - q : q; a = a * a * (3 - 2 * a);
      r.cars.forEach(function (o, j) { var p = along(r, .06 + a * L + j * .18); o.position.set(p[0], .06, -p[1]); o.rotation.y = p[2]; o.visible = t > 3 && amt.swim < .3; });
    });
    var done = t >= END - .9; document.body.classList.toggle('ready', done);
    if (done) labels.forEach(function (l) { place(l.el, l.p); });
    if (done && (nameTick++ % 8 === 0 || FIX !== null)) pickNames();
    names.forEach(function (n) { if (n.s) place(n.el, P.set(n.s.x, n.s.top, -n.s.y), -10); });
    if (tipS) place($('tip'), P.set(tipS.x, tipS.top, -tipS.y), -14);
    voices.forEach(function (v) { var u = smooth(0, 2.2, now - v.t), h = .2 + u * 1.2 + .05 * Math.sin(now * 1.4 + v.x); v.b.position.set(v.x, h, -v.y); v.el.hidden = !done; v.el.style.opacity = u; place(v.el, P.set(v.x, h, -v.y), -22); });
    renderer.render(scene, camera);
  }

  if (FIX !== null) { clock = FIX; now = Q.has('n') ? parseFloat(Q.get('n')) : 3; draw(0); setTimeout(function () { draw(0); }, 500); return; }
  var seen = true; // 画面の外にある間は描かない（電池と重さのため）
  if (window.IntersectionObserver) new IntersectionObserver(function (e) { seen = e[e.length - 1].isIntersecting; }).observe(cv);
  (function loop(ms) {
    requestAnimationFrame(loop); if (!seen) { last = ms; return; }
    var dt = Math.min(.05, (ms - last) / 1000 || 0); last = ms; now += dt; clock += dt * (skip && clock < END ? 3 : 1); draw(dt);
  })(0);
})();
