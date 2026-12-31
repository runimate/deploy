/* 내 사진 (제이에스 요청 2026-12-31): PEAKS 3D 산맥(ENGRAVE·RIDGE·INK)에서 동그란 프로필 사진이 핀이 되어 달리고, 가장 높은 산 정상에 올라섬
   - 사진은 이 기기(localStorage)에만 두고 서버로 보내지 않음
   RMW_FACE.ui(상자, 바뀌면 부를 함수) · RMW_FACE.get() → { cv: 정사각 캔버스, pos: 'pin' | 'corner' } 또는 null */
(function () {
  'use strict';
  var KEY = 'rm_face', S = { src: '', x: 0.5, y: 0.4, z: 1, pos: 'pin' }, img = null, out = document.createElement('canvas'), subs = [], boxes = []; out.width = out.height = 320;
  var W = { // ko, en, pt, id, th, ja, zh
    title: ['내 사진', 'My photo', 'Minha foto', 'Foto saya', 'รูปของฉัน', '自分の写真', '我的照片'],
    add: ['사진 넣기', 'Add photo', 'Adicionar foto', 'Tambah foto', 'เพิ่มรูป', '写真を追加', '添加照片'], swap: ['사진 바꾸기', 'Change photo', 'Trocar foto', 'Ganti foto', 'เปลี่ยนรูป', '写真を変更', '更换照片'], del: ['빼기', 'Remove', 'Remover', 'Hapus', 'ลบ', '削除', '移除'],
    pin: ['달리는 핀', 'Running pin', 'Pin correndo', 'Pin berlari', 'หมุดวิ่ง', '走るピン', '奔跑图钉'], corner: ['구석에 고정', 'In the corner', 'No canto', 'Di pojok', 'มุมภาพ', '隅に固定', '固定在角落'], zoom: ['사진 크기', 'Photo zoom', 'Zoom da foto', 'Zoom foto', 'ซูมรูป', '写真の拡大', '照片缩放'],
    none: ['사진을 넣으면 내 얼굴이 산맥을 달려서 가장 높은 산 정상에 올라요.', 'Add a photo and it runs along the range, up to your highest summit.', 'Adicione uma foto: ela corre pela serra até o seu cume mais alto.', 'Tambahkan foto, lalu foto itu berlari menyusuri pegunungan sampai puncak tertinggimu.', 'เพิ่มรูป แล้วรูปจะวิ่งไปตามแนวเขาจนถึงยอดที่สูงที่สุดของคุณ', '写真を入れると、山並みを走って一番高い山の頂上まで登ります。', '添加照片后，它会沿着山脉奔跑，登上你去过的最高峰。'],
    tip: ['동그라미 안을 끌어서 얼굴을 맞춰주세요. 사진은 이 기기에만 저장돼요.', 'Drag inside the circle to position your face. The photo stays on this device.', 'Arraste dentro do círculo para ajustar o rosto. A foto fica só neste aparelho.', 'Geser di dalam lingkaran untuk mengatur wajah. Foto hanya tersimpan di perangkat ini.', 'ลากในวงกลมเพื่อจัดตำแหน่งใบหน้า รูปจะเก็บไว้ในเครื่องนี้เท่านั้น', '円の中をドラッグして顔を合わせてください。写真はこの端末にだけ保存されます。', '在圆圈内拖动以调整脸部位置。照片只保存在此设备上。'],
    bad: ['이 사진은 열 수 없어요. 다른 사진을 골라주세요.', 'This photo can\'t be opened. Try another one.', 'Não foi possível abrir esta foto. Tente outra.', 'Foto ini tidak bisa dibuka. Coba foto lain.', 'เปิดรูปนี้ไม่ได้ ลองรูปอื่น', 'この写真は開けません。別の写真を選んでください。', '无法打开这张照片，请换一张。'] };
  function lang() { var l = window.RM_LANG ? window.RM_LANG() : window.RMW_LANG ? window.RMW_LANG.pick() : 'ko'; return Math.max(0, ['ko', 'en', 'pt', 'id', 'th', 'ja', 'zh'].indexOf(l)); }
  function w(k) { return W[k][lang()]; }
  function keep() { try { if (S.src) localStorage.setItem(KEY, JSON.stringify(S)); else localStorage.removeItem(KEY); } catch (e) {} }
  function cut() { // 고른 자리만 정사각으로
    if (!img) return; var g = out.getContext('2d'), a = Math.min(img.width, img.height) / S.z, h = a / 2; S.x = Math.min(1 - h / img.width, Math.max(h / img.width, S.x)); S.y = Math.min(1 - h / img.height, Math.max(h / img.height, S.y)); g.fillStyle = '#ddd'; g.fillRect(0, 0, 320, 320); g.drawImage(img, S.x * img.width - h, S.y * img.height - h, a, a, 0, 0, 320, 320); }
  function open(src) { return new Promise(function (ok, no) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = no; i.src = src; }); }
  function tell(done) { cut(); boxes.forEach(function (b) { b.draw(); }); subs.forEach(function (f) { f(done); }); }
  function pick(file) {
    var u = URL.createObjectURL(file); return open(u).then(function (i) { var k = Math.min(1, 720 / Math.min(i.width, i.height)), c = document.createElement('canvas'); c.width = Math.round(i.width * k); c.height = Math.round(i.height * k); if (c.width / c.height > 3 || c.height / c.width > 3) { c.width = Math.min(c.width, c.height * 3); c.height = Math.min(c.height, c.width * 3); } c.getContext('2d').drawImage(i, 0, 0, Math.round(i.width * k), Math.round(i.height * k)); S.src = c.toDataURL('image/jpeg', 0.86); S.x = 0.5; S.y = c.height > c.width ? 0.4 : 0.5; S.z = 1; img = c; keep(); tell(true); }).finally(function () { URL.revokeObjectURL(u); });
  }
  var css = '.rmF{margin-top:14px}.rmF h3{margin-bottom:8px}.rmF-row{display:flex;gap:14px;align-items:center}.rmF canvas{width:88px;height:88px;border-radius:50%;flex:none;touch-action:none;cursor:grab;box-shadow:0 0 0 3px #fff,0 0 0 6px #FC4C02;margin:6px}.rmF-side{flex:1;min-width:0;display:grid;gap:8px}.rmF-btns{display:flex;gap:8px}.rmF-btns button{flex:1;min-height:44px;padding:0 10px;font:600 14px/1.2 inherit;font-family:inherit;color:inherit;background:none;border:1px solid currentColor;border-radius:0;cursor:pointer}.rmF input[type=range]{width:100%;height:32px;accent-color:#FC4C02;margin:0}.rmF p{margin:8px 0 0;font-size:13px;line-height:1.5}.rmF .seg{margin:10px 0 0}.rmF [hidden]{display:none!important}.rmF button:focus-visible,.rmF input:focus-visible,.rmF canvas:focus-visible{outline:2px solid #FC4C02;outline-offset:3px}';
  function ui(el) {
    if (!document.getElementById('rmFcss')) { var st = document.createElement('style'); st.id = 'rmFcss'; st.textContent = css; document.head.appendChild(st); }
    el.classList.add('rmF'); el.innerHTML = '<h3></h3><div class="rmF-row"><canvas width="176" height="176" tabindex="0" role="img"></canvas><div class="rmF-side"><div class="rmF-btns"><button type="button" data-a="add"></button><button type="button" data-a="del"></button></div><input type="range" min="1" max="3" step="0.02"></div></div><div class="seg" role="group"><button type="button" data-p="pin"></button><button type="button" data-p="corner"></button></div><p role="status"></p><input type="file" accept="image/*" hidden>';
    var q = function (s) { return el.querySelector(s); }, cv = q('canvas'), f = q('[type=file]'), rg = q('[type=range]'), err = '', drag = null;
    function draw() {
      var on = !!img; q('h3').textContent = w('title'); q('[data-a=add]').textContent = w(on ? 'swap' : 'add'); q('[data-a=del]').textContent = w('del'); q('[data-a=del]').hidden = cv.hidden = rg.hidden = q('.seg').hidden = !on; cv.setAttribute('aria-label', w('title')); rg.setAttribute('aria-label', w('zoom')); rg.value = S.z; ['pin', 'corner'].forEach(function (k) { var b = q('[data-p=' + k + ']'); b.textContent = w(k); b.setAttribute('aria-pressed', S.pos === k ? 'true' : 'false'); }); q('p').textContent = err ? w('bad') : w(on ? 'tip' : 'none'); if (on) cv.getContext('2d').drawImage(out, 0, 0, 176, 176); }
    q('[data-a=add]').onclick = function () { f.value = ''; f.click(); }; f.onchange = function () { if (!f.files[0]) return; err = ''; pick(f.files[0]).catch(function () { err = 1; draw(); }); };
    q('[data-a=del]').onclick = function () { S.src = ''; img = null; keep(); tell(true); };
    el.querySelectorAll('[data-p]').forEach(function (b) { b.onclick = function () { S.pos = b.dataset.p; keep(); tell(true); }; });
    rg.oninput = function () { S.z = +rg.value; tell(false); }; rg.onchange = function () { keep(); tell(true); };
    function move(dx, dy) { var a = Math.min(img.width, img.height) / S.z; S.x -= dx * a / img.width; S.y -= dy * a / img.height; }
    cv.onpointerdown = function (e) { drag = [e.clientX, e.clientY]; cv.setPointerCapture(e.pointerId); }; cv.onpointermove = function (e) { if (!drag || !img) return; var r = cv.getBoundingClientRect().width; move((e.clientX - drag[0]) / r, (e.clientY - drag[1]) / r); drag = [e.clientX, e.clientY]; tell(false); }; cv.onpointerup = cv.onpointercancel = function () { if (drag) { drag = null; keep(); tell(true); } };
    cv.onkeydown = function (e) { var d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d || !img) return; e.preventDefault(); move(d[0] * 0.04, d[1] * 0.04); keep(); tell(true); };
    boxes.push({ draw: draw }); draw(); document.addEventListener('change', function (e) { if (e.target.tagName === 'SELECT') setTimeout(draw, 60); });
  }
  try { var o = JSON.parse(localStorage.getItem(KEY) || 'null'); if (o && /^data:image\//.test(o.src)) { Object.assign(S, o); open(o.src).then(function (i) { img = i; tell(true); }).catch(function () {}); } } catch (e) {}
  window.RMW_FACE = { ui: function (el, fn) { if (fn) subs.push(fn); if (el) ui(el); }, get: function () { return img ? { cv: out, pos: S.pos } : null; }, set: function (canvas, pos) { img = canvas; S.x = S.y = 0.5; S.z = 1; if (pos) S.pos = pos; tell(true); } };
})();
