/* v28 画面层增强：深空暗角 + 极光帘幕 + 光晕散景 + 星尘闪烁 + 花体标题
   纯叠加层，不改动原有手势、控制面板、照片与音乐逻辑 */
(function () {
  if (window.__v28fx) return;
  window.__v28fx = 1;

  var MOB = /Android|iPhone|iPad|iPod|HarmonyOS|Mobile/i.test(navigator.userAgent) || (window.matchMedia && window.matchMedia('(max-width: 760px)').matches);
  var REDUCE = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 1. 样式注入 ---------- */
  var css = document.createElement('style');
  css.textContent = [
    '#spaceTint{position:fixed;inset:0;z-index:2;pointer-events:none;',
    'background:radial-gradient(ellipse 128% 100% at 50% 30%,rgba(30,58,110,0) 32%,rgba(8,14,30,.30) 66%,rgba(1,3,9,.74) 100%),',
    'radial-gradient(ellipse 76% 46% at 50% 102%,rgba(26,96,104,.20),rgba(0,0,0,0) 72%);}',
    '#fxLayer{position:fixed;inset:0;width:100%;height:100%;z-index:3;pointer-events:none;mix-blend-mode:screen;opacity:.94}',
    '#canvas-container>canvas{filter:brightness(1.03) contrast(1.05) saturate(1.08)}',
    '#title-container .title-line{font-style:italic}'
  ].join('');
  (document.head || document.documentElement).appendChild(css);

  /* ---------- 2. 图层 DOM ---------- */
  if (!document.getElementById('spaceTint')) {
    var tint = document.createElement('div');
    tint.id = 'spaceTint';
    document.body.appendChild(tint);
  }
  var cv = document.getElementById('fxLayer');
  if (!cv) {
    cv = document.createElement('canvas');
    cv.id = 'fxLayer';
    document.body.appendChild(cv);
  }
  var ctx = cv.getContext('2d');
  var DPR = Math.min(window.devicePixelRatio || 1, MOB ? 1.5 : 1.75);
  var W = 0, H = 0;

  function resize() {
    W = window.innerWidth; H = window.innerHeight;
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
    cv.style.width = W + 'px'; cv.style.height = H + 'px';
    build();
  }

  /* ---------- 3. 贴图：极光帘幕 / 光斑 / 星尘 ---------- */
  function makeCurtain(seedHue) {
    var w = 220, h = 260, c = document.createElement('canvas');
    c.width = w; c.height = h;
    var x = c.getContext('2d'), img = x.createImageData(w, h), d = img.data;
    var peaks = [], n = 4 + Math.floor(Math.random() * 3);
    for (var i = 0; i < n; i++) {
      peaks.push({
        c: Math.random() * w, wd: 9 + Math.random() * 24,
        a: 0.45 + Math.random() * 0.55,
        ph: Math.random() * 6.283, amp: 5 + Math.random() * 16,
        sp: 0.5 + Math.random() * 0.9
      });
    }
    var hue = seedHue;
    function edge(v, soft) {
      var a = Math.min(1, v / soft), b = Math.min(1, (1 - v) / soft);
      return Math.pow(Math.min(a, b), 1.4);
    }
    for (var y = 0; y < h; y++) {
      var vf = Math.pow(Math.sin(Math.PI * (y / h)), 0.85) * 0.92;
      for (var px = 0; px < w; px++) {
        var a = 0;
        for (var k = 0; k < peaks.length; k++) {
          var p = peaks[k];
          var cx = p.c + Math.sin(y / h * 6.283 * p.sp + p.ph) * p.amp;
          var dx = px - cx;
          a += p.a * Math.exp(-(dx * dx) / (2 * p.wd * p.wd));
        }
        a = Math.min(1, a * vf) * edge(px / w, 0.22);
        var idx = (y * w + px) * 4;
        d[idx] = hue[0]; d[idx + 1] = hue[1]; d[idx + 2] = hue[2];
        d[idx + 3] = a * 255;
      }
    }
    x.putImageData(img, 0, 0);
    return c;
  }

  var curA = makeCurtain([104, 255, 198]);
  var curB = makeCurtain([150, 132, 255]);
  var curC = makeCurtain([130, 210, 255]);

  function makeGlow(rgb) {
    var s = 128, c = document.createElement('canvas');
    c.width = c.height = s;
    var x = c.getContext('2d');
    var g = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    g.addColorStop(0, 'rgba(' + rgb + ',0.75)');
    g.addColorStop(0.28, 'rgba(' + rgb + ',0.30)');
    g.addColorStop(0.62, 'rgba(' + rgb + ',0.08)');
    g.addColorStop(1, 'rgba(' + rgb + ',0)');
    x.fillStyle = g; x.fillRect(0, 0, s, s);
    return c;
  }
  var glows = [makeGlow('255,222,168'), makeGlow('210,230,255'), makeGlow('150,246,222'), makeGlow('190,170,255')];

  var blooms = [], stars = [], meteors = [];

  function build() {
    blooms = []; stars = []; meteors = [];
    var nb = MOB ? 22 : 44;
    for (var i = 0; i < nb; i++) {
      blooms.push({
        x: Math.random(), y: Math.random() * 0.92,
        r: (MOB ? 46 : 70) + Math.random() * (MOB ? 90 : 190),
        g: glows[i % glows.length],
        a: 0.07 + Math.random() * 0.12,
        ph: Math.random() * 6.283,
        sp: 0.05 + Math.random() * 0.12,
        vx: (Math.random() - 0.5) * 0.006,
        vy: -0.002 - Math.random() * 0.006
      });
    }
    var ns = MOB ? 190 : 380;
    for (var j = 0; j < ns; j++) {
      stars.push({
        x: Math.random(), y: Math.random(),
        r: 0.5 + Math.random() * 1.5,
        ph: Math.random() * 6.283,
        sp: 0.6 + Math.random() * 1.8,
        a: 0.18 + Math.random() * 0.5
      });
    }
  }

  /* ---------- 4. 绘制 ---------- */
  function drawCurtain(img, t, phase, alpha, scale, xshift) {
    var w = W * scale, h = H * 0.92;
    var dx = ((t * 5 + phase) % (W + w)) - w;
    var dy = -H * 0.20 + Math.sin(t * 0.22 + phase) * H * 0.018;
    ctx.globalAlpha = alpha * (0.80 + 0.20 * Math.sin(t * 0.5 + phase));
    ctx.drawImage(img, dx + xshift, dy, w, h);
  }

  var t0 = performance.now();

  function frame(now) {
    var t = (now - t0) / 1000;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';

    // 极光帘幕（三层，缓慢横扫）
    drawCurtain(curA, t, 0, 0.19, 1.35, 0);
    drawCurtain(curB, t, 260, 0.12, 1.55, W * 0.18);
    drawCurtain(curC, t, 520, 0.09, 1.70, -W * 0.22);

    // 光晕散景
    for (var i = 0; i < blooms.length; i++) {
      var b = blooms[i];
      b.x += b.vx * 0.016; b.y += b.vy * 0.016;
      if (b.y < -0.2) { b.y = 1.15; b.x = Math.random(); }
      if (b.x < -0.2) b.x = 1.15; else if (b.x > 1.2) b.x = -0.15;
      var pulse = 0.6 + 0.4 * Math.sin(t * b.sp * 6.283 + b.ph);
      ctx.globalAlpha = b.a * pulse;
      var r = b.r * (0.94 + 0.10 * Math.sin(t * 0.4 + b.ph));
      ctx.drawImage(b.g, b.x * W - r, b.y * H - r, r * 2, r * 2);
    }

    // 星尘闪烁
    for (var j = 0; j < stars.length; j++) {
      var s = stars[j];
      var tw = 0.35 + 0.65 * Math.pow(Math.abs(Math.sin(t * s.sp + s.ph)), 1.6);
      ctx.globalAlpha = s.a * tw;
      ctx.fillStyle = '#eaf3ff';
      ctx.beginPath();
      ctx.arc(s.x * W, s.y * H, s.r, 0, 6.283);
      ctx.fill();
    }

    // 偶尔划过一颗流星
    if (!REDUCE && Math.random() < 0.0022 && meteors.length < 2) {
      meteors.push({
        x: W * (0.15 + Math.random() * 0.7), y: H * (0.05 + Math.random() * 0.3),
        vx: -(160 + Math.random() * 160), vy: 70 + Math.random() * 90, life: 1
      });
    }
    for (var m = meteors.length - 1; m >= 0; m--) {
      var mt = meteors[m];
      mt.x += mt.vx * 0.016; mt.y += mt.vy * 0.016; mt.life -= 0.012;
      if (mt.life <= 0) { meteors.splice(m, 1); continue; }
      var lg = ctx.createLinearGradient(mt.x, mt.y, mt.x - mt.vx * 0.14, mt.y - mt.vy * 0.14);
      lg.addColorStop(0, 'rgba(255,255,255,' + (0.55 * mt.life).toFixed(3) + ')');
      lg.addColorStop(1, 'rgba(180,220,255,0)');
      ctx.globalAlpha = 1; ctx.strokeStyle = lg; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(mt.x, mt.y); ctx.lineTo(mt.x - mt.vx * 0.14, mt.y - mt.vy * 0.14); ctx.stroke();
    }

    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    if (!REDUCE) raf = requestAnimationFrame(frame);
  }

  var raf = 0;
  resize();
  window.addEventListener('resize', function () { resize(); });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { cancelAnimationFrame(raf); raf = 0; }
    else if (!REDUCE && !raf) raf = requestAnimationFrame(frame);
  });
  raf = requestAnimationFrame(frame);

  /* ---------- 5. 标题花体回退（保留原字体选择功能） ---------- */
  try {
    var ct = document.getElementById('title-container');
    var FALLBACK = ',"Snell Roundhand","Apple Chancery","Brush Script MT","Segoe Script","Lucida Handwriting",cursive';
    function fixFont() {
      if (!ct) return;
      var f = ct.style.fontFamily || '';
      if (f.indexOf('Snell Roundhand') >= 0) return;
      ct.style.fontFamily = (f ? f : '') + FALLBACK;
    }
    if (ct) {
      fixFont();
      new MutationObserver(fixFont).observe(ct, { attributes: true, attributeFilter: ['style'] });
    }
  } catch (e) {}
})();
