/* 저장과 광고 — 게임 본체와 분리한 모듈.
   나중에 서버 저장이나 실제 광고 SDK(앱인토스 등)로 바꿀 때 이 파일의 adapter / provider 만 갈아 끼운다. */
window.Store = (() => {
  const KEY = 'dragon_road_save_v3', OLD = 'dragon_road_save_v2';   // v2(드래곤 컨셉) 저장은 지우지 않고 남긴다 (되돌리기용)
  // 저장 방식. 서버 연동 시 같은 모양(load/save/loadOld)의 객체로 교체한다.
  // v25: 저장이 깨져도 버티기 — 쓸 때마다 직전 저장 한 벌을 KEY_bak 에 두고, 읽기에 실패하면 백업에서 되살림. 둘 다 안 되면 깨진 원본을 KEY_broken 에 남기고 새로 시작
  const BAK = KEY + '_bak', BROKEN = KEY + '_broken';
  const parse = (s) => { if (!s) return null; try { const d = JSON.parse(s); return d && typeof d === 'object' && !Array.isArray(d) && d.v === 3 ? d : undefined; } catch (e) { return undefined; } };   // null = 없음, undefined = 깨짐
  let adapter = {
    // v50: 저장소 접근 자체가 막힌 환경(예외)에서도 시작되게 전체를 try 로. 쓰기만 막힌 곳은 시험 쓰기로 알아냄
    load() { try { try { localStorage.setItem(KEY + '_test', '1'); localStorage.removeItem(KEY + '_test'); } catch (e) { noSave(); }
      const raw = localStorage.getItem(KEY), d = parse(raw); if (d !== undefined) return d;
      const b = parse(localStorage.getItem(BAK)); try { localStorage.setItem(BROKEN, raw); } catch (e) {} if (b) { status = status || 'backup'; return b; } status = status || 'reset'; return null;
    } catch (e) { blocked = true; noSave(); return null; } },
    loadOld() { try { return JSON.parse(localStorage.getItem(OLD) || 'null'); } catch (e) { return null; } },
    save(data) { if (blocked) return false; try { const prev = localStorage.getItem(KEY); if (prev && parse(prev)) localStorage.setItem(BAK, prev); localStorage.setItem(KEY, JSON.stringify(data)); return true; } catch (e) { noSave(); return false; } },
  };
  let status = null;   // 'backup' = 백업에서 되살림, 'reset' = 못 읽어 새로 시작, 'nosave' = 저장할 수 없음 (게임이 한 번 알림)
  let blocked = false, told = false;   // v50: blocked = 읽기가 막혔던 판은 쓰지도 않음(못 읽은 옛 저장을 덮어쓰지 않게), told = 저장 불가는 한 번만 알림
  function noSave() { if (!told) { told = true; status = 'nosave'; } }
  // 칸마다 기본값과 같은 꼴인지 검사해 틀린 칸은 기본값으로 (null·문자·배열 섞임 대비). 기본값에 없는 열쇠(도감·임무 칸 등)는 그대로 둔다
  function fix(def, v) { if (Array.isArray(def)) return Array.isArray(v) ? v : def.slice();
    if (def === null) return v === null || typeof v === 'number' ? v : null;
    if (typeof def === 'object') { if (!v || typeof v !== 'object' || Array.isArray(v)) return JSON.parse(JSON.stringify(def)); const r = JSON.parse(JSON.stringify(def)); for (const k of Object.keys(v)) r[k] = k in def ? fix(def[k], v[k]) : v[k]; return r; }
    if (typeof def === 'number') return typeof v === 'number' && isFinite(v) ? v : def;
    return typeof v === typeof def ? v : def; }
  const E5 = () => ({ fire: 0, water: 0, elec: 0, wind: 0, dark: 0 });
  const DR = () => ({ fire: { n: 0, at: '' }, water: { n: 0, at: '' }, elec: { n: 0, at: '' }, wind: { n: 0, at: '' }, dark: { n: 0, at: '' }, blue: { n: 0, at: '' } });
  const blank = () => ({ v: 3, gold: 0, up: {}, unlock: {}, dex: {}, missions: {}, lore: {}, rumor: {}, rumorMiss: 0, story: {}, seen: {}, sound: true, fxLow: false,
    ki: E5(), orbs: Object.assign({ empty: 0, rainbow: 0 }, E5()), imugi: 0, dragons: DR(), orbQuest: { idx: 0, base: null }, carry: 0,
    stats: { runs: 0, kills: 0, kills_fire: 0, kills_water: 0, kills_elec: 0, kills_wind: 0, bosses: 0, elites: 0, marks: 0, years: 0, bestYear: 0, bestTime: 0, maxStage: 0, maxLv: 0, dex: 0, imugiTotal: 0, luckA: 0, luckB: 0, luckC: 0, dragons: 0, kinds: 0 },
    shoot: { stage: 0, best: {} }, charm: [], suryeon: 0, deep: {}, study: {}, met: {}, loss: { t: -1, n: 0 }, noHelp: false, v65: 0, su64: 0, kiBuy: 0, kiDark: 1, orbBuy: { n: 0, rights: 0, q: 0 }, store: { items: [], bought: [], next: {} } });   // v24: kiDark 남은 검은 기운 바꾸기, orbBuy 산 빈 구슬·살 권리·첫 용 뒤 끝낸 구슬 임무, store 산신령 가게(칸·산 칸·다음 판 큰 부적)   // v20: charm 지난번 부적, suryeon 수련 단, kiBuy 남은 기운 바꾸기
  let data = blank();
  function norm(d) { const r = fix(blank(), d); for (const k of Object.keys(r.dragons)) r.dragons[k] = fix({ n: 0, at: '' }, r.dragons[k]); return r; }
  function load() {
    TB.rev = revNow();   // 탭 사이: 읽은 때의 rev
    const d = adapter.load(); data = blank(); CL.had = CL.had || !!(d && d.v === 3);
    if (d && d.v === 3) data = norm(d);
    else { const o = adapter.loadOld && adapter.loadOld();
      // 옛 v2 저장: 골드·영구 성장 단계·소리·효과 설정·카드 해금만 옮긴다 (도감·임무·비법서·기억은 새로 시작)
      if (o && o.v === 2) { data.gold = o.gold || 0; data.up = Object.assign({}, o.up); data.unlock = Object.assign({}, o.unlock); if (o.sound !== undefined) data.sound = o.sound; data.fxLow = !!o.fxLow; data.migratedGold = data.gold; save(); } }
    TB.base = JSON.stringify(data);
    return data; }
  // v34b 시험 모드: hold() 동안은 저장을 쓰지 않고(save 는 아무 일도 안 함), release() 때 hold 직전 값으로 되돌림
  let held = null;
  function save() { if (held) return true; sync(); const r = adapter.save(data); if (r) tabPost(); if (CL.on) { setMeta(); if (CL.st !== 'ready') CL.dirty0 = true; if (CL.pend) CL.pendDirty = true; queue(); } return r; }   // 계정 저장: 이 기기 시각을 적고 묶어 올림(window.claude 없으면 전과 같음)
  // v65: 저장 꼴을 바꾸기 전 원본 한 벌을 KEY_<이름> 에 남김(이미 있으면 덮지 않음). back = 그 벌로 되돌리고 다시 읽음
  function keep(tag) { try { const k = KEY + '_' + tag, raw = localStorage.getItem(KEY); if (raw && !localStorage.getItem(k)) localStorage.setItem(k, raw); return !!localStorage.getItem(k); } catch (e) { return false; } }
  function back(tag) { try { const raw = localStorage.getItem(KEY + '_' + tag); if (!parse(raw)) return false; localStorage.setItem(KEY, raw); load(); return true; } catch (e) { return false; } }
  // 계정 저장(아티팩트 db, 01c). window.claude 가 있을 때만 돎 — 없으면 아래는 아무것도 하지 않음(저장 동작 그대로).
  //  가까운 사본 = 위 adapter(localStorage, _bak 그대로). 계정 문서 data/users/<id>/save = { v: 1, at: 바뀐 시각(ms), runs: 판 수, save: 저장 JSON 글 }.
  //  읽기가 확실히 답하기 전(캐시의 "없음", 시간 초과, 오류)에는 절대 쓰지 않음. 한 문서에 한 번에 한 쓰기, 값이 바뀔 때만, 2.5초 묶음(홈·창 숨김 때 바로).
  //  고르기: 이 기기에 저장 없음 → 계정 것(이 기기에서 그새 판을 더 했으면 판 수가 많은 쪽) / 둘 다 있음 → 바뀐 시각(이 기기 시각은 KEY_cloud) 이 새 쪽 / 읽는 동안 이 기기에서도 바뀌었거나 시각이 없으면 판 수가 많은 쪽(같으면 이 기기)
  const META = KEY + '_cloud';
  const CL = { on: !!(window.claude && typeof window.claude.use === 'function'), st: 'off', ref: null, had: false, at0: 0, dirty0: false, last: null, busy: false, again: false, timer: 0, pend: null, pendDirty: false, hook: null, waits: [], no: false, big: false, retry: 0, n: 0 };
  const metaAt = () => { try { const m = JSON.parse(localStorage.getItem(META) || 'null'); return m && typeof m.at === 'number' ? m.at : 0; } catch (e) { return 0; } };
  const setMeta = () => { try { localStorage.setItem(META, JSON.stringify({ at: Date.now() })); } catch (e) {} };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const tmo = (p, ms) => Promise.race([p, new Promise((_, rj) => setTimeout(() => rj({ code: 'timeout' }), ms))]);
  const runsOf = (d) => (d && d.stats && d.stats.runs) || 0;
  function settle(st) { CL.st = st; const w = CL.waits; CL.waits = []; w.forEach((f) => { try { f(); } catch (e) {} }); }
  async function cloudStart(hook) {
    CL.hook = hook;
    if (!CL.on || CL.st !== 'off') return;
    CL.st = 'wait'; CL.at0 = metaAt();
    let db = null, user = null, id = null;
    try { [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]); } catch (e) {}
    if (!db || !user) return settle('off');
    try { id = await user.id(); } catch (e) {}
    if (!id) return settle('off');
    try { CL.ref = db.doc('data/users/' + id + '/save'); } catch (e) { return settle('off'); }
    for (let k = 0; k < 4; k++) {
      try {
        const s = await tmo(CL.ref.get(), 10000), cache = !!(s.metadata && s.metadata.fromCache);
        if (cache && (k < 3 || !s.exists)) { await sleep(3000); continue; }   // 캐시는 믿지 않고 다시 읽음(마지막에 캐시에 있는 것만 받아들임)
        return took(s.exists ? s.data() : null);
      } catch (e) { if (e && (e.code === 'invalid_argument' || e.code === 'not_granted' || e.code === 'revoked' || e.code === 'capability_disabled' || e.code === 'capability_removed')) return settle('off'); await sleep(3000); }
    }
    settle('off');   // 끝내 답이 없음: 이번에는 이 기기에만(쓰지 않음)
  }
  function took(b) {
    const c = b && typeof b.save === 'string' ? parse(b.save) || null : null;
    let use = false;
    if (c) {
      if (!CL.had) use = runsOf(c) >= runsOf(data);   // 이 기기는 빈 채로 시작(앱을 껐다 켬 등): 시작할 때 저절로 쓴 것(옮기기 등)은 셈하지 않고, 판 수가 같으면 계정 것
      else if (CL.dirty0 || !CL.at0) use = runsOf(c) > runsOf(data);
      else use = (+b.at || 0) > CL.at0;
      if (use && JSON.stringify(norm(c)) === JSON.stringify(data)) use = false;
    }
    CL.last = b && typeof b.save === 'string' ? b.save : null;
    if (use) { CL.pend = c; CL.pendDirty = false; }
    settle('ready');
    if (use) { if (CL.hook) CL.hook(); }
    else queue(true);
  }
  // 늦게 온 계정 기록을 끼움(홈에서). 그 사이 이 기기에서 판을 더 했으면(판 수가 같거나 많으면) 이 기기 것을 남기고 올림
  function cloudApply() {
    if (!CL.pend || held) return false;
    const c = CL.pend; CL.pend = null;
    if (CL.pendDirty && runsOf(data) >= runsOf(c)) { queue(true); return false; }
    fill(data, norm(c)); if (adapter.save(data)) tabPost(); setMeta(); status = status || 'cloudin';   // 탭 사이: 제자리 바꾸기 + rev
    return true;
  }
  function queue(fast) {
    if (!CL.on || CL.st !== 'ready' || CL.pend || held || CL.no) return;
    clearTimeout(CL.timer); CL.timer = setTimeout(push, fast ? 0 : 2500);
  }
  async function push() {
    if (CL.st !== 'ready' || CL.pend || held || CL.no) return;
    if (CL.busy) { CL.again = true; return; }
    const s = JSON.stringify(data);
    if (s === CL.last) return;
    if (s.length > 240000) { if (!CL.big) { CL.big = true; status = status || 'cloudbig'; } return; }
    CL.busy = true;
    try { await CL.ref.set({ v: 1, at: metaAt() || Date.now(), runs: runsOf(data), save: s }); CL.last = s; CL.n++; CL.retry = 0; }
    catch (e) {
      const k = e && e.code;
      if (k === 'invalid_argument' || k === 'not_granted' || k === 'revoked' || k === 'quota_exceeded' || k === 'capability_disabled' || k === 'capability_removed') { CL.no = true; status = status || 'cloudno'; }
      else if (++CL.retry < 5) setTimeout(() => queue(), 4000 * CL.retry);
    }
    CL.busy = false;
    if (CL.again) { CL.again = false; queue(); }
  }
  if (CL.on) {
    try { document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') queue(true); }); window.addEventListener('pagehide', () => queue(true)); } catch (e) {}
  }
  function whenCloud(f, ms) {
    if (CL.st !== 'wait') return f();
    let done = false; const g = () => { if (!done) { done = true; f(); } };
    CL.waits.push(g); setTimeout(g, ms);
  }
  // 탭 사이(2026-12-23 탭간 저장유실): 저장 열쇠 옆 KEY_rev = "탭 번호:쓴 횟수". 다른 탭이 쓴 것을 알면(storage 이벤트·누르기 전·다시 보일 때·쓰기 직전)
  //  저장소에서 다시 읽고 이 탭이 그새 바꾼 것만 얹음(merge3). 메모리 객체(data)는 바꾸지 않고 안을 채움(fill) — 함수가 잡아 둔 sv 가 그대로 맞음.
  //  합치기: 이 탭이 안 바꾼 칸 = 다른 탭 것, 바꾼 수 = 다른 탭 값 + 이 탭이 더한 몫(best·max 로 시작하는 칸 아래는 큰 쪽), 그 밖 = 이 탭 것
  const REV = KEY + '_rev', TABID = (Date.now() % 1e9).toString(36) + '-' + Math.floor((performance.now() * 1000) % 1e6).toString(36);
  const TB = { rev: null, base: null, n: 0, hook: null };
  const revNow = () => { try { return localStorage.getItem(REV); } catch (e) { return null; } };
  const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  function merge3(b, m, t, big) {
    if (same(m, b)) return t;
    if (isObj(m) && isObj(t)) {
      const r = {}, B = isObj(b) ? b : {};
      for (const k of new Set([...Object.keys(t), ...Object.keys(m)])) {
        if (!(k in m)) { if (!(k in B)) r[k] = t[k]; continue; }   // 이 탭이 지운 칸은 지움
        if (!(k in t)) { if (!(k in B) || !same(m[k], B[k])) r[k] = m[k]; continue; }   // 다른 탭이 지운 칸: 이 탭이 바꿨을 때만 남김
        r[k] = merge3(B[k], m[k], t[k], big || /^(best|max)/i.test(k));
      }
      return r;
    }
    if (typeof m === 'number' && typeof b === 'number' && typeof t === 'number') return big ? Math.max(m, t) : t + (m - b);
    return m;
  }
  function fill(dst, src) {
    for (const k of Object.keys(dst)) if (!(k in src)) delete dst[k];
    for (const k of Object.keys(src)) { const v = src[k]; if (isObj(v) && isObj(dst[k])) fill(dst[k], v); else dst[k] = isObj(v) || Array.isArray(v) ? JSON.parse(JSON.stringify(v)) : v; }
  }
  function sync() {
    const cur = revNow();
    if (cur === TB.rev) return false;
    let raw = null;
    try { raw = localStorage.getItem(KEY); } catch (e) { return false; }
    TB.rev = cur;
    const t = parse(raw);
    if (!t) return false;   // 다른 탭 저장이 없거나 깨짐: 이 탭 것을 그대로(다음 저장이 씀)
    const T = norm(t);
    if (held) held = JSON.stringify(T);   // 시험 모드: 끝나면 돌아갈 사본을 새 기록으로
    else if (TB.base) fill(data, merge3(JSON.parse(TB.base), JSON.parse(JSON.stringify(data)), T));
    else fill(data, T);
    TB.base = JSON.stringify(T);
    if (TB.hook) setTimeout(() => { try { TB.hook(); } catch (e) {} }, 0);
    return true;
  }
  function tabPost() {
    TB.n++; TB.rev = TABID + ':' + TB.n;
    try { localStorage.setItem(REV, TB.rev); } catch (e) {}
    TB.base = JSON.stringify(data);
  }
  try {
    window.addEventListener('storage', (e) => { if (!e.key || e.key === REV || e.key === KEY) sync(); });
    for (const ev of ['pointerdown', 'touchstart', 'keydown', 'click', 'focus']) window.addEventListener(ev, () => sync(), true);   // 누르기 전에 최신으로(구매가 옛 값으로 덮지 않게)
    document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); });
    window.addEventListener('pageshow', () => sync());
  } catch (e) {}
  return { load, save, keep, back, sync, onSync(f) { TB.hook = f; }, cloudStart, cloudApply, whenCloud, cloudWait: () => CL.st === 'wait', cloudFlush: () => queue(true), cloudState: () => ({ on: CL.on, st: CL.st, n: CL.n, no: CL.no, pend: !!CL.pend }), get data() { return data; }, setAdapter(a) { adapter = a; }, reset() { data = blank(); save(); }, hold() { if (!held) held = JSON.stringify(data); }, release() { if (held) { data = JSON.parse(held); held = null; } }, get held() { return !!held; }, takeStatus() { const s = status; status = null; return s; } };
})();

window.Ads = (() => {
  // 테스트용 광고: 3초짜리 가짜 광고 화면을 보여 주고 보상을 준다.
  // 실제 SDK 를 붙일 때는 setProvider({ showRewarded(placement) => Promise<boolean> }) 로 교체한다.
  const testProvider = {
    showRewarded(placement) {
      return new Promise((resolve) => {
        const el = document.getElementById('adLayer'), bar = document.getElementById('adBar'), txt = document.getElementById('adText');
        if (!el) return resolve(true);
        el.classList.add('on'); let t = 0; const total = window.__adFast ? 0.1 : 3;
        txt.textContent = '테스트 광고 (' + placement + ')';
        const iv = setInterval(() => { t += 0.1; bar.style.width = Math.min(100, (t / total) * 100) + '%'; if (t >= total) { clearInterval(iv); el.classList.remove('on'); bar.style.width = '0%'; resolve(true); } }, 100);
      });
    },
  };
  let provider = testProvider;
  return { showRewarded: (placement) => provider.showRewarded(placement).catch(() => false), setProvider(p) { provider = p; }, isTest: () => provider === testProvider };
})();
