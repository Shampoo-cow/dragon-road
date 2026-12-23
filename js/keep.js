/* 기록 지키기(2026-12-24 공유판 저장 유실): 저장 코드 내보내기/가져오기 · 인앱 브라우저 안내 · 주소 #s= 로 기록 넘기기 · navigator.storage.persist()
   core.js(Store) 다음, game.js 앞에 읽음. 저장 꼴(v3)·Store 동작은 그대로 — 저장소의 같은 열쇠에 같은 글을 쓰고, 화면에서 가져올 때는 Store.hold() 뒤 다시 읽기(옛 메모리 값이 덮지 않게).
   코드 = 'DR1' + base64url( [utf8 길이 4][FNV-1a 4][만든 때(초) 4] + LZW(utf8 바이트, 9~16비트) ). 외부 라이브러리 없음. 깨진 코드는 거절하고 지금 기록은 건드리지 않음 */
window.Keep = (() => {
  const KEY = 'dragon_road_save_v3', BAK = KEY + '_bak', REV = KEY + '_rev', META = KEY + '_cloud', OK = 'dragon_road_inapp_ok', LIM = 8000;
  const R = { persist: null, persisted: null, hash: null, inapp: false };   // 조사용(Keep.info())
  // ---------- 압축 ----------
  const enc = (s) => new TextEncoder().encode(s), dec = (b) => new TextDecoder('utf-8', { fatal: true }).decode(b);
  function fnv(b) { let h = 0x811c9dc5; for (let i = 0; i < b.length; i++) { h ^= b[i]; h = Math.imul(h, 0x01000193) >>> 0; } return h >>> 0; }
  function lzw(b) {   // 바이트 LZW, 코드 너비 9비트부터 늘리고 65536 에서 사전을 처음으로(256 = 비움 신호)
    const out = []; let acc = 0, nb = 0, W = 9;
    const put = (c) => { acc |= c << nb; nb += W; while (nb >= 8) { out.push(acc & 255); acc >>>= 8; nb -= 8; } };
    let dict = new Map(), next = 257, w = -1;
    for (let i = 0; i < b.length; i++) {
      const c = b[i];
      if (w < 0) { w = c; continue; }
      const k = w * 256 + c, v = dict.get(k);
      if (v !== undefined) { w = v; continue; }
      put(w);
      if (next < 65536) { dict.set(k, next++); if (next > 1 << W && W < 16) W++; }
      else { put(256); dict = new Map(); next = 257; W = 9; }
      w = c;
    }
    if (w >= 0) put(w);
    if (nb > 0) out.push(acc & 255);
    return Uint8Array.from(out);
  }
  function unlzw(b, n) {
    const out = new Uint8Array(n); let o = 0, acc = 0, nb = 0, p = 0, W = 9;
    const get = () => { while (nb < W) { if (p >= b.length) return -1; acc |= b[p++] << nb; nb += 8; } const c = acc & ((1 << W) - 1); acc >>>= W; nb -= W; return c; };
    let tab = [], next = 257, prev = null;
    const str = (c) => (c < 256 ? [c] : tab[c]);
    while (o < n) {
      const c = get(); if (c < 0) throw new Error('짧음');
      if (c === 256) { tab = []; next = 257; W = 9; prev = null; continue; }
      let e;
      if (c < 256 || tab[c]) e = str(c);
      else if (c === next && prev) e = prev.concat(prev[0]);
      else throw new Error('코드');
      if (o + e.length > n) throw new Error('길이');
      out.set(e, o); o += e.length;
      if (prev) { if (next < 65536) { tab[next++] = prev.concat(e[0]); } }
      if (next + 1 > 1 << W && W < 16) W++;
      prev = e;
    }
    return out;
  }
  const b64 = (u) => { let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const unb64 = (s) => { if (!/^[A-Za-z0-9_-]+$/.test(s)) throw new Error('글자'); const t = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)); const u = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); return u; };
  function encode(raw) {
    const u = enc(raw), z = lzw(u), h = new Uint8Array(12 + z.length), dv = new DataView(h.buffer);
    dv.setUint32(0, u.length); dv.setUint32(4, fnv(u)); dv.setUint32(8, Math.floor(Date.now() / 1000)); h.set(z, 12);
    return 'DR1' + b64(h);
  }
  // 코드 → { ok, raw, d, at } 또는 { ok: false, why }
  function decode(code) {
    try {
      code = String(code || '').replace(/\s+/g, '');
      if (code.startsWith('#s=')) code = code.slice(3);
      if (!code.startsWith('DR1')) return { ok: false, why: '우리 기록 코드가 아니에요' };
      const h = unb64(code.slice(3)); if (h.length < 13) return { ok: false, why: '코드가 너무 짧아요' };
      const dv = new DataView(h.buffer), n = dv.getUint32(0), hs = dv.getUint32(4), at = dv.getUint32(8);
      if (n < 2 || n > 4e6) return { ok: false, why: '코드가 깨졌어요' };
      const u = unlzw(h.subarray(12), n); if (fnv(u) !== hs) return { ok: false, why: '코드가 깨졌어요(검사 값이 달라요)' };
      const raw = dec(u), d = JSON.parse(raw);
      if (!d || typeof d !== 'object' || Array.isArray(d) || d.v !== 3 || !d.stats || typeof d.stats !== 'object') return { ok: false, why: '이 게임의 기록이 아니에요' };
      return { ok: true, raw, d, at: at * 1000 };
    } catch (e) { return { ok: false, why: '코드가 깨졌어요' }; }
  }
  // ---------- 저장소 ----------
  const runs = (d) => (d && d.stats && d.stats.runs) || 0;
  const curRaw = () => { try { return localStorage.getItem(KEY); } catch (e) { return null; } };
  const curData = () => { try { const d = JSON.parse(curRaw() || 'null'); return d && d.v === 3 ? d : null; } catch (e) { return null; } };
  const nowRaw = () => { try { if (window.Store && !Store.held) return JSON.stringify(Store.data); } catch (e) {} return curRaw(); };   // 메모리 = 마지막 저장과 같음(시험 모드 중이면 저장된 쪽)
  function write(raw) {
    try {
      const prev = localStorage.getItem(KEY);
      if (prev) localStorage.setItem(BAK, prev);   // 덮기 전 한 벌(core.js 의 _bak 과 같은 자리)
      localStorage.setItem(KEY, raw);
      localStorage.setItem(META, JSON.stringify({ at: Date.now() }));   // 계정 저장(개발판)이 이 기기 것을 새것으로 보게
      localStorage.setItem(REV, 'keep:' + Date.now().toString(36));    // 다른 탭이 다시 읽게
      return localStorage.getItem(KEY) === raw;
    } catch (e) { return false; }
  }
  // ---------- 주소 #s= 로 넘어온 기록(게임이 읽기 전에) ----------
  try {
    const m = /(?:^#|&)s=([A-Za-z0-9_-]+)/.exec(location.hash || '');
    if (m) {
      const r = decode(m[1]), c = curData();
      if (!r.ok) R.hash = { got: false, why: r.why };
      else if (c && runs(c) >= runs(r.d)) R.hash = { got: false, why: 'more', runs: runs(c), codeRuns: runs(r.d) };
      else R.hash = { got: write(r.raw), runs: runs(r.d), had: !!c };
      try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
    }
  } catch (e) {}
  // ---------- 지워짐 방어 ----------
  try {
    if (navigator.storage && navigator.storage.persist) {
      navigator.storage.persisted().then((v) => { R.persisted = v; if (!v) return navigator.storage.persist().then((p) => { R.persist = p; }); R.persist = true; }).catch(() => { R.persist = 'error'; });
    } else R.persist = 'none';
  } catch (e) { R.persist = 'error'; }
  // ---------- 화면 ----------
  const UA = navigator.userAgent || '', KAKAO = /KAKAOTALK/i.test(UA), INAPP = /KAKAOTALK|NAVER|Instagram|FBAN|FBAV|Line\//i.test(UA), ANDROID = /Android/i.test(UA), IOS = /iPhone|iPad|iPod/i.test(UA) || (/Macintosh/i.test(UA) && navigator.maxTouchPoints > 1);
  R.inapp = INAPP; R.ios = IOS; R.kakao = KAKAO;
  const el = (t, css, txt) => { const e = document.createElement(t); if (css) e.style.cssText = css; if (txt != null) e.textContent = txt; return e; };
  const BOX = 'position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;background:rgba(20,16,12,.55);font-family:inherit';
  const PAN = 'background:#f3ead8;border:2px solid #2a241e;border-radius:12px;padding:16px 16px 12px;width:min(360px,92vw);max-height:88vh;overflow:auto;color:#1d1a18;box-shadow:0 6px 20px rgba(0,0,0,.35);font-size:15px;line-height:1.45';
  const BTN = 'margin:4px;padding:9px 12px;border-radius:8px;border:1.5px solid #2a241e;background:#2a241e;color:#f3ead8;font:inherit;font-size:14px;cursor:pointer';
  const BTN2 = BTN + ';background:#f3ead8;color:#1d1a18';
  function modal() { const b = el('div', BOX), p = el('div', PAN); b.appendChild(p); b.className = 'keepModal'; document.body.appendChild(b); return { b, p, close: () => b.remove() }; }
  function copy(text) {
    const fall = () => { try { const t = el('textarea', 'position:fixed;left:-9999px'); t.value = text; document.body.appendChild(t); t.select(); const ok = document.execCommand('copy'); t.remove(); return ok; } catch (e) { return false; } };
    try { if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text).then(() => true, () => fall()); } catch (e) {}
    return Promise.resolve(fall());
  }
  function toast(msg) { const t = el('div', 'position:fixed;left:50%;top:14px;transform:translateX(-50%);z-index:10000;background:#2a241e;color:#f3ead8;padding:8px 14px;border-radius:8px;font-size:14px;max-width:90vw', msg); t.className = 'keepToast'; document.body.appendChild(t); setTimeout(() => t.remove(), 4200); }
  const dstr = (ms) => { const d = new Date(ms); return `${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
  // 기록 창: [기록 복사] [기록 붙여넣기]
  function panel() {
    const m = modal(), p = m.p;
    p.appendChild(el('h3', 'margin:0 0 6px;font-size:18px', '기록 옮기기'));
    p.appendChild(el('p', 'margin:0 0 8px', '기록을 글(코드)로 복사해 두었다가 다른 브라우저나 기기에서 붙여 넣으면 이어서 할 수 있어요.' + (IOS ? ' 아이폰 사파리도 한 주 넘게 안 열면 기록을 지울 수 있으니, 가끔 복사해 메모에 남겨 두세요.' : '')));
    const ta = el('textarea', 'width:100%;box-sizing:border-box;height:84px;font-size:12px;border:1.5px solid #2a241e;border-radius:6px;padding:6px;background:#fffaf0'); ta.placeholder = '여기에 기록 코드를 붙여 넣어요'; ta.className = 'keepCode';
    const msg = el('p', 'margin:6px 0;min-height:1.2em;font-size:14px'); msg.className = 'keepMsg';
    const row = el('div', 'display:flex;flex-wrap:wrap;justify-content:center;margin-top:4px'), b1 = el('button', BTN, '기록 복사'), b2 = el('button', BTN, '기록 붙여넣기'), b3 = el('button', BTN2, '닫기');
    b1.className = 'keepCopy'; b2.className = 'keepPaste'; b3.className = 'keepClose';
    b1.onclick = () => { const raw = nowRaw(); if (!raw) { msg.textContent = '아직 기록이 없어요'; return; } const c = encode(raw); ta.value = c; copy(c).then((ok) => { msg.style.color = '#2a4f7a'; msg.textContent = ok ? `복사했어요 (${c.length.toLocaleString()}자). 메모장 등에 붙여 두세요.` : '복사가 막혔어요. 위 글을 길게 눌러 직접 복사하세요.'; }); try { ta.select(); } catch (e) {} };
    b2.onclick = () => {
      const r = decode(ta.value);
      if (!r.ok) { msg.style.color = '#a3281e'; msg.textContent = r.why + ' — 지금 기록은 그대로예요.'; return; }
      const c = curData(), st = r.d.stats || {};
      msg.style.color = '#1d1a18'; msg.textContent = '';
      const q = el('div', 'border-top:1px solid #2a241e;margin-top:6px;padding-top:6px'); q.className = 'keepAsk';
      q.appendChild(el('p', 'margin:0 0 4px', `붙여 넣은 기록: 판 ${runs(r.d)} · 엽전 ${(r.d.gold || 0).toLocaleString()} · 가장 오래 ${st.bestYear || 0}년 · 코드 만든 때 ${dstr(r.at)}`));
      q.appendChild(el('p', 'margin:0 0 4px', c ? `지금 기록: 판 ${runs(c)} · 엽전 ${(c.gold || 0).toLocaleString()}` : '지금 이 브라우저에는 기록이 없어요.'));
      q.appendChild(el('p', 'margin:0 0 4px;font-weight:700;color:#a3281e', '지금 기록을 이것으로 덮어쓸까요?'));
      const r2 = el('div', 'display:flex;justify-content:center'), y = el('button', BTN, '덮어쓰기'), n = el('button', BTN2, '그만두기');
      y.className = 'keepYes'; n.className = 'keepNo';
      y.onclick = () => { try { if (window.Store) Store.hold(); } catch (e) {} if (write(r.raw)) { msg.textContent = '옮겼어요. 다시 여는 중…'; setTimeout(() => location.reload(), 300); } else { try { if (window.Store) Store.release(); } catch (e) {} msg.style.color = '#a3281e'; msg.textContent = '이 브라우저에 쓸 수 없어요.'; } };
      n.onclick = () => q.remove();
      r2.append(y, n); q.appendChild(r2); p.querySelector('.keepAsk') && p.querySelector('.keepAsk').remove(); p.insertBefore(q, row);
    };
    b3.onclick = m.close;
    row.append(b1, b2, b3); p.append(ta, msg, row);
    return m;
  }
  // 인앱 브라우저 안내: [바깥 브라우저로 열기] [그냥 하기]
  function external() {
    const raw = curRaw(), c = raw ? encode(raw) : '', fit = !!c && c.length <= LIM;
    const url = location.origin + location.pathname + (fit ? '#s=' + c : '');
    return { url, fit, len: c.length, scheme: KAKAO ? 'kakaotalk://web/openExternal?url=' + encodeURIComponent(url) : ANDROID ? 'intent://' + url.replace(/^https?:\/\//, '') + '#Intent;scheme=https;package=com.android.chrome;end' : null };
  }
  function notice() {
    const m = modal(), p = m.p; m.b.classList.add('keepInapp');
    const BR = IOS ? '사파리' : ANDROID ? '크롬' : '바깥 브라우저';
    p.appendChild(el('h3', 'margin:0 0 6px;font-size:18px', (KAKAO ? '카카오톡' : '앱') + ' 창에서는 기록이 지워질 수 있어요'));
    p.appendChild(el('p', 'margin:0 0 8px', `이 창은 앱을 껐다 켜거나 캐시를 정리하면 기록을 비울 수 있어요. ${BR}에서 열면 기록이 남고, 지금까지 한 기록도 함께 옮겨 가요.`));
    const msg = el('p', 'margin:6px 0;min-height:1.2em;font-size:14px'); msg.className = 'keepMsg';
    const row = el('div', 'display:flex;flex-wrap:wrap;justify-content:center'), go = el('button', BTN, IOS ? '사파리로 열기' : ANDROID ? '크롬으로 열기' : '바깥 브라우저로 열기'), stay = el('button', BTN2, '그냥 하기');
    go.className = 'keepGo'; stay.className = 'keepStay';
    go.onclick = () => {
      const x = external(); R.lastExternal = x;
      if (!x.fit && x.len) msg.textContent = '기록이 길어 주소에 다 싣지 못해요. 홈의 [기록] → [기록 복사]로 옮겨 주세요.';
      if (x.scheme) {
        try { location.href = x.scheme; } catch (e) {}
        setTimeout(() => { if (document.visibilityState === 'visible') { msg.style.color = '#2a4f7a'; msg.textContent = IOS ? '안 열리면 화면 오른쪽 아래 ⋯ 을 눌러 “Safari로 열기”를 고르세요.' : '안 열리면 메뉴에서 “다른 브라우저로 열기”를 고르세요.'; } }, 1500);
      } else copy(x.url).then((ok) => { msg.style.color = '#2a4f7a'; msg.textContent = (ok ? '주소를 복사했어요. ' : '') + (IOS ? '사파리' : '크롬') + '를 열고 주소창에 붙여 넣으세요.' + (x.fit ? ' (기록이 주소에 같이 실려요)' : ''); });
    };
    stay.onclick = () => { try { localStorage.setItem(OK, '1'); } catch (e) {} m.close(); };
    row.append(go, stay); p.append(msg, row);
    const more = el('button', BTN2 + ';font-size:13px', '기록 코드로 옮기기'); more.className = 'keepMore'; more.onclick = () => { m.close(); panel(); }; p.appendChild(el('div', 'text-align:center')).appendChild(more);
  }
  function ui() {
    try {
      const s = document.getElementById('btnStore');
      if (s && !document.getElementById('btnKeep')) { const b = document.createElement('button'); b.className = s.className; b.id = 'btnKeep'; b.textContent = '기록'; b.onclick = () => panel(); s.after(b); }
    } catch (e) {}
    if (R.hash) toast(R.hash.got ? `기록을 이어받았어요 (판 ${R.hash.runs})` : R.hash.why === 'more' ? `이 브라우저 기록(판 ${R.hash.runs})이 더 많아 그대로 두었어요` : '주소의 기록을 읽지 못했어요: ' + R.hash.why);
    let ok = false; try { ok = localStorage.getItem(OK) === '1'; } catch (e) {}
    if (INAPP && !ok && !(window.claude && typeof window.claude.use === 'function')) notice();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ui); else setTimeout(ui, 0);
  return { encode, decode, panel, notice, external, info: () => JSON.parse(JSON.stringify(R)), LIM };
})();
