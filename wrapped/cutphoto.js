/* 연말 STACK: 배경 사진과 컷아웃 (제이에스, 2026-12-28)
   배경 사진 → 쌓이는 코스 → 잘라낸 사람 → 글자 순서로 겹침. 사진은 서버로 보내지 않음.
   인물 인식은 메인 데일리의 컷아웃과 같은 도구(MediaPipe magic touch, CPU).
   RMW_PHOTO({ box: 버튼 자리, stage: 미리보기 칸, view(): 지금 화면 V, K(ko, en), paint(): 끝 장면 다시 그리기, replay(), change(): 배경 상태가 바뀜 }) */
(function () {
  'use strict';
  var MP = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21';
  var MODEL = 'https://storage.googleapis.com/mediapipe-models/interactive_segmenter/magic_touch/float32/1/magic_touch.tflite';
  function mk(w, h) { var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }
  function cl(x, a, b) { return Math.max(a, Math.min(b, x)); }

  // 누른 점들 합치기: 더하기는 합침, 빼기는 지움, 누른 곳과 이어지지 않은 조각은 버림 (메인과 같은 방식)
  function combine(parts) {
    if (!parts.length) return null;
    var w = parts[0].w, h = parts[0].h, n = w * h, v = new Float32Array(n), i, x, y, any = false;
    parts.forEach(function (p) { if (p.b === 1) for (var i = 0; i < n; i++) if (p.a[i] > v[i]) v[i] = p.a[i]; });
    parts.forEach(function (p) { if (p.b === 2) for (var i = 0; i < n; i++) v[i] *= 1 - p.a[i]; });
    var keep = new Uint8Array(n), st = [];
    parts.forEach(function (p) {
      if (p.b !== 1) return;
      var cx = Math.min(w - 1, Math.round(p.nx * w)), cy = Math.min(h - 1, Math.round(p.ny * h)), i0 = cy * w + cx;
      if (v[i0] <= 0.5) { var best = -1, bd = 1e9; for (var y = Math.max(0, cy - 20); y < Math.min(h, cy + 21); y++) for (var x = Math.max(0, cx - 20); x < Math.min(w, cx + 21); x++) { var d = (x - cx) * (x - cx) + (y - cy) * (y - cy); if (v[y * w + x] > 0.5 && d < bd) { bd = d; best = y * w + x; } } if (best < 0) return; i0 = best; }
      if (keep[i0]) return; keep[i0] = 1; st.push(i0);
      while (st.length) { var i = st.pop(), xx = i % w, nb = [xx > 0 ? i - 1 : -1, xx < w - 1 ? i + 1 : -1, i - w, i + w]; for (var j = 0; j < 4; j++) { var q = nb[j]; if (q >= 0 && q < n && !keep[q] && v[q] > 0.5) { keep[q] = 1; st.push(q); } } }
    });
    var R = 3, tmp = new Uint8Array(n), grow = new Uint8Array(n), l;
    for (y = 0; y < h; y++) { l = -1e9; for (x = 0; x < w; x++) { if (keep[y * w + x]) l = x; if (x - l <= R) tmp[y * w + x] = 1; } l = 1e9; for (x = w - 1; x >= 0; x--) { if (keep[y * w + x]) l = x; if (l - x <= R) tmp[y * w + x] = 1; } }
    for (x = 0; x < w; x++) { l = -1e9; for (y = 0; y < h; y++) { if (tmp[y * w + x]) l = y; if (y - l <= R) grow[y * w + x] = 1; } l = 1e9; for (y = h - 1; y >= 0; y--) { if (tmp[y * w + x]) l = y; if (l - y <= R) grow[y * w + x] = 1; } }
    var c = mk(w, h), g = c.getContext('2d'), id = g.createImageData(w, h), dt = id.data;
    for (i = 0; i < n; i++) { var a = grow[i] ? cl(v[i], 0, 1) : 0; if (a > 0.02) any = true; dt[i * 4] = dt[i * 4 + 1] = dt[i * 4 + 2] = 255; dt[i * 4 + 3] = a * 255; }
    g.putImageData(id, 0, 0); return any ? c : null;
  }

  window.RMW_PHOTO = function (o) {
    var K = o.K, img = null, seg = null, ready = null, S = { bg: true, cut: true, dim: 0.5, z: 1, cx: 0.5, cy: 0.5 }, parts = [], mask = null, small = null, mode = '', brush = 1, busy = false, shown = false, L = { k: '' };
    var el = document.createElement('div'); o.box.appendChild(el); el.id = 'phoBox'; el.className = 'hidden'; el.style.marginTop = '14px';
    var css = document.createElement('style'); css.textContent = '#phoBox .photoRow+*{margin-top:8px}#phoBox .phR{display:flex;align-items:center;gap:10px;margin-top:10px;font-size:13px}#phoBox .phR span{flex:0 0 auto;min-width:64px}#phoBox .phR input{flex:1;min-width:0}#phoBox .btn.on{background:var(--inv-bg);color:var(--inv-fg)}#phoBox .check{margin-top:10px}#phoBox .small{margin:8px 0 0}#phoBox .btn.done,#phoTop{background:#FC4C02;border-color:#FC4C02;color:#111}#phoTop{position:absolute;right:10px;top:10px;z-index:3;min-height:44px;padding:0 16px;border:0;border-radius:0;font:800 14px RMInter,-apple-system,"Apple SD Gothic Neo",sans-serif;line-height:1.2;cursor:pointer;box-shadow:0 2px 10px rgba(0,0,0,.35)}.phoTip{position:absolute;z-index:4;left:50%;bottom:27%;transform:translateX(-50%);display:flex;align-items:stretch;white-space:nowrap;background:#FC4C02;color:#111;line-height:1.2;box-shadow:0 4px 16px rgba(0,0,0,.35);animation:phoTip .35s .25s both}.phoTip button{border:0;background:none;color:inherit;min-height:44px;cursor:pointer;font:800 13px RMInter,-apple-system,"Apple SD Gothic Neo",sans-serif}.phoTip .t{display:flex;align-items:center;gap:8px;padding:0 4px 0 13px}.phoTip .x{width:38px;font-size:19px;font-weight:500}@keyframes phoTip{from{opacity:0}to{opacity:1}}@media (prefers-reduced-motion:reduce){.phoTip{animation:none}}#tplStage.phoMode canvas{touch-action:none;cursor:crosshair}'; document.head.appendChild(css);
    function q(s) { return el.querySelector(s); }
    function doneText() { return mode === 'move' ? K('위치 완료', 'Done') : K('선택 완료', 'Done'); }
    function html() {
      el.innerHTML = '<div class="photoRow"><button type="button" class="btn" data-p="pick">' + (img ? K('사진 바꾸기', 'Change photo') : K('배경 사진 넣기', 'Add a background photo')) + '</button>' + (img ? '<button type="button" class="btn" data-p="x" style="flex:0 0 auto;padding:0 14px">' + K('빼기', 'Remove') + '</button>' : '') + '<input type="file" accept="image/*" class="hidden"></div>'
        + (img ? '<div class="photoRow"><button type="button" class="btn' + (mode === 'cut' ? ' done' : '') + '" data-p="cut" aria-pressed="' + (mode === 'cut') + '">' + (mode === 'cut' ? doneText() : mask ? K('컷아웃 다시 고르기', 'Edit cutout') : K('컷아웃', 'Cutout')) + '</button><button type="button" class="btn' + (mode === 'move' ? ' done' : '') + '" data-p="move" aria-pressed="' + (mode === 'move') + '">' + (mode === 'move' ? doneText() : K('사진 위치', 'Move photo')) + '</button></div>'
          + (mode === 'cut' ? '<div class="seg" role="group" aria-label="' + K('인물 고르기 방식', 'Selection tool') + '"><button type="button" data-b="1" aria-pressed="' + (brush === 1) + '">' + K('+ 더하기', '+ Add') + '</button><button type="button" data-b="2" aria-pressed="' + (brush === 2) + '">' + K('− 빼기', '− Remove') + '</button><button type="button" data-p="undo"' + (parts.length ? '' : ' disabled') + '>' + K('되돌리기', 'Undo') + '</button><button type="button" data-p="clear"' + (parts.length ? '' : ' disabled') + '>' + K('처음부터', 'Reset') + '</button></div><p class="small">' + K('미리보기에서 내 몸을 누르세요. 덜 잘린 곳은 더하기, 같이 잘린 것은 빼기로 눌러요. 사진은 이 기기 안에서만 처리돼요.', 'Tap yourself in the preview. Use Add for missed areas and Remove for extras. Your photo stays on this device.') + '</p>' : '')
          + (mode === 'move' ? '<p class="small">' + K('미리보기를 끌어서 옮기고, 크기는 아래에서 맞춰요.', 'Drag the preview to move the photo. Set the size below.') + '</p>' : '')
          + '<p class="small hidden" data-p="msg" role="status"></p>'
          + '<label class="phR"><span>' + K('사진 크기', 'Size') + '</span><input type="range" data-r="z" min="' + (S.bg ? 1 : 0.4) + '" max="3" step="0.01" value="' + S.z + '"></label>'
          + (S.bg ? '<label class="phR"><span>' + K('어둡게', 'Darken') + '</span><input type="range" data-r="dim" min="0" max="0.8" step="0.01" value="' + S.dim + '"></label>' : '')
          + '<label class="check"><input type="checkbox" data-c="bg"' + (S.bg ? ' checked' : '') + '>' + K('배경에 사진 쓰기', 'Use the photo as background') + '</label>'
          + (mask ? '<label class="check"><input type="checkbox" data-c="cut"' + (S.cut ? ' checked' : '') + '>' + K('컷아웃 켜기', 'Show cutout') + '</label>' : '')
          + (!S.bg && !mask ? '<p class="small">' + K('배경 사진을 끄면 컷아웃한 사람만 나와요. 먼저 컷아웃을 해주세요.', 'With the background off, only your cutout shows. Make a cutout first.') + '</p>' : '') : '');
    }
    function msg(s) { var m = q('[data-p=msg]'); if (m) { m.textContent = s; m.classList.toggle('hidden', !s); } }

    // 사진 자리: 화면을 가득 채우는 크기 × z, 가운데 점(cx, cy)은 화면에서의 비율
    function place() {
      var V = o.view(), k = Math.max(V.w / img.width, V.h / img.height), z = S.bg ? Math.max(1, S.z) : S.z, w = img.width * k * z, h = img.height * k * z;
      if (S.bg) { S.z = z; S.cx = cl(S.cx, 1 - w / 2 / V.w, w / 2 / V.w); S.cy = cl(S.cy, 1 - h / 2 / V.h, h / 2 / V.h); } else { S.cx = cl(S.cx, -0.3, 1.3); S.cy = cl(S.cy, -0.3, 1.5); }
      return { x: S.cx * V.w - w / 2, y: S.cy * V.h - h / 2, w: w, h: h, V: V };
    }
    // 배경과 사람은 바뀔 때만 한 번 합쳐 두고, 매 장면은 붙이기만 함 (폰에서 끊기지 않게)
    function layers() {
      var g = place(), k = [g.x, g.y, g.w, g.h, S.dim, S.bg, S.cut, parts.length, !!mask, g.V.h].join(); if (L.k === k) return L;
      function sheet(old) { var c = old || mk(1, 1), W = g.V.w * 2, H = g.V.h * 2; if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } var x = c.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, W, H); x.setTransform(2, 0, 0, 2, 0, 0); x.imageSmoothingQuality = 'high'; return x; }
      function shade(x, a) { x.fillStyle = 'rgba(0,0,0,' + a + ')'; x.fillRect(0, 0, g.V.w, g.V.h); }
      if (S.bg) { var b = sheet(L.b); b.drawImage(img, g.x, g.y, g.w, g.h); shade(b, S.dim); L.b = b.canvas; }
      if (mask && S.cut) { var p = sheet(L.p); p.drawImage(img, g.x, g.y, g.w, g.h); if (S.bg) shade(p, S.dim * 0.35); p.globalCompositeOperation = 'destination-in'; p.drawImage(mask, g.x, g.y, g.w, g.h); L.p = p.canvas; } // 사람은 배경보다 덜 어둡게
      L.k = k; return L;
    }
    function on() { return !!img && (S.bg || !!mask && S.cut); }
    var api = {
      on: on, shown: function () { return shown; }, dark: function () { return !!img && S.bg; }, mode: function () { return mode; },
      back: function (c, V) { if (S.bg) c.drawImage(layers().b, V.x, V.y, V.w, V.h); },
      front: function (c, V, rgb) { // 사람, 그리고 글자 자리는 부드럽게 비움
        if (mask && S.cut) c.drawImage(layers().p, V.x, V.y, V.w, V.h);
        var y = 470, h = V.y + V.h - y, g = c.createLinearGradient(0, y, 0, y + 250); g.addColorStop(0, 'rgba(' + rgb + ',0)'); g.addColorStop(0.6, 'rgba(' + rgb + ',.84)'); g.addColorStop(1, 'rgba(' + rgb + ',.92)'); c.fillStyle = g; c.fillRect(V.x, y, V.w, h);
      },
      // 사람을 고르는 동안: 코스 없이 사진만, 고른 곳은 오렌지
      edit: function (c) {
        var g = place(), V = g.V; c.save(); c.fillStyle = '#000'; c.fillRect(V.x, V.y, V.w, V.h); c.translate(V.x, V.y); c.drawImage(img, g.x, g.y, g.w, g.h);
        if (mask) { var t = mk(mask.width, mask.height), x = t.getContext('2d'); x.drawImage(mask, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#FC4C02'; x.fillRect(0, 0, t.width, t.height); c.globalAlpha = 0.5; c.drawImage(t, g.x, g.y, g.w, g.h); c.globalAlpha = 1; }
        var s = busy ? K('인물 찾는 중…', 'Finding you…') : brush === 2 ? K('빼고 싶은 곳을 눌러주세요', 'Tap what to remove') : parts.length ? K('덜 잘린 곳을 더 눌러보세요', 'Tap any missed areas') : K('내 몸을 눌러주세요', 'Tap yourself');
        c.font = '700 18px RMInter, "Apple SD Gothic Neo", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; var w = c.measureText(s).width + 40; c.fillStyle = 'rgba(11,11,11,.84)'; c.beginPath(); c.roundRect(V.w / 2 - w / 2, V.h - 76, w, 44, 22); c.fill(); c.fillStyle = '#F4F4F0'; c.fillText(s, V.w / 2, V.h - 53); c.restore();
      },
      show: function (v) { shown = v; el.classList.toggle('hidden', !v); if (mode) { mode = ''; stage(); } html(); o.change(); tip(); },
      end: function () { if (mode) set(''); }
    };
    // STACK을 고르면 사진을 넣을 수 있다고 알려주는 말풍선 (제이에스). 누르면 바로 사진 고르기, 사진을 넣거나 닫으면 사라짐
    var tipEl = null, tipOff = false;
    function tip() {
      if (tipEl) { tipEl.remove(); tipEl = null; } if (!shown || img || tipOff) return;
      tipEl = document.createElement('div'); tipEl.className = 'phoTip';
      tipEl.innerHTML = '<button type="button" class="t"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M3 5h18v14H3zM3 16l5-5 5 5 3-3 5 5"/><circle cx="16" cy="9" r="1.4" fill="currentColor" stroke="none"/></svg><span>' + K('내 사진을 배경에 넣을 수 있어요', 'You can add your own photo') + '</span></button><button type="button" class="x" aria-label="' + K('닫기', 'Close') + '">×</button>';
      o.stage.appendChild(tipEl);
      tipEl.querySelector('.t').addEventListener('click', function (e) { e.stopPropagation(); q('input[type=file]').click(); });
      tipEl.querySelector('.x').addEventListener('click', function (e) { e.stopPropagation(); tipOff = true; tip(); });
    }
    function stage() { // 고르는 동안 미리보기 오른쪽 위에도 완료 버튼 (제이에스)
      o.stage.classList.toggle('phoMode', !!mode); var b = o.stage.querySelector('#phoTop');
      if (!mode) { if (b) b.remove(); return; }
      if (!b) { b = document.createElement('button'); b.type = 'button'; b.id = 'phoTop'; b.addEventListener('click', function (e) { e.stopPropagation(); set(''); }); o.stage.appendChild(b); }
      b.textContent = doneText();
    }
    function set(m) { mode = m; brush = 1; stage(); html(); if (m) o.paint(); else o.replay(); }
    function redraw() { if (mode) o.paint(); else o.still(); }

    function load() {
      if (ready) return ready; msg(K('인물 인식 도구 불러오는 중… (처음 한 번, 몇 초 걸려요)', 'Loading the cutout tool… (first time only, a few seconds)'));
      ready = (async function () { var mp = await import(MP + '/vision_bundle.mjs'), v = await mp.FilesetResolver.forVisionTasks(MP + '/wasm'); seg = await mp.InteractiveSegmenter.createFromOptions(v, { baseOptions: { modelAssetPath: MODEL, delegate: 'CPU' }, outputCategoryMask: false, outputConfidenceMasks: true }); msg(''); return seg; })().catch(function (e) { console.error(e); ready = null; msg(K('인물 인식 도구를 불러오지 못했어요. 잠시 후 다시 눌러주세요.', 'Couldn\'t load the cutout tool. Please tap again in a moment.')); throw { load: true }; });
      return ready;
    }
    async function tap(p) {
      if (busy) return; var g = place(), u = { x: (p.x - g.x) / g.w, y: (p.y - g.y) / g.h }; if (u.x < 0 || u.x > 1 || u.y < 0 || u.y > 1) return;
      var mine = img, b = brush, err = ''; busy = true; o.paint();
      try {
        var s = await load(); await new Promise(function (r) { setTimeout(r, 30); }); if (mine !== img) { busy = false; return; }
        var r = s.segment(small, { keypoint: u }), m = r.confidenceMasks[0]; parts.push({ b: b, nx: u.x, ny: u.y, w: m.width, h: m.height, a: new Float32Array(m.getAsFloat32Array()) }); if (r.close) r.close();
        remask(); if (!mask && b === 1) err = K('인물을 찾지 못했어요. 다른 곳을 눌러보세요.', 'Couldn\'t find you there. Try another spot.');
      } catch (e) { console.error(e); err = e && e.load ? K('인물 인식 도구를 불러오지 못했어요. 잠시 후 다시 눌러주세요.', 'Couldn\'t load the cutout tool. Please tap again in a moment.') : K('인물 인식 중 오류가 났어요. 새로고침한 뒤 다시 해주세요.', 'Something went wrong. Please refresh and try again.'); }
      busy = false; html(); msg(err); if (mode) o.paint();
    }
    function remask() { mask = combine(parts); L.k = ''; if (mask) S.cut = true; }

    function pick(f) {
      var u = URL.createObjectURL(f), im = new Image();
      im.onload = function () { var k = Math.min(1, 2200 / Math.max(im.width, im.height)), c = mk(im.width * k, im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); var j = Math.min(1, 1024 / Math.max(c.width, c.height)); small = mk(c.width * j, c.height * j); small.getContext('2d').drawImage(c, 0, 0, small.width, small.height); img = c; parts = []; mask = null; L.k = ''; S.z = 1; S.cx = S.cy = 0.5; S.bg = true; mode = ''; stage(); html(); tip(); o.change(); o.replay(); };
      im.onerror = function () { URL.revokeObjectURL(u); alert(K('이 사진을 열 수 없어요. 다른 사진을 골라주세요.', 'This photo can\'t be opened. Please pick another one.')); };
      im.src = u;
    }
    el.addEventListener('change', function (e) {
      var t = e.target; if (t.type === 'file') { var f = t.files && t.files[0]; t.value = ''; if (f) pick(f); return; }
      if (t.dataset.c) { S[t.dataset.c] = t.checked; if (t.dataset.c === 'bg' && !t.checked && !mask) { html(); o.change(); redraw(); return; } html(); o.change(); redraw(); }
    });
    el.addEventListener('input', function (e) { var r = e.target.dataset.r; if (!r) return; S[r] = +e.target.value; redraw(); });
    el.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.b) { brush = +b.dataset.b; html(); o.paint(); return; }
      switch (b.dataset.p) {
        case 'pick': q('input[type=file]').click(); break;
        case 'x': img = small = mask = null; parts = []; L = { k: '' }; mode = ''; stage(); html(); o.change(); o.replay(); break;
        case 'cut': if (mode === 'cut') set(''); else { set('cut'); load().catch(function () {}); } break;
        case 'move': set(mode === 'move' ? '' : 'move'); break;
        case 'undo': if (busy) return; parts.pop(); remask(); html(); o.paint(); break;
        case 'clear': if (busy) return; parts = []; remask(); html(); o.paint(); break;
      }
    });
    // 미리보기 위: 컷아웃은 누르기, 위치는 끌기
    var at = null; function pt(e) { var r = o.stage.querySelector('canvas').getBoundingClientRect(), V = o.view(); return { x: (e.clientX - r.left) / r.width * V.w, y: (e.clientY - r.top) / r.height * V.h }; }
    o.stage.addEventListener('pointerdown', function (e) { if (!mode || !e.isPrimary || e.target.id === 'phoTop') return; e.preventDefault(); at = pt(e); if (mode === 'cut') { tap(at); at = null; } else try { o.stage.setPointerCapture(e.pointerId); } catch (x) {} });
    o.stage.addEventListener('pointermove', function (e) { if (mode !== 'move' || !at || !e.isPrimary) return; var p = pt(e), V = o.view(); S.cx += (p.x - at.x) / V.w; S.cy += (p.y - at.y) / V.h; at = p; o.paint(); });
    ['pointerup', 'pointercancel'].forEach(function (n) { o.stage.addEventListener(n, function () { at = null; }); });
    html(); return api;
  };
})();
