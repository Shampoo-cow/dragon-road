/* 용이 되는 길 — 게임 본체. 수치와 목록은 data.js, 저장과 광고는 core.js 에 있다. */
(() => {
  'use strict';
  const D = window.DATA,
    Store = window.Store,
    Ads = window.Ads,
    SP = window.SPRITES;
  const $ = (id) => document.getElementById(id);
  const cv = $('game'),
    ctx = cv.getContext('2d');
  const TAU = Math.PI * 2;
  const rand = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, k) => a + (b - a) * k;
  const dist2 = (ax, ay, bx, by) => {
    const dx = ax - bx,
      dy = ay - by;
    return dx * dx + dy * dy;
  };
  const pick = (arr) => arr[(Math.random() * arr.length) | 0];
  const angDiff = (a, b) => {
    let d = (a - b) % TAU;
    if (d > Math.PI) d -= TAU;
    if (d < -Math.PI) d += TAU;
    return d;
  };
  const fmtTime = (t) => `${String((t / 60) | 0).padStart(2, '0')}:${String((t % 60) | 0).padStart(2, '0')}`;
  const FONT = "'Jua','Apple SD Gothic Neo','Malgun Gothic','Noto Sans KR',sans-serif";
  const ELC = {
    fire: '#ff7a3c',
    water: '#4db5ff',
    elec: '#ffd93b',
    wind: '#5fd3b0',
    dark: '#8a5cc8',
    none: '#d8cdbd',
    ink: '#d8cdbd',
    star: '#f2cf72'
  }; // v52 ink = 먹 칼날 피해 숫자(글자 테두리가 짙어 먹색은 안 읽힘 → 종이색)
  const EL4 = ['fire', 'water', 'elec', 'wind'];

  // ---------- 그림 ----------
  const A = {},
    white = {},
    GLOW = {};
  let CLOUD = null;
  function makeGlow(rgb) {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const x = c.getContext('2d'),
      g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, `rgba(${rgb},1)`);
    g.addColorStop(0.35, `rgba(${rgb},0.55)`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    x.fillStyle = g;
    x.fillRect(0, 0, 64, 64);
    return c;
  }
  function makeCloud() {
    const c = document.createElement('canvas');
    c.width = 460;
    c.height = 210;
    const x = c.getContext('2d');
    for (const [px, py, r] of [
      [120, 120, 80],
      [200, 95, 95],
      [290, 115, 85],
      [360, 130, 60],
      [80, 135, 55],
      [240, 135, 90]
    ]) {
      const g = x.createRadialGradient(px, py, 0, px, py, r);
      g.addColorStop(0, 'rgba(255,255,255,0.95)');
      g.addColorStop(0.6, 'rgba(255,255,255,0.55)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g;
      x.fillRect(px - r, py - r, r * 2, r * 2);
    }
    return c;
  }
  const SHEETS = {
    items: ['ink/items_ink.webp', 96],
    inkmark: ['ink/inkmark.webp', 192],
    icons0: ['ink/icons.webp', 96],
    icons1: ['ink/icons2.webp', 96],
    icons2: ['ink/icons3.webp', 96],
    icons3: ['ink/icons4_4x4.webp', 96],
    icons4: ['ink/icons5_4x4.webp', 96],
    f8: ['ink/f8_body.webp', 192],
    f9: ['ink/f9_breath.webp', 192],
    f6: ['ink/f6_ink_v22.webp', 192],
    f7: ['ink/f7_ink_v24.webp', 192],
    ground: ['ground_ink.jpg', 512],
    ink0: ['ink0.webp', 384],
    ink1: ['ink1.webp', 384],
    ink2: ['ink/ink2.webp', 384],
    ink3: ['ink/ink3.webp', 384],
    ink4: ['ink/ink4.webp', 384],
    ink3x: ['ink/ink3x.webp', 384],
    gdec3: ['ink/gdec_dry.webp', 256],
    gdec: ['ink/gdec_v22.webp', 256],
    inkfx: ['ink/inkfx_v22.webp', 256], // v22: 칸 가장자리에서 잘린 붓질을 흐려 곧은 끝선 없앰
    // (옛 장식 deco0~4 는 v19c 부터 읽지 않음)
    f1: ['ink/f1_ink_v24.webp', 192],
    f2: ['ink/f2_ink_v24.webp', 192],
    f3: ['ink/f3_ink_v24.webp', 192],
    f4: ['ink/f4_ink_v22.webp', 192],
    f5: ['ink/f5_ink_v22.webp', 192]
  };
  const ON60 = !/[?&]ink5[6789](=|&|$)/.test(location.search); // v60: 1부 불·번개 기술을 먹선으로(그림만). ?ink59 = v59 모습
  if (ON60) {
    SHEETS.p1ink = ['ink/ink60_p1.webp', 192];
    SHEETS.p1elec = ['ink/ink60_elec.webp', 384];
  }
  const ON61 = ON60 && !/[?&]ink60(=|&|$)/.test(location.search); // v61: 1부 바람·물·조합·숨은 기술을 먹선으로(그림만). ?ink60 = v60 모습
  const ON62 = ON61 && !/[?&]ink61(=|&|$)/.test(location.search); // v62: 1부 성장할 때 터지는 큰 문양을 먹 튐 + 붓 고리로(그림만). ?ink61 = v61 모습
  const ON63 = ON62 && !/[?&]ink62(=|&|$)/.test(location.search); // v63: 먹이 색·형상을 가리던 칸의 획을 가늘게, 청룡 별 끝은 청자색(그림만). ?ink62 = v62 모습
  if (ON61) {
    SHEETS.p1wet = [ON63 ? 'ink/ink63_p1b.webp' : 'ink/ink61_p1.webp', 192];
    SHEETS.p1big = [ON63 ? 'ink/ink63_big.webp' : 'ink/ink61_big.webp', 256];
    if (ON63) SHEETS.p1ink = ['ink/ink63_p1a.webp', 192];
    if (ON63 && !/[?&]blade73(=|&|$)/.test(location.search)) SHEETS.blade74 = ['ink/blade74.webp', 192]; // v74b: 바람 칼날 칸을 좌우로 뒤집어 볼록한 날이 앞. ?blade73 = 옛(거꾸로) 모습
  }
  for (const k of ['baby', 'imugi_1', 'imugi_2', 'imugi_3', 'imugi_4']) SHEETS['an_' + k] = ['anim/an_' + k + '_v25.webp', 0]; // v30: 단계별 시트(이동+멈춤), 단계마다 필요할 때(imgRank) 받음
  SHEETS.icons5 = ['ink/icons6_v24.webp', 96];
  // D: 흑룡 카드 3장 + 기운 폭주는 처음부터 먹빛으로 그린 아이콘(필터 없음). 열쇠 = data.js 의 icon 배열 그 자체라 카드·교체·HUD·도감이 모두 같은 그림
  const IK = window.INK53 || {},
    N58 = window.INK58 || { ready: () => false }, // v58 먹선 3차(하늘 길만)
    N57 = window.INK57 || { ready: () => false }, // v57 화·수·풍 먹선(하늘 길만)
    S54 = window.STAR54 || { on: false },
    S69 = window.STAR69 && window.STAR69.on ? window.STAR69 : null, // v69 청룡
    STARV = () => !!(G && G.sky && G.sky.id === 'blue'); // 지금 하늘 판 청룡. v56 = 먹 별자리(S54.on), ?blue54 = v54 쪽빛·금 별자리
  const NIC = new Map(['br_dark', 'sd_a', 'sd_b', 'surge'].map((k, i) => [D.SKILLS[k].icon, [5, i]]));
  SHEETS.icons9 = [S54.on ? (S54.jade ? 'ink/icons9_v63.webp' : 'ink/icons9_v56.webp') : 'ink/icons9_v54.webp', 96];
  ['br_blue', 'sb_a', 'sb_b'].forEach((k, i) => NIC.set(D.SKILLS[k].icon, [9, i])); // 청룡 기술 아이콘 세 개
  const MON = window.MON,
    DECO = window.DECO,
    OCT_COL = [2, 1, 0, 1, 2, 3, 4, 3],
    OCT_FACE = [1, 1, 1, -1, -1, -1, 1, 1];
  const whiteOf = (k) => white[k] || (white[k] = tinted(A[k], '#fff'));
  const tintOf = (k, sfx, color) => white[k + sfx] || (white[k + sfx] = tinted(A[k], color));
  let QS = 1,
    LOWFX = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 2,
    slowT = 0,
    frameMs = 16,
    LOWA = LOWFX ? 0 : 1,
    FRDT =
      1 /
      60; /* v27b: LOWA = 먹 층·틀 나무·그림자·대기의 진하기 — 효과 약하게로 바뀌면 0.6초에 걸쳐 0으로(전: 한 프레임에 사라짐) */ /* v25: 약한 기기는 처음부터 효과 약하게(어차피 1.5초 끊긴 뒤 자동으로 바뀌던 것) */ // 화질 자동 조절: 느리면 해상도와 효과를 낮춘다
  const IT = { gemB: 0, gemG: 1, gemR: 2, heart: 3, meat: 4, chest: 5, magnet: 6, coin: 7, rift: 8, peach: 9, pouch: 10, orb: 11 };
  const L = D.LUCK,
    KI = D.KI,
    KI5 = ['fire', 'water', 'elec', 'wind', 'dark'];
  // 이무기 그림 열쇠: 0단계는 새끼 뱀(d_baby, 옛 그림 임시), 1~4단계는 무속성 이무기 (나) 시트 imugi_n
  const dragonKey = (form, stage) => {
    if (stage === 0) return 'baby';
    let s = stage;
    while (s > 1 && !A['d_imugi_' + s]) s--;
    return `imugi_${s}`;
  }; // v25: 아직 못 받은 단계는 아래 단계 그림
  const curForm = () => (G.p.stage === 0 ? 'baby' : G.p.form);
  const stageName = (st) => D.STAGES[st].name;
  // v25: 조사 고르기 (받침 있으면 '으로'·'이', 없거나 ㄹ 받침이면 '로' / 없으면 '가')
  const jong = (w) => {
    const c = String(w).charCodeAt(String(w).length - 1) - 0xac00;
    return c >= 0 && c <= 11171 ? c % 28 : 0;
  };
  const ro = (w) => w + (jong(w) === 0 || jong(w) === 8 ? '로' : '으로');
  // v64 1부 보스 관문: 단계의 년수 끝(100·300·550·800·1000년)에 닿으면 그 단계 우두머리를 잡기 전까지 년수·성장·다음 단계가 멈춤.  ?nogate = v63 흐름
  const GATE = !/[?&](nogate|v63)(=|&|$)/.test(location.search);
  // v65 1차: 센 우두머리 + 카드 제한 + 관문 공부·깊은 수련(숫자는 D.GROW).  ?v64 = 모두 끔 · ?oldboss = 우두머리 세기만 v64 · ?nocardcap = 카드 제한만 끔
  const ON65 = GATE && !/[?&]v64(=|&|$)/.test(location.search),
    BOSS65 = ON65 && !/[?&]oldboss(=|&|$)/.test(location.search),
    CAP65 = ON65 && !/[?&]nocardcap(=|&|$)/.test(location.search);
  // v66: 진 화면·성장 화면의 ? 안내, '다음에 살 것' 머리말, 모인 엽전 글, 산 알림 자리, 물기 범위 획 없앰.  ?v65 = 모두 끔
  const ON66 = ON65 && !/[?&]v65(=|&|$)/.test(location.search);
  // v67(1부만): 화염 숨결 한 가닥 · 불씨탄 폭발 / 물방울탄 관통 / 바람 칼날 연사. 값은 D.P67.  ?fire66 = 숨결만 · ?shot66 = 세 탄만 v66 값 · ?tri66 = 삼재 합일만 · ?v66 = 모두
  const ON67 = ON66 && !/[?&]v66(=|&|$)/.test(location.search),
    JET67 = ON67 && !/[?&]fire66(=|&|$)/.test(location.search),
    SHOT67 = ON67 && !/[?&]shot66(=|&|$)/.test(location.search);
  // v68: 구조물(나무·바위·집·봉우리) 시트를 얇은 먹선 윤곽이 있는 것으로(그림만, 칸 배치·크기 같음. tools/outline68.py 가 만듦).  ?v67 = 전 그림
  const ON68 = ON67 && !/[?&]v67(=|&|$)/.test(location.search);
  if (ON68) for (const k of ['ink0', 'ink1', 'ink2', 'ink3', 'ink4', 'ink3x']) SHEETS[k] = ['ink/' + k + '_line.webp', 384];
  const F73 = !/[?&]v72(=|&|$)/.test(location.search); // v73 필드 수묵(그림만): 종이 색·결·가장자리 농담(1~5탄), 1탄 번짐·풀 획·먹 점, 1탄 지형 붓 수묵 시트(ink0b).  ?v72 = 전 필드
  if (F73) SHEETS.ink0 = ['ink/ink0b.webp', 384]; // v73 2단계: 1탄 지형 8칸 붓 수묵(칸 배치·판정 같음)
  const PA73 = 0.75, // v73: 1탄 지나가는 지형(0줄) 그리는 세기 — 적·탄이 그 위를 지나므로 옅게(dbg.pa73 로 바꿔 잼)
    POND73 = 0.55, // v73: 1탄 연못 세기(dbg.pond73, 전 0.75) — 새 연못은 물이 짙은 먹이라 옅게(연잎·연꽃 선이 읽히는 가장 옅은 값)
    SAT73 = 0.25, // v73a 재작업: 종이 채도 낮춤 세기(전 0.45) — 한지의 따뜻한 빛을 남김
    FT73 = 0.6; // v73: 1탄 양옆 틀 나무 세기(전 0.9) — 새 버들·바위는 진해서
  const F74 = F73 && !/[?&]v73(=|&|$)/.test(location.search); // v74a 필드 수묵 2~5탄(그림만): 새 지형 시트 ink1b~ink4b·ink3xb + 1탄 그리기 처리를 탄마다.  ?v73 = 2~5탄만 v73a 모습
  if (F74) {
    SHEETS.ink4v = SHEETS.ink4; // v74a: 2부 하늘 바닥은 옛 ink4 그대로(따로 받음)
    for (const k of ['ink1', 'ink2', 'ink3', 'ink4', 'ink3x']) SHEETS[k] = ['ink/' + k + 'b.webp', 384];
  }
  // v70 조합 전용 칸(1부): 조합 카드(req 가 있는 공격 카드)는 공격 칸 5개를 안 먹고 D.COMBO.slots 칸에 들어감. 다 찼으면 조합끼리 교체.  ?v69 = 전(공격 칸을 함께 씀)
  const SLOT70 = ON68 && !/[?&]v6[89](=|&|$)/.test(location.search),
    isCombo = (k) => SLOT70 && !!D.SKILLS[k] && !!D.SKILLS[k].req && D.SKILLS[k].kind === 'w';
  // v71(1부): 우두머리는 그 단계 년수의 70%(D.GROW.bossAt)에 한 번만. 전 = 100초마다 다시.  ?v70 = 전
  const ON71 = SLOT70 && BOSS65 && !/[?&]v70(=|&|$)/.test(location.search);
  // v71b 우두머리 패턴 18가지(03 brain71, 05 drawBz71). ?v71a = v71a(70% 등장·한 번만은 그대로, 패턴은 옛것)
  const ON71B = ON71 && !/[?&]v71a(=|&|$)/.test(location.search);
  // v72: 2부 하늘 판에서 속성 기술(1부 기술)을 얻음. ?v71 = 전. P72 = 지금 그리는 것이 속성 기술이 만든 것(하늘 판에서도 1부 먹선 그림)
  const ON72 = ON71 && !/[?&]v71(=|&|$)/.test(location.search);
  // v74c(1부): 관문에서 미뤄 두는 세월·상자 한도(D.GROW.carry).  ?v74h = 전(끝없이 쌓임)
  const ON74H = ON71 && !!D.GROW.carry && !/[?&]v74h(=|&|$)/.test(location.search);
  // v74d(1부): 관문에서 미뤄 두는 경험 한도(D.GROW.carry.xp 레벨치).  ?v74x = 전(끝없이 쌓임)
  const ON74X = ON71 && !!D.GROW.carry && D.GROW.carry.xp != null && !/[?&]v74x(=|&|$)/.test(location.search);
  // 공유용 판(지인 테스트, index_share.html 이 window.DR_SHARE = true): 하늘 길 시험 모드·?sky=any 를 막음(09_skyroad.js). 개발용 index.html 은 플래그 없음
  const SHARE = !!window.DR_SHARE;
  let P72 = false;
  // v67 삼재 합일: 속성(불·물·번개·바람) 기술의 각성만 셈. 글도 함께 바꿈.  ?tri66 = 전처럼 아무 각성이나 둘
  if (ON67 && !/[?&]tri66(=|&|$)/.test(location.search)) {
    const T = D.P67.trinity;
    D.HIDDEN.triEl = T;
    D.HIDDEN.hint.riddle.trinity = T.riddle;
    D.HIDDEN.hint.near.trinity = T.near;
    D.RUMOR.text.h_trinity = T.rumor;
  }
  const PH67 = window.PH67; // v67: 2부 예비 시트(js/ultfx.js 맨 위)
  if (PH67.on) SHEETS.ph67 = ['ink/ph67.webp', 1];
  if (JET67) {
    SHEETS.p1jet = ['ink/ink67_breath.webp', 288];
    D.SKILLS.breath.desc = D.P67.breath.desc;
  }
  if (SHOT67) for (const k of ['fireball', 'waterbolt', 'blade']) D.SKILLS[k].desc = D.P67[k].desc;
  const nextYear = () => (G.p.stage < 4 ? D.STAGES[G.p.stage + 1].year : D.WIN_YEAR);
  // v25: 그림 받기 — 한 장마다 3번까지 다시 받음(두 번째부터 ?r=n). 첫 단계에 꼭 필요한 것(PLAY)을 받으면 홈을 띄우고, 나머지는 뒤에서 단계 순서로 4장씩.
  //  PLAY 가 끝내 실패하면 '다시 시도' 버튼. 나머지가 없을 때는 대신 그림(같은 칸 배치의 ink0, 아래 단계 이무기)이나 건너뛰기(아직 없는 적·우두머리)로 버틴다.
  const monTier = (() => {
    const m = {};
    for (const [k, e] of Object.entries(D.ENEMIES)) m[e.spr || k] = e.tier;
    for (const b of D.BOSSES) m['B_' + b.key] = b.tier;
    return m;
  })();
  function imageList() {
    const list = Object.entries(SHEETS).map(([k, v]) => [k, v[0]]);
    const useSP = (k) => k === 'baby' || k.startsWith('imugi_'),
      useMON = new Set([...Object.entries(D.ENEMIES).map(([k, e]) => e.spr || k), ...D.BOSSES.map((b) => 'B_' + b.key)]);
    for (const k of Object.keys(D.DRAGONS)) list.push(['dr_' + k, `ink/dragon_${k}_v24.jpg`]);
    for (let i = 0; i <= 5; i++) list.push(['gr_' + i, `ink/growth_${i}.webp`]);
    list.push(['ascendArt', 'ink/ascend.webp']);
    const alias = [],
      seen = {};
    for (const k of Object.keys(SP)) {
      if (!useSP(k)) continue;
      let f = SP[k].src || `d_${k}.webp`;
      if (/\/d_(baby|imugi_[1-4])\.webp$/.test(f)) f = f.replace('.webp', '_v25.webp');
      if (seen[f]) alias.push(['d_' + k, seen[f]]);
      else {
        seen[f] = 'd_' + k;
        list.push(['d_' + k, f]);
      }
    }
    for (const k of Object.keys(MON)) if (useMON.has(k)) list.push(['m_' + k, MON[k].src || `m_${k}.webp`]);
    return { list, alias };
  }
  const imgRank = (k) =>
    /^ink[1-4]v?$/.test(k) // v74a: ink4v(하늘 바닥 옛 그림)도 ink4 와 같은 때
      ? +k[3]
      : k.startsWith('d_imugi_')
        ? +k.slice(8) - 1
        : k.startsWith('an_imugi_')
          ? +k.slice(9)
          : k.startsWith('m_')
            ? monTier[k.slice(2)]
            : /^(dr_|gr_|ascendArt)/.test(k)
              ? 5
              : 0; // 0 = 첫 단계에 필요
  let LOAD = { n: 0, all: 1 };
  const IMG_MISS = new Set(),
    STUB = new Set(); // STUB = 대신 그림이 들어가 있는 열쇠
  function loadOne(k, f, tries = 3) {
    if (A[k] && !STUB.has(k)) return Promise.resolve(true);
    return new Promise((res) => {
      let n = 0;
      const go = () => {
        const im = new Image();
        im.onload = () => {
          const put = (v) => {
            A[k] = v;
            STUB.delete(k);
            IMG_MISS.delete(k);
            LOAD.n++;
            loadBar();
            res(true);
          };
          if (k.startsWith('d_') || !window.createImageBitmap) {
            return put(im);
          }
          createImageBitmap(im).then(put, () => put(im));
        };
        im.onerror = () => {
          if (++n < tries) setTimeout(go, 600 * n);
          else {
            IMG_MISS.add(k);
            res(false);
          }
        };
        im.src = 'assets/' + f + (n ? `?r=${n}` : '');
      };
      go();
    });
  }
  function loadBar() {
    const p = Math.min(1, LOAD.n / LOAD.all),
      f = $('ldFill'),
      t = $('ldText');
    if (f) f.style.width = (p * 100).toFixed(0) + '%';
    if (t && state === 'loading') t.textContent = `그림을 받는 중… ${(p * 100) | 0}%`;
  }
  function loadImages() {
    const { list, alias } = imageList(),
      play = list.filter(([k]) => imgRank(k) === 0),
      rest = list.filter(([k]) => imgRank(k) > 0).sort((a, b) => imgRank(a[0]) - imgRank(b[0]));
    const setAlias = () => {
      for (const [k, from] of alias) if (A[from]) A[k] = A[from];
    };
    LOAD = { n: play.filter(([k]) => A[k]).length, all: play.length };
    loadBar();
    return Promise.all(play.map(([k, f]) => loadOne(k, f))).then(() => {
      setAlias();
      if (A.ph67) PH67.set(A.ph67);
      const miss = play.filter(([k]) => !A[k] && k !== 'ph67' && k !== 'blade74').map(([, f]) => f); // v74b: 칼날 칸은 못 받아도 시작(옛 칸을 뒤집어 그림)
      if (miss.length) throw new Error(miss.join(', '));
      for (const k of ['ink1', 'ink2', 'ink3', 'ink4'])
        if (!A[k]) {
          A[k] = A.ink0;
          STUB.add(k);
        } // 받기 전 대신 그림(같은 칸 배치)
      let qi = 0;
      const next = () => {
        if (qi >= rest.length) return;
        const [k, f] = rest[qi++];
        loadOne(k, f).then((ok) => {
          setAlias();
          if (!ok) setTimeout(() => loadOne(k, f).then(setAlias), 20000);
          next();
        });
      };
      for (let i = 0; i < 4; i++) next();
    });
  }
  // 아직 못 받은 적은 같은(없으면 아래) 단계의 받은 적으로 바꿔 낸다 (느린 망·실패 대비)
  function enemyReady(type) {
    const d = D.ENEMIES[type];
    if (A['m_' + (d.spr || type)]) return type;
    for (let t = d.tier; t >= 0; t--) {
      const c = byTier[t].filter((k) => A['m_' + (D.ENEMIES[k].spr || k)]);
      if (c.length) return pick(c);
    }
    return type;
  }
  function tinted(img, color) {
    const c = document.createElement('canvas');
    c.width = img.width;
    c.height = img.height;
    const x = c.getContext('2d');
    x.drawImage(img, 0, 0);
    x.globalCompositeOperation = 'source-in';
    x.fillStyle = color;
    x.fillRect(0, 0, c.width, c.height);
    return c;
  }
  // v50: ctx.filter 가 없는 브라우저(사파리 계열)에서도 카드 창(CSS filter)과 같은 색이 나오게 합성만으로 미리 칠함. getImageData 는 파일로 열거나 격리된 틀에서 막힐 수 있어 안 씀
  /* CSS 필터 글 → 3×3 색 행렬 (앞에서부터 곱함). 쓰는 것: grayscale·brightness·sepia·hue-rotate(deg)·saturate */
  function filtMat(str) {
    let M = [1, 0, 0, 0, 1, 0, 0, 0, 1];
    const mul = (a, b) =>
      a.map((_, i) => {
        const r = (i / 3) | 0,
          c = i % 3;
        return a[r * 3] * b[c] + a[r * 3 + 1] * b[c + 3] + a[r * 3 + 2] * b[c + 6];
      });
    const R = 0.2126,
      G = 0.7152,
      B = 0.0722,
      sat = (s) => [
        R + (1 - R) * s,
        G * (1 - s),
        B * (1 - s),
        R * (1 - s),
        G + (1 - G) * s,
        B * (1 - s),
        R * (1 - s),
        G * (1 - s),
        B + (1 - B) * s
      ];
    for (const [, f, v] of str.matchAll(/([a-z-]+)\(([\d.]+)/g)) {
      const n = +v,
        c = Math.cos((n * Math.PI) / 180),
        s = Math.sin((n * Math.PI) / 180),
        q = 1 - n;
      M = mul(
        f === 'grayscale'
          ? sat(1 - n)
          : f === 'saturate'
            ? sat(n)
            : f === 'brightness'
              ? [n, 0, 0, 0, n, 0, 0, 0, n]
              : f === 'sepia'
                ? [
                    0.393 + 0.607 * q,
                    0.769 * (1 - q),
                    0.189 * (1 - q),
                    0.349 * (1 - q),
                    0.686 + 0.314 * q,
                    0.168 * (1 - q),
                    0.272 * (1 - q),
                    0.534 * (1 - q),
                    0.131 + 0.869 * q
                  ]
                : [
                    0.213 + c * 0.787 - s * 0.213,
                    0.715 - c * 0.715 - s * 0.715,
                    0.072 - c * 0.072 + s * 0.928,
                    0.213 - c * 0.213 + s * 0.143,
                    0.715 + c * 0.285 + s * 0.14,
                    0.072 - c * 0.072 - s * 0.283,
                    0.213 - c * 0.213 - s * 0.787,
                    0.715 - c * 0.715 + s * 0.715,
                    0.072 + c * 0.928 + s * 0.072
                  ],
        M
      );
    }
    return M;
  }
  /* 그림에 필터를 합성만으로 칠함 */
  function filtered(img, str, sx = 0, sy = 0, w = img.width, h = img.height) {
    const mk = () => {
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        return [c, c.getContext('2d')];
      },
      M = filtMat(str),
      LW = [0.3, 0.59, 0.11];
    const [oc, ox] = mk();
    ox.drawImage(img, sx, sy, w, h, 0, 0, w, h);
    for (let i = 0; i < 8; i++) ox.drawImage(oc, 0, 0); /* 겹쳐 그려 불투명하게(가장자리 색 그대로) */
    const [tc, tx] = mk(),
      sum = [mk(), mk()];
    for (const [, x] of sum) {
      x.fillStyle = '#000';
      x.fillRect(0, 0, w, h);
    }
    const op = (x, m, st) => {
        x.globalCompositeOperation = m;
        x.fillStyle = st;
        x.fillRect(0, 0, w, h);
      },
      rgb = (a) => `rgb(${a.map((v) => Math.round(v * 255)).join()})`;
    const [gc, gx] = mk();
    for (let i = 0; i < 3; i++)
      for (let s = 0; s < 2; s++) {
        const k = LW.map((lw, j) => Math.max(0, (s ? -1 : 1) * M[i * 3 + j]) / lw),
          mx = Math.max(...k);
        if (mx < 0.004) continue;
        tx.globalCompositeOperation = 'copy';
        tx.drawImage(oc, 0, 0);
        op(tx, 'multiply', rgb(k.map((v) => v / mx))); /* 채널 몫 */
        op(gx, 'source-over', '#000');
        gx.globalCompositeOperation = 'luminosity';
        gx.drawImage(tc, 0, 0);
        op(gx, 'multiply', ['#f00', '#0f0', '#00f'][i]); /* 밝기 한 값으로 모아 나갈 채널에만 */
        const x = sum[s][1];
        x.globalCompositeOperation = 'lighter';
        for (let a = mx * 0.5; a > 0.001; a--) {
          x.globalAlpha = Math.min(1, a);
          x.drawImage(gc, 0, 0);
        }
      } /* 절반 밝기로 더함(넘침 방지) */
    const [P, px] = sum[0],
      N = sum[1][0];
    px.globalAlpha = 1;
    px.globalCompositeOperation = 'lighten';
    px.drawImage(N, 0, 0);
    px.globalCompositeOperation = 'difference';
    px.drawImage(N, 0, 0); /* max(더함 − 뺌, 0) */
    px.globalCompositeOperation = 'lighter';
    px.drawImage(P, 0, 0);
    px.globalCompositeOperation = 'destination-in';
    px.drawImage(img, sx, sy, w, h, 0, 0, w, h);
    return P;
  }
  const FILTC = {}; // 칠한 그림 모음(처음 쓸 때 한 번만 칠함)
  const starRow = (sh, row) =>
    FILTC['st' + sh + row] ||
    (FILTC['st' + sh + row] = filtered(
      A[sh],
      'grayscale(1) sepia(1) hue-rotate(178deg) saturate(2.6) brightness(0.72)',
      0,
      row * 192,
      768,
      192
    )); // v54: 청룡이 맞힌 자리 = 쪽빛
  const inkRow = (sh, row) => FILTC[sh + row] || (FILTC[sh + row] = filtered(A[sh], INKF, 0, row * 192, 768, 192)); // 효과 시트 한 줄을 먹색으로
  const skIcon = (k, sk) =>
    FILTC['ic_' + k] ||
    (FILTC['ic_' + k] = (sk.ink ? [INKF] : sk.flt.split(' ')).reduce(
      (im, f, i) => filtered(im, f, i ? 0 : (sk.icon[1] % 4) * 96, i ? 0 : ((sk.icon[1] / 4) | 0) * 96, 96, 96),
      A['icons' + sk.icon[0]]
    )); // 좌측 위 기술 아이콘 한 칸(flt 는 한 단계씩: 중간에 잘리는 값까지 CSS 와 맞춤)
  function skCell(d, k) {
    const nic = NIC.get(d.icon),
      ic = nic || d.icon;
    return !nic && (d.ink || d.flt) ? [skIcon(k, d), 0, 0] : [A['icons' + ic[0]], (ic[1] % 4) * 96, ((ic[1] / 4) | 0) * 96];
  } // v52 E3: 기술 아이콘 한 칸 [그림, x, y] (96×96)
  const skKey = (d) => Object.keys(D.SKILLS).find((k) => D.SKILLS[k] === d);
  let FXINK = 0; // 1 = fxd 가 먹색 줄로 그림(먹 칼날·먹 늪)

  // ---------- 상태 ----------
  let W = 0,
    H = 0,
    DPR = 1,
    zoomBase = 1,
    VW = 0,
    VH = 0,
    state = 'loading',
    G = null,
    groundPat = null,
    last = 0,
    muted = false;
  const keys = {},
    joy = { on: false, id: -1, ox: 0, oy: 0, x: 0, y: 0 };
  const dbg = { bot: false, botEl: 'mix', fast: false, botAim: true }; // v36 botAim: 봇이 사람처럼 적 쪽으로 몸을 돌려 쏨
  const save = () => Store.data;
  const metaLv = (k) => save().up[k] || 0,
    suLv = () => (ON65 ? (G && G.sky ? save().su64 || 0 : 0) : save().suryeon || 0), // v65: 수련은 깊은 수련으로 바뀜(엽전은 돌려줌). 하늘 판에서만 전에 쌓은 단을 그대로 침
    lvIn = (o, k, max) => clamp((o && o[k]) | 0, 0, max),
    deepLv = (k) => lvIn(save().deep, k, D.GROW.deep[k].costs.length),
    studyLv = (t) => lvIn(save().study, t, D.GROW.study.costs[t].length),
    deepOn = () => ON65 && !G.sky && !G.skyAsc, // 깊은 수련은 1부에서만
    dragonOwned = () => Object.values(save().dragons || {}).some((v) => v.n > 0);
  const unlocked = (k) => !D.SKILLS[k].unlock || !!save().unlock[D.SKILLS[k].unlock];

  // v38 B: 1부 초반 손잡이(D.EARLY, 시험은 dbg.earlyX 로 덮음). 값이 1이면 v37과 같음
  const EAR = () => dbg.earlyX || D.EARLY;
  const earlyT = (k) => {
    const E = EAR();
    if (!E || !G || G.sky || !E[k] || E[k] === 1) return 1;
    const t = G.t,
      up = k === 'dmgK' && E.dr0 != null && t < E.t0 ? (t <= E.dr0 ? 0 : (t - E.dr0) / (E.t0 - E.dr0)) : 1,
      f = t <= E.t0 ? up : t >= E.t1 ? 0 : 1 - (t - E.t0) / (E.t1 - E.t0);
    return 1 + (E[k] - 1) * f;
  }; /* v38(06): dmgK = dr0초까지 1, dr0→t0 오름, t0→t1 내림 */
  const xpNeed = (lv) => {
    const E = EAR(),
      b = D.XP_NEED(lv);
    if (!E || !E.xpK || E.xpK === 1) return b;
    const f = lv <= E.lvA ? 1 : lv >= E.lvB ? 0 : 1 - (lv - E.lvA) / (E.lvB - E.lvA);
    return Math.round(b * (1 + (E.xpK - 1) * f));
  };
  function newGame() {
    G = {
      t: 0,
      kills: 0,
      bosses: 0,
      p: {
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        hp: 100,
        maxHp: 100,
        lv: 1,
        xp: 0,
        need: xpNeed(1),
        stage: 0,
        form: 'none',
        face: 1,
        aim: 0,
        look: 0,
        inv: 0,
        hurt: 0,
        frame: 0,
        bob: 0,
        shield: 0,
        tilt: 0,
        lunge: 0,
        kick: 0,
        spin: 0,
        charge: 0,
        oct: 1,
        col: 1
      },
      S: 1,
      zoomRel: 1,
      skills: { claw: 1 },
      cd: {},
      enemies: [],
      shots: [],
      eshots: [],
      gems: [],
      fx: [],
      texts: [],
      zones: [],
      clouds: [],
      parts: [],
      decals: [],
      cam: { x: 0, y: 0 },
      hasTarget: false,
      spawnAcc: 0,
      nextBoss: D.BOSS_EVERY,
      gate: { on: false, t: 0, beat: {}, owe: 0, xp: 0, pass: 0 }, // v64: on = 년수가 막힘, beat = 잡은 단계 우두머리, owe = 막힌 동안 쌓인 세월, xp = 레벨 상한에 걸려 남은 경험, pass = 이 년수까지는 이미 지난 것
      study: ON65 ? studyNow() : null, // v65: 이 판에 치는 관문 공부 단(연패 도움 포함)
      hc: {}, // 잃은 체력의 원인별 몫
      bossN: 0,
      nextElite: 55,
      nextSwarm: 75,
      swarmN: 0,
      coins: 0,
      mergeT: 0,
      boss: null,
      banner: null,
      shake: 0,
      flash: 0,
      evo: null,
      evoAt: 0,
      pendingLv: 0,
      orbitA: 0,
      stat: {},
      rerolls: metaLv('reroll'),
      revived: false,
      skip: 0,
      year: 0,
      warp: null,
      win: null,
      won: false,
      luck: { a: 0, b: 0, c: 0, aSpawn: 0, bDrop: 0, cOffer: 0 },
      ki: { fire: 0, water: 0, elec: 0, wind: 0, dark: 0 },
      gloom: false,
      rift: null,
      nextRift: L.rift.every,
      meetAt: Infinity,
      elites: 0,
      eliteKills: 0,
      elKills: { fire: 0, water: 0, elec: 0, wind: 0 },
      newDex: [],
      evoN: 0,
      cyclones: [],
      over: false,
      charm: {},
      holdUsed: false,
      kiAcc: 0,
      coinFx: []
    };
    recalc();
    discover(0, 'baby');
    if (!dbg.noLuck) {
      if (Math.random() < L.meet.chance) G.meetAt = rand(L.meet.from, L.meet.to);
      const c = save().carry || 0;
      if (c > 0) {
        G.skip = c;
        G.year = c;
        G.gate.pass = c; // 끈질긴 기억으로 이미 지난 단계는 막지 않음
        G.carryStart = c;
      }
    }
  }
  const lvOf = (k) => G.skills[k] || 0;
  const SKYV = () => !!(G && G.sky);
  let SKC = null; /* v53 용 전용 카드 재정비(js/skycard.js) — HID 뒤에서 init */ // v37: 하늘 판 새 규칙(용 전용 기술 · 강화 카드 15단계 · 이어 옴 ②)
  const maxOf = (k) => {
    const d = D.SKILLS[k];
    return d.kind === 'p' && SKYV() ? D.SKY.pmax : d.max;
  }; // v37: 하늘 판 강화 카드 최대 단계 15(1부는 5 그대로)
  const pv = (k, a) => {
    const l = lvOf(k);
    if (!SKYV()) return a * l;
    const t = D.SKY.pas[k],
      r = (D.SKY.pasR && D.SKY.pasR[k]) || 1;
    return r * (l <= 5 ? a * l : a * 5 + t[0] * (Math.min(l, 10) - 5) + t[1] * Math.max(0, l - 10));
  }; // v37 균형: 하늘 판은 × pasR   // v37: 강화 값 — 1~5단계 a씩, 6~10 pas[0]씩, 11~15 pas[1]씩
  const hasteOf = () => {
    const l = lvOf('haste');
    if (!SKYV()) return Math.pow(0.93, l);
    const t = D.SKY.pas.haste,
      r = (D.SKY.pasR && D.SKY.pasR.haste) || 1;
    return Math.pow(
      l <= 5 ? Math.pow(0.93, l) : Math.pow(0.93, 5) * Math.pow(t[0], Math.min(l, 10) - 5) * Math.pow(t[1], Math.max(0, l - 10)),
      r
    );
  };
  const PW = () => D.PUSH1[G.sky ? 'old' : 'on'];
  /* v40 W: 1부 파도·꼬리 밀어내기. 하늘 판은 old(v39 값) */ const ms = (k, n) => SKYV() && lvOf(k) >= n; // v37(05b): 하늘 판 강화 카드 고비(5·10·15단계)
  const INKF = 'grayscale(1) brightness(0.42) sepia(0.7) hue-rotate(215deg) saturate(1.8)'; // v37 흑룡 기술: 있는 그림을 먹색·보라로
  function elWeights() {
    const w = { fire: 0, water: 0, elec: 0, wind: 0 };
    for (const [k, l0] of Object.entries(G.skills)) {
      const s = D.SKILLS[k],
        lv = s.base ? 7 : l0;
      if (w[s.el] !== undefined) w[s.el] += lv;
      if (s.el2) w[s.el2] += lv;
    }
    return w;
  }
  // 주 속성: 속성 점수가 가장 높은 속성 (같으면 지금 주 속성 유지, 모두 0이면 불꽃)
  function mainEl() {
    const w = elWeights(),
      cur = G.p.form;
    let best = EL4.includes(cur) ? cur : 'fire';
    for (const e of EL4) if (w[e] > w[best]) best = e;
    return best;
  }
  function elBonus(el, el2) {
    const f = G.p.form;
    // el2(두 속성)는 조합 네 기술만 씀 → v70 조합 피해 배수를 여기서 곱함
    return (G.p.stage > 0 && (el === f || el2 === f) ? D.MAIN_BONUS : 1) * (el2 && SLOT70 && !G.sky ? D.COMBO.mul : 1);
  }
  const HID = window.HIDDEN
    ? window.HIDDEN.init({
        D,
        get G() {
          return G;
        },
        ctx,
        dbg,
        FONT,
        lvOf,
        SKYV,
        hurtEnemy,
        hitCircle,
        nearestEnemy,
        elWeights,
        elBonus,
        learnLore,
        toast,
        save,
        sfx,
        blob,
        skyHitPt,
        dragonCanvas,
        skCell: (d) => skCell(d, skKey(d)),
        VW: () => VW,
        VH: () => VH,
        SKC: () => SKC,
        ink61: () => (p1wet() ? { tail: drawTail61, ring: ring61, drop: drop61, cell: cell61 } : null) // v61: 숨은 기술 먹선
      })
    : null;
  /* 조사_히든 */ SKC = window.SKYCARD
    ? window.SKYCARD.init({
        get G() {
          return G;
        },
        ctx,
        lvOf,
        SKYV,
        ms,
        elBonus,
        hurtEnemy,
        nearestEnemy,
        sfx: (k) => sfx(k),
        mouth: () => mouth(),
        near: () => (NEAR ? nearList() : []),
        nearPt: () => nearPt(),
        fxd: (...a) => fxd(...a),
        blob: (...a) => blob(...a),
        anim: (r, o) => anim(r, o),
        EFA: () => EFA,
        low: () => save().fxLow,
        VW: () => VW,
        VH: () => VH,
        HIDfire: HID ? HID.fire : null,
        jetIm: () => A.p1jet
      })
    : null; /* v53 용 전용 카드(js/skycard.js), ?oldsk2 면 null */ // 히든 기술 7종(js/hidden.js). ?nohidden 이면 null
  function recalc() {
    const p = G.p,
      s = G.stat,
      st = D.STAGES[p.stage];
    s.power =
      (1 + pv('power', 0.1)) *
      (1 + 0.05 * metaLv('fang')) *
      (1 + D.SURYEON.dmg * suLv()) *
      (deepOn() ? 1 + D.GROW.deep.fang2.per * deepLv('fang2') : 1) *
      st.dmg *
      (1 + D.LV_BONUS.dmg * (p.lv - 1)); /* v26 레벨 값 */
    s.area = 1 + pv('area', 0.1);
    s.haste = hasteOf();
    s.speed = 150 * Math.pow(st.S, 0.92) * (1 + pv('speed', 0.08)) * (1 + 0.03 * metaLv('wing'));
    s.magnet =
      66 *
      st.S *
      (1 + pv('magnet', 0.3)) *
      (G.charm && G.charm.bigpull ? 1 + D.SHOP.items.bigpull.mul : G.charm && G.charm.pull ? 1 + D.CHARMS.pull.mul : 1);
    s.regen = pv('regen', 0.002);
    s.armor = 1 - (SKYV() ? Math.min(D.SKY.ms.armorCap, pv('armor', 0.06)) : pv('armor', 0.06));
    if (deepOn()) s.armor *= 1 - D.GROW.deep.hard.per * deepLv('hard');
    s.xp = (1 + 0.05 * metaLv('wisdom')) * (ms('magnet', 5) ? D.SKY.ms.xpK : 1);
    s.magnet *= 1 + pv('surge', 0.2);
    s.elemK = 1 + pv('elem', 0.08);
    s.ultG = 1 + pv('orbres', 0.06); // v37(06c) 용 전용 강화(1부에서는 0단계라 ×1)
    const old = p.maxHp;
    p.maxHp = Math.round(
      st.hp * (1 + pv('maxhp', 0.2)) * (1 + 0.06 * metaLv('vit')) * (1 + D.SURYEON.hp * suLv()) * (1 + D.LV_BONUS.hp * (p.lv - 1)) * (deepOn() ? 1 + D.GROW.deep.vit2.per * deepLv('vit2') : 1)
    ); /* v26 */
    if (p.maxHp > old) p.hp += p.maxHp - old;
    p.hp = Math.min(p.hp, p.maxHp);
  }
  function part(x, y, vx, vy, life, size, c, grav = 0, drag = 0) {
    if (G.parts.length < 420) G.parts.push({ x, y, vx, vy, t: life, d: life, s: size, c, g: grav, dr: drag });
  }
  function burst(x, y, n, c, speed, size, life = 0.5, grav = 0) {
    for (let i = 0; i < n; i++) {
      const a = rand(TAU),
        v = rand(0.3, 1) * speed;
      part(x, y, Math.cos(a) * v, Math.sin(a) * v * 0.8, rand(0.5, 1) * life, rand(0.6, 1.2) * size, c, grav, 2);
    }
  }
  // v27: 주인공 자세·기준점 한곳 — 그리기(drawPlayer)와 기술 효과가 같은 값을 쓴다. BODY[그림][방향 칸] = [머리 x, 머리 y, 꼬리 끝 x, 꼬리 끝 y] (그림 화소, 기준점에서; tools/t115_anchors.py 로 잼)
  const BODY = {
    'baby': [
      [7, -57, -80, 33],
      [19, -56, -95, 39],
      [31, -56, -96, 39],
      [18, -58, -93, 43],
      [-1, -59, -67, 37]
    ],
    'imugi_1': [
      [5, -61, -59, 52],
      [2, -59, -67, 53],
      [6, -59, -71, 54],
      [12, -60, -66, 54],
      [-1, -58, -66, 55]
    ],
    'imugi_2': [
      [4, -69, -79, 51],
      [2, -70, -81, 53],
      [8, -69, -82, 53],
      [8, -68, -84, 56],
      [-4, -68, -86, 55]
    ],
    'imugi_3': [
      [2, -84, -96, 63],
      [-5, -83, -103, 62],
      [1, -81, -103, 67],
      [-1, -84, -104, 65],
      [-1, -83, -101, 64]
    ],
    'imugi_4': [
      [2, -94, -112, 73],
      [-7, -93, -118, 72],
      [4, -93, -118, 73],
      [10, -94, -119, 76],
      [-1, -94, -121, 81]
    ]
  };
  function playerPose() {
    const p = G.p,
      S = G.S;
    let st = p.stage,
      form = curForm();
    if (G.evo) {
      const k = 1 - G.evo.t / G.evo.d;
      if (Math.sin(k * k * 46) > 0 && k > 0.2) {
        st = G.evo.to;
        form = G.evo.form;
      } else {
        st = G.evo.from;
        form = G.evo.fromForm;
      }
    }
    const key = dragonKey(form, st),
      M = SP[key],
      pulse = G.evo ? 1 + Math.sin((1 - G.evo.t / G.evo.d) * Math.PI) * 0.3 : 1,
      k = (84 * S * pulse * (M.vk || 1) * (1 + 0.06 * st)) / M.bh;
    const AN = animOn(),
      bob = AN ? 0 : Math.sin(p.bob) * 4 * S,
      alt = p.stage === 0 ? 22 * S : 36 * S,
      ph = (p.frame / 4) * TAU,
      fb = AN ? 0 : Math.cos(ph) * 3 * S;
    /* v30: 새 애니는 위아래 흔들림 없음 */ return { st, form, key, M, k, bob, alt, ph, fb, y0: p.y - alt + bob + fb };
  }
  function anchors() {
    if (G.sky) {
      const p = G.p,
        K = G.sky,
        c = Math.cos(K.dh ?? K.head),
        s2 = Math.sin(K.dh ?? K.head),
        [bx, y0] = skyBodyC(),
        L2 = SKYLEN * 0.42;
      return {
        hx: bx + c * L2,
        hy: y0 + s2 * L2,
        tx: bx - c * L2 * 1.3,
        ty: y0 - s2 * L2 * 1.3,
        mx: bx + c * L2 * 1.1,
        my: y0 + s2 * L2 * 1.1,
        /* v35: c·s2 = 그림 각도 dh */ dir: p.aim,
        back: p.aim + Math.PI
      };
    } /* v31 하늘 판: 위에서 본 용 머리·꼬리 */
    const p = G.p,
      S = G.S,
      P = playerPose(),
      AN = animOn() && p.an,
      B = (BODY[P.key] || BODY.imugi_2)[AN ? 2 : p.col] || [0, -60, -70, 50],
      f = AN ? p.an.face : p.face;
    let hx = p.x + B[0] * P.k * f,
      hy = P.y0 + B[1] * P.k,
      tx = p.x + B[2] * P.k * f,
      ty = P.y0 + B[3] * P.k,
      r = (10 + 3 * P.st) * S,
      am = null;
    if (AN) {
      const M = anMeta(anKey(P.st) || 'baby');
      if (M && M.mv) {
        const w = p.an.m,
          k = P.k * (P.st === 0 ? 1.1 : 1),
          Q = M.mv.map((v, i) => M.id[i] + (v - M.id[i]) * w); /* v30: 새 그림에서 잰 머리·주둥이·꼬리 (멈춤↔이동 섞음) */
        hx = p.x + Q[0] * k * f;
        hy = P.y0 + Q[1] * k;
        am = [p.x + Q[2] * k * f, P.y0 + Q[3] * k];
        tx = p.x + Q[4] * k * f;
        ty = P.y0 + Q[5] * k;
      }
    }
    if (AN && p.an.tilt) {
      const c = Math.cos(p.an.tilt),
        s = Math.sin(p.an.tilt),
        cy = P.y0,
        rot = (x, y) => [p.x + (x - p.x) * c - (y - cy) * s, cy + (x - p.x) * s + (y - cy) * c];
      [hx, hy] = rot(hx, hy);
      [tx, ty] = rot(tx, ty);
      if (am) am = rot(am[0], am[1]);
    } /* v30: 기울인 만큼 머리·꼬리도 */
    return {
      hx,
      hy,
      tx,
      ty,
      mx: am ? am[0] : hx + Math.cos(p.aim) * r,
      my: am ? am[1] : hy + Math.sin(p.aim) * r * 0.6,
      dir: p.aim,
      back: p.aim + Math.PI
    };
  }
  const mouth = () => {
    const a = anchors();
    return [a.mx, a.my];
  };
  // v36(03c) 1부 똬리 감싸는 원: 단계(0~4)별 [중심 높이 dy, 반지름 R] (S 단위, 판정점 p 기준, 중심 x = p.x = 그림 가운데라 좌우 반전에도 그대로).
  //  t210 으로 잼: 그림 위 끝(머리) y0 = −84/−95/−99/−101/−105, 아래 끝(똬리 바닥) ≈ +22, 반폭 50/48/54/57/60 → 중심 = (y0+22)/2, R = max(반높이, 반폭)
  const P1C = [
    [-31, 53],
    [-36.5, 58.5],
    [-38.5, 60.5],
    [-39.5, 61.5],
    [-41.5, 63.5]
  ];
  function p1Circ() {
    const p = G.p,
      c = P1C[clamp(p.stage | 0, 0, 4)];
    return [p.x, p.y + c[0] * G.S, c[1] * G.S];
  }
  function hitAt(a) {
    const p = G.p;
    if (G.sky) return [p.x, p.y];
    const [cx, cy] = p1Circ();
    return [cx, cy];
  } // 물기·숨결 판정 자리: 하늘 판 = 판정점, 1부 = 똬리 감싸는 원 중심(v36 03c)
  function shotAt(a, ox, oy) {
    if (G.sky) return [ox, oy];
    const [cx, cy, R] = p1Circ();
    return [cx + Math.cos(a) * R, cy + Math.sin(a) * R];
  } // 발사 자리: 하늘 판 = 받은 자리(입), 1부 = 원 둘레(v36 03c)
  // ---------- v30 새 그림 애니: 동작을 그린 여러 장(이동 순환 + 멈춤 숨쉬기)을 프레임 애니로 (유일한 방식. 시트를 못 받았을 때만 아래 drawPlayer 의 단순 그리기) ----------
  //  시트 an_<그림>: 4열, 앞 nm 칸 = 이동 순환(머리 고정, 몸 굴곡이 꼬리로 흐름), 뒤 ni 칸 = 똬리 숨쉬기 [보통, 들숨, 보통, 혀]. 칸 정보 window.ANIM[파일 이름].
  //  판정·균형 그대로(그리기만). 프레임 속도 = 간 거리, 이웃 칸은 겹쳐 그림(60fps 에서 부드럽게), 이동↔멈춤 0.18초, 좌우는 뒤집기(0.12초 겹침), 위·아래는 ±15° 기울기.
  const ANIM = window.ANIM || {};
  for (const [k, v] of Object.entries(window.ANIM24 || {})) if (ANIM[k]) Object.assign(ANIM[k], v); // D: 새 멈춤 줄에서 다시 잰 머리·주둥이·꼬리
  const anKey = (st) => {
    const k = dragonKey('', st);
    if (A['an_' + k]) return k;
    for (let s = st - 1; s >= 1; s--) if (A['an_imugi_' + s]) return 'imugi_' + s;
    return A.an_baby ? 'baby' : null;
  };
  const anMeta = (k) => ANIM['an_' + k];
  const animOn = () => !!A.an_baby && !!anMeta('baby');
  const AN_TURN = 0.12;
  function anStep(dt, sr, inp = 0, ix = 0) {
    const p = G.p,
      spd = G.stat.speed,
      st = p.stage,
      a = p.an || (p.an = { face: p.face || 1, fp: p.face || 1, ft: 0, fh: 0, ph: 0, m: 0, it: 0, tilt: 0, tong: 2 });
    const atk = (G.cd && G.cd.breathOn > 0) || p.charge > 0 || p.lunge > 0.05,
      moving = inp > 0.3 || sr > 0.45; // 누르고 있으면 이동(방향을 뒤집느라 속도가 0을 지날 때 똬리로 바뀌지 않게)
    let want = a.face;
    if (atk) {
      const c = Math.cos(p.aim);
      if (Math.abs(c) > 0.15) want = c < 0 ? -1 : 1;
    } else if (moving) {
      if (p.vx * a.face < -0.18 * spd || ix * a.face < -0.3) want = -a.face;
    } else {
      const c = Math.cos(p.aim);
      if (Math.abs(c) > 0.35) want = c < 0 ? -1 : 1;
    }
    a.fh += dt;
    if (want !== a.face && a.fh > 0.15) {
      a.fp = a.face;
      a.face = want;
      a.ft = AN_TURN;
      a.fh = 0;
    }
    a.ft = Math.max(0, a.ft - dt); // 방향 전환: 0.15초 안에 다시 바꾸지 않음, 0.12초 겹쳐 넘김
    const d = Math.hypot(p.vx, p.vy) * dt,
      MM = anMeta(anKey(st) || 'baby');
    a.ph = (a.ph + d / (MM && MM.wl && a.k ? MM.wl * a.k : spd / (1.1 - 0.06 * st))) % 1; // v30c: 기어가는 시트는 굽이 한 쌍(wl)만큼 가면 한 순환 → 굽이가 땅에 붙어 미끄러짐 없음   // 최고 속도에서 한 순환 1.1→0.86번/초, 멈추면 멈춤 (= 프레임 속도가 속도를 따라감)
    a.m = 0;
    a.it += dt;
    a.tilt = 0;
    a.mv = clamp((a.mv || 0) + ((moving ? 1 : -1) * dt) / 0.15, 0, 1);
    a.bp = ((a.bp || 0) + dt * 2.6 * (0.6 + 0.4 * clamp(Math.hypot(p.vx, p.vy) / spd, 0, 1))) % 1;
    return; // v35: 기어가는 칸·기울기 없이 똬리 그대로 이동(위아래 까딱임만)
  }
  // 칸 하나 (k: 세상 배율, al: 투명도)
  function anCell(img, M, i, k, al) {
    if (al <= 0.01) return;
    ctx.globalAlpha = al;
    const c = M.cols,
      sx = M.crawl && i < M.nm ? ANSX : 1;
    ctx.drawImage(img, (i % c) * M.cw, ((i / c) | 0) * M.ch, M.cw, M.ch, -M.ax * k * sx, -M.ay * k, M.cw * k * sx, M.ch * k);
  }
  let ANSX = 1; // v30c: 멈춤↔이동 때 기어가는 몸이 가로로 풀려 뻗고(0.45→1) 감김
  // v33b: 이웃 칸 겹쳐 그리기는 몸이 두 겹·홀쭉하게 보여 끔 — anDraw 는 가장 비중 큰 칸 한 장만 불투명하게 (옛 섞기는 시험 손잡이 dbg.anBlend)
  // 겹쳐 그리기 짝: [칸, 투명도] — 앞 칸 min(1, 2(1−f)), 뒤 칸 min(1, 2f) (가운데에서 둘 다 진해 비침 없음)
  const anPair = (i0, i1, f) => [
    [i0, Math.min(1, 2 * (1 - f))],
    [i1, Math.min(1, 2 * f)]
  ];
  function anList(M) {
    const p = G.p,
      a = p.an,
      out = [],
      nm = M.nm,
      ni = M.ni,
      m = a.m * a.m * (3 - 2 * a.m);
    const wM = Math.min(1, 2 * m),
      wI = Math.min(1, 2 * (1 - m));
    if (wI > 0.01) {
      const seq = [0, 1, 2, 1],
        u = a.it / 0.7,
        b = Math.floor(u),
        f = u - b;
      let L = anPair(nm + seq[b % 4], nm + seq[(b + 1) % 4], f);
      const tc = (a.it + a.tong) % 4.2;
      if (ni > 3 && tc > 3.6) {
        const tw = Math.min(1, Math.min(tc - 3.6, 4.2 - tc) / 0.08);
        L = L.map(([i, al]) => [i, al * Math.min(1, 2 * (1 - tw))]).concat([[nm + 3, Math.min(1, 2 * tw)]]);
      } // 가끔 혀 날름 (4.2초마다 0.6초)
      for (const [i, al] of L) out.push([i, al * wI]);
    }
    if (wM > 0.01) {
      const u = a.ph * nm,
        b = Math.floor(u) % nm,
        f = u - Math.floor(u);
      for (const [i, al] of anPair(b, (b + 1) % nm, f)) out.push([i, al * wM]);
    }
    return out;
  }
  function anDraw() {
    const p = G.p,
      S = G.S,
      P = playerPose(),
      key = anKey(P.st);
    if (!key) return;
    const M = anMeta(key);
    if (!M) return;
    const img = A['an_' + key],
      a = p.an || (anStep(0, 0), p.an);
    const k = P.k * (P.st === 0 ? 1.1 : 1),
      L = dbg.anBlend ? anList(M) : [[anList(M).reduce((x, y) => (y[1] > x[1] ? y : x))[0], 1]],
      mm = a.m * a.m * (3 - 2 * a.m);
    a.k = k;
    ANSX = 0.45 + 0.55 * mm;
    const kc = k / (M.sf || 1); // v30: 시트는 화면 크기 정도로 줄여 둠(sf) — 그릴 때만 k/sf, 기준점·물결은 k   // 0단계는 10% 크게(작아 보이지 않게)
    const bw = M.cw * k * (M.crawl ? 0.2 + 0.16 * a.m : 0.36);
    blob(p.x + 4 * S, p.y + 4 * S, bw, M.cw * 0.12 * k * (M.crawl ? 0.6 : 1), '#2a2018', 0.26); // 땅 그림자 (v33b: v33 에서 뺀 것을 되돌림)
    if (p.inv > 0 && !G.evo && ((G.t * 20) | 0) % 2) return;
    const lk = ((p.lunge * 14 - p.kick * 7) * S) / (1 + 0.4 * p.stage),
      lx = Math.cos(p.aim) * lk,
      ly = Math.sin(p.aim) * lk * 0.7,
      wh = p.hurt > 0 ? whiteOf('an_' + key) : null;
    const hop = -Math.abs(Math.sin((a.bp || 0) * Math.PI)) * (a.mv || 0) * (2.2 + 0.5 * P.st) * S; // v35: 이동 중 위아래 살짝 까딱임(몸 모양은 그대로)
    const one = (face, al, sx = 1) => {
      if (al <= 0.01) return;
      ctx.save();
      ctx.translate(p.x + lx, P.y0 + ly + hop);
      ctx.rotate(a.tilt + (p.spin > 0 ? Math.sin((1 - p.spin / 0.32) * Math.PI) * 0.12 * p.spinDir : 0));
      if (p.charge > 0) ctx.scale(1.07, 1.07);
      ctx.scale(face * sx, 1);
      for (const [i, w] of L) anCell(img, M, i, kc, w * al);
      if (wh) {
        const [i, w] = L.reduce((x, y) => (y[1] > x[1] ? y : x));
        anCell(wh, M, i, kc, 0.6 * al * w);
      }
      ctx.restore();
    };
    one(a.face, 1); /* v33b: 겹침 없이 앞 절반은 옛 얼굴, 뒤 절반은 새 얼굴 한 장씩 */ // 방향 전환: 가로로 좁아졌다 펴지며 겹쳐 넘김(앞쪽 얼굴이 늘 진하게 위)
    ctx.globalAlpha = 1;
  }
  /* v27: 머리(입)에서 — 전엔 p.y − 30·S 고정이라 몸 아래에서 나옴 */
  // 도감: 이무기 성장 단계 s0~s4 (값은 처음 본 모습의 임시 그림 속성)
  function discover(stage, form) {
    const key = 's' + stage;
    if (!save().dex[key]) {
      save().dex[key] = form || 'baby';
      G.newDex.push(stage);
      return true;
    }
    return false;
  }

  // ---------- 소리 ----------
  let AC = null;
  const lastSfx = {};
  function initAudio() {
    try {
      AC = AC || new (window.AudioContext || window.webkitAudioContext)();
      if (AC.state === 'suspended') AC.resume();
    } catch (e) {
      AC = null;
    }
  }
  function sfx(name) {
    if (!AC || muted || dbg.fast) return;
    const now = AC.currentTime;
    if (lastSfx[name] && now - lastSfx[name] < 0.07) return;
    lastSfx[name] = now;
    const P = {
      hit: [220, 120, 0.05, 'square', 0.025],
      shoot: [520, 300, 0.07, 'triangle', 0.03],
      gem: [880, 1320, 0.07, 'sine', 0.035],
      hurt: [160, 70, 0.22, 'sawtooth', 0.09],
      level: [440, 880, 0.35, 'triangle', 0.1],
      evo: [220, 1320, 1.1, 'sawtooth', 0.09],
      boom: [120, 40, 0.3, 'sawtooth', 0.06],
      boss: [90, 60, 0.8, 'square', 0.08],
      zap: [1400, 500, 0.08, 'square', 0.03],
      water: [300, 620, 0.12, 'sine', 0.04]
    }[name];
    if (!P) return;
    try {
      const o = AC.createOscillator(),
        g = AC.createGain();
      o.type = P[3];
      o.frequency.setValueAtTime(P[0], now);
      o.frequency.exponentialRampToValueAtTime(P[1], now + P[2]);
      g.gain.setValueAtTime(P[4], now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + P[2]);
      o.connect(g).connect(AC.destination);
      o.start(now);
      o.stop(now + P[2] + 0.02);
    } catch (e) {
      /* 소리가 막혀도 계속 */
    }
  }

  // ---------- 적 ----------
  const byTier = [[], [], [], [], []];
  for (const [k, e] of Object.entries(D.ENEMIES)) byTier[e.tier].push(k);
  // v25: 처음 하는 사람 보호 (첫 3판의 첫 3분). 봇은 dbg.novice 일 때만
  const novice = () => G.novice && G.t < D.NOVICE.t;
  function spawnEnemy(type, x, y) {
    type = enemyReady(type);
    const nv = novice() ? D.NOVICE.dmg : 1;
    /* v38: 새 사람 도우미 값 D.NOVICE.dmg (08 확정 0.5, v37과 같음) */ const d = D.ENEMIES[type],
      T = D.TIER[d.tier],
      hp = d.hp * T.hp * D.DIFFICULTY.hp(dT()) * endK('hp');
    const fz = D.STAGES[G.p.stage].S / D.STAGES[d.tier].S;
    G.enemies.push({
      fz,
      type,
      d,
      mk: d.spr || type,
      oct: 2,
      col: 0,
      tier: d.tier,
      x,
      y,
      hp,
      maxHp: hp,
      spd: d.spd * T.spd * D.DIFFICULTY.spd(dT()) * endK('spd') * rand(0.9, 1.1) * fz,
      r: d.size * 0.3 * fz,
      size: d.size * fz,
      dmg: d.dmg * T.dmg * D.DIFFICULTY.dmg(dT()) * nv * earlyT('dmgK') * endK('dmg'),
      xp: d.xp * T.xp,
      flash: 0,
      kx: 0,
      ky: 0,
      face: 1,
      ph: rand(TAU),
      shot: rand(1, 3),
      hitCd: {},
      boss: false,
      dead: false,
      born: G.t,
      burn: 0,
      burnDps: 0,
      slow: 0,
      stun: 0,
      el: 'none'
    });
  }
  // ── v65 1부 우두머리 세기·관문 공부 ──
  const b65 = (k, t) => (BOSS65 && !G.sky && !G.endless ? (Array.isArray(D.GROW.boss[k]) ? D.GROW.boss[k][t] : D.GROW.boss[k]) : 1);
  const stHit = (e) => (e.boss && G.study && !G.sky && !G.endless ? 1 + D.GROW.study.hit * G.study[e.tier] : 1); // 그 우두머리에게 주는 피해
  const stArm = () => (G.study && G.boss && !G.boss.dead && !G.sky && !G.endless ? 1 - D.GROW.study.arm * G.study[G.boss.tier] : 1); // 그 싸움 동안 받는 피해
  // 체력 절반 아래: 먹 고리로 예고한 뒤 사방으로 탄 고리
  function bossRing(b, dt) {
    const R = D.GROW.ring;
    if (!BOSS65 || G.sky || G.endless || b.hp >= b.maxHp * R.at) return;
    b.rT = (b.rT == null ? R.first : b.rT) - dt;
    if (b.rA == null && b.rT <= R.warn) b.rA = rand(TAU);
    if (b.rT > 0) return;
    const n = R.n[b.tier],
      v = 130 * b.L,
      r = Math.max(b.size * 0.045, 7 * G.S);
    for (let i = 0; i < n; i++) {
      const a = b.rA + (i / n) * TAU;
      G.eshots.push({ x: b.x, y: b.y - b.size * 0.15, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r, dmg: b.dmg * 0.8, t: 5, bs: 1 });
    }
    b.rT = R.every;
    b.rA = null;
  }
  const B71 = () => ON71 && !G.sky && !G.endless;
  function spawnBoss() {
    const st = G.p.stage,
      cands = D.BOSSES.filter((b) => b.tier === st),
      d = cands[(B71() ? save().stats.runs || 0 : G.bossN) % cands.length], // v71: 한 단계에 한 번이라 천 년 우두머리 둘은 판마다 번갈아
      T = D.TIER[d.tier];
    if (!A['m_B_' + d.key]) return false; // v25: 그림을 아직 못 받았으면 조금 뒤에
    const a = rand(TAU),
      R = Math.hypot(VW, VH) * 0.5 + d.size * 0.6,
      hp = d.hp * T.hp * D.DIFFICULTY.hp(dT()) * (1 + G.bossN * 0.2) * endK('hp') * b65('hp', d.tier);
    const b = {
      type: d.key,
      d,
      mk: 'B_' + d.key,
      oct: 2,
      col: 0,
      tier: d.tier,
      x: G.p.x + Math.cos(a) * R,
      y: G.p.y + Math.sin(a) * R,
      hp,
      maxHp: hp,
      spd: d.spd * T.spd,
      r: d.size * 0.27,
      size: d.size,
      dmg: d.dmg * T.dmg * D.DIFFICULTY.dmg(dT()) * endK('dmg') * b65('dmg', d.tier),
      xp: 0,
      flash: 0,
      kx: 0,
      ky: 0,
      face: 1,
      ph: 0,
      shot: 3,
      hitCd: {},
      boss: true,
      dead: false,
      act: 3,
      mode: '',
      modeT: 0,
      dx: 0,
      dy: 0,
      burn: 0,
      burnDps: 0,
      slow: 0,
      stun: 0,
      el: 'none',
      L: D.STAGES[d.tier].S
    };
    G.enemies.push(b);
    G.boss = b;
    if (!G.sky && !G.endless) (G.met || (G.met = {}))[d.tier] = 1; // v65: 만난 우두머리의 공부가 열림
    G.bossN++;
    G.banner = { text: '우두머리 등장: ' + d.name, t: 3, warn: true };
    sfx('boss');
    G.shake = 0.5;
  }
  function ringPos(extra = 0) {
    const a = rand(TAU),
      R = Math.hypot(VW, VH) * 0.5 + extra + rand(extra + 40);
    return [G.p.x + Math.cos(a) * R, G.p.y + Math.sin(a) * R];
  }
  function pickTier() {
    const s = G.p.stage,
      DF = D.DIFFICULTY,
      since = G.t - G.evoAt;
    if (s === 0) return 0;
    const mix = clamp((since - DF.newMixDelay) / DF.newMixTime, 0.08, DF.newMixMax);
    return Math.random() < mix ? s : s - 1;
  }
  function updateSpawns(dt) {
    const DF = D.DIFFICULTY;
    if (B71()) G.nextBoss = G.t + D.BOSS_EVERY * 0.6; // v71: 초로 부르지 않음(gateStep 이 70%에 한 번). 끝없는 길에 들면 1분 뒤부터 전처럼
    else if (G.t >= G.nextBoss) {
      if (!G.boss) {
        G.nextBoss = G.t + (spawnBoss() === false ? 5 : G.endless ? EN.bossEvery : D.BOSS_EVERY);
      } else G.nextBoss = G.t + 10;
    }
    // 강적: 금빛 기운을 두른 큰 적. 쓰러뜨리면 보물 상자
    if (G.t >= G.nextElite) {
      G.nextElite = G.t + (G.endless ? EN.eliteEvery : D.ELITE_EVERY);
      const tier = G.p.stage,
        type = pick(byTier[tier].filter((t) => !D.ENEMIES[t].ranged));
      const [x, y] = ringPos(80);
      spawnEnemy(type, x, y);
      const e = G.enemies[G.enemies.length - 1];
      e.elite = true;
      e.size *= 1.7;
      e.r *= 1.7;
      e.hp *= 12;
      e.maxHp = e.hp;
      e.dmg *= 1.5;
      e.spd *= 0.85;
      G.elites++;
      G.banner = { text: '강적 출현! 쓰러뜨리면 보물 상자', t: 2.6 };
    }
    // 포위 습격: 사방에서 적이 원을 그리며 몰려온다
    if (G.t >= G.nextSwarm && (!G.boss || dT() > D.DIFFICULTY.wallT)) {
      G.nextSwarm = G.t + (dT() > D.DIFFICULTY.wallT ? (G.endless ? EN.swarm : D.DIFFICULTY.wallSwarm) : 95);
      G.swarmN++;
      const tier = G.p.stage,
        type = pick(byTier[tier].filter((t) => !D.ENEMIES[t].ranged)),
        n = 26 + G.swarmN * 6,
        R = Math.hypot(VW, VH) * 0.52;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU;
        spawnEnemy(type, G.p.x + Math.cos(a) * R, G.p.y + Math.sin(a) * R);
        G.enemies[G.enemies.length - 1].hp *= 0.6;
      }
      G.banner = { text: '잡귀 떼 습격! 빈틈을 찾아 빠져나가자', t: 3, warn: true };
      sfx('boss');
    }
    const M = D.MID,
      mk = clamp(Math.min(G.t - M.from, M.to - G.t) / M.ramp, 0, 1); /* v26 중반 위협 */
    const nv = novice(),
      cap = DF.cap(dT()) * (nv ? D.NOVICE.cap : 1) * (1 + (M.cap - 1) * mk) * earlyT('spawnK'),
      interval = DF.spawnInterval(dT()) / (nv ? D.NOVICE.spawn : 1) / (1 + (M.spawn - 1) * mk) / earlyT('spawnK');
    G.spawnAcc += dt;
    while (G.spawnAcc >= interval) {
      G.spawnAcc -= interval;
      if (G.enemies.length >= cap) continue;
      for (
        let k = 0, n = DF.batch(dT()) + (G.endless && EN.batchEvery > 0 ? Math.floor((G.t - G.endless.t0) / EN.batchEvery) : 0);
        k < n;
        k++
      ) {
        const tier = pickTier();
        let type = pick(byTier[tier]);
        if (D.ENEMIES[type].ranged && Math.random() < 0.55) type = pick(byTier[tier]);
        const [x, y] = ringPos(D.ENEMIES[type].size * 0.6);
        spawnEnemy(type, x, y);
      }
    }
  }
  let HITINK = 0; // v52: 먹 칼날·먹 늪이 때리는 동안 1 = 효과 색만 먹색(속성·피해·난수는 그대로)
  function hurtEnemy(e, dmg, fx, fy, kb, el = 'none') {
    if (e.dead) return;
    const sv = STARV();
    e.inkv = HITINK || sv ? el : 0;
    const ve = HITINK ? 'ink' : sv && el !== 'none' ? 'star' : el;
    if (e.prop) {
      e.hp -= dmg;
      e.flash = 0.12;
      if (G.fx.length < 60 && Math.random() < 0.3)
        G.fx.push({
          k: 'hit',
          x: e.x + rand(-0.2, 0.2) * e.size,
          y: e.y - e.size * 0.5,
          t: 0.18,
          d: 0.18,
          s: clamp(e.size, 36 * G.S, 110 * G.S),
          a: rand(TAU)
        });
      if (e.hp <= 0) {
        e.dead = true;
        burst(e.x, e.y - e.size * 0.5, 26, 'white', e.size * 2.4, 10 * G.S, 0.6);
        inkHit(e.x, e.y - e.size * 0.5, G.p.form);
        sfx('boom');
      }
      return;
    }
    /* v28 깨기 과녁: 밀리지 않고, 처치·떨굼 없음 */ if (SKYV()) {
      if (e.elite && lvOf('power') >= 5) dmg *= D.SKY.ms.eliteK;
      if (lvOf('power') >= 10 && Math.random() < D.SKY.ms.crit) dmg *= 2;
      if (e.mark > G.t) dmg *= lvOf('elem') >= 15 ? D.SKY.ms.markK15 : D.SKY.ms.markK;
      if (lvOf('surge') >= 5 && dist2(e.x, e.y, G.p.x, G.p.y) < G.stat.magnet * G.stat.magnet) dmg *= D.SKY.ms.surK;
    }
    /* v37(05b) 날카로운 이빨 5·10 */ dmg *= rand(0.9, 1.1) * stHit(e);
    e.hp -= dmg;
    e.flash = 0.12;
    e.el = el;
    const wf = G.wf ?? 1;
    if (kb) {
      kb *= wf;
      const k = e.boss ? kb * 0.06 : kb * Math.min(1.5, (G.S * 60) / e.size + 0.3);
      const d = Math.hypot(e.x - fx, e.y - fy) || 1;
      e.kx += ((e.x - fx) / d) * k;
      e.ky += ((e.y - fy) / d) * k;
    }
    if (el === 'fire') {
      e.burn = 3;
      e.burnDps = Math.max(e.burnDps, dmg * 0.22);
    } else if (el === 'water') e.slow = 2.2 * wf;
    else if (el === 'elec' && !e.boss && Math.random() < 0.12 * wf) e.stun = 0.4;
    if (HID && el !== 'none') HID.hit(e, dmg, el); /* 조사_히든 */
    e.da = (e.da || 0) + dmg;
    if (!(e.daT > 0)) e.daT = DMG_SUM;
    if (el !== 'none') e.dael = ve;
    else
      e.daN =
        (e.daN || 0) +
        dmg; /* M2: 속성 없는 몫(물기·꼬리 등)은 따로 모아 흰 숫자로 — 전: 0.3초 안에 속성 피해가 한 번이라도 섞이면 물기 몫까지 속성 색 한 숫자. 표시만 바뀜(피해 계산·난수 그대로) */ /* v31: 같은 적에 0.3초 안 피해를 모아 한 숫자로(전 속성) — 전: 3단계부터 한 번에 최대 체력 8% 넘는 피해만 숫자 → 번개처럼 잦은 작은 피해가 '안 들어가 보임' */
    if (el !== 'none' && Math.random() < 0.45) burst(e.x, e.y - e.size * 0.3, 3, ve, 90 * G.S, 9 * G.S, 0.35);
    if (G.fx.length < 60 && Math.random() < 0.24 - 0.04 * G.p.stage)
      G.fx.push({
        k: el === 'elec' ? 'spark' : el === 'water' ? 'splash' : el === 'fire' ? 'boom' : 'hit',
        x: e.x + rand(-0.1, 0.1) * e.size,
        y: e.y - e.size * 0.35,
        t: 0.18,
        d: 0.18,
        s: clamp(e.size, 36 * G.S, 110 * G.S) * (el === 'none' ? 1.5 : el === 'elec' ? 1.3 : 0.75),
        a: rand(TAU),
        ink: HITINK
      });
    if (e.boss && dmg > e.maxHp * 0.04) inkHit(e.x, e.y - e.size * 0.3, el === 'none' ? G.p.form : ve); // 우두머리에게 큰 한 방
    sfx('hit');
    if (e.hp <= 0) killEnemy(e);
  }
  const DMG_SUM = 0.3;
  function dmgText(e) {
    if (G.sky && G.sky.hero) {
      e.da = 0;
      e.daN = 0;
      e.daT = 0;
      e.dael = null;
      return;
    }
    /* v48: 화신 중에는 피해 숫자 대신 끝에 처치 수 한 번 */ const vN = e.daN || 0,
      v = e.da - vN;
    e.da = 0;
    e.daN = 0;
    e.daT = 0;
    const put = (n, c, dy) => {
      if (n >= 1 && G.texts.length < 22 - G.p.stage * 3)
        G.texts.push({
          x: e.x + (((G.texts.length * 0.37 + G.t * 3.1) % 0.3) - 0.15) * e.size,
          y: e.y - e.size * 0.55 - dy,
          t: 0.6,
          s: String(Math.round(n)),
          c
        });
    }; /* M2: 속성 몫(색)과 속성 없는 몫(흰색)을 따로 띄움. 둘 다면 흰 숫자를 한 줄 위에(글자 17px → 20px) */
    put(v, e.dael ? ELC[e.dael] : '#fff', 0);
    put(vN, '#fff', v >= 1 ? 20 / (zoomBase * G.zoomRel) : 0);
    e.dael = null;
  } // 동시에 띄우는 수 상한(22 − 단계×3)은 그대로
  function killEnemy(e) {
    if (SKYV()) skyKillMs(e); // v37(05b) 생명의 잎 5 · 날카로운 이빨 15
    if (e.da > 0) dmgText(e);
    if (e.elite && !e.boss) {
      G.eliteKills++;
      inkHit(e.x, e.y - e.size * 0.3, e.el === 'none' ? G.p.form : e.inkv === e.el ? (STARV() ? 'star' : 'ink') : e.el);
      G.gems.push(ck74({ x: e.x, y: e.y, v: 0, it: IT.chest, kind: 'chest', tier: e.tier, pull: false })); // v74c: 관문 동안 떨어진 상자 표시
      if (Math.random() < D.POUCH.chance)
        G.gems.push({ x: e.x + 34 * G.S, y: e.y + 10 * G.S, v: 0, it: IT.pouch, kind: 'pouch', tier: e.tier, pull: false });
      G.shake = Math.max(G.shake, 0.3);
      if (Math.random() < KI.elite.p) dropKi(e.x, e.y, null, e.el);
      if (Math.random() < KI.elite.dark) dropKi(e.x, e.y, 'dark');
    }
    e.dead = true;
    G.kills++;
    if (G.elKills[e.el] !== undefined) G.elKills[e.el]++;
    if (!e.z2)
      G.fx.push({
        k: 'die',
        x: e.x,
        y: e.y,
        t: 0.2,
        d: 0.2,
        e: { d: e.d, size: e.size, face: e.face, mk: e.mk, col: e.col, boss: e.boss }
      });
    /* v31: 하늘 판 2부 잡몹 그림은 1부 흰 잔상 없음 */ burst(
      e.x,
      e.y - e.size * 0.3,
      e.boss ? 40 : 4,
      e.el === 'none' ? 'white' : e.inkv === e.el ? (STARV() ? 'star' : 'ink') : e.el,
      e.size * 2.2,
      Math.min(e.size * 0.16, 16 * G.S),
      0.4
    );
    if (e.boss) {
      if (G.boss === e) G.boss = null;
      if (!G.sky) G.gate.beat[e.tier] = 1; // v64: 이 단계 관문이 열림
      if (CAP65 && !G.sky && e.tier === G.p.stage) gateOpen();
      G.bosses++;
      G.shake = 0.7;
      G.flash = 0.45;
      sfx('boom');
      const T = D.TIER[e.tier];
      for (let i = 0; i < 12; i++) dropGem(e.x + rand(-0.4, 0.4) * e.size, e.y + rand(-0.3, 0.3) * e.size, 5 * T.xp, e.tier);
      G.gems.push({ x: e.x, y: e.y, v: 0, it: IT.chest, kind: 'chest', tier: e.tier, pull: false });
      coinRain(e.x, e.y - e.size * 0.3, 16);
      G.texts.push({ x: e.x, y: e.y - e.size * 0.7, t: 1.6, s: '우두머리 엽전 +25', c: '#ffd76a' });
      for (let i = 0; i < KI.boss.n; i++) dropKi(e.x, e.y, null, e.el);
      if (Math.random() < KI.boss.dark) dropKi(e.x, e.y, 'dark');
      return;
    }
    dropGem(e.x, e.y, e.xp, e.tier);
    if (Math.random() < KI.hunt) dropKi(e.x, e.y, null, e.el);
    if (G.gloom && Math.random() < KI.gloom.dark) dropKi(e.x, e.y, 'dark');
    const r = Math.random(),
      mK = 0.011 * earlyT('meatK'),
      gK = 0.01 * earlyT('magK') * (EAR() && !G.sky && EAR().magAll ? EAR().magAll : 1);
    if (r < mK) {
      G.gems.push({ x: e.x, y: e.y, v: 0, it: IT.meat, kind: 'meat', tier: G.p.stage, pull: false });
      TEL('dMeat' + TMIN());
    } else if (r < mK + gK) {
      G.gems.push({ x: e.x, y: e.y, v: 0, it: IT.magnet, kind: 'magnet', tier: G.p.stage, pull: false });
      TEL('dMag' + TMIN());
    } else if (r < 0.03) G.gems.push({ x: e.x, y: e.y, v: 0, it: IT.coin, kind: 'coin', tier: G.p.stage, pull: false });
  }
  // 기운 조각: 많이 키운 속성일수록 그 속성 조각이 잘 떨어진다. v47: 적이 떨어뜨리면 KI.byKill 확률로 잡은 속성(by) 그대로 — 난수는 전과 같이 한 번만 씀(앞부분 = 잡은 속성, 나머지를 0~1로 펴서 옛 방식) → 같은 씨앗 판 흐름이 그대로

  function kiEl(by) {
    const w = elWeights(),
      kp = G.sky || !EL4.includes(by) ? 0 : KI.byKill;
    let r = Math.random();
    if (r < kp) return by;
    let tot = 0;
    const q = EL4.map((e) => {
      const v = Math.pow(w[e] + 1, KI.pow);
      tot += v;
      return v;
    });
    r = ((r - kp) / (1 - kp)) * tot;
    for (let i = 0; i < 4; i++) {
      r -= q[i];
      if (r <= 0) return EL4[i];
    }
    return EL4[3];
  }
  function dropKi(x, y, el, by) {
    G.gems.push({
      x: x + rand(-20, 20) * G.S,
      y: y + rand(-20, 20) * G.S,
      v: 0,
      it: IT.gemR,
      kind: 'ki',
      el: el || kiEl(by),
      tier: G.p.stage,
      pull: false,
      z: 1,
      vz: rand(220, 320),
      ox: rand(-40, 40)
    });
  }
  function dropGem(x, y, v, tier) {
    if (G.gems.length > 360) {
      const g = G.gems[(Math.random() * G.gems.length) | 0];
      if (g.kind === 'gem') {
        g.v += v;
        return;
      }
    }
    const base = D.TIER[tier].xp;
    G.gems.push({
      x,
      y,
      v,
      it: v >= base * 5 ? IT.gemR : v >= base * 2 ? IT.gemG : IT.gemB,
      kind: 'gem',
      tier,
      pull: false,
      z: 1,
      vz: rand(170, 300),
      ox: rand(-50, 50)
    });
  }
  function updateEnemies(dt) {
    const p = G.p,
      es = G.enemies,
      pr = SP_R(),
      far = Math.hypot(VW, VH) * 0.5,
      [tpx, tpy] = G.sky ? skyHitPt() : [p.x, p.y]; // v36 C: 하늘 판 적은 머리(맞는 자리)를 쫓고 거기서 닿음
    for (const e of es) {
      if (e.dead) continue;
      if (e.prop) {
        e.flash -= dt;
        e.x = e.prop.x;
        e.y = e.prop.y;
        continue;
      } /* v28: 과녁은 제자리, 닿아도 안 아픔 */
      if (e.daT > 0 && (e.daT -= dt) <= 0) dmgText(e);
      let dx = tpx - e.x,
        dy = tpy - e.y;
      const d = Math.hypot(dx, dy) || 1;
      dx /= d;
      dy /= d;
      {
        const ma = e.boss && e.mode === 'dash' ? Math.atan2(e.dy, e.dx) : Math.atan2(dy, dx);
        if (Math.abs(angDiff(ma, (e.oct * Math.PI) / 4)) > 0.55) e.oct = ((Math.round(ma / (Math.PI / 4)) % 8) + 8) % 8;
        e.col = OCT_COL[e.oct];
        e.face = OCT_FACE[e.oct];
      }
      e.ph += dt * 6;
      e.flash -= dt;
      if (e.burn > 0) {
        e.burn -= dt;
        e.hp -= e.burnDps * dt;
        if (e.hp <= 0) {
          e.el = 'fire';
          killEnemy(e);
          continue;
        }
      }
      if (e.stun > 0) {
        e.stun -= dt;
        e.x += e.kx * dt;
        e.y += e.ky * dt;
        continue;
      }
      let sp = e.spd * (e.slow > 0 ? 1 - (e.slowK || 0.45) * (G.wf ?? 1) : 1);
      if (e.slow > 0) e.slow -= dt;
      if (e.boss) sp = bossBrain(e, dt, dx, dy, d) * (e.slow > 0 ? 0.8 : 1);
      else if (e.d.ranged) {
        const R = e.d.ranged,
          L = D.STAGES[e.tier].S,
          range = R.range * L * 0.45;
        if (d < range * 0.55) sp = -sp * 0.5;
        else if (d < range * 0.8) sp = 0;
        e.shot -= dt;
        if (e.shot <= 0 && d < range) {
          e.shot = R.cd;
          const v = R.spd * Math.pow(D.TIER[e.tier].spd, 0.9);
          G.eshots.push({ x: e.x, y: e.y - e.size * 0.3, vx: dx * v, vy: dy * v, r: e.size * 0.13, dmg: e.dmg, t: 4.5 });
        }
      }
      if (NEAR && !e.boss && sp > 0 && d < (e.r + pr) * NEAR_STOP) sp = 0;
      if (e.boss && e.mode === 'dash') {
        e.x += e.dx * sp * dt;
        e.y += e.dy * sp * dt;
      } else {
        e.x += dx * sp * dt;
        e.y += dy * sp * dt;
      }
      e.x += e.kx * dt;
      e.y += e.ky * dt;
      const f = Math.pow(0.002, dt);
      e.kx *= f;
      e.ky *= f;
      if (!e.boss && !e.d.fly)
        for (const o of G.solids) {
          if (o.tier < e.tier) continue;
          const ox = e.x - o.x,
            oy = e.y - o.cy2,
            rr = o.cr + e.r * 0.6,
            d2 = ox * ox + oy * oy;
          if (d2 < rr * rr) {
            const dd = Math.sqrt(d2) || 1,
              sg = dy * ox - dx * oy > 0 ? 1 : -1;
            e.x = o.x + (ox / dd) * rr - (oy / dd) * sg * sp * dt * 0.9;
            e.y = o.cy2 + (oy / dd) * rr + (ox / dd) * sg * sp * dt * 0.9;
          }
        }
      if (!e.boss && d > far + 500 * G.S) {
        if (e.tier <= p.stage - 2) {
          e.dead = true;
          continue;
        }
        const [x, y] = ringPos(e.size * 0.6);
        e.x = x;
        e.y = y;
      }
      if (d < e.r + pr && p.inv <= 0) hurtPlayer(e.boss && ON71B && D.GROW.b71 && D.GROW.b71.touch ? e.dmg * D.GROW.b71.touch[Math.min(4, e.tier || 0)] : e.dmg, e); // v71b 우두머리 몸 닿음 배율
    }
    // 겹치지 않게 밀어내기
    const cell = 60 * G.S,
      grid = new Map();
    for (const e of es) {
      if (e.dead || e.prop) continue;
      const k = ((e.x / cell) | 0) + ',' + ((e.y / cell) | 0);
      let a = grid.get(k);
      if (!a) grid.set(k, (a = []));
      a.push(e);
    }
    for (const arr of grid.values())
      for (let i = 0; i < arr.length; i++)
        for (let j = i + 1; j < arr.length; j++) {
          const a = arr[i],
            b = arr[j],
            dx = b.x - a.x,
            dy = b.y - a.y,
            d2 = dx * dx + dy * dy,
            rr = (a.r + b.r) * 0.85;
          if (d2 < rr * rr && d2 > 0.01) {
            const d = Math.sqrt(d2),
              push = (rr - d) * 0.5,
              ux = dx / d,
              uy = dy / d,
              wa = a.boss ? 0 : 1,
              wb = b.boss ? 0 : 1;
            a.x -= ux * push * wa;
            a.y -= uy * push * wa;
            b.x += ux * push * wb;
            b.y += uy * push * wb;
          }
        }
    G.enemies = es.filter((e) => !e.dead);
  }
  // ── v71b 우두머리 패턴(07a 설계 통과): 우두머리마다 셋, 체력 60%·30%에서 단계 ①②③(바뀔 때 0.6초 멈추며 먹이 번짐). 셋째 패턴은 ②부터.
  //    G.bz = 위험 자리(dl 초 뒤 나타나 w 초 예고 → 닿음 / life 초 남음). 한 번에 한 패턴, 끝나면 0.8초 이상 쉼, 같은 패턴은 많아야 두 번 잇달아. 예고는 모두 0.6초 이상.
  //    v65 '반 아래 탄 고리'와 천 년 우두머리의 예고 없는 탄은 없앰. ?v71a = 전(v71a)
  const BP71 = () => ON71B && B71();
  const PAT71 = { beetle: ['dash', 'spit', 'coil'], boar: ['pounce', 'claw', 'ghost'], golem: ['slam', 'roll', 'minion'], knight: ['foxfire', 'tails', 'clone'], wyvern: ['feather', 'swoop', 'dark'], wyrm: ['spiral', 'icicle', 'cloud'] };
  const NEAR71 = { coil: 1, claw: 1, slam: 1, tails: 1, dash: -1, spit: -1, roll: -1, foxfire: -1, swoop: -1, icicle: -1, clone: -1 }; // 1 = 가까우면, -1 = 멀면 더 자주
  const C71 = { poison: '96,128,52', ghost: '112,128,146', fox: '214,84,40', frost: '120,164,206', red: '150,12,22' }; // 심에만 쓰는 색(독 풀빛, 창귀 푸른 회색, 여우불 다홍, 서리 옅은 쪽빛)
  const RK71 = (b) => (D.GROW.b71 && D.GROW.b71.rk ? D.GROW.b71.rk[Math.min(4, b.tier || 0)] : 1); // v71b 단계마다 쉼 배율
  const K71 = () => (D.GROW.b71 ? D.GROW.b71.dmg[Math.min(4, (G.boss && G.boss.tier) || 0)] : 1); // v71b 패턴 피해 배율(단계마다)
  const bzAdd = (h) => {
    const o = Object.assign({ dl: 0, w: 0, W: 0, life: 0.15, t: 0 }, h),
      f = K71();
    for (const q of ['dmg', 'body', 'per']) if (o[q]) o[q] *= f;
    (G.bz || (G.bz = [])).push(o);
    return o;
  };
  const ph71 = (b) => (b.hp > b.maxHp * 0.6 ? 0 : b.hp > b.maxHp * 0.3 ? 1 : 2);
  const to71 = (x, y) => {
    const dx = G.p.x - x,
      dy = G.p.y - y,
      d = Math.hypot(dx, dy) || 1;
    return [dx / d, dy / d];
  };
  function shot71(b, a, v, dmg, x = b.x, y = b.y - b.size * 0.15) {
    G.eshots.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: Math.max(b.size * 0.045, 7 * G.S), dmg: dmg * K71(), t: 5, bs: 1 });
  }
  function aim71(b, dx, dy, w) {
    b.mode = 'aim';
    b.modeT = w;
    b.dx = dx;
    b.dy = dy;
    bzAdd({ k: 'rect', x: b.x, y: b.y, a: Math.atan2(dy, dx), len: b.spd * 6 * 0.55 + b.r * 1.5, wid: b.r * 2, w, W: w, life: 0 });
  }
  const PAT = {
    // 왕지네: 몸통 돌진(③ 두 번, 둘째 예고 0.6) · 독침 부채 · 휘감기(독 자국 2.5초)
    dash(b, m, dt, dx, dy) {
      if (!m.s) {
        m.s = 1;
        m.i = 0;
        aim71(b, dx, dy, 0.75);
        return 0;
      }
      if (b.mode === 'aim') {
        if (b.modeT <= 0) {
          b.mode = 'dash';
          b.modeT = 0.55;
        }
        return 0;
      }
      if (b.mode === 'dash') {
        if (b.modeT <= 0) {
          b.mode = '';
          if (++m.i < (m.ph >= 2 ? 2 : 1)) aim71(b, ...to71(b.x, b.y), 0.6);
          else m.done = 1;
        }
        return b.spd * 6;
      }
      m.done = 1;
      return 0;
    },
    spit(b, m, dt, dx, dy) {
      if (!m.s) {
        m.s = 1;
        m.a = Math.atan2(dy, dx);
        for (let i = -2; i <= 2; i++) bzAdd({ k: 'rect', x: b.x, y: b.y, a: m.a + i * 0.26, len: 300 * G.S, wid: 10 * G.S, w: 0.6, W: 0.6, life: 0, col: C71.poison, thin: 1 });
        return 0;
      }
      if (m.s === 1 && m.t >= 0.6) {
        m.s = 2;
        for (let i = -2; i <= 2; i++) shot71(b, m.a + i * 0.26, 120 * b.L, b.dmg * 0.85);
      }
      if (m.t >= 0.9) m.done = 1;
      return 0;
    },
    coil(b, m, dt) {
      const p = G.p,
        R = 190 * G.S;
      if (!m.s) {
        m.s = 1;
        m.cx = p.x;
        m.cy = p.y;
        m.a0 = Math.atan2(b.y - p.y, b.x - p.x);
        m.r0 = Math.hypot(b.y - p.y, b.x - p.x);
        m.dir = Math.random() < 0.5 ? 1 : -1;
        bzAdd({ k: 'arc', x: m.cx, y: m.cy, r: R, a: m.a0, span: 1.5 * Math.PI * m.dir, w: 0.8, W: 0.8, life: 0, col: C71.poison });
        return 0;
      }
      if (m.t < 0.8) return 0;
      const q = Math.min(1, (m.t - 0.8) / 2),
        a = m.a0 + q * 1.5 * Math.PI * m.dir,
        r = m.r0 + (R - m.r0) * Math.min(1, q * 4);
      b.x = m.cx + Math.cos(a) * r;
      b.y = m.cy + Math.sin(a) * r;
      if ((m.pt = (m.pt || 0) - dt) <= 0 && q > 0.12) {
        m.pt = 0.1;
        bzAdd({ k: 'circ', x: b.x, y: b.y, r: 30 * G.S, life: 2.5, L: 2.5, per: b.dmg * 0.4, col: C71.poison, pool: 1 });
      }
      if (q >= 1) m.done = 1;
      return 0;
    },
    // 늙은 범: 덮치기(③ 두 번) · 할퀴기 부채 · 창귀 부르기(셋이 느리게 쫓다 3초 뒤 사라짐)
    pounce(b, m) {
      const p = G.p,
        n = m.ph >= 2 ? 2 : 1;
      if (!m.s || (m.s === 2 && m.i < n && m.t >= 0.15)) {
        m.i = m.i || 0;
        m.s = 1;
        m.t = 0;
        m.W = m.i ? 0.7 : 0.8;
        m.tx = p.x;
        m.ty = p.y;
        m.fx = b.x;
        m.fy = b.y;
        bzAdd({ k: 'circ', x: m.tx, y: m.ty, r: 56 * G.S, w: m.W, W: m.W, dmg: b.dmg * 1.3, why: 'bSlam', boom: 1 });
        return 0;
      }
      if (m.s === 1) {
        const q = clamp((m.t - (m.W - 0.3)) / 0.3, 0, 1);
        b.x = m.fx + (m.tx - m.fx) * q;
        b.y = m.fy + (m.ty - m.fy) * q;
        if (m.t >= m.W) {
          m.s = 2;
          m.i++;
          m.t = 0;
        }
        return 0;
      }
      if (m.t >= 0.35) m.done = 1;
      return 0;
    },
    claw(b, m, dt, dx, dy) {
      if (!m.s) {
        m.s = 1;
        bzAdd({ k: 'sect', x: b.x, y: b.y, a: Math.atan2(dy, dx), r: b.r + 190 * G.S, half: 0.62, w: 0.6, W: 0.6, life: 0.25, dmg: b.dmg, why: 'bSlam', claw: 1 });
        return 0;
      }
      if (m.t >= 0.9) m.done = 1;
      return 0;
    },
    ghost(b, m) {
      const at = (i) => [b.x + (i - 1) * b.r * 0.8, b.y - b.size * 0.3];
      if (!m.s) {
        m.s = 1;
        for (let i = 0; i < 3; i++) bzAdd({ k: 'mark', x: at(i)[0], y: at(i)[1], r: 24 * G.S, w: 0.7, W: 0.7, life: 0, col: C71.ghost });
        return 0;
      }
      if (m.s === 1 && m.t >= 0.7) {
        m.s = 2;
        for (let i = 0; i < 3; i++) bzAdd({ k: 'ghost', x: at(i)[0], y: at(i)[1], r: 22 * G.S, life: 3, L: 3, v: G.stat.speed * 0.62, body: b.dmg * 0.7, col: C71.ghost, ph: Math.random() * TAU });
      }
      if (m.t >= 1.2) m.done = 1;
      return m.t > 0.7 ? b.spd * 0.6 : 0;
    },
    // 맷돌 장군: 내려찍기(②부터 틈 셋인 충격 고리) · 맷돌 굴리기(갔다가 돌아옴) · 졸개 부르기(싸움에 많아야 세 번)
    slam(b, m, dt, dx, dy, d) {
      if (!m.s) {
        if (d > b.size * 1.2 && m.t < 2.5) return b.spd * 1.3;
        m.s = 1;
        m.t = 0;
        b.mode = 'slam';
        bzAdd({ k: 'circ', x: b.x, y: b.y, r: b.size * 0.95, w: 0.9, W: 0.9, dmg: b.dmg * 1.3, why: 'bSlam', boom: 1 });
        return 0;
      }
      if (m.s === 1 && m.t >= 0.9) {
        m.s = 2;
        b.mode = '';
        if (m.ph >= 1) bzAdd({ k: 'ring', x: b.x, y: b.y, r0: b.size * 0.95, r1: b.size * 0.95 + 520 * G.S, life: 1.6, L: 1.6, band: 16 * G.S, gaps: 3, ga: Math.random() * TAU, gw: 0.42, dmg: b.dmg * 0.9, why: 'bSlam' });
      }
      if (m.t >= 1.3) m.done = 1;
      return 0;
    },
    roll(b, m, dt, dx, dy) {
      const L = 820 * G.S,
        rs = 52 * G.S;
      if (!m.s) {
        m.s = 1;
        m.a = Math.atan2(dy, dx);
        m.x0 = b.x;
        m.y0 = b.y;
        bzAdd({ k: 'rect', x: b.x, y: b.y, a: m.a, len: L, wid: rs * 2, w: 0.7, W: 0.7, life: 0 });
        return 0;
      }
      if (m.t >= 0.7 && !m.h) m.h = bzAdd({ k: 'stone', x: b.x, y: b.y, r: rs, a: m.a, len: L, life: 9, body: b.dmg, why: 'bSlam', rot: 0 });
      if (m.h) {
        const q = (m.t - 0.7) / 1.1,
          f = clamp(q < 1 ? q : 2 - q, 0, 1);
        m.h.x = m.x0 + Math.cos(m.a) * L * f;
        m.h.y = m.y0 + Math.sin(m.a) * L * f;
        m.h.rot += dt * 9 * (q < 1 ? 1 : -1);
        if (q >= 1 && !m.back) {
          m.back = 1;
          m.h.hitT = 0;
        }
        if (q >= 2) {
          m.h.life = 0;
          m.done = 1;
        }
      }
      return 0;
    },
    minion(b, m) {
      const p = G.p;
      if (!m.s) {
        m.s = 1;
        b.mn71 = (b.mn71 || 0) + 1;
        m.pts = [];
        const a0 = Math.random() * TAU;
        for (let i = 0; i < 4; i++) {
          const a = a0 + (i * TAU) / 4,
            x = p.x + Math.cos(a) * 230 * G.S,
            y = p.y + Math.sin(a) * 230 * G.S;
          m.pts.push([x, y]);
          bzAdd({ k: 'mark', x, y, r: 40 * G.S, w: 0.8, W: 0.8, life: 0 });
        }
        return 0;
      }
      if (m.s === 1 && m.t >= 0.8) {
        m.s = 2;
        for (const [x, y] of m.pts) spawnEnemy('goblin', x, y);
      }
      if (m.t >= 1.1) m.done = 1;
      return 0;
    },
    // 다섯꼬리 여우: 여우불(다섯이 돌다 하나씩) · 꼬리 다섯 갈래 · 분신(셋이 나란히 돌진, 셋 다 아프고 진짜만 체력이 깎임)
    foxfire(b, m) {
      if (!m.s) {
        m.s = 1;
        m.o = [];
        m.n = 0;
        for (let i = 0; i < 5; i++) m.o.push(bzAdd({ k: 'orb', x: b.x, y: b.y, r: 10 * G.S, w: 0.8, W: 0.8, life: 9, i, col: C71.fox }));
        return 0;
      }
      for (const h of m.o)
        if (h.life > 0) {
          const a = G.t * 2 + (h.i * TAU) / 5;
          h.x = b.x + Math.cos(a) * b.r * 1.6;
          h.y = b.y - b.size * 0.3 + Math.sin(a) * b.r * 1.1;
        }
      if (m.t >= 0.8)
        while (m.n < 5 && m.n * 0.35 <= m.t - 0.8) {
          const h = m.o[m.n++],
            [ux, uy] = to71(h.x, h.y);
          h.life = 0;
          shot71(b, Math.atan2(uy, ux), 230 * b.L, b.dmg * 0.85, h.x, h.y);
        }
      if (m.n >= 5) m.done = 1;
      return m.t < 0.8 ? 0 : b.spd * 0.5;
    },
    tails(b, m) {
      if (!m.s) {
        m.s = 1;
        const a0 = Math.atan2(G.p.y - b.y, G.p.x - b.x) + TAU / 10;
        for (let i = 0; i < 5; i++) bzAdd({ k: 'rect', x: b.x, y: b.y, a: a0 + (i * TAU) / 5, len: 700 * G.S, wid: 44 * G.S, w: 0.8, W: 0.8, life: 0.25, dmg: b.dmg, why: 'bSlam', col: C71.fox });
        return 0;
      }
      if (m.t >= 1.2) m.done = 1;
      return 0;
    },
    clone(b, m, dt, dx, dy) {
      const off = b.r * 3.2;
      if (!m.s) {
        m.s = 1;
        m.dx = dx;
        m.dy = dy;
        m.c = [-1, 1].map((s) => bzAdd({ k: 'clone', x: b.x - dy * off * s, y: b.y + dx * off * s, r: b.r * 0.85, w: 0.9, W: 0.9, life: 9, body: b.dmg, src: b })); // 예고 동안은 보이기만
        for (const s of [-1, 1]) bzAdd({ k: 'rect', x: b.x - dy * off * s, y: b.y + dx * off * s, a: Math.atan2(dy, dx), len: b.spd * 6 * 0.55 + b.r * 1.5, wid: b.r * 2, w: 0.9, W: 0.9, life: 0 });
        aim71(b, dx, dy, 0.9);
        return 0;
      }
      if (b.mode === 'aim') {
        if (b.modeT <= 0) {
          b.mode = 'dash';
          b.modeT = 0.55;
        }
        return 0;
      }
      if (b.mode === 'dash') {
        for (const h of m.c) {
          h.x += m.dx * b.spd * 6 * dt;
          h.y += m.dy * b.spd * 6 * dt;
        }
        if (b.modeT <= 0) {
          b.mode = '';
          for (const h of m.c) h.life = h.fade = 0.3;
          m.done = 1;
        }
        return b.spd * 6;
      }
      m.done = 1;
      return 0;
    },
    // 부엉 귀신 왕: 깃털 비(일곱이 차례로) · 활강(화면을 가로지름) · 어둠 좁히기(밝은 원 밖은 어둡고 조금씩 아픔 4초)
    feather(b, m) {
      if (!m.s) {
        m.s = 1;
        const p = G.p;
        const P = [],
          fr = 50 * G.S; // 반지름+이무기 < 0.5초에 가는 거리(약 70)
        for (let i = 0; i < 7; i++) {
          let x = p.x,
            y = p.y;
          for (let k = 0; i && k < 16; k++) {
            const a = Math.random() * TAU,
              r = (110 + Math.random() * 200) * G.S;
            x = p.x + Math.cos(a) * r;
            y = p.y + Math.sin(a) * r * 0.85;
            if (P.every(([u, v]) => (u - x) * (u - x) + (v - y) * (v - y) > fr * fr * 4.4)) break; // 깃털끼리 떨어지게(사이로 지나갈 틈)
          }
          P.push([x, y]);
          bzAdd({ k: 'circ', x, y, r: fr, dl: i * 0.18, w: 0.8, W: 0.8, dmg: b.dmg * 0.9, why: 'bShot', feather: 1 });
        }
        return 0;
      }
      if (m.t >= 0.8 + 6 * 0.18 + 0.3) m.done = 1;
      return 0;
    },
    swoop(b, m) {
      const p = G.p;
      if (!m.s) {
        m.s = 1;
        m.a = Math.atan2(p.y - b.y, p.x - b.x);
        m.x0 = b.x;
        m.y0 = b.y;
        m.len = Math.hypot(p.x - b.x, p.y - b.y) + 600 * G.S;
        bzAdd({ k: 'rect', x: b.x, y: b.y, a: m.a, len: m.len, wid: b.r * 2, w: 0.9, W: 0.9, life: 0 });
        b.mode = 'aim';
        b.modeT = 0.9;
        b.dx = Math.cos(m.a);
        b.dy = Math.sin(m.a);
        return 0;
      }
      if (m.t < 0.9) return 0;
      const q = Math.min(1, (m.t - 0.9) / 0.8);
      b.mode = 'dash';
      b.modeT = 1;
      b.x = m.x0 + Math.cos(m.a) * m.len * q;
      b.y = m.y0 + Math.sin(m.a) * m.len * q;
      if (q >= 1) {
        b.mode = '';
        m.done = 1;
      }
      return 0;
    },
    dark(b, m) {
      if (!m.s) {
        m.s = 1;
        bzAdd({ k: 'dark', x: G.p.x, y: G.p.y, r: 175 * G.S, w: 1.2, W: 1.2, life: 4, L: 4, per: b.dmg * 0.4 });
        return 0;
      }
      if (m.t >= 5.2) m.done = 1;
      return b.spd * 0.5;
    },
    // 냉기 구름 귀왕: 서리 나선(두 갈래 2초) · 고드름 줄(한 칸이 빈 줄이 다가옴) · 냉기 구름(셋, 안에서 30% 느려짐·조금 아픔)
    spiral(b, m) {
      if (!m.s) {
        m.s = 1;
        m.n = 0;
        m.a = Math.random() * TAU;
        m.rot = Math.random() < 0.5 ? 1.6 : -1.6;
        for (const s of [0, Math.PI]) bzAdd({ k: 'rect', x: b.x, y: b.y, a: m.a + s, len: 260 * G.S, wid: 12 * G.S, w: 0.7, W: 0.7, life: 0, col: C71.frost, thin: 1 });
        return 0;
      }
      if (m.t < 0.7) return 0;
      while (m.n < 19 && m.n * 0.11 <= m.t - 0.7) {
        const a = m.a + m.rot * m.n * 0.11;
        shot71(b, a, 130 * b.L, b.dmg * 0.8);
        shot71(b, a + Math.PI, 130 * b.L, b.dmg * 0.8);
        m.n++;
      }
      if (m.n >= 19) m.done = 1;
      return 0;
    },
    icicle(b, m) {
      const p = G.p;
      if (!m.s) {
        m.s = 1;
        const [ux, uy] = to71(b.x, b.y),
          gap = 2 + ((Math.random() * 5) | 0),
          cw = 62 * G.S,
          x0 = p.x - ux * 300 * G.S,
          y0 = p.y - uy * 300 * G.S;
        for (let r = 0; r < 10; r++)
          for (let j = 0; j < 9; j++) {
            if (j === gap) continue;
            const o = (j - 4) * cw,
              al = r * 70 * G.S;
            bzAdd({ k: 'circ', x: x0 + ux * al - uy * o, y: y0 + uy * al + ux * o, r: cw * 0.5, dl: r * 0.22, w: 0.8, W: 0.8, dmg: b.dmg * 0.9, why: 'bShot', ice: 1, col: C71.frost });
          }
        return 0;
      }
      if (m.t >= 0.8 + 9 * 0.22 + 0.3) m.done = 1;
      return 0;
    },
    cloud(b, m) {
      if (!m.s) {
        m.s = 1;
        const p = G.p,
          a0 = Math.random() * TAU;
        for (let i = 0; i < 3; i++) {
          const a = a0 + (i * TAU) / 3 + Math.random() - 0.5,
            r = (240 + Math.random() * 100) * G.S,
            va = Math.random() * TAU;
          bzAdd({ k: 'cloud', x: p.x + Math.cos(a) * r, y: p.y + Math.sin(a) * r, r: 100 * G.S, w: 1, W: 1, life: 5, L: 5, per: b.dmg * 0.3, vx: Math.cos(va) * 30 * G.S, vy: Math.sin(va) * 30 * G.S, col: C71.frost });
        }
        return 0;
      }
      if (m.t >= 6) m.done = 1;
      return b.spd * 0.6;
    }
  };
  function brain71(b, dt, dx, dy, d) {
    const k = PAT71[b.type] || PAT71.beetle,
      ph = ph71(b);
    b.modeT -= dt;
    if (ph > (b.ph71 || 0)) {
      b.ph71 = ph;
      b.pz = 0.6; // 하던 패턴은 마저 하고 쉼
      G.fx.push({ k: 'ring', x: b.x, y: b.y - b.size * 0.2, t: 0.6, d: 0.6, s: b.size * 0.9, c: '29,26,24' });
      burst(b.x, b.y - b.size * 0.3, 18, 'ink', b.size * 1.6, b.size * 0.05, 0.6);
    }
    if (b.pz > 0 && !b.m71) {
      b.pz -= dt;
      return 0;
    }
    const m = b.m71;
    if (m) {
      m.t += dt;
      const sp = PAT[m.k](b, m, dt, dx, dy, d);
      if (m.done) {
        b.m71 = null;
        b.r71 = ((D.GROW.b71.rest[0] + Math.random() * D.GROW.b71.rest[1]) * RK71(b)) / b65('act', b.tier); // v71b 쉼(데이터, 단계마다 배율)
      }
      return sp;
    }
    b.r71 = (b.r71 == null ? D.GROW.b71.rest[0] * 2 * RK71(b) : b.r71) - dt;
    if (b.r71 > 0) return d < b.r + 40 * G.S ? b.spd * 0.3 : b.spd;
    const H = b.h71 || (b.h71 = []),
      far = d / G.S,
      Wt = [];
    let tot = 0;
    for (let i = 0; i < k.length; i++) {
      const n = k[i];
      if (i === 2 && ph < 1) continue;
      if (n === 'minion' && (b.mn71 || 0) >= 3) continue;
      if (H.length >= 2 && H[H.length - 1] === n && H[H.length - 2] === n) continue;
      const q = NEAR71[n] || 0,
        w = q > 0 ? (far < 260 ? 2 : 0.6) : q < 0 ? (far > 220 ? 2 : 0.7) : 1;
      Wt.push([n, w]);
      tot += w;
    }
    let r = Math.random() * tot,
      n = Wt[0][0];
    for (const [a, w] of Wt)
      if ((r -= w) <= 0) {
        n = a;
        break;
      }
    H.push(n);
    if (H.length > 8) H.shift();
    (G.p71 || (G.p71 = {}))[n] = (G.p71[n] || 0) + 1;
    b.m71 = { k: n, t: 0, ph, s: 0 };
    return 0;
  }
  // 위험 자리 안인지(pr = 이무기 반지름). dark 는 밝은 원 밖이 위험
  function in71(h, x, y, pr) {
    const dx = x - h.x,
      dy = y - h.y;
    if (h.k === 'rect' || h.k === 'stoneP') {
      const c = Math.cos(h.a),
        s = Math.sin(h.a),
        u = dx * c + dy * s,
        v = -dx * s + dy * c;
      return u > -pr && u < h.len + pr && Math.abs(v) < h.wid / 2 + pr;
    }
    if (h.k === 'sect') return dx * dx + dy * dy < (h.r + pr) * (h.r + pr) && Math.abs(angDiff(Math.atan2(dy, dx), h.a)) < h.half + pr / Math.max(1, Math.hypot(dx, dy));
    if (h.k === 'ring') {
      const d = Math.hypot(dx, dy),
        rr = h.r0 + (h.r1 - h.r0) * clamp(h.t / h.L, 0, 1);
      if (Math.abs(d - rr) > h.band + pr) return false;
      const a = Math.atan2(dy, dx);
      for (let i = 0; i < h.gaps; i++) if (Math.abs(angDiff(a, h.ga + (i * TAU) / h.gaps)) < h.gw) return false;
      return true;
    }
    if (h.k === 'dark') return Math.hypot(dx, dy) > h.r;
    if (h.k === 'arc' || h.k === 'mark' || h.k === 'orb') return false;
    return dx * dx + dy * dy < (h.r + pr) * (h.r + pr);
  }
  function bz71(dt, pr) {
    const L = G.bz;
    if (!L || !L.length) return;
    if (G.sky || !G.boss || G.boss.dead) {
      L.length = 0;
      return;
    }
    const p = G.p;
    for (const h of L) {
      if (h.dl > 0) {
        h.dl -= dt;
        continue;
      }
      if (h.w > 0) {
        h.w -= dt;
        if (h.w > 0) continue;
        if (h.dmg && h.k !== 'ring' && in71(h, p.x, p.y, pr)) hurtPlayer(h.dmg, null, h.why || 'bSlam');
        if (h.boom) {
          G.shake = Math.max(G.shake, 0.35);
          sfx('boom');
        }
        continue;
      }
      h.life -= dt;
      h.t += dt;
      if (h.k === 'ghost') {
        const [ux, uy] = to71(h.x, h.y);
        h.x += ux * h.v * dt;
        h.y += uy * h.v * dt;
        h.ph += dt * 6;
      } else if (h.k === 'cloud') {
        h.x += h.vx * dt;
        h.y += h.vy * dt;
      }
      if (h.life <= 0) continue;
      if (h.k === 'ring' && h.dmg && !h.hit && in71(h, p.x, p.y, pr)) {
        h.hit = 1;
        hurtPlayer(h.dmg, null, h.why);
      }
      if (h.body && !h.fade && in71(h, p.x, p.y, pr)) {
        if (h.k === 'stone') {
          if (!(h.hitT > 0)) {
            h.hitT = 1;
            hurtPlayer(h.body, null, h.why);
          }
        } else {
          hurtPlayer(h.body, null, h.why || 'bBody');
          if (h.k === 'ghost') h.life = 0;
        }
      }
      if (h.per) {
        if (in71(h, p.x, p.y, pr)) {
          if ((h.tk = (h.tk ?? 0.3) - dt) <= 0) {
            h.tk = 1;
            hurtPlayer(h.per, null, 'bSlam');
          }
          if (h.k === 'cloud') G.cold71 = G.t + 0.1;
        } else h.tk = 0.3;
      }
    }
    G.bz = L.filter((h) => h.dl > 0 || h.w > 0 || h.life > 0);
  }
  // 봇: 예고가 뜬(또는 닿고 있는) 위험 자리에서 가장 가까운 바깥으로
  function botBz71(p) {
    let x = 0,
      y = 0;
    const m = 24 * G.S;
    for (const h of G.bz) {
      if (h.dl > 0) continue;
      const warn = h.w > 0,
        live = !warn && h.life > 0;
      if (!((warn && (h.dmg || h.k === 'rect' || h.k === 'dark')) || (live && (h.body || h.per || h.k === 'ring')))) continue;
      const dx = p.x - h.x,
        dy = p.y - h.y,
        d = Math.hypot(dx, dy) || 1;
      if (h.k === 'dark') {
        if (d > h.r * 0.55) {
          x -= (dx / d) * 3;
          y -= (dy / d) * 3;
        }
        continue;
      }
      if (h.k === 'ring') {
        const rr = h.r0 + (h.r1 - h.r0) * clamp(h.t / h.L, 0, 1);
        if (d - rr > 0 && d - rr < 140 * G.S) {
          const a = Math.atan2(dy, dx);
          let best = 0,
            bd = 9;
          for (let i = 0; i < h.gaps; i++) {
            const g = angDiff(h.ga + (i * TAU) / h.gaps, a);
            if (Math.abs(g) < Math.abs(bd)) bd = g;
          }
          best = bd > 0 ? 1 : -1;
          x += (-dy / d) * best * 3;
          y += (dx / d) * best * 3;
        }
        continue;
      }
      if (!in71(h, p.x, p.y, m)) continue;
      if (h.k === 'rect') {
        const c = Math.cos(h.a),
          s = Math.sin(h.a),
          v = -dx * s + dy * c,
          g = v >= 0 ? 1 : -1;
        x += -s * g * 3;
        y += c * g * 3;
      } else {
        x += (dx / d) * 3;
        y += (dy / d) * 3;
      }
    }
    return [x, y];
  }
  function bossBrain(b, dt, dx, dy, d) {
    if (BP71()) return brain71(b, dt, dx, dy, d);
    b.act -= dt * b65('act', b.tier);
    bossRing(b, dt);
    b.modeT -= dt;
    const pat = b.d.pattern,
      sz = b.size;
    if (pat === 'slam') {
      if (b.mode === 'slam') {
        if (b.modeT <= 0) b.mode = '';
        return 0;
      }
      if (b.act <= 0 && d < sz * 1.3) {
        b.act = 4;
        b.mode = 'slam';
        b.modeT = 0.9;
        G.zones.push({ x: b.x, y: b.y, r: sz * 0.95, t: 0.9, d: 0.9, dmg: b.dmg * 1.3 });
      }
      return b.spd;
    }
    if (pat === 'dash') {
      if (b.mode === 'aim') {
        if (b.modeT <= 0) {
          b.mode = 'dash';
          b.modeT = 0.55;
        }
        return 0;
      }
      if (b.mode === 'dash') {
        if (b.modeT <= 0) b.mode = '';
        return b.spd * 6;
      }
      if (b.act <= 0 && d < sz * 3.2) {
        b.act = 4.2;
        b.mode = 'aim';
        b.modeT = 0.75;
        b.dx = dx;
        b.dy = dy;
        G.zones.push({ x: b.x, y: b.y, r: 0, t: 0.75, d: 0.75, dmg: 0, line: [dx, dy, b.spd * 6 * 0.55 + sz * 0.4, sz * 0.5] });
      }
      return b.spd;
    }
    if (b.act <= 0) {
      b.act = 2.8;
      b.ph2 = (b.ph2 || 0) + 0.4;
      const n = b.hp < b.maxHp * 0.5 ? 14 : 10,
        v = 26 * b.L * 1.0 * 5,
        r = sz * 0.045;
      for (let i = 0; i < n; i++) {
        const a = b.ph2 + (i / n) * TAU;
        G.eshots.push({ x: b.x, y: b.y - sz * 0.15, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r, dmg: b.dmg * 0.8, t: 5, bs: 1 });
      }
      for (let i = -1; i <= 1; i++) {
        const a = Math.atan2(dy, dx) + i * 0.22;
        G.eshots.push({ x: b.x, y: b.y - sz * 0.15, vx: Math.cos(a) * v * 1.7, vy: Math.sin(a) * v * 1.7, r, dmg: b.dmg * 0.9, t: 4, bs: 1 });
      }
    }
    return d < sz * 0.5 ? b.spd * 0.3 : b.spd;
  }
  const SP_R = () => 15 * G.S;
  /* v54-A 겹친 적: 탄·숨결은 입(하늘 판) / 똬리 둘레(1부)에서 나가 그 안쪽에 겹친 적을 건너뛰었음 → 몸에 닿은 적은 쏘는 순간 한 묶음에 한 번 꼭 맞음. 적은 몸 안으로 더 파고들지 않음. ?oldnear = v53 */ const NEAR =
      !/[?&]oldnear(=|&|$)/.test(location.search),
    NEAR_STOP = 0.7;
  function nearPt() {
    const p = G.p;
    return G.sky ? skyHitPt() : [p.x, p.y];
  }
  function nearList() {
    const p = G.p,
      [x0, y0] = nearPt(),
      [x1, y1] = G.sky ? mouth() : p1Circ(),
      dx = x1 - x0,
      dy = y1 - y0,
      L2 = dx * dx + dy * dy || 1,
      pr = SP_R(),
      out = [];
    for (const e of G.enemies) {
      if (e.dead) continue;
      const k = clamp(((e.x - x0) * dx + (e.y - y0) * dy) / L2, 0, 1),
        rr = e.r + pr;
      if (dist2(e.x, e.y, x0 + dx * k, y0 + dy * k) < rr * rr) out.push(e);
    }
    return out;
  }
  function nearTag(tag, cd, dmg, kb, el) {
    if (!NEAR) return;
    const [x, y] = nearPt();
    for (const e of nearList()) {
      if ((e.hitCd[tag] || 0) > G.t) continue;
      e.hitCd[tag] = G.t + cd;
      hurtEnemy(e, dmg, x, y, kb, el);
    }
  }
  function nearHit(s) {
    s.nr = 1;
    const [x, y] = nearPt(),
      lim = G.sky ? 60 * G.S : 130 * G.S;
    if (dist2(s.x, s.y, x, y) > lim * lim) return;
    if (G.nrT !== G.t) {
      G.nrT = G.t;
      G.nrU = {};
    }
    const key = s.br ? 'br' : s.k + s.el + (s.ink ? 'i' : ''),
      U = G.nrU[key] || (G.nrU[key] = new Set());
    for (const e of nearList()) {
      if (U.has(e)) continue;
      U.add(e);
      if (s.one) {
        // v67: 관통 없는 탄(불씨탄·바람 칼날)은 몸에 붙은 적 하나만 맞히고 끝남
        s.x = e.x;
        s.y = e.y;
        s.t = 0;
      }
      if (s.hit) s.hit.add(e);
      if (s.tag) e.hitCd[s.tag] = G.t + 0.25;
      HITINK = s.ink ? 1 : 0;
      hurtEnemy(e, s.dmg, x, y, 120 * G.S, s.k === 'gust' ? 'wind' : s.el);
      HITINK = 0;
      if (s.ink) e.slow = Math.max(e.slow, 1.6);
      if (s.br) skyBrHit(s, e);
      G.fx.push({
        k: s.el === 'water' ? 'splash' : s.el === 'wind' || s.k === 'gust' ? 'wpuff' : 'boom',
        x: e.x,
        y: e.y - e.size * 0.2,
        t: 0.2,
        d: 0.2,
        s: 46 * G.S,
        ink: s.ink
      });
      if (s.one) {
        if (s.bl) blast67(s, e);
        break;
      }
    }
  }
  // v38 측정: 판 기록(숫자는 안 바꿈, 난수 안 씀) — 분마다 드롭·줍기·잃은 체력·가장 낮은 체력, 레벨 오른 시각
  const TEL = (k, v = 1) => {
      if (!G) return;
      const T = G.tel || (G.tel = {});
      T[k] = (T[k] || 0) + v;
    },
    TMIN = () => Math.floor((G.t || 0) / 60);
  function hurtPlayer(dmg, src, why) {
    const p = G.p;
    if (p.inv > 0 || G.evo || G.warp || G.win || dbg.god) return;
    if (p.shield > 0) {
      p.shield--;
      p.inv = 0.5;
      G.fx.push({ k: 'ring', x: p.x, y: p.y, t: 0.35, d: 0.35, s: 130 * G.S, c: '120,200,255' });
      sfx('water');
      if (lvOf('bubble') >= 3)
        hitCircle(p.x, p.y, 130 * G.S * G.stat.area, 40 * G.stat.power * elBonus('water'), 500 * G.S, null, 0, 'water');
      return;
    }
    if (HID) dmg = HID.hurt(dmg); /* 조사_히든 */
    dmg = Math.max(1, dmg * G.stat.armor * stArm());
    p.hp -= dmg;
    if (!G.sky) {
      const c = why || (src && src.boss ? 'bBody' : src && src.elite ? 'elite' : 'body');
      G.hc[c] = (G.hc[c] || 0) + dmg / p.maxHp;
    }
    TEL('h' + TMIN(), dmg / p.maxHp);
    {
      const T = G.tel,
        k = 'm' + TMIN();
      if (!(k in T) || T[k] > p.hp / p.maxHp) T[k] = p.hp / p.maxHp;
    }
    G.hurtN = (G.hurtN || 0) + dmg / p.maxHp;
    G.minHp = Math.min(G.minHp ?? 1, p.hp / p.maxHp);
    p.inv = 0.6 + (ms('regen', 10) ? D.SKY.ms.invPlus : 0);
    p.hurt = 0.25;
    G.shake = Math.max(G.shake, 0.25);
    sfx('hurt');
    if (G.sky) {
      G.hitFx = 0.45;
      if (!dbg.bot) G.hitStop = 0.07;
    } // v35 B-3: 하늘 판 맞음 표시(붉은 번쩍·테·체력 줄) + 짧은 멈칫(봇 시험은 끔)
    if (SKYV()) skyHurtMs(); // v37(05b) 고비: 단단한 비늘 10 · 강한 심장 5·15
    if (p.hp <= 0) {
      if (ms('maxhp', 15) && !G.sky.rev) {
        G.sky.rev = 1;
        p.hp = p.maxHp * D.SKY.ms.revive;
        p.inv = 2;
        G.flash = 0.5;
        G.banner = { text: '강한 심장 — 다시 일어선다!', t: 2 };
      } else {
        p.hp = 0;
        G.over = true;
      }
    }
  }

  // ---------- 기술 ----------
  // v38 A: 스틱을 놓으면 가장 가까운 적 쪽으로 고개를 돌림(하늘 판 회전 빠르기 SKY_DTURN, 순간 꺾기 없음). 적이 없으면 마지막 방향
  function relAim(dt, ix, iy) {
    if (Math.hypot(ix, iy) > 0.2) return;
    const p = G.p;
    G.relT = (G.relT || 0) + dt;
    const t = nearestEnemy(p.x, p.y, 520 * G.S);
    if (!t) return;
    G.relOn = (G.relOn || 0) + dt;
    let d = Math.atan2(t.y - p.y, t.x - p.x) - p.look;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    const m = SKY_DTURN * dt;
    p.look += clamp(d, -m, m);
  }
  function nearestEnemy(x, y, maxD = 1e9, skip) {
    let best = null,
      bd = maxD * maxD;
    for (const e of G.enemies) {
      if (e.dead || (skip && skip.has(e))) continue;
      const d = dist2(x, y, e.x, e.y) - e.r * e.r;
      if (d < bd) {
        bd = d;
        best = e;
      }
    }
    return best;
  }
  function coneEnemy(x, y, ang, maxD, half) {
    let best = null,
      bd = maxD * maxD;
    for (const e of G.enemies) {
      if (e.dead) continue;
      const d = dist2(x, y, e.x, e.y);
      if (d < bd && Math.abs(angDiff(Math.atan2(e.y - y, e.x - x), ang)) < half) {
        bd = d;
        best = e;
      }
    }
    return best;
  } // v37: 바라보는 쪽 부채꼴 안 가장 가까운 적
  function hitCircle(x, y, r, dmg, kb, tag, cdTime, el) {
    let n = 0;
    if (el === 'fire' && HID) HID.fire(x, y, r);
    /* v50 증기 구름 */ for (const e of G.enemies) {
      if (e.dead) continue;
      const rr = r + e.r;
      if (dist2(x, y, e.x, e.y) < rr * rr) {
        if (tag) {
          if ((e.hitCd[tag] || 0) > G.t) continue;
          e.hitCd[tag] = G.t + cdTime;
        }
        hurtEnemy(e, dmg, x, y, kb, el);
        n++;
      }
    }
    return n;
  }
  // v36(03c) 물기 arc: 원 중심 기준. 앞 120°(±1.05) 안 R + 0.75×사거리(턱 그림 끝) + 원 안쪽 앞 반(±90°, 몸에 붙은 적·발밑 적) + 중심 가까이(적 반지름+14S) 아무 쪽
  function biteArc(ang, range, dmg, kb) {
    const [x, y, R] = p1Circ(),
      L = R + range * 0.75,
      NL = NEAR ? new Set(nearList()) : null;
    for (const e of G.enemies) {
      if (e.dead) continue;
      const d = Math.hypot(e.x - x, e.y - y),
        ad = Math.abs(angDiff(Math.atan2(e.y - y, e.x - x), ang));
      if ((d < L + e.r && ad < 1.05) || (d < R + e.r && ad < Math.PI / 2) || d < e.r + 14 * G.S || (NL && NL.has(e)))
        hurtEnemy(e, dmg, x, y, kb);
    }
  }
  function hitCone(x, y, ang, range, half, dmg, kb, el) {
    if (el === 'fire' && HID) HID.fire(x, y, range, ang, half);
    /* v50 증기 구름 */ const NL = NEAR ? new Set(nearList()) : null;
    for (const e of G.enemies) {
      if (e.dead) continue;
      const d = Math.hypot(e.x - x, e.y - y);
      if (d < range + e.r && (d < e.r + 14 * G.S || (NL && NL.has(e)) || Math.abs(angDiff(Math.atan2(e.y - y, e.x - x), ang)) < half))
        hurtEnemy(e, dmg, x, y, kb, el);
    }
  }
  // v67 화염 숨결 판정: 원 중심에서 곧게 뻗는 줄기. 반폭은 뿌리 w0 → 끝 w1. 몸에 붙은 적은 전처럼 어느 쪽이든 맞음
  function hitJet(x, y, ang, L, w0, w1, dmg, kb) {
    if (HID) HID.fire(x, y, L, ang, Math.atan2(w1, L) + 0.12);
    const NL = NEAR ? new Set(nearList()) : null,
      c = Math.cos(ang),
      s = Math.sin(ang);
    for (const e of G.enemies) {
      if (e.dead) continue;
      const dx = e.x - x,
        dy = e.y - y,
        u = dx * c + dy * s,
        v = Math.abs(dy * c - dx * s);
      if ((u > 0 && u < L + e.r && v < w0 + (w1 - w0) * Math.min(1, u / L) + e.r) || Math.hypot(dx, dy) < e.r + 14 * G.S || (NL && NL.has(e))) hurtEnemy(e, dmg, x, y, kb, 'fire');
    }
  }
  // v67 불씨탄 터짐: 직격한 적을 뺀 둘레의 적에게
  function blast67(s, hit) {
    const r = s.bl;
    if (HID) HID.fire(s.x, s.y, r);
    for (const e of G.enemies) if (!e.dead && e !== hit && dist2(s.x, s.y, e.x, e.y) < (r + e.r) * (r + e.r)) hurtEnemy(e, s.dmg * D.P67.fireball.blast, s.x, s.y, 90 * G.S, 'fire');
    G.fx.push({ k: 'pboom', x: s.x, y: s.y, t: 0.34, d: 0.34, s: r * 2.3 });
  }
  const inView = () => G.enemies.filter((e) => Math.abs(e.x - G.p.x) < VW * 0.5 && Math.abs(e.y - G.p.y) < VH * 0.5);
  // v72: 하늘 판에 속성 기술이 있으면 두 번 돎(전용 = 빌려 쓰는 1부 기술 갈래, 속성 = 1부 기술 그대로). 대기 시간도 따로(G.cd2). 속성 쪽이 만든 탄·효과에 p1 표시(1부 먹선 그림)
  function updateSkills(dt) {
    if (EL72() && el72Keys().length + cKeys().length) {
      skills72(dt, 'ex');
      const m1 = G.shots.length,
        m2 = G.fx.length;
      skills72(dt, 'el');
      for (let i = m1; i < G.shots.length; i++) G.shots[i].p1 = 1;
      for (let i = m2; i < G.fx.length; i++) G.fx[i].p1 = 1;
    } else skills72(dt, '');
  }
  function skills72(dt, pass) {
    const SKA = {},
      SKV = {},
      E72 = pass === 'el' ? Object.fromEntries(el72Keys().concat(cKeys()).map((k) => [k, lvOf(k)])) : null,
      D72 = pass === 'el' ? EL72().dmg[G.sky.id] || {} : null;
    let curK = '';
    if (SKYV() && pass !== 'el')
      for (const k in G.skills) {
        const d = D.SKILLS[k];
        if (d && d.as && !(SKC && SKC.owns(k))) {
          SKA[d.as] = G.skills[k];
          SKV[d.as] = k;
        }
      } // v37: 하늘 판 용 전용 카드 → 빌려 쓰는 1부 기술 갈래(as)의 단계
    const VR = (k) => (SKV[k] ? D.SKILLS[SKV[k]].v : ''),
      RK = SKYV() ? SK.skill.rK : 1; // v = 하늘 판 변형, RK = 몸 주위 기술 반지름(하늘 판 용이 커서)
    const p = G.p,
      s = G.stat,
      cd = pass === 'el' ? G.cd2 || (G.cd2 = {}) : G.cd,
      S = G.S,
      AR = s.area * S * (1 + 0.04 * p.stage),
      EV = (k) => lvOf(k + 'X') > 0,
      lvS = (k) => {
        curK = k;
        if (E72) return E72[k] || 0;
        return (pass === 'ex' ? 0 : lvOf(k)) || (EV(k) ? 7 : 0) || SKA[k] || 0;
      },
      HS = s.haste * (1 - 0.04 * p.stage) * (ms('haste', 15) ? D.SKY.ms.skHaste : 1);
    const P = (el, el2) => s.power * elBonus(el, el2) * (SKV[curK] ? (SK.skill.dmg[SKV[curK]] || 1) * (s.elemK || 1) : D72 ? (D72[curK] || 1) * (s.elemK || 1) : 1); // v37: 하늘 판 카드마다 피해 배율 · v72 속성 기술 배율
    const ready = (k, base) => {
      cd[k] = (cd[k] === undefined ? base * 0.4 : cd[k]) - dt;
      if (cd[k] <= 0) {
        cd[k] += base * HS;
        return true;
      }
      return false;
    };
    const tgt = nearestEnemy(p.x, p.y, 520 * S);
    G.hasTarget = !!tgt;
    p.aim = G.sky ? skyFireDir() : p.look; // v36: 1부 = 스틱으로 마지막에 향한 쪽, 하늘 판 = 숨결과 같은 쪽(skyFireDir)
    let lv;
    if ((lv = lvS('claw')) && ready('claw', lv >= 4 ? 0.75 : 1.05)) {
      const ex = EV('claw'),
        range = (86 + (lv >= 3) * 24) * AR * (ex ? 1.35 : 1),
        dmg = (15 + (lv >= 2) * 7 + (lv >= 5) * 10) * P('none') * (ex ? 2 : 1);
      /* v27 물기: 판정은 전과 같은 부채꼴(몸 중심), 그림은 입에서 겨누는 쪽으로 턱이 닫힘. 6레벨 = 같은 쪽을 0.12초 뒤 한 번 더(전: 등 뒤). 천년 독니 = 네 방향을 0.05초 간격으로 */
      const go = (a, w) => G.fx.push({ k: 'claw', bite: { a, range, dmg }, a, t: 0.22, d: 0.22, s: range, ev: ex, wait: w || 0 });
      go(p.aim);
      if (lv >= 6) go(p.aim, 0.12);
      if (ex) {
        go(p.aim + Math.PI / 2, 0.05);
        go(p.aim + Math.PI, 0.1);
        go(p.aim - Math.PI / 2, 0.15);
      }
    }
    if ((lv = lvS('tail')) && ready('tail', lv >= 4 ? 2.2 : 2.9)) {
      const r = (95 + (lv >= 3) * 22 + (lv >= 6) * 28) * AR,
        dmg = (20 + (lv >= 2) * 10 + (lv >= 5) * 12 + (lv >= 6) * 18) * P('none');
      hitCircle(p.x, p.y, r, dmg, PW().tail.kb * S);
      p.spin = 0.32;
      p.spinDir = Math.cos(p.aim) >= 0 ? 1 : -1;
      G.fx.push({ k: 'sweep', x: p.x, y: p.y, t: 0.3, d: 0.3, s: r, a: p.aim + Math.PI, up: Math.cos(p.aim) < 0 });
      sfx('boom');
    } /* v27: 몸은 돌지 않고 살짝 기울기만, 호는 꼬리 쪽(겨누는 쪽 반대)에서 */
    if ((lv = lvS('gust')) && ready('gust', 3.3))
      for (let i = 0, ex = EV('gust'), n = ex ? 3 : 1 + (lv >= 4); i < n; i++) {
        const a =
          p.aim +
          (ex ? (i * TAU) / 3 : i ? (VR('gust') === 'fwd' ? 0.3 : Math.PI) : 0) +
          rand(-0.15, 0.15); /* v37 풍룡 돌풍: 둘째 회오리도 앞쪽 */
        const [gx0, gy0] = shotAt(a, mouth()[0], p.y);
        G.shots.push({
          k: 'gust',
          x: gx0,
          y: gy0,
          /* v27: 머리 쪽에서 나감(높이는 땅 그대로 → 판정 같음) */ vx: Math.cos(a) * 150 * S,
          vy: Math.sin(a) * 150 * S,
          r: (34 + (lv >= 3) * 12) * AR * (ex ? 1.45 : 1),
          dmg: (8 + (lv >= 2) * 4 + (lv >= 5) * 5) * P('wind') * (ex ? 1.8 : 1),
          t: ex ? 5 : lv >= 6 ? 4.2 : 2.8,
          tag: 'g' + ((Math.random() * 1e6) | 0),
          spin: 0,
          ev: ex
        });
      }
    const T67 = (k) => (SHOT67 && !G.sky && !EV(k) ? D.P67[k] : null), // v67: 세 탄의 단계 표(각성·하늘 판은 전 그대로)
      at67 = (a) => a[Math.min(lv, 6) - 1];
    if ((lv = lvS('fireball')) && ready('fireball', T67('fireball') ? D.P67.fireball.cd : 0.85)) {
      const ex = EV('fireball'),
        q = T67('fireball'),
        n = q ? at67(q.n) : ex ? 5 : 1 + (lv >= 3) + (lv >= 5),
        pierce = q ? 0 : (lv >= 4) + (lv >= 6),
        dmg = (q ? at67(q.dmg) : 13 + (lv >= 2) * 6 + (lv >= 6) * 12) * P('fire') * (ex ? 1.7 : 1),
        used = new Set();
      for (let i = 0; i < n; i++) {
        let a = p.aim + (i - (n - 1) / 2) * 0.2; /* v36: 바라보는 쪽으로 곧게, 여러 발은 0.2rad 부채꼴 */
        const [mx, my] = shotAt(a, ...mouth());
        G.shots.push({
          k: 'fire',
          el: 'fire',
          x: mx,
          y: my,
          vx: Math.cos(a) * 400 * S,
          vy: Math.sin(a) * 400 * S,
          r: (ex ? 18 : 11) * S,
          dmg,
          pierce,
          t: 1.5,
          hit: new Set(),
          ev: ex,
          mx: lv >= 6,
          bl: q ? at67(q.R) * AR : 0,
          one: !!q,
          boom: ex ? 70 * AR : 0
        });
      }
      sfx('shoot');
      p.kick = 1;
      const [qx, qy] = shotAt(p.aim, ...mouth());
      burst(qx, qy, 6, 'fire', 120 * S, 12 * S, 0.3);
    }
    if ((lv = lvS('breath'))) {
      if (ready('breath', lv >= 4 ? 1.9 : 2.5)) {
        cd.breathOn = 0.86;
        p.charge = 0.16;
      }
      if (cd.breathOn > 0 && (cd.breathOn -= dt) <= 0.7) {
        p.kick = 0.45;
        cd.breathTick = (cd.breathTick || 0) - dt;
        const J = JET67 && !G.sky && D.P67.breath,
          range = J ? J.len[Math.min(lv, 6) - 1] * AR : (150 + (lv >= 2) * 30 + (lv >= 5) * 35) * AR,
          dmg = (J ? J.dmg[Math.min(lv, 6) - 1] : 7 + (lv >= 3) * 4 + (lv >= 6) * 7) * P('fire');
        if (J) G.jetW = J.w[Math.min(lv, 6) - 1] * AR;
        if (cd.breathTick <= 0) {
          cd.breathTick = 0.14;
          const [hx0, hy0] = hitAt(p.aim);
          if (P1FRONT()) {
            const R = p1Circ()[2];
            if (J) hitJet(hx0, hy0, p.aim, R + range * 0.8, J.w0 * AR, G.jetW, dmg, 40 * S);
            else hitCone(hx0, hy0, p.aim, R + range * 0.8, 0.5, dmg, 40 * S, 'fire');
          } else hitCone(hx0, hy0, p.aim, range, 0.5, dmg, 40 * S, 'fire');
        } // v36(03c) arc: 원 중심에서 R + 0.8×사거리(= 그림 끝)
        if (Math.random() < 0.35) {
          const a = p.aim + rand(-0.12, 0.12) * (J ? 0.6 : 1),
            v = (rand(0.5, 0.9) * range) / 0.45;
          const [bx, by] = shotAt(p.aim, ...mouth());
          part(bx, by, Math.cos(a) * v, Math.sin(a) * v, 0.35, rand(5, 9) * S, 'fire', 0, 1);
        }
        G.breathR = range; /* v27: 알갱이는 같은 줄기 안 작은 불씨만 (전: 큰 주황 알갱이가 그림과 따로 퍼져 겹쳐 보임) */
      } else G.breathR = 0;
    } else G.breathR = 0;
    if ((lv = lvS('orbit'))) {
      const ex = EV('orbit'),
        n = ex ? 8 : 2 + (lv >= 2) + (lv >= 4) + (lv >= 6),
        R = 80 * AR * (ex ? 1.45 : 1) * RK,
        dmg = (8 + (lv >= 3) * 5 + (lv >= 6) * 5) * P('fire') * (ex ? 1.8 : 1);
      G.orbitA += dt * (lv >= 5 ? 4.2 : 3.1);
      for (let i = 0; i < n; i++) {
        const a = G.orbitA + (i / n) * TAU;
        hitCircle(p.x + Math.cos(a) * R, p.y + Math.sin(a) * R, 16 * S, dmg, 60 * S, 'orbit', 0.45, 'fire');
      }
      nearTag('orbit', 0.45, dmg, 60 * S, 'fire');
      G.orbit = { n, R, ev: ex };
    } else G.orbit = null;
    if ((lv = lvS('meteor')) && ready('meteor', 2.7))
      for (let i = 0, n = 1 + (lv >= 2) + (lv >= 5); i < n; i++) {
        const pool = inView(),
          e = pool.length ? pick(pool) : null,
          x = e ? e.x : p.x + rand(-200, 200) * S,
          y = e ? e.y : p.y + rand(-150, 150) * S;
        G.fx.push({
          k: 'meteor',
          x,
          y,
          t: 0.55 + i * 0.12,
          d: 0.55 + i * 0.12,
          r: (72 + (lv >= 3) * 22) * AR,
          dmg: (42 + (lv >= 4) * 22 + (lv >= 6) * 40) * P('fire')
        });
      }
    if ((lv = lvS('waterbolt')) && ready('waterbolt', T67('waterbolt') ? D.P67.waterbolt.cd : lv >= 4 ? 0.8 : 1.05)) {
      const ex = EV('waterbolt'),
        q = T67('waterbolt'),
        n = q ? at67(q.n) : ex ? 5 : 1 + (lv >= 3) + (lv >= 5),
        dmg = (q ? at67(q.dmg) : 10 + (lv >= 2) * 5 + (lv >= 6) * 10) * P('water') * (ex ? 1.6 : 1);
      for (let i = 0; i < n; i++) {
        const a = p.aim + (i - (n - 1) / 2) * 0.22;
        const [mx, my] = shotAt(a, ...mouth());
        G.shots.push({
          k: 'fire',
          el: 'water',
          x: mx,
          y: my,
          vx: Math.cos(a) * (ex ? 460 : 330) * S,
          vy: Math.sin(a) * (ex ? 460 : 330) * S,
          r: (ex ? 16 : 12) * S,
          dmg,
          pierce: q ? at67(q.pierce) : ex ? 99 : 3,
          t: 1.6,
          hit: new Set(),
          ev: ex,
          mx: lv >= 6
        });
      }
      sfx('water');
    }
    if ((lv = lvS('wave')) && ready('wave', PW().wave[lv >= 4 ? 'cd4' : 'cd1'])) {
      const WV = PW().wave,
        R = (190 + (lv >= 3) * 60) * AR * (SKC && VR('wave') === 'roar' ? SKC.roarR() : 1),
        dmg = (16 + (lv >= 2) * 8 + (lv >= 5) * 10) * P('water') * WV.dmgK;
      const ro =
        VR('wave') === 'roar'
          ? { a: SKC ? SKC.roarAim(p.x, p.y, p.aim, R) : p.aim, cone: SK.skill.roarCone }
          : null; /* v53: 바라보는 쪽 ±115° 안·포효 반지름 안의 가까운 적 쪽으로 고개를 돌려 포효 */ /* v37 용신의 포효: 바라보는 쪽 부채꼴 · 오색 */
      G.fx.push(
        Object.assign(
          { k: 'wave', x: p.x, y: p.y, t: 0.7, d: 0.7, R, dmg, kb: WV.kb, slw: WV.slw, tag: 'w' + ((Math.random() * 1e6) | 0) },
          ro
        )
      );
      if (lv >= 6)
        G.fx.push(
          Object.assign(
            {
              k: 'wave',
              x: p.x,
              y: p.y,
              t: 0.7,
              d: 0.7,
              R,
              dmg,
              kb: WV.kb,
              slw: WV.slw,
              tag: 'w' + ((Math.random() * 1e6) | 0),
              wait: 0.3
            },
            ro
          )
        );
      sfx('water');
    }
    if ((lv = lvS('whirlpool')) && ready('whirlpool', 4.2))
      for (let i = 0, n = 1 + (lv >= 4); i < n; i++) {
        const pool = inView(),
          e = pool.length ? pick(pool) : null;
        if (!e && i) break;
        const life = lv >= 5 ? 4.2 : 3;
        G.fx.push({
          k: 'whirl',
          x: e ? e.x : p.x + Math.cos(p.aim) * 150 * S,
          y: e ? e.y : p.y + Math.sin(p.aim) * 150 * S,
          t: life,
          d: life,
          r: (80 + (lv >= 3) * 26) * AR,
          dmg: (6 + (lv >= 2) * 3 + (lv >= 6) * 6) * P('water'),
          tag: 'h' + ((Math.random() * 1e6) | 0),
          ink: VR('whirlpool') === 'ink' ? (lv >= 5 ? 0.65 : 0.5) : 0
        });
      } /* v37 먹 늪: ink = 안에서 느려지는 정도 */
    if ((lv = lvS('bubble'))) {
      const maxS = lv >= 5 ? 2 : 1;
      if (p.shield < maxS) {
        if (ready('bubble', lv >= 4 ? 8 : lv >= 2 ? 11 : 14)) p.shield++;
      } else cd.bubble = (lv >= 4 ? 8 : lv >= 2 ? 11 : 14) * s.haste;
    }
    if ((lv = lvS('lightning')) && ready('lightning', lv >= 5 ? 1.4 : 1.9)) {
      const ex = EV('lightning'),
        n = ex ? 8 : 1 + (lv >= 2) + (lv >= 4) + (lv >= 6) * 2,
        dmg = (26 + (lv >= 3) * 14) * P('elec') * (ex ? 1.7 : 1),
        pool = G.enemies.filter(
          (e) => dist2(e.x, e.y, p.x, p.y) < Math.pow(440 * S * (SKC && VR('lightning') === 'rb' ? SKC.rbR() : 1), 2)
        ); /* v53: 하늘 판 천뢰 강림은 더 멀리까지 노림 */
      for (let i = 0; i < n && pool.length; i++) {
        const e = pool.splice((Math.random() * pool.length) | 0, 1)[0];
        G.fx.push({ k: 'bolt', x: e.x, y: e.y, t: ex ? 0.3 : 0.22, d: ex ? 0.3 : 0.22, lv, ev: ex, rb: VR('lightning') === 'rb' });
        if (ex) inkHit(e.x, e.y, 'elec');
        hurtEnemy(e, dmg, e.x, e.y, 0, 'elec');
        hitCircle(e.x, e.y, (ex ? 60 : 34) * AR, dmg * 0.4, 0, null, 0, 'elec');
      }
      sfx('zap');
    }
    if ((lv = lvS('chain')) && ready('chain', lv >= 5 ? 1.1 : 1.5)) {
      const jumps = 3 + (lv >= 2) * 2 + (lv >= 4) * 2,
        dmg = (15 + (lv >= 3) * 8 + (lv >= 6) * 14) * P('elec'),
        used = new Set(),
        pts = [[p.x, p.y - 10 * S]];
      let cur = VR('chain') === 'cone' ? coneEnemy(p.x, p.y, p.aim, 380 * S, 0.6) : nearestEnemy(p.x, p.y, 320 * S);
      for (let i = 0; i < jumps && cur; i++) /* v37 뇌룡 연쇄 번개: 바라보는 쪽 부채꼴 안 가장 가까운 적부터 */ {
        used.add(cur);
        pts.push([cur.x, cur.y - cur.size * 0.3]);
        hurtEnemy(cur, dmg, cur.x, cur.y, 0, 'elec');
        cur = nearestEnemy(cur.x, cur.y, 190 * S, used);
      }
      if (pts.length > 1) {
        G.fx.push({ k: 'chain', pts, t: 0.2, d: 0.2, x: p.x, y: p.y });
        sfx('zap');
      }
    }
    if ((lv = lvS('field'))) {
      const R = (88 + (lv >= 2) * 18 + (lv >= 4) * 20) * AR * RK * (E72 ? EL72().fieldK : 1);
      G[E72 ? 'fieldR2' : 'fieldR'] = R; // v72 속성 기술 전기장은 따로(안쪽 작은 원)
      if (ready('field', 0.42)) {
        const dmg = (4 + (lv >= 3) * 2.5 + (lv >= 5) * 3) * P('elec');
        for (const e of G.enemies) {
          const rr = R + e.r;
          if (!e.dead && dist2(p.x, p.y, e.x, e.y) < rr * rr) {
            hurtEnemy(e, dmg, p.x, p.y, 0, 'elec');
            if (lv >= 6 && !e.boss && Math.random() < 0.15 * G.wf) e.stun = 0.5;
          }
        }
      }
    } else G[E72 ? 'fieldR2' : 'fieldR'] = 0;
    if ((lv = lvS('ball')) && ready('ball', 3.6))
      for (let i = 0, n = 1 + (lv >= 3) + (lv >= 6); i < n; i++) {
        const a = p.aim + i * (TAU / n) + rand(-0.2, 0.2);
        const [bx0, by1] = shotAt(a, mouth()[0], p.y);
        G.shots.push({
          k: 'ball',
          x: bx0,
          y: by1,
          vx: Math.cos(a) * 95 * S,
          vy: Math.sin(a) * 95 * S,
          r: 84 * AR,
          dmg: (7 + (lv >= 2) * 4 + (lv >= 5) * 5) * P('elec'),
          t: lv >= 4 ? 5.2 : 3.8,
          tag: 'b' + ((Math.random() * 1e6) | 0),
          spin: 0
        });
      }
    if ((lv = lvS('plasma')) && ready('plasma', 3.2))
      for (let i = 0, n = 1 + (lv >= 2); i < n; i++) {
        const pool = inView();
        if (!pool.length) break;
        const e = pick(pool);
        G.fx.push({
          k: 'plasma',
          x: e.x,
          y: e.y,
          t: 0.45 + i * 0.15,
          d: 0.45 + i * 0.15,
          r: (110 + (lv >= 4) * 34) * AR,
          dmg: (55 + (lv >= 3) * 28 + (lv >= 5) * 50) * P('fire', 'elec')
        });
      }
    if ((lv = lvS('storm'))) {
      const n = 1 + (lv >= 5);
      while (G.clouds.length < n) G.clouds.push({ x: p.x, y: p.y, tick: 0, tx: p.x, ty: p.y, re: 0 });
      const R = (150 + (lv >= 3) * 40) * AR,
        dmg = (20 + (lv >= 4) * 14) * P('water', 'elec');
      for (const c of G.clouds) {
        c.re -= dt;
        if (c.re <= 0) {
          c.re = 1.6;
          const pool = inView(),
            e = pool.length ? pick(pool) : null;
          c.tx = e ? e.x : p.x;
          c.ty = e ? e.y : p.y;
        }
        c.x += (c.tx - c.x) * Math.min(1, dt * 1.6);
        c.y += (c.ty - c.y) * Math.min(1, dt * 1.6);
        c.r = R;
        c.tick -= dt;
        if (c.tick <= 0) {
          c.tick = (lv >= 2 ? 0.42 : 0.6) * s.haste;
          const pool = G.enemies.filter((e) => dist2(e.x, e.y, c.x, c.y) < R * R);
          for (const e of pool) e.slow = Math.max(e.slow, 0.8);
          if (pool.length) {
            const e = pick(pool);
            G.fx.push({ k: 'bolt', x: e.x, y: e.y, t: 0.2, d: 0.2, lv: 4 });
            hurtEnemy(e, dmg, e.x, e.y, 0, 'elec');
            hitCircle(e.x, e.y, 40 * AR, dmg * 0.5, 0, null, 0, 'water');
            sfx('zap');
          }
        }
      }
    } else if (pass !== 'ex') G.clouds.length = 0; // v72: 전용 쪽 돌 때는 속성 쪽 구름을 지우지 않음
    // 바람 칼날: 바라보는 쪽으로 부채꼴 모양으로 날아간다
    if ((lv = lvS('blade')) && ready('blade', T67('blade') ? at67(D.P67.blade.cd) : lv >= 4 ? 0.95 : 1.25)) {
      const q = T67('blade'),
        n = q ? 1 : 2 + (lv >= 3) + (lv >= 5) + (lv >= 6),
        dmg = (q ? at67(q.dmg) : 11 + (lv >= 2) * 5 + (lv >= 6) * 9) * P('wind'),
        pierce = q ? 0 : 1 + (lv >= 4) * 2;
      for (let i = 0; i < n; i++) {
        const a = p.aim + (i - (n - 1) / 2) * 0.3;
        const [wx0, wy0] = shotAt(a, p.x, p.y - 10 * S);
        G.shots.push({
          k: 'fire',
          el: 'wind',
          x: wx0,
          y: wy0,
          vx: Math.cos(a) * 470 * S,
          vy: Math.sin(a) * 470 * S,
          r: 16 * S,
          dmg,
          pierce,
          t: 1.1,
          hit: new Set(),
          mx: lv >= 6,
          one: !!q,
          ink: VR('blade') === 'ink'
        });
      }
      sfx('shoot');
    } /* v37 먹 칼날: 먹색 + 맞으면 느려짐 */
    // 회오리 소환: 적 쪽으로 떠다니며 빨아들인다
    if ((lv = lvS('cyclone')) && ready('cyclone', 4.4))
      for (let i = 0, n = 1 + (lv >= 4); i < n; i++) {
        const pool = inView(),
          e = pool.length ? pick(pool) : null,
          life = lv >= 5 ? 5 : 3.6;
        G.fx.push({
          k: 'cyclone',
          x: p.x + rand(-40, 40) * S,
          y: p.y + rand(-40, 40) * S,
          tx: e ? e.x : p.x,
          ty: e ? e.y : p.y,
          re: 0.8,
          t: life,
          d: life,
          r: (52 + (lv >= 3) * 16) * AR * (SKC && SKV.cyclone ? SKC.cyc().r : 1),
          pull: SKC && SKV.cyclone ? SKC.cyc().pull : 0,
          dmg: (7 + (lv >= 2) * 3 + (lv >= 6) * 7) * P('wind'),
          tag: 'c' + ((Math.random() * 1e6) | 0)
        });
      }
    if (SKC && pass !== 'el') SKC.update(dt); /* v53 */
    if (HID) HID.skills(dt); /* 조사_히든 */
  }
  function updateShots(dt) {
    const S = G.S;
    for (const s of G.shots) {
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.t -= dt;
      if (NEAR && !s.nr && (s.k === 'fire' || s.k === 'gust')) nearHit(s);
      if (s.k === 'fire') {
        if (s.one && s.t <= 0) continue;
        if (Math.random() < dt * 45)
          part(
            s.x,
            s.y,
            rand(-20, 20) * S,
            rand(-20, 20) * S,
            0.3,
            9 * S,
            s.ink ? 'ink' : STARV() ? 'star' : s.el,
            s.el === 'water' ? 120 * S : 0
          );
        for (const e of G.enemies) {
          if (e.dead || s.hit.has(e)) continue;
          const rr = s.r + e.r;
          if (dist2(s.x, s.y, e.x, e.y - e.size * 0.2) < rr * rr) {
            s.hit.add(e);
            HITINK = s.ink ? 1 : 0;
            hurtEnemy(e, s.dmg, s.x - s.vx * 0.05, s.y - s.vy * 0.05, 120 * S, s.el);
            HITINK = 0;
            if (s.ev) inkHit(s.x, s.y, s.el);
            if (s.ink) e.slow = Math.max(e.slow, 1.6);
            if (s.br) skyBrHit(s, e); /* v37 */
            G.fx.push({
              k: s.el === 'water' ? 'splash' : s.el === 'wind' ? 'wpuff' : 'boom',
              x: s.x,
              y: s.y,
              t: 0.2,
              d: 0.2,
              s: (s.ev ? 80 : 46) * S,
              ink: s.ink
            });
            if (s.bl) blast67(s, e);
            if (s.boom) {
              hitCircle(s.x, s.y, s.boom, s.dmg * 0.6, 160 * S, null, 0, 'fire');
              G.fx.push({ k: 'boom', x: s.x, y: s.y, t: 0.35, d: 0.35, s: s.boom * 2.2 });
            }
            if (s.pierce-- <= 0) {
              s.t = 0;
              break;
            }
          }
        }
      } else if (s.k === 'gust') {
        s.spin += dt * 9;
        if (s.ev) {
          s.vx *= Math.pow(0.6, dt);
          s.vy *= Math.pow(0.6, dt);
          for (const e of G.enemies) {
            if (e.dead || e.boss) continue;
            const dx = s.x - e.x,
              dy = s.y - e.y,
              d = Math.hypot(dx, dy) || 1;
            if (d < s.r * 2.2) {
              e.x += (dx / d) * 90 * S * dt * G.wf;
              e.y += (dy / d) * 90 * S * dt * G.wf;
            }
          }
        }
        hitCircle(s.x, s.y, s.r, s.dmg, s.ev ? 0 : 90 * S, s.tag, 0.25, 'wind');
      } else if (s.k === 'ball') {
        s.spin += dt * 5;
        hitCircle(s.x, s.y, s.r, s.dmg, 0, s.tag, 0.3, 'elec');
      }
    }
    G.shots = G.shots.filter((s) => s.t > 0);
    const p = G.p,
      pr = SP_R() * (G.sky ? SKYHK : 0.8),
      [qx, qy] = G.sky ? skyHitPt() : [p.x, p.y - 6 * S]; // v36 C: 하늘 판 = 머리
    for (const s of G.eshots) {
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.t -= dt;
      if (dist2(s.x, s.y, qx, qy) < (s.r + pr) * (s.r + pr)) {
        if (HID && HID.pass(s)) continue;
        if (p.inv <= 0) hurtPlayer(s.dmg, null, s.bs ? 'bShot' : 'shot');
        s.t = 0;
      }
    }
    G.eshots = G.eshots.filter((s) => s.t > 0);
    for (const z of G.zones) {
      z.t -= dt;
      if (z.t <= 0 && z.dmg) {
        if (dist2(z.x, z.y, G.sky ? qx : p.x, G.sky ? qy : p.y) < (z.r + pr) * (z.r + pr)) hurtPlayer(z.dmg, null, 'bSlam');
        G.shake = Math.max(G.shake, 0.35);
        sfx('boom');
        G.fx.push({ k: 'ring', x: z.x, y: z.y, t: 0.3, d: 0.3, s: z.r, c: '255,240,180' });
      }
    }
    G.zones = G.zones.filter((z) => z.t > 0);
    bz71(dt, pr);
  }
  function updateFx(dt) {
    const S = G.S;
    for (const f of G.fx) {
      if (f.wait > 0) {
        f.wait -= dt;
        continue;
      }
      if (f.bite && !f.done) {
        f.done = 1;
        const b = f.bite,
          p = G.p,
          S = G.S;
        p.lunge = 1;
        const [bx0, by0] = hitAt(b.a);
        if (P1FRONT()) biteArc(b.a, b.range, b.dmg, 160 * S);
        else hitCone(bx0, by0, b.a, b.range, 1.05, b.dmg, 160 * S);
        if (f.ev) inkHit(bx0 + Math.cos(b.a) * b.range * 0.6, by0 + Math.sin(b.a) * b.range * 0.6, p.form);
        for (const e of G.enemies)
          if (
            !e.dead &&
            Math.hypot(e.x - p.x, e.y - p.y) < b.range + e.r &&
            Math.abs(angDiff(Math.atan2(e.y - p.y, e.x - p.x), b.a)) < 1.05 &&
            Math.random() < 0.5
          )
            G.fx.push({ k: 'tooth', x: e.x, y: e.y - e.size * 0.3, t: 0.25, d: 0.25, s: e.size * 0.5 });
      }
      f.t -= dt;
      if (f.vx !== undefined) {
        f.x += f.vx * dt;
        f.y += f.vy * dt;
      }
      if (f.k === 'meteor' && f.t <= 0) {
        hitCircle(f.x, f.y, f.r, f.dmg, 260 * S, null, 0, 'fire');
        G.fx.push({ k: 'boom', x: f.x, y: f.y, t: 0.35, d: 0.35, s: f.r * 2.3 });
        G.decals.push({ x: f.x, y: f.y, r: f.r * 0.8, t: 7 });
        burst(f.x, f.y, 14, 'fire', f.r * 3, f.r * 0.16, 0.6);
        G.shake = Math.max(G.shake, 0.18);
        sfx('boom');
      } else if (f.k === 'plasma' && f.t <= 0) {
        if (HID && HID.cfg.steam.cloud.plasmaAll) HID.fire(f.x, f.y, f.r);
        /* v50 제안(꺼짐) */ hitCircle(f.x, f.y, f.r, f.dmg, 200 * S, null, 0, Math.random() < 0.5 ? 'fire' : 'elec');
        G.fx.push({ k: 'pboom', x: f.x, y: f.y, t: 0.4, d: 0.4, s: f.r * 2.4 });
        G.decals.push({ x: f.x, y: f.y, r: f.r * 0.8, t: 7 });
        burst(f.x, f.y, 10, 'elec', f.r * 3.2, f.r * 0.14, 0.6);
        burst(f.x, f.y, 10, 'fire', f.r * 2.6, f.r * 0.16, 0.6);
        G.shake = Math.max(G.shake, 0.2);
        sfx('boom');
      } else if (f.k === 'wave') {
        const k = 1 - Math.max(0, f.t) / f.d,
          r = f.R * k;
        for (const e of G.enemies) {
          if (e.dead || (e.hitCd[f.tag] || 0) > G.t) continue;
          if (f.cone && Math.abs(angDiff(Math.atan2(e.y - f.y, e.x - f.x), f.a)) > f.cone) continue;
          const d = Math.hypot(e.x - f.x, e.y - f.y);
          if (d < r + e.r && d > r - 60 * S - e.r) {
            e.hitCd[f.tag] = G.t + 5;
            const s0 = e.slow;
            hurtEnemy(e, f.dmg, f.x, f.y, (f.kb ?? 620) * S, 'water');
            if (f.slw !== undefined) e.slow = Math.max(s0, f.slw * (G.wf ?? 1));
          }
        }
      } /* v40 W: slw = 파도 느려짐 초(없으면 물 기본 2.2초) */
      else if (f.k === 'cyclone') {
        f.re -= dt;
        if (f.re <= 0) {
          f.re = 1.2;
          const pool = inView(),
            e = pool.length ? pick(pool) : null;
          if (e) {
            f.tx = e.x;
            f.ty = e.y;
          }
        }
        f.x += (f.tx - f.x) * Math.min(1, dt * 0.55);
        f.y += (f.ty - f.y) * Math.min(1, dt * 0.55);
        for (const e of G.enemies) {
          if (e.dead || e.boss) continue;
          const dx = f.x - e.x,
            dy = f.y - e.y,
            d = Math.hypot(dx, dy) || 1;
          if (d < f.r * 1.8 + e.r) {
            e.x += (dx / d) * (f.pull || 85) * S * dt * G.wf;
            e.y += (dy / d) * (f.pull || 85) * S * dt * G.wf;
          }
        }
        hitCircle(f.x, f.y, f.r, f.dmg, 0, f.tag, 0.28, 'wind');
      } else if (f.k === 'whirl') {
        for (const e of G.enemies) {
          if (e.dead) continue;
          const dx = f.x - e.x,
            dy = f.y - e.y,
            d = Math.hypot(dx, dy) || 1;
          if (f.ink && d < f.r * 1.3 + e.r) {
            e.slow = Math.max(e.slow, 0.4);
            e.slowK = f.ink;
          }
          if (d < f.r * 1.5 + e.r && !e.boss) {
            e.x += (dx / d) * 70 * S * dt * G.wf;
            e.y += (dy / d) * 70 * S * dt * G.wf;
          }
        }
        HITINK = f.ink ? 1 : 0;
        hitCircle(f.x, f.y, f.r, f.dmg, 0, f.tag, 0.3, 'water');
        HITINK = 0;
      }
    }
    G.fx = G.fx.filter((f) => f.t > 0);
    for (const t of G.texts) {
      t.t -= dt;
      t.y -= 40 * S * dt;
    }
    G.texts = G.texts.filter((t) => t.t > 0);
    for (const q of G.parts) {
      q.t -= dt;
      q.vy += q.g * dt;
      if (q.dr) {
        const f = Math.exp(-q.dr * dt);
        q.vx *= f;
        q.vy *= f;
      }
      q.x += q.vx * dt;
      q.y += q.vy * dt;
    }
    G.parts = G.parts.filter((q) => q.t > 0);
    for (const q of G.decals) q.t -= dt;
    G.decals = G.decals.filter((q) => q.t > 0);
    if (G.decals.length > 28) G.decals.shift();
  }

  // ---------- 보석과 성장 ----------
  function updateGems(dt) {
    const p = G.p,
      mr = G.stat.magnet,
      S = G.S;
    for (const g of G.gems) {
      if (g.vz !== undefined) {
        const gs = D.STAGES[g.tier].S;
        g.vz -= 900 * dt;
        g.z += g.vz * dt;
        g.x += g.ox * gs * dt;
        if (g.z <= 0) {
          g.z = 0;
          g.vz = undefined;
        }
      }
      const d2 = dist2(g.x, g.y, p.x, p.y);
      if (!g.pull && d2 < mr * mr) g.pull = true;
      if (g.pull) {
        const d = Math.sqrt(d2) || 1,
          v = (520 + (g.sp = (g.sp || 0) + 900 * dt)) * S;
        g.x += ((p.x - g.x) / d) * v * dt;
        g.y += ((p.y - g.y) / d) * v * dt;
      }
      if (d2 < Math.pow(24 * S, 2) || (g.pull && d2 < Math.pow(36 * S, 2))) {
        g.dead = true;
        if (g.kind === 'gem') {
          addXp(g.v);
          sfx('gem');
          if (SKYV()) skyGemMs();
        } else if (g.kind === 'meat') {
          TEL('pMeat' + TMIN());
          TEL('heal' + TMIN(), (Math.min(p.maxHp, p.hp + p.maxHp * 0.3) - p.hp) / p.maxHp);
          p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.3);
          G.texts.push({ x: p.x, y: p.y - 50 * S, t: 0.9, s: '체력 회복', c: '#8dff8a' });
          sfx('level');
        } else if (g.kind === 'coin' || g.kind === 'pouch') {
          const n = Math.round(
            (g.kind === 'coin' ? 5 + G.p.stage * 3 : D.POUCH.base + D.POUCH.step * G.p.stage) *
              (G.charm.bigcoin ? 1 + D.SHOP.items.bigcoin.mul : G.charm.coin ? 1 + D.CHARMS.coin.mul : 1)
          );
          G.coins += n;
          G.texts.push({ x: p.x, y: p.y - 50 * S, t: 0.9, s: `${g.kind === 'pouch' ? '엽전 꾸러미' : '엽전'} +${n}`, c: '#ffd76a' });
          sfx('gem');
        } else if (g.kind === 'ki') {
          G.ki[g.el]++;
          {
            const km = G.charm.bigki && g.el !== 'dark' ? D.SHOP.items.bigki.mul : G.charm.ki ? D.CHARMS.ki.mul : 0;
            if (km && (G.kiAcc += km) >= 1) {
              G.kiAcc -= 1;
              G.ki[g.el]++;
            }
          }
          G.texts.push({ x: p.x, y: p.y - 60 * S, t: 1, s: `${D.ELEMENTS[g.el].name} 기운 +1`, c: ELC[g.el] });
          sfx('gem');
        } else if (g.kind === 'magnet') {
          TEL('pMag' + TMIN());
          for (const o of G.gems) if (o.kind === 'gem') o.pull = true;
          sfx('level');
        } else if (g.kind === 'chest') {
          p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.4);
          if (cardFull()) {
            // v65: 상자 카드도 세 번 안에 들고, 넘친 것은 우두머리를 잡은 뒤 줌 · v74c: 미뤄 두는 상자는 carry.chest 개까지(넘으면 체력만)
            if (cFull74()) full74();
            else G.gate.chest = (G.gate.chest || 0) + 1;
          } else if (late74(g) && ((G.k74 || (G.k74 = {}))[g.m74] || 0) >= D.GROW.carry.chest) full74();
          else {
            if (late74(g)) G.k74[g.m74] = (G.k74[g.m74] || 0) + 1; // v74c: 관문 동안 떨어진 상자를 잡은 뒤 주우면 넘겨 준 상자와 함께 셈
            if (G.gate.on) G.gate.cards = (G.gate.cards || 0) + 1;
            G.pendingLv++;
            G.chest = true;
          }
          sfx('level');
        }
      }
    }
    G.gems = G.gems.filter((g) => !g.dead);
    if ((G.mergeT -= dt) <= 0) {
      G.mergeT = 1.5;
      const far = G.gems.filter((g) => g.kind === 'gem' && !g.pull && dist2(g.x, g.y, p.x, p.y) > Math.pow(Math.max(VW, VH) * 0.6, 2));
      if (G.gems.length > 160 && far.length > 20) {
        let v = 0,
          sx = 0,
          sy = 0;
        for (const g of far) {
          v += g.v;
          sx += g.x;
          sy += g.y;
          g.dead = true;
        }
        G.gems = G.gems.filter((g) => !g.dead);
        G.gems.push({ x: sx / far.length, y: sy / far.length, v, it: IT.gemR, kind: 'gem', tier: G.p.stage, pull: false, big: true });
      }
    }
  }
  // ── v64 1부 보스 관문 ──
  // 이 단계의 우두머리를 아직 안 잡았나(하늘 길·무한 길·이미 지난 년수는 막지 않음)
  const gateShut = () => GATE && !G.sky && !G.skyAsc && !G.endless && !G.gate.beat[G.p.stage] && nextYear() > G.gate.pass;
  const gateName = () => (G.boss && G.boss.tier === G.p.stage ? G.boss.d.name : D.BOSSES.filter((b) => b.tier === G.p.stage)[0].name);
  // v65: 우두머리를 잡는 순간 카드 제한이 풀리고 미뤄 둔 것을 돌려줌(바로 성장에 들어가도 다시 묶이지 않게 여기서 닫힘을 풂)
  function gateOpen() {
    const g = G.gate;
    g.on = false;
    g.next = 0;
    g.cards = 0;
    if (G.p.stage === 4) {
      G.p.xp += g.xp; // 마지막 관문 뒤에는 성장이 없으니 바로. 다른 관문의 경험은 성장할 때 돌려줌(v64 그대로)
      g.xp = 0;
    }
    if (ON74H) (G.k74 || (G.k74 = {}))[G.p.stage] = g.chest || 0; // v74c: 넘겨 준 상자 수(관문 동안 떨어진 상자를 뒤에 주우면 여기에 더해 carry.chest 까지)
    if (g.chest) {
      G.pendingLv += g.chest;
      G.chest = true;
      g.chest = 0;
    }
  }
  const cardFull = () => CAP65 && G.gate.on && (G.gate.cards || 0) >= D.GROW.cards; // v65: 멈춘 뒤 카드 선택을 다 씀
  // 매 걸음: 년수를 관문에서 멈추고, 우두머리가 없으면 바로 부르고, 잡으면 쌓인 세월을 풀어 줌. 실제로 흐른 초(난이도)는 그대로 감
  // v71: 이 단계 우두머리가 나올 년수
  const bossYear = (st = G.p.stage) => D.STAGES[st].year + ((st < 4 ? D.STAGES[st + 1].year : D.WIN_YEAR) - D.STAGES[st].year) * D.GROW.bossAt;
  const bossDone = () => !!(G.gate.came && G.gate.came[G.p.stage]);
  // v74c: 미뤄 두는 몫 한도. G.h74 = 버린 세월(y)·버린 상자(c)·띠를 띄운 단계(sy·sc). 한도에 닿았을 때만 생김
  const H74 = () => G.h74 || (G.h74 = { y: 0, c: 0, sy: -1, sc: -1 });
  const yFull74 = () => ON74H && gateShut() && G.gate.owe >= D.GROW.carry.year;
  const cFull74 = () => ON74H && gateShut() && (G.gate.chest || 0) >= D.GROW.carry.chest;
  // v74d: 미룬 경험(gx)을 bank와 함께 지금 레벨에서 쓰면 몇 레벨이 되나(소수). 0 = bank만. 지금 레벨은 p.need, 그 뒤는 xpNeed
  const nd74 = (lv) => (lv === G.p.lv ? G.p.need : xpNeed(lv));
  const lv74 = (gx) => {
    const p = G.p;
    let lv = p.lv,
      x = Math.min(p.xp, p.need * D.LV_CAP.bank) + gx;
    while (x >= nd74(lv) && lv < 999) x -= nd74(lv++);
    return lv + x / nd74(lv);
  };
  // bank만으로 오른 레벨에서 carry.xp 레벨을 더 오르는 데 드는 경험 = 미뤄 둘 수 있는 경험의 끝
  const xMax74 = () => {
    const b = lv74(0);
    let lv = Math.floor(b),
      c = -(b - lv) * nd74(lv);
    for (let k = 0; k < D.GROW.carry.xp; k++) c += nd74(lv + k);
    return Math.max(0, c);
  };
  const xFull74 = () => ON74X && gateShut() && G.gate.xp >= xMax74() - 0.5;
  // 관문 동안 bank를 넘친 경험 v 중 미뤄 둘 몫(넘는 몫은 G.h74.x 로 버림)
  function x74(v) {
    const s = Math.min(4, G.p.stage),
      T = G.x74 || (G.x74 = [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]]),
      b = Math.floor(lv74(0));
    T[s][2] += v;
    T[s][1] = Math.max(T[s][1], Math.floor(lv74(T[s][2])) - b);
    let k = v;
    if (ON74X) {
      k = Math.min(v, Math.max(0, xMax74() - G.gate.xp));
      if (k < v) {
        const h = H74();
        h.x = (h.x || 0) + (v - k);
      }
    }
    T[s][0] = Math.max(T[s][0], Math.floor(lv74(G.gate.xp + k)) - b);
    return k;
  }
  // 관문이 닫힌 동안(100% + 우두머리 생존) 떨어진 상자에 표시(m74 = 단계). 잡은 뒤 주우면 late74
  const ck74 = (o) => {
    if (ON74H && G.gate.on && gateShut()) o.m74 = G.p.stage;
    return o;
  };
  const late74 = (o) => ON74H && o.m74 !== undefined && !!G.gate.beat[o.m74];
  // 상자 한도를 넘음: 체력만(부른 곳에서 이미 채움), 단계마다 띠 한 번
  function full74() {
    const h = H74();
    h.c++;
    if (h.sc !== G.p.stage) {
      h.sc = G.p.stage;
      G.banner = { text: G.gate.on ? `미뤄 둔 상자가 가득(${D.GROW.carry.chest}개) — 더 주운 상자는 체력만 채운다` : `넘겨 받을 상자 ${D.GROW.carry.chest}개를 다 받았다 — 이 상자는 체력만 채운다`, t: 2.8 };
    }
  }
  function gateStep(dt) {
    const g = G.gate,
      cap = nextYear();
    if (B71() && !G.boss && !G.evo && !G.warp && gateShut() && !bossDone() && G.year >= bossYear() && G.t >= (g.next || 0)) {
      g.next = G.t + 1; // 그림을 아직 못 받았으면 1초 뒤 다시
      if (spawnBoss() !== false) (g.came || (g.came = {}))[G.p.stage] = 1;
    }
    if (gateShut() && G.year >= cap) {
      G.skip = cap - G.t; // 기다린 시간은 년수에 안 들어감
      G.year = cap;
      if (!g.on) {
        g.on = true;
        g.cards = 0;
        g.t = 0;
        g.say = true;
      }
      g.t += dt;
      if (!(G.boss && G.boss.tier === G.p.stage) && G.t >= (g.next || 0) && !B71()) {
        g.next = G.t + 1;
        if (spawnBoss() !== false) G.nextBoss = G.t + D.BOSS_EVERY;
      }
      if (g.say && G.boss && G.boss.tier === G.p.stage) {
        g.say = false;
        G.banner = { text: `${cap}년 — ${gateName()}${jong(gateName()) ? '을' : '를'} 물리쳐야 세월이 흐른다`, t: 3.6, warn: true };
      }
      return;
    }
    if (g.on) {
      g.on = false;
      g.next = 0;
    }
    if (g.owe > 0 && G.p.stage === 4 && G.year >= cap) {
      G.skip += g.owe; // 천 년을 넘길 때는 바로 더함(무한 길의 시작 년수에 들어감)
      G.year += g.owe;
      g.owe = 0;
    }
    // 쌓인 세월: 다음 단계로 넘어간 뒤(또는 천 년 전이면) 한꺼번에
    if (g.owe > 0 && !G.endless && !G.evo && G.year < cap && !G.warp) {
      const n = g.owe;
      g.owe = 0;
      addYears(n, '쌓인 세월');
    }
  }
  // 세월 건너뛰기: 숫자가 빠르게 오르는 1초 동안 시간이 멈추고 무적
  function addYears(n, why) {
    const from = G.year;
    if (gateShut()) {
      const room = Math.max(0, Math.floor(nextYear() - G.year)); // v64: 관문을 넘는 몫은 쌓아 두었다가 우두머리를 잡은 뒤 흐름
      if (n > room) {
        const k74 = ON74H ? Math.min(n - room, Math.max(0, D.GROW.carry.year - G.gate.owe)) : n - room; // v74c: 미뤄 두는 세월은 carry.year 까지
        if (k74 < n - room) H74().y += n - room - k74;
        G.gate.owe += k74;
        n = room;
        if (n <= 0) {
          G.banner = {
            text: ON74H &&G.gate.owe >= D.GROW.carry.year ? `${why ? why + ' — ' : ''}쌓아 둘 세월이 가득(${D.GROW.carry.year}년). 우두머리를 잡으세요` : `${why ? why + ' — ' : ''}세월 ${G.gate.owe}년이 쌓였다. 우두머리를 잡으면 흐른다`,
            t: 2.8
          };
          sfx('evo');
          return;
        }
      }
    }
    G.skip += n;
    G.year = G.t + G.skip;
    G.warp = { t: 1, d: 1, from, n };
    G.banner = { text: `${why ? why + ' — ' : ''}세월이 흐른다… +${n}년`, t: 2.8 };
    G.p.inv = Math.max(G.p.inv, 1.2);
    sfx('evo');
  }
  const shownYear = () => Math.floor(G.warp ? G.warp.from + G.warp.n * Math.min(1, 1 - G.warp.t / G.warp.d) : G.year);
  // 행운 장치: 시간의 틈과 기연
  function updateLuck(dt) {
    if (dbg.noLuck) return;
    const p = G.p,
      S = G.S;
    if (G.t >= G.nextRift) {
      G.nextRift += L.rift.every;
      if (!G.rift && Math.random() < (L.rift.chanceNew ?? L.rift.chance)) {
        const a = rand(TAU),
          R = rand(0.55, 0.95) * Math.min(VW, VH) * 0.5;
        G.rift = { x: p.x + Math.cos(a) * R, y: p.y + Math.sin(a) * R, t: L.rift.life, d: L.rift.life, r: 40 * S };
        G.luck.aSpawn++;
        G.banner = { text: `시간의 틈이 열렸다! ${L.rift.life}초 안에 들어가자`, t: 2.6 };
      }
    }
    if (G.rift) {
      const r = G.rift;
      r.t -= dt;
      r.r = 40 * S;
      if (dist2(r.x, r.y, p.x, p.y) < Math.pow(r.r + SP_R(), 2)) {
        G.rift = null;
        G.luck.a++;
        burst(r.x, r.y, 24, 'gold', 260 * S, 6 * S, 0.7);
        riftHit();
      } else if (r.t <= 0) G.rift = null;
    }
    if (G.t >= G.meetAt) {
      G.meetAt = Infinity;
      G.luck.cOffer++;
      if (dbg.bot) {
        G.luck.c++;
        riftHit();
      } else G.meetPending = true;
    }
  }
  // v40 R: 시간의 틈 12간지 주사위. 주사위 난수 riftR 은 Math.random 과 따로 — 게임 난수 흐름을 건드리지 않음
  let riftS = 1;
  const riftSeed = (n) => {
    riftS = n >>> 0;
  };
  {
    const m = /[?&]riftseed=(\d+)/.exec(location.search);
    if (m) riftSeed(+m[1]);
    else if (/[?&]dbg(=|&|$)/.test(location.search)) riftSeed(1);
    else {
      try {
        riftSeed(crypto.getRandomValues(new Uint32Array(1))[0]);
      } catch (e) {
        riftSeed(Date.now());
      }
    }
  } // ?dbg 면 씨앗 1(같은 순서), ?riftseed=N 으로 바꿈
  const riftR = () => {
    riftS = (riftS + 0x6d2b79f5) | 0;
    let t = riftS;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  function riftRoll() {
    const R = L.rift.dice,
      n = R.vals.length,
      out = [];
    for (let k = 0; k <= R.maxRe; k++) {
      const q = dbg.riftQ && dbg.riftQ.length ? dbg.riftQ.shift() : null,
        a = q ? q[0] : Math.floor(riftR() * n) % n,
        b = q ? q[1] : Math.floor(riftR() * n) % n;
      out.push({ a, b, p: R.vals[a] * R.vals[b], dbl: a === b, jin: a === b && a === R.jin });
      if (a !== b) break;
    }
    return out;
  } // dbg.riftQ = [[면,면],…] 정해 준 눈(시험)
  function riftApply(rolls) {
    const R = L.rift.dice,
      tot = rolls.reduce((s, r) => s + r.p, 0),
      jn = rolls.filter((r) => r.jin).length;
    G.luck.ry = (G.luck.ry || 0) + tot;
    G.luck.rolls = (G.luck.rolls || 0) + rolls.length;
    G.lastDice = { rolls, tot, jn };
    if (jn) {
      G.luck.jin = (G.luck.jin || 0) + jn;
      if (!Store.held) G.jinGold = (G.jinGold || 0) + R.bonus.coin * jn;
      for (const e of KI5) G.ki[e] += R.bonus.ki * jn;
      const p = G.p;
      G.texts.push({
        x: p.x,
        y: p.y - 90 * G.S,
        t: 2.2,
        s: Store.held
          ? `모든 기운 +${R.bonus.ki * jn} (시험 모드라 엽전은 받지 않아요)`
          : `엽전 +${R.bonus.coin * jn} · 모든 기운 +${R.bonus.ki * jn}`,
        c: '#ffd76a'
      });
    }
    addYears(tot, '시간의 틈');
    if (G.warp && R.countT) G.warp.t = G.warp.d = R.countT;
  } /* v42 L: 닫힌 뒤 HUD 년수가 countT초 동안 오름(그동안 멈춤, 끝나면 1.2초 무적) */
  function riftHit() {
    const rolls = riftRoll();
    if (dbg.bot) return riftApply(rolls);
    G.dice = { rolls, i: 0, ph: 'roll', t: 0 };
    hideStory();
    sfx('level');
  } // 봇은 연출 없이 바로. 이야기 상자는 접음(겹치지 않게)
  function diceNext() {
    const d = G.dice;
    if (!d) return;
    return diceTap(d); /* v42 L: 탭으로만 넘김 */
  } // 탭 = 지금 장면 건너뜀
  function diceTap(d) {
    const R = L.rift.dice;
    if (d.ph === 'roll' || d.t < Math.max(R.tapLock, R.revealT + 0.25)) return; // 굴리는 중·결과가 뜨고 tapLock초 안의 탭은 무시
    d.t = 0;
    if (d.ph === 'show' && d.i < d.rolls.length - 1) {
      d.i++;
      d.ph = 'roll';
      d.s1 = false;
      sfx('level');
    } else if (d.ph === 'show' && d.rolls.length > 1) d.ph = 'end';
    else {
      G.dice = null;
      riftApply(d.rolls);
    }
  }
  function diceStep(dt) {
    const d = G.dice,
      R = L.rift.dice;
    d.t += dt;
    if (d.ph === 'roll') {
      if (!d.s1 && d.t >= R.rollT2 * R.stop1) {
        d.s1 = true;
        sfx('gem');
      }
      if (d.t >= R.rollT2) {
        d.ph = 'show';
        d.t = 0;
        sfx(d.rolls[d.i].dbl ? 'level' : 'gem');
      }
    }
    return; /* v42 L: 저절로 넘어가지 않음 */
  }
  // 그리기: 병풍(접힌 네 폭) 위에 주사위 둘. 구르는 눈은 시간으로 정하는 값이라 난수를 쓰지 않음
  const HANF = "'Noto Serif KR','Nanum Myeongjo','Batang','BatangChe','Malgun Gothic',serif";
  function drawDie(cx, cy, s, f, ang, settled, R) {
    const jin = settled && f === R.jin;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(ang);
    ctx.fillStyle = 'rgba(40,30,22,0.18)';
    ctx.beginPath();
    ctx.ellipse(4, s * 0.55, s * 0.5, s * 0.1, 0, 0, TAU);
    ctx.fill();
    rr(-s / 2, -s / 2, s, s, s * 0.16);
    ctx.fillStyle = jin ? '#f6e1a2' : '#fbf6ea';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#2a211a';
    ctx.stroke();
    rr(-s / 2 + 5, -s / 2 + 5, s - 10, s - 10, s * 0.12);
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(42,33,26,0.35)';
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = jin ? '#8a2a14' : '#231b14';
    ctx.font = `bold ${Math.round(s * 0.5)}px ${HANF}`;
    ctx.fillText(R.han[f], 0, -s * 0.1);
    ctx.font = `${Math.round(s * 0.17)}px ${FONT}`;
    ctx.fillStyle = '#3a2e24';
    ctx.fillText(R.ko[f], -s * 0.16, s * 0.3);
    ctx.fillStyle = '#b0402c';
    rr(s * 0.02, s * 0.2, s * 0.32, s * 0.2, 3);
    ctx.fill();
    ctx.fillStyle = '#fbf3e4';
    ctx.font = `${Math.round(s * 0.16)}px ${FONT}`;
    ctx.fillText(String(R.vals[f]), s * 0.18, s * 0.305);
    ctx.textBaseline = 'alphabetic';
    ctx.restore();
  }
  function drawDice() {
    const d = G.dice;
    if (!d) return;
    const R = L.rift.dice,
      RT = R.rollT2,
      r = d.rolls[d.i],
      rolling = d.ph === 'roll',
      k = rolling ? Math.min(1, d.t / RT) : 1,
      kj = (j) => (!rolling ? 1 : Math.min(1, d.t / (RT * (j ? 1 : R.stop1)))),
      rev = d.ph !== 'show' || d.t >= R.revealT,
      tapOk = !rolling && d.t >= Math.max(R.tapLock, R.revealT + 0.25);
    ctx.save();
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.fillStyle = 'rgba(28,22,16,0.42)';
    ctx.fillRect(0, 0, W, H);
    const pw = Math.min(W - 32, 470),
      ph = Math.min(H - 40, 340),
      px = (W - pw) / 2,
      py = Math.max(20, H * 0.46 - ph / 2),
      fw = pw / 4;
    ctx.fillStyle = '#f2e8d2';
    ctx.fillRect(px, py, pw, ph);
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i % 2 ? 'rgba(120,90,50,0.07)' : 'rgba(255,255,255,0.18)';
      ctx.fillRect(px + i * fw, py, fw, ph);
      if (i) {
        ctx.strokeStyle = 'rgba(70,50,30,0.35)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(px + i * fw, py);
        ctx.lineTo(px + i * fw, py + ph);
        ctx.stroke();
      }
    } // 병풍 네 폭
    ctx.strokeStyle = '#3b2a1b';
    ctx.lineWidth = 7;
    ctx.strokeRect(px, py, pw, ph);
    ctx.strokeStyle = '#a07a44';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(px + 7, py + 7, pw - 14, ph - 14);
    const sm = pw < 400 ? 0.88 : 1;
    label('시간의 틈 · 십이지 주사위', W / 2, py + 38, Math.round(21 * sm), '#2a211a', 'center');
    if (d.rolls.length > 1 || d.i)
      label(d.ph === 'end' ? `모두 ${d.rolls.length}번 굴림` : `${d.i + 1}번째 굴림`, W / 2, py + 62, 14, '#7a2a1c', 'center');
    const ds = Math.min(104, pw * 0.25),
      cy = py + 74 + ds * 0.62,
      F = 14;
    if (d.ph === 'end') {
      drawDiceEnd(d, R, px, py, pw, ph, sm, tapOk);
      ctx.restore();
      return;
    } /* v42 L: 합계 판 */
    [r.a, r.b].forEach((fa, j) => {
      const k = kj(j),
        rl = k < 1,
        fl = Math.floor(F * (1 - (1 - k) * (1 - k))),
        f = rl ? (fa + (F - fl) * (j ? 7 : 5)) % 12 : fa,
        ang = rl ? (1 - k) * (1 - k) * 7 * (j ? -1 : 1) : j ? 0.06 : -0.05,
        bo = rl ? -Math.abs(Math.sin(k * Math.PI * 3)) * (1 - k) * 28 : 0;
      drawDie(W / 2 + (j ? 1 : -1) * ds * 0.72, cy + bo, ds, f, ang, !rl, R);
    });
    let y = cy + ds * 0.5 + 34;
    const nm = (f) => `${R.ko[f]}(${R.han[f]}) ${R.vals[f]}`;
    if (!rolling) {
      label(`${nm(r.a)} × ${nm(r.b)} = ${r.p}`, W / 2, y, Math.round(19 * sm), '#2a211a', 'center');
      y += 26;
      if (r.jin) {
        label(`진진! 용의 해 — 엽전 +${R.bonus.coin} · 모든 기운 +${R.bonus.ki}`, W / 2, y, Math.round(16 * sm), '#b0402c', 'center');
        y += 28;
        if (Store.held) {
          label('시험 모드라 엽전은 받지 않아요', W / 2, y, 13, '#7a2a1c', 'center');
          y += 18;
        }
      }
      if (r.dbl && rev)
        label(
          d.i < d.rolls.length - 1 ? '같은 눈! 한 번 더!' : d.i >= R.maxRe ? '같은 눈 — 다시 던지기는 여기까지' : '',
          W / 2,
          y,
          Math.round((d.i < d.rolls.length - 1 ? 20 : 16) * sm),
          '#7a2a1c',
          'center'
        );
    }
    const done = d.rolls.slice(0, d.i + (rolling || !rev ? 0 : 1)),
      tot = done.reduce((s, q) => s + q.p, 0);
    if (done.length)
      label(
        done.length > 1 ? `${done.map((q) => q.p).join(' + ')} = ${tot}년` : `+${tot}년`,
        W / 2,
        py + ph - 42,
        Math.round((d.ph === 'end' || (d.rolls.length === 1 && !rolling) ? 28 : 22) * sm),
        '#b0402c',
        'center'
      );
    if (tapOk)
      label(
        d.i < d.rolls.length - 1 ? '탭하면 다시 던져요' : d.rolls.length > 1 ? '탭하면 합계를 봐요' : '탭하면 닫혀요',
        W / 2,
        py + ph - 16,
        14,
        '#6b5a48',
        'center'
      );
    ctx.restore();
  }
  function drawDiceEnd(d, R, px, py, pw, ph, sm, tapOk) {
    const nm = (f) => `${R.ko[f]}(${R.han[f]}) ${R.vals[f]}`,
      tot = d.rolls.reduce((s, q) => s + q.p, 0),
      jn = d.rolls.filter((q) => q.jin).length; // v42 L: 굴림별 년수와 합계
    let y = py + 100;
    const lh = Math.min(30, (ph - 190) / d.rolls.length);
    d.rolls.forEach((q, i) => {
      label(
        `${i + 1}번째   ${nm(q.a)} × ${nm(q.b)} = ${q.p}년${q.jin ? '  진진!' : ''}`,
        W / 2,
        y,
        Math.round(16 * sm),
        q.jin ? '#b0402c' : '#2a211a',
        'center'
      );
      y += lh;
    });
    if (jn) {
      label(
        `진진 ${jn}번 — 엽전 +${R.bonus.coin * jn}${Store.held ? '(시험 모드라 안 받음)' : ''} · 모든 기운 +${R.bonus.ki * jn}`,
        W / 2,
        y + 4,
        Math.round(15 * sm),
        '#b0402c',
        'center'
      );
    }
    label(`합계 +${tot}년`, W / 2, py + ph - 46, Math.round(30 * sm), '#b0402c', 'center');
    if (tapOk) label('탭하면 닫혀요', W / 2, py + ph - 16, 14, '#6b5a48', 'center');
  }
  // v26: 단계별 레벨 상한 — 닿으면 경험치는 need×bank 까지만 모아 두고(막대 가득) 진화할 때 addXp(0) 으로 한꺼번에 레벨업
  const lvCap = () => D.LV_CAP.cap[G.p.stage],
    lvCapped = () => G.p.lv >= lvCap();
  function addXp(v) {
    const p = G.p;
    G.xpTot = (G.xpTot || 0) + v * G.stat.xp;
    p.xp += v * G.stat.xp;
    while (p.xp >= p.need) {
      if (lvCapped() || cardFull()) {
        if (G.gate.on) G.gate.xp += x74(Math.max(0, p.xp - p.need * D.LV_CAP.bank)); // v64: 막힌 동안 넘친 경험은 버리지 않고 다음 단계에서 씀 · v74d: carry.xp 레벨치까지
        p.xp = Math.min(p.xp, p.need * D.LV_CAP.bank);
        if (lvCapped() && (!G.capSaid || G.capSaid !== p.stage + 1)) {
          G.capSaid = p.stage + 1;
          G.capT = G.capT || 0;
          if (p.stage < 4) G.banner = { text: '레벨 최고! 진화하면 더 자란다', t: 2.6 };
        }
        break;
      }
      p.xp -= p.need;
      p.lv++;
      if (G.gate.on) G.gate.cards = (G.gate.cards || 0) + 1;
      {
        const T = G.tel || (G.tel = {});
        (T.lvT || (T.lvT = [])).push(Math.round((G.sky ? G.sky.t : G.t) * 10) / 10);
      }
      p.need = G.sky ? skyNeed(p.lv - G.sky.lv0 + 1) : xpNeed(p.lv);
      G.pendingLv++;
      if (ms('maxhp', 10)) p.hp = Math.min(p.maxHp, p.hp + p.maxHp * D.SKY.ms.lvHeal);
    }
  } // v37: 이어 옴도 하늘 판에서 오른 레벨로 느린 곡선(홈 시작은 lv0 = 1 이라 전과 같음)
  if (D.SKY.home.dmg0New != null) {
    D.SKY.home.dmg0 = D.SKY.home.dmg0New;
    D.SKY.home.hp1 = D.SKY.home.hp1New;
  } /* v41: 늦춘 성장에 맞춘 초반 적 피해·체력 */ /* Y (v40 후보): 하늘 판 초반 성장 늦춤 — 필요 경험치 곡선을 home.needShift 레벨만큼 밂 */
  const skyNeed = (lv) => {
    const h = D.SKY.home;
    if (h.needShift) lv += h.needShift;
    return Math.round(h.needB0 * Math.pow(lv, h.needBPow) * (lv <= 6 && h.need6K ? h.need6K : 1));
  }; /* v38: 하늘 판 처음 6레벨 필요 경험치 × need6K(첫 1분 레벨 몰림 풀기) */ // v37 B: 느린 곡선(needB*) — 1부 첫 3분 박자에 맞춤   // v34 하늘 판 홈 시작: 고르기 10~14번이 되게 따로 둔 레벨 곡선
  // 성장: 연수가 다음 단계 기준을 넘으면 (행운으로 두 단계를 건너뛰어도 한 단계씩)
  function checkEvolution() {
    const p = G.p;
    if (p.stage < 4 && G.year >= D.STAGES[p.stage + 1].year && !G.evo && !gateShut()) {
      G.evo = { t: 1.9, d: 1.9, from: p.stage, to: p.stage + 1, fromForm: curForm(), form: mainEl() };
      snapScreen();
      inkHit(p.x, p.y - 30 * G.S, G.evo.form, true);
      {
        const im = A['d_' + dragonKey(G.evo.form, p.stage + 1)];
        if (im && im.decode) im.decode().catch(() => {});
        for (const k of Object.keys(white)) if (k.startsWith('d_')) delete white[k];
      }
      sfx('evo');
      G.flash = 0.6;
      return true;
    }
    return false;
  }

  function finishEvolution() {
    G.needMarks = true;
    const p = G.p,
      to = G.evo.to,
      form = G.evo.form;
    {
      const f = D.STAGES[to].S / D.STAGES[p.stage].S;
      for (const e of G.enemies)
        if (!e.boss) {
          e.size *= f;
          e.r *= f;
          e.spd *= f;
        }
    }
    p.stage = to;
    p.form = form;
    G.evo = null;
    p.xp += G.gate.xp;
    G.gate.xp = 0;
    G.evoAt = G.t;
    if (SNAP.ok) G.turn = { t: 0.6, d: 0.6 };
    const need = [form];
    // 성장 선물: 주 속성의 기술 하나를 강화하거나 새로 얻는다
    const cands = Object.keys(D.SKILLS).filter((k) => {
      const s = D.SKILLS[k];
      return s.kind === 'w' && !s.sky && need.includes(s.el) && !s.req && unlocked(k) && lvOf(k) < s.max && !lvOf(k + 'X') && !s.base;
    }); /* v42: 각성한 기술의 원래 기술도, 각성 기술 자체(원래 기술을 안 지우고 들어오던 길)도 선물로 주지 않음 */
    const owned = cands.filter((k) => lvOf(k) > 0),
      wsN = Object.keys(G.skills).filter((k) => D.SKILLS[k] && D.SKILLS[k].kind === 'w' && !isCombo(k)).length,
      full = wsN >= D.MAX_WEAPONS; /* v42: 공격 카드 5장이 꽉 찼으면 새 기술 대신 가진 기술 한 단계(주 속성 먼저) */
    let gift = owned.length ? pick(owned) : cands.length && !full ? pick(cands) : null;
    if (!gift && full) {
      const up = Object.keys(G.skills).filter((k) => {
          const s = D.SKILLS[k];
          return s && s.kind === 'w' && !s.sky && !lvOf(k + 'X') && lvOf(k) < maxOf(k);
        }),
        um = up.filter((k) => D.SKILLS[k].el === form || D.SKILLS[k].el2 === form);
      gift = um.length ? pick(um) : up.length ? pick(up) : null;
    }
    if (gift) G.skills[gift] = lvOf(gift) + 1;
    recalc();
    p.hp = p.maxHp;
    p.inv = 1.5;
    discover(to, form);
    addXp(0); /* v26: 모아 둔 경험치로 한꺼번에 레벨업 */
    for (const e of G.enemies) {
      const R = 320 * D.STAGES[to].S;
      if (dist2(e.x, e.y, p.x, p.y) < R * R) hurtEnemy(e, e.boss ? e.maxHp * 0.08 : 99999, p.x, p.y, 0);
    }
    G.fx.push({ k: 'ring', x: p.x, y: p.y, t: 0.7, d: 0.7, s: 320 * D.STAGES[to].S, c: '255,240,180' });
    for (const c of need) burst(p.x, p.y - 20 * D.STAGES[to].S, 46, c, 520 * D.STAGES[to].S, 24 * D.STAGES[to].S, 1.0);
    burst(p.x, p.y, 30, 'gold', 400 * D.STAGES[to].S, 18 * D.STAGES[to].S, 0.9);
    G.banner = {
      text: `${ro(stageName(to))} 성장!` + (gift ? `  ${D.SKILLS[gift].name} ${lvOf(gift) > 1 ? '강화' : '얻음'}` : ''),
      t: 3.4
    };
    G.shake = 0.5;
  }
  // ---------- v45 속성 조합(복합 카드): 공격 칸이 차도 나옴 → 고르면 한 장과 교체, 후보가 된 뒤 COMBO.pity 번 안에 한 번 보장, 레벨업 화면에 점수·조합 미리보기. 1부에서만 ----------
  const CMB = () => !!G && !G.sky;
  const comboSt = () => G.combo || (G.combo = { wait: {}, seen: {}, swaps: [], got: {} }); // 판마다 새로(G 안)
  const wKeys = () => Object.keys(G.skills).filter((k) => D.SKILLS[k] && D.SKILLS[k].kind === 'w');
  const cKeys = () => wKeys().filter(isCombo); // v70 조합 칸에 든 것
  // v72 하늘 판 속성 기술: 그 용 속성의 1부 기술(흑룡·청룡 = 넷 다 + 조합). 속성 칸 slots 개, 찼으면 속성 칸 안에서 바꿈
  const EL72 = () => (ON72 && G && G.sky && SKYV() && D.SKY.el72 ? D.SKY.el72 : null),
    el72List = () => {
      const E = EL72();
      return !E ? [] : E.list[G.sky.id] || [].concat(...Object.values(E.list));
    },
    el72Of = (k) => el72List().includes(k),
    cb72Of = (k) => !!EL72() && !EL72().list[G.sky.id] && EL72().combo.includes(k),
    el72Keys = () => wKeys().filter(el72Of),
    el72N = () => (EL72() ? EL72().slots[G.sky.id] || 2 : 0),
    need72 = (k) => !!EL72() && el72Of(k) && !lvOf(k) && el72Keys().length >= el72N();
  // 셋째 장 후보 하나: 가진 것의 다음 단계(own) 또는 새 것. 조합 = 속성 카드만 센 두 속성이 req 단계 이상
  function pick72() {
    const E = EL72();
    if (!E || G.p.lv < E.from) return null;
    const w = {};
    for (const q of el72Keys()) for (const e of [D.SKILLS[q].el, D.SKILLS[q].el2]) if (e) w[e] = (w[e] || 0) + lvOf(q);
    const ks = el72List().filter((q) => lvOf(q) < maxOf(q));
    if (!E.list[G.sky.id])
      for (const q of E.combo)
        if (lvOf(q) ? lvOf(q) < maxOf(q) : cKeys().length < D.COMBO.slots && Object.keys(D.SKILLS[q].req).every((e) => (w[e] || 0) >= E.req)) ks.push(q);
    const own = ks.filter((q) => lvOf(q) > 0),
      nw = ks.filter((q) => !lvOf(q));
    if (!ks.length) return null;
    const cb = nw.filter((q) => E.combo.includes(q));
    if (cb.length && Math.random() < E.cw) return pick(cb); // 새 조합이 후보면 cw 몫으로 먼저
    return own.length && (!nw.length || Math.random() < E.own) ? pick(own) : pick(nw);
  }
  const comboNeedSwap = (k) =>
    CMB() && !!D.SKILLS[k] && !!D.SKILLS[k].req && !lvOf(k) && (SLOT70 ? cKeys().length >= D.COMBO.slots : wKeys().length >= D.MAX_WEAPONS);
  // 보장: cand = 이번 뽑기 후보였던 새 복합 카드. 아직 안 보인 것이 pity 번째면 보통 카드 하나와 바꿔 넣음(각성·다른 새 복합은 밀어내지 않음)
  function comboPity(cand, out) {
    const C = comboSt(),
      due = [];
    for (const k of cand) {
      if (C.seen[k]) continue;
      C.wait[k] = (C.wait[k] || 0) + 1;
      if (!out.includes(k) && C.wait[k] >= D.COMBO.pity) due.push(k);
    }
    for (const k of due) {
      if (out.length < 3) {
        out.push(k);
        continue;
      }
      const at = [0, 1, 2].filter((i) => {
        const d = D.SKILLS[out[i]];
        return !d.base && !(d.req && !lvOf(out[i]));
      });
      if (at.length) out[pick(at)] = k;
    }
    for (const k of out) if (cand.includes(k)) C.seen[k] = 1;
  }
  // v50: 그 기술이 적에게 '안정적으로' 주는 속성(카드의 속성 글자가 아니라 실제 피해 기준). 표에 없는 기술 = 없음: 물기·꼬리(속성 없음), 증기 폭발(속성 없는 폭발), 아래 HIT_WEAK
  const HIT_ELS = {
    fire: ['fireball', 'fireballX', 'breath', 'orbit', 'orbitX', 'meteor', 'firewind'],
    water: ['waterbolt', 'waterboltX', 'wave', 'whirlpool'],
    elec: ['lightning', 'lightningX', 'chain', 'field', 'ball', 'storm'],
    wind: ['gust', 'gustX', 'blade', 'cyclone']
  };
  const HIT_WEAK = { fire: ['plasma'], elec: ['plasma'], water: ['storm', 'bubble'] }; // 가끔만 줌: 불벼락 = 폭발마다 불·번개 반반, 폭풍우 = 물은 벼락 둘레 작은 원만, 물방울 방패 = 3단계부터 터질 때만
  const hitEls = (k) => {
    return EL4.filter((e) => HIT_ELS[e].includes(k));
  };
  const COMBO_MAT = {
    steam: !(HID && HID.steam50) ? ['fire', 'water'] : ['fire'],
    firewind: ['wind']
  }; /* v53: 증기 폭발 재료 다시 불꽃+물(?steam50 = 불꽃만) */ // 불벼락·폭풍우는 혼자서도 나감. v50: 증기 폭발은 구름이 있어 불만 있으면 됨
  // 재료가 되는 카드: 안정적으로 주는 기술이 있으면 그것들, 하나도 없으면 가끔 주는 기술(불벼락뿐인 판에서 불벼락을 지킴)
  const matHave = (e) => {
    const ks = wKeys(),
      a = ks.filter((o) => hitEls(o).includes(e));
    return a.length ? a : ks.filter((o) => (HIT_WEAK[e] || []).includes(o));
  };
  function comboMat(add, k) {
    const need = (COMBO_MAT[add] || []).filter((e) => matHave(e).includes(k));
    return { need, only: need.filter((e) => matHave(e).length === 1) };
  } // only = 이 카드뿐인 재료
  function comboDrop(drop, add) {
    comboSt().swaps.push({ t: Math.round(G.t), drop, lv: lvOf(drop), add });
    delete G.skills[drop];
    delete G.cd[drop];
    if (G.cd2) delete G.cd2[drop];
  }
  // 봇: 첫 장을 고름(전과 같음). dbg.botCombo 면 새 복합 카드를 먼저 고름. 교체할 때는 하나뿐인 재료·복합 카드를 빼고 가장 낮은 단계(각성 = 7)를 내려놓음
  function botTake(c) {
    let k = (dbg.botCombo && c.find((x) => D.SKILLS[x].req && !lvOf(x))) || (c.length ? c[0] : '_meat');
    // v70: 조합 칸이 찼고 든 조합을 이미 2단계 넘게 키웠으면 새 조합을 안 받고 다른 카드(사람이 '안 받기'를 누르는 것)
    if (SLOT70 && comboNeedSwap(k) && Math.min(...cKeys().map(lvOf)) > 1) k = c.find((x) => !comboNeedSwap(x)) || k;
    if (comboNeedSwap(k)) {
      const all = SLOT70 ? cKeys() : wKeys(),
        ok = all.filter((o) => !D.SKILLS[o].req && !comboMat(k, o).only.length),
        val = (o) => (D.SKILLS[o].base ? 7 : lvOf(o));
      comboDrop((ok.length ? ok : all).sort((a, b) => val(a) - val(b))[0], k);
    }
    applyUpgrade(k);
  }
  // 레벨업 화면 칩(v47): 점수만 '불꽃 2', 0점은 숨김. 얼마나 더 필요한지는 조합 줄(comboBar)에만
  function comboTags(tags, k, d) {
    const n = d.base ? 7 - lvOf(d.base) : 1;
    for (const el of [d.el, d.el2]) {
      if (!el || el === 'none') continue;
      const t = mk('span', 'tag el', `${D.ELEMENTS[el].name} +${n}`);
      t.style.setProperty('--el', ELC[el]);
      tags.append(t);
    }
    if (comboNeedSwap(k)) tags.append(mk('span', 'tag', SLOT70 ? '조합 하나와 교체' : '한 장과 교체'));
  }
  // 조합 미리보기: 두 속성 모두 1점 이상 + 아직 없음 + 얻을 수 있음(히든 상한 전). 가까운 것 둘까지. 이름은 비법서에 있을 때만
  function comboBar(bar, w) {
    const L = save().lore || {},
      full = HID && HID.full(),
      rows = [];
    for (const [k, d] of Object.entries(D.SKILLS)) {
      if (!d.req || lvOf(k) || (d.hid && full)) continue;
      const R = Object.entries(d.req);
      if (R.some(([e]) => !w[e])) continue;
      rows.push({ k, d, R, miss: R.reduce((a, [e, n]) => a + Math.max(0, n - w[e]), 0) });
    }
    rows.sort((a, b) => a.miss - b.miss);
    if (!rows.length) return;
    const box = mk('div', 'comboBar');
    box.style.cssText =
      'flex:1 0 100%;display:flex;flex-wrap:wrap;gap:2px 16px;justify-content:center;font-size:14px;line-height:1.5;color:#4a3a2a';
    for (const o of rows.slice(0, 2)) {
      const t = mk(
        'div',
        '',
        `${o.R.map(([e]) => `${D.ELEMENTS[e].name} ${w[e]}`).join(' + ')} → ${L['s_' + o.k] ? o.d.name : '???'}${
          o.miss
            ? ` (${o.R.filter(([e, n]) => w[e] < n)
                .map(([e, n]) => `${D.ELEMENTS[e].name} ${n - w[e]}`)
                .join(' · ')} 더)`
            : ' ✓ 카드로 나와요'
        }`
      );
      if (!o.miss) {
        t.style.color = '#9b2d20';
        t.style.fontWeight = '700';
      }
      box.append(t);
    }
    bar.append(box);
  }
  // v70 교체 화면: 조합 칸 둘 중 뺄 하나('← 새 조합 안 받기' = 세 장으로 돌아가 다른 카드를 고름).  ?v69: 공격 카드 다섯 장 중 내려놓을 한 장. '← 다시 고르기' = 같은 세 장으로 돌아감
  function openComboSwap(k) {
    const name = D.SKILLS[k].name,
      box = $('cards'),
      rb = $('btnReroll'),
      E7 = need72(k); // v72: 하늘 판 속성 칸
    G.cswap = { k, title: $('luTitle').textContent };
    $('luTitle').textContent = E7 ? '뺄 속성 기술 고르기' : SLOT70 ? '뺄 조합 고르기' : '내려놓을 공격 카드';
    $('luNote').textContent = E7
      ? `속성 칸 ${el72N()}개가 다 찼다. 하나를 빼면 ${name} 1단계가 들어온다. 뺀 기술의 단계는 사라지고, 용 전용 기술은 그대로다`
      : SLOT70
      ? `조합 칸 ${D.COMBO.slots}개가 다 찼다. 하나를 빼면 ${name} 1단계가 들어온다. 뺀 조합의 단계는 사라지고, 공격 카드는 그대로다`
      : `공격 칸이 다 찼다 — 한 장을 내려놓으면 ${name} 1단계가 들어온다. 내려놓은 카드의 단계는 사라진다`;
    $('elBar').innerHTML = '';
    box.innerHTML = '';
    for (const o of E7 ? el72Keys() : SLOT70 ? cKeys() : wKeys()) {
      const d = D.SKILLS[o],
        m = SLOT70 || E7 ? { need: [], only: [] } : comboMat(k, o),
        el = (a) => a.map((e) => D.ELEMENTS[e].name).join('·');
      const b = swapCard(
        o,
        { t: d.base ? '각성 기술' : `Lv ${lvOf(o)}/${maxOf(o)}` },
        m.only.length ? `하나뿐인 ${el(m.only)} 기술 — 내려놓으면 ${name} 효과가 나오지 않는다` : d.desc[0].replace(/^\[[^\]]*\] /, ''),
        () => comboSwapApply(o)
      );
      b.style.padding = '6px 12px 5px';
      {
        const ic = b.querySelector('.ic');
        ic.style.width = ic.style.height = '46px';
        b.querySelector('.ds').style.minHeight = '0';
        b.querySelector('.tags').style.margin = '2px 0 3px';
      } /* 다섯 장이 폰 한 화면에 들어오게 낮춤 */
      if (m.need.length) b.querySelector('.tags').append(mk('span', 'tag new', `조합 재료 · ${el(m.need)}`));
      box.append(b);
    }
    rb.style.display = '';
    rb.disabled = false;
    rb.textContent = E7 ? '← 새 기술 안 받기' : SLOT70 ? '← 새 조합 안 받기' : '← 다시 고르기';
    show('levelup');
  }
  function comboSwapBack() {
    const t = G.cswap.title;
    G.cswap = null;
    openLevelUp(true);
    $('luTitle').textContent = t;
  }
  function comboSwapApply(drop) {
    const c = G.cswap;
    if (state !== 'levelup' || !c || !lvOf(drop)) return;
    G.cswap = null;
    comboDrop(drop, c.k);
    chooseUpgrade(G.choice.indexOf(c.k));
  }
  function upgradeChoices() {
    const ws = Object.keys(G.skills).filter((k) => D.SKILLS[k].kind === 'w' && !isCombo(k)),
      ps = Object.keys(G.skills).filter((k) => D.SKILLS[k].kind === 'p'),
      w = elWeights(),
      pool = [],
      sv2 = SKYV(),
      sid = sv2 ? G.sky.id : null; // v37 sv2: 하늘 판 = 그 용의 전용 카드 3장 + 강화 카드(15단계)만
    for (const [k, d] of Object.entries(D.SKILLS)) {
      if (!d.base || sv2) continue;
      const b = D.SKILLS[d.base];
      if (!lvOf(k) && lvOf(d.base) >= b.max && lvOf(d.with) > 0) pool.push({ k, w: 40 });
    }
    for (const [k, d] of Object.entries(D.SKILLS)) {
      const lv = lvOf(k);
      if (d.sky ? !sv2 || (d.sky !== '*' && d.sky !== sid) : sv2 && d.kind === 'w') continue;
      /* v37(06c) '*' = 모든 용의 하늘 판 강화 */ if (d.base || lvOf(k + 'X') || lv >= maxOf(k) || !unlocked(k)) continue;
      if (!lv && ((d.kind === 'w' && ws.length >= D.MAX_WEAPONS && !(d.req && CMB())) || (d.kind === 'p' && ps.length >= D.MAX_PASSIVES)))
        continue;
      if (d.req && !lv && Object.entries(d.req).some(([el, n]) => w[el] < n)) continue;
      let wt = lv ? 1.6 : 1;
      if (d.req) wt = d.wt || 2.2;
      /* v50: 카드에 wt 가 있으면 그 무게(증기 폭발) */ if (sv2)
        wt = d.kind === 'w' ? (lv ? SK.skill.wOwn : SK.skill.wNew) : lv ? SK.skill.pOwn : SK.skill.pNew; // v37 하늘 판: 용 기술이 더 자주 나옴(봇 속성 치우침 없음)
      else if (dbg.bot && dbg.botEl !== 'mix') wt *= d.el === dbg.botEl || d.el2 === dbg.botEl ? 6 : d.kind === 'p' ? 1 : 0.15;
      else if (dbg.bot && dbg.botEl === 'mix' && dbg.botPair) wt *= dbg.botPair.includes(d.el) ? 5 : d.kind === 'p' ? 1 : 0.15;
      pool.push({ k, w: wt });
    }
    if (HID) HID.pool(pool); /* 조사_히든 */
    if (sv2) {
      const draw = (arr) => {
        let tot = 0;
        for (const o of arr) tot += o.w;
        let r = Math.random() * tot,
          i = 0;
        for (; i < arr.length - 1; i++) {
          r -= arr[i].w;
          if (r <= 0) break;
        }
        return arr.splice(i, 1)[0];
      }; // v37(05b): 세 장 중 공격 1장 이상 + 강화 1장 이상(남아 있으면), 순서는 섞음
      const W2 = pool.filter((o) => D.SKILLS[o.k].kind === 'w'),
        P2 = pool.filter((o) => D.SKILLS[o.k].kind === 'p'),
        o2 = [];
      let X = EL72() ? pick72() : null; // v72: 셋째 장(전용을 다 올렸으면 첫 장)이 속성 기술일 수 있음
      if (W2.length) o2.push(draw(W2));
      else if (X) {
        o2.push({ k: X });
        X = null;
      }
      if (P2.length) o2.push(draw(P2));
      if (X && o2.length < 3 && Math.random() < EL72().p) o2.push({ k: X });
      const rest = W2.concat(P2);
      while (o2.length < 3 && rest.length) o2.push(draw(rest));
      for (let i = o2.length - 1; i > 0; i--) {
        const j = (Math.random() * (i + 1)) | 0;
        [o2[i], o2[j]] = [o2[j], o2[i]];
      }
      return o2.map((o) => o.k);
    }
    const cand = CMB() ? pool.map((o) => o.k).filter((k) => D.SKILLS[k].req && !lvOf(k)) : []; /* v45 */
    const out = [];
    while (out.length < 3 && pool.length) {
      let tot = 0;
      for (const o of pool) tot += o.w;
      let r = Math.random() * tot,
        i = 0;
      for (; i < pool.length - 1; i++) {
        r -= pool[i].w;
        if (r <= 0) break;
      }
      out.push(pool.splice(i, 1)[0].k);
    }
    if (cand.length) comboPity(cand, out);
    return out;
  }
  const PAS0 = { maxhp: 20, speed: 8, magnet: 30, haste: 7, power: 10, area: 10, regen: 0.2, armor: 6, elem: 8, orbres: 6, surge: 20 }; // v37: 1~5단계 한 단계 값(카드 글의 숫자)
  function pasStep(k, L) {
    const t = SK.pas[k],
      r = (SK.pasR && SK.pasR[k]) || 1,
      v = L <= 5 ? null : L <= 10 ? t[0] : t[1],
      n0 = v === null ? PAS0[k] / 100 : k === 'haste' ? 1 - v : v,
      n = k === 'regen' ? +(n0 * r * 100).toFixed(2) : Math.round(n0 * r * 100);
    /* v37 균형: 하늘 판 값 × pasR 로 글을 맞춤 (빠른 호흡은 근사) */ return (
      D.SKILLS[k].desc[0].replace(/[\d.]+%/, n + '%') + (L <= 5 ? '' : ` (${L <= 10 ? '6~10' : '11~15'}단계 폭)`)
    );
  } // v37: 6단계부터 줄어든 폭으로 글을 맞춤
  function pasText(k, L) {
    const m = [5, 10, 15].indexOf(L),
      b = pasStep(k, L);
    return m >= 0 ? `${b} · ★${L}단계: ${SK.pasMs[k][m]}` : b;
  } // v37(05b): 고비 단계 카드에 효과 글
  function learnLore(key, name) {
    const L = save().lore || (save().lore = {});
    if (L[key]) return;
    L[key] = 1;
    toast(`비법서에 새 기록: ${name}`);
  }
  function applyUpgrade(k) {
    if (k === '_meat') G.p.hp = Math.min(G.p.maxHp, G.p.hp + G.p.maxHp * 0.4);
    else {
      const d = D.SKILLS[k];
      G.skills[k] = lvOf(k) + 1;
      if (d.base || d.req) learnLore('s_' + k, d.name);
      if (d.req && !HID && CMB() && !comboSt().got[k]) {
        comboSt().got[k] = 1;
        toast(`복합 카드 ${d.name} — ${D.COMBO.eff[k]}`);
      }
      /* v45: 낙관은 hidden.js, ?nohidden 이면 토스트 */ if (d.base) {
        delete G.skills[d.base];
        G.evoN++;
        G.flash = 0.35;
        burst(G.p.x, G.p.y - 20 * G.S, 30, 'gold', 300 * G.S, 7 * G.S, 0.8);
        toast(`기술 각성! ${d.name}`);
      }
    }
    recalc();
  }
  function iconStyle(el, icon) {
    icon = NIC.get(icon) || icon;
    el.style.backgroundImage = `url('assets/${SHEETS['icons' + icon[0]][0]}')`;
    el.style.backgroundPosition = `${(icon[1] % 4) * 33.333}% ${((icon[1] / 4) | 0) * 33.333}%`;
  }
  function mk(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }
  function openLevelUp(keep) {
    if (!keep) G.choice = upgradeChoices();
    if (!G.choice.length) G.choice = ['_meat'];
    state = 'levelup';
    $('luTitle').textContent = G.chest ? '보물 상자!' : `레벨 ${G.p.lv - G.pendingLv + 1}`;
    const p = G.p,
      nextS = p.stage < 4 ? D.STAGES[p.stage + 1] : null;
    $('luNote').textContent = SKYV()
      ? `하늘 판: 레벨마다 카드 1장 · ${D.DRAGONS[G.sky.id].name} 전용 기술 3가지 · 강화 카드는 ${SK.pmax}단계까지(5·10·15단계에 특별 효과)` +
        (G.sky.home ? '' : ' · 강화는 1부에서 들고 옴')
      : G.sky
        ? G.sky.home
          ? '하늘 판: 레벨마다 카드 1장을 고른다'
          : '하늘 판: 요괴 기운 기둥을 찾아 보스와 마주쳐라'
        : nextS
          ? `${nextS.year}년에 성장해요. ${'많이 키운 속성, 그리고 잡은 속성의 기운이 더 잘 떨어져요'}`
          : `${D.WIN_YEAR}년까지 버티면 ${D.WIN_NAME}가 돼요`;
    const w = elWeights(),
      bar = $('elBar');
    bar.innerHTML = '';
    if (!SKYV())
      for (const el of ['fire', 'water', 'elec', 'wind']) {
        const s = mk('span', '', `${D.ELEMENTS[el].name} ${w[el]}`);
        /* v37b 검토: 하늘 판에서는 1부 속성 칩을 숨기고 공격·강화 칸만 */ s.style.background = ELC[el];
        s.style.opacity = w[el] ? 1 : 0.45;
        if (CMB() && !w[el]) continue;
        bar.append(s);
      }
    {
      const ws = Object.keys(G.skills).filter((k) => D.SKILLS[k].kind === 'w' && !isCombo(k)).length,
        ps = Object.keys(G.skills).filter((k) => D.SKILLS[k].kind === 'p').length;
      for (const [t, n, m] of EL72()
        ? [
            ['전용', wKeys().filter((k) => D.SKILLS[k].sky).length, 3],
            ['속성', el72Keys().length, el72N()],
            ...(EL72().list[G.sky.id] ? [] : [['조합', cKeys().length, D.COMBO.slots]]),
            ['강화', ps, D.MAX_PASSIVES]
          ]
        : [
        ['공격', ws, SKYV() ? 3 : D.MAX_WEAPONS],
        ...(SLOT70 && CMB() ? [['조합', cKeys().length, D.COMBO.slots]] : []),
        ['강화', ps, D.MAX_PASSIVES]
      ]) {
        const s = mk('span', '', `${t} ${n}/${m}`);
        s.style.background = n >= m ? '#e8d3b0' : '#efe6d6';
        s.style.color = '#4a3a2a';
        bar.append(s);
      }
    }
    if (CMB()) comboBar(bar, w); /* v45 */
    const box = $('cards');
    box.innerHTML = '';
    G.choice.forEach((k, idx) => {
      const d = k === '_meat' ? { name: '구운 고기', el: 'none', desc: ['체력을 40% 회복한다'], kind: 'p' } : D.SKILLS[k],
        lv = k === '_meat' ? 0 : lvOf(k);
      const b = mk('button', 'card');
      b.style.setProperty('--el', ELC[d.el]);
      const ic = mk('div', 'ic');
      if (d.icon) {
        iconStyle(ic, d.icon);
        if (!NIC.has(d.icon)) {
          if (d.ink) ic.style.filter = INKF;
          if (d.flt) ic.style.filter = d.flt;
        }
      } else if (d.it !== undefined) itemIcon(ic, d);
      else {
        ic.style.backgroundImage = "url('assets/ink/items_ink.webp')";
        ic.style.backgroundSize = '1200% 100%';
        ic.style.backgroundPosition = `${(IT.meat / 11) * 100}% 0`;
      }
      const wrap = mk('div'),
        tags = mk('div', 'tags');
      tags.append(
        mk(
          'span',
          'tag' + (lv ? '' : ' new') + (d.base ? ' evo' : ''),
          k === '_meat'
            ? '회복'
            : d.base
              ? '기술 각성'
              : lv
                ? SKYV()
                  ? `Lv ${lv}/${maxOf(k)} → ${lv + 1}`
                  : `Lv ${lv} → ${lv + 1}`
                : '새 카드'
        )
      );
      if (CMB() && d.kind === 'w') comboTags(tags, k, d); /* v45 */
      else if (d.el !== 'none') {
        const t = mk('span', 'tag el', D.ELEMENTS[d.el].name + (d.el2 ? '+' + D.ELEMENTS[d.el2].name : ''));
        t.style.setProperty('--el', ELC[d.el]);
        tags.append(t);
      }
      if (EL72() && (el72Of(k) || cb72Of(k))) {
        tags.append(mk('span', 'tag', cb72Of(k) ? '조합 · 1부 기술' : '1부 기술'));
        if (need72(k)) tags.append(mk('span', 'tag', '속성 하나와 교체'));
      } // v72
      wrap.append(mk('div', 'nm', d.name), tags, mk('div', 'ds', d.kind === 'p' ? (SKYV() ? pasText(k, lv + 1) : d.desc[0]) : d.desc[lv]));
      b.append(ic, wrap);
      b.addEventListener('click', () => chooseUpgrade(idx));
      box.append(b);
    });
    G.chest = false;
    const rb = $('btnReroll');
    rb.textContent = `다시 뽑기 (${G.rerolls})`;
    rb.disabled = G.rerolls <= 0;
    show('levelup');
  }
  // 기연: 신비한 노인이 '시간의 틈(주사위 한 번)'과 '힘(카드 1장)' 중 하나를 준다 (레벨업 화면을 다시 씀)
  function openMeet() {
    state = 'levelup';
    G.choice = ['_years', '_power'];
    G.meet = true;
    $('luTitle').textContent = '기연(奇緣)!';
    $('luNote').textContent = '산속에서 신비한 노인을 만났다. 하나만 고를 수 있다';
    $('elBar').innerHTML = '';
    const box = $('cards');
    box.innerHTML = '';
    [
      ['시간의 틈', '십이지 주사위를 한 번 굴려 세월을 얻는다 (같은 눈이면 한 번 더)', '#f2b53a'],
      ['힘', `카드를 ${L.meet.cardsNew ?? 1}장 더 고른다`, '#d9482b']
    ].forEach(([nm, ds, c], idx) => {
      const b = mk('button', 'card');
      b.style.setProperty('--el', c);
      const ic = mk('div', 'ic');
      itemIcon(ic, idx ? { icon: [0, 13] } : { it: IT.rift }); /* v25: 글자(歲·力) 대신 있는 그림: 시간의 틈 / 거대한 기운 */
      const wrap = mk('div'),
        tags = mk('div', 'tags');
      tags.append(mk('span', 'tag evo', '기연'));
      wrap.append(mk('div', 'nm', nm), tags, mk('div', 'ds', ds));
      b.append(ic, wrap);
      b.addEventListener('click', () => chooseUpgrade(idx));
      box.append(b);
    });
    $('btnReroll').style.display = 'none';
    show('levelup');
  }
  // v37d(06f): 1부에서 강화 5칸을 다 채워 이어 오면 용 전용 강화 3종 중 하나를 1단계로 들고, 1부 강화 한 장을 내려놓음(단계는 사라짐). 건너뛰기 = '그대로 간다'
  const SWAP3 = ['elem', 'orbres', 'surge'],
    swapLv = (l) =>
      Math.max(
        1,
        Math.floor(l * ((D.SKY.cont && D.SKY.cont.swapK) || 0.5))
      ); /* v38(05): 새 카드 = 내려놓은 단계 그대로(cont.swapK 1, 최소 1) */
  function swapCard(k, tag, ds, onClick) {
    const d = D.SKILLS[k],
      b = mk('button', 'card');
    b.style.setProperty('--el', ELC[d.el]);
    const ic = mk('div', 'ic');
    if (d.icon) {
      iconStyle(ic, d.icon);
      if (!NIC.has(d.icon)) {
        if (d.ink) ic.style.filter = INKF;
        if (d.flt) ic.style.filter = d.flt;
      }
    } else if (d.it !== undefined) itemIcon(ic, d);
    const wrap = mk('div'),
      tags = mk('div', 'tags');
    tags.append(mk('span', 'tag' + (tag.n ? ' new' : ''), tag.t));
    wrap.append(mk('div', 'nm', d.name), tags, mk('div', 'ds', ds));
    b.append(ic, wrap);
    b.addEventListener('click', onClick);
    return b;
  }
  function msLine(k, upTo) {
    return [5, 10, 15]
      .map((L, i) => (upTo == null || L <= upTo ? `★${L} ${SK.pasMs[k][i]}` : ''))
      .filter(Boolean)
      .join(' · ');
  }
  function openSwap(step) {
    state = 'levelup';
    hideStory();
    G.choice = null;
    G.swap = G.swap || { add: null };
    G.swap.step = step;
    $('elBar').innerHTML = '';
    const box = $('cards');
    box.innerHTML = '';
    const ps = Object.keys(G.skills).filter((k) => D.SKILLS[k].kind === 'p'),
      rb = $('btnReroll'),
      sk = $('btnSwapSkip');
    sk.style.display = '';
    if (step === 1) {
      $('luTitle').textContent = '용이 되었다 — 강화 한 장 바꾸기';
      $('luNote').textContent =
        `강화 칸 ${ps.length}/${D.MAX_PASSIVES}이 다 찼다. 용 전용 강화 하나를 들고 1부 강화 한 장을 내려놓을 수 있다 — 새 카드는 내려놓은 카드와 같은 단계로 들어옴 (한 번뿐)`;
      rb.style.display = 'none';
      for (const k of SWAP3)
        box.append(
          swapCard(k, { t: '새 카드 · 내려놓은 단계 그대로', n: 1 }, `${pasText(k, 1)} — ${msLine(k)}`, () => {
            G.swap.add = k;
            openSwap(2);
          })
        );
    } else {
      const a = D.SKILLS[G.swap.add].name;
      $('luTitle').textContent = '내려놓을 강화 카드';
      $('luNote').textContent = `${a}을(를) 든다 — 내려놓은 카드와 같은 단계로 들어오고, 내려놓은 카드와 그 ★효과는 사라진다`;
      rb.style.display = '';
      rb.disabled = false;
      rb.textContent = '← 다시 고르기';
      for (const k of ps) {
        const l = lvOf(k),
          m = msLine(k, l);
        box.append(
          swapCard(
            k,
            { t: `Lv ${l}/${maxOf(k)} 내려놓기 → ${D.SKILLS[G.swap.add].name} Lv ${swapLv(l)}` },
            m ? `지금 효과: ${m}` : `${D.SKILLS[k].desc[0]} (지금 ${l}단계 · 고비 효과 아직 없음)`,
            () => swapApply(G.swap.add, k)
          )
        );
      }
    }
    show('levelup');
  }
  function swapApply(add, drop) {
    const K = G.sky;
    if (add && drop && G.skills[drop]) {
      const l = G.skills[drop];
      delete G.skills[drop];
      G.skills[add] = swapLv(l);
      recalc();
      K.swapped = { add, drop, lv: l, to: G.skills[add] };
      toast(`${D.SKILLS[drop].name} Lv ${l} → ${D.SKILLS[add].name} Lv ${G.skills[add]}`);
    } else K.swapped = { skip: 1 };
    if (G.swap) {
      G.swap = null;
      hide('levelup');
      $('btnSwapSkip').style.display = 'none';
      const rb = $('btnReroll');
      rb.style.display = '';
      state = 'play';
      last = performance.now();
    }
  }
  function skyBotSwap() {
    const m = dbg.botSwap || 'none';
    if (m === 'none') return swapApply(null, null);
    const ps = Object.keys(G.skills).filter((k) => D.SKILLS[k].kind === 'p');
    const drop = ps
      .slice()
      .sort((a, b) => lvOf(a) - lvOf(b))[0]; /* attr = 늘 용의 속성 · best = 3종 중 무작위, 둘 다 가장 낮은 단계를 내려놓음 */
    swapApply(m === 'attr' ? 'elem' : SWAP3[(Math.random() * 3) | 0], drop);
  }
  function chooseUpgrade(idx) {
    if (state !== 'levelup' || !G.choice || !G.choice[idx] || G.cswap) return;
    if (G.firstPick) {
      G.firstPick = false;
      G.skills = { [G.choice[idx]]: 1 };
      G.choice = null;
      recalc();
      hide('levelup');
      $('btnReroll').style.display = '';
      state = 'play';
      last = performance.now();
      return;
    }
    if (G.meet) {
      G.meet = false;
      const k = G.choice[idx];
      G.choice = null;
      hide('levelup');
      $('btnReroll').style.display = '';
      state = 'play';
      last = performance.now();
      if (k === '_years') {
        G.luck.c++;
        riftHit();
      } else {
        G.luck.cPow = 1;
        G.pendingLv += L.meet.cardsNew ?? 1;
      }
      return;
    }
    if (need72(G.choice[idx]) || comboNeedSwap(G.choice[idx])) return openComboSwap(G.choice[idx]); /* v45 · v72 속성 칸 */
    applyUpgrade(G.choice[idx]);
    G.choice = null;
    G.pendingLv--;
    hide('levelup');
    state = 'play';
    G.p.inv = Math.max(G.p.inv, 0.5);
    sfx('level');
    last = performance.now();
  }

  // ---------- 진행 ----------
  function inputVec() {
    let x = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0),
      y = (keys.ArrowDown || keys.KeyS ? 1 : 0) - (keys.ArrowUp || keys.KeyW ? 1 : 0);
    if (joy.on) {
      x = clamp((joy.x - joy.ox) / 46, -1, 1);
      y = clamp((joy.y - joy.oy) / 46, -1, 1);
    }
    if (dbg.bot) {
      if (dbg.botLag) {
        if (G.t >= (G.botNext || 0)) {
          const [bx, by] = botMove(),
            a = Math.atan2(by, bx) + rand(-1, 1) * (dbg.botNoise || 0);
          G.botDir = Math.hypot(bx, by) > 0.05 ? [Math.cos(a), Math.sin(a)] : [0, 0];
          G.botNext = G.t + dbg.botLag;
        }
        [x, y] = G.botDir;
      } else [x, y] = botMove();
    } // v25: botLag = 서툰 봇(늦게 반응)
    const l = Math.hypot(x, y);
    if (l > 1) {
      x /= l;
      y /= l;
    }
    return [x, y];
  }
  function botMove() {
    const P0 = G.p,
      S = G.S,
      hp = G.sky && typeof skyHitPt === 'function' ? skyHitPt() : null,
      p = hp ? { x: hp[0], y: hp[1] } : P0;
    let x = 0,
      y = 0; // v36 C: 하늘 판 봇은 맞는 자리(머리)를 기준으로 피함(skyHitPt 가 없는 판은 p)
    for (const e of G.enemies) {
      if (e.prop) continue;
      const dx = p.x - e.x,
        dy = p.y - e.y,
        d = Math.hypot(dx, dy) || 1,
        R = e.boss ? e.size * 1.2 : 110 * S + e.size * 0.5;
      if (d < R) {
        const w = ((R - d) / R) * (e.boss ? 4 : 1);
        x += (dx / d) * w;
        y += (dy / d) * w;
      }
    }
    for (const s of G.eshots) {
      const dx = p.x - s.x,
        dy = p.y - s.y,
        d = Math.hypot(dx, dy) || 1;
      if (d < 110 * S) {
        x += (dx / d) * 1.5;
        y += (dy / d) * 1.5;
      }
    }
    if (!G.sky && G.bz && G.bz.length) {
      const [ax, ay] = botBz71(p);
      x += ax;
      y += ay;
    } // v71b 우두머리 위험 자리 피하기
    if (G.rift) {
      const dx = G.rift.x - p.x,
        dy = G.rift.y - p.y,
        d = Math.hypot(dx, dy) || 1;
      x += (dx / d) * 2.2;
      y += (dy / d) * 2.2;
    }
    if (G.sky && G.sky.pillar && !dbg.botNoPillar) {
      const P = G.sky.pillar,
        dx = P.x - p.x,
        dy = P.y - p.y,
        d = Math.hypot(dx, dy) || 1;
      x += (dx / d) * 2.2;
      y += (dy / d) * 2.2;
    } // v31 하늘 판 봇: 기둥으로
    let best = null,
      bd = Math.pow(420 * S, 2);
    for (const g of G.gems) {
      const d = dist2(g.x, g.y, p.x, p.y);
      if (d < bd) {
        bd = d;
        best = g;
      }
    }
    if (best) {
      const d = Math.sqrt(bd) || 1;
      x += ((best.x - p.x) / d) * 0.7;
      y += ((best.y - p.y) / d) * 0.7;
    }
    if (dbg.botHunt && G.boss && !G.boss.dead && !G.sky) {
      // v65 시험 봇 '사냥꾼': 기술이 닿는 거리를 지키며 옆으로 돌고, 돌진·내려찍기 예고를 비킴
      const b = G.boss,
        dx = b.x - p.x,
        dy = b.y - p.y,
        d = Math.hypot(dx, dy) || 1,
        ux = dx / d,
        uy = dy / d,
        pull = clamp((d - b.r - 150 * S) / (120 * S), -1.6, 1.2);
      x += ux * pull * 1.3 - uy * 0.5;
      y += uy * pull * 1.3 + ux * 0.5;
      if (b.mode === 'aim' || b.mode === 'dash') {
        const c = b.dx * -dy - b.dy * -dx > 0 ? 1 : -1;
        x += -b.dy * c * 2.5;
        y += b.dx * c * 2.5;
      }
      if (b.mode === 'slam' && d < b.size * 1.1 + 20 * S) {
        x -= ux * 3;
        y -= uy * 3;
      }
    }
    if (dbg.botMarks && G.marks) {
      let mk = null,
        md = 1e18;
      for (const q of G.marks) {
        if (q.found) continue;
        const d2 = dist2(q.x, q.y, p.x, p.y);
        if (d2 < md) {
          md = d2;
          mk = q;
        }
      } /* v28 시험 봇: 화살표 따라 기운 터로 (머물기는 원 가운데 버팀, 깨기는 곁에서 맴돎) */
      if (mk) {
        const d = Math.sqrt(md) || 1,
          near = mk.kind === 'brk' ? mk.s * 0.55 : mk.kind === 'stay' ? 0 : 0,
          w = mk.kind === 'stay' && d < mk.s * 0.62 ? 3 : 1.1;
        if (d > near) {
          x += ((mk.x - p.x) / d) * w;
          y += ((mk.y - p.y) / d) * w;
        }
      }
    }
    return botAimVec(x, y);
  }
  // v36 봇 조준(사람처럼): 자동 조준이 없어졌으니, 쏠 때가 되면 스틱을 가까운 적 쪽으로 돌림. v35b 비교 때도 같은 함수를 넣어 같은 봇끼리 잼
  //  1부: 방향 기술(물기·돌풍·불씨탄·숨결·물방울탄·바람 칼날·번개 구슬)이 0.15초 안에 나갈 때(숨결은 뿜는 동안) 300·S 안 가장 가까운 적 쪽으로 0.4 세기
  //  하늘 판: 화면 안(900·S) 가장 가까운 적이 350·S 보다 멀면 그쪽으로 다가가는 힘 1.0(머리가 적 쪽을 봄), 가까우면 피하기가 이김
  function botAimVec(x, y) {
    if (!dbg.botAim) return [x, y];
    const p = G.p,
      S = G.S,
      cd = G.cd || {};
    let e = null,
      bd = Infinity;
    for (const q of G.enemies) {
      if (q.dead || q.prop) continue;
      const d2 = dist2(q.x, q.y, p.x, p.y);
      if (d2 < bd) {
        bd = d2;
        e = q;
      }
    }
    if (dbg.botHunt && !G.sky && G.boss && !G.boss.dead && dist2(G.boss.x, G.boss.y, p.x, p.y) < Math.pow(330 * S, 2)) {
      e = G.boss;
      bd = dist2(e.x, e.y, p.x, p.y);
    }
    if (!e) return [x, y];
    const dx = e.x - p.x,
      dy = e.y - p.y,
      d = Math.sqrt(bd) || 1;
    if (G.sky) {
      if (d < 900 * S && d > 350 * S) {
        x += dx / d;
        y += dy / d;
      }
      return [x, y];
    }
    if (d > 300 * S) return [x, y];
    const ks = ['claw', 'gust', 'fireball', 'waterbolt', 'blade', 'ball'];
    let ready = cd.breathOn > 0 && (G.skills.breath || 0) > 0;
    for (const k of ks) if (!ready && (G.skills[k] || G.skills[k + 'X']) && cd[k] !== undefined && cd[k] < 0.15) ready = true;
    return ready && !(dbg.botHunt && G.boss && G.boss.mode) ? [(dx / d) * 0.4, (dy / d) * 0.4] : [x, y];
  }
  function update(dt) {
    if (G.sky || G.skyAsc) return skyUpdate(dt); // v31 하늘 길(?sky) 갈래 — 1부 판은 지나가지 않음
    if (G.carryStart && VW > 0) {
      G.banner = { text: `끈질긴 기억: ${G.carryStart}년에서 시작한다`, t: 3 };
      G.carryStart = 0;
    }
    if (G.needMarks && VW > 0 && !G.evo) placeMarks();
    if (G.marks) checkMarks(dt);
    const p = G.p,
      tS = D.STAGES[p.stage];
    // 성장하면 몸이 커지고 카메라가 멀어진다 (세계가 작아 보인다)
    G.S = lerp(G.S, tS.S, Math.min(1, dt * 1.6));
    if (Math.abs(G.S - tS.S) < 0.004) G.S = tS.S;
    G.zoomRel = lerp(G.zoomRel, tS.zoom, Math.min(1, dt * 0.9));
    VW = W / (zoomBase * G.zoomRel);
    VH = H / (zoomBase * G.zoomRel);
    if (G.evo) {
      G.evo.t -= dt;
      G.flash = Math.max(0, G.flash - dt * 1.5);
      if (G.evo.t <= 0) finishEvolution();
      return;
    }
    if (G.turn) {
      G.turn.t -= dt;
      if (G.turn.t <= 0) {
        G.turn = null;
        SNAP.ok = false;
      }
      return;
    } // 폭 넘김 동안은 멈춤(무적)
    if (G.win) {
      G.win.t -= dt;
      if (G.win.t <= 0) {
        G.win = null;
        G.won = true;
        finishRun();
      }
      return;
    }
    if (G.dice) {
      diceStep(dt);
      return;
    } // v40 R: 주사위 굴리는 동안 게임 멈춤
    if (G.warp) {
      G.warp.t -= dt;
      if (G.warp.t <= 0) G.warp = null;
      return;
    }
    G.t += dt;
    G.year = G.t + G.skip;
    gateStep(dt); // v64
    if (G.warp) return;
    if (dbg.skips && dbg.skips.length && G.t >= dbg.skips[0][0]) addYears(dbg.skips.shift()[1], '시험');
    const [ix, iy] = inputVec();
    if (Math.hypot(ix, iy) > 0.2) p.look = Math.atan2(iy, ix);
    relAim(dt, ix, iy);
    p.aim = p.look; // v36: 공격은 스틱으로 마지막에 향한 쪽(놓으면 그대로). 시작은 오른쪽
    const ak = 1 - Math.exp(-dt * 9),
      spd = G.stat.speed * (G.cold71 > G.t ? 0.7 : 1); // v71b 냉기 구름 안 30% 느려짐
    p.vx += (ix * spd - p.vx) * ak;
    p.vy += (iy * spd - p.vy) * ak;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    collectSolids();
    for (const o of G.solids) {
      if (o.tier < p.stage) continue;
      const ox = p.x - o.x,
        oy = p.y - o.cy2,
        rr = o.cr + 12 * G.S,
        d2 = ox * ox + oy * oy;
      if (d2 < rr * rr) {
        const dd = Math.sqrt(d2) || 1;
        p.x = o.x + (ox / dd) * rr;
        p.y = o.cy2 + (oy / dd) * rr;
      }
    }
    const sr = Math.min(1.2, Math.hypot(p.vx, p.vy) / spd),
      ca = Math.cos(p.aim);
    // 8방향: 움직이면 가는 쪽을, 멈춰 있거나 숨결을 뿜을 때는 겨누는 쪽을 본다
    {
      const attacking = G.cd.breathOn > 0 || p.charge > 0,
        moving = sr > 0.18;
      let a = null;
      if (attacking) a = p.aim;
      else if (moving) a = Math.atan2(p.vy, p.vx);
      else a = p.aim;
      p.octT = (p.octT || 0) + dt;
      if (a !== null && p.octT > 0.1 + 0.06 * p.stage && Math.abs(angDiff(a, (p.oct * Math.PI) / 4)) > 0.55 + 0.05 * p.stage) {
        p.oct = ((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8;
        p.octT = 0;
      }
      {
        const nc = [2, 1, 0, 1, 2, 3, 4, 3][p.oct],
          nf = [1, 1, 1, -1, -1, -1, 1, 1][p.oct];
        if (p.col !== undefined && (nc !== p.col || nf !== p.face)) {
          p.colPrev = p.col;
          p.facePrev = p.face;
          p.colT = 0.15;
        }
        p.col = nc;
        p.face = nf;
      }
    }
    p.colT = Math.max(0, (p.colT || 0) - dt);
    p.sr = sr;
    anStep(dt, sr, Math.hypot(ix, iy), ix); /* v27: 방향 바뀜 흐려 넘기기, 몸 물결 세기 */

    if (G.trail) {
      for (const q of G.trail) q.t -= dt;
      while (G.trail.length && G.trail[0].t <= 0) G.trail.shift();
    } /* v27: 지나간 자리 옅은 먹 자국 (봇 시험에서는 끔: 그리기만이라 균형 영향 없음) */
    const heavy = 1 / (1 + 0.3 * p.stage);
    p.tilt +=
      ((p.col === 2
        ? clamp(p.vy / spd, -1, 1) * 0.14
        : p.col === 0 || p.col === 4
          ? clamp(p.vx / spd, -1, 1) * 0.09
          : clamp(p.vy / spd, -1, 1) * 0.06) *
        heavy -
        p.tilt) *
      Math.min(1, dt * (7 - p.stage));
    p.frame += (dt * (7 + 6 * sr)) / (1 + 0.2 * p.stage);
    p.bob += (dt * 3.2) / (1 + 0.15 * p.stage);
    p.inv -= dt;
    p.hurt -= dt;
    p.lunge = Math.max(0, p.lunge - dt * 5);
    p.kick = Math.max(0, p.kick - dt * 6);
    p.spin = Math.max(0, p.spin - dt);
    p.charge = Math.max(0, p.charge - dt);
    G.cam.x += (p.x + p.vx * 0.22 - G.cam.x) * Math.min(1, dt * 5);
    G.cam.y += (p.y + p.vy * 0.22 - G.cam.y) * Math.min(1, dt * 5);
    if (p.stage > 0 && Math.random() < dt * 9) {
      const c = p.form,
        S = G.S;
      part(
        p.x + rand(-26, 26) * S,
        p.y - rand(14, 66) * S,
        rand(-12, 12) * S,
        rand(-40, -10) * S,
        0.6,
        rand(2.5, 4.5) * S,
        c,
        c === 'water' ? 60 * S : -20 * S
      );
    }
    if (G.stat.regen) p.hp = Math.min(p.maxHp, p.hp + p.maxHp * G.stat.regen * dt);
    {
      const gl = G.year >= KI.gloom.from && G.year < KI.gloom.to;
      if (gl && !G.gloom) G.banner = { text: '그믐밤 — 검은 기운이 깨어난다', t: 3, warn: true };
      G.gloom = gl;
    }
    G.wf = dT() > D.DIFFICULTY.wallT ? Math.max(0.08, 1 - (dT() - D.DIFFICULTY.wallT) / 90) : 1; // 벽: 적이 밀려나기·느려지기·끌려가기를 점점 버틴다
    updateLuck(dt);
    updateSpawns(dt);
    updateSkills(dt);
    updateShots(dt);
    updateEnemies(dt);
    updateFx(dt);
    updateGems(dt);
    G.shake = Math.max(0, G.shake - dt);
    G.flash = Math.max(0, G.flash - dt);
    if (G.banner) {
      G.banner.t -= dt;
      if (G.banner.t <= 0) G.banner = null;
      else if (G.banner.warn && $('story').style.display === 'block') hideStory();
    } // v25: 습격·우두머리 띠가 뜨면 이야기 상자는 접음(겹치지 않게 차례로)
    if (G.over) return onDeath();
    if (checkEvolution()) return;
    if (G.year >= 900 && !G.wantSky && PH67.on) {
      G.wantSky = 1;
      PH67.want(skyPickDragon().id);
    } // v67: 1000년에 될 용의 그림 파일을 미리 받아 둠
    if (G.year >= 1000 && !G.endless && !gateShut()) {
      if (ENDL) endlessStart();
      else {
        skyAscend();
        return;
      }
    }
    if (G.endless) endlessTick(dt); /* X1: 무한 모드면 1000년에 저장만 하고 그대로 이어 감 (?noendless = 옛 흐름) */
    if (G.meetPending) {
      G.meetPending = false;
      return openMeet();
    }
    if (G.pendingLv > 0) {
      if (dbg.bot) {
        botTake(upgradeChoices());
        G.pendingLv--;
        G.chest = false;
      } else openLevelUp();
    }
  }

  // ---------- 그리기 ----------
  // v23: PC·가로 화면 = 세로 상자(CSS #appBox, 가로/세로 > 0.75 일 때) 안에 논리 390 폭으로 그리고 키운다 → 보이는 땅·캐릭터·UI 비율이 휴대폰 390×780 과 같음. 휴대폰 세로는 전과 똑같다(BOXK = 1)
  let BOXK = 1,
    BOXED = false;
  const BOXQ = window.matchMedia('(min-aspect-ratio: 751/1000)');
  function layoutBox() {
    const a1 = $('app1'),
      box = $('appBox');
    BOXED = BOXQ.matches;
    if (BOXED) {
      const r = box.getBoundingClientRect();
      BOXK = r.width / 390;
      Object.assign(a1.style, { width: '390px', height: r.height / BOXK + 'px', transform: `scale(${BOXK})` });
    } else {
      BOXK = 1;
      Object.assign(a1.style, { width: '', height: '', transform: '' });
    }
    return BOXED ? [390, a1.offsetHeight] : [window.innerWidth, window.innerHeight];
  }
  const toApp = (e) => {
    if (!BOXED) return [e.clientX, e.clientY];
    const r = $('app1').getBoundingClientRect();
    return [(e.clientX - r.left) / BOXK, (e.clientY - r.top) / BOXK];
  };
  function resize() {
    [W, H] = layoutBox();
    DPR =
      Math.min(2 * Math.max(1, BOXK), (window.devicePixelRatio || 1) * BOXK, Math.sqrt(1.6e6 / Math.max(1, W * H * BOXK * BOXK)) * BOXK) *
      QS;
    cv.width = Math.round(W * DPR);
    cv.height = Math.round(H * DPR);
    zoomBase = clamp(Math.min(W, H) / 640, 0.5, 1.5) * 0.84;
  }
  function cellDraw(ref, x, y, size, flip, rot, alpha, tint) {
    const img = tint ? tintOf(ref[0], tint, tint) : A[ref[0]],
      cell = SHEETS[ref[0]][1],
      cols = img.width / cell,
      i = ref[1],
      sx = (i % cols) * cell,
      sy = ((i / cols) | 0) * cell;
    ctx.save();
    ctx.translate(x, y);
    if (rot) ctx.rotate(rot);
    if (flip) ctx.scale(-1, 1);
    if (alpha !== undefined) ctx.globalAlpha = alpha;
    ctx.drawImage(img, sx, sy, cell, cell, -size / 2, -size / 2, size, size);
    ctx.restore();
  }
  // v22: 부드러운 먹 웅덩이. 한 번 구운 판(가운데 진함→가장자리 0, 가장자리 조금 울퉁불퉁)을 색마다 보관해 늘여 그린다. 실행 중 filter 없음
  const BLOB = {};
  function blobImg(col) {
    if (BLOB[col]) return BLOB[col];
    const c = document.createElement('canvas'),
      n = 128;
    c.width = c.height = n;
    const x = c.getContext('2d');
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU,
        r = n * (i ? 0.16 : 0.34),
        d = i ? n * 0.2 : 0,
        cx = n / 2 + Math.cos(a) * d,
        cy = n / 2 + Math.sin(a) * d,
        g = x.createRadialGradient(cx, cy, 0, cx, cy, i ? r * (1 + 0.25 * Math.sin(i * 2.7)) : n * 0.5);
      g.addColorStop(0, col);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      x.globalAlpha = i ? 0.35 : 0.85;
      x.fillStyle = g;
      x.fillRect(0, 0, n, n);
    }
    return (BLOB[col] = c);
  }
  function blob(x, y, rx, ry, col, a) {
    if (a <= 0.003 || rx <= 0) return;
    const o = ctx.globalAlpha;
    ctx.globalAlpha = a;
    ctx.drawImage(blobImg(col), x - rx, y - ry, rx * 2, ry * 2);
    ctx.globalAlpha = o;
  }
  function shadow(x, y, rx, a = 0.22) {
    ctx.fillStyle = `rgba(40,34,28,${a})`;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, rx * 0.42, 0, 0, TAU);
    ctx.fill();
  }
  function hash2(x, y, s = 0) {
    let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0;
    h = (h ^ (h >> 13)) * 1274126177;
    return ((h ^ (h >> 16)) >>> 0) / 4294967296;
  }
  function drawWorld() {
    const p = G.p,
      zoom = zoomBase * G.zoomRel,
      S = G.S;
    let cx = G.cam.x,
      cy = G.cam.y;
    if (G.shake > 0) {
      cx += rand(-1, 1) * G.shake * 14 * S;
      cy += rand(-1, 1) * G.shake * 14 * S;
    }
    const left = cx - VW / 2,
      top = cy - VH / 2;
    ctx.setTransform(DPR * zoom, 0, 0, DPR * zoom, 0, 0);
    ctx.save();
    ctx.translate(-left, -top);
    if (G.sky) return skyWorld(left, top); // v31 하늘 판: 구름 바닥, 지형 없음
    const ps = Math.pow(S, 0.62);
    if (groundPat.setTransform) groundPat.setTransform(new DOMMatrix().scale(ps * 0.6));
    ctx.fillStyle = groundPat;
    ctx.fillRect(left, top, VW, VH);
    {
      const tn = STAGE_TINT[G.p.stage];
      if (tn) {
        ctx.fillStyle = tn;
        if (P74()) ctx.globalAlpha = K74[G.p.stage].tint; // v74a: 4탄 누런·5탄 푸른 덧칠은 남기되 새 먹 그림과 탁하게 겹치지 않게
        ctx.fillRect(left, top, VW, VH);
        ctx.globalAlpha = 1;
      }
    }
    PFM('?');
    const SK = dbg.skip || {};
    if (!SK.ground) drawGround(left, top, S);
    if (!SK.wash) drawWash(left, top, S); /* v25: dbg.skip = 구간 끄고 재기(시험용) */
    PFM('ground');
    // 지형: 큰 것부터 그린다. 이무기보다 두 단계 넘게 작은 것은 그리지 않는다.
    const stg = p.stage,
      tall = [];
    for (let ti = D.DECOR.length - 1; ti >= 0; ti--) {
      const dc = D.DECOR[ti];
      if (dc.tier !== stg || SK.deco) continue;
      const C = dc.cell,
        m = C * 0.9,
        mb = C * 1.7; /* v27b: 키 큰 구조물(칸의 최대 1.65배)이 화면 가장자리에서 통째로 생기거나 사라지던 것 고침 — 전: 0.6칸 */ // 알 단계처럼: 지금 단계와 한 단계 위 지형만
      for (let gy = Math.floor((top - m) / C); gy <= Math.floor((top + VH + mb) / C); gy++)
        for (let gx = Math.floor((left - m) / C); gx <= Math.floor((left + VW + m) / C); gx++) {
          for (const o of decoAt(ti, gx, gy)) {
            {
              const na = nearMarkA(o);
              if (na <= 0) continue;
              if (na < 1) {
                drawDeco(o, na);
                continue;
              }
            }
            if (!o.solid) drawDeco(o, 1);
            else if (o.tier < stg) drawTall(o, true);
            else tall.push(o);
          }
        }
    }
    if (G.marks)
      for (const mk of G.marks)
        if (mk.st === stg) {
          const f = mkFade(mk);
          if (f > 0) for (const c of plMarkComp(mk)) drawDeco(c, f);
        } // 기운 터 둘레 소품
    PFM('deco');
    inkFrameTrees(left, top, S);
    if (F73) drawVig73(); // v73: 가장자리 먹 농담(효과 약하게에서도)
    PFM('frameTrees');
    for (const q of G.decals) blob(q.x, q.y, q.r * 0.75, q.r * 0.5, '#3a2a1e', 0.2 * Math.min(1, q.t / 2));
    {
      const C = 1300 * S,
        dx = G.t * 26 * S;
      for (let gy = Math.floor((top - C) / C); gy <= Math.floor((top + VH + C) / C); gy++)
        for (let gx = Math.floor((left - dx - C) / C); gx <= Math.floor((left - dx + VW + C) / C); gx++) {
          if (hash2(gx, gy, 77) > 0.5) continue;
          const w = (700 + hash2(gx, gy, 78) * 500) * S;
          ctx.globalAlpha = 0.04;
          ctx.drawImage(
            GLOW.shade,
            gx * C + dx + hash2(gx, gy, 79) * C * 0.6 - w / 2,
            gy * C + hash2(gx, gy, 80) * C * 0.6 - w * 0.3,
            w,
            w * 0.6
          );
        }
      ctx.globalAlpha = 1;
    }
    for (const z of G.zones) {
      const k = 1 - z.t / z.d;
      if (z.line) {
        ctx.save();
        ctx.translate(z.x, z.y);
        ctx.rotate(Math.atan2(z.line[1], z.line[0]));
        ctx.fillStyle = `rgba(230,40,40,${0.18 + 0.25 * k})`;
        ctx.fillRect(0, -z.line[3] / 2, z.line[2], z.line[3]);
        ctx.restore();
      } else {
        ctx.fillStyle = 'rgba(230,40,40,0.16)';
        ctx.beginPath();
        ctx.ellipse(z.x, z.y, z.r, z.r * 0.8, 0, 0, TAU);
        ctx.fill();
        ctx.fillStyle = 'rgba(230,40,40,0.3)';
        ctx.beginPath();
        ctx.ellipse(z.x, z.y, z.r * k, z.r * 0.8 * k, 0, 0, TAU);
        ctx.fill();
      }
    }
    if (G.fieldR) {
      EFA = effA();
      if (p1ink() && A.p1elec) drawField60(p);
      else drawField(p, 1, 0.13);
    } /* v44b: 도는 전기 구슬 → 흐르는 번개 갈래 */
    G.VS = 1;
    EFA = effA();
    for (const f of G.fx)
      if (f.k === 'whirl' && p1wet()) drawWhirl61(f);
      else if (f.k === 'whirl') fxd('f3', 0, anim(9), f.x, f.y, f.r * 2.3, 0, Math.min(1, f.t * 2) * 0.92 * LQ(f.t, 0.55), 0.5, 0.5, 0.8);
    PFM('decal·shade·zone·whirl');
    if (G.rift) drawRift(G.rift);
    const list = (dbg.skip && dbg.skip.en ? [] : G.enemies).filter(
      (e) => !e.prop && e.x > left - e.size && e.x < left + VW + e.size && e.y > top - e.size * 1.3 && e.y < top + VH + e.size
    );
    list.push(p);
    for (const o of tall) list.push(o);
    for (const o of G.marks || NONE) list.push(o);
    list.sort((a, b) => a.y - b.y);
    const crowd = list.length > 140,
      fr2 = Math.pow(Math.min(VW, VH) * 0.42, 2);
    for (const e of list) {
      if (e === p) continue;
      else if (e.mark) drawMark(e);
      else if (e.sheet) drawTall(e);
      else {
        if (crowd && !e.boss && !e.elite && dist2(e.x, e.y, p.x, p.y) > fr2) {
          ctx.globalAlpha = 0.72;
          drawEnemy(e);
          ctx.globalAlpha = 1;
        } else drawEnemy(e);
      }
    }
    PFM('enemies·tall');
    drawGems(left, top);
    PFM('gems');
    drawCoinFx();
    G.VS = 1;
    EFA = effA();
    if (!SK.fx) drawEffects();
    EFA = 1;
    PFM('effects');
    drawInkHits();
    PFM('inkhits');
    drawPlayer();
    PFM('player');
    if (P1FRONT()) {
      EFA = effA();
      if (!SK.fx) drawFront();
      EFA = 1;
    }
    drawDanger();
    EFA = 1;
    ctx.restore();
  }
  // 우두머리 엽전 비: 보기만 하는 엽전(값은 결과 골드의 우두머리 몫). 시간으로 위치를 셈해서 따로 갱신하지 않는다
  function coinRain(x, y, n) {
    for (let i = 0; i < n; i++) {
      const a = rand(TAU),
        v = rand(120, 320) * G.S;
      G.coinFx.push({
        x,
        y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v * 0.6,
        vz: rand(380, 620) * G.S,
        t0: G.t,
        d: rand(1.0, 1.5),
        r: rand(TAU)
      });
    }
    if (G.coinFx.length > 80) G.coinFx.splice(0, G.coinFx.length - 80);
  }
  function drawCoinFx() {
    if (!G.coinFx.length) return;
    const gs = Math.pow(G.S, 0.9);
    G.coinFx = G.coinFx.filter((c) => G.t - c.t0 < c.d);
    for (const c of G.coinFx) {
      const a = G.t - c.t0,
        k = Math.min(1, a / c.d),
        z = Math.max(0, c.vz * a - 900 * G.S * a * a),
        x = c.x + c.vx * a * (1 - k * 0.4),
        y = c.y + c.vy * a * (1 - k * 0.4) - z;
      cellDraw(['items', IT.coin], x, y, 26 * gs, false, c.r + a * 6, 1 - Math.max(0, k - 0.7) / 0.3);
    }
  }
  // 줍는 것 (v19: 적·지형 위로 올림)
  function drawGems(left, top) {
    EFA = 1;
    for (const g of G.gems) {
      if (g.x < left - 80 || g.x > left + VW + 80 || g.y < top - 80 || g.y > top + VH + 80) continue;
      const gs = Math.pow(G.S, 0.9);
      const s =
        (g.kind === 'gem'
          ? g.big
            ? 46
            : g.it === IT.gemR
              ? 30
              : g.it === IT.gemG
                ? 25
                : 21
          : g.kind === 'ki'
            ? 30
            : g.kind === 'chest'
              ? 62
              : 38) *
        gs *
        1.3; // 줍는 것: 그림만 1.3배 (줍는 거리는 그대로) if (g.kind !== 'gem') shadow(g.x, g.y + s * 0.4, s * 0.4);
      if (g.z > 0) shadow(g.x, g.y + s * 0.3, s * 0.3, 0.15);
      {
        const gy = g.y - (g.z || 0) * gs + (g.kind === 'gem' ? 0 : Math.sin(G.t * 4) * 3 * gs);
        if (!LOWFX) cellDraw(['items', g.it], g.x, gy, s * 1.32, false, 0, 0.95, '#f8f1e2');
        cellDraw(['items', g.it], g.x, gy, s);
      }
      if (g.kind === 'ki') {
        const kx = g.x,
          ky = g.y - (g.z || 0) * gs;
        cellDraw(['items', g.it], kx, ky, s, false, 0, 0.75, ELC[g.el]);
        ctx.strokeStyle = ELC[g.el];
        ctx.lineWidth = 2.5 * gs;
        ctx.beginPath();
        ctx.arc(kx, ky, s * (0.55 + 0.08 * Math.sin(G.t * 5)), 0, TAU);
        ctx.stroke();
      }
    }
  }
  // ---------- 수묵 세상 (v19) ----------
  let ESC = 0;
  const ESCS = [1.3, 1.3, 1.2, 1.2, 1.2],
    escOf = () => ESC || ESCS[G.p.stage];
  const HOME_BG = 'home_bg_v25.webp'; // v52b: 홈 배경 수묵판   // 홈 배경: 그림 세션의 병풍 홈 그림이 나오면 assets/home_bg.jpg 하나만 바꿔 끼운다 (그림 세션 H3 최종판)   // 잡귀 그림 크기 (판정은 그대로)
  const STAGE_TINT = [null, null, null, 'rgba(190,150,96,0.08)', 'rgba(120,150,180,0.05)']; // v28: 3 가뭄 든 들녘 누런 흙빛 0.08, 4 비구름 영산 옅은 푸른 안개
  const inkSheet = () => A[D.DECOR[G.p.stage].sheet];
  // ---------- v73 필드 수묵 (그림만, F73) ----------
  // 종이: 바닥 타일을 한 번 구워 결 대비를 키우고(제곱) 채도를 낮추고 밝기를 되올린 뒤, 좌표 해시로 펄프 얼룩·섬유·티끌을 얹는다(가장자리를 넘는 것은 반대편에도 그려 이음새 없음)
  // 가장자리 농담: 화면 크기마다 한 번 구움. 1탄 지형은 2단계 새 시트(ink0b, 먹 한 빛)라 초록 빼기 굽기는 쓰지 않음
  const P73 = () => F73 && G.p.stage === 0;
  const P74 = () => F73 && (G.p.stage === 0 || F74),
    B74 = new Set(['ink1', 'ink2', 'ink3', 'ink4', 'ink3x']),
    PC74 = { 'ink2:1': 0.62, 'ink3:2': 1.4, 'ink3x:0': 1.4 }, // v74a: 칸만 세기 배율(배추밭은 진해 옅게, v74a-2 갈라진 땅 두 칸은 금만 있는 그림이라 1.4배 = 세기 1)
    K74 = [
      { blot: 0.26, bA: [0.12, 0.12], bw: 0.95, gr: 0.8, gi: 0.6, grA: [0.7, 0.3], tree: [0.04, 0.03], clump: [0.1, 0.08], pa: PA73, ft: FT73, tint: 1 }, // 1탄 = v73a 그대로
      { blot: 0.2, bA: [0.08, 0.08], bw: 0.95, gr: 0.5, gi: 0.6, grA: [0.5, 0.3], tree: [0.03, 0.03], clump: [0.08, 0.06], pa: 0.8, ft: 0.6, tint: 1 }, // 2탄 범의 숲: 원래 먹이 많아 덜
      { blot: 0.24, bA: [0.1, 0.1], bw: 0.95, gr: 0.6, gi: 0.6, grA: [0.6, 0.3], tree: [0.04, 0.03], clump: [0.1, 0.06], pa: 0.8, ft: 0.65, tint: 1 }, // 3탄 산골 마을
      { blot: 0.3, bA: [0.1, 0.1], bw: 0.95, gr: 0.75, gi: 0.6, grA: [0.6, 0.3], tree: [0.04, 0.03], clump: [0.1, 0.08], pa: 0.72, ft: 0.7, tint: 0.6 }, // 4탄 가뭄 든 들녘: 비어 있어 더
      { blot: 0.2, bA: [0.08, 0.08], bw: 0.95, gr: 0.35, gi: 0.75, grA: [0.4, 0.2], tree: [0.03, 0.03], clump: [0.08, 0.06], pa: 0.8, ft: 0.8, tint: 0.6 } // 5탄 비구름 영산: 풀 획·먹 점 적게(큰 먹 점은 얼룩처럼 보임)
    ];
  function wrap73(n, m, px, py, r, f) {
    for (const ox of [-n, 0, n])
      for (const oy of [-m, 0, m]) if (px + ox > -r && px + ox < n + r && py + oy > -r && py + oy < m + r) f(px + ox, py + oy);
  }
  function paper73(img) {
    const n = img.width,
      m = img.height,
      c = document.createElement('canvas'),
      h = (i, s) => phash(i, 7301, s);
    c.width = n;
    c.height = m;
    const x = c.getContext('2d');
    x.drawImage(img, 0, 0);
    x.globalCompositeOperation = 'multiply';
    x.drawImage(img, 0, 0);
    x.globalCompositeOperation = 'saturation';
    x.globalAlpha = SAT73;
    x.fillStyle = '#808080';
    x.fillRect(0, 0, n, m);
    x.globalCompositeOperation = 'screen';
    x.globalAlpha = 0.5;
    x.fillStyle = '#fff';
    x.fillRect(0, 0, n, m);
    x.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 46; i++) {
      const r = 50 + h(i, 1) * 130,
        dark = h(i, 4) < 0.6;
      wrap73(n, m, h(i, 2) * n, h(i, 3) * m, r, (px, py) => {
        const g = x.createRadialGradient(px, py, 0, px, py, r);
        g.addColorStop(0, dark ? 'rgba(96,84,70,0.10)' : 'rgba(255,252,244,0.16)');
        g.addColorStop(1, 'rgba(96,84,70,0)');
        x.globalAlpha = 1;
        x.fillStyle = g;
        x.fillRect(px - r, py - r, r * 2, r * 2);
      });
    }
    x.lineCap = 'round';
    for (let i = 0; i < 1300; i++) {
      const L = 18 + h(i, 11) * 60,
        a = h(i, 12) * 6.283,
        bend = (h(i, 13) - 0.5) * L * 0.5,
        dark = h(i, 14) < 0.55;
      x.strokeStyle = dark ? 'rgb(84,72,58)' : 'rgb(255,253,246)';
      x.globalAlpha = dark ? 0.06 + h(i, 15) * 0.08 : 0.1 + h(i, 15) * 0.12;
      x.lineWidth = 0.8 + h(i, 16) * 1.0;
      wrap73(n, m, h(i, 17) * n, h(i, 18) * m, L, (px, py) => {
        const dx = Math.cos(a) * L * 0.5,
          dy = Math.sin(a) * L * 0.5;
        x.beginPath();
        x.moveTo(px - dx, py - dy);
        x.quadraticCurveTo(px - dy * bend / L, py + dx * bend / L, px + dx, py + dy);
        x.stroke();
      });
    }
    x.fillStyle = 'rgb(70,60,50)';
    for (let i = 0; i < 2600; i++) {
      const r = 0.7 + h(i, 21) * 1.8;
      x.globalAlpha = 0.08 + h(i, 22) * 0.2;
      wrap73(n, m, h(i, 23) * n, h(i, 24) * m, r, (px, py) => {
        x.beginPath();
        x.arc(px, py, r, 0, TAU);
        x.fill();
      });
    }
    x.globalAlpha = 1;
    return c;
  }
  const FV73 = 0.16, // v73a 재작업: 칸 위·아래 끝도 흐림(전에는 양옆만) — 곧게 잘린 가로 끝 없앰
    SOFT73 = new Map();
  function soft73(img, nx, ny, fh, fv, b0 = 0, b1 = 0) {
    // 칸(nx×ny)마다 네 변을 destination-out 그라데이션으로 흐리고 먹빛을 무채로 바꾼 사본(한 번 구움, getImageData 안 씀)
    const key = [nx, ny, fh, fv, b0, b1].join();
    let e = SOFT73.get(img);
    if (e && e[key]) return e[key];
    const c = document.createElement('canvas'),
      n = img.width,
      m = img.height,
      cw = n / nx,
      ch = m / ny,
      f = cw * fh,
      g2 = ch * fv;
    c.width = n;
    c.height = m;
    const x = c.getContext('2d');
    x.fillStyle = 'rgb(52,52,52)';
    x.fillRect(0, 0, n, m);
    x.globalCompositeOperation = 'luminosity';
    x.drawImage(img, 0, 0);
    x.globalCompositeOperation = 'destination-in';
    x.drawImage(img, 0, 0);
    x.globalCompositeOperation = 'destination-out';
    const band = (x0, y0, x1, y1) => {
      const g = x.createLinearGradient(x0, y0, x1, y1);
      g.addColorStop(0, 'rgba(0,0,0,1)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = g;
      if (y0 === y1) x.fillRect(Math.min(x0, x1), 0, Math.abs(x1 - x0), m);
      else x.fillRect(0, Math.min(y0, y1), n, Math.abs(y1 - y0));
    };
    for (let k = 0; k < nx; k++) if (f > 0) band(k * cw, 0, k * cw + f, 0), band((k + 1) * cw, 0, (k + 1) * cw - f, 0);
    for (let k = 0; k < ny; k++) if (g2 > 0) band(0, k * ch, 0, k * ch + g2), band(0, (k + 1) * ch, 0, (k + 1) * ch - g2);
    if (b1 > b0)
      for (let k = 0; k < ny; k++) {
        const g = x.createLinearGradient(0, (k + b0) * ch, 0, (k + b1) * ch); // 칸 안 밑동(곧은 땅선)을 아래로 갈수록 지움
        g.addColorStop(0, 'rgba(0,0,0,0)');
        g.addColorStop(1, 'rgba(0,0,0,1)');
        x.fillStyle = g;
        x.fillRect(0, (k + b0) * ch, n, (1 - b0) * ch);
      }
    if (!e) SOFT73.set(img, (e = {}));
    return (e[key] = c);
  }
  const gsoft73 = (img) => soft73(img, 4, 2, 0.22, FV73); // 1탄 번짐 칸(gdec 4×2)
  let VIG73 = null;
  function vig73() {
    const w = cv.width,
      hh = cv.height;
    if (VIG73 && VIG73.width === w && VIG73.height === hh) return VIG73;
    const c = VIG73 || document.createElement('canvas'),
      h = (i, s) => phash(i, 7302, s);
    c.width = w;
    c.height = hh;
    const x = c.getContext('2d');
    x.save();
    x.translate(w / 2, hh / 2);
    x.scale(w / 2, hh / 2);
    const g = x.createRadialGradient(0, 0, 0.84, 0, 0, 1.42);
    g.addColorStop(0, 'rgba(46,40,34,0)');
    g.addColorStop(0.28, 'rgba(46,40,34,0.14)');
    g.addColorStop(1, 'rgba(46,40,34,0.3)');
    x.fillStyle = g;
    x.fillRect(-1, -1, 2, 2);
    x.restore();
    const u = Math.min(w, hh);
    for (let i = 0; i < 26; i++) {
      const t = h(i, 1),
        side = (i % 4),
        px = side === 0 ? 0 : side === 1 ? w : t * w,
        py = side === 2 ? 0 : side === 3 ? hh : t * hh,
        r = u * (0.08 + h(i, 2) * 0.09),
        gg = x.createRadialGradient(px, py, 0, px, py, r);
      gg.addColorStop(0, `rgba(46,40,34,${(0.06 + h(i, 3) * 0.1).toFixed(3)})`);
      gg.addColorStop(1, 'rgba(46,40,34,0)');
      x.fillStyle = gg;
      x.fillRect(px - r, py - r, r * 2, r * 2);
    }
    return (VIG73 = c);
  }
  function drawVig73() {
    const V = vig73(),
      w = V.width,
      hh = V.height,
      bx = Math.round(w * 0.22),
      by = Math.round(hh * 0.2);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(V, 0, 0, w, by, 0, 0, w, by);
    ctx.drawImage(V, 0, hh - by, w, by, 0, hh - by, w, by);
    ctx.drawImage(V, 0, by, bx, hh - 2 * by, 0, by, bx, hh - 2 * by);
    ctx.drawImage(V, w - bx, by, bx, hh - 2 * by, w - bx, by, bx, hh - 2 * by);
    ctx.restore();
  }
  const INK_TREES = [
    [
      ['ink0', 4],
      ['ink0', 5]
    ],
    [
      ['ink1', 4],
      ['ink1', 5]
    ],
    [
      ['ink1', 4],
      ['ink1', 5]
    ],
    [
      ['ink3', 5],
      ['ink3', 5]
    ],
    [
      ['ink4', 7],
      ['ink4', 7],
      ['ink1', 7]
    ]
  ]; // 0 버들 1~2 소나무 3 말라 죽은 나무(v28) 4 봉우리 소나무
  const inkTree = (h) => {
    const L = INK_TREES[G.p.stage],
      t = L[(h * L.length) | 0];
    return [A[t[0]], t[1]];
  };
  // 옅은 먹 층 (충돌 없음): (가) 먼 바위·소나무 (나) 안개 띠 (다) 풀 무더기. 화면보다 조금 큰 판에 미리 그려 두고, 카메라가 판을 벗어나거나 크기가 바뀔 때만 다시 그린다
  let WASH = null;
  function washPaint(x, x0, y0, w, h, S) {
    const W73 = P74(),
      K = K74[G.p.stage],
      img = inkSheet(),
      I = W73 ? gsoft73(A.gdec) : A.gdec, // v73a 재작업: 1탄 안개 번짐도 네 변을 흐린 무채 사본(가로로 늘려 그려 위·아래 곧은 끝이 보였음)
      c = 384,
      gx0 = (B) => Math.floor(x0 / B) - 1,
      gx1 = (B) => Math.floor((x0 + w) / B) + 1,
      gy0 = (B) => Math.floor(y0 / B) - 1,
      gy1 = (B) => Math.floor((y0 + h) / B) + 1;
    let B = 900 * S;
    for (let gy = gy0(B); gy <= gy1(B); gy++)
      for (let gx = gx0(B); gx <= gx1(B); gx++) {
        if (hash2(gx, gy, 801) > 0.6) continue;
        const [im2, idx] = inkTree(hash2(gx, gy, 802)),
          k = ((900 + hash2(gx, gy, 803) * 700) * S) / 374,
          px = (gx + hash2(gx, gy, 804)) * B,
          py = (gy + hash2(gx, gy, 805)) * B;
        x.globalAlpha = W73 ? K.tree[0] + hash2(gx, gy, 806) * K.tree[1] : 0.05 + hash2(gx, gy, 806) * 0.04; // v73 1탄: 먼 버들은 옅게(여백)
        x.save();
        x.translate(px, py);
        if (hash2(gx, gy, 807) > 0.5) x.scale(-1, 1);
        x.drawImage(W73 ? soft73(im2, 4, 2, 0.1, 0.25) : im2, (idx % 4) * c, c, c, c, (-c * k) / 2, -c * k, c * k, c * k); // v73a 재작업: 먼 버들·바위는 크게 늘려 그려 밑동의 곧은 땅선이 가로 끝으로 보였음 → 네 변 흐린 사본
        x.restore();
      }
    const cw = I.width / 4,
      ch = I.height / 2;
    B = 760 * S;
    for (let gy = gy0(B); gy <= gy1(B); gy++)
      for (let gx = gx0(B) - 1; gx <= gx1(B); gx++) {
        if (hash2(gx, gy, 811) > 0.45) continue;
        const i = [1, 2, 3, 5][(hash2(gx, gy, 812) * 4) | 0],
          ww = B * (1.6 + hash2(gx, gy, 813) * 1.2);
        x.globalAlpha = 0.06 + hash2(gx, gy, 814) * 0.05;
        x.drawImage(
          I,
          (i % 4) * cw,
          ((i / 4) | 0) * ch,
          cw,
          ch,
          (gx + hash2(gx, gy, 815)) * B - ww / 2,
          (gy + hash2(gx, gy, 816)) * B - ww * 0.25,
          ww,
          ww * 0.5
        );
      }
    B = 300 * S;
    for (let gy = gy0(B); gy <= gy1(B); gy++)
      for (let gx = gx0(B); gx <= gx1(B); gx++) {
        if (hash2(gx, gy, 821) > 0.4) continue;
        const idx = (hash2(gx, gy, 822) * 4) | 0,
          k = ((170 + hash2(gx, gy, 823) * 150) * S) / 374,
          px = (gx + hash2(gx, gy, 824)) * B,
          py = (gy + hash2(gx, gy, 825)) * B;
        x.globalAlpha = W73 ? K.clump[0] + hash2(gx, gy, 826) * K.clump[1] : 0.28 + hash2(gx, gy, 826) * 0.2; // v73 1탄: 바랜 복사본처럼 보이던 풀 무더기 낮춤
        x.drawImage(W73 ? soft73(img, 4, 2, 0, 0, 0.55, 0.85) : img, idx * c, 0, c, c, px - (c * k) / 2, py - c * k * 0.8, c * k, c * k); // v73a 재작업: 옅은 풀 무더기는 밑동 땅선이 곧은 가로 끝으로 보였음 → 밑동을 아래로 흐린 사본
      }
    x.globalAlpha = 1;
  }
  function drawWash(left, top, S) {
    if (LOWA <= 0 || !(VW > 0 && VH > 0)) return;
    /* 첫 갱신 전(화면 크기 모름)은 건너뜀 */ const st = G.p.stage,
      q = DPR * zoomBase * G.zoomRel * 0.7;
    const W0 = WASH,
      ok =
        W0 &&
        W0.st === st &&
        Math.abs(W0.S - S) < S * 0.01 &&
        Math.abs(W0.q - q) < q * 0.05 &&
        left >= W0.x0 &&
        top >= W0.y0 &&
        left + VW <= W0.x0 + W0.w &&
        top + VH <= W0.y0 + W0.h;
    if (!ok) {
      const m = Math.max(VW, VH) * 0.3,
        w = VW + 2 * m,
        h = VH + 2 * m,
        c = (W0 && W0.c) || document.createElement('canvas');
      c.width = Math.ceil(w * q);
      c.height = Math.ceil(h * q);
      const x = c.getContext('2d');
      x.setTransform(q, 0, 0, q, -(left - m) * q, -(top - m) * q);
      washPaint(x, left - m, top - m, w, h, S);
      WASH = { c, st, S, q, x0: left - m, y0: top - m, w, h };
      G.washN = (G.washN || 0) + 1;
    }
    if (WASH.c.width && WASH.c.height) {
      if (LOWA < 1) ctx.globalAlpha = LOWA;
      ctx.drawImage(WASH.c, WASH.x0, WASH.y0, WASH.w, WASH.h);
      ctx.globalAlpha = 1;
    }
  }
  // 화면 양옆 16% 안에만 큰 나무를 겹쳐 그림의 틀을 만든다 (충돌 없음, 가운데는 비움)
  function inkFrameTrees(left, top, S) {
    if (LOWA <= 0) return;
    const zT = zoomBase * D.STAGES[G.p.stage].zoom,
      VWt = W / zT,
      VHt = H / zT; /* v27b: 칸·크기는 그 단계의 목표 배율로 — 성장 뒤 카메라가 멀어지는 몇 초 동안 나무가 바뀌며 깜박이던 것 고침 */
    const st4 = G.p.stage === 4,
      B = VHt * (st4 ? 0.3 : 0.34),
      c = 384,
      L = INK_TREES[G.p.stage]; // 4단계: 옅은 바위 봉우리라 빈틈 없이·조금 크게
    const BX = VWt * 0.22; // v22: 가로 칸도 세상 좌표 → 옆으로 움직이면 나무가 땅과 함께 흘러간다(전엔 화면에 붙어 따라왔음)
    for (let gy = Math.floor(top / B) - 1; gy <= Math.floor((top + VH) / B) + 2; gy++)
      for (let gx = Math.floor((left - VW * 0.6) / BX); gx <= Math.floor((left + VW * 1.6) / BX); gx++) {
        const h = (q) => phash(gy * 31 + gx, gx * 7 + 3, 700 + q);
        if (h(1) > (st4 ? 0.75 : 0.62)) continue;
        const t = L[(h(2) * L.length) | 0],
          img = A[t[0]],
          m = DECO[t[0]][t[1]],
          sz = VWt * ((st4 ? 0.78 : 0.62) + 0.3 * h(3)),
          k = sz / 374,
          vis = m[0] * k,
          x = (gx + h(4)) * BX,
          y = (gy + h(5)) * B;
        const side = x > left + VW / 2 ? 1 : 0,
          inner = side ? (left + VW - (x - vis / 2)) / VW : (x + vis / 2 - left) / VW,
          a = Math.max(0, Math.min(1, (0.25 - inner) / 0.03)); // 안쪽 끝이 화면 18% 안이면 진하게, 25%에서 사라짐(짧게 흐려 반투명 나무가 오래 남지 않게)
        if (a <= 0.01 || x + vis / 2 < left - 4 || x - vis / 2 > left + VW + 4) continue;
        ctx.save();
        ctx.translate(x, y);
        if (side) ctx.scale(-1, 1);
        ctx.globalAlpha = (P74() ? K74[G.p.stage].ft : st4 ? 1 : 0.9) * a * LOWA; // v74a: 틀 나무 세기 탄마다
        ctx.drawImage(img, (t[1] % 4) * c, c, c, c, (-c * k) / 2, -(c - 5) * k, c * k, c * k);
        ctx.restore();
      }
    ctx.globalAlpha = 1;
  }
  // 먹 강조 (나): 세기는 먹으로, 종류는 옅은 속성 색 띠로. 0~0.06초 커지고 0.12초부터 옅어져 0.25초에 끝. 이무기 몸 위는 덮지 않는다(이무기보다 먼저 그림)
  const INKCOL = { fire: '#e8582a', water: '#2f6fc0', elec: '#d9a514', wind: '#2f9a78', dark: '#7a4cc0', ink: '#2b2620', star: S54.jade ? '#6fb3a0' : S54.on ? '#2a2e3c' : '#2a5298' },
    INKTINT = {};
  let INKHITS = [],
    inkLast = 0;
  function inkHit(x, y, el, big) {
    const now = performance.now();
    if (!big && now - inkLast < 300) return;
    inkLast = now;
    INKHITS.push({ x, y, el: STARV() ? 'star' : INKCOL[el] ? el : 'fire', big: !!big, t0: now, r: big ? 230 : 120 });
    if (INKHITS.length > 3) INKHITS.shift();
  }
  // v64 관문 표시: 년수 바로 아래에 붓으로 그은 먹 띠와 짧은 글
  function drawGate(x, y) {
    const n = gateName(),
      s = `${n}${jong(n) ? '을' : '를'} 물리쳐야 한다`,
      q = Math.min(1, G.gate.t / 0.35);
    ctx.save();
    ctx.font = `15px ${FONT}`;
    const w = ctx.measureText(s).width + 34,
      h = 22;
    ctx.globalAlpha = 0.9 * q;
    ctx.fillStyle = '#1d1a18';
    ctx.beginPath(); // 왼쪽은 눌러 시작하고 오른쪽은 갈라지며 빠지는 한 획
    ctx.moveTo(x - w / 2, y + h * 0.42);
    ctx.quadraticCurveTo(x - w / 2 + 5, y - 1, x - w / 2 + 20, y + 1.5);
    ctx.quadraticCurveTo(x, y - 1.5, x + w / 2 - 12, y + 2);
    ctx.lineTo(x + w / 2 + 9, y + 4);
    ctx.lineTo(x + w / 2 - 3, y + 7);
    ctx.lineTo(x + w / 2 + 14, y + 11);
    ctx.lineTo(x + w / 2 - 2, y + 14);
    ctx.lineTo(x + w / 2 + 6, y + 18);
    ctx.quadraticCurveTo(x, y + h + 1.5, x - w / 2 + 14, y + h - 1);
    ctx.quadraticCurveTo(x - w / 2 + 1, y + h - 3, x - w / 2, y + h * 0.42);
    ctx.fill();
    ctx.fillStyle = `rgba(176,64,44,${0.75 + 0.25 * Math.sin(G.gate.t * 4)})`; // 왼쪽 붉은 점 하나
    ctx.beginPath();
    ctx.arc(x - w / 2 + 12, y + h / 2, 3, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = q;
    ctx.fillStyle = '#f4ecd8';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(s, x + 5, y + h / 2 + 1);
    if (CAP65) {
      // v65: 멈춘 동안 남은 카드 = 먹점 셋(쓴 것은 빈 고리). 다 쓰면 안내 글
      const N = D.GROW.cards,
        left = Math.max(0, N - (G.gate.cards || 0)),
        cy = y + h + 13,
        t = left ? '남은 카드' : '나머지 힘은 우두머리를 잡으면 깨어난다';
      ctx.font = `13px ${FONT}`;
      const tw = ctx.measureText(t).width,
        dw = left ? N * 15 + 4 : 0,
        bw = tw + dw + 18;
      ctx.globalAlpha = 0.86 * q;
      ctx.fillStyle = '#f4ecd8';
      rr(x - bw / 2, cy - 10, bw, 20, 5);
      ctx.fill();
      ctx.globalAlpha = q;
      ctx.fillStyle = '#3a2a20';
      ctx.textAlign = 'left';
      ctx.fillText(t, x - bw / 2 + 9, cy + 1);
      if (left)
        for (let i = 0; i < N; i++) {
          ctx.beginPath();
          ctx.arc(x - bw / 2 + 9 + tw + 12 + i * 15, cy, i < left ? 4.6 : 3.8, 0, TAU);
          if (i < left) ctx.fill();
          else {
            ctx.strokeStyle = 'rgba(58,42,32,.55)';
            ctx.lineWidth = 1.4;
            ctx.stroke();
          }
        }
    }
    if (yFull74() || cFull74() || xFull74()) {
      // v74c: 미뤄 둘 세월·상자가 다 찼으면 남은 카드 알림 밑에 같은 결로 한 줄
      const t = '넘겨 받을 몫이 가득 참 — 우두머리를 잡으세요',
        cy = y + h + (CAP65 ? 37 : 13);
      ctx.font = `13px ${FONT}`;
      const bw = ctx.measureText(t).width + 18;
      ctx.globalAlpha = 0.86 * q;
      ctx.fillStyle = '#f4ecd8';
      rr(x - bw / 2, cy - 10, bw, 20, 5);
      ctx.fill();
      ctx.globalAlpha = q;
      ctx.fillStyle = '#3a2a20';
      ctx.textAlign = 'left';
      ctx.fillText(t, x - bw / 2 + 9, cy + 1);
    }
    ctx.restore();
  }
  function inkTinted(el) {
    return INKTINT[el] || (INKTINT[el] = tinted(A.inkfx, INKCOL[el]));
  }
  function inkCell(img, i, x, y, w, a, rot) {
    const cw = img.width / 4,
      ch = img.height / 2;
    ctx.save();
    ctx.translate(x, y);
    if (rot) ctx.rotate(rot);
    ctx.globalAlpha = a;
    ctx.drawImage(img, (i % 4) * cw, ((i / 4) | 0) * ch, cw, ch, -w / 2, (-w * ch) / cw / 2, w, (w * ch) / cw);
    ctx.restore();
  }
  function drawInkHits() {
    if (!INKHITS.length) return;
    const now = dbg.inkNow || performance.now(),
      S = G.S,
      I = A.inkfx,
      p = G.p;
    INKHITS = INKHITS.filter((h) => now - h.t0 < (h.big ? 450 : 250));
    for (const h of INKHITS) {
      const age = (now - h.t0) / 1000 / (h.big ? 1.8 : 1),
        k = Math.min(1, age / 0.06),
        fade = age < 0.12 ? 1 : Math.max(0, 1 - (age - 0.12) / 0.13),
        R = h.r * S * (0.75 + 0.35 * k),
        T = inkTinted(h.el);
      if (!h.big && p1ink()) {
        // v60 1부: 작게, 광선 같은 가는 줄은 빼고, 속성 색은 가운데 작은 심만(성장 연출의 큰 문양은 아래에서 따로)
        if (ON63) {
          // v63: 먹 터짐은 작고 묽게, 속성 색을 넓게
          inkCell(I, 6, h.x, h.y, R * 1.02, 0.72 * fade);
          inkCell(T, 6, h.x, h.y, R * 0.63, 0.95 * fade);
          continue;
        }
        inkCell(I, 6, h.x, h.y, R * 1.15, 0.85 * fade);
        inkCell(I, 7, h.x + R * 0.24, h.y - R * 0.2, R * 0.75, 0.7 * fade);
        inkCell(T, 6, h.x, h.y, R * 0.5, 0.95 * fade);
        continue;
      }
      if (h.big && ON62 && p1wet()) {
        // v62 1부 성장: 먹 튐(방울) + 붓 고리 + 고리 속 속성 심. 빛살(3번 칸)과 속성 색 바탕은 뺌. 가장 바깥 크기와 시간은 전과 같음
        if (ON63) {
          // v63: 먹 튐은 아주 묽게(검은 덩어리 없음), 먹 고리 위에 속성 색 붓 고리를 얹음 — 나중에 그려야 색이 먹에 안 묻힘
          inkCell(I, 2, h.x, h.y, R * 2.6, 0.36 * fade, 0.5);
          inkCell(I, 4, h.x, h.y, R * 1.9, 0.9 * fade);
          inkCell(T, 4, h.x, h.y, R * 1.3, fade, 0.6);
          continue;
        }
        inkCell(I, 2, h.x, h.y, R * 2.6, 0.7 * fade, 0.5);
        inkCell(T, 4, h.x, h.y, R * 1.36, fade, 0.6);
        inkCell(I, 4, h.x, h.y, R * 1.9, 0.9 * fade);
        continue;
      }
      inkCell(T, 5, h.x, h.y, R * 1.5, 0.45 * fade);
      inkCell(T, 6, h.x, h.y, R * 1.9, 0.4 * fade);
      inkCell(I, 3, h.x, h.y, R * 2.6, 0.22 * fade);
      inkCell(I, h.big ? 4 : 6, h.x, h.y, R * 1.7, (h.big ? 0.55 : 0.85) * fade);
      if (!h.big) inkCell(I, 7, h.x + R * 0.35, h.y - R * 0.3, R * 1.1, 0.7 * fade);
      if (!h.big) {
        const a = Math.atan2(h.y - p.y, h.x - p.x);
        inkCell(I, 0, (p.x + h.x) / 2, (p.y + h.y) / 2, Math.min(Math.hypot(h.x - p.x, h.y - p.y) * 0.8, 190 * S), 0.75 * fade, a - 0.6);
      }
    }
    ctx.globalAlpha = 1;
  }
  // 성장 = 다음 폭으로 넘어감: 성장 시작 때 화면을 한 번 보관해 두었다가, 끝날 때 왼쪽 폭이 접히고 오른쪽 새 폭이 펴진다
  const SNAP = { c: null, ok: false };
  function snapScreen() {
    if (!SNAP.c) SNAP.c = document.createElement('canvas');
    SNAP.c.width = cv.width;
    SNAP.c.height = cv.height;
    SNAP.c.getContext('2d').drawImage(cv, 0, 0);
    SNAP.ok = cv.width > 0;
  }
  function drawTurn() {
    if (!G.turn || !SNAP.ok) return;
    const k0 = 1 - G.turn.t / G.turn.d,
      k = k0 * k0 * (3 - 2 * k0),
      Wd = cv.width,
      Hd = cv.height,
      xs = Wd * (1 - k);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    if (xs > 1) {
      ctx.drawImage(SNAP.c, 0, 0, Wd, Hd, 0, 0, xs, Hd);
      let g = ctx.createLinearGradient(0, 0, xs, 0);
      g.addColorStop(0, 'rgba(40,30,20,0)');
      g.addColorStop(1, `rgba(40,30,20,${0.45 * k})`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, xs, Hd);
    }
    const sw = Math.min(Wd * 0.18, Wd - xs),
      g2 = ctx.createLinearGradient(xs, 0, xs + sw, 0);
    g2.addColorStop(0, `rgba(40,30,20,${0.35 * (1 - k)})`);
    g2.addColorStop(1, 'rgba(40,30,20,0)');
    ctx.fillStyle = g2;
    ctx.fillRect(xs, 0, sw, Hd);
    ctx.strokeStyle = 'rgba(35,30,26,0.75)';
    ctx.lineWidth = Math.max(1.5, Wd / 260);
    ctx.beginPath();
    ctx.moveTo(xs, 0);
    ctx.lineTo(xs, Hd);
    ctx.stroke();
  }
  // 병풍 틀 안2: 먹 테 두 줄 + 왼쪽 접힌 선 그림자 + 오른쪽 접힌 면 + 낙관. 플레이 영역은 줄이지 않는다 (화면 크기마다 한 번 그려 둔다)
  const DECO_CACHE = new Map();
  // 부드러운 값 노이즈(0~1): 지역마다 숲·빈터·마을처럼 성격이 달라지게
  // 구불구불한 길: 단계 크기에 맞춰 가로·세로로 몇 줄 지나간다
  // v23: 길 층 — 폭을 2.6w→0.75w 로 10번 줄이며 옅은 먹을 겹쳐 가장자리가 부드럽게 번지게(곧은 띠·계단 없게), 가운데 옅은 밝은 선 둘
  const ROADL = [
    ...Array.from({ length: 10 }, (_, i) => [2.6 - i * 0.205, `rgba(${70 + i * 6},${64 + i * 6},${58 + i * 6},0.032)`]),
    [0.5, 'rgba(250,244,230,0.08)'],
    [0.3, 'rgba(250,244,230,0.06)']
  ];
  const ROAD = (S) => ({ Lh: 3400 * S, Lv: 4600 * S, A: 420 * S, l: 1100 * S, w: 34 * S });
  function roadY(k, x, R) {
    return (
      (k + 0.5 + (hash2(k, 3, 91) - 0.5) * 0.4) * R.Lh +
      R.A * Math.sin(x / R.l + k * 2.1) +
      R.A * 0.45 * Math.sin(x / (R.l * 0.41) + k * 5.3)
    );
  }
  function roadX(k, y, R) {
    return (
      (k + 0.5 + (hash2(k, 4, 92) - 0.5) * 0.4) * R.Lv +
      R.A * Math.sin(y / R.l + k * 1.7) +
      R.A * 0.45 * Math.sin(y / (R.l * 0.43) + k * 4.1)
    );
  }
  const roadOn = (k, h) => hash2(k, h, 93) < 0.7;
  function roadDist(x, y, R) {
    let d = 1e9;
    for (let k = Math.floor(y / R.Lh) - 1; k <= Math.floor(y / R.Lh) + 1; k++)
      if (roadOn(k, 0)) d = Math.min(d, Math.abs(y - roadY(k, x, R)));
    for (let k = Math.floor(x / R.Lv) - 1; k <= Math.floor(x / R.Lv) + 1; k++)
      if (roadOn(k, 1)) d = Math.min(d, Math.abs(x - roadX(k, y, R)));
    return d;
  }
  function decoAt(ti, gx, gy) {
    const st = G.p.stage,
      key = ti + ',' + gx + ',' + gy + ',' + st;
    let o = DECO_CACHE.get(key);
    if (o === undefined) {
      if (DECO_CACHE.size > 6000) DECO_CACHE.clear();
      o = decoMake(ti, gx, gy, st);
      DECO_CACHE.set(key, o);
    }
    return o;
  }
  const NONE = [];
  // 땅: 색이 다른 큰 얼룩과 구불구불한 흙길
  function drawGround(left, top, S) {
    const P1 = P74(),
      K = K74[G.p.stage],
      DRY = G.p.stage === 3 && A.gdec3,
      G2 = P1 ? gsoft73(A.gdec) : null, // v74a: 풀 획·먹 점은 어느 탄이든 gdec 6·7칸
      I = P1 ? (DRY ? soft73(A.gdec3, 4, 2, 0.22, FV73) : G2) : DRY ? A.gdec3 : A.gdec, // v73 1탄: 칸 양옆에서 잘린 곧은 끝을 흐린 사본(한 번 구움)
      cw = I.width / 4,
      ch = I.height / 2,
      B = 620 * S; // 한지 위 옅은 먹 얼룩 (40% 칸, 투명도 0.05~0.12)
    for (let gy = Math.floor(top / B) - 1; gy <= Math.floor((top + VH) / B) + 1; gy++)
      for (let gx = Math.floor(left / B) - 1; gx <= Math.floor((left + VW) / B) + 1; gx++) {
        if (hash2(gx, gy, 611) > (P1 ? K.blot : 0.4)) continue; // v73 1탄: 얼룩은 드물게, 대신 진하게
        const i = (hash2(gx, gy, 612) * 8) | 0,
          w = B * (1 + hash2(gx, gy, 613) * 1.4) * (P1 ? K.bw : 1);
        ctx.globalAlpha = P1 ? K.bA[0] + hash2(gx, gy, 614) * K.bA[1] : (0.05 + hash2(gx, gy, 614) * 0.07) * (DRY ? 2.2 : 1); // v73 1탄: 번짐 진하게·크게
        ctx.drawImage(
          I,
          (i % 4) * cw,
          ((i / 4) | 0) * ch,
          cw,
          ch,
          (gx + hash2(gx, gy, 615)) * B - w / 2,
          (gy + hash2(gx, gy, 616)) * B - w,
          w,
          w * 2
        );
      }
    if (P1) {
      const B2 = 260 * S; // v73 1탄: 붓 풀 획(6칸)·먹 점(7칸)
      for (let gy = Math.floor(top / B2) - 1; gy <= Math.floor((top + VH) / B2) + 2; gy++)
        for (let gx = Math.floor(left / B2) - 1; gx <= Math.floor((left + VW) / B2) + 1; gx++) {
          if (hash2(gx, gy, 631) > K.gr) continue;
          const i = hash2(gx, gy, 632) < K.gi ? 6 : 7,
            w = B2 * (0.8 + hash2(gx, gy, 633) * 0.6);
          ctx.globalAlpha = K.grA[0] + hash2(gx, gy, 634) * K.grA[1];
          ctx.drawImage(G2, (i % 4) * cw, ((i / 4) | 0) * ch, cw, ch, (gx + hash2(gx, gy, 635)) * B2 - w / 2, (gy + hash2(gx, gy, 636)) * B2 - w, w, w * 2);
        }
    }
    ctx.globalAlpha = 1;
    const R = ROAD(S),
      m = R.A * 2,
      step = 36 * S,
      lines = [];
    for (let k = Math.floor((top - m) / R.Lh); k <= Math.floor((top + VH + m) / R.Lh); k++)
      if (roadOn(k, 0)) {
        const pts = [];
        for (let x = Math.floor(left / step) * step - step; x <= left + VW + step; x += step) pts.push(x, roadY(k, x, R));
        lines.push(pts);
      }
    for (let k = Math.floor((left - m) / R.Lv); k <= Math.floor((left + VW + m) / R.Lv); k++)
      if (roadOn(k, 1)) {
        const pts = [];
        for (let y = Math.floor(top / step) * step - step; y <= top + VH + step; y += step) pts.push(roadX(k, y, R), y);
        lines.push(pts);
      }
    ctx.lineCap = ctx.lineJoin = 'round';
    for (const [wk, c] of ROADL) {
      const w = R.w * wk;
      /* v23: 가장자리가 곧은 띠로 보이지 않게 번짐 */ ctx.lineWidth = w;
      ctx.strokeStyle = c;
      ctx.beginPath(); // 먹빛 길 (v22: 이 설정이 주석 안에 들어가 있어 길이 앞서 쓴 선 색·굵기로 가늘게 그려지던 버그 고침)
      for (const pts of lines) {
        const vert = Math.abs(pts[2] - pts[0]) < 1e-6;
        for (let i = 0; i < pts.length; i += 2) {
          const x = pts[i] + (vert ? 0 : 0),
            y = pts[i + 1];
          if (i) ctx.lineTo(x, y);
          else ctx.moveTo(x, y);
        }
      }
      ctx.stroke();
    }
    // 길가의 작은 돌
    ctx.fillStyle = 'rgba(90,82,74,0.28)';
    for (const pts of lines)
      for (let i = 0; i < pts.length; i += 2) {
        const h = hash2(Math.round(pts[i] / step), Math.round(pts[i + 1] / step), 409);
        if (h > 0.3) continue;
        const off = (h < 0.15 ? -1 : 1) * R.w * 0.62;
        ctx.beginPath();
        ctx.ellipse(pts[i] + off * 0.3, pts[i + 1] + off, R.w * 0.12, R.w * 0.08, 0, 0, TAU);
        ctx.fill();
      }
  }
  // 막는 구조물 모으기: 이무기와 같은 단계 이상이면 이무기를 막고, 몬스터는 자기 단계 이상의 구조물에 막힌다
  // ===== 지형 배치 v2 (그림 세션 시안 `art_source/v19_ink/지형_배치v2_시안.js` + 총괄 추가 요청, v19 확정) =====
  // 1) 크기: 단계 배율(S)에 맞춰 키운다(막는 것 ≈ 적의 3~4배)  2) 구역(ZONE×ZONE 칸)마다 '장면 묶음' 하나 또는 여백
  // 3) 기운 터 그림(성문·석상·망루·옥좌 등 큰 구조물)은 필드에 흩지 않고 기운 터 자리에만, 둘레에 어울리는 소품을 곁들인다
  function phash(x, y, s) {
    let h = Math.imul(x | 0, 0x27d4eb2d) ^ Math.imul(y | 0, 0x165667b1) ^ Math.imul(s | 0, 0x9e3779b1);
    h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
    h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  function plPrep() {} // 시안의 크기 조정은 쓰지 않음: data.js 가 이미 단계 배율로 키움
  const PM = (idx, n, r, o) => Object.assign({ idx, n, r }, o || {});
  // 단계별: empty = 여백 구역 비율, scenes = 장면 묶음 [가중치 w, 구성 m: 칸 idx·개수 n[min,max]·퍼짐 r(칸 단위)·tree(줄기만 충돌)·sheet(다른 시트)]
  // mark = 기운 터 둘레 소품 (기운 터 칸 → 곁들일 칸 목록)
  const PL = {
    0: {
      empty: 0.15,
      scenes: [
        {
          name: '버들 물가 (버드나무 + 연못 + 갈대 무리)',
          w: 4,
          m: [PM(4, [1, 2], 0.9, { tree: 1 }), PM(6, [1, 1], 1.0), PM(0, [5, 7], 1.6), PM(1, [1, 2], 1.3)]
        },
        {
          name: '연못가 (연못·연잎 + 갈대 + 버들)',
          w: 3,
          m: [PM(6, [1, 1], 0.2, { k: 1.3 }), PM(0, [4, 6], 1.4), PM(4, [0, 1], 1.3, { tree: 1 })]
        },
        { name: '바위 덤불', w: 2, m: [PM(5, [1, 2], 0.9), PM(1, [3, 4], 1.3), PM(3, [1, 2], 1.3)] },
        { name: '갈대밭', w: 1, m: [PM(0, [6, 8], 1.6), PM(3, [1, 2], 1.3)] }
      ],
      mark: { 4: [0, 0, 2], 7: [1, 3, 3], 6: [3, 1, 1] }
    },
    1: {
      empty: 0.12,
      scenes: [
        {
          name: '솔숲 (소나무 3~4 + 솔 무리 + 바위)',
          w: 7,
          m: [PM(4, [3, 4], 1.15, { tree: 1 }), PM(5, [1, 2], 1.3, { tree: 1 }), PM(6, [0, 1], 1.2), PM(0, [3, 4], 1.6), PM(3, [1, 2], 1.4)]
        },
        {
          name: '바위 무더기 + 벼랑 솔',
          w: 2,
          m: [PM(6, [1, 2], 0.7), PM(7, [1, 1], 1.0, { tree: 1 }), PM(4, [0, 1], 1.2, { tree: 1 }), PM(2, [2, 3], 1.4)]
        },
        { name: '덤불 풀밭', w: 1, m: [PM(0, [4, 6], 1.6), PM(1, [2, 3], 1.5)] }
      ],
      mark: { 7: [2, 2, 0], 3: [1, 0, 0], 4: [3, 0, 1] }
    },
    2: {
      empty: 0.2,
      scenes: [
        {
          name: '초가 마을 (초가 2~4 + 장독대 + 채마밭·짚단)',
          w: 3,
          m: [PM(4, [2, 4], 1.2), PM(5, [1, 2], 1.7, { k: 0.85 }), PM(1, [1, 2], 1.5), PM(2, [1, 2], 1.3), PM(0, [2, 3], 1.8)]
        },
        {
          name: '마을 뒤 솔숲',
          w: 3,
          m: [
            PM(4, [2, 3], 1.0, { sheet: 'ink1', tree: 1 }),
            PM(5, [1, 1], 1.2, { sheet: 'ink1', tree: 1 }),
            PM(6, [0, 1], 1.1, { sheet: 'ink1' }),
            PM(0, [3, 4], 1.6)
          ]
        },
        { name: '들길', w: 2, m: [PM(0, [4, 5], 1.6), PM(2, [1, 2], 1.4)] }
      ],
      mark: { 3: [0, 2, 2], 6: [5, 0, 0], 7: [0, 0, 2] }
    },
    3: {
      empty: 0.3,
      scenes: [
        {
          name: '갈라진 논밭 (갈라진 논 + 허수아비 + 마른 그루터기)',
          w: 5,
          m: [
            PM(2, [2, 3], 1.3, { k: 1.25 }),
            PM(4, [0, 1], 0.9, { sheet: 'ink3x', k: 0.62 }),
            PM(0, [2, 4], 1.7),
            PM(0, [1, 2], 1.5, { sheet: 'ink3x', k: 1.3 })
          ]
        },
        {
          name: '마른 고목 언덕 (말라 죽은 나무 + 마른 풀 + 갈라진 흙)',
          w: 3,
          m: [PM(5, [1, 2], 0.9, { tree: 1, k: 1.25 }), PM(0, [2, 4], 1.6), PM(0, [1, 1], 1.2, { sheet: 'ink3x', k: 1.4 })]
        },
        { name: '억새 + 여우 발자국', w: 2, m: [PM(1, [3, 5], 2.0, { sheet: 'ink3x' }), PM(1, [1, 2], 1.6)] },
        {
          name: '기우제 터 (기우제 단 + 장승, 드묾)',
          w: 3,
          rare: 1,
          m: [PM(6, [1, 1], 0.3, { k: 0.85 }), PM(3, [1, 1], 1.0), PM(2, [1, 2], 1.4), PM(0, [2, 3], 1.7)]
        }
      ],
      loose: [0, 0, 2],
      road: 3,
      mark: { 4: [2, 0, 0], 2: [0, 0, 1], 7: [1, 0, 1] }
    },
    4: {
      empty: 0.1,
      scenes: [
        {
          name: '영산 봉우리 무리 (구름 걸린 바위 봉우리 2~4 + 구름 솔)',
          w: 8,
          m: [PM(7, [2, 4], 1.15, { tree: 1, k: 1.35 }), PM(3, [1, 2], 1.3), PM(0, [3, 4], 1.8)]
        },
        {
          name: '구름 솔 바위 (구름 솔 2~3 + 바위 무더기)',
          w: 3,
          m: [PM(3, [2, 3], 1.2), PM(6, [0, 1], 1.0, { sheet: 'ink1', tree: 1 }), PM(7, [0, 1], 1.2, { tree: 1 }), PM(0, [3, 5], 1.8)]
        },
        { name: '구름 바다', w: 1, m: [PM(0, [5, 7], 1.8), PM(2, [1, 2], 1.4), PM(3, [0, 1], 1.4)] },
        { name: '꽃 바위 턱', w: 1, m: [PM(1, [2, 3], 1.1), PM(3, [1, 2], 1.0), PM(0, [2, 3], 1.7)] },
        {
          name: '언 비구름 (v28 시험: 작게 줄인 얼어붙은 비구름, 드묾)',
          w: 2,
          rare: 1,
          m: [PM(5, [1, 1], 0.3, { k: 0.5 }), PM(0, [3, 4], 1.6), PM(3, [0, 1], 1.3)]
        }
      ],
      mark: { 5: [0, 2, 2], 6: [2, 0, 0], 4: [0, 0, 3] }
    }
  };
  const PL_ZONE = 2,
    PL_Z = new Map();
  function plZone(ti, zx, zy, st) {
    const key = ti + ':' + zx + ':' + zy + ':' + st;
    let z = PL_Z.get(key);
    if (z) return z;
    if (PL_Z.size > 4000) PL_Z.clear();
    const dc = D.DECOR[ti],
      C = dc.cell,
      cfg = PL[dc.tier],
      R = ROAD(D.STAGES[st].S),
      out = [];
    PL_Z.set(key, out);
    const H = (q) => phash(zx * 31 + q, zy * 17 - q, ti * 7 + 900);
    if (dc.tier !== st) return out;
    if (H(1) < cfg.empty) {
      plLoose(out, dc, ti, zx, zy, R, 2);
      return out;
    } // 여백 구역: 낮은 풀 한두 포기만
    const rareOk = (zx & 1) === 1 && (zy & 1) === 1,
      pool = cfg.scenes.filter((s) => !s.rare || rareOk); // 드문 장면(서낭당·여우굴 등)은 2×2 구역에 하나
    let tw = pool.reduce((a, s) => a + s.w, 0),
      pick = phash(zx * 7 + 3, zy * 13 + 5, ti * 31 + 977) * tw,
      sc = pool[0];
    for (const s of pool) {
      pick -= s.w;
      if (pick <= 0) {
        sc = s;
        break;
      }
    }
    out.scene = pool.indexOf(sc) + '/' + pool.length + '@' + pick.toFixed(2);
    const cx = (zx + 0.25 + H(4) * 0.5) * PL_ZONE * C,
      cy = (zy + 0.25 + H(5) * 0.5) * PL_ZONE * C,
      placed = [];
    sc.m.forEach((mb, mi) => {
      const n = mb.n[0] + Math.floor(H(10 + mi) * (mb.n[1] - mb.n[0] + 1)),
        sheet = mb.sheet || dc.sheet,
        solid = mb.idx >= 4;
      for (let j = 0; j < n; j++) {
        let ok = false,
          x = 0,
          y = 0,
          s = 0;
        for (let tr = 0; tr < 18 && !ok; tr++) {
          const h = (q) => phash(zx * 13 + mi * 7 + j, zy * 11 + tr * 3 + q, ti * 19 + 1700);
          const a = h(1) * TAU,
            r = (mi === 0 && j === 0 ? 0 : 0.3 + h(2) * 0.7) * mb.r * C * 0.6;
          x = cx + Math.cos(a) * r;
          y = cy + Math.sin(a) * r * 0.7;
          s = (solid ? dc.solid : dc.pass)[mb.idx % 4] * (mb.k || 1) * (0.82 + h(3) * 0.36);
          ok = true;
          for (const p of placed) {
            const need = ((p.solid && solid ? 0.6 : 0.42) * (p.s + s)) / 2;
            if ((p.x - x) ** 2 + ((p.y - y) * 1.4) ** 2 < need * need) {
              ok = false;
              break;
            }
          }
          if (ok && roadDist(x, y, R) < R.w * 0.9 + s * (solid ? 0.42 : 0.3)) ok = false;
          if (ok && solid && x * x + y * y < (420 * D.STAGES[st].S) ** 2) ok = false;
        }
        if (!ok) continue;
        const m = DECO[sheet][mb.idx],
          k = s / 374;
        const o = {
          ti,
          tier: dc.tier,
          sheet,
          idx: mb.idx,
          solid,
          x,
          y,
          s,
          k,
          fl: phash(zx + j, zy + mi, 77) > 0.5,
          w: m[0] * k,
          h: m[1] * k,
          cr: solid
            ? m[0] * k * (mb.tree ? 0.11 : 0.26)
            : 0 /* v28 a2: a1의 4장 충돌 0.64배는 되돌림 — 재작업 측정에서 4장 걸림·닿음이 원인이 아니었음(4장 걸려 멈춤 0.1~0.2%, 1분당 피해 차이 없음) */,
          cy2: y - m[0] * k * 0.1
        };
        placed.push(o);
        out.push(o);
      }
    });
    plRoadside(out, dc, ti, zx, zy, R, cfg);
    plLoose(out, dc, ti, zx, zy, R, 2);
    return out;
  }
  function plRoadside(out, dc, ti, zx, zy, R, cfg) {
    if (cfg.road === undefined || phash(zx, zy, ti * 41 + 3100) > 0.35) return;
    const C = dc.cell,
      i = cfg.road,
      m = DECO[dc.sheet][i];
    for (let tr = 0; tr < 8; tr++) {
      const h = (q) => phash(zx * 3 + tr, zy * 7 - tr, ti * 43 + 3200 + q),
        x = (zx + h(1)) * PL_ZONE * C,
        y = (zy + h(2)) * PL_ZONE * C,
        rd = roadDist(x, y, R);
      if (rd < R.w * 1.0 || rd > R.w * 2.2) continue;
      const s = dc.pass[i] * 1.4,
        k = s / 374;
      out.push({
        ti,
        tier: dc.tier,
        sheet: dc.sheet,
        idx: i,
        solid: false,
        x,
        y,
        s,
        k,
        fl: h(3) > 0.5,
        w: m[0] * k,
        h: m[1] * k,
        cr: 0,
        cy2: y
      });
      return;
    }
  }
  function plLoose(out, dc, ti, zx, zy, R, n) {
    const C = dc.cell,
      rare = (PL[dc.tier] || {}).loose || (dc.tier >= 2 ? [0, 1, 3] : [0, 1, 2, 3]);
    for (let j = 0; j < n; j++) {
      const h = (q) => phash(zx * 5 + j, zy * 9 - j, ti * 23 + 2300 + q);
      if (h(0) > 0.55) continue;
      const i = rare[(h(1) * rare.length) | 0],
        x = (zx + h(2)) * PL_ZONE * C,
        y = (zy + h(3)) * PL_ZONE * C,
        s = dc.pass[i] * (0.55 + h(4) * 0.3),
        m = DECO[dc.sheet][i],
        k = s / 374;
      if (roadDist(x, y, R) < R.w + s * 0.3) continue;
      out.push({
        ti,
        tier: dc.tier,
        sheet: dc.sheet,
        idx: i,
        solid: false,
        x,
        y,
        s,
        k,
        fl: h(5) > 0.5,
        w: m[0] * k,
        h: m[1] * k,
        cr: 0,
        cy2: y
      });
    }
  }
  function decoMakeV2(ti, gx, gy, st) {
    plPrep();
    const dc = D.DECOR[ti],
      C = dc.cell,
      zx = Math.floor(gx / PL_ZONE),
      zy = Math.floor(gy / PL_ZONE);
    const out = plZone(ti, zx, zy, st).filter((o) => Math.floor(o.x / C) === gx && Math.floor(o.y / C) === gy);
    out.sort((a, b) => a.y - b.y);
    return out.length ? out : NONE;
  }
  // 기운 터 둘레 소품 (장면이 되게)
  function plMarkComp(mk) {
    if (mk.comp) return mk.comp;
    const st = mk.st,
      dc = D.DECOR[st],
      cfg = PL[st],
      list = (cfg.mark || {})[mk.idx] || [],
      out = (mk.comp = []);
    list.forEach((pi, q) => {
      const a = (q / list.length) * TAU + 0.6,
        sheet = pi >= 4 ? dc.sheet : dc.sheet,
        s = (pi >= 4 ? dc.solid : dc.pass)[pi % 4] * 0.8,
        m = DECO[sheet][pi],
        k = s / 374;
      out.push({
        ti: st,
        tier: st,
        sheet,
        idx: pi,
        solid: false,
        x: mk.x + Math.cos(a) * mk.s * 0.62,
        y: mk.y + Math.abs(Math.sin(a)) * mk.s * 0.22 + mk.s * 0.05,
        s,
        k,
        fl: q % 2 === 1,
        w: m[0] * k,
        h: m[1] * k,
        cr: 0,
        cy2: mk.y
      });
    });
    return out;
  }
  function decoMake(ti, gx, gy, st) {
    return decoMakeV2(ti, gx, gy, st);
  }
  // ===== 배치 v2 끝 =====
  function collectSolids() {
    const out = (G.solids = []),
      p = G.p,
      hw = VW * 0.75,
      hh = VH * 0.75;
    for (let ti = 0; ti < D.DECOR.length; ti++) {
      const dc = D.DECOR[ti];
      if (dc.tier !== p.stage) continue;
      const C = dc.cell;
      for (let gy = Math.floor((p.y - hh) / C) - 1; gy <= Math.floor((p.y + hh) / C); gy++)
        for (let gx = Math.floor((p.x - hw) / C) - 1; gx <= Math.floor((p.x + hw) / C); gx++)
          for (const o of decoAt(ti, gx, gy)) if (o.solid && !nearMark(o)) out.push(o);
    }
  }
  function drawDeco(o, alpha) {
    const c = 384,
      sk = o.sheet === 'ink0' && o.idx === 6 ? 1.16 : 1,
      d = c * o.k * sk,
      a73 = F73 && o.sheet === 'ink0' ? (o.solid ? (o.idx === 6 ? dbg.pond73 || POND73 : 1) : dbg.pa73 || PA73) : F74 && B74.has(o.sheet) && !o.solid ? (dbg.pa74 || K74[G.p.stage].pa) * (PC74[o.sheet + ':' + o.idx] || 1) : 1; // v74a: 2~5탄 지나가는 지형 세기
    /* 조사_A: 연못 칸은 그림 안에서 0.86배로 줄이고 물가 갈대를 덧댐 → 1.16배로 그려 몸통 크기는 원래대로(표현만) */ ctx.save();
    ctx.translate(o.x, o.y);
    if (o.fl) ctx.scale(-1, 1);
    if (((F73 && o.sheet === 'ink0') || (F74 && B74.has(o.sheet))) && !o.solid) {
      const v = phash(Math.round(o.x), Math.round(o.y), 7303),
        z = 0.88 + phash(Math.round(o.x), Math.round(o.y), 7304) * 0.24; // v73a 재작업: 지나가는 풀(0줄)이 같은 도장처럼 반복 → 자리 해시로 절반 더 뒤집고 크기 ±12%(그리기만, 판정·FOOT 같음)
      ctx.scale(v < 0.5 ? -z : z, z);
    }
    if (alpha * a73 < 1) ctx.globalAlpha = alpha * a73;
    ctx.drawImage(A[o.sheet], (o.idx % 4) * c, o.solid ? c : 0, c, c, -d / 2, o.solid ? -(c - 5) * o.k * sk : -d / 2, d, d);
    ctx.restore();
  }
  // v22: 바로 선 지형 칸의 발 [맨 아래 줄 y, 아래 띠 폭, 가운데 어긋남] (tools/t83 계산, 칸 384)
  const FOOT = {
    'ink0': F73
      ? [
          [375, 231, -6],
          [375, 300, 2],
          [379, 255, -9],
          [375, 238, -38]
        ]
      : [
          [376, 235, -1],
          [375, 291, 0],
          [374, 297, -5],
          [375, 240, -30]
        ], // v73: ink0b 발(tools/mk_ink0b.py, 옛 시트에 같은 방법을 쓰면 옛 값이 ±3 안에서 나옴)
    // v74a: 새 시트 발(tools mk_inkb.py, 같은 방법)
    'ink1': F74 ? [[375, 184, -6], [376, 187, -7], [375, 258, -4], [377, 174, -18]] : [[376, 217, -4], [375, 212, -6], [374, 275, 0], [376, 209, -1]],
    'ink2': F74 ? [[375, 294, -6], [376, 231, -1], [376, 196, 0], [370, 264, -6]] : [[375, 266, -12], [375, 246, -3], [376, 229, -1], [375, 282, 1]],
    'ink3': F74 ? [[377, 300, -2], [377, 286, -24], [378, 323, -9], [375, 315, 2]] : [[377, 342, 3], [377, 296, -12], [377, 371, 0], [374, 302, -3]],
    'ink4': F74 ? [[373, 218, -4], [378, 228, -4], [378, 299, -13], [376, 227, 3]] : [[375, 232, 0], [377, 317, -12], [377, 360, -5], [375, 216, 0]],
    'ink3x': F74 ? [[378, 245, -16]] : undefined
  };
  const hides = (o, x, y) => y < o.y && y > o.y - o.h * 0.9 && Math.abs(x - o.x) < o.w * 0.4;
  function drawTall(o, low) {
    const p = G.p,
      c = 384,
      d = c * o.k;
    let behind = !low && hides(o, p.x, p.y);
    if (!low && !behind)
      for (const e of G.enemies)
        if (!e.dead && hides(o, e.x, e.y - e.size * 0.3)) {
          behind = true;
          break;
        }
    if (LOWA > 0) {
      ctx.save();
      ctx.translate(o.x, o.y);
      ctx.transform(1, 0, -0.55, 0.42, 0, 0);
      if (o.fl) ctx.scale(-1, 1);
      ctx.globalAlpha = 0.06 * LOWA;
      ctx.drawImage(tintOf(o.sheet, '_s', '#3a342e'), (o.idx % 4) * c, c, c, c, -d / 2, -(c - 5) * o.k, d, d);
      ctx.restore();
    }
    if (!low) {
      const f = (FOOT[o.sheet] || [])[o.idx % 4] || [375, 260, 0],
        rx = f[1] * o.k * 0.6,
        wet = o.sheet === 'ink0' && o.idx === 6;
      /* 조사_A: 연못은 떠 보이는 그림자 대신 물가 젖은 흙(표현만) */ blob(
        o.x + f[2] * o.k * (o.fl ? -1 : 1),
        o.y - (wet ? 30 : 4) * o.k,
        rx * (wet ? 1.2 : 1),
        rx * (wet ? 0.3 : 0.26),
        wet ? (F73 ? '#4a453e' : '#4c5848') : '#3a342e',
        wet ? 0.2 : 0.3
      );
    }
    {
      const tg = behind ? 0.45 : 1;
      o.ba = o.ba === undefined ? tg : o.ba + (tg - o.ba) * Math.min(1, 1 - Math.exp(-FRDT * 7));
      drawDeco(o, o.ba > 0.995 ? 1 : o.ba);
    }
  } /* v27b: 뒤에 숨을 때 투명해지는 것도 서서히 (전: 한 프레임에 1 → 0.45) */
  // 효과 진하기: 단계가 오를수록 조금씩 옅게, '효과 약하게'를 켜면 더 옅게 (이무기와 적이 잘 보이도록)
  let FXT = 0,
    EFA = 1;
  const FQ = (k, lo) => (k > 0.2 ? lo + (1 - lo) * Math.pow((1 - k) / 0.8, 2) : 1),
    LQ = (t, lo) => (t > 0.5 ? lo : 1); // v39 B: 넓은 효과는 터지는 순간(앞 20%)만 진하고 빨리 옅어짐(FQ) / 오래 남는 것은 깔린 뒤 옅게(LQ)
  function hitRing(x, y, r, lw) {
    ctx.strokeStyle = 'rgba(26,15,10,0.8)';
    ctx.lineWidth = lw * 1.25;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.95)';
    ctx.lineWidth = lw * 0.55;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#1a0f0a';
    ctx.lineWidth = lw * 0.45;
    ctx.beginPath();
    ctx.arc(x, y, r * 0.22, 0, TAU);
    ctx.fill();
    ctx.stroke();
  } /* v39: 판정 고리 (먹 테 + 흰 테 + 가운데 작은 점) */
  function drawDanger() {
    const S = G.S;
    FXT = 0;
    EFA = 1; // v39 B: 위험한 것(적 예고 테두리 · 적 탄환)을 내 기술 효과 위에 한 번 더(판정과 무관한 그림만)
    for (const z of G.zones) {
      const k = 1 - z.t / z.d;
      ctx.lineWidth = 3 * S;
      ctx.strokeStyle = `rgba(150,12,22,${0.55 + 0.35 * k})`;
      if (z.line) {
        ctx.save();
        ctx.translate(z.x, z.y);
        ctx.rotate(Math.atan2(z.line[1], z.line[0]));
        ctx.strokeRect(0, -z.line[3] / 2, z.line[2], z.line[3]);
        ctx.restore();
      } else {
        ctx.beginPath();
        ctx.ellipse(z.x, z.y, z.r, z.r * 0.8, 0, 0, TAU);
        ctx.stroke();
        ctx.globalAlpha = 0.6;
        ctx.beginPath();
        ctx.ellipse(z.x, z.y, z.r * k, z.r * 0.8 * k, 0, 0, TAU);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
    }
    if (!G.sky && G.bz && G.bz.length) drawBz71();
    if (G.sky) {
      skyDrawShots();
      return;
    }
    if (G.boss && G.boss.rA != null && !G.boss.dead) drawRingWarn(G.boss);
    for (const s of G.eshots) {
      ctx.fillStyle = 'rgba(40,8,16,0.78)';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r * 1.2 + 2.5 * S, 0, TAU);
      ctx.fill();
      fxd('f2', 3, anim(12, s.x * 0.01), s.x, s.y, s.r * 5.2, Math.atan2(s.vy, s.vx), 1, 0.73, 0.5);
      ctx.fillStyle = '#fff6ea';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r * 0.42, 0, TAU);
      ctx.fill();
    }
  }
  // v71b 우두머리 위험 자리 그림: 예고 = 옅은 먹 테가 닿기 직전 진해짐, 심에만 색. 탄은 지금 적 탄 그대로(어두운 테 + 밝은 심)
  function drawBz71() {
    const S = G.S;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const h of G.bz) {
      if (h.dl > 0) continue;
      const col = h.col || C71.red,
        warn = h.w > 0,
        q = warn ? clamp(1 - h.w / h.W, 0, 1) : 1,
        ink = (a) => `rgba(29,26,24,${a})`,
        cf = (a) => `rgba(${col},${a})`;
      ctx.lineWidth = (1.6 + 2.2 * q) * S;
      ctx.strokeStyle = ink(warn ? 0.3 + 0.6 * q : 0.85);
      ctx.fillStyle = cf(warn ? 0.06 + 0.16 * q : 0.3);
      ctx.setLineDash([]);
      if (h.k === 'circ') {
        if (warn) {
          ctx.beginPath();
          ctx.arc(h.x, h.y, h.r, 0, TAU);
          ctx.fill();
          ctx.stroke();
          ctx.lineWidth = 1.4 * S;
          ctx.beginPath();
          ctx.arc(h.x, h.y, h.r * q, 0, TAU);
          ctx.stroke();
          if (h.feather || h.ice) {
            ctx.lineWidth = 2.4 * S;
            ctx.beginPath();
            ctx.moveTo(h.x - h.r * 0.25, h.y + h.r * 0.3);
            ctx.lineTo(h.x + h.r * 0.2, h.y - h.r * 0.35);
            ctx.stroke();
          }
        } else if (h.pool) {
          const a = clamp(h.life / 0.6, 0, 1);
          ctx.fillStyle = cf(0.34 * a);
          ctx.strokeStyle = ink(0.35 * a);
          ctx.lineWidth = 1.2 * S;
          ctx.beginPath();
          ctx.ellipse(h.x, h.y, h.r, h.r * 0.8, 0, 0, TAU);
          ctx.fill();
          ctx.stroke();
        } else {
          ctx.fillStyle = ink(0.45 * clamp(h.life / 0.15, 0, 1));
          ctx.beginPath();
          ctx.arc(h.x, h.y, h.r, 0, TAU);
          ctx.fill();
        }
      } else if (h.k === 'rect') {
        ctx.save();
        ctx.translate(h.x, h.y);
        ctx.rotate(h.a);
        if (h.thin) {
          ctx.lineWidth = (1.2 + 1.6 * q) * S;
          ctx.setLineDash([8 * S, 7 * S]);
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(h.len, 0);
          ctx.stroke();
        } else if (warn) {
          ctx.fillRect(0, -h.wid / 2, h.len, h.wid);
          ctx.strokeRect(0, -h.wid / 2, h.len, h.wid);
        } else {
          ctx.fillStyle = ink(0.5 * clamp(h.life / 0.25, 0, 1));
          ctx.fillRect(0, -h.wid / 2, h.len, h.wid);
          ctx.fillStyle = cf(0.5 * clamp(h.life / 0.25, 0, 1));
          ctx.fillRect(0, -h.wid / 6, h.len, h.wid / 3);
        }
        ctx.restore();
      } else if (h.k === 'sect') {
        ctx.beginPath();
        ctx.moveTo(h.x, h.y);
        ctx.arc(h.x, h.y, h.r, h.a - h.half, h.a + h.half);
        ctx.closePath();
        if (warn) {
          ctx.fill();
          ctx.stroke();
        } else {
          const a = clamp(h.life / 0.25, 0, 1);
          ctx.lineWidth = 5 * S;
          ctx.strokeStyle = ink(0.8 * a);
          for (let i = -1; i <= 1; i++) {
            ctx.beginPath();
            ctx.arc(h.x, h.y, h.r * (0.55 + 0.17 * (i + 1)), h.a - h.half * 0.9, h.a + h.half * 0.9);
            ctx.stroke();
          }
        }
      } else if (h.k === 'arc') {
        ctx.setLineDash([10 * S, 8 * S]);
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.r, h.a, h.a + h.span, h.span < 0);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.strokeStyle = cf(0.25 + 0.4 * q);
        ctx.lineWidth = 7 * S;
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.r, h.a, h.a + h.span * q, h.span < 0);
        ctx.stroke();
      } else if (h.k === 'ring') {
        const rr = h.r0 + (h.r1 - h.r0) * clamp(h.t / h.L, 0, 1),
          a = clamp(h.life / 0.3, 0, 1);
        for (let i = 0; i < h.gaps; i++) {
          const g0 = h.ga + (i * TAU) / h.gaps + h.gw,
            g1 = h.ga + ((i + 1) * TAU) / h.gaps - h.gw;
          ctx.strokeStyle = ink(0.8 * a);
          ctx.lineWidth = h.band * 2;
          ctx.beginPath();
          ctx.arc(h.x, h.y, rr, g0, g1);
          ctx.stroke();
          ctx.strokeStyle = cf(0.7 * a);
          ctx.lineWidth = h.band * 0.6;
          ctx.beginPath();
          ctx.arc(h.x, h.y, rr, g0, g1);
          ctx.stroke();
        }
      } else if (h.k === 'mark') {
        ctx.setLineDash([6 * S, 6 * S]);
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.r, 0, TAU);
        ctx.fill();
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = ink(0.4 + 0.5 * q);
        ctx.beginPath();
        ctx.arc(h.x, h.y, 4 * S, 0, TAU);
        ctx.fill();
      } else if (h.k === 'orb') {
        ctx.fillStyle = ink(0.78);
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.r * 1.2 + 2.5 * S, 0, TAU);
        ctx.fill();
        ctx.fillStyle = cf(0.95);
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.r * (0.7 + 0.15 * Math.sin(G.t * 9 + h.i)), 0, TAU);
        ctx.fill();
      } else if (h.k === 'stone') {
        ctx.save();
        ctx.translate(h.x, h.y);
        ctx.fillStyle = 'rgba(92,86,76,0.95)';
        ctx.strokeStyle = ink(0.9);
        ctx.lineWidth = 3 * S;
        ctx.beginPath();
        ctx.arc(0, 0, h.r, 0, TAU);
        ctx.fill();
        ctx.stroke();
        ctx.rotate(h.rot);
        ctx.lineWidth = 2 * S;
        for (let i = 0; i < 3; i++) {
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos((i * TAU) / 3) * h.r * 0.85, Math.sin((i * TAU) / 3) * h.r * 0.85);
          ctx.stroke();
        }
        ctx.fillStyle = '#e9dfc8';
        ctx.beginPath();
        ctx.arc(0, 0, h.r * 0.16, 0, TAU);
        ctx.fill();
        ctx.restore();
      } else if (h.k === 'cloud') {
        const a = warn ? q : clamp(h.life / 0.8, 0, 1);
        for (let i = 0; i < 3; i++) {
          const ox = Math.cos(i * 2.1 + h.t * 0.6) * h.r * 0.3,
            oy = Math.sin(i * 2.1 + h.t * 0.6) * h.r * 0.2;
          ctx.fillStyle = cf(0.22 * a);
          ctx.beginPath();
          ctx.ellipse(h.x + ox, h.y + oy, h.r * 0.75, h.r * 0.55, 0, 0, TAU);
          ctx.fill();
        }
        ctx.strokeStyle = ink(0.45 * a);
        ctx.lineWidth = 1.6 * S;
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.r, 0, TAU);
        ctx.stroke();
      } else if (h.k === 'dark') {
        if (warn) {
          ctx.setLineDash([12 * S, 8 * S]);
          ctx.beginPath();
          ctx.arc(h.x, h.y, h.r + (1 - q) * 120 * S, 0, TAU);
          ctx.stroke();
          ctx.setLineDash([]);
        } else {
          const a = 0.42 * clamp(Math.min(h.t / 0.4, h.life / 0.4), 0, 1);
          ctx.fillStyle = `rgba(14,12,18,${a})`;
          ctx.beginPath();
          ctx.rect(h.x - 6000 * S, h.y - 6000 * S, 12000 * S, 12000 * S);
          ctx.arc(h.x, h.y, h.r, 0, TAU, true);
          ctx.fill('evenodd');
          ctx.strokeStyle = ink(0.7);
          ctx.beginPath();
          ctx.arc(h.x, h.y, h.r, 0, TAU);
          ctx.stroke();
        }
      } else if (h.k === 'ghost' || h.k === 'clone') {
        const a = h.k === 'ghost' ? 0.8 * clamp(h.life / 0.4, 0, 1) : h.fade ? 0.85 * clamp(h.life / 0.3, 0, 1) : 0.85;
        if (!h.e) h.e = h.k === 'ghost' ? { d: D.ENEMIES.snake, mk: 'changgwi', size: 86 * S / D.STAGES[1].S * 1.0, col: 0, oct: 2, face: 1, ph: 0, stun: 0, flash: 0, burn: 0, slow: 0 } : Object.assign({}, h.src, { flash: 0, burn: 0, slow: 0, stun: 0, mode: '' });
        const e = h.e;
        e.x = h.x;
        e.y = h.y;
        if (h.k === 'ghost') e.ph = h.ph;
        else {
          e.ph = h.src.ph;
          e.col = h.src.col;
          e.face = h.src.face;
        }
        ctx.globalAlpha = a;
        if (A['m_' + e.mk] && MON[e.mk]) drawEnemy(e);
        else {
          ctx.fillStyle = cf(0.9);
          ctx.beginPath();
          ctx.arc(h.x, h.y, h.r, 0, TAU);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
    }
    ctx.setLineDash([]);
    ctx.restore();
  }
  // v65 탄 고리 예고: 우두머리 둘레에 먹 고리가 오므라들고, 탄이 나갈 쪽마다 붉은 붓점
  function drawRingWarn(b) {
    const R = D.GROW.ring,
      q = clamp(1 - b.rT / R.warn, 0, 1),
      n = R.n[b.tier],
      y = b.y - b.size * 0.15,
      r = b.size * (0.78 - 0.26 * q);
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = `rgba(29,26,24,${0.35 + 0.5 * q})`;
    for (let i = 0; i < 3; i++) {
      ctx.lineWidth = b.size * (0.012 + 0.014 * i) * (0.6 + 0.4 * q);
      const a = b.rA + i * 2.2;
      ctx.beginPath();
      ctx.ellipse(b.x, y, r, r * 0.86, 0, a, a + 1.5);
      ctx.stroke();
    }
    ctx.strokeStyle = `rgba(176,64,44,${0.45 + 0.5 * q})`;
    ctx.lineWidth = b.size * 0.026;
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const a = b.rA + (i / n) * TAU,
        c = Math.cos(a),
        s = Math.sin(a);
      ctx.moveTo(b.x + c * r * 1.06, y + s * r * 0.95);
      ctx.lineTo(b.x + c * r * (1.14 + 0.16 * q), y + s * r * (1.02 + 0.15 * q));
    }
    ctx.stroke();
    ctx.restore();
  }
  const effA = () => (save().fxLow ? 0.5 : 1) * (1 - 0.06 * G.p.stage);
  // v44b: 전기장 = 둘레·안쪽을 타고 흐르는 지그재그 번개 갈래(먹선 + 노란 심). 갈래마다 0.15~0.3초 살고, 머리가 달려 나간 뒤 꼬리가 따라 사라짐.
  //  표시 전용: 난수는 hash2(갈래 번호, 차례)만 써서 판정 난수(Math.random)를 건드리지 않음. 면은 칠하지 않음. w = 선 굵기 배율, ra = 범위 테두리 진하기
  function drawField(p, w, ra) {
    const S = G.S,
      R = G.fieldR,
      Y = 0.86,
      N = 9,
      n = save().fxLow ? 6 : 10,
      E = EFA;
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = `rgba(58,52,46,${ra * E})`;
    ctx.lineWidth = 2.2 * w * S;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, R, R * Y, 0, 0, TAU);
    ctx.stroke();
    for (let i = 0; i < n; i++) {
      const T = 0.15 + 0.15 * hash2(i, 1, 901),
        u = G.t / T + i * 0.37,
        ep = Math.floor(u),
        f = u - ep,
        h = (k) => hash2(i * 31 + k, ep, 902);
      if (h(0) > 0.75) continue;
      const inn = i % 3 === 2,
        a0 = (i / n + 0.22 * h(1)) * TAU,
        dir = h(2) < 0.5 ? -1 : 1,
        span = dir * (inn ? 0.2 + 0.4 * h(3) : 0.6 + 0.6 * h(3)),
        r1 = 0.28 + 0.2 * h(4),
        c = Math.floor(f * 3) * 40;
      const hd = Math.min(1, 0.25 + f / 0.45),
        tl = Math.max(0, (f - 0.5) / 0.5) * 0.75,
        al = (f < 0.6 ? 1 : 1 - ((f - 0.6) / 0.4) * 0.75) * E,
        k0 = Math.floor(tl * N),
        k1 = Math.max(k0 + 2, Math.ceil(hd * N));
      const pt = (k, o) => {
        const q = k / N,
          z = (k & 1 ? 1 : -1) * (0.1 + 0.9 * h(10 + k + c)),
          r = Math.min(1.01, (inn ? 1 + (r1 - 1) * q : 0.92) + z * (inn ? 0.03 : 0.09) + (o || 0)),
          a = a0 + span * (q + (h(22 + k + c) - 0.5) * 0.08) + (inn ? z * 0.15 : 0);
        return [p.x + Math.cos(a) * r * R, p.y + Math.sin(a) * r * R * Y];
      };
      ctx.beginPath();
      for (let k = k0; k <= k1; k++) {
        const q = pt(k);
        if (k === k0) ctx.moveTo(q[0], q[1]);
        else ctx.lineTo(q[0], q[1]);
      }
      const m = 2 + Math.floor(h(5) * 4);
      if (m > k0 && m + 2 <= k1) {
        const q = pt(m);
        ctx.moveTo(q[0], q[1]);
        for (let j = 1; j <= 3; j++) {
          const b = pt(m + j, -0.09 * j);
          ctx.lineTo(b[0], b[1]);
        }
      }
      ctx.strokeStyle = `rgba(43,38,34,${0.42 * al})`;
      ctx.lineWidth = 4.4 * w * S;
      ctx.stroke();
      ctx.strokeStyle = `rgba(255,217,59,${Math.min(1, 1.35 * al)})`;
      ctx.lineWidth = 2.1 * w * S;
      ctx.stroke();
    }
    ctx.restore();
  }
  // v60: 1부 전용 먹 시트(tools/t343_ink60_bake.py 가 구움). 2부는 원래 시트 그대로. 아직 못 받았으면 원래 그림
  // P1ROW = { f1_0: 0, f1_2: 1, f2_0: 2, f2_2: 3, f3_2: 4, f3_3: 5, f4_0: 6, f4_1: 7, f7_0: 8, f9_0: 9, f9_1: 10, f9_2: 11, f9_3: 12 } ← 굽기 도구가 이 줄로 차례를 확인
  const P1SH = { f1: [0, -1, 1, -1], f2: [2, -1, 3, -1], f3: [-1, -1, 4, 5], f4: [6, 7, -1, -1], f7: [8, -1, -1, -1], f9: [9, 10, 11, 12] }, // 시트 → 줄마다 먹 시트의 줄(-1 = 원래 그림)
    P1DOT = { fire: '#3b1a14', water: '#1b2a46', elec: '#3d3116', wind: '#1b3229', gold: '#3d3116', white: '#2b2620', none: '#2b2620', ink: '#1d1822' },
    p1ink = () => ON60 && !!A.p1ink && (!(G && G.sky) || P72);
  // v61: 바람·물 줄(tools/t344_ink61_bake.py).  P61ROW = { f1_1: 0, f2_1: 1, f4_3: 2, f6_0: 3, f6_2: 4, drop: 5, burst: 6, flame: 7, jaw: 8, whirl: 9, misc: 10 }
  const P61SH = { f1: [-1, 0, -1, -1], f2: [-1, 1, -1, -1], f4: [-1, -1, -1, 2], f6: [3, -1, 4, -1], f8: [-1, 8, -1, -1] },
    p1wet = () => ON61 && !!A.p1wet && !!A.p1big && (!(G && G.sky) || P72);
  // 큰 칸 하나: 가운데 (x, y), 반지름 z
  function big61(sx, sy, s, x, y, z, rot, al, im) {
    if (al <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = Math.min(1, al);
    ctx.translate(x, y);
    if (rot) ctx.rotate(rot);
    ctx.drawImage(im || A.p1big, sx, sy, s, s, -z, -z, z * 2, z * 2);
    ctx.restore();
  }
  // 겹친 만큼 옅게: 같은 자리를 덮는 다른 회오리·소용돌이 수. 후반에 먹이 쌓여 적 탄이 묻히지 않게
  function thin61(me, r) {
    let n = 0;
    const near = (o) => o !== me && Math.hypot(o.x - me.x, o.y - me.y) < (o.r + r) * 0.8;
    for (const s of G.shots) if (s.k === 'gust' && near(s)) n++;
    for (const f of G.fx) if ((f.k === 'cyclone' || f.k === 'whirl') && !(f.wait > 0) && near(f)) n++;
    return Math.max(0.55, 1 / (1 + 0.22 * n));
  }
  // 회오리(돌풍·회오리 소환·대선풍): 그림을 판정 원 안에 맞춤. 용 몸에 겹치거나 여럿이 겹치면 옅게
  function drawTwist61(o, al) {
    const p = G.p,
      near = clamp((Math.hypot(o.x - p.x, o.y - p.y) / o.r - 0.4) / 1.1, 0.35, 1);
    big61(anim(10, o.x * 0.01) * 256, 0, 256, o.x, o.y, o.r * 1.08, 0, al * Math.min(near, thin61(o, o.r)) * EFA);
  }
  // 192 칸 하나(P61ROW 의 줄): 가운데 기준 (ox, oy)
  function cell61(row, fr, x, y, w, al, ox, oy, flip) {
    if (al <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = Math.min(1, al * EFA);
    ctx.translate(x, y);
    if (flip) ctx.scale(-1, 1);
    ctx.drawImage(A.p1wet, (fr & 3) * 192, row * 192, 192, 192, -w * ox, -w * oy, w, w);
    ctx.restore();
  }
  // 속성 붓 고리: 바깥 끝 = 반지름 r. sy = 납작하게(발밑 고리)
  const RING61 = { fire: 0, water: 1, elec: 2, wind: 3 };
  function ring61(el, x, y, r, rot, al, sy = 1) {
    if (al <= 0.01 || r < 1) return;
    ctx.save();
    ctx.globalAlpha = Math.min(1, al);
    ctx.translate(x, y);
    if (sy !== 1) ctx.scale(1, sy);
    ctx.rotate(rot);
    const i = RING61[el];
    ctx.drawImage(A.p1big, (i === undefined ? 2 : i) * 256, 640, 256, 256, -r, -r, r * 2, r * 2);
    ctx.restore();
  }
  // 먹 방울: 가는 쪽(a)으로 길쭉하고 속에 속성 색 심. 둥근 점은 적 탄과 헷갈려 쓰지 않음
  function drop61(x, y, a, r, el, al) {
    const j = RING61[el],
      i = j === undefined ? 2 : j;
    ctx.save();
    ctx.globalAlpha = Math.min(1, al);
    ctx.translate(x, y);
    ctx.rotate(a);
    ctx.drawImage(A.p1wet, 384 + 64 * (i & 1), 1984 + 32 * (i >> 1), 64, 32, -r * 2, -r, r * 4, r * 2);
    ctx.restore();
  }
  // 폭풍우: 판정 원 = 끊긴 붓 테, 위쪽에 먹구름, 그 아래 먹 빗줄기(한 번에 그음)
  function drawStorm61(c, i) {
    const S = G.S,
      p = G.p,
      r = c.r || 0,
      w = Math.min(290 * S, r * 1.35),
      y = c.y - r * 0.5,
      near = clamp(Math.hypot(c.x - p.x, y - (p.y - 30 * S)) / (w * 0.5), 0.5, 1);
    arcs61(c.x, c.y, r, 5, G.t * 0.25 + i, 0.42 * EFA);
    ctx.globalAlpha = 0.5 * near * EFA;
    ctx.strokeStyle = '#1b2436';
    ctx.lineWidth = 2.2 * S;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let j = 0, n = LOWFX ? 6 : 10; j < n; j++) {
      const k = (G.t * 1.9 + hash2(j, i, 613)) % 1,
        x = c.x + (((j + 0.5) / n) * 2 - 1) * w * 0.4 - k * 14 * S,
        yy = y + w * 0.16 + k * r * 0.85,
        l = (12 + 12 * hash2(j, i, 614)) * S * Math.sin(Math.PI * Math.min(1, k + 0.15));
      ctx.moveTo(x, yy);
      ctx.lineTo(x - l * 0.25, yy + l);
    }
    ctx.stroke();
    ctx.globalAlpha = 0.8 * near * EFA;
    ctx.drawImage(A.p1big, 384, 256 + (i & 1) * 192, 384, 192, c.x - w / 2 + Math.sin(G.t * 0.9 + i) * 5 * S, y - w / 4, w, w / 2);
    ctx.globalAlpha = 1;
  }
  // 용꼬리 회오리: 꼬리 붓 고리가 판정 원을 따라 휘둘림. 지나간 각도만 보이게 부채꼴로 자름(그림의 굵은 머리 = 2.79 라디안)
  function drawTail61(w, sweep) {
    const k = Math.min(1, w.t / w.d),
      sw = sweep * (1 - (1 - k) * (1 - k)),
      r = w.R * 1.01;
    ctx.save();
    ctx.globalAlpha = 0.82 * (w.t > w.d ? Math.max(0, 1 - (w.t - w.d) / 0.15) : 1) * Math.max(0.7, EFA);
    ctx.translate(w.x, w.y);
    ctx.rotate(w.a0);
    if (w.dir < 0) ctx.scale(1, -1);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, r * 1.1, -0.9 * k, sw + 0.12); // 가는 꼬리 끝은 시작 자리 뒤로 조금 끌림
    ctx.closePath();
    ctx.clip();
    ctx.rotate(sw - 2.79);
    ctx.drawImage(A.p1big, 0, 256, 384, 384, -r, -r, r * 2, r * 2);
    ctx.restore();
  }
  // 물기 둘레: 판정 부채꼴 끝을 따라 짧은 먹 획(바깥은 가늘게). 턱 그림은 가운데만 덮으므로 좌우 끝을 알려 줌
  function drawBite61(f, k) {
    const S = G.S,
      [x, y, R0] = p1Circ(),
      R = R0 + f.bite.range * 0.75,
      n = 6;
    ctx.globalAlpha = 0.8 * (1 - k * k) * Math.max(0.7, EFA);
    ctx.fillStyle = '#1b1a1e';
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const u = ((i + 0.5) / n) * 2 - 1,
        a = f.a + u * 1.02,
        h = 0.1 + 0.06 * hash2(i, 1, 615),
        r = R * (1 - 0.07 * hash2(i, 2, 615)),
        w = (5 + 4 * hash2(i, 3, 615)) * S,
        s = u < 0 ? -1 : 1; // 가운데 쪽은 굵고 바깥 끝은 가늘게
      ctx.moveTo(x + Math.cos(a + s * h) * r, y + Math.sin(a + s * h) * r);
      ctx.quadraticCurveTo(x + Math.cos(a) * (r + w * 0.6), y + Math.sin(a) * (r + w * 0.6), x + Math.cos(a - s * h * 0.8) * r, y + Math.sin(a - s * h * 0.8) * r);
      ctx.quadraticCurveTo(x + Math.cos(a - s * h * 0.5) * (r - w * 1.6), y + Math.sin(a - s * h * 0.5) * (r - w * 1.6), x + Math.cos(a + s * h) * r, y + Math.sin(a + s * h) * r);
    }
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  // 끊긴 붓 테: 구운 붓 호 토막(60도) n 개를 돌려 놓음. 바깥 끝 = r. 코드로 칠한 길(fill)은 한 번에 0.2~0.4ms, 이것은 0.1ms
  function arcs61(x, y, r, n, rot, al, sy = 1) {
    if (al <= 0.01 || r < 1) return;
    ctx.save();
    ctx.globalAlpha = Math.min(1, al);
    ctx.translate(x, y);
    if (sy !== 1) ctx.scale(1, sy);
    ctx.rotate(rot);
    for (let i = 0; i < n; i++) {
      if (i) ctx.rotate(TAU / n);
      ctx.drawImage(A.p1wet, 384, 1920, 192, 39, -r / 2, -r, r, (r * 39) / 192);
    }
    ctx.restore();
  }
  // 소용돌이: 물살 그림 끝 = 판정 원, 바람결이 나오는 자리(1.5배) = 끄는 범위
  function drawWhirl61(f) {
    const al = Math.min(1, f.t * 2) * LQ(f.t, 0.72) * thin61(f, f.r);
    cell61(9, anim(12, f.x * 0.01) ^ 3, f.x, f.y, f.r * 2.02, al * 0.74, 0.5, 0.5);
    const q = (G.t * 0.9 + f.x * 0.013) % 1; // 바람결 두 토막이 끄는 범위 끝에서 판정 원까지 빨려 듦(다섯 토막을 늘 그리면 0.6ms 더 듦)
    arcs61(f.x, f.y, f.r * (1.5 - 0.5 * q * q), 2, -G.t * 1.1, al * 0.5 * EFA * Math.sin(Math.PI * Math.min(1, 0.12 + q)));
  }
  // 물방울 방패: 먹 고리. 두 겹이면 고리 둘(한 장에 구워 둠)
  function drawShield61(x, y, n) {
    const S = G.S,
      a = 0.74 + 0.1 * Math.sin(G.t * 5);
    big61(n > 1 ? 192 : 0, 1920, 192, x, y, (n > 1 ? 78 : 62) * S, G.t * 0.5, a, A.p1wet);
  }
  // 파도: 물마루 여덟이 판정 원을 따라 퍼지고, 사이는 붓 호 토막
  function drawWave61(f, k) {
    const S = G.S,
      n = 8,
      r = f.R * k,
      a0 = f.d * 3,
      al = 1 - k * k * k * k;
    if (r > 16 * S) arcs61(f.x, f.y, r, 4, a0, 0.62 * al * EFA);
    const sz = (66 + 34 * k) * S * Math.max(1, f.R / (300 * S)),
      q = Math.max(0, r - 14 * S);
    for (let i = 0; i < n; i++) {
      const a = (((i * 3) % n) * TAU) / n + a0,
        c = Math.cos(a);
      fxd('f4', 3, anim(5, i), f.x + c * q, f.y + Math.sin(a) * q, sz, 0, 0.85 * al * FQ(k, 0.75), 0.5, 0.56, 1, c < 0);
    }
  }
  // 먹 번개 토막 하나: (ax, ay) → (bx, by). h = 굵기(칸 높이)
  function inkLink(ax, ay, bx, by, h, al, i) {
    if (al <= 0.01) return;
    const L = Math.hypot(bx - ax, by - ay),
      sw = Math.max(80, Math.min(320, (320 * L) / (h * 5.4))); // 짧은 거리는 토막의 앞부분만 잘라 씀(눌러 그리면 용수철처럼 보임)
    ctx.save();
    ctx.globalAlpha = Math.min(1, al);
    ctx.translate(ax, ay);
    ctx.rotate(Math.atan2(by - ay, bx - ax));
    if (i & 1) ctx.scale(1, -1);
    ctx.drawImage(A.p1elec, 0, 384 + 48 * (i % 3), sw, 47, 0, -h / 2, L, h);
    ctx.restore();
  }
  // 전기장: 옅은 먹 고리가 천천히 돌고, 짧은 먹 번개 토막이 둘레를 옮겨 다님(2부 뇌운 전기장과 같은 결)
  function drawField60(p) {
    const S = G.S,
      R = G.fieldR,
      Y = 0.96, // 판정은 원
      low = save().fxLow;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(1, Y);
    for (let j = low ? 1 : 0; j < 2; j++) {
      ctx.save();
      ctx.rotate(G.t * (j ? 0.5 : -0.32) + j * 2);
      ctx.globalAlpha = (j ? 0.5 : 0.26) * Math.max(0.7, EFA);
      const z = (R / 250) * 384 * (j ? 0.83 : 0.86); // 고리 바깥 = 판정 원
      ctx.drawImage(A.p1elec, 0, 0, 384, 384, -z, -z, z * 2, z * 2);
      ctx.restore();
    }
    ctx.restore();
    for (let i = 0, n = low ? 3 : 5; i < n; i++) {
      const T = G.t / 0.34 + i / n,
        N = Math.floor(T),
        k = T - N,
        h = (q) => hash2(i * 17 + q, N, 903),
        a0 = ((i + h(1)) / n) * TAU,
        a1 = a0 + (0.72 + 0.3 * h(2)) * (h(3) < 0.5 ? -1 : 1),
        g = k < 0.15 ? 0.45 + (0.55 * k) / 0.15 : 1,
        x0 = p.x + Math.cos(a0) * R * 0.98,
        y0 = p.y + Math.sin(a0) * R * 0.98 * Y,
        x1 = p.x + Math.cos(a1) * R * (0.9 + 0.1 * h(4)),
        y1 = p.y + Math.sin(a1) * R * (0.9 + 0.1 * h(4)) * Y;
      inkLink(x0, y0, x0 + (x1 - x0) * g, y0 + (y1 - y0) * g, Math.min(R * 0.21, 34 * S), (k < 0.55 ? 1 : 1 - ((k - 0.55) / 0.45) ** 2) * Math.max(0.8, EFA), (h(5) * 6) | 0);
    }
    ctx.globalAlpha = 1;
  }
  function fxd(sh, row, fr, x, y, size, rot, alpha, ox = 0.5, oy = 0.5, sy = 1, flip) {
    const c = 192,
      P61 = P61SH[sh] && P61SH[sh][row] >= 0 && p1wet(),
      P1 = P61 ? P61SH[sh][row] : p1ink() && P1SH[sh] ? P1SH[sh][row] : -1,
      B74 = P61 && P1 === 3 && SHEETS.blade74; /* v74b: 바람 칼날 칸은 원래 그림이 앞뒤 거꾸로(볼록한 등이 꼬리 쪽). blade74 = 뒤집어 고친 칸, 못 받았으면 옛 칸을 뒤집어 그림 */
    if (B74 && !A.blade74) {
      flip = !flip;
      ox = 1 - ox;
    }
    if (sh === 'f7') size *= 1.2;
    /* v23: f7 새 판은 칸 안에 작게 그려져 1.2배로 크기를 전과 맞춤 */ if (EFA < 1 || FXT) size *= G.VS || 1;
    if (false) {
      const t = FXT,
        a0 = alpha === undefined ? 1 : alpha;
      FXT = 0;
      ctx.globalCompositeOperation = 'lighter';
      fxd(sh, row, fr + 1, x, y, (size * 1.1) / (G.VS || 1), (rot || 0) + (ox === 0.5 ? 0.5 : 0), a0 * 0.15, ox, oy, sy, flip);
      ctx.globalCompositeOperation = 'source-over';
      FXT = t;
    }
    ctx.save();
    ctx.translate(x, y);
    if (rot) ctx.rotate(rot);
    if (flip) ctx.scale(-1, 1);
    ctx.globalAlpha = Math.max(0, (alpha === undefined ? 1 : alpha) * EFA);
    if (sh === 'f1' && row < 3 && P1 < 0) ctx.globalCompositeOperation = 'multiply';
    /* D: 불·물·전기는 종이에 스미게 곱하기. 타격(3줄)은 가운데 종이색 번쩍임이 죽어서 보통 합성 */ const sv = !FXINK && STARV();
    ctx.drawImage(
      B74 && A.blade74 ? A.blade74 : P61 ? A.p1wet : P1 >= 0 ? A.p1ink : FXINK ? inkRow(sh, row) : sv ? starRow(sh, row) : A[sh],
      (fr & 3) * c,
      B74 && A.blade74 ? 0 : P1 >= 0 ? P1 * c : FXINK || sv ? 0 : row * c,
      c,
      c,
      -size * ox,
      -size * sy * oy,
      size,
      size * sy
    );
    ctx.restore();
  }
  const anim = (rate, off = 0) => ((G.t * rate + off) | 0) & 3;
  // v52 E4: 그려진 크기를 판정 반지름에 맞춤(그림만, 판정은 그대로)
  const TRAIL = [0, 0, 1, 1, 2],
    MOTES = [0, 0, 3, 5, 7];
  const DEEP = { fire: '#c23a14', water: '#2167b8', elec: '#c79210', wind: '#24876a', gold: '#c99a3a', star: S54.jade ? '#6fb3a0' : S54.on ? '#14161e' : '#1e3e76' }; // 3단계부터 효과 알갱이에 짙은 속
  const PCOL = {
    fire: '#ff8a3c',
    water: '#5cbcff',
    elec: '#ffd93b',
    wind: '#7fe0c0',
    gold: '#ffd77a',
    white: '#fff4d6',
    none: '#fff4d6',
    ink: '#2b2620',
    star: S54.on ? '#22252f' : '#e6bc58'
  };
  function glow() {} // v19 수묵: 빛번짐 없음 (부르는 곳은 그대로 두고 아무것도 안 그림)
  function drawEnemy(e) {
    if (e.z2) return drawZ2(e); // v31 하늘 판: 2부 잡몹 그림
    const d = e.d,
      s = e.size,
      M = MON[e.mk],
      img = A['m_' + e.mk],
      k = ((s * 0.92) / M.bh) * (e.boss ? 1 : escOf()),
      st = (e.ph * 0.85) | 0,
      row = e.stun > 0 ? 1 : [0, 1, 2, 1][st % 4];
    const fly = d.fly ? s * 0.5 + Math.sin(e.ph * 0.7) * s * 0.06 : 0,
      hop = d.fly ? 0 : Math.abs(Math.sin(e.ph * 0.85 * Math.PI)) * s * (e.boss ? 0.012 : 0.035);
    shadow(e.x, e.y, s * (e.boss ? 0.42 : 0.3), e.boss ? 0.3 : 0.22);
    if (e.elite && !e.boss) {
      const rx = s * 0.55,
        ry = s * 0.2;
      ctx.fillStyle = 'rgba(246,238,220,0.55)';
      ctx.beginPath();
      ctx.ellipse(e.x, e.y, rx, ry, 0, 0, TAU);
      ctx.fill();
      inkMark(2, e.x, e.y, s * 1.35, G.t * 0.8, 0.85, 0.38);
    }
    ctx.save();
    ctx.translate(e.x, e.y - fly - hop);
    ctx.scale(e.face, 1);
    if (e.born !== undefined && G.t - e.born < 0.25) {
      const pp = clamp((G.t - e.born) / 0.25, 0.05, 1);
      ctx.scale(pp, pp);
    }
    if (e.boss && e.mode === 'aim') ctx.translate(rand(-0.01, 0.01) * s, 0);
    ctx.drawImage(img, e.col * M.cw, row * M.ch, M.cw, M.ch, -M.ax * k, -M.ay * k, M.cw * k, M.ch * k);
    if (e.flash > 0) {
      ctx.globalAlpha = 0.7;
      ctx.drawImage(whiteOf('m_' + e.mk), e.col * M.cw, row * M.ch, M.cw, M.ch, -M.ax * k, -M.ay * k, M.cw * k, M.ch * k);
    }
    ctx.restore();
    if (e.flash <= 0 && (e.burn > 0 || e.slow > 0 || e.stun > 0))
      glow(e.stun > 0 ? 'elec' : e.slow > 0 ? 'water' : 'fire', e.x, e.y - fly - s * 0.35, s * 0.5, 0.28);
  }
  // v27 꼬리 후려치기 호: 몸 중심에서 꼬리 쪽(f.a = 겨누는 쪽 반대)으로, 겨누는 쪽이 왼쪽이면 위아래 뒤집기. 주인공을 따라감
  function drawSweep(f, fr, k) {
    const p = G.p,
      P = playerPose(),
      size = f.s * 2.1 * (EFA < 1 || FXT ? G.VS || 1 : 1);
    ctx.save();
    if (animOn() && p.an) {
      const q = anchors();
      ctx.translate((p.x + q.tx) / 2, (p.y - P.alt * 0.6 + q.ty) / 2);
    } else ctx.translate(p.x, p.y - P.alt * 0.6);
    ctx.rotate(f.a);
    /* v30: 새 그림이면 몸 가운데와 꼬리 끝 사이에서 */ if (f.up) ctx.scale(1, -1);
    ctx.globalAlpha = Math.max(0, 0.9 * (1 - k * k * 0.5) * EFA);
    ctx.drawImage(A.f8, (fr & 3) * 192, 2 * 192, 192, 192, -size / 2, -size / 2, size, size);
    ctx.restore();
    ctx.globalAlpha = 1;
  }
  function drawTrail() {
    const p = G.p,
      S = G.S;
    if (!G.trail) return;
    for (const q of G.trail)
      blob(q.x, q.y, 14 * S * (1 + 0.25 * p.stage), 7 * S * (1 + 0.25 * p.stage), '#3a2a1e', 0.3 * clamp(q.t / 1.2, 0, 1));
  }
  function drawPlayer() {
    const p = G.p,
      S = G.S,
      P = playerPose(),
      { key, M, k, bob, alt, fb } = P,
      row = [0, 1, 2, 1][(p.frame | 0) % 4];
    drawTrail();
    if (animOn()) {
      const t0 = dbg.prof ? performance.now() : 0;
      anDraw();
      if (dbg.prof) PROF['player·anim'] = (PROF['player·anim'] || 0) + performance.now() - t0;
    } /* v30: 새 그림 애니 */
    else if (!(p.inv > 0 && !G.evo && ((G.t * 20) | 0) % 2)) {
      ctx.save();
      ctx.translate(p.x, p.y - alt + bob + fb);
      ctx.scale(p.face, 1);
      ctx.drawImage(A['d_' + key], p.col * M.cw, row * M.ch, M.cw, M.ch, -M.ax * k, -M.ay * k, M.cw * k, M.ch * k);
      ctx.restore();
    } /* v32: 시트를 못 받았을 때만 — 옛 칸 그림 그대로 한 장 */
    {
      const F0 = FXT;
      FXT = p.stage;
      for (const f of G.fx)
        if (f.k === 'sweep' && !(f.wait > 0)) {
          const k = 1 - f.t / f.d,
            fr = Math.min(3, (k * 4) | 0);
          if (fr >= 2) drawSweep(f, fr, k);
        }
      FXT = F0;
    }
    if (p.charge > 0) {
      const [mx, my] = shotAt(p.aim, ...mouth());
      if (lvOf('breath')) fxd('f9', 3, anim(14), mx, my, 190 * S, p.aim, 0.9, 0.06, 0.53);
      else glow('fire', mx, my - 8 * S, (30 + (0.16 - p.charge) * 260) * S, 0.9);
    } /* v27: 뿜기 직전 입가 불씨 */
    if (p.shield > 0 && p1wet()) drawShield61(p.x, p.y - alt + bob, p.shield);
    else if (p.shield > 0) fxd('f3', 1, 0, p.x, p.y - alt + bob, 120 * S * (p.shield > 1 ? 1.1 : 1), 0, 0.35 + 0.08 * Math.sin(G.t * 5));
    const bw = 46 * S,
      bx = p.x - bw / 2,
      by = p.y + 24 * S;
    ctx.fillStyle = 'rgba(30,20,20,0.75)';
    ctx.fillRect(bx - S, by - S, bw + 2 * S, 8 * S);
    ctx.fillStyle = p.hp / p.maxHp > 0.35 ? '#5fd35a' : '#ff5a3c';
    ctx.fillRect(bx, by, bw * clamp(p.hp / p.maxHp, 0, 1), 6 * S);
  }
  // 단계마다 몸 주위를 도는 기운 알갱이 수가 늘어난다 (2단계 3개 → 4단계 7개, 4단계는 발밑 고리)
  function drawAura() {
    const p = G.p,
      S = G.S,
      st = G.evo ? G.evo.to : p.stage,
      n = MOTES[st],
      el = G.evo ? G.evo.form : p.form;
    if (!n || !ELC[el]) return;
    const R = 40 * S,
      ca = ELC[el],
      cd = DEEP[el] || ca;
    if (p1wet()) {
      if (st >= 4) arcs61(p.x, p.y + 4 * S, R * 1.3, 3, G.t * 0.5, 0.7 * EFA, 0.4);
      for (let i = 0; i < n; i++) {
        const a = G.t * (1.2 + 0.1 * st) + (i / n) * TAU;
        drop61(p.x + Math.cos(a) * R, p.y - 26 * S + Math.sin(a) * R * 0.42 + Math.sin(G.t * 3 + i) * 4 * S, Math.atan2(Math.cos(a) * 0.42, -Math.sin(a)), (3.2 + 0.2 * st) * S, el, 0.85 * EFA);
      }
      return;
    }
    ctx.globalAlpha = 0.8 * EFA;
    if (st >= 4) {
      ctx.strokeStyle = ca;
      ctx.lineWidth = 2 * S;
      ctx.globalAlpha = 0.35 * EFA;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y + 4 * S, R * 1.25, R * 0.5, 0, 0, TAU);
      ctx.stroke();
      ctx.globalAlpha = 0.8 * EFA;
    }
    for (let i = 0; i < n; i++) {
      const a = G.t * (1.2 + 0.1 * st) + (i / n) * TAU,
        x = p.x + Math.cos(a) * R,
        y = p.y - 26 * S + Math.sin(a) * R * 0.42 + Math.sin(G.t * 3 + i) * 4 * S,
        r = (2.6 + 0.2 * st) * S;
      ctx.fillStyle = ca;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, TAU);
      ctx.fill();
      ctx.fillStyle = cd;
      ctx.beginPath();
      ctx.arc(x, y, r * 0.45, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  // 성장 순간: 발밑에 기운 문양 원이 그려지며 돈다
  function drawGrowthRune() {
    if (!G.evo) return;
    const p = G.p,
      S = G.S,
      k = 1 - G.evo.t / G.evo.d,
      c = ELC[G.evo.form] || '#ffe9a8',
      R = 120 * S * (0.7 + 0.5 * Math.min(1, k * 1.6)),
      a0 = G.t * 2;
    if (p1wet()) {
      const el = G.evo.form,
        al = Math.sin(k * Math.PI);
      ring61(el, p.x, p.y, R, a0 * 0.5, al * 0.95, 0.45);
      ring61(el, p.x, p.y, R * 0.74, -a0 * 0.7, al * 0.7, 0.45);
      for (let i = 0, n = G.evo.to + 1; i < n; i++) {
        const a = -a0 * 0.7 + (i / n) * TAU;
        drop61(p.x + Math.cos(a) * R * 0.86, p.y + Math.sin(a) * R * 0.86 * 0.45, Math.atan2(-Math.cos(a) * 0.45, Math.sin(a)), 6 * S, el, al);
      }
      return;
    }
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(1, 0.45);
    ctx.globalAlpha = Math.sin(k * Math.PI) * 0.9;
    ctx.strokeStyle = c;
    ctx.lineWidth = 3 * S;
    ctx.beginPath();
    ctx.arc(0, 0, R, 0, TAU);
    ctx.stroke();
    ctx.lineWidth = 1.5 * S;
    ctx.beginPath();
    ctx.arc(0, 0, R * 0.78, 0, TAU);
    ctx.stroke();
    for (let i = 0; i < 12; i++) {
      const a = a0 + (i / 12) * TAU;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * R * 0.8, Math.sin(a) * R * 0.8);
      ctx.lineTo(Math.cos(a) * R * 0.97, Math.sin(a) * R * 0.97);
      ctx.stroke();
    }
    for (let i = 0; i < G.evo.to + 1; i++) {
      const a = -a0 * 0.7 + (i / (G.evo.to + 1)) * TAU;
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * R * 0.62, Math.sin(a) * R * 0.62, 5 * S, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }
  // v36(03c): 1부 원 둘레 안(arc)에서는 물기 턱·숨결을 몸 그림 위에 그림(아래로 쏠 때 몸 뒤로 숨지 않게) — drawPlayer 다음 drawFront
  const P1FRONT = () => !G.sky;
  // 숨결 arc: 그림은 둘레에서 바깥으로 0.88×사거리(그림 여백 1.1배 × 0.8), 판정은 원 중심에서 R + 0.8×사거리 → 끝이 같음
  function drawBreathFx() {
    const p = G.p,
      S = G.S,
      [bx, by] = shotAt(p.aim, ...mouth()),
      on = 0.7 - G.cd.breathOn,
      Lb = G.breathR * (P1FRONT() ? 0.88 : 1.1),
      row = on < 0.15 ? 0 : G.cd.breathOn < 0.12 ? 2 : 1,
      fr = row === 0 ? Math.min(3, (on / 0.0375) | 0) : row === 2 ? Math.min(3, ((0.12 - G.cd.breathOn) / 0.03) | 0) : anim(10);
    if (JET67 && A.p1jet && p1ink()) {
      // v67 한 가닥: 칸 288×128, 입 = x 10, 끝 = x 278. 끝의 반폭 40칸 = 판정 반폭의 1.3배(판정은 적 몸 크기를 더하므로 그림이 조금 커야 맞아 보임)
      const [cx, cy, R] = p1Circ(),
        kx = Math.max(20 * S, R + G.breathR * 0.8 - Math.hypot(bx - cx, by - cy)) / 268,
        ky = (G.jetW || 30 * S) / 30;
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(p.aim + 0.018 * Math.sin(G.t * 23));
      ctx.globalAlpha = Math.max(0.75, EFA);
      ctx.drawImage(A.p1jet, (fr & 3) * 288, row * 128, 288, 128, -10 * kx, -64 * ky, 288 * kx, 128 * ky);
      ctx.restore();
      return;
    }
    if (p1ink()) {
      const [cx, cy, R] = p1Circ(); // 그림 끝 = 판정 끝(원 중심에서 R + 0.8×사거리)
      fxd('f9', row, fr, bx, by, (R + G.breathR * 0.8 - Math.hypot(bx - cx, by - cy)) / 0.88, p.aim, 1, 0.06, 0.53, 1.45); // 폭은 부채꼴 판정에 가깝게
      return;
    }
    glow('fire', bx + Math.cos(p.aim) * Lb * 0.5, by + Math.sin(p.aim) * Lb * 0.5, Lb * 0.3, 0.14);
    fxd('f9', row, fr, bx, by, Lb, p.aim, 0.9, 0.06, 0.53);
  }
  function drawClawFx(f, fr) {
    if (f.bite && p1wet() && !ON66) drawBite61(f, 1 - f.t / f.d); // v66: 물기 범위를 알리던 먹 획을 뺌(판정은 그대로)
    const [mx, my] = shotAt(f.a, ...mouth()),
      o = P1FRONT() ? 0.3 : 0.35;
    fxd('f8', f.ev ? 1 : 0, fr, mx + Math.cos(f.a) * f.s * o, my + Math.sin(f.a) * f.s * o, f.s * (f.ev ? 1.15 : 1.0), f.a, 0.9);
  } // arc: 턱은 둘레 점에서 바깥으로(가운데 = 둘레 + 0.3×크기) → 턱 끝 ≈ 중심에서 R + 0.8×크기 ≈ 판정 끝(biteArc R + 0.75×사거리 + 적 반지름)
  function drawFront() {
    const p = G.p;
    FXT = p.stage;
    if (G.breathR) drawBreathFx();
    for (const f of G.fx) {
      if (f.k !== 'claw' || f.wait > 0) continue;
      const k = 1 - f.t / f.d;
      drawClawFx(f, Math.min(3, (k * 4) | 0));
    }
    FXT = 0;
  }
  const RB5N = ['42,92,168', '178,48,36', '214,168,42', '236,230,216', '38,32,28']; // v39(조사_히든 --roar): 오방색(청·적·황·백·흑)
  function drawRoar(f, k) {
    if (SKC && SKC.roar(f, k)) return;
    const S = G.S,
      r = f.R * k,
      a0 = f.a - f.cone,
      a1 = f.a + f.cone,
      al = 1 - k * k; // v37 용신의 포효: 앞쪽 부채꼴로 퍼지는 오색 물결 + 파도 그림
    const C5 = RB5N;
    ctx.strokeStyle = `rgba(36,30,26,${0.5 * (1 - k * k)})`;
    ctx.lineWidth = 2.6 * S;
    ctx.beginPath();
    ctx.arc(f.x, f.y, f.R * k + 7 * S, a0, a1);
    ctx.stroke(); /* v39: 먹선 테 (조사_히든 --roar) */
    for (let i = 0; i < 5; i++) {
      const rr2 = r - i * 9 * S;
      if (rr2 <= 0) continue;
      ctx.strokeStyle = `rgba(${C5[i]},${0.55 * al * FQ(k, 0.5)})`;
      ctx.lineWidth = (2.6 * (1 - k) + 1.4) * S;
      ctx.beginPath();
      ctx.arc(f.x, f.y, rr2, a0, a1);
      ctx.stroke();
    }
    const n = 6,
      sz = (62 + 34 * k) * S * Math.max(1, f.R / (300 * S));
    for (let i = 0; i < n; i++) {
      const a = a0 + ((i + 0.5) / n) * (a1 - a0),
        c = Math.cos(a);
      ctx.filter = 'none';
      fxd('f4', 3, anim(8, i), f.x + c * r, f.y + Math.sin(a) * r, sz, 0, 0.9 * al * FQ(k, 0.35), 0.5, 0.6, 1, c < 0);
    }
    ctx.filter = 'none';
  }
  function drawEffects() {
    const p = G.p,
      S = G.S;
    FXT = p.stage;
    drawGrowthRune();
    drawAura();
    if (G.breathR && !P1FRONT()) drawBreathFx();
    P72 = !!G.sky; // v72: 하늘 판의 불꽃 고리 = 속성 기술
    if (G.orbit)
      for (let i = 0; i < G.orbit.n; i++) {
        const a = G.orbitA + (i / G.orbit.n) * TAU,
          ox = p.x + Math.cos(a) * G.orbit.R,
          oy = p.y - 14 * S + Math.sin(a) * G.orbit.R;
        glow('fire', ox, oy, (G.orbit.ev ? 50 : 34) * S, 0.5);
        for (let j = TRAIL[p.stage]; j >= 1; j--) {
          const b = a - 0.2 * j;
          fxd(
            'f3',
            2,
            anim(10, i + j),
            p.x + Math.cos(b) * G.orbit.R,
            p.y - 14 * S + Math.sin(b) * G.orbit.R,
            52 * S * (1 - 0.22 * j),
            0,
            0.4 / j
          );
        }
        if (G.orbit.ev) fxd('f7', 0, anim(12, i), ox, oy, 79 * S, G.orbitA + (i / G.orbit.n) * TAU + Math.PI / 2, 1, 0.75, 0.5);
        else if (p1ink()) fxd('f3', 2, anim(10, i), ox, oy + 8 * S, 74 * S, 0, 1, 0.5, 0.72);
        else fxd('f3', 2, anim(10, i), ox, oy, 52 * S, 0);
      }
    P72 = false;
    for (const s of G.shots) {
      const a = Math.atan2(s.vy, s.vx);
      P72 = !!s.p1;
      if (s.br) {
        skyDrawBreath(s, a);
        continue;
      }
      if (s.ink && G.sky && N58.ready('dark')) {
        N58.blade(ctx, s.x, s.y, 96 * S * (G.VS || 1), a, EFA, (s.x * 0.004) & 1);
        continue;
      } // v58 흑룡 먹 칼날
      if (s.k === 'sk2') continue; /* v53: skycard.js 가 그림 */ // v34 하늘 판 숨결
      if (s.k === 'fire') {
        if (s.el === 'fire' || !p1wet()) glow(s.el, s.x, s.y, (s.ev ? 44 : 34) * S, s.ev ? 0.35 : 0.5);
        const head = (x, y, kz, al) => {
          if (s.el === 'wind') fxd('f6', 0, anim(14, s.x * 0.01), x, y, 92 * S * kz, a, al, 0.66, 0.5);
          else if (s.ev)
            fxd('f7', s.el === 'water' ? 1 : 0, anim(14, s.x * 0.01), x, y, (s.el === 'water' ? 78 : 92) * S * kz, a, 0.95 * al, 0.72, 0.5);
          else
            fxd('f2', s.el === 'water' ? 1 : 0, anim(14, s.x * 0.01), x, y, s.r * (s.el === 'water' ? 5.5 : 5.15) * kz, a, al, 0.78, 0.5);
        };
        // 성장 단계가 오를수록 꼬리(잔상)가 붙는다: 2단계 1개, 4단계 2개 (크기는 키우지 않고 뒤로 작아지게)
        if (s.ink) FXINK = 1;
        for (let j = TRAIL[p.stage]; j >= 1; j--) head(s.x - s.vx * 0.032 * j, s.y - s.vy * 0.032 * j, 1 - 0.2 * j, 0.42 / j);
        head(s.x, s.y, 1, 1);
        if (s.mx) fxd('f1', 2, anim(16, s.x * 0.01), s.x, s.y, 34 * S, a * 3, 0.85);
        FXINK = 0;
      } else if (s.k === 'gust') {
        if (p1wet()) drawTwist61(s, s.ev ? 0.88 : 0.95);
        else if (s.ev) fxd('f6', 1, anim(10, s.x * 0.01), s.x, s.y + s.r * 0.45, s.r * 2.9, 0, 0.9, 0.5, 0.88);
        else fxd('f5', 3, anim(12, s.x * 0.01), s.x, s.y + s.r * 0.55, s.r * 2.9, 0, 0.92, 0.5, 0.9);
      } else {
        glow('elec', s.x, s.y, 55 * S, 0.45);
        fxd('f3', 3, anim(12), s.x, s.y, s.r * 2.1, 0, 0.45, 0.5, 0.5, 0.86);
        fxd('f2', 2, anim(14), s.x, s.y, 96 * S, a, 1, 0.72, 0.5);
      }
    }
    if (HID) HID.draw(); /* 조사_히든 */
    FXT = 0; // v31: 하늘 판은 2부 탄 색 / v39 B: 새 표현은 drawDanger에서
    FXT = p.stage;
    P72 = false;
    for (const f of G.fx) {
      P72 = !!f.p1;
      if (f.wait > 0) continue;
      const k = 1 - f.t / f.d,
        fr = Math.min(3, (k * 4) | 0);
      if (f.k === 'boom') {
        if (G.sky && N58.ready('fire')) {
          N58.boom(ctx, f.x, f.y, f.s * 0.43 * (G.VS || 1), k, 0.95 * EFA, f.x | 0);
          continue;
        } // v58 먹 터짐
        glow('fire', f.x, f.y, f.s * 0.6, (1 - k) * 0.8);
        fxd('f1', 0, fr, f.x, f.y, f.s * 0.85, 0, (1 - k * k * 0.7) * 0.75 * FQ(k, 0.3));
      } else if (f.k === 'pboom' && p1wet()) {
        cell61(6, fr, f.x, f.y, f.s * 0.86, 0.92 * (1 - k * k * k) * FQ(k, 0.55), 0.5, 0.62); // 불벼락 터짐: 먹 덩이가 튀고 속만 불빛. 너비 = 판정 지름
      } else if (f.k === 'pboom') {
        glow('fire', f.x, f.y, f.s * 0.8, 1 - k);
        fxd('f1', 0, fr, f.x, f.y, f.s * 0.9, 0, 0.7 * (1 - k * k) * FQ(k, 0.3));
        fxd('f1', 2, fr, f.x, f.y, f.s * 0.92, k, 0.8 * (1 - k * k * 0.6) * FQ(k, 0.3));
      } else if (f.k === 'splash') {
        if (f.ink) FXINK = 1;
        fxd('f1', 1, fr, f.x, f.y - f.s * 0.15, f.s * 1.9, 0, (1 - k * k * 0.5) * FQ(k, 0.35));
        FXINK = 0;
      } else if (f.k === 'spark') fxd('f1', 2, fr, f.x, f.y, f.s, f.a || 0, 1 - k * k * 0.5);
      else if (f.k === 'hit') fxd('f1', 3, fr, f.x, f.y, f.s, f.a || 0, 1 - k * k * 0.5);
      else if (f.k === 'puff') {
        const r = f.s * (0.3 + k * 0.6);
        blob(f.x, f.y, r, r * 0.8, '#fbf6ea', 0.75 * (1 - k) * FQ(k, 0.4));
      } else if (f.k === 'sweep') {
        if (fr < 2) drawSweep(f, fr, k);
      } /* v27: 호 앞쪽(2~3칸)은 주인공 위에 — drawPlayer 끝에서 */
      else if (f.k === 'tooth') fxd('f8', 3, fr, f.x, f.y, f.s, 0, 0.85 * (1 - k * k));
      else if (f.k === 'claw') {
        if (!P1FRONT()) drawClawFx(f, fr);
      } /* v27 물기: 입 앞에서 턱이 닫힘 (전: 발톱 할퀸 획을 몸 둘레에) */
      else if (f.k === 'die') {
        const o = f.e,
          M = MON[o.mk],
          kk = ((o.size * 0.92) / M.bh) * (o.boss ? 1 : escOf()) * (1 + k * 0.25),
          sq = 1 - k * 0.3;
        ctx.save();
        ctx.translate(f.x, f.y - (o.d.fly ? o.size * 0.5 : 0));
        ctx.scale(o.face, 1);
        ctx.globalAlpha = (1 - k) * (G.p.stage >= 3 ? 0.3 : 0.6);
        ctx.drawImage(whiteOf('m_' + o.mk), o.col * M.cw, M.ch, M.cw, M.ch, -M.ax * kk, -M.ay * kk * sq, M.cw * kk, M.ch * kk * sq);
        ctx.restore();
      } else if (f.k === 'ring') {
        ctx.strokeStyle = `rgba(${f.c || '255,240,180'},${1 - k})`;
        ctx.lineWidth = (10 * (1 - k) + 2) * S;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.s * k, 0, TAU);
        ctx.stroke();
      } else if (f.k === 'wave' && f.cone)
        drawRoar(f, k); // v37 용신의 포효
      else if (f.k === 'wave' && p1wet()) drawWave61(f, k);
      else if (f.k === 'wave') {
        const r = f.R * k;
        ctx.lineWidth = (14 * (1 - k) + 4) * S;
        ctx.strokeStyle = `rgba(52,70,84,${0.22 * (1 - k * k)})`; /* v27: 하늘색 원 → 옅은 먹 */
        ctx.beginPath();
        ctx.ellipse(f.x, f.y, r, r * 0.9, 0, 0, TAU);
        ctx.stroke();
        if (p.stage >= 3 && r > 20 * S) {
          ctx.lineWidth = 3 * S;
          ctx.strokeStyle = `rgba(40,110,200,${0.35 * (1 - k)})`;
          ctx.beginPath();
          ctx.ellipse(f.x, f.y, r * 0.8, r * 0.72, 0, 0, TAU);
          ctx.stroke();
        }
        const n = 8,
          sz = (62 + 34 * k) * S * Math.max(1, f.R / (300 * S));
        for (let i = 0; i < n; i++) {
          const a = (((i * 3) % n) * TAU) / n + f.d * 3,
            c = Math.cos(a);
          fxd('f4', 3, anim(8, i), f.x + c * r, f.y + Math.sin(a) * r * 0.9, sz, 0, 0.9 * (1 - k * k) * FQ(k, 0.35), 0.5, 0.6, 1, c < 0);
        }
      } else if (f.k === 'bolt' && f.ev && p1ink()) {
        fxd('f7', 2, fr, f.x, f.y, 250 * S, 0, 0.9 * (k < 0.3 ? 1 : Math.pow(1 - (k - 0.3) / 0.7, 1.6)), 0.5, 0.85, 1.22); // v60: 폭을 줄이고(높이 그대로) 친 뒤에는 빨리 걷힘
      } else if (f.k === 'bolt' && f.ev) {
        glow('gold', f.x, f.y, 55 * S, (1 - k) * 0.6);
        fxd(
          'f7',
          2,
          fr,
          f.x,
          f.y,
          320 * S,
          0,
          (1 - k * k * 0.4) * 0.85 * FQ(k, 0.5),
          0.5,
          0.85
        ); /* v23: 새 판 번개 기둥이 칸 높이 85%에서 땅에 닿음 */
      } else if (f.k === 'bolt' && f.rb)
        IK.fall(ctx, f.x, f.y, (290 + 42 * (f.lv || 1)) * S * 0.95, 40 * S * (1 + 0.05 * (f.lv || 1)), k, FQ(k, 0.45) * EFA, f.x * 0.37); // v54: 별똥 강림
      else if (f.k === 'bolt') {
        const L = f.lv || 1,
          bh = (190 + 14 * L) * S,
          bw =
            L >= 3
              ? Math.min(bh, 143.5 * G.stat.area * S * (1 + 0.04 * p.stage))
              : bh; /* v52 E4: 3단계부터 발치가 튐 반지름의 1.9배로 퍼지던 것 — 너비만 판정에 맞추고 높이는 그대로 */
        fxd(
          'f4',
          1,
          Math.min(fr, L <= 2 ? 1 : 2),
          f.x,
          f.y,
          bw,
          0,
          0.95 * (1 - k * k * 0.5) * FQ(k, 0.55),
          0.5,
          0.95,
          bh / bw,
          (f.x | 0) & 1
        );
        if (L >= 5)
          fxd(
            'f1',
            2,
            fr,
            f.x,
            f.y,
            64 * S,
            0,
            0.7 * (1 - k) * FQ(k, 0.45)
          ); /* v47: 각성(384)보다 크던 것(6단계 502)을 274로, 터진 뒤 빨리 옅어짐. 폭풍우 벼락도 같은 줄 */
      } else if (f.k === 'chain') {
        if (p1ink() && A.p1elec) {
          for (let i = 1; i < f.pts.length; i++) inkLink(f.pts[i - 1][0], f.pts[i - 1][1], f.pts[i][0], f.pts[i][1], 40 * S, (1 - k * k) * Math.max(0.75, EFA), i + ((k * 3) | 0));
          f.pts.forEach((q, i) => {
            if (i) fxd('f1', 2, fr, q[0], q[1], 60 * S, i, 1 - k * k);
          });
          continue;
        }
        ctx.lineJoin = 'round';
        for (const [lw, col] of [
          [6, `rgba(43,38,34,${0.35 * (1 - k) * EFA})`],
          [2.2, `rgba(232,190,70,${(1 - k) * EFA})`]
        ] /* v27: 연쇄 번개 선 = 먹 + 금 */) {
          ctx.lineWidth = lw * S;
          ctx.strokeStyle = col;
          ctx.beginPath();
          f.pts.forEach((q, i) => {
            if (!i) ctx.moveTo(q[0], q[1]);
            else {
              const o = f.pts[i - 1];
              ctx.lineTo((o[0] + q[0]) / 2 + Math.sin(i * 7.3) * 14 * S, (o[1] + q[1]) / 2 + Math.cos(i * 5.1) * 14 * S);
              ctx.lineTo(q[0], q[1]);
            }
          });
          ctx.stroke();
        }
        f.pts.forEach((q, i) => {
          if (i) fxd('f1', 2, fr, q[0], q[1], 80 * S, i, 1 - k);
        });
      } else if (f.k === 'wpuff') {
        if (G.sky && G.sky.id === 'wind' && N57.ready('wind')) {
          N57.puff(ctx, f.x, f.y, f.s * 1.3, k, EFA, (f.x | 0) & 3);
          continue;
        }
        if (f.ink) FXINK = 1;
        fxd('f6', 2, fr, f.x, f.y, f.s * 1.6, 0, 1 - k * k * 0.5);
        FXINK = 0;
      } else if (f.k === 'cyclone') {
        const a0 = Math.min(1, f.t * 2, (f.d - f.t) * 4);
        if (G.sky && N57.ready('wind')) {
          N57.cyclone(ctx, f.x, f.y, f.r, a0 * EFA, G.t + f.x * 0.01, f.hW ? Math.min(1, Math.max(0, f.hW - G.t) * 3) : 0, LOWFX, N58.ready('wind') ? N58 : null, Math.min(1, Math.max(0, 2 - Math.hypot(f.x - p.x, f.y - p.y) / f.r)));
          continue;
        }
        if (p1wet()) {
          arcs61(f.x, f.y, f.r, 4, -G.t * 2.4, a0 * 0.3 * EFA); // 땅에 옅은 바람결(바깥 끝 = 판정 원)
          drawTwist61(f, a0 * 0.8 * LQ(f.t, 0.8));
          continue;
        }
        blob(f.x, f.y + f.r * 0.2, f.r * 1.5, f.r * 0.75, INKCOL.wind, 0.2 * a0 * LQ(f.t, 0.6));
        fxd('f6', 1, anim(10, f.x * 0.01), f.x, f.y + f.r * 0.45, f.r * 2.9, 0, a0 * 0.9 * LQ(f.t, 0.6), 0.5, 0.88);
      } else if (f.k === 'meteor') {
        const q = f.t / f.d,
          mx = f.x - q * 300 * S,
          my = f.y - q * 420 * S;
        blob(f.x, f.y, f.r * 1.1 * (1 - q * 0.5), f.r * 0.7 * (1 - q * 0.5), p1ink() ? '#3a2a22' : INKCOL.fire, 0.16 + 0.1 * q);
        glow('fire', mx, my, 50 * S, 0.6);
        fxd('f4', 0, 2 + (anim(14) & 1), mx, my, 135 * S, 0.3, 0.9, 0.84, 0.76);
      } else if (f.k === 'plasma' && p1wet()) {
        const q = f.t / f.d;
        ring61('fire', f.x, f.y, f.r * (1 + 0.25 * q), f.x * 0.01 + q, (0.2 + 0.4 * (1 - q)) * EFA); // 떨어질 자리 = 판정 원
        cell61(5, anim(12, f.x * 0.01), f.x, f.y - q * 520 * S, 168 * S, 1, 0.5, 0.9, (f.x | 0) & 1);
      } else if (f.k === 'plasma') {
        const q = f.t / f.d;
        blob(f.x, f.y, f.r * 1.1 * (1 - q * 0.6), f.r * 0.8 * (1 - q * 0.6), '#a8322a', 0.12 + 0.14 * (1 - q));
        blob(f.x, f.y, f.r * 0.6 * (1 - q * 0.6), f.r * 0.45 * (1 - q * 0.6), '#d8a83a', 0.1 + 0.1 * (1 - q));
        /* v27 불벼락: 보라(검은 기운 색) → 진홍 + 금 */ fxd('f2', 3, anim(14), f.x, f.y - q * 520 * S, 170 * S, Math.PI / 2, 1, 0.73, 0.5);
      }
    }
    P72 = !!G.sky; // v72: 하늘 판의 폭풍우 구름 = 속성 기술
    if (p1wet()) G.clouds.forEach(drawStorm61);
    else for (const c of G.clouds) {
      ctx.fillStyle = 'rgba(60,70,120,0.06)';
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, c.r || 0, (c.r || 0) * 0.8, 0, 0, TAU);
      ctx.fill();
      fxd('f4', 2, anim(7), c.x, c.y - 80 * S, 300 * S, 0, 0.55);
    }
    P72 = false;
    const deep = p.stage >= 3 && !LOWFX;
    FXT = 0;
    const p1 = p1ink(),
      dots = p1 ? P1DOT : G.sky && N58.ready(G.sky.id) ? N58.dot(G.sky.id) : null; // v58: 알갱이는 먹 방울, 속의 작은 심만 고유색
    const st69 = S69 && S69.ready() && STARV(); // v69: 청룡 숨결이 흘리는 알갱이는 안 그림(큰 별 위에 겹치면 눈알처럼 보임)
    for (const q of G.parts) {
      if (st69 && q.c === 'star' && q.d === 0.3) continue;
      const k = q.t / q.d,
        r = q.s * (0.25 + 0.3 * k);
      ctx.globalAlpha = k * 0.85;
      ctx.fillStyle = (dots && dots[q.c]) || PCOL[q.c] || '#fff4d6';
      if (p1) {
        // 둥글면 적 탄과 헷갈림 → 날아가는 쪽으로 길쭉한 먹 방울
        const an = Math.atan2(q.vy || 0, q.vx || 1);
        ctx.beginPath();
        ctx.ellipse(q.x, q.y, r * 1.45, r * 0.5, an, 0, TAU);
        ctx.fill();
        if (!LOWFX && DEEP[q.c] && r > 2 * S) {
          ctx.fillStyle = DEEP[q.c];
          ctx.beginPath();
          ctx.ellipse(q.x + Math.cos(an) * r * 0.45, q.y + Math.sin(an) * r * 0.45, r * 0.6, r * 0.2, an, 0, TAU);
          ctx.fill();
        }
        continue;
      }
      ctx.beginPath();
      ctx.arc(q.x, q.y, r, 0, TAU);
      ctx.fill();
      if (deep && DEEP[q.c] && r > 2) {
        ctx.fillStyle = DEEP[q.c];
        ctx.beginPath();
        ctx.arc(q.x, q.y, r * 0.45, 0, TAU);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    const fs = 17 / (zoomBase * G.zoomRel);
    ctx.textAlign = 'center';
    ctx.font = `${fs}px ${FONT}`;
    for (const t of G.texts) {
      ctx.globalAlpha = clamp(t.t * 3, 0, 1);
      ctx.lineWidth = fs / 4.5;
      ctx.strokeStyle = 'rgba(40,20,10,0.8)';
      ctx.strokeText(t.s, t.x, t.y);
      ctx.fillStyle = t.c;
      ctx.fillText(t.s, t.x, t.y);
    }
    ctx.globalAlpha = 1;
  }
  function rr(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  const INKTXT = {
    '#fff': '#2b2622',
    '#ffe9a8': '#7a2a1c',
    '#ffe27a': '#8a3a14',
    '#fff3c4': '#2b2622',
    '#ffd9c9': '#7a2a1c',
    '#f0e0ff': '#3a2a4a'
  };
  function inkPanel(x, y, w, h, r, a) {
    ctx.fillStyle = `rgba(246,238,220,${a || 0.93})`;
    rr(x, y, w, h, r);
    ctx.fill();
    ctx.strokeStyle = 'rgba(35,30,26,0.85)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(35,30,26,0.25)';
    ctx.lineWidth = 0.7;
    rr(x + 2.5, y + 2.5, w - 5, h - 5, Math.max(1, r - 2));
    ctx.stroke();
  }
  function label(s, x, y, size, color = '#fff', align = 'left') {
    color = INKTXT[color] || color;
    ctx.font = `${size}px ${FONT}`;
    ctx.textAlign = align;
    ctx.lineWidth = Math.max(3, size / 5);
    ctx.strokeStyle = 'rgba(250,244,230,0.92)';
    ctx.lineJoin = 'round';
    ctx.strokeText(s, x, y);
    ctx.fillStyle = color;
    ctx.fillText(s, x, y);
  }
  function drawHud() {
    const p = G.p;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    if (G.gloom) {
      ctx.fillStyle = 'rgba(52,44,66,0.08)';
      ctx.fillRect(0, 0, W, H);
    }
    if (G.flash > 0) {
      ctx.fillStyle = `rgba(250,244,230,${Math.min(0.35, G.flash)})`;
      ctx.fillRect(0, 0, W, H);
    }
    if (G.evo) {
      const k = 1 - G.evo.t / G.evo.d,
        col = '246,238,220'; // 성장 연출: 한지빛으로 옅게 덮고 먹 글씨 (속성 색은 먹 강조 띠에만)
      const gy = H * 0.68;
      ctx.fillStyle = `rgba(${col},${0.18 + 0.24 * Math.sin(k * Math.PI)})`;
      ctx.fillRect(0, 0, W, H);
      label('성 장 !', W / 2, gy, Math.min(72, W / 7), '#fff3c4', 'center');
      if (k > 0.45) {
        label(stageName(G.evo.to), W / 2, gy + Math.min(54, W / 9), Math.min(34, W / 13), '#fff', 'center');
        label('●'.repeat(G.evo.to + 1) + '○'.repeat(4 - G.evo.to), W / 2, gy + Math.min(54, W / 9) + 34, 20, '#ffe27a', 'center');
      }
    }
    if (G.win) {
      const k = 1 - G.win.t / G.win.d;
      ctx.fillStyle = `rgba(246,236,214,${0.25 + 0.4 * Math.sin((Math.min(1, k * 1.4) * Math.PI) / 2)})`;
      ctx.fillRect(0, 0, W, H);
      label('천 년 !', W / 2, H * 0.3, Math.min(72, W / 7), '#fff3c4', 'center');
      if (k > 0.3) label('천 년을 버텼다!', W / 2, H * 0.3 + Math.min(54, W / 9), Math.min(32, W / 13), '#fff', 'center');
    }
    if (G.eNote) {
      const k = 1 - G.eNote.t / G.eNote.d,
        a = Math.min(1, k * 5, (1 - k) * 4);
      ctx.save();
      ctx.globalAlpha = clamp(a, 0, 1);
      ctx.fillStyle = 'rgba(246,236,214,0.22)';
      ctx.fillRect(0, H * 0.22, W, Math.min(130, W / 4.2));
      label('천 년 !', W / 2, H * 0.3, Math.min(64, W / 7.5), '#fff3c4', 'center');
      label(
        '천년 묵은 이무기 · 여기서부터는 끝없는 길',
        W / 2,
        H * 0.3 + Math.min(44, W / 11),
        Math.min(24, (W - 24) / 21),
        '#fff',
        'center'
      );
      ctx.restore();
    } /* X1: 멈추지 않는 짧은 알림 */
    {
      const hr = p.hp / p.maxHp;
      if (hr < 0.3 && !G.evo && !G.win) {
        const lo = hr < 0.15,
          g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * (lo ? 0.28 : 0.34), W / 2, H / 2, Math.max(W, H) * 0.68);
        g.addColorStop(0, 'rgba(130,24,16,0)');
        g.addColorStop(1, `rgba(130,24,16,${(lo ? 0.42 : 0.3) + (lo ? 0.14 : 0.08) * Math.sin(G.t * (lo ? 11 : 7))})`);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
      }
    } // v25: 위험할수록 가장자리 먹빛 붉은 번짐을 진하고 빠르게
    const pad = 8,
      bh = 20;
    inkPanel(pad, pad, W - pad * 2, bh, 6, 0.9);
    const xw = (W - pad * 2 - 6) * clamp(p.xp / p.need, 0, 1);
    if (xw > 4) {
      ctx.fillStyle = 'rgba(63,111,99,0.55)';
      rr(pad + 3, pad + 3, xw, bh - 6, 4);
      ctx.fill();
    }
    label(
      lvCapped() && p.stage < 4
        ? `Lv ${p.lv} 최고 · 진화하면 더 자란다`
        : `Lv ${p.lv}  ${G.sky ? (G.sky.real ? '' : '임시 ') + D.DRAGONS[G.sky.id].name : curName()}`,
      pad + 10,
      pad + 16,
      15,
      lvCapped() && p.stage < 4 ? '#ffe27a' : undefined
    );
    /* v26 */ label(
      G.sky
        ? `하늘 길 · ${G.sky.si + 1}구간`
        : p.stage < 4
          ? G.gate.on
            ? '우두머리를 잡으면 성장'
            : `다음 성장 ${nextYear()}년`
          : G.endless
            ? `끝없는 길 +${fmtY(G.year - D.WIN_YEAR)}년`
            : G.gate.on
              ? '우두머리를 잡으면 천 년'
              : `${D.WIN_YEAR}년까지 ${Math.max(0, D.WIN_YEAR - Math.floor(G.year))}년`,
      W - pad - 10,
      pad + 16,
      14,
      '#ffe9a8',
      'right'
    );
    if (!G.sky && !G.skyAsc) {
      const yr = shownYear(),
        bw = Math.min(150, W * 0.36),
        bx = (W - bw) / 2,
        by = pad + bh + 3;
      label(`${G.endless ? fmtY(yr) : yr}년`, W / 2, pad + bh + 34, 30, G.warp ? '#ffe27a' : G.endless ? '#ffe9a8' : '#fff', 'center');
      ctx.fillStyle = 'rgba(246,238,220,0.9)';
      rr(bx, by, bw, 7, 3);
      ctx.fill();
      ctx.strokeStyle = 'rgba(35,30,26,0.8)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      const fw = (bw - 2) * (G.endless ? ((yr - D.WIN_YEAR) % 100) / 100 : clamp(yr / 1000, 0, 1));
      if (fw > 2) {
        ctx.fillStyle = G.endless ? '#c8952e' : '#b0402c';
        rr(bx + 1, by + 1, fw, 5, 2);
        ctx.fill();
      }
      if (ON71 && !G.endless) {
        // v71: 이 단계 우두머리가 나올 자리 = 막대 안 먹 눈금 + 붉은 점(나오면 밝은 점이 깜빡). 잡으면 사라짐
        const st = p.stage,
          tx = bx + 1 + ((bw - 2) * bossYear(st)) / 1000;
        if (!G.gate.beat[st] && nextYear() > G.gate.pass) {
          const on = G.boss && G.boss.tier === st,
            k = on ? 0.5 + 0.5 * Math.sin(G.t * 5) : 0;
          ctx.strokeStyle = '#1d1a18';
          ctx.lineCap = 'round';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(tx - 0.4, by - 1.5);
          ctx.lineTo(tx + 0.4, by + 8.5);
          ctx.stroke();
          ctx.fillStyle = '#1d1a18';
          ctx.beginPath();
          ctx.arc(tx, by + 3.6, 3.5 + k * 0.6, 0, TAU);
          ctx.fill();
          ctx.fillStyle = on ? '#f6ead2' : '#c8462f';
          ctx.beginPath();
          ctx.arc(tx, by + 3.6, 1.9 + k * 0.5, 0, TAU);
          ctx.fill();
        }
      }
    }
    {
      const hr = clamp(p.hp / p.maxHp, 0, 1),
        hw = Math.min(118, W * 0.28),
        hx = pad,
        hy = pad + bh + 3,
        blink = hr < 0.3 && Math.sin(G.t * 10) > 0; // v25: 위쪽 정보줄 체력 막대
      ctx.fillStyle = 'rgba(246,238,220,0.92)';
      rr(hx, hy, hw, 8, 3);
      ctx.fill();
      ctx.strokeStyle = 'rgba(35,30,26,0.8)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      if (G.sky && G.hpGhost > hr) {
        ctx.fillStyle = '#e8907c';
        rr(hx + 1 + (hw - 2) * hr, hy + 1, (hw - 2) * (Math.min(1, G.hpGhost) - hr), 6, 2);
        ctx.fill();
      } // v35 B-3: 깎인 만큼 옅은 붉은 꼬리
      if (hr > 0) {
        ctx.fillStyle = hr < 0.3 ? (blink ? '#e0503a' : '#9b2d20') : '#4f7a4f';
        rr(hx + 1, hy + 1, (hw - 2) * hr, 6, 2);
        ctx.fill();
      }
      if (G.sky && G.hitFx > 0) {
        ctx.strokeStyle = `rgba(210,30,20,${Math.min(1, G.hitFx / 0.3)})`;
        ctx.lineWidth = 3;
        rr(hx - 2, hy - 2, hw + 4, 12, 5);
        ctx.stroke();
      }
    }
    label(`처치 ${G.kills}`, pad + 4, pad + bh + 28, 17);
    {
      const cn = G.coins + G.bosses * 25 + (G.jinGold || 0),
        cy = pad + bh + 84;
      cellDraw(['items', IT.coin], W - pad - 14, cy - 6, 22);
      label(`엽전 +${cn}`, W - pad - 28, cy, 15, '#ffe9a8', 'right');
    }
    const ks = Object.keys(G.skills),
      sz = W < 520 ? 30 : 36;
    let iy = pad + bh + 36;
    const hy0 = iy;
    let hx1 = pad,
      hx2 = pad,
      hp2 = null,
      hy2 = iy; /* v52c */
    for (const kind of ['w', 'p']) {
      let ix = pad;
      // v70: 1부 공격 줄 = 공격 카드 → 먹 세로획 → 조합 칸 둘(낙관빛 겹테, 빈 칸은 옅은 테만)
      const e7 = kind === 'w' && !!EL72(), // v72 하늘 판: 전용 → 먹 세로획 → 속성 기술 → 조합(겹테)
        cn = kind === 'w' && SLOT70 && (!G.sky || e7) ? D.COMBO.slots : 0,
        ks2 = e7
          ? ks.filter((k) => D.SKILLS[k].sky).concat(ks.filter(el72Of), ks.filter(isCombo))
          : cn
            ? ks.filter((k) => !isCombo(k)).concat(ks.filter(isCombo))
            : ks,
        cs = cn ? ks.filter(isCombo).length : 0;
      let bar = 0;
      const cBar = () => {
        if (bar) return;
        bar = 1;
        ctx.globalAlpha = 0.6;
        ctx.fillStyle = '#2a241d';
        rr(ix + 0.5, iy + 4, 2, sz - 8, 1);
        ctx.fill();
        ctx.globalAlpha = 1;
        ix += 6;
      };
      const cFrame = (on) => {
        ctx.globalAlpha = on ? 1 : 0.45;
        ctx.strokeStyle = on ? '#9b2d20' : '#4a3a2a';
        ctx.lineWidth = on ? 2 : 1.2;
        rr(ix + 1, iy + 1, sz - 2, sz - 2, 5);
        ctx.stroke();
        ctx.globalAlpha = 1;
      };
      for (const k of ks2) {
        const sk = D.SKILLS[k];
        if (sk.kind !== kind) continue;
        if ((cn && isCombo(k)) || (e7 && el72Of(k))) cBar();
        if (ix + sz > W - 112) {
          ix = pad;
          iy += sz + 4;
        }
        /* v25: 오른쪽 ♪·Ⅱ·엽전 자리를 비우고 줄바꿈 */ const nic = NIC.get(sk.icon),
          sic = nic || sk.icon,
          i = sic ? sic[1] : 0,
          cp = 13;
        inkPanel(ix, iy, sz, sz, 5, 0.92);
        if (sk.it !== undefined) cellDraw(['items', sk.it], ix + sz / 2, iy + sz / 2, sz - 6);
        else if (!nic && (sk.ink || sk.flt))
          ctx.drawImage(skIcon(k, sk), cp, cp, 96 - cp * 2, 96 - cp * 2, ix + 2.5, iy + 2.5, sz - 5, sz - 5); /* v50: 미리 칠한 칸 */
        else
          ctx.drawImage(
            A['icons' + sic[0]],
            (i % 4) * 96 + cp,
            ((i / 4) | 0) * 96 + cp,
            96 - cp * 2,
            96 - cp * 2,
            ix + 2.5,
            iy + 2.5,
            sz - 5,
            sz - 5
          );
        if (cn && isCombo(k)) cFrame(1);
        label(String(G.skills[k]), ix + sz - 3, iy + sz - 2, 13, '#ffe27a', 'right');
        ix += sz + 4;
        hx2 = Math.max(hx2, ix);
        hy2 = iy + sz;
        if (iy === hy0) hx1 = ix;
      }
      for (let i = cs; i < (e7 ? cs : cn); i++) {
        // v72 하늘 판은 빈 조합 칸을 그리지 않음
        cBar();
        if (ix + sz > W - 112) break;
        inkPanel(ix, iy, sz, sz, 5, 0.4);
        cFrame(0);
        ix += sz + 4;
        hx2 = Math.max(hx2, ix);
        hy2 = iy + sz;
        hx1 = ix;
      }
      if (kind === 'p') hp2 = [ix, iy];
      iy += sz + 4;
    }
    if (hx2 > pad) {
      if (hx1 + 14 <= W - 106) {
        inkPanel(hx1, hy0, 14, sz, 4, 0.92);
        label('›', hx1 + 7, hy0 + sz / 2 + 6, 17, '#7a2a1c', 'center');
        hx2 = Math.max(hx2, hx1 + 18);
      } /* v52c: 누르면 '지닌 기술' 창 */ else if (SLOT70 && (!G.sky || EL72()) && hp2) {
        // v70: 첫 줄이 다 찼으면 강화 줄 끝에
        inkPanel(hp2[0], hp2[1], 14, sz, 4, 0.92);
        label('›', hp2[0] + 7, hp2[1] + sz / 2 + 6, 17, '#7a2a1c', 'center');
        hy2 = Math.max(hy2, hp2[1] + sz);
      }
      const m = 46 / Math.min(1, BOXK || 1);
      HBOX = [0, hy0 - 6, Math.max(m, hx2), Math.max(m, hy2 - hy0 + 10)];
    } else HBOX = null;
    if (!tipDone && state === 'play' && !dbg.bot && G.t > 8 && ks.length > 1 && $('story').style.display !== 'block') {
      tipSeen();
      toast('기술 아이콘을 누르면 지닌 기술을 볼 수 있어요');
    }
    if (G.boss) {
      const bw = Math.min(520, W - 40),
        bx = (W - bw) / 2,
        by = H - 46;
      inkPanel(bx, by, bw, 18, 5, 0.9);
      ctx.fillStyle = '#a8322a';
      const w2 = (bw - 6) * clamp(G.boss.hp / G.boss.maxHp, 0, 1);
      if (w2 > 4) {
        rr(bx + 3, by + 3, w2, 12, 3);
        ctx.fill();
      }
      label(G.boss.d.name, W / 2, by - 8, 18, '#ffd9c9', 'center');
    }
    if (G.gate.on && !G.sky && !G.banner && $('story').style.display !== 'block') drawGate(W / 2, iy + 6); // 기술 칸 바로 아래. 띠·이야기가 떠 있으면 잠깐 숨김
    if (HID) HID.hud(W, H, iy); /* 조사_히든 */
    ARW = [];
    drawMarkArrow();
    drawRiftArrow();
    drawFoeArrows(); /* M1: 기운 터·시간의 틈 화살표 자리(ARW)를 피해 우두머리·강적 화살표 */
    if (G.banner) {
      const a = clamp(G.banner.t, 0, 1),
        sb = $('story'),
        by0 =
          sb.style.display === 'block'
            ? Math.max(H * 0.2, (sb.getBoundingClientRect().bottom - (BOXED ? $('app1').getBoundingClientRect().top : 0)) / BOXK + 40)
            : H * 0.2;
      ctx.globalAlpha = a * LOWA * LOWA;
      let fs = Math.min(28, W / 16);
      ctx.font = `${fs}px ${FONT}`;
      let tw = ctx.measureText(G.banner.text).width + 40;
      if (tw > W - 16) {
        fs *= (W - 16) / tw;
        tw = W - 16;
      }
      inkPanel((W - tw) / 2, by0 - fs, tw, fs * 1.7, 8, 0.94);
      if (G.banner.warn) {
        ctx.strokeStyle = 'rgba(150,40,26,0.9)';
        ctx.lineWidth = 2.2;
        rr((W - tw) / 2, by0 - fs, tw, fs * 1.7, 8);
        ctx.stroke();
      }
      label(G.banner.text, W / 2, by0 + fs * 0.2, fs, G.banner.warn ? '#7a2a1c' : '#2b2622', 'center');
      ctx.globalAlpha = 1;
    }
    if (joy.on) {
      ctx.strokeStyle = 'rgba(35,30,26,0.35)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(joy.ox, joy.oy, 46, 0, TAU);
      ctx.stroke();
      const dx = joy.x - joy.ox,
        dy = joy.y - joy.oy,
        d = Math.hypot(dx, dy) || 1,
        m = Math.min(d, 46);
      ctx.fillStyle = 'rgba(35,30,26,0.3)';
      ctx.beginPath();
      ctx.arc(joy.ox + (dx / d) * m, joy.oy + (dy / d) * m, 20, 0, TAU);
      ctx.fill();
    }
  }
  // v25: 구간별 시간 재기 (dbg.prof 일 때만, 시험용) — PROF[구간] 누적 ms
  const PROF = {};
  let pmT = 0;
  const PFM = (k) => {
    if (!dbg.prof) return;
    const t = performance.now();
    PROF[k] = (PROF[k] || 0) + t - pmT;
    pmT = t;
  };
  function render() {
    if (!G) return;
    if (dbg.prof) pmT = performance.now();
    drawWorld();
    PFM('player');
    if (!(dbg.skip || {}).hud) drawHud();
    PFM('hud');
    if (G.dice) drawDice();
    drawTurn();
    if (G.sky || G.skyAsc) {
      skyDrawOver();
      skySyncBtn();
    }
    PFM('etc');
  }

  // ---------- 지도 속 이야기 ----------
  // 단계마다 '기억'이 놓인 장소 3곳이 화면 밖에 생긴다. 화면 가장자리 화살표가 가장 가까운 곳을 가리킨다.
  // ---------- v39 이야기 손질 (01h): 후보 고르기 · 숨은 터 · 글 상자 시간/옅어짐 · 보상 줄 ----------
  const SR = D.STORY_RULE || {};
  {
    const v = parseFloat(new URLSearchParams(location.search).get('storyp'));
    if (isFinite(v)) SR.hiddenP = v;
  } // 시험: ?storyp=1 이면 숨은 터 늘 나옴
  let srndS = 1; // 판 난수(Math.random)와 따로 — 같은 씨앗 판의 흐름을 건드리지 않음. 저장의 storyRoll 로 판마다 바뀜
  const srnd = () => {
    srndS = (srndS + 0x6d2b79f5) | 0;
    let t = srndS;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const storyAll = (ch) => ch.marks.concat(ch.more || []);
  // v47 까치의 소문: 기운 터를 풀 때 부름. 난수는 이야기 전용 srnd 만(터 자리는 storyPick 이 씨앗을 새로 심으므로 영향 없음), 판 상태는 G.rumorN 만 씀

  function rumorHeld(key) {
    if (key === 'h_trinity') return (HID ? HID.triN() : G.evoN) > 0;
    const d = D.SKILLS[key.slice(2)];
    if (d.base) return lvOf(d.base) > 0 || lvOf(d.with) > 0;
    const w = elWeights();
    return Object.keys(d.req).some((e) => w[e] > 0);
  }
  function rumorRoll() {
    if (!D.RUMOR) return '';
    const R = D.RUMOR,
      sv = save(),
      L = sv.lore || {};
    if ((G.rumorN || 0) >= R.perRun) return '';
    const c = Object.keys(R.text).filter((k) => !L[k] && !sv.rumor[k] && (k === 'h_trinity' ? HID : D.SKILLS[k.slice(2)]));
    if (!c.length) return '';
    if (srnd() >= R.p && sv.rumorMiss < R.miss) {
      sv.rumorMiss++;
      Store.save();
      return '';
    }
    const q = c.map((k) => (rumorHeld(k) ? R.held : 1));
    let x = srnd() * q.reduce((a, b) => a + b, 0),
      i = 0;
    for (; i < c.length - 1; i++) {
      x -= q[i];
      if (x <= 0) break;
    }
    G.rumorN = (G.rumorN || 0) + 1;
    sv.rumorMiss = 0;
    sv.rumor[c[i]] = 1;
    Store.save();
    return R.lead + R.text[c[i]];
  }
  function rumorEl(b, text) {
    let r = b.querySelector('.rm');
    if (!r) {
      r = document.createElement('div');
      r.className = 'rm';
      r.style.cssText = 'margin-top:8px;font-size:14px;line-height:1.5;color:#3d5a52';
      b.querySelector('.sx').after(r);
    }
    r.textContent = text || '';
    r.style.display = text ? '' : 'none';
  }
  function storyPick(st) {
    const sv = save(),
      seen = sv.story || {},
      ch = D.STORY[st];
    sv.storyRoll = (sv.storyRoll || 0) + 1;
    srndS = (sv.storyRoll * 7919 + st * 104729 + 17) | 0;
    const pool = storyAll(ch)
        .map((m) => [m, srnd()])
        .sort((a, b) => a[1] - b[1])
        .map((q) => q[0]),
      out = [],
      kc = {},
      n = Math.min(SR.pick || 3, pool.length);
    const take = (ok) => {
      for (const m of pool)
        if (out.length < n && !out.includes(m) && ok(m)) {
          out.push(m);
          kc[m.kind] = (kc[m.kind] || 0) + 1;
        }
    };
    take((m) => !seen[m.id] && !kc[m.kind]);
    take((m) => !seen[m.id] && (kc[m.kind] || 0) < 2);
    take((m) => !kc[m.kind]);
    take((m) => (kc[m.kind] || 0) < 2);
    take(() => true); // 못 본 것 먼저, 같은 종류 2곳까지
    return out;
  }
  function storyHidden(st, dc, SCR, RD, done) {
    const ch = D.STORY[st],
      H = ch.hidden || [];
    if (!H.length || srnd() >= (SR.hiddenP || 0)) return;
    const seen = save().story || {};
    const cand = H.filter((m) => !seen[m.id]),
      m = (cand.length ? cand : H)[Math.floor(srnd() * (cand.length || H.length))],
      idx = m.art[1],
      mm = DECO[dc.sheet][idx];
    const sz = (idx >= 4 ? Math.max(...dc.solid) : Math.max(...dc.pass) * 1.5) * 1.3,
      k = sz / 374;
    let x = 0,
      y = 0;
    for (let tr = 0; tr < 24; tr++) {
      const a = srnd() * TAU,
        d = SCR * (1.3 + srnd() * 0.9);
      x = G.p.x + Math.cos(a) * d;
      y = G.p.y + Math.sin(a) * d;
      if (roadDist(x, y, RD) > RD.w + sz * 0.55 && done.every((q) => Math.hypot(q[0] - x, q[1] - y) >= SCR * 1.5)) break;
    }
    done.push([x, y]);
    G.marks.push({
      m,
      st,
      mark: true,
      hidden: true,
      found: false,
      born: G.t,
      x,
      y,
      sheet: dc.sheet,
      idx,
      solid: idx >= 4,
      s: sz,
      k,
      fl: false,
      w: mm[0] * k,
      h: mm[1] * k,
      kind: 'find',
      prog: 0,
      hinted: true
    });
  }
  const storyMs = (text) => 1000 * clamp((SR.base || 3) + (text || '').length * (SR.per || 0.12), SR.min || 5, SR.max || 14);
  const storyHint = (mk) => (mk.m.hint ? mk.m.hint + '  · 풀면 기운이 모인다' : `기운 터 「${mk.m.name}」 — 닿으면 기운이 모인다`);
  function storyIcon(it) {
    const c = document.createElement('canvas');
    c.width = c.height = 40;
    c.style.cssText = 'width:20px;height:20px;vertical-align:-5px;margin-right:2px';
    if (A.items) c.getContext('2d').drawImage(A.items, it * 96, 0, 96, 96, 0, 0, 40, 40);
    return c;
  }
  function storyRewEl(b, rows) {
    let r = b.querySelector('.sr');
    if (!r) {
      r = document.createElement('div');
      r.className = 'sr';
      r.style.cssText =
        'margin-top:8px;padding-top:6px;border-top:1px dashed rgba(122,42,28,.35);font-size:14px;line-height:1.7;color:#7a2a1c';
      b.append(r);
    }
    r.textContent = '';
    r.style.display = rows && rows.length ? 'block' : 'none';
    for (const row of rows || []) {
      const d = document.createElement('div');
      row.forEach(([it, t], i) => {
        const s = document.createElement('span');
        s.style.whiteSpace = 'nowrap';
        if (i) s.append(' · ');
        if (it >= 0) s.append(storyIcon(it));
        s.append(t);
        d.append(s);
      });
      r.append(d);
    }
  }
  function placeMarks() {
    G.needMarks = false;
    for (const e of G.enemies) if (e.prop) e.dead = true; /* v28: 지난 장의 먹 덩어리 치움 */
    const st = G.p.stage,
      ch = D.STORY[st],
      dc = D.DECOR[st],
      z = zoomBase * G.zoomRel,
      SCR = Math.max(W, H) / z,
      base = rand(TAU),
      done = [];
    G.markScr = SCR;
    const ML = storyPick(st),
      NM = ML.length,
      RD = ROAD(D.STAGES[st].S); /* v39: 후보 6곳 중 3곳 */
    G.marks = ML.map((m, i) => {
      const idx = m.art[1],
        sheet = dc.sheet,
        mm = DECO[sheet][idx];
      const sz = (idx >= 4 ? Math.max(...dc.solid) : Math.max(...dc.pass) * 1.5) * 1.3,
        k = sz / 374;
      let x = 0,
        y = 0;
      for (let tr = 0; tr < 24; tr++) {
        const a = base + (i * TAU) / NM + rand(-0.35, 0.35),
          d = SCR * rand(1.5, 2.2);
        x = G.p.x + Math.cos(a) * d;
        y = G.p.y + Math.sin(a) * d;
        if (roadDist(x, y, RD) > RD.w + sz * 0.55 && done.every((q) => Math.hypot(q[0] - x, q[1] - y) >= SCR * 2)) break;
      } // 길 위 금지, 기운 터끼리 화면 2장 이상
      done.push([x, y]);
      return {
        m,
        st,
        mark: true,
        found: false,
        born: G.t,
        x,
        y,
        sheet,
        idx,
        solid: idx >= 4,
        s: sz,
        k,
        fl: false,
        w: mm[0] * k,
        h: mm[1] * k,
        kind: m.kind || 'find',
        prog: 0,
        hinted: false
      };
    });
    storyHidden(st, dc, SCR, RD, done); /* v39: 숨은 터 — 따로 둔 난수(srnd)만 씀 */
    for (const mk of G.marks) if (mk.kind === 'brk') mk.prop = spawnProp(mk);
    /* v28: 장 도입은 부탁을 했든 안 했든 맵에 들어설 때 늘 뜬다 — 처음 보는 장은 긴 글, 두 번째부터는 띠 한 줄 */
    const sv = save();
    sv.seen = sv.seen || {};
    if (!sv.seen[st]) {
      sv.seen[st] = 1;
      Store.save();
      showStory(ch.title, ch.intro, 5200);
    } else G.banner = { text: ch.introShort || ch.title, t: 2.8 };
  }
  // v28 깨기: 터에 붙은 먹 덩어리 = 움직이지도 때리지도 않는 과녁. 적 목록에 넣어 자동 공격이 그대로 맞히되 처치·기운 사냥·잡귀 임무에는 세지 않음 (e.prop)
  function spawnProp(mk) {
    const st = mk.st,
      T = D.TIER[st],
      top = Math.max(
        ...Object.values(D.ENEMIES)
          .filter((d) => d.tier === st)
          .map((d) => d.hp)
      ),
      hp = top * T.hp * D.DIFFICULTY.hp(dT()) * D.QUEST.brkHp;
    const e = {
      prop: mk,
      type: 'prop',
      d: {},
      mk: null,
      oct: 2,
      col: 0,
      tier: st,
      x: mk.x,
      y: mk.y,
      hp,
      maxHp: hp,
      spd: 0,
      r: mk.s * 0.3,
      size: mk.s * 0.6,
      dmg: 0,
      xp: 0,
      flash: 0,
      kx: 0,
      ky: 0,
      face: 1,
      ph: 0,
      shot: 1e9,
      hitCd: {},
      boss: false,
      dead: false,
      born: G.t,
      burn: 0,
      burnDps: 0,
      slow: 0,
      stun: 0,
      el: 'none'
    };
    G.enemies.push(e);
    return e;
  }
  const mkFade = (mk) => (mk.born === undefined ? 1 : Math.max(0, Math.min(1, (G.t - mk.born) / 0.6))); // v27b: 터가 놓인 뒤 0.6초 동안 0 → 1
  function nearMarkA(o) {
    if (!G.marks) return 1;
    let a = 1;
    for (const mk of G.marks) {
      const r = mk.s * 0.55 + o.s * 0.35,
        dx = o.x - mk.x,
        dy = o.y - mk.y;
      if (dx * dx + dy * dy < r * r) a = Math.min(a, 1 - mkFade(mk));
    }
    return a;
  } // v27b: 터 둘레 장식은 사라지기 전 0.6초 옅어짐
  function nearMark(o) {
    if (!G.marks) return false;
    for (const mk of G.marks) {
      const r = mk.s * 0.55 + o.s * 0.35,
        dx = o.x - mk.x,
        dy = o.y - mk.y;
      if (dx * dx + dy * dy < r * r) return true;
    }
    return false;
  }
  function checkMarks(dt) {
    const p = G.p,
      Q = D.QUEST,
      live = !G.evo && !G.turn && !G.win && !G.warp;
    for (const mk of G.marks) {
      if (mk.found) continue;
      if (
        !mk.hinted &&
        VW > 0 &&
        Math.abs(mk.x - p.x) < VW * 0.5 * Q.hintR &&
        Math.abs(mk.y - p.y) < VH * 0.5 * Q.hintR &&
        !(G.banner && G.banner.warn)
      ) {
        mk.hinted = true;
        G.banner = { text: storyHint(mk), t: 3, hint: 1 };
      } /* v28: 다가가면 뜨는 한 줄 */
      if (mk.kind === 'stay') {
        const r = mk.s * Q.stayR + 24 * G.S,
          inn = dist2(p.x, p.y, mk.x, mk.y) < r * r;
        mk.inn = inn;
        if (live) mk.prog = inn ? mk.prog + dt : Math.max(0, mk.prog - Q.stayDecay * dt);
        if (mk.prog >= (mk.m.sec || 3)) findMark(mk);
      } /* 원 밖이면 멈춤 (stayDecay = 0) */
      else if (mk.kind === 'brk') {
        if (mk.prop && mk.prop.dead && mk.prop.hp <= 0) findMark(mk);
      } else {
        const r = mk.s * 0.42 + 24 * G.S;
        if (dist2(p.x, p.y, mk.x, mk.y) < r * r) findMark(mk);
      }
    }
  }
  function findMark(mk) {
    const p = G.p,
      sv = save(),
      m = mk.m;
    mk.found = true;
    sv.story = sv.story || {};
    const isNew = !sv.story[m.id];
    sv.story[m.id] = 1;
    sv.stats.story = D.STORY.reduce((n, ch) => n + storyAll(ch).filter((q) => sv.story[q.id]).length, 0);
    sv.stats.storyH = D.STORY.reduce((n, ch) => n + (ch.hidden || []).filter((q) => sv.story[q.id]).length, 0);
    Store.save(); /* 보통 터 30곳을 셈(업적 5·15 그대로), 숨은 터는 따로 */
    if (G.banner && G.banner.hint) G.banner = null;
    G.mkKind = G.mkKind || {};
    G.mkKind[mk.kind] = (G.mkKind[mk.kind] || 0) + 1;
    const inv = 1.2 + (isNew ? SR.readInv || 0 : 0);
    burst(mk.x, mk.y - mk.h * 0.3, 30, 'gold', 260 * G.S, 6 * G.S, 0.9);
    G.fx.push({ k: 'ring', x: mk.x, y: mk.y, t: 0.6, d: 0.6, s: mk.s * 0.9 });
    sfx('level');
    if (mk.hidden) {
      const H = SR.hidden || {},
        el = KI5.includes(p.form) ? p.form : undefined,
        nk = isNew ? H.kiFirst || 0 : 0,
        nc = isNew ? 0 : H.coinAgain || 0;
      p.inv = Math.max(p.inv, inv);
      for (let i = 0; i < nk; i++) dropKi(mk.x, mk.y, el);
      G.coins += nc;
      G.hidFound = (G.hidFound || 0) + 1; /* 숨은 터: 처음이면 주 속성 기운 kiFirst, 다시면 엽전 coinAgain. 상자 셈에 안 넣음 */
      showStory('숨은 이야기 · ' + m.name, isNew ? m.text : '', isNew ? 0 : SR.short * 1000, [
        isNew
          ? [
              [IT.gemR, `${el ? D.ELEMENTS[el].name + ' ' : ''}기운 조각 +${nk}`],
              [-1, '처음 찾은 숨은 이야기']
            ]
          : [[IT.coin, `엽전 +${nc}`]]
      ]);
      return;
    }
    p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.2);
    addXp((p.need * 0.3) / G.stat.xp);
    p.inv = Math.max(p.inv, inv);
    G.marksFound = (G.marksFound || 0) + 1;
    for (let i = 0; i < KI.mark; i++) dropKi(mk.x, mk.y);
    const MN = G.marks.filter((q) => !q.hidden),
      n = MN.filter((q) => q.found).length,
      NM = MN.length,
      rows = [
        [
          [IT.heart, '체력 +20%'],
          [IT.gemB, '경험치 +30%'],
          [IT.gemR, `기운 조각 +${KI.mark}`]
        ]
      ],
      cg = 20 + p.stage * 10;
    if (n === NM) {
      G.gems.push(ck74({ x: mk.x, y: mk.y + mk.s * 0.2, v: 0, it: IT.chest, kind: 'chest', tier: p.stage, pull: false })); // v74c: 관문 동안 떨어진 상자 표시
      G.coins += cg;
      rows.push([
        [IT.chest, '보물 상자'],
        [IT.coin, `엽전 +${cg}`]
      ]);
      setTimeout(
        () => {
          if (G && state === 'play')
            G.banner = { text: `${D.STORY[mk.st].title.split(' · ')[1]}의 기운 터를 모두 풀었다! 보물 상자`, t: 3.2 };
        },
        isNew ? 2500 : 0
      );
    }
    const rum = rumorRoll();
    /* v47 */ if (isNew) showStory(m.name + (n < NM ? `  (${n}/${NM})` : ''), m.text, 0, rows, rum);
    else showStory(`기운 터: ${m.name} (${n}/${NM})`, '', SR.short * 1000, rows, rum);
  }
  function drawMark(o) {
    const t = G.t,
      f = mkFade(o);
    if (f <= 0) return;
    if (!o.found && o.hidden) {
      ctx.save();
      ctx.translate(o.x, o.y);
      ctx.scale(1, 0.34);
      ctx.lineWidth = 6 * G.S;
      ctx.strokeStyle = `rgba(214,170,60,${(0.35 + 0.2 * Math.sin(t * 2.4)) * f})`;
      ctx.beginPath();
      ctx.arc(0, 0, o.s * 0.55, 0, TAU);
      ctx.stroke();
      ctx.lineWidth = 2 * G.S;
      ctx.beginPath();
      ctx.arc(0, 0, o.s * 0.68, 0, TAU);
      ctx.stroke();
      ctx.restore();
    } /* v39 숨은 터: 옅은 금빛 고리 */ else if (!o.found)
      inkMark(
        1,
        o.x,
        o.y,
        o.s * (1.15 + 0.04 * Math.sin(t * 3)),
        0,
        (0.42 + 0.06 * Math.sin(t * 3)) * f,
        0.34
      ); /* v27b: f = 놓인 뒤 0.6초 먹 번짐 */ // 기억 장소: 바닥 먹 원 (inkmark 줄 1)
    shadow(o.x, o.y, o.s * 0.34, 0.25 * f);
    drawDeco(o, (o.found ? 0.8 : 1) * f);
    if (!o.found && o.kind === 'stay') {
      const S = G.S,
        r = o.s * D.QUEST.stayR + 24 * S,
        q = clamp(o.prog / (o.m.sec || 3), 0, 1);
      ctx.save();
      ctx.globalAlpha = f;
      ctx.translate(o.x, o.y);
      ctx.scale(1, 0.62);
      ctx.lineCap = 'round'; /* v28 머물기: 먹 원 + 금빛 진행 고리 */
      ctx.lineWidth = 5 * S;
      ctx.strokeStyle = `rgba(43,38,34,${o.inn ? 0.42 : 0.26})`;
      ctx.setLineDash([12 * S, 9 * S]);
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, TAU);
      ctx.stroke();
      ctx.setLineDash([]);
      if (q > 0) {
        ctx.lineWidth = 8 * S;
        ctx.strokeStyle = 'rgba(232,190,70,0.95)';
        ctx.beginPath();
        ctx.arc(0, 0, r, -Math.PI / 2, -Math.PI / 2 + TAU * q);
        ctx.stroke();
      }
      ctx.restore();
      ctx.globalAlpha = 1;
    }
    if (!o.found && o.kind === 'brk' && o.prop && !o.prop.dead) {
      const e = o.prop,
        q = clamp(e.hp / e.maxHp, 0, 1),
        S = G.S,
        fl = e.flash > 0 ? 1 : 0; /* v28 깨기: 터를 덮은 먹 덩어리 + 체력 막대 */
      blob(o.x, o.y - o.h * 0.35, o.s * (0.22 + 0.2 * q), o.s * (0.2 + 0.16 * q), fl ? '#4a3c30' : '#1d1a18', (0.6 + 0.2 * q) * f);
      blob(
        o.x - o.s * 0.12,
        o.y - o.h * 0.5,
        o.s * 0.12 * (0.4 + q),
        o.s * 0.1 * (0.4 + q),
        '#1d1a18',
        0.5 * q * f
      ); /* v27b: f = 놓인 뒤 0.6초 먹 번짐 */
      const bw = o.s * 0.5,
        bx = o.x - bw / 2,
        by = o.y + 10 * S;
      ctx.globalAlpha = f;
      ctx.fillStyle = 'rgba(30,20,20,0.7)';
      ctx.fillRect(bx - S, by - S, bw + 2 * S, 7 * S);
      ctx.fillStyle = '#e8be46';
      ctx.fillRect(bx, by, bw * q, 5 * S);
      ctx.globalAlpha = 1;
    }
    if (!o.found)
      for (let i = 0; i < 3; i++) {
        const a = t * 1.3 + (i * TAU) / 3;
        glow('gold', o.x + Math.cos(a) * o.s * 0.4, o.y - o.h * 0.5 + Math.sin(a * 1.7) * o.s * 0.15 - o.s * 0.2, o.s * 0.07, 0.8 * f);
      }
  }
  // 시간의 틈 (줍는 것 칸 8 + 옅은 먹 고리). 남은 시간은 먹 고리 길이로
  function drawRift(r) {
    const S = G.S,
      k = r.t / r.d,
      pulse = 1 + 0.06 * Math.sin(G.t * 6);
    shadow(r.x, r.y + r.r * 0.3, r.r * 1.2, 0.25);
    ctx.fillStyle = 'rgba(60,52,70,0.12)';
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r * 1.6 * pulse, r.r * 1.2 * pulse, 0, 0, TAU);
    ctx.fill();
    const rs = r.r * 2.7 * pulse,
      ry = r.y + Math.sin(G.t * 3) * 3 * S;
    if (!LOWFX) cellDraw(['items', IT.rift], r.x, ry, rs * 1.25, false, 0, 0.95, '#f8f1e2');
    cellDraw(['items', IT.rift], r.x, ry, rs, false, Math.sin(G.t * 1.2) * 0.15);
    ctx.strokeStyle = 'rgba(35,30,26,0.7)';
    ctx.lineWidth = 3 * S;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r * 1.75, r.r * 1.3, 0, -Math.PI / 2, -Math.PI / 2 + TAU * k);
    ctx.stroke();
  }
  function inkMark(row, x, y, size, rot, alpha, sy = 1) {
    const c = 192,
      fr = ((G.t * 6) | 0) % 4;
    ctx.save();
    ctx.translate(x, y);
    if (sy !== 1) ctx.scale(1, sy);
    if (rot) ctx.rotate(rot);
    ctx.globalAlpha = alpha;
    ctx.drawImage(A.inkmark, fr * c, row * c, c, c, -size / 2, -size / 2, size, size);
    ctx.restore();
    ctx.globalAlpha = 1;
  }
  function drawRiftArrow() {
    if (!G.rift || G.evo) return;
    const r = G.rift,
      z = zoomBase * G.zoomRel,
      sx = (r.x - G.cam.x) * z + W / 2,
      sy = (r.y - G.cam.y) * z + H / 2,
      m = 30,
      topM = 120;
    if (sx > m && sx < W - m && sy > topM && sy < H - m) return;
    const cx = W / 2,
      cy = (H + topM) / 2,
      dx = sx - cx,
      dy = sy - cy,
      k = Math.min((W / 2 - m) / Math.max(1e-6, Math.abs(dx)), ((H - topM) / 2 - m) / Math.max(1e-6, Math.abs(dy))),
      ax = cx + dx * k,
      ay = cy + dy * k;
    ARW.push([ax, ay]);
    const an = Math.atan2(dy, dx);
    ctx.fillStyle = 'rgba(246,238,220,0.9)';
    ctx.beginPath();
    ctx.arc(ax, ay, 15, 0, TAU);
    ctx.fill();
    inkMark(0, ax + Math.cos(an) * 10, ay + Math.sin(an) * 10, 50, an, 0.88);
    cellDraw(['items', IT.rift], ax, ay, 26);
  }
  // M1 (v40 후보): 화면 밖 우두머리·강적 위치 — 기운 터·시간의 틈과 같은 꼴(한지 원 + 먹 화살 획). 우두머리 = 크고 붉은 테 + 뿔 표식, 강적 = 작고 금빛 테 + 금빛 점.
  //  우두머리 먼저, 그다음 가까운 강적 — 모두 합쳐 3개까지. 몸 가운데가 화면 안에 들면 사라짐. 위 HUD(120)·아래 우두머리 체력 막대(66)는 비움. 1부만(하늘 판 X). 그림만 — 난수·갱신을 건드리지 않음
  let ARW = []; // ARW = 이번 그림에서 이미 놓인 가장자리 화살표 자리(기운 터 것은 아래 0/3 글씨까지 덮게 12 내림)
  function drawFoeArrows() {
    if (!G || G.sky || G.skyAsc || G.evo || G.win) return;
    const p = G.p,
      z = zoomBase * G.zoomRel,
      m = 30,
      topM = 120,
      botM = G.boss ? 66 : 30,
      Ls = [];
    for (const e of G.enemies) {
      if (e.dead || e.prop || !(e.boss || e.elite)) continue;
      const sx = (e.x - G.cam.x) * z + W / 2,
        sy = (e.y - e.size * 0.4 - G.cam.y) * z + H / 2;
      if (sx > 8 && sx < W - 8 && sy > 8 && sy < H - 8) continue;
      Ls.push({ e, sx, sy, d: e.boss ? -1 : dist2(e.x, e.y, p.x, p.y) });
    }
    Ls.sort((a, b) => a.d - b.d);
    const cx = W / 2,
      cy = (topM + H - botM) / 2,
      hw = W / 2 - m,
      hh = (H - botM - topM) / 2 - m,
      put = [];
    if (hh <= 0) return;
    for (const q of Ls) {
      if (put.length >= 3) break;
      const dx = q.sx - cx,
        dy = q.sy - cy,
        k = Math.min(hw / Math.max(1e-6, Math.abs(dx)), hh / Math.max(1e-6, Math.abs(dy))),
        an = Math.atan2(dy, dx),
        B = q.e.boss;
      let ax = cx + dx * k,
        ay = cy + dy * k;
      if (put.some((o) => Math.hypot(o[0] - ax, o[1] - ay) < 30)) continue;
      put.push([ax, ay]);
      const r = B ? 19 : 13; /* 같은 쪽 강적 둘이면 가까운 것만 */
      {
        const side = Math.abs(Math.abs(ax - cx) - hw) < 1,
          hit = (x, y) => ARW.some((o) => Math.hypot(o[0] - x, o[1] - y) < 40);
        if (hit(ax, ay))
          for (const st of [42, -42, 84, -84]) {
            const x2 = side ? ax : clamp(ax + st, cx - hw, cx + hw),
              y2 = side ? clamp(ay + st, cy - hh, cy + hh) : ay;
            if (!hit(x2, y2)) {
              ax = x2;
              ay = y2;
              break;
            }
          }
        ARW.push([ax, ay]);
      } /* 기운 터·틈 화살표와 겹치면 가장자리를 따라 비켜 섬 */
      ctx.fillStyle = 'rgba(246,238,220,0.92)';
      ctx.beginPath();
      ctx.arc(ax, ay, r, 0, TAU);
      ctx.fill();
      inkMark(0, ax + Math.cos(an) * r * 0.7, ay + Math.sin(an) * r * 0.7, B ? 64 : 44, an, B ? 0.82 + 0.1 * Math.sin(G.t * 5) : 0.78);
      ctx.lineWidth = B ? 2.6 : 2;
      ctx.strokeStyle = B ? '#a8322a' : '#c8952c';
      ctx.beginPath();
      ctx.arc(ax, ay, r, 0, TAU);
      ctx.stroke();
      if (B) {
        ctx.fillStyle = '#9b2d20';
        ctx.beginPath();
        ctx.arc(ax, ay + 2.5, 6.5, 0, TAU);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(ax - 6, ay - 1);
        ctx.lineTo(ax - 8, ay - 11);
        ctx.lineTo(ax - 1.5, ay - 3);
        ctx.closePath();
        ctx.moveTo(ax + 6, ay - 1);
        ctx.lineTo(ax + 8, ay - 11);
        ctx.lineTo(ax + 1.5, ay - 3);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillStyle = '#c8952c';
        ctx.beginPath();
        ctx.arc(ax, ay, 4.5, 0, TAU);
        ctx.fill();
      }
    }
  }
  function drawMarkArrow() {
    if (!G.marks || G.evo) return;
    const p = G.p,
      z = zoomBase * G.zoomRel;
    let best = null,
      bd = Infinity;
    for (const mk of G.marks)
      if (!mk.found && !mk.hidden) {
        const d = dist2(mk.x, mk.y, p.x, p.y);
        if (d < bd) {
          bd = d;
          best = mk;
        }
      }
    if (!best) return;
    const sx = (best.x - G.cam.x) * z + W / 2,
      sy = (best.y - best.h * 0.4 - G.cam.y) * z + H / 2,
      m = 30,
      topM = 120;
    if (sx > m && sx < W - m && sy > topM && sy < H - m) return;
    const cx = W / 2,
      cy = (H + topM) / 2,
      dx = sx - cx,
      dy = sy - cy,
      k = Math.min((W / 2 - m) / Math.max(1e-6, Math.abs(dx)), ((H - topM) / 2 - m) / Math.max(1e-6, Math.abs(dy))),
      ax = cx + dx * k,
      ay = cy + dy * k,
      an = Math.atan2(dy, dx);
    ARW.push([ax, ay + 12]);
    ctx.fillStyle = 'rgba(246,238,220,0.9)';
    ctx.beginPath();
    ctx.arc(ax, ay, 15, 0, TAU);
    ctx.fill();
    inkMark(0, ax + Math.cos(an) * 10, ay + Math.sin(an) * 10, 50, an, 0.8 + 0.1 * Math.sin(G.t * 4));
    label('✦', ax, ay + 6, 16, '#a8442c', 'center');
    {
      const MN = G.marks.filter((q) => !q.hidden);
      label(`${MN.filter((q) => q.found).length}/${MN.length}`, ax, ay + (ay > H - 60 ? -22 : 32), 13, '#7a2a1c', 'center');
    }
  } // v39: 기운 터 진행
  function showStory(title, text, ms, rew, rum) {
    const b = $('story'),
      sx = b.querySelector('.sx');
    b.querySelector('.st').textContent = title;
    sx.textContent = text || '';
    sx.style.display = text ? '' : 'none';
    rumorEl(b, rum);
    storyRewEl(b, rew); /* v39: 글 길이만큼(3초 + 글자당 0.12초, 5~14초) */
    clearTimeout(showStory.h);
    clearTimeout(showStory.h2);
    const was = b.style.display === 'block' && !b.dataset.closing;
    delete b.dataset.closing;
    b.style.transition = `opacity ${SR.fadeIn}s`;
    if (!was) {
      b.style.opacity = 0;
      b.style.display = 'block';
      void b.offsetWidth;
    }
    b.style.opacity = 1;
    const T = text || rum ? storyMs((text || '') + (rum || '')) : ms || 3200;
    showStory.h = setTimeout(() => {
      b.dataset.closing = 1;
      b.style.transition = `opacity ${SR.fadeOut}s ease-in`;
      b.style.opacity = 0;
      showStory.h2 = setTimeout(() => {
        b.style.display = 'none';
        delete b.dataset.closing;
      }, SR.fadeOut * 1000);
    }, T);
  }
  function hideStory() {
    const b = $('story');
    if (!b) return;
    if (b.style.display !== 'block' || b.dataset.closing) return; /* v39: 누르거나 습격 띠가 뜨면 짧게 옅어지며 닫힘 */
    clearTimeout(showStory.h);
    clearTimeout(showStory.h2);
    b.dataset.closing = 1;
    b.style.transition = `opacity ${SR.close}s`;
    b.style.opacity = 0;
    showStory.h2 = setTimeout(() => {
      b.style.display = 'none';
      delete b.dataset.closing;
    }, SR.close * 1000);
  }

  // ---------- 화면과 영구 성장 ----------
  const ultVis = (id, v) => {
    if (id === 'held') {
      const u = $('skyUlt');
      if (u && u._hero) u._hero.style.visibility = v ? '' : 'hidden';
    }
    /* v52: 여의주 구슬은 버튼 옆 따로 놓인 캔버스(hero.js) */ if (id === 'levelup' || id === 'held') {
      const b = $('skyUlt');
      if (b) b.style.visibility = v ? '' : 'hidden';
    }
  }; // v37(06h): 카드 화면(레벨업·교체)이 떠 있는 동안 필살 버튼 숨김
  const show = (id) => {
      $(id).classList.add('on');
      ultVis(id, false);
    },
    hide = (id) => {
      $(id).classList.remove('on');
      ultVis(id, true);
    };
  const LAYERS = [
    'home',
    'shop',
    'mission',
    'dex',
    'lore',
    'held',
    'orb',
    'ascend',
    'levelup',
    'pause',
    'revive',
    'over',
    'charm',
    'store',
    'mig'
  ];
  function toast(msg) {
    const t = $('toast');
    t.textContent = msg;
    t.style.display = 'block';
    clearTimeout(toast.h);
    toast.h = setTimeout(() => {
      t.style.display = 'none';
    }, 2600);
  }
  function showHome() {
    if (Store.held) Store.release(); // v34b: 시험 모드 판에서 돌아오면 저장을 시험 전 그대로
    if (Store.cloudApply()) {
      migrate65();
      muted = save().sound === false;
      $('btnSound').style.opacity = muted ? 0.45 : 1;
    } // 01c: 계정에서 늦게 온 더 새 기록
    Store.cloudFlush(); // 01c: 홈에 오면 계정 저장에 바로 올림(바뀐 것이 있을 때만)
    {
      const st = Store.takeStatus();
      if (st)
        setTimeout(
          () =>
            toast(
              st === 'cloudin'
                ? '계정에 남은 기록을 불러왔어요'
                : st === 'cloudno'
                ? '계정에 저장할 수 없어 이 기기에만 저장해요'
                : st === 'cloudbig'
                ? '기록이 커서 계정에 저장하지 못했어요 — 이 기기에만 저장해요'
                : st === 'nosave'
                ? '저장할 수 없는 환경이에요. 게임은 할 수 있지만 기록은 남지 않아요'
                : st === 'backup'
                  ? '저장이 깨져 있어 바로 전 저장에서 되살렸어요'
                  : '저장을 읽지 못해 새로 시작해요 (옛 저장은 따로 남겨 두었어요)'
            ),
          400
        );
    }
    if (save().migratedGold !== undefined) {
      const n = save().migratedGold;
      delete save().migratedGold;
      Store.save();
      setTimeout(() => toast(`이전 기록에서 엽전 ${n}개를 가져왔어요`), 300);
    }
    state = 'home';
    LAYERS.forEach(hide);
    $('hudbtns').classList.remove('on');
    show('home');
    $('btnShoot').classList.toggle('locked', !dragonOwned() && !trialOn());
    skyHomeUi();
    trialText();
    {
      const s0 = save();
      if (s0.imugi > 0 || (s0.stats.imugiTotal || 0) > 0) nextBox($('homeNext'), true);
      else $('homeNext').style.display = 'none';
    }
    const s = save().stats;
    $('goldTag').textContent = `엽전 ${save().gold.toLocaleString()}`;
    $('best').textContent = s.runs
      ? `최고 ${(s.bestYear || 0) > D.WIN_YEAR ? fmtY(s.bestYear) : s.bestYear || 0}년 · Lv ${s.maxLv} · 도감 ${dexCount()}/${DEX_ALL}`
      : '방향키·WASD 또는 화면을 드래그해서 움직여요';
  }
  // ---------- v21 합본: 2부 '요괴 퇴치' (js/shoot.js 의 Shoot 모듈을 #shootHost 에 붙임) ----------
  // 저장 = save().shoot (2부가 같은 객체를 고쳐 씀), 골드 = save().gold, 가진 용 = save().dragons[k].n (별)
  function foldSwap(mid) {
    // 병풍 접힘: 0.28초 닫힘 → 가운데에서 화면 바꿈 → 0.32초 열림
    const f = $('foldFx');
    f.innerHTML = '<i></i><i></i>';
    f.style.display = 'block';
    f.className = 'close';
    setTimeout(() => {
      try {
        mid();
      } finally {
        f.className = 'open';
        setTimeout(() => {
          f.style.display = 'none';
          f.className = '';
        }, 340);
      }
    }, 290);
  }
  function shootOpts() {
    const sv = save(),
      dragons = {};
    for (const k in sv.dragons) dragons[k] = sv.dragons[k].n || 0;
    return {
      dragons,
      save: {
        load: () => save().shoot,
        save: (d) => {
          save().shoot = d;
          Store.save();
        }
      },
      gold: {
        get: () => save().gold,
        add: (n) => {
          save().gold += n;
          Store.save();
        },
        spend: (n) => {
          if (save().gold < n) return false;
          save().gold -= n;
          Store.save();
          return true;
        }
      },
      trial: Store.held,
      onExit: closeShoot,
      font: "'Jua','Apple SD Gothic Neo','Malgun Gothic','Noto Sans KR',sans-serif",
      fxLow: !!(sv.fxLow || LOWFX)
    };
  }
  function openShoot() {
    if (!dragonOwned()) {
      toast('용을 한 마리 얻으면 2부가 열려요');
      return;
    }
    foldSwap(() => {
      state = 'shoot';
      LAYERS.forEach(hide);
      hideStory();
      $('hudbtns').classList.remove('on');
      joy.on = false;
      for (const k in keys) keys[k] = false;
      $('shootHost').style.display = 'block';
      Shoot.mount($('shootHost'), shootOpts());
    });
  }
  function closeShoot() {
    foldSwap(() => {
      Shoot.unmount();
      $('shootHost').style.display = 'none';
      last = performance.now();
      showHome();
    });
  }
  // 출발 전 부적 판 (3판째부터). 2칸, 이번 판에만
  function goStart() {
    if (!goStart.go && Store.cloudWait()) {
      // 01c: 계정 기록을 읽는 동안은 판을 시작하지 않음(최대 5초, 넘으면 그냥 시작). 읽고 보니 더 새 기록이면 홈을 바꿔 보여 주고 다시 누르게 함
      if (!goStart.w) {
        goStart.w = 1;
        toast('기록을 불러오는 중이에요…');
        Store.whenCloud(() => {
          goStart.w = 0;
          if (state !== 'home') return;
          if (Store.cloudState().pend) return showHome();
          goStart.go = 1;
          goStart();
          goStart.go = 0;
        }, 5000);
      }
      return;
    }
    const sv = save();
    if (dbg.bot || (sv.stats.runs || 0) < D.CHARM_FROM_RUN) return startGame({});
    openCharm();
  }
  function openCharm() {
    const sv = save(),
      sel = new Set(),
      box = $('charmList'),
      C = D.CHARMS,
      lockedOf = (k) => C[k].needDragon && !dragonOwned(),
      sum = () => [...sel].reduce((a, k) => a + C[k].cost, 0);
    const draw = () => {
      box.innerHTML = '';
      $('charmGold').textContent = `가진 엽전 ${sv.gold.toLocaleString()}`;
      for (const [k, c] of Object.entries(C)) {
        const lock = lockedOf(k),
          on = sel.has(k),
          b = mk('button', 'card charm' + (on ? ' on' : ''));
        b.disabled = lock || (!on && (sel.size >= D.CHARM_SLOTS || sum() + c.cost > sv.gold));
        const wrap = mk('div'),
          ic = mk('div', 'ic');
        iconStyle(ic, c.icon);
        wrap.append(mk('div', 'nm', c.name), mk('div', 'ds', lock ? '첫 용을 얻으면 열려요' : c.desc));
        b.append(ic, wrap, mk('div', 'cost', `${c.cost}`));
        b.addEventListener('click', () => {
          if (on) sel.delete(k);
          else sel.add(k);
          draw();
        });
        box.append(b);
      }
      const go = $('btnCharmGo');
      go.textContent = sel.size ? `부적 ${sel.size}장 들고 출발 (−${sum()})` : '그냥 출발';
      const last = (sv.charm || []).filter((k) => C[k] && !lockedOf(k)),
        lc = last.reduce((a, k) => a + C[k].cost, 0),
        sb = $('btnCharmSame');
      sb.disabled = !last.length || lc > sv.gold;
      sb.textContent = last.length ? `지난번과 같게 (−${lc})` : '지난번과 같게';
      sb.onclick = () => startCharm(last);
    };
    const startCharm = (ks) => {
      const cost = ks.reduce((a, k) => a + C[k].cost, 0);
      if (cost > sv.gold) return;
      sv.gold -= cost;
      if (ks.length) sv.charm = ks.slice();
      Store.save();
      $('goldTag').textContent = `엽전 ${sv.gold.toLocaleString()}`;
      startGame(Object.fromEntries(ks.map((k) => [k, 1])));
    };
    $('btnCharmGo').onclick = () => startCharm([...sel]);
    draw();
    show('charm');
  }
  // 첫 기술 부적: 시작 기술(발톱)을 세 장 중 하나로 바꾼다
  function openFirstPick() {
    const pool = Object.keys(D.SKILLS).filter((k) => {
      const s = D.SKILLS[k];
      return s.kind === 'w' && !s.sky && !s.base && !s.req && unlocked(k);
    });
    G.choice = [];
    while (G.choice.length < 3 && pool.length) G.choice.push(pool.splice((Math.random() * pool.length) | 0, 1)[0]);
    G.firstPick = true;
    G.skills = {};
    openLevelUp(true);
    G.skills = { claw: 1 };
    $('luTitle').textContent = '첫 기술 부적';
    $('luNote').textContent = '이번 판을 시작할 기술을 하나 고르세요';
    $('btnReroll').style.display = 'none';
  }
  function startGame(charms) {
    {
      const r = save().stats.runs || 0;
      startGame.nov = r < D.NOVICE.runs && (!dbg.bot || dbg.novice);
    }
    if (!charms || charms instanceof Event) charms = {};
    {
      const st = save().store;
      if (st && st.next && Object.keys(st.next).length) {
        charms = Object.assign({}, charms, st.next);
        st.next = {};
        Store.save();
      }
    }
    initAudio();
    newGame();
    G.novice = startGame.nov;
    if (G.novice) G.banner = { text: D.NOVICE.hint, t: 5 };
    G.charm = charms;
    recalc();
    G.marks = [];
    G.needMarks = true;
    hideStory();
    LAYERS.forEach(hide);
    $('hudbtns').classList.add('on');
    state = 'play';
    last = performance.now();
    if (G.charm.first) openFirstPick();
  }
  function onDeath() {
    if (!G.revived && !dbg.bot && D.ADS.show) {
      state = 'revive';
      show('revive');
      return;
    }
    finishRun();
  }
  function finishRun() {
    if (G.sky) {
      if (state === 'over') return;
      return skyResult('sky');
    } // v31: 하늘 판에서 그만하기 → 하늘 결과 (1부 결과는 1000년 때 이미 저장)
    if (G.endless && !G.endless.done) return endlessFinish(); /* X1 */
    hideStory();
    state = 'over';
    LAYERS.forEach(hide);
    sfx('hurt');
    const p = G.p,
      { gold, news, yr } = commitRun();
    overShow(p, gold, news, yr);
  }
  // v31: 판 결과 저장(commitRun)과 결과 화면(overShow)을 나눔 — 하늘 길은 1000년 순간에 저장만 먼저 하고 하늘로 감. 1부 계산·순서는 그대로
  function commitRun() {
    Store.sync(); // 탭 사이: 판 몫을 더하기 전에 다른 탭이 쓴 최신 기록으로
    const p = G.p,
      sv = save(),
      s = sv.stats;
    const res = { time: Math.floor(G.t), kills: G.kills, bosses: G.bosses, stage: p.stage };
    let gold = Math.floor((D.GOLD(res) + (ON71B && D.GROW.b71 && D.GROW.b71.gold ? res.bosses * D.GROW.b71.gold : 0) + G.coins + (G.won ? D.WIN_GOLD : 0)) * (1 + 0.12 * metaLv('greed'))); // v71b 우두머리 덤 엽전
    const yr = Math.floor(G.won ? 1000 : G.year);
    s.years = (s.years || 0) + yr;
    s.bestYear = Math.max(s.bestYear || 0, yr);
    if (G.won) {
      sv.imugi = (sv.imugi || 0) + 1;
      s.imugiTotal = (s.imugiTotal || 0) + 1;
    }
    const mainK = p.stage > 0 ? p.form : mainEl();
    if (G.won) G.ki[mainK] += KI.win;
    sv.ki = sv.ki || { fire: 0, water: 0, elec: 0, wind: 0, dark: 0 };
    for (const e of KI5) sv.ki[e] = (sv.ki[e] || 0) + G.ki[e];
    s.elites = (s.elites || 0) + G.eliteKills;
    s.marks = (s.marks || 0) + (G.marksFound || 0);
    s.kills_wind = (s.kills_wind || 0) + G.elKills.wind;
    const carry0 = sv.carry || 0;
    if (!dbg.noLuck) {
      if (G.won) sv.carry = 0;
      else if (yr >= L.carry.minYear) sv.carry = Math.min(L.carry.max, carry0 + L.carry.step);
    }
    s.luckA = (s.luckA || 0) + G.luck.a;
    s.luckB = (s.luckB || 0) + G.luck.b;
    s.luckC = (s.luckC || 0) + G.luck.c;
    s.runs++;
    s.kills += G.kills;
    s.kills_fire += G.elKills.fire;
    s.kills_water += G.elKills.water;
    s.kills_elec += G.elKills.elec;
    s.evolved = Math.max(s.evolved || 0, G.evoN);
    s.bosses += G.bosses;
    s.bestTime = Math.max(s.bestTime, res.time);
    s.maxStage = Math.max(s.maxStage, p.stage);
    s.maxLv = Math.max(s.maxLv, p.lv);
    s.dex = dexCount();
    const gold0 = gold;
    const g65 = ON65 ? lossCommit(gold) : 0;
    gold += g65;
    G.goldParts = {
      stay: res.time * 0.35 + res.kills * 0.06 + res.stage * 30 + (G.won ? D.WIN_GOLD : 0),
      pick: G.coins + G.bosses * 25,
      mul: 1 + 0.12 * metaLv('greed')
    }; /* G: 결과 내역용(버틴 값 · 주운 엽전 = HUD 값) */
    const news = [];
    for (const st of G.newDex) {
      const g = D.DEX_REWARD[st];
      gold += g;
      news.push(`도감 등록: ${stageName(st)} (+${g})`);
    }
    for (const [m, line] of claimMissions()) {
      gold += m.gold;
      news.push(line);
    }
    for (const n of checkOrbQuest()) news.push(n);
    {
      const got = KI5.filter((e) => G.ki[e] > 0).map((e) => `${D.ELEMENTS[e].name} +${G.ki[e]}`);
      news.unshift(
        got.length
          ? `이번 판 기운: ${got.join(', ')}` + (G.won ? ` (성공 보너스 ${D.ELEMENTS[mainK].name} +${KI.win} 포함)` : '')
          : '이번 판 기운: 없음'
      );
    }
    if ((sv.carry || 0) > carry0) news.push(`끈질긴 기억: 다음 판은 ${sv.carry}년에서 시작해요`);
    if (dragonOwned()) {
      sv.kiBuy = D.KI_BUY.n;
      sv.kiDark = D.KI_BUY.darkMax;
      rollStore();
    }
    G.goldParts.extra = gold - gold0 - g65;
    G.goldParts.insight = g65;
    sv.gold += gold;
    G.runGold = gold;
    const jg = G.jinGold || 0;
    if (jg) {
      sv.gold += jg;
      G.goldParts.jin = jg;
    } /* v40 R: 진진 엽전은 욕심·광고 2배 밖에서 딱 그만큼 */
    Store.save();
    return { gold: gold + jg, news, yr };
  }
  function overShow(p, gold, news, yr) {
    $('overArt').style.display = G.won ? 'block' : 'none';
    $('overTitle').textContent = G.won ? '천년 묵은 이무기' : `${yr}년에 쓰러졌다`;
    $('overNote').textContent = G.won
      ? D.ENDING.win
      : p.stage < 4
        ? G.gate.on
          ? `${nextYear()}년에서 우두머리에게 막혔어요. 물리치면 성장해요`
          : `다음 성장(${nextYear()}년)까지 ${nextYear() - yr}년 남았어요`
        : `천 년까지 ${D.WIN_YEAR - yr}년 남았어요`;
    const box = $('overStats');
    box.innerHTML = '';
    for (const [k, v] of [
      ['세월', yr + '년'],
      ['버틴 시간', fmtTime(G.t)],
      ['레벨', 'Lv ' + p.lv],
      ['모습', stageName(p.stage)],
      ['처치', G.kills + '마리']
    ]) {
      const d = mk('div', '', k);
      d.append(mk('b', '', v));
      box.append(d);
    }
    {
      const gp = G.goldParts,
        gl = $('goldLine');
      gl.textContent = `엽전 +${gold.toLocaleString()}`;
      if (gp)
        gl.append(
          mk(
            'span',
            'goldSub',
            `버틴 값 ${Math.floor(gp.stay)} · 주운 엽전 ${gp.pick}` +
              (gp.mul > 1 ? ` · 황금 눈 +${Math.round((gp.mul - 1) * 100)}%` : '') +
              (gp.insight ? ` · 깨달음 +${gp.insight.toLocaleString()}` : '') +
              (gp.extra ? ` · 임무·도감 +${gp.extra}` : '') +
              (gp.jin ? ` · 진진 +${gp.jin.toLocaleString()}` : '')
          )
        );
    }
    nextBox($('overNext'));
    $('newList').innerHTML = '';
    if (ON65 && !G.won) lossNote();
    for (const n of news) $('newList').append(mk('div', '', n));
    upNextLine(gold);
    $('btnDouble').disabled = false;
    $('btnDouble').style.display = gold > 0 ? '' : 'none';
    $('btnRetry').textContent = '다시 도전';
    $('hudbtns').classList.remove('on');
    show('over');
  }
  // 임무 확인: 이룬 임무를 완료 처리하고 [임무, 문구] 목록을 돌려준다 (골드는 부르는 쪽에서 더함)
  function claimMissions() {
    const sv = save(),
      s = sv.stats,
      out = [];
    for (const m of D.MISSIONS)
      if (!sv.missions[m.id] && (s[m.stat] || 0) >= m.goal) {
        sv.missions[m.id] = 1;
        if (m.unlock) sv.unlock[m.unlock] = 1;
        out.push([
          m,
          `임무 달성: ${m.name} (+${m.gold})` +
            (m.unlock ? ` · 새 카드 「${Object.values(D.SKILLS).find((k) => k.unlock === m.unlock).name}」` : '')
        ]);
      }
    return out;
  }
  function fxBtnText() {
    $('btnFx').textContent = save().fxLow ? '효과: 약하게' : '효과: 보통';
  }
  function togglePause() {
    if (state === 'play') {
      state = 'pause';
      fxBtnText();
      helpBtnText();
      $('pauseNote').textContent = `${G.endless ? fmtY(G.year) : Math.floor(G.year)}년 · Lv ${G.p.lv} ${curName()}`;
      {
        const eb = $('btnEndFin');
        if (eb) {
          eb.style.display = G.endless && !G.endless.done && !G.sky ? '' : 'none';
          eb.textContent = '여기서 마치고 하늘 길로';
        }
      }
      show('pause');
      skyLapPause();
    } else if (state === 'pause') {
      hide('pause');
      state = 'play';
      last = performance.now();
    }
  }
  /* v39 업전 경제(안 B): 값은 단별 표 costs. 옛 저장의 단 수 뜻은 그대로(다 찍은 칸은 '완료') */
  const costAt = (u, lv) => (u.costs && u.costs[lv] != null ? u.costs[lv] : Math.round(u.cost * Math.pow(u.grow, lv)));
  function metaCost(k) {
    return costAt(D.META_UPGRADES[k], metaLv(k));
  }
  const suCost = (lv) => costAt(D.SURYEON, lv);
  /* v39: 결과 화면 한 줄 — 가장 싼 다음 영구 강화(6종을 다 찍었으면 수련) 기준, n = 남은 값 ÷ 최근 판 평균 벌이(올림). 최근 벌이는 저장하지 않고 이번 접속의 최근 5판만 기억(저장 구조 그대로) */
  const recentGold = [];
  function upNextLine(runGold, add = true) {
    const el = $('upNext');
    if (!el) return;
    const sv = save();
    let best = null;
    if (add && runGold > 0 && !Store.held) {
      recentGold.push(runGold);
      if (recentGold.length > 5) recentGold.shift();
    }
    if (ON65) return growNext(el);
    for (const [k, u] of Object.entries(D.META_UPGRADES))
      if (metaLv(k) < u.max) {
        const c = metaCost(k);
        if (!best || c < best.c) best = { c, name: u.name };
      }
    if (!best && suLv() < D.SURYEON.max) best = { c: suCost(suLv()), name: '수련' };
    if (!best || Store.held) {
      el.style.display = 'none';
      return;
    }
    el.style.display = '';
    if (sv.gold >= best.c) {
      el.textContent = `「${best.name}」 강화할 수 있어요 (엽전 ${best.c.toLocaleString()}) — 홈의 '성장'에서`;
      return;
    }
    const avg = recentGold.length ? recentGold.reduce((a, b) => a + b, 0) / recentGold.length : 0,
      need = best.c - sv.gold,
      m = avg > 0 ? Math.ceil(need / avg) : 0;
    el.textContent = `「${best.name}」까지 엽전 ${need.toLocaleString()} 남음` + (m ? ` (약 ${m}판)` : '');
  }
  // ── v65 누적 성장: 깊은 수련 · 관문 공부 ──
  const ST = D.GROW.study;
  function studyNow() {
    const sv = save(),
      L = sv.loss || {},
      up = !sv.noHelp && L.n >= D.GROW.help ? L.t : -1; // 연패 도움: 같은 우두머리에게 이어 지면 그 공부를 1단 높게 침
    return ST.costs.map((c, t) => studyLv(t) + (t === up ? 1 : 0));
  }
  // 지금 살 수 있는 강화 전부(여섯 강화 + 깊은 수련 + 만난 우두머리의 공부). 상점·진 화면·봇이 같은 목록을 씀
  function growList() {
    const sv = save(),
      out = [],
      add = (id, name, lv, costs, set) => {
        if (lv < costs) out.push({ id, name, lv, cost: set.cost(lv), buy: () => growBuy(set, lv) });
      };
    for (const [k, u] of Object.entries(D.META_UPGRADES))
      add(k, u.name, metaLv(k), u.max, { cost: (l) => costAt(u, l), put: (l) => (sv.up[k] = l) });
    for (const [k, u] of Object.entries(D.GROW.deep))
      add(k, u.name, deepLv(k), u.costs.length, { cost: (l) => u.costs[l], put: (l) => (sv.deep[k] = l) });
    ST.costs.forEach((c, t) => {
      if (sv.met[t]) add('study' + t, ST.name[t] + ' 공부', studyLv(t), c.length, { cost: (l) => c[l], put: (l) => (sv.study[t] = l) });
    });
    return out;
  }
  function growBuy(set, lv) {
    const sv = save(),
      c = set.cost(lv);
    if (sv.gold < c) return false;
    sv.gold -= c;
    set.put(lv + 1);
    Store.save();
    sfx('level');
    $('goldTag').textContent = `엽전 ${sv.gold.toLocaleString()}`;
    return true;
  }
  const HCN = { bBody: '우두머리 몸', bShot: '우두머리 탄', bSlam: '내려찍기', body: '잡몹 몸', elite: '강적 몸', shot: '잡몹 탄' };
  // 진 판: 만난 우두머리 기억, 깨달음 엽전(관문 우두머리를 깎은 몫), 이어 진 횟수
  function lossCommit(base) {
    const sv = save(),
      p = G.p,
      b = G.boss;
    for (const t in G.met || {}) sv.met[t] = 1;
    if (G.gate.beat[sv.loss.t]) sv.loss = { t: -1, n: 0 };
    G.lostTo = null;
    if (G.won || !b || b.dead || b.tier !== p.stage || G.gate.beat[p.stage]) return 0;
    const cut = clamp(1 - b.hp / b.maxHp, 0, 1);
    G.lostTo = { t: b.tier, cut };
    if (p.hp <= 0) sv.loss = { t: b.tier, n: sv.loss.t === b.tier ? sv.loss.n + 1 : 1 };
    return Math.floor(base * D.GROW.insight * cut);
  }
  // 무엇에 졌는지 한 줄 + 연패 도움 안내
  function lossNote() {
    const sv = save(),
      box = $('newList'),
      L = Object.entries(G.hc).sort((a, b) => b[1] - a[1]),
      sum = L.reduce((a, b) => a + b[1], 0);
    if (sum > 0)
      box.append(
        mk(
          'div',
          'lossWhy one',
          '잃은 체력  ' +
            L.slice(0, 3)
              .map(([k, v]) => `${HCN[k]} ${Math.round((v / sum) * 100)}%`)
              .join(' · ')
        )
      );
    if (sv.loss.n >= D.GROW.help && !sv.noHelp)
      box.append(mk('div', 'lossWhy', `${ST.name[sv.loss.t]}에게 ${sv.loss.n}번 이어 졌어요. 다음 판은 그 공부를 1단 높게 쳐요 (멈춤 화면에서 끌 수 있어요)`));
  }
  // 진 까닭에 맞는 강화: 우두머리 때문이면 그 공부, 몸에 부딪혔으면 껍질, 탄이면 단단함
  function growPick(list) {
    const by = (id) => list.find((x) => x.id === id),
      hc = (G && G.hc) || {},
      bs = (hc.bBody || 0) + (hc.bShot || 0) + (hc.bSlam || 0),
      body = (hc.body || 0) + (hc.elite || 0),
      shot = hc.shot || 0;
    if (G && G.won) return null;
    if (G && G.lostTo && by('study' + G.lostTo.t)) return by('study' + G.lostTo.t);
    return (bs + shot > body ? by('hard') : by('vit2')) || null;
  }
  // ── v66 ? 안내 ── 값은 모두 data.js 에서 읽음. 돌려주는 줄: [무엇인지, 이번 단에 바뀌는 값, 몇 단까지]
  const josaWa = (w) => w + (jong(w) ? '과' : '와');
  function growTip(id, lv) {
    const T = D.GROW.tip,
      u = D.META_UPGRADES[id],
      dp = D.GROW.deep[id],
      end = (max) => `${max}단까지 살 수 있어요 (지금 ${lv}단)`;
    if (u) {
      const [, head, n, unit] = u.desc.match(/^(.*\+)(\d+)(.*)$/); // '최대 체력 +6%' → 머리 · 한 단 값 · 단위
      return [T[id], `${head}${n * lv}${unit} → +${n * (lv + 1)}${unit}`, end(u.max)];
    }
    if (dp) return [T[id], `${dp.desc(lv)} → ${dp.desc(lv + 1).replace(/^.* /, '')}`, end(dp.costs.length)];
    const t = +id.slice(5),
      pc = (k, l) => Math.round(k * l * 100) + '%';
    return [
      T.study.replace('(이름)', josaWa(ST.name[t])),
      `${ST.name[t]}에게 주는 피해 +${pc(ST.hit, lv)} → +${pc(ST.hit, lv + 1)}\n받는 피해 −${pc(ST.arm, lv)} → −${pc(ST.arm, lv + 1)}`,
      end(ST.costs[t].length)
    ];
  }
  const tipLines = (kind) =>
    kind === 'deep'
      ? [D.GROW.tip.deepAll, ...Object.values(D.GROW.deep).map((u) => `${u.name}: 한 단에 ${u.desc(1)}, ${u.costs.length}단까지`)]
      : [D.GROW.tip.studyAll, `한 단에 주는 피해 +${Math.round(ST.hit * 100)}%, 받는 피해 −${Math.round(ST.arm * 100)}%`, `우두머리마다 ${ST.costs[0].length}단까지`];
  let tipNow = null; // 열린 말풍선 하나 { btn, box }
  function tipClose() {
    if (!tipNow) return;
    tipNow.box.remove();
    tipNow.btn.setAttribute('aria-expanded', 'false');
    tipNow = null;
  }
  // ? 단추. 누르면 after 바로 아래에 말풍선이 열림
  function tipBtn(name, lines, after) {
    const b = mk('button', 'tipQ');
    b.type = 'button';
    b.append(mk('i', '', '?'));
    b.setAttribute('aria-label', name + ' 설명');
    b.setAttribute('aria-expanded', 'false');
    b.addEventListener('click', () => {
      const was = tipNow && tipNow.btn === b;
      tipClose();
      if (was) return;
      const box = mk('div', 'tipBox');
      lines().forEach((s, i) => box.append(mk('div', i ? '' : 'h', s)));
      after.after(box);
      const x = b.getBoundingClientRect(),
        y = box.getBoundingClientRect();
      box.style.setProperty('--tx', clamp(x.left + x.width / 2 - y.left, 14, y.width - 14) + 'px');
      b.setAttribute('aria-expanded', 'true');
      tipNow = { btn: b, box };
      box.scrollIntoView({ block: 'nearest' });
    });
    return b;
  }
  if (ON66) {
    // 다른 곳을 누르면 닫힘. 단추는 click 으로, 빈 곳은 pointerup 으로 봄(iOS 는 빈 곳에 click 이 안 옴). 밀어서 넘기는 동안에는 안 닫힘
    let dx = 0,
      dy = 0;
    const out = (e) => tipNow && !tipNow.btn.contains(e.target) && !tipNow.box.contains(e.target);
    document.addEventListener('pointerdown', (e) => ((dx = e.clientX), (dy = e.clientY)), true);
    document.addEventListener(
      'pointerup',
      (e) => {
        if (out(e) && Math.hypot(e.clientX - dx, e.clientY - dy) < 12 && !(e.target.closest && e.target.closest('button:not(:disabled)'))) tipClose();
      },
      true
    );
    document.addEventListener('click', (e) => out(e) && !(e.target.closest && e.target.closest('.tipQ')) && tipClose(), true);
  }
  // 결과 화면: 다음 강화까지 남은 엽전과 막대, 살 수 있으면 바로 사는 단추
  function growNext(el, got) {
    const sv = save(),
      list = growList(),
      rec = growPick(list),
      cheap = list.slice().sort((a, b) => a.cost - b.cost)[0];
    el.innerHTML = '';
    if (!cheap || Store.held) {
      el.style.display = 'none';
      return;
    }
    el.style.display = '';
    const avg = recentGold.length ? recentGold.reduce((a, b) => a + b, 0) / recentGold.length : 0;
    if (ON66) {
      tipClose();
      const h = mk('div', 'gnHead', '다음에 살 것');
      if (got) h.append(mk('span', 'gnGot', got + ' 샀어요')); // 산 알림: 제목을 가리지 않게 머리말 옆에
      el.append(h);
    }
    for (const [x, tag] of rec && rec.id !== cheap.id ? [[rec, '추천'], [cheap, '']] : [[cheap, rec ? '추천' : '']]) {
      const need = x.cost - sv.gold,
        row = mk('div', 'gnRow'),
        mid = mk('div'),
        t = mk('div', 'gnT', `${x.name} ${x.lv + 1}단`),
        bar = mk('div', 'bar'),
        f = mk('i');
      if (ON66) {
        row.classList.add('v66');
        t.append(tipBtn(x.name, () => growTip(x.id, x.lv), row));
      }
      if (tag) t.append(mk('b', 'gnTag', tag));
      f.style.width = Math.min(100, (sv.gold / x.cost) * 100) + '%';
      bar.append(f);
      mid.append(t, bar);
      if (ON66) {
        const d = mk('div', 'gnD');
        d.append(mk('span', '', `모인 엽전 ${sv.gold.toLocaleString()} / ${x.cost.toLocaleString()}`));
        if (need > 0 && avg > 0) d.append(mk('span', '', `약 ${Math.ceil(need / avg)}판 남음`));
        mid.append(d);
      } else if (need > 0) mid.append(mk('div', 'gnD', `엽전 ${need.toLocaleString()} 남음` + (avg > 0 ? ` · 약 ${Math.ceil(need / avg)}판` : '')));
      const b = mk('button', 'btn small', `${x.cost.toLocaleString()} 엽전`);
      b.disabled = need > 0;
      b.addEventListener('click', () => {
        if (x.buy()) {
          if (!ON66) toast(`${x.name} ${x.lv + 1}단`);
          growNext(el, `${x.name} ${x.lv + 1}단`);
        }
      });
      row.append(mid, b);
      el.append(row);
    }
  }
  // 우두머리 그림(있는 시트의 첫 칸). 아직 못 만났으면 먹빛 실루엣
  function bossIcon(t, dark) {
    const cv = mk('canvas', 'bossIc'),
      k = 'B_' + D.BOSSES.find((b) => b.tier === t).key,
      M = MON[k];
    cv.width = cv.height = 112;
    const put = (im) => {
      const c = cv.getContext('2d'),
        s = Math.min(108 / M.cw, 108 / M.ch);
      c.drawImage(im, 0, 0, M.cw, M.ch, 56 - (M.cw * s) / 2, 56 - (M.ch * s) / 2, M.cw * s, M.ch * s);
      if (dark) {
        c.globalCompositeOperation = 'source-in';
        c.fillStyle = '#4a4038';
        c.fillRect(0, 0, 112, 112);
      }
    };
    if (A['m_' + k]) put(A['m_' + k]);
    else {
      const im = new Image();
      im.onload = () => put(im);
      im.src = 'assets/' + (M.src || `m_${k}.webp`);
    }
    return cv;
  }
  function shopGrow(box) {
    const sv = save(),
      list = growList(),
      row = (ic, name, lv, max, desc, id, lock) => {
        const it = mk('div', 'item' + (lock ? ' lock' : '')),
          mid = mk('div'),
          x = list.find((q) => q.id === id);
        mid.append(mk('div', 't', lock ? '???' : `${name}  ${lv}/${max}`), mk('div', 'd', desc));
        const b = mk('button', 'btn small', lock ? '잠김' : x ? `${x.cost.toLocaleString()} 엽전` : '완료');
        b.disabled = !x || sv.gold < x.cost;
        b.addEventListener('click', () => {
          if (x && x.buy()) openShop();
        });
        it.append(ic, mid, b);
        box.append(it);
      };
    const head = (txt, name, kind) => {
      const h = mk('div', 'loreHead', txt);
      if (ON66) {
        h.classList.add('v66');
        h.append(tipBtn(name, () => tipLines(kind), h));
      }
      box.append(h);
    };
    if (ON66) tipClose();
    head('깊은 수련 — 천 년 버티기에서만', '깊은 수련', 'deep');
    for (const [k, u] of Object.entries(D.GROW.deep)) {
      const ic = mk('div', 'ic'),
        lv = deepLv(k),
        max = u.costs.length;
      iconStyle(ic, u.icon);
      row(ic, u.name, lv, max, lv < max ? `${u.desc(lv)} → ${u.desc(lv + 1).replace(/^.* /, '')}` : u.desc(lv), k);
    }
    head('관문 공부 — 그 우두머리와 싸울 때만', '관문 공부', 'study');
    ST.costs.forEach((c, t) => {
      const lv = studyLv(t),
        lock = !sv.met[t],
        n = lv < c.length ? lv + 1 : lv,
        ar = (a, b) => (a === b ? `${a}%` : `${a}% → ${b}%`); // 지금 → 다음 단
      row(
        bossIcon(t, lock),
        `${ST.name[t]} 공부`,
        lv,
        c.length,
        lock ? `${ST.year[t]}년 우두머리를 만나면 열려요` : `주는 피해 +${ar(lv * 30, n * 30)}\n받는 피해 −${ar(lv * 10, n * 10)}`,
        'study' + t,
        lock
      );
    });
  }
  // 저장 옮김(한 번만): 수련에 쓴 엽전 전액 환급, 최고 기록이 닿은 관문마다 공부 3단. 옮기기 전 저장은 KEY_before65 에 남김
  function migrate65() {
    const sv = save();
    if (!ON65 || sv.v65) return null;
    const kept = Store.keep('before65'),
      su = clamp(sv.suryeon | 0, 0, D.SURYEON.max),
      best = sv.stats.bestYear || 0,
      old = (sv.stats.runs || 0) > 0;
    let back = 0;
    for (let i = 0; i < su; i++) back += costAt(D.SURYEON, i);
    sv.gold += back;
    sv.su64 = su;
    sv.suryeon = 0;
    const got = [];
    ST.year.forEach((y, t) => {
      if (best < y) return;
      sv.met[t] = 1;
      if (studyLv(t) < D.GROW.gift) {
        sv.study[t] = D.GROW.gift;
        got.push(ST.name[t]);
      }
    });
    sv.v65 = 1;
    Store.save();
    return old ? { back, got, kept } : null;
  }
  function showMig(m) {
    if (!m) return;
    const box = $('migList');
    box.innerHTML = '';
    if (m.back) box.append(mk('div', '', `수련에 쓴 엽전 ${m.back.toLocaleString()}을 모두 돌려받았어요`));
    if (m.got.length) box.append(mk('div', '', `${m.got.join(' · ')} 공부 ${D.GROW.gift}단을 받았어요`));
    box.append(mk('div', '', "'성장'에서 깊은 수련과 관문 공부를 할 수 있어요"));
    show('mig');
  }
  function helpBtnText() {
    $('btnHelp').style.display = ON65 ? '' : 'none';
    $('btnHelp').textContent = save().noHelp ? '연패 도움: 끔' : '연패 도움: 켬';
  }
  function openShop() {
    const sv = save();
    $('shopGold').textContent = `가진 엽전 ${sv.gold.toLocaleString()}`;
    const box = $('shopList');
    box.innerHTML = '';
    for (const [k, u] of Object.entries(D.META_UPGRADES)) {
      const lv = metaLv(k),
        it = mk('div', 'item'),
        ic = mk('div', 'ic');
      iconStyle(ic, u.icon);
      const mid = mk('div');
      mid.append(mk('div', 't', `${u.name}  ${lv}/${u.max}`), mk('div', 'd', u.desc));
      const b = mk('button', 'btn small', lv >= u.max ? '완료' : `${metaCost(k).toLocaleString()} 엽전`);
      b.disabled = lv >= u.max || sv.gold < metaCost(k);
      b.addEventListener('click', () => {
        const c = metaCost(k);
        if (sv.gold >= c && metaLv(k) < u.max) {
          sv.gold -= c;
          sv.up[k] = metaLv(k) + 1;
          Store.save();
          sfx('level');
          openShop();
          $('goldTag').textContent = `엽전 ${sv.gold.toLocaleString()}`;
        }
      });
      it.append(ic, mid, b);
      box.append(it);
    }
    if (ON65) shopGrow(box);
    else if (Object.entries(D.META_UPGRADES).every(([k, u]) => metaLv(k) >= u.max)) {
      const U = D.SURYEON,
        lv = suLv(),
        cost = suCost(lv),
        it = mk('div', 'item'),
        mid = mk('div');
      {
        const ic = mk('div', 'ic');
        iconStyle(ic, U.icon);
        it.append(ic);
      }
      mid.append(mk('div', 't', `수련  ${lv}/${U.max}`), mk('div', 'd', `한 단마다 피해 +1% · 체력 +1% (지금 +${lv}%)`));
      const b = mk('button', 'btn small', lv >= U.max ? '완료' : `${cost.toLocaleString()} 엽전`);
      b.disabled = lv >= U.max || sv.gold < cost;
      b.addEventListener('click', () => {
        if (sv.gold >= cost && suLv() < U.max) {
          sv.gold -= cost;
          sv.suryeon = lv + 1;
          Store.save();
          sfx('level');
          openShop();
          $('goldTag').textContent = `엽전 ${sv.gold.toLocaleString()}`;
        }
      });
      it.append(mid, b);
      box.append(it);
    }
    show('shop');
  }
  function openMission() {
    const sv = save(),
      box = $('missionList');
    box.innerHTML = '';
    sv.stats.dex = dexCount();
    {
      const q = OQ(),
        cur = oqProgress(),
        it = mk('div', 'item'),
        mid = mk('div');
      it.style.background = '#fff4cf';
      it.append(orbDot('rainbow', true));
      const qg = oqGoal();
      mid.append(
        mk('div', 't', `구슬 임무: ${q.name}`),
        mk(
          'div',
          'd',
          `${q.desc} ${cur.toLocaleString()} / ${qg.toLocaleString()}${q.unit || ''}${qg < q.goal ? ' (진도 -10%)' : ''} — 판을 넘어 쌓여요. 이루면 빈 구슬 1개`
        )
      );
      const bar = mk('div', 'bar'),
        f = mk('i');
      f.style.width = (cur / qg) * 100 + '%';
      bar.append(f);
      mid.append(bar);
      it.append(mid, mk('div', 't', `빈 구슬 ${sv.orbs.empty}`));
      box.append(it);
    }
    for (const m of D.MISSIONS) {
      const done = !!sv.missions[m.id],
        cur = Math.min(m.goal, sv.stats[m.stat] || 0),
        it = mk('div', 'item' + (done ? ' done' : '')),
        ic = mk('div', 'ic');
      iconStyle(ic, m.unlock ? Object.values(D.SKILLS).find((k) => k.unlock === m.unlock).icon : [4, 6]); /* v27: 임무 아이콘 새 그림 */
      const mid = mk('div');
      mid.append(
        mk('div', 't', m.name),
        mk('div', 'd', m.desc + (m.unlock ? ` → 새 카드 「${Object.values(D.SKILLS).find((k) => k.unlock === m.unlock).name}」` : ''))
      );
      const bar = mk('div', 'bar'),
        fill = mk('i');
      fill.style.width = (cur / m.goal) * 100 + '%';
      bar.append(fill);
      mid.append(bar);
      it.append(ic, mid, mk('div', 't', done ? '완료' : `+${m.gold}`));
      box.append(it);
    }
    show('mission');
  }
  // ---------- 비법서: 직접 찾아낸 조합만 보여준다 ----------
  let loreBack = 'home';
  function openLore(from) {
    loreBack = from || 'home';
    const L = save().lore || {},
      box = $('loreList');
    box.innerHTML = '';
    let got = 0,
      all = 0;
    const head = (t) => box.append(mk('div', 'loreHead', t));
    const row = (have, icon, title, rule, desc, lock, key) => {
      const rm = !have && key && (save().rumor || {})[key] && D.RUMOR.text[key];
      /* v47: 들은 소문 */ all++;
      if (have) got++;
      const it = mk('div', 'item' + (have ? '' : ' lock')),
        mid = mk('div');
      if (icon instanceof HTMLElement) it.append(icon);
      else {
        const ic = mk('div', 'ic' + (have ? '' : ' qm'));
        if (have && icon) iconStyle(ic, icon);
        else ic.textContent = '?';
        it.append(ic);
      }
      mid.style.gridColumn = '2 / -1';
      mid.append(
        mk('div', 't', have ? title : '???'),
        mk('div', 'rule', have ? rule : lock || '아직 찾지 못한 비법이에요'),
        ...(have && desc ? [mk('div', 'd', desc)] : []),
        ...(rm ? [mk('div', 'd', '까치의 소문 — ' + rm)] : [])
      );
      it.append(mid);
      box.append(it);
    };
    head('기본 규칙');
    const basic = mk('div', 'item'),
      bm = mk('div');
    bm.append(
      mk('div', 't', '세월과 성장'),
      mk(
        'div',
        'd',
        `1초에 1년이 흘러요. ${D.STAGES.slice(1)
          .map((s) => s.year + '년 ' + s.name)
          .join(
            ' · '
          )}로 자라고, ${D.WIN_YEAR}년을 버티면 ${D.WIN_NAME}가 돼요. 적은 실제로 흐른 시간만큼 강해지니, 세월을 건너뛰는 행운을 놓치지 마세요.`
      ),
      mk(
        'div',
        'rule',
        `속성 점수 = 그 속성 카드 레벨의 합(복합 카드는 두 속성에, 각성한 기술은 7점). 점수가 가장 높은 주 속성의 기술은 피해 +${Math.round((D.MAIN_BONUS - 1) * 100)}%`
      )
    );
    bm.style.gridColumn = '1 / -1';
    basic.append(bm);
    box.append(basic);
    head('여의주와 용');
    for (const [k, dd] of Object.entries(D.DRAGONS)) {
      const have = save().dragons[k].n > 0;
      row(
        have,
        have ? dragonCanvas(k, 112, 96, false) : null,
        dd.name,
        `천년 묵은 이무기 + ${D.ORBS[dd.orb].name} (${Object.entries(D.ORBS[dd.orb].need)
          .map(([e, n]) => D.ELEMENTS[e].name + ' ' + n)
          .join(' + ')} + 빈 구슬)`,
        '',
        dd.hidden ? '숨겨진 용. 아직 아무도 모른다' : '여의주를 만들어 승천시켜 보세요'
      );
    }
    head('기술 각성');
    for (const [k, d] of Object.entries(D.SKILLS))
      if (d.base)
        row(
          !!L['s_' + k],
          d.icon,
          d.name,
          `${D.SKILLS[d.base].name} 최대 레벨 + ${D.SKILLS[d.with].name}`,
          d.desc[0].replace(/^\[[^\]]*\] /, ''),
          d.riddle,
          's_' + k
        ); /* v44: 히든은 수수께끼(hidden.js init 이 넣음, ?nohidden 이면 없음) */
    head('복합 카드');
    for (const [k, d] of Object.entries(D.SKILLS))
      if (d.req)
        row(
          !!L['s_' + k],
          d.icon,
          d.name,
          Object.entries(d.req)
            .map(([e, v]) => `${D.ELEMENTS[e].name} ${v}`)
            .join(' + ') + ' 이상이면 등장',
          d.desc[0].replace(/^\[[^\]]*\] /, ''),
          d.riddle || D.COMBO.riddle[k],
          's_' + k
        ); /* v44 */
    if (HID) HID.lore(head, row, L); /* 조사_히든 */
    const St = save().story || {},
      artIcon = (sheet, idx) => {
        const c = document.createElement('canvas');
        c.width = 112;
        c.height = 96;
        c.getContext('2d').drawImage(A[sheet], (idx % 4) * 384, idx >= 4 ? 384 : 0, 384, 384, 8, 0, 96, 96);
        return c;
      };
    const SEEN = save().seen || {}; /* v28: '이야기 두루마리' — 장 첫머리(본 것만) + 부탁 3개. 첫머리는 도감 칸 수에 넣지 않음 */
    for (const ch of D.STORY) {
      const ci = D.STORY.indexOf(ch);
      head('이야기 두루마리 — ' + ch.title);
      {
        const n = mk('div', 'note', SEEN[ci] ? ch.intro : '이 장에 들어서면 첫머리 글이 펼쳐진다');
        n.style.margin = '2px 4px 8px';
        n.style.textAlign = 'left';
        box.append(n);
      }
      for (const m of storyAll(ch)) {
        const have = !!St[m.id];
        row(
          have,
          have ? artIcon(D.DECOR[D.STORY.indexOf(ch)].sheet, m.art[1]) : null,
          m.name,
          '',
          m.text,
          m.kind === 'stay'
            ? '기운 터 둘레 먹 원 안에서 버텨 보세요'
            : m.kind === 'brk'
              ? '기운 터를 덮은 먹 덩어리를 부숴 보세요'
              : '지도 어딘가에서 빛나는 기운 터를 찾아보세요'
        );
      }
      for (const m of ch.hidden || []) {
        const have = !!St[m.id];
        row(
          have,
          have ? artIcon(D.DECOR[ci].sheet, m.art[1]) : null,
          have ? '숨은 이야기 · ' + m.name : '???',
          '',
          have ? m.text : '숨은 이야기 — 아주 가끔, 옅은 금빛 고리로 나타난다',
          '어딘가에 옅은 금빛 고리가 보이면 다가가 보세요'
        );
      }
    }
    $('loreNote').textContent = `찾은 비법 ${got} / ${all} — 직접 찾아낸 조합만 기록돼요`;
    if (from === 'pause') hide('pause');
    show('lore');
  }
  function closeLore() {
    hide('lore');
    if (loreBack === 'pause') show('pause');
    else showHome();
  }
  // ---------- v52 E1: 지닌 기술 — 이번 판에 얻은 카드 · 비기 (얻은 것만). 1부 · 하늘 판 · 보스전의 멈춤 창에서 같은 창을 엶 ----------
  let heldFrom = '',
    heldCb = null;
  // v52c: 판 화면에서 바로 열기 — 멈추고 열고, 닫으면 그대로 이어 감. HBOX = 왼쪽 위 기술 칩 묶음 자리(drawHud 가 적음)
  let HBOX = null,
    tapS = null;
  const TIPKEY = 'dragon_road_tip_skillbtn';
  let tipDone = false;
  try {
    tipDone = !!localStorage.getItem(TIPKEY);
  } catch (e) {
    /* 무시 */
  }
  function tipSeen() {
    tipDone = true;
    try {
      localStorage.setItem(TIPKEY, '1');
    } catch (e) {
      /* 무시 */
    }
  } // 게임 저장과 따로
  const inHbox = (x, y) => !!HBOX && x >= HBOX[0] && y >= HBOX[1] && x <= HBOX[0] + HBOX[2] && y <= HBOX[1] + HBOX[3];
  function openHeldPlay() {
    if (state !== 'play' || !G || heldOn()) return;
    state = 'pause';
    joy.on = false;
    for (const k in keys) keys[k] = false;
    tipSeen();
    openHeld('play', () => {
      if (state === 'pause') {
        state = 'play';
        last = performance.now();
      }
    });
  }
  function heldIcon(el, d) {
    if (d.icon) {
      iconStyle(el, d.icon);
      if (!NIC.has(d.icon)) {
        if (d.ink) el.style.filter = INKF;
        if (d.flt) el.style.filter = d.flt;
      }
    } else if (d.it !== undefined) itemIcon(el, d);
  }
  function heldRow(box, d, name, lv, desc, evo) {
    const it = mk('div', 'item'),
      ic = mk('div', 'ic'),
      mid = mk('div'),
      t = mk('div', 't', name);
    heldIcon(ic, d);
    if (evo) t.append(' ', mk('span', 'tag evo', '각성'));
    if (lv) t.append(mk('span', 'lv', lv));
    mid.append(t);
    for (const s of [].concat(desc)) if (s) mid.append(mk('div', 'd', s));
    it.append(ic, mid);
    box.append(it);
  }
  function openHeld(from, cb) {
    if (!G) return;
    heldFrom = from;
    heldCb = cb || null;
    const box = $('heldList'),
      boss = from === 'boss',
      sky = !!G.sky,
      ks = Object.keys(G.skills)
        .filter((k) => D.SKILLS[k] && G.skills[k] > 0)
        .sort((a, b) => (D.SKILLS[b].base ? 1 : 0) - (D.SKILLS[a].base ? 1 : 0) || G.skills[b] - G.skills[a]);
    box.innerHTML = '';
    const E7 = !!EL72(),
      C1 = ks.filter((k) => (!sky || E7) && isCombo(k)), // v70 조합 칸(증기 폭발·불바람도 여기) · v72 하늘 판 흑룡·청룡 조합
      E1 = E7 ? ks.filter(el72Of) : [], // v72 하늘 판 속성 기술
      W1 = ks.filter((k) => D.SKILLS[k].kind === 'w' && !D.SKILLS[k].hid && !C1.includes(k) && !E1.includes(k)),
      P1 = ks.filter((k) => D.SKILLS[k].kind === 'p'),
      H1 = ks.filter((k) => D.SKILLS[k].hid && !C1.includes(k)),
      X = HID ? HID.held() : [];
    const head = (t, s) => {
        const h = mk('div', 'loreHead', t);
        if (s) h.append(mk('small', '', ' ' + s));
        box.append(h);
      },
      txt = (k) => D.SKILLS[k].desc[0].replace(/^\[[^\]]*\] /, '');
    const card = (k) => {
      const d = D.SKILLS[k],
        l = G.skills[k],
        evo = !!d.base,
        p = d.kind === 'p',
        st = p && SKYV() && l >= 5 ? msLine(k, l) : '';
      heldRow(box, d, d.name, evo ? '' : `Lv ${l}/${maxOf(k)}`, [p ? `한 단계마다 ${SKYV() ? pasStep(k, l) : txt(k)}` : txt(k), st], evo);
    };
    if (boss) {
      const C = G.sky && G.sky.set && G.sky.set.carry,
        byName = (n) => Object.values(D.SKILLS).find((d) => d.kind === 'p' && d.name === n),
        pre = (G.sky && SKYPRE[G.sky.id]) || 'sf';
      if (C && C.rows.length) {
        head('가져온 힘', '— 하늘에서 키운 힘이 보스전에 이렇게 쓰여요');
        for (const [n, v] of C.rows)
          heldRow(
            box,
            byName(n.split('·')[0]) ||
              (n === '여의주'
                ? { it: IT.orb }
                : n === '보조 공격' && G.sky.set.assist[0]
                  ? D.SKILLS[G.sky.set.assist[0].k]
                  : n === '용의 비기'
                    ? D.SKILLS[pre + '_a']
                    : n === '합친 피해'
                      ? D.SKILLS.power
                      : D.SKILLS['br_' + G.sky.id]),
            n,
            '',
            v
          );
      }
    }
    if (sky && X.length) {
      head('비기');
      for (const x of X) heldRow(box, x.d, x.name, '', boss && x.sky ? x.desc + ' (하늘 판에서)' : x.desc);
    }
    if (W1.length) {
      head(sky ? '하늘 기술' : '공격', `${W1.length + (sky ? 0 : H1.length)}/${SKYV() ? 3 : D.MAX_WEAPONS}`);
      W1.forEach(card);
    }
    if (E1.length) {
      head('속성 기술', `${E1.length}/${el72N()} · 1부 기술`);
      E1.forEach(card);
    }
    if (C1.length) {
      head('조합', `${C1.length}/${D.COMBO.slots}`);
      C1.forEach(card);
    }
    if (P1.length) {
      head('강화', `${P1.length}/${D.MAX_PASSIVES}`);
      P1.forEach(card);
    }
    if (H1.length || (!sky && X.length)) {
      head('히든 기술');
      H1.forEach(card);
      if (!sky) for (const x of X) heldRow(box, x.d, x.name, '', x.desc);
    }
    if (!box.children.length) box.append(mk('div', 'note', '아직 얻은 기술이 없어요'));
    $('heldNote').textContent = sky ? `${D.DRAGONS[G.sky.id].name} · ${G.sky.si + 1}구간 · Lv ${G.p.lv}` : `${curName()} · Lv ${G.p.lv}`;
    $('app1').classList.toggle('heldTop', boss);
    if (!boss) hide('pause');
    show('held');
    document.querySelector('#held .panel').scrollTop = 0;
  }
  function closeHeld() {
    hide('held');
    $('app1').classList.remove('heldTop');
    if (heldFrom === 'pause') show('pause');
    heldFrom = '';
    const f = heldCb;
    heldCb = null;
    if (f) f();
  }
  {
    let dn = false;
    const h = $('held');
    h.addEventListener('pointerdown', (e) => {
      dn = e.target === h;
    });
    h.addEventListener('click', (e) => {
      if (dn && e.target === h && heldOn()) closeHeld();
      dn = false;
    });
  } // v52c: 창 바깥을 눌러 닫기(바깥에서 누르기 시작했을 때만 — 여는 손가락이 바로 닫지 않게)
  const heldOn = () => $('held').classList.contains('on'),
    SKYPRE = { fire: 'sf', water: 'sw', elec: 'se', wind: 'sn', dark: 'sd', blue: 'sb' };
  addEventListener(
    'keydown',
    (e) => {
      if (!heldOn()) return;
      e.stopImmediatePropagation();
      if (e.code === 'Escape' || e.code === 'KeyP') closeHeld();
    },
    true
  ); // 창이 떠 있는 동안 글쇠는 이 창만 받음(보스전 글쇠도 막음)
  const DEX_ALL = 5 + Object.keys(D.DRAGONS).length;
  const dexCount = () =>
    Object.keys(save().dex).filter((k) => /^s[0-4]$/.test(k)).length + Object.values(save().dragons || {}).filter((v) => v.n > 0).length;
  // ---------- 구슬 임무 · 여의주 · 승천 ----------
  const OQ = () => D.ORB_QUEST[save().orbQuest.idx];
  const oqGoal = () => {
    const q = OQ();
    return q.abs ? q.goal : Math.ceil(q.goal * (1 - (save().orbQuest.cut || 0)));
  }; // v24: 가게 '구슬 임무 진도'로 목표 -10%
  function oqProgress() {
    const sv = save(),
      q = OQ(),
      cur = sv.stats[q.stat] || 0;
    if (q.abs) return Math.min(q.goal, cur);
    if (sv.orbQuest.base === null) {
      sv.orbQuest.base = cur;
    }
    return Math.min(oqGoal(), cur - sv.orbQuest.base);
  }
  function checkOrbQuest() {
    const sv = save(),
      out = [];
    for (let g = 0; g < 8; g++) {
      const q = OQ();
      if (oqProgress() < oqGoal()) break;
      sv.orbs.empty++;
      out.push(`구슬 임무 완료: ${q.name} → 빈 구슬 +1`);
      sv.orbQuest.cut = 0;
      if (dragonOwned()) {
        const ob = sv.orbBuy;
        ob.q++;
        if (ob.q % D.ORB_BUY.every === 0) {
          ob.rights++;
          out.push('산신령: 빈 구슬을 하나 더 살 수 있게 되었다');
        }
      }
      const i = sv.orbQuest.idx;
      sv.orbQuest.idx = i === 0 ? 1 : (i % 5) + 1;
      sv.orbQuest.base = sv.stats[OQ().stat] || 0;
    }
    return out;
  }
  // 그림을 칸 안에 맞춰 그림 (contain). sil = 실루엣(먹빛 보라)
  function artFit(img, w, h, sil, pad = 4) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    if (!img) return c;
    /* v25: 아직 못 받은 그림은 빈 칸 */ const x = c.getContext('2d'),
      k = Math.min((w - pad * 2) / img.width, (h - pad * 2) / img.height),
      dw = img.width * k,
      dh = img.height * k;
    x.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
    if (sil) {
      x.globalCompositeOperation = 'source-in';
      x.fillStyle = '#3a342e';
      x.fillRect(0, 0, w, h);
      x.globalCompositeOperation = 'source-over';
    }
    return c;
  }
  // 용 6종: 설정화(dragon_set_1·2)에서 한 마리씩 자른 카드. 못 얻었으면 동양 용 실루엣(성장 줄의 천년 이무기, 날개 없음)
  function dragonCanvas(k, w, h, silhouette) {
    return silhouette ? artFit(A.gr_5, w, h, true) : artFit(A['dr_' + k], w, h, false, 2);
  }
  const ORB_COL = {
    fire: '#ff7a3c',
    water: '#4db5ff',
    elec: '#ffd93b',
    wind: '#5fd3b0',
    dark: '#5a3290',
    rainbow: 'conic-gradient(#ff7a3c,#ffd93b,#5fd3b0,#4db5ff,#8a5cc8,#ff7a3c)'
  };
  // v25: 여의주 = 줍는 것 시트의 구슬 그림에 기운 색을 곱해 물들임 (평평한 원 대신, 새 그림 없음)
  const ORB_CV = {};
  function orbCanvas(k) {
    if (ORB_CV[k]) return ORB_CV[k];
    const n = 96,
      c = document.createElement('canvas');
    c.width = c.height = n;
    const x = c.getContext('2d');
    if (!A.items) return c;
    x.drawImage(A.items, IT.orb * 96, 0, 96, 96, 0, 0, n, n);
    x.globalCompositeOperation = 'multiply';
    if (k === 'rainbow') {
      const g = x.createLinearGradient(0, 0, n, n);
      ['#ff7a3c', '#ffd93b', '#5fd3b0', '#4db5ff', '#8a5cc8'].forEach((col, i) => g.addColorStop(i / 4, col));
      x.fillStyle = g;
    } else x.fillStyle = ORB_COL[k];
    x.fillRect(0, 0, n, n);
    x.globalCompositeOperation = 'destination-in';
    x.drawImage(A.items, IT.orb * 96, 0, 96, 96, 0, 0, n, n);
    return (ORB_CV[k] = c);
  }
  function orbDot(k, dim) {
    const o = mk('div', 'orbDot orbArt'),
      c = document.createElement('canvas');
    c.width = c.height = 96;
    c.getContext('2d').drawImage(orbCanvas(k), 0, 0);
    o.append(c);
    if (dim) o.style.opacity = 0.5;
    return o;
  } /* toDataURL 은 file:// 에서 막혀 캔버스를 그대로 붙임 */
  // v25: 첫 용 전, '용이 되려면 무엇이 더 필요한지' (규칙은 그대로: 천년 묵은 이무기 + 여의주[빈 구슬 + 한 기운 100])
  function dragonSteps() {
    const sv = save(),
      q = OQ(),
      best = KI5.slice(0, 4).reduce((a, e) => (sv.ki[e] > sv.ki[a] ? e : a), 'fire'),
      orbHave = Object.keys(D.ORBS).some((k) => sv.orbs[k] > 0);
    const steps = [
      [sv.imugi > 0, `천년 묵은 이무기 ${sv.imugi > 0 ? sv.imugi + '마리 ✓' : '— 천 년 버티기'}`],
      [
        orbHave || sv.orbs.empty > 0,
        orbHave
          ? '여의주 ✓'
          : sv.orbs.empty > 0
            ? `빈 구슬 ${sv.orbs.empty}개 ✓`
            : `빈 구슬 — 구슬 임무 '${q.name}' ${oqProgress().toLocaleString()}/${oqGoal().toLocaleString()}`
      ],
      [orbHave || sv.ki[best] >= 100, orbHave ? '기운 ✓' : `한 기운 100 — 가장 많은 ${D.ELEMENTS[best].name} ${sv.ki[best]}/100`]
    ];
    return { steps, ready: steps.every((s) => s[0]) };
  }
  function nextBox(el, compact) {
    el.innerHTML = '';
    if (dragonOwned()) {
      el.style.display = 'none';
      return;
    }
    const sv = save();
    if (!(sv.imugi > 0) && !compact) {
      el.style.display = 'none';
      return;
    }
    const { steps, ready } = dragonSteps();
    el.style.display = '';
    el.append(mk('div', 't', ready ? '용이 될 준비가 되었다! 여의주에서 승천하자' : '용이 되려면'));
    for (const [ok, s] of steps) el.append(mk('div', ok ? 'ok' : 'no', s));
    {
      const sv2 = save(),
        best = KI5.slice(0, 4).reduce((a, e) => (sv2.ki[e] > sv2.ki[a] ? e : a), 'fire');
      if (!ready && sv2.ki[best] < 100 && !Object.keys(D.ORBS).some((k) => sv2.orbs[k] > 0))
        el.append(mk('div', 'hint', `다음 판도 ${D.ELEMENTS[best].name} 기술을 고르면 기운이 한곳에 빨리 모여요`));
    }
    if (ready || sv.imugi > 0) {
      const b = mk('button', 'btn small', '여의주 보기');
      b.addEventListener('click', () => {
        LAYERS.forEach(hide);
        openOrb();
      });
      el.append(b);
    }
  }
  function rainbowSeen() {
    const sv = save();
    return sv.orbs.rainbow > 0 || sv.dragons.blue.n > 0 || KI5.every((e) => sv.ki[e] >= D.ORBS.rainbow.hintAt);
  }
  function openOrb() {
    const sv = save();
    $('orbNote').textContent = '기운 + 빈 구슬 = 여의주. 천년 묵은 이무기 + 여의주 = 용';
    const kb = $('kiBars');
    kb.innerHTML = '';
    kb.append(mk('div', 'kiTop', `빈 구슬 ${sv.orbs.empty}개 · 천년 묵은 이무기 ${sv.imugi}마리`));
    for (const e of KI5) {
      const r = mk('div');
      r.append(mk('div', '', `${D.ELEMENTS[e].name} 기운 ${sv.ki[e]} / 100`));
      const bar = mk('div', 'bar'),
        f = mk('i');
      f.style.width = Math.min(100, sv.ki[e]) + '%';
      f.style.background = ELC[e];
      bar.append(f);
      r.append(bar);
      kb.append(r);
    }
    {
      const r = mk('div', 'kiBuy');
      if (dragonOwned()) {
        const n = sv.kiBuy || 0;
        r.append(mk('div', '', `기운 바꾸기 — 남은 ${n}번 (판을 끝낼 때마다 ${D.KI_BUY.n}번, 쌓이지 않아요)`));
        const row = mk('div', 'kiBtns');
        for (const e of KI5) {
          const dk = e === 'dark',
            cost = dk ? D.KI_BUY.dark : D.KI_BUY.cost,
            b = mk('button', 'btn small', `${D.ELEMENTS[e].name} +1 · ${cost}`);
          b.style.borderColor = ELC[e];
          b.disabled = n <= 0 || sv.gold < cost || (dk && (sv.kiDark || 0) <= 0);
          b.addEventListener('click', () => {
            if ((sv.kiBuy || 0) > 0 && sv.gold >= cost && (!dk || (sv.kiDark || 0) > 0)) {
              sv.gold -= cost;
              sv.ki[e]++;
              sv.kiBuy--;
              if (dk) sv.kiDark--;
              Store.save();
              sfx('gem');
              openOrb();
            }
          });
          row.append(b);
        }
        r.append(row, mk('div', 'kiSub', `검은 기운은 판마다 ${D.KI_BUY.darkMax}번까지`));
      } else r.append(mk('div', '', '첫 용을 얻으면 엽전으로 기운을 조금씩 바꿀 수 있어요'));
      kb.append(r);
    }
    kb.append(orbBuyRow());
    const box = $('orbList');
    box.innerHTML = '';
    for (const [k, o] of Object.entries(D.ORBS)) {
      const hid = o.hidden && !rainbowSeen(),
        it = mk('div', 'item'),
        mid = mk('div'),
        can = sv.orbs.empty > 0 && Object.entries(o.need).every(([e, n]) => sv.ki[e] >= n);
      it.append(hid ? Object.assign(mk('div', 'ic qm', '?'), {}) : orbDot(k, !sv.orbs[k]));
      mid.append(
        mk('div', 't', hid ? '???' : `${o.name}  (가진 수 ${sv.orbs[k]})`),
        mk(
          'div',
          'd',
          hid
            ? '숨겨진 여의주. 다섯 기운을 모두 모아 보자'
            : Object.entries(o.need)
                .map(([e, n]) => `${D.ELEMENTS[e].name} ${n}`)
                .join(' + ') + ' + 빈 구슬 1'
        )
      );
      const b = mk('button', 'btn small', '만들기');
      b.disabled = hid || !can;
      b.addEventListener('click', () => makeOrb(k));
      it.append(mid, b);
      box.append(it);
    }
    const asc = $('ascList');
    asc.innerHTML = '';
    for (const [k, dd] of Object.entries(D.DRAGONS)) {
      const o = D.ORBS[dd.orb];
      if (dd.hidden && !rainbowSeen()) continue;
      const it = mk('div', 'item'),
        mid = mk('div'),
        got = sv.dragons[k].n > 0;
      const cv0 = dragonCanvas(k, 112, 96, !got);
      it.append(cv0);
      mid.append(mk('div', 't', `${dd.name}` + (got ? ` ★${sv.dragons[k].n}` : '')), mk('div', 'd', `천년 묵은 이무기 1 + ${o.name} 1`));
      const b = mk('button', 'btn small', '승천');
      b.disabled = !(sv.imugi > 0 && sv.orbs[dd.orb] > 0);
      b.addEventListener('click', () => ascend(k));
      it.append(mid, b);
      asc.append(it);
    }
    $('goldTag').textContent = `엽전 ${sv.gold.toLocaleString()}`;
    show('orb');
  }
  // v24 빈 구슬 사기: 첫 용 뒤. 살 권리(구슬 임무 4번마다 1)가 있어야 하고 값은 살 때마다 1.6배
  const orbBuyCost = () => Math.round((D.ORB_BUY.cost * D.ORB_BUY.grow ** (save().orbBuy.n || 0)) / 100) * 100;
  function orbBuyRow() {
    const sv = save(),
      ob = sv.orbBuy,
      r = mk('div', 'item orbBuy'),
      ic = mk('div', 'ic'),
      mid = mk('div');
    itemIcon(ic, { it: D.ORB_BUY.it });
    r.append(ic, mid);
    if (!dragonOwned()) {
      r.classList.add('lock');
      mid.append(mk('div', 't', '빈 구슬 사기'), mk('div', 'd', '첫 용을 얻으면 열려요. 엽전으로 빈 구슬을 살 수 있어요'));
      return r;
    }
    const cost = orbBuyCost(),
      left = D.ORB_BUY.every - (ob.q % D.ORB_BUY.every);
    mid.append(
      mk('div', 't', `빈 구슬 사기 — 살 수 있는 수 ${ob.rights}`),
      mk('div', 'd', `구슬 임무를 ${D.ORB_BUY.every}번 이룰 때마다 1개 (다음까지 ${left}번). 값은 살 때마다 올라요`)
    );
    const b = mk('button', 'btn small', `${cost.toLocaleString()} 엽전`);
    b.disabled = ob.rights < 1 || sv.gold < cost;
    b.addEventListener('click', () => {
      if (ob.rights > 0 && sv.gold >= cost) {
        sv.gold -= cost;
        ob.rights--;
        ob.n++;
        sv.orbs.empty++;
        Store.save();
        sfx('evo');
        toast('빈 구슬을 샀다!');
        openOrb();
      }
    });
    r.append(b);
    return r;
  }
  // 아이콘: { icon: [시트, 칸] } 또는 { it: 줍는 것 시트 칸 }
  function itemIcon(el, o) {
    if (o.icon) return iconStyle(el, o.icon);
    el.style.backgroundImage = "url('assets/ink/items_ink.webp')";
    el.style.backgroundSize = '1200% 100%';
    el.style.backgroundPosition = `${(o.it / 11) * 100}% 0`;
  }
  // ---------- v24 산신령 가게: 판을 끝낼 때마다 3칸 새로 (첫 용 뒤) ----------
  function rollStore() {
    const sv = save(),
      st = sv.store,
      I = D.SHOP.items,
      pool = Object.keys(I).filter((k) => !(I[k].big && st.next[k]) && !(k === 'quest' && (sv.orbQuest.cut || OQ().abs)));
    st.items = [];
    st.bought = [];
    while (st.items.length < D.SHOP.slots && pool.length) {
      let t = Math.random() * pool.reduce((a, k) => a + I[k].w, 0),
        i = 0;
      while (i < pool.length - 1 && (t -= I[pool[i]].w) > 0) i++;
      const k = pool.splice(i, 1)[0];
      st.items.push(k === 'pack' ? `pack:${EL4[(Math.random() * 4) | 0]}` : k);
      st.bought.push(0);
    }
  }
  function openStore() {
    const sv = save(),
      st = sv.store,
      I = D.SHOP.items,
      box = $('storeList');
    box.innerHTML = '';
    const open = dragonOwned();
    if (open && !st.items.length) {
      rollStore();
      Store.save();
    }
    $('storeNote').textContent = open
      ? '판을 끝낼 때마다 물건이 바뀐다. 좋은 물건이 나올 때를 위해 엽전을 모아 두어도 좋다.'
      : '첫 용을 얻으면 가게를 연다. 이런 물건을 팔 생각이다.';
    $('storeGold').textContent = `가진 엽전 ${sv.gold.toLocaleString()}`;
    const next = Object.keys(st.next || {});
    $('storeNext').textContent = next.length ? `다음 판에 들고 갈 큰 부적: ${next.map((k) => I[k].name).join(', ')}` : '';
    const list = open ? st.items.map((s, i) => [s, i]) : Object.keys(I).map((k) => [k, -1]);
    for (const [s, i] of list) {
      const [k, el] = s.split(':'),
        it = I[k],
        done = i >= 0 && st.bought[i],
        b = mk('button', 'card charm' + (done ? ' on' : '')),
        ic = mk('div', 'ic'),
        wrap = mk('div');
      itemIcon(ic, it);
      if (it.big) ic.append(mk('span', 'bigMark', '大'));
      wrap.append(
        mk('div', 'nm', it.name),
        mk('div', 'ds', open ? it.desc(el ? D.ELEMENTS[el].name : '불꽃·물·번개·바람 중 하나') : it.desc('불꽃·물·번개·바람 중 하나'))
      );
      b.append(ic, wrap, mk('div', 'cost', done ? '샀음' : `${it.cost.toLocaleString()}`));
      b.disabled = !open || done || sv.gold < it.cost;
      b.addEventListener('click', () => buyStore(i));
      box.append(b);
    }
    $('goldTag').textContent = `엽전 ${sv.gold.toLocaleString()}`;
    show('store');
  }
  function buyStore(i) {
    const sv = save(),
      st = sv.store,
      s = st.items[i];
    if (!s || st.bought[i] || !dragonOwned()) return;
    const [k, el] = s.split(':'),
      it = D.SHOP.items[k];
    if (sv.gold < it.cost) return;
    if (k === 'quest' && (sv.orbQuest.cut || OQ().abs)) {
      toast('이번 구슬 임무에는 이미 썼어요');
      return;
    }
    sv.gold -= it.cost;
    st.bought[i] = 1;
    if (k === 'pack') {
      sv.ki[el] += it.n;
      toast(`${D.ELEMENTS[el].name} 기운 +${it.n}`);
    } else if (k === 'quest') {
      sv.orbQuest.cut = it.cut;
      toast('구슬 임무 목표가 줄었다');
    } else {
      st.next[k] = 1;
      toast(`${it.name}: 다음 판에 힘을 낸다`);
    }
    Store.save();
    sfx('gem');
    openStore();
  }
  function makeOrb(k) {
    const sv = save(),
      o = D.ORBS[k];
    if (sv.orbs.empty < 1 || !Object.entries(o.need).every(([e, n]) => sv.ki[e] >= n)) return;
    for (const [e, n] of Object.entries(o.need)) sv.ki[e] -= n;
    sv.orbs.empty--;
    sv.orbs[k]++;
    Store.save();
    sfx('evo');
    toast(`${o.name}를 만들었다!`);
    openOrb();
  }
  function ascend(k) {
    const sv = save(),
      dd = D.DRAGONS[k];
    if (sv.imugi < 1 || sv.orbs[dd.orb] < 1) return;
    sv.imugi--;
    sv.orbs[dd.orb]--;
    const first = sv.dragons[k].n === 0;
    sv.dragons[k].n++;
    if (first) {
      sv.dragons[k].at = new Date().toISOString().slice(0, 10);
      sv.gold += D.DRAGON_REWARD;
    }
    sv.stats.dragons = (sv.stats.dragons || 0) + 1;
    sv.stats.kinds = Object.values(sv.dragons).filter((v) => v.n > 0).length;
    sv.stats.dex = dexCount();
    for (const [m, line] of claimMissions()) {
      sv.gold += m.gold;
      setTimeout(() => toast(line), 2600);
    }
    Store.save();
    sfx('evo');
    hide('orb');
    $('ascTitle').textContent = `${ro(dd.name)} 승천!`;
    $('ascNote').textContent = first
      ? `${D.ENDING.ascend} (도감 등록 · 엽전 +${D.DRAGON_REWARD})`
      : `${dd.name}의 별이 늘었다 (★${sv.dragons[k].n})`;
    // v25: 화면 가득 승천 — 먹 번짐(0~1초) → 승천 그림이 떠오름(0.4~1.6초) → 속성 용으로(1.5~2.1초) → 낙관(2.2초) → 글·버튼. 그림은 있는 것(ascend·용 카드·낙관)
    const firstEver = first && sv.stats.kinds === 1;
    $('ascUnlock').style.display = firstEver ? '' : 'none';
    $('btnAscShoot').style.display = firstEver ? '' : 'none';
    const c = $('ascCv'),
      x = c.getContext('2d');
    show('ascend');
    $('ascText').classList.remove('on');
    const cw = c.clientWidth || 390,
      ch = c.clientHeight || 780,
      dp = Math.min(2, window.devicePixelRatio || 1) * (BOXK || 1);
    c.width = cw * dp;
    c.height = ch * dp;
    const W2 = c.width,
      H2 = c.height,
      aw = Math.min(W2 * 0.92, H2 * 0.62),
      img = dragonCanvas(k, 640, 520, false),
      up = artFit(A.ascendArt, 640, 520, false, 4),
      ink = blobImg('rgba(35,30,26,1)'),
      wash = blobImg(
        `rgba(${{ fire: '200,90,50', water: '70,130,190', elec: '200,170,60', wind: '80,170,140', dark: '80,50,120', blue: '70,140,200' }[k]},1)`
      );
    const t0 = performance.now(),
      cy = H2 * 0.4,
      ease = (v) => 1 - (1 - clamp(v, 0, 1)) ** 3;
    const anim = (now) => {
      const t = (now - t0) / 1000;
      x.clearRect(0, 0, W2, H2);
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * TAU + 0.6,
          r = ease((t - i * 0.06) / 1.0) * W2 * (0.55 + 0.12 * Math.sin(i * 1.7));
        x.globalAlpha = 0.22 * (1 - 0.5 * clamp((t - 1.6) / 1, 0, 1));
        x.drawImage(ink, W2 / 2 + Math.cos(a) * r * 0.25 - r, cy + Math.sin(a) * r * 0.2 - r, r * 2, r * 2);
      }
      {
        const r = ease((t - 1.3) / 0.9) * W2 * 0.75;
        x.globalAlpha = 0.35;
        x.drawImage(wash, W2 / 2 - r, cy - r * 0.8, r * 2, r * 1.6);
      }
      const k1 = ease((t - 0.4) / 1.2),
        k2 = clamp((t - 1.5) / 0.6, 0, 1),
        dh = (aw * 520) / 640;
      x.globalAlpha = k1 * (1 - k2);
      x.drawImage(up, W2 / 2 - aw / 2, cy - dh / 2 + (1 - k1) * H2 * 0.25, aw, dh);
      x.globalAlpha = k2;
      x.drawImage(img, W2 / 2 - aw / 2, cy - dh / 2, aw, dh);
      const SL =
        A.seal || document.querySelector('#byeong img'); /* SHEETS 의 seal 은 v22 주석 안에 들어가 읽히지 않음 → 화면 낙관 그림을 씀 */
      if (t > 2.2 && SL && SL.naturalWidth !== 0) {
        const s = 1 + 0.6 * (1 - ease((t - 2.2) / 0.25)),
          sw = aw * 0.16 * s,
          sh = (sw * (SL.naturalHeight || SL.height)) / (SL.naturalWidth || SL.width);
        x.globalAlpha = Math.min(1, (t - 2.2) / 0.15);
        x.drawImage(SL, W2 / 2 + aw * 0.36 - sw / 2, cy + dh * 0.42 - sh / 2, sw, sh);
      }
      x.globalAlpha = 1;
      if (t > 2.4) $('ascText').classList.add('on');
      if (t < 2.8 && $('ascend').classList.contains('on')) requestAnimationFrame(anim);
    };
    requestAnimationFrame(anim);
  }
  function grant(o) {
    const sv = save();
    for (const e of KI5) if (o.ki && o.ki[e]) sv.ki[e] += o.ki[e];
    for (const k in o.orbs || {}) sv.orbs[k] = (sv.orbs[k] || 0) + o.orbs[k];
    if (o.imugi) sv.imugi += o.imugi;
    Store.save();
  }
  function openDex() {
    const sv = save(),
      grid = $('dexGrid');
    grid.innerHTML = '';
    $('dexNote').textContent = `발견 ${dexCount()} / ${DEX_ALL} — 처음 보는 모습이 되면 엽전을 받아요`;
    const cell = (form, st, have, name) => {
      const c = artFit(A['gr_' + st], 184, 160, !have, 6);
      const d = mk('div', 'dex' + (have ? '' : ' no'));
      d.append(c, mk('div', '', have ? name : '???'));
      return d;
    };
    grid.append(mk('div', 'dexHead', '이무기의 성장 — 세월이 흐르면 자란다'));
    for (let st = 0; st <= 4; st++) {
      const v = sv.dex['s' + st];
      grid.append(cell(typeof v === 'string' ? v : 'wind', st, !!v, `${stageName(st)} · ${D.STAGES[st].year}년`));
    }
    {
      const won = (sv.stats.imugiTotal || sv.imugi || 0) > 0;
      const d = mk('div', 'dex' + (won ? '' : ' no'));
      d.append(artFit(A.gr_5, 184, 160, !won, 6), mk('div', '', won ? `천년 묵은 이무기 · ${D.WIN_YEAR}년` : '???'));
      grid.append(d);
    }
    grid.append(mk('div', 'dexHead', '용 — 천년 묵은 이무기 + 여의주'));
    for (const [k, dd] of Object.entries(D.DRAGONS)) {
      const v = sv.dragons[k],
        have = v.n > 0,
        hid = dd.hidden && !have,
        c = dragonCanvas(k, 184, 160, !have),
        el = mk('div', 'dex' + (have ? '' : ' no'));
      el.append(c, mk('div', '', hid ? '??? (숨겨진 용)' : have ? `${dd.name} ★${v.n}` : dd.name));
      if (have) el.append(mk('div', '', v.at));
      if (!hid) {
        const q = mk('div', 'dexSk', '하늘 기술: ' + skySkLine(k));
        q.style.cssText = 'font-size:11px;line-height:1.3;opacity:.8';
        el.append(q);
      }
      grid.append(el);
    }
    show('dex');
  } // v37: 용마다 하늘 기술 한 줄
  function skySkLine(id) {
    return Object.entries(D.SKILLS)
      .filter(([, d]) => d.sky === id)
      .map(([, d]) => d.name)
      .join(' · ');
  } // v37: 숨결 · ⓐ · ⓑ 이름

  // ---------- X1 무한 모드: 1000년에 판이 끝나지 않는다 ----------
  // 1000년 순간: 1부 결과를 바로 저장(이무기 +1·기운·엽전·임무·하늘 길 용 받기) → 짧은 알림(멈추지 않음, 잠깐 무적) → 계속. 적은 ENDLESS 배율로 급하게 세짐
  // 판 끝(죽음·그만하기·일시정지 '여기서 마치기'): 1000년 뒤에 번 것만 더 저장(두 번 주지 않음) → 성공 결과(실제 년수) → '승천 — 하늘 길로'. ?noendless = 끔
  const EN = D.ENDLESS || {},
    ENDL = !!EN.on && !/[?&]noendless(=|&|$)/.test(location.search);
  const fmtY = (v) => String(Math.floor(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const dT = () => (G && G.endless && !G.sky ? EN.tStart + Math.max(0, G.t - G.endless.t0) * EN.rate : G.t); // 적 세기 시계 (1000년 전·하늘 판 = G.t)
  const endK = (k) => {
    if (!G || !G.endless || G.sky) return 1;
    const c = EN[k];
    if (!c) return 1;
    const m = Math.max(0, G.t - G.endless.t0) / 60;
    return 1 + c[0] * m + c[1] * m * m;
  };
  function endName(y) {
    let n = D.WIN_NAME;
    for (const [yy, nm] of EN.names || []) if (y >= yy) n = nm;
    return n;
  }
  const curName = () => (G.endless && !G.sky ? endName(G.year) : stageName(G.p.stage));
  function endlessStart() {
    const p = G.p;
    G.won = true;
    G.res1 = commitRun(); // 1000년 결과 저장 = v39 skyAscend 와 같은 계산(yr 1000·성공 보너스·이무기 +1)
    const s0 = {
      t: Math.floor(G.t),
      kills: G.kills,
      bosses: G.bosses,
      coins: G.coins,
      ki: Object.assign({}, G.ki),
      eliteKills: G.eliteKills,
      marks: G.marksFound || 0,
      elKills: Object.assign({}, G.elKills),
      luck: { a: G.luck.a, b: G.luck.b, c: G.luck.c },
      dex: G.newDex.length,
      jin: G.jinGold || 0
    }; /* v43: 1000년 때 진진 엽전(천 년 몫은 commitRun 이 이미 저장) */
    G.endless = { t0: G.t, y0: Math.floor(G.year), snap: s0, pk: null, first: false, name: endName(G.year), done: false };
    {
      const pk = skyPickDragon();
      let gr = null;
      if (pk.real) gr = skyGrant(pk.id, pk.make);
      if (pk.real && !gr) pk.real = false;
      G.endless.pk = pk;
      G.endless.first = !!(gr && gr.first);
    } // 하늘 길 용 받기(여의주 → 용)도 이 순간 저장
    G.eNote = { t: EN.notice || 2.4, d: EN.notice || 2.4 };
    hideStory();
    G.flash = 0.5;
    p.inv = Math.max(p.inv, EN.inv || 1.5);
    G.eshots.length = 0;
    sfx('evo');
  }
  function endlessTick(dt) {
    const E = G.endless;
    if (G.eNote) {
      G.eNote.t -= dt;
      if (G.eNote.t <= 0) G.eNote = null;
    }
    const nm = endName(G.year);
    if (nm !== E.name) {
      E.name = nm;
      G.banner = { text: `${fmtY(G.year)}년 — ${nm}`, t: 3 };
      sfx('level');
    }
  }
  // 1000년 뒤에 번 몫만 저장 (판 수·끈질긴 기억·가게 다시 뽑기는 1000년 때 이미 함)
  function commitEndless() {
    const E = G.endless,
      s0 = E.snap,
      p = G.p,
      sv = save(),
      s = sv.stats,
      mul = 1 + 0.12 * metaLv('greed');
    const res = { time: Math.max(0, Math.floor(G.t) - s0.t), kills: G.kills - s0.kills, bosses: G.bosses - s0.bosses, stage: 0 },
      coins = G.coins - s0.coins;
    let gold = Math.floor((D.GOLD(res) + coins) * mul);
    const yr = Math.floor(G.year),
      best0 = s.bestYear || 0;
    s.years = (s.years || 0) + Math.max(0, yr - D.WIN_YEAR);
    s.bestYear = Math.max(best0, yr);
    sv.ki = sv.ki || { fire: 0, water: 0, elec: 0, wind: 0, dark: 0 };
    const dk = {};
    for (const e of KI5) {
      dk[e] = (G.ki[e] || 0) - (s0.ki[e] || 0);
      sv.ki[e] = (sv.ki[e] || 0) + dk[e];
    }
    s.elites = (s.elites || 0) + G.eliteKills - s0.eliteKills;
    s.marks = (s.marks || 0) + (G.marksFound || 0) - s0.marks;
    s.kills_wind = (s.kills_wind || 0) + G.elKills.wind - s0.elKills.wind;
    s.luckA = (s.luckA || 0) + G.luck.a - s0.luck.a;
    s.luckB = (s.luckB || 0) + G.luck.b - s0.luck.b;
    s.luckC = (s.luckC || 0) + G.luck.c - s0.luck.c;
    s.kills += res.kills;
    s.kills_fire += G.elKills.fire - s0.elKills.fire;
    s.kills_water += G.elKills.water - s0.elKills.water;
    s.kills_elec += G.elKills.elec - s0.elKills.elec;
    s.bosses += res.bosses;
    s.evolved = Math.max(s.evolved || 0, G.evoN);
    s.bestTime = Math.max(s.bestTime, Math.floor(G.t));
    s.maxLv = Math.max(s.maxLv, p.lv);
    s.dex = dexCount();
    const gold0 = gold,
      news = [];
    for (const st of G.newDex.slice(s0.dex)) {
      const g = D.DEX_REWARD[st];
      gold += g;
      news.push(`도감 등록: ${stageName(st)} (+${g})`);
    }
    for (const [m, line] of claimMissions()) {
      gold += m.gold;
      news.push(line);
    }
    for (const n of checkOrbQuest()) news.push(n);
    {
      const got = KI5.filter((e) => dk[e] > 0).map((e) => `${D.ELEMENTS[e].name} +${dk[e]}`);
      news.unshift(got.length ? `끝없는 길 기운: ${got.join(', ')}` : '끝없는 길 기운: 없음');
    }
    const jg = Math.max(0, (G.jinGold || 0) - (s0.jin || 0));
    sv.gold += gold + jg;
    Store.save();
    return {
      gold,
      jg,
      gold0,
      extra: gold - gold0,
      stay: res.time * 0.35 + res.kills * 0.06,
      pick: coins + res.bosses * 25,
      mul,
      news,
      yr,
      best0
    };
  }
  function endlessFinish() {
    const E = G.endless;
    hideStory();
    state = 'over';
    LAYERS.forEach(hide);
    sfx('hurt');
    E.done = true;
    G.eNote = null;
    const r = commitEndless(),
      r1 = G.res1 || { gold: 0, news: [] },
      p = G.p,
      tot = r1.gold + r.gold + r.jg;
    G.endlessYr = r.yr;
    G.res1 = Object.assign({}, r1, { gold: tot });
    G.runGold = tot - (G.jinGold || 0); /* v43: 무한 구간 진진은 차이만큼 한 번 저장, 광고 2배(runGold)에는 진진을 넣지 않음 */
    $('overArt').style.display = 'block';
    $('overTitle').textContent = `${endName(r.yr)} · ${fmtY(r.yr)}년`;
    $('overNote').textContent =
      `천 년을 넘어 ${fmtY(r.yr - D.WIN_YEAR)}년을 더 버텼다` + (r.yr > r.best0 ? ' — 새 최고 기록!' : ` (최고 ${fmtY(r.best0)}년)`);
    const box = $('overStats');
    box.innerHTML = '';
    for (const [k, v] of [
      ['세월', fmtY(r.yr) + '년'],
      ['최고 기록', fmtY(Math.max(r.best0, r.yr)) + '년'],
      ['버틴 시간', fmtTime(G.t)],
      ['레벨', 'Lv ' + p.lv],
      ['처치', G.kills + '마리']
    ]) {
      const d = mk('div', '', k);
      d.append(mk('b', '', v));
      box.append(d);
    }
    {
      const gl = $('goldLine');
      gl.textContent = `엽전 +${tot.toLocaleString()}`;
      gl.append(
        mk(
          'span',
          'goldSub',
          `천 년까지 ${r1.gold.toLocaleString()} · 끝없는 길 ${(r.gold + r.jg).toLocaleString()}` +
            (r.mul > 1 ? ` (황금 눈 +${Math.round((r.mul - 1) * 100)}% 포함)` : '')
        )
      );
    }
    nextBox($('overNext'));
    $('newList').innerHTML = '';
    for (const n of [...(r1.news || []).map((x) => '천 년: ' + x), ...r.news]) $('newList').append(mk('div', '', n));
    if (Store.held) {
      $('overNote').textContent = '시험 모드라 기록·엽전이 저장되지 않아요 (홈으로 가면 시험 전으로 돌아가요)';
      const gl = $('goldLine');
      gl.insertBefore(document.createTextNode(' — 시험이라 안 받음'), gl.querySelector('.goldSub'));
    } /* v43: 하늘 판 결과와 같은 시험 모드 안내 */
    upNextLine(tot);
    $('btnDouble').disabled = false;
    $('btnDouble').style.display = tot > 0 ? '' : 'none';
    $('btnRetry').textContent = E.pk ? '승천 — 하늘 길로' : '다시 도전';
    $('hudbtns').classList.remove('on');
    show('over');
  }
  // 결과 화면 '승천 — 하늘 길로': v39 의 1000년 승천 연출(3.2초) → 하늘 판. 용 받기·저장은 1000년 때 이미 함
  function endlessAscend() {
    const E = G.endless,
      pk = E.pk,
      p = G.p;
    LAYERS.forEach(hide);
    $('hudbtns').classList.add('on');
    G.over = false;
    p.hp = p.maxHp;
    p.inv = 3;
    G.eshots.length = 0;
    G.enemies.length = 0;
    G.boss = null;
    G.zones.length = 0; /* 승천 연출 때 1부 적을 지움(총괄 결정) */
    G.skyAsc = { t: 0, d: 3.2, id: pk.id, real: pk.real, made: !!pk.make, first: E.first };
    skyLoadArt(pk.id);
    G.flash = 0.7;
    sfx('evo');
    state = 'play';
    last = performance.now();
  }
  // ---------- v34 「하늘 길」(2부 정식): 1000년 → 승천 → 하늘 판(구간) → 요괴 기운 기둥 → 보스전(2부 '보스만') → 결과. 구간 6개 = 2부 보스 6마리 ----------
  // 기획: docs/2부_복합컨셉_기획안.md 4~7절 B안. 하늘 판은 G.sky 일 때만 도는 갈래(skyUpdate) — 1부 판(G.sky 없음)은 이 절을 지나지 않음. 수치는 data.js SKY
  // 옛 2부 '요괴 퇴치'(잡몹 구간 6폭)는 v34 에서 화면에서 내림(코드는 단독 시험판 shoot.html 과 보스전 졸개가 씀). 진도는 save().shoot.stage(깬 구간 수) 뜻 그대로, 새 값은 shoot.sky 에만
  const SK = D.SKY;

  if (!SHARE && /[?&]sky=any(&|$)/.test(location.search)) dbg.skyAny = true; // 시험: 용이 없어도 홈 2부 버튼으로 하늘 길(임시 용). 공유용은 무시
  const skyOpen = () => {
    const s = save().shoot;
    return clamp((s && s.stage) || 0, 0, SK.SEC.length - 1);
  }; // 열린 마지막 구간 (깬 구간 수 = shoot.stage)
  const skyForm = (id) => SK.form[id] || 'fire';
  // v34b 시험 모드(홈 맨 아래 스위치, 기본 꺼짐): 켜면 용이 없어도 하늘 길 — 6용(별 없음, 강화는 저장 값)·6구간. 그 판들은 저장하지 않음(Store.hold → 홈에서 release)
  const TRIAL_KEY = 'dragon_road_trial_v34b';
  const trialOn = () => {
    if (SHARE) return false; // 공유용: 저장값과 상관없이 늘 꺼짐
    try {
      return localStorage.getItem(TRIAL_KEY) === '1';
    } catch (e) {
      return false;
    }
  };
  function trialText() {
    const b = $('btnTrial');
    if (!b) return;
    const on = trialOn();
    b.textContent = `시험 모드: ${on ? '켜짐' : '꺼짐'}`;
    b.classList.toggle('on', on);
    b.style.display = SHARE ? 'none' : ''; // 공유용: 버튼 숨김
  }
  function trialToggle() {
    const on = !trialOn();
    try {
      if (on) localStorage.setItem(TRIAL_KEY, '1');
      else localStorage.removeItem(TRIAL_KEY);
    } catch (e) {}
    trialText();
    $('btnShoot').classList.toggle('locked', !dragonOwned() && !on);
    if (on)
      toast(
        '시험 모드: 여섯 용·여섯 구간을 맛보기로 — 기록과 엽전은 저장되지 않아요'
      ); /* K: '천골드 안 줌' — 시험 모드에서 번 엽전이 홈에서 사라지는 것을 미리 알림 */
    toast(on ? '시험 모드를 켰어요 — 하늘 길에서 용 6마리·6구간을 모두 고를 수 있고, 저장되지 않아요' : '시험 모드를 껐어요');
  }
  function trialHold() {
    if (!trialOn()) return false;
    Store.hold();
    const sv = save();
    for (const k of Object.keys(sv.dragons)) sv.dragons[k].n = 1;
    sv.shoot.stage = SK.SEC.length - 1;
    return true;
  } // 저장을 얼린 뒤 이 판들만 6용(별 없음)·6구간
  function skyHomeUi() {
    const b = $('btnShoot');
    if (!b) return;
    b.firstChild.textContent = '하늘 길';
  }
  const HF = window.HeroFX && window.HeroFX.on ? window.HeroFX : null; // v48 화신(js/hero.js). ?nohero = null
  function skyLoadArt(id) {
    return Promise.all([
      loadOne('sk_' + id, 'shoot/d_' + id + '_top_v24.webp'),
      HF && HF.load(id),
      loadOne('ufxA', 'shoot/fx_spA_soft.webp'),
      loadOne('ufxB', 'shoot/fx_spB.webp'),
      window.UltFX && UltFX.load(id),
      ...Object.entries(SK.Z2IMG).map(([k, f]) => loadOne(k, f))
    ]);
  } // 2부 위에서 본 용(3칸×2줄) + 2부 잡몹 시트 A·B·C
  // 1000년 순간 고르는 용: 여의주가 있으면(주 속성 먼저) 그 용으로 진짜 승천, 만들 재료(빈 구슬 + 기운)가 있으면 만들어서 승천, 없으면 주 속성 '임시 용'
  function skyPickDragon() {
    const sv = save(),
      el = EL4.includes(G.p.form) ? G.p.form : mainEl(),
      order = [el, ...Object.keys(D.DRAGONS).filter((k) => k !== el && !D.DRAGONS[k].hidden)];
    for (const k of order) if ((sv.orbs[D.DRAGONS[k].orb] || 0) >= 1) return { id: k, real: true };
    for (const k of order) {
      const o = D.ORBS[D.DRAGONS[k].orb];
      if (o && (sv.orbs.empty || 0) >= 1 && Object.entries(o.need).every(([e, n]) => (sv.ki[e] || 0) >= n))
        return { id: k, real: true, make: true };
    }
    return { id: el, real: false };
  }
  function skyGrant(k, make) {
    const sv = save(),
      dd = D.DRAGONS[k]; // ascend() 의 저장 부분만 (화면 없이)
    if (make) {
      const o = D.ORBS[dd.orb];
      for (const [e, n] of Object.entries(o.need)) sv.ki[e] -= n;
      sv.orbs.empty--;
      sv.orbs[dd.orb] = (sv.orbs[dd.orb] || 0) + 1;
    }
    if (sv.imugi < 1 || (sv.orbs[dd.orb] || 0) < 1) return false;
    sv.imugi--;
    sv.orbs[dd.orb]--;
    const first = sv.dragons[k].n === 0;
    sv.dragons[k].n++;
    if (first) {
      sv.dragons[k].at = new Date().toISOString().slice(0, 10);
      sv.gold += D.DRAGON_REWARD;
    }
    sv.stats.dragons = (sv.stats.dragons || 0) + 1;
    sv.stats.kinds = Object.values(sv.dragons).filter((v) => v.n > 0).length;
    sv.stats.dex = dexCount();
    for (const [m] of claimMissions()) sv.gold += m.gold;
    Store.save();
    return { first };
  }
  // 1000년: 1부 결과를 먼저 저장(이무기 +1·기운·골드) → 승천 연출 3.2초 → 하늘 판. 하늘에서 지거나 꺼도 이무기·1부 보상은 남음
  function skyAscend() {
    G.won = true;
    G.res1 = commitRun();
    const pk = skyPickDragon();
    let gr = null;
    if (pk.real) gr = skyGrant(pk.id, pk.make);
    if (pk.real && !gr) pk.real = false;
    G.skyAsc = { t: 0, d: 3.2, id: pk.id, real: pk.real, made: !!pk.make, first: !!(gr && gr.first) };
    skyLoadArt(pk.id);
    G.flash = 0.7;
    G.eshots.length = 0;
    sfx('evo');
  }
  function skyBegin(id, real, home, si) {
    if (id === 'dark') {
      inkRow('f6', 0);
      inkRow('f3', 0);
      inkRow('f1', 2);
      inkRow('f6', 2);
      inkRow('f1', 1);
    }
    /* v50: 먹색 줄을 판 열 때 미리 칠함(싸우다 끊기지 않게) */ const p = G.p,
      sv = save();
    si = si == null ? skyOpen() : si;
    const sec = SK.SEC[si];
    G.sky = {
      id,
      real,
      home: !!home,
      si,
      sec,
      t: 0,
      pillar: null,
      gauge: SK.gaugeStart,
      ult: null,
      ults: 0,
      winds: [],
      terr: [],
      bolts: [],
      darkK: 0,
      inDark: false,
      boltHit: 0,
      darkT: 0,
      boost: 0,
      windN: 0,
      head: -Math.PI / 2,
      dh: -Math.PI / 2,
      td: 0,
      bend: 0,
      side: 1,
      sideT: 0,
      turn: 0,
      acc: 0,
      eliteT: SK.eliteEvery * 0.6,
      midN: 0,
      flockT: 14,
      kills0: G.kills,
      lv0: p.lv,
      enc: null,
      shots: 0,
      hit: 0,
      minHp: 1,
      ultT: 0,
      bT: 0.4
    };
    G.enemies.length = 0;
    G.eshots.length = 0;
    G.zones.length = 0;
    G.gems.length = 0;
    G.solids = [];
    G.marks = [];
    G.needMarks = false;
    G.rift = null;
    G.dice = null;
    G.meetAt = Infinity;
    G.boss = null;
    G.warp = null;
    G.win = null;
    G.turn = null;
    G.ki = { fire: 0, water: 0, elec: 0, wind: 0, dark: 0 };
    G.coins = 0;
    G.bosses = 0;
    G.eliteKills = 0;
    G.newDex = [];
    G.over = false;
    p.look = -Math.PI / 2;
    p.aim = p.look; // v36: 하늘 판은 위를 보고 시작
    if (!home) {
      const keep = {};
      for (const [k, l] of Object.entries(G.skills)) if (D.SKILLS[k] && D.SKILLS[k].kind === 'p') keep[k] = l;
      G.skills = keep;
    } // v37 ②: 1000년 이어 옴 = 1부 강화 카드만 단계 그대로, 공격 카드·각성은 내려놓음
    G.skills['br_' + id] = Math.max(1, G.skills['br_' + id] || 0);
    G.cd = {};
    G.cd2 = {};
    G.orbit = null;
    G.fieldR = 0;
    G.fieldR2 = 0;
    G.clouds.length = 0;
    G.shots.length = 0;
    G.fx.length = 0;
    p.shield = 0;
    G.breathR = 0;
    recalc();
    if (!home) {
      p.xp = 0;
      p.need = skyNeed(1);
      G.sky.swap = Object.keys(G.skills).filter((k) => D.SKILLS[k].kind === 'p').length >= D.MAX_PASSIVES ? 1 : 0;
    } // 기본 공격(숨결) 카드 1단계를 들고 시작
    p.hp = p.maxHp;
    p.inv = 2;
    p.vx = p.vy = 0;
    G.cam.x = p.x;
    G.cam.y = p.y;
    G.wf = 1;
    G.banner = {
      text: real
        ? `${D.DRAGONS[id].name}${jong(D.DRAGONS[id].name) ? '과' : '와'} ${si + 1}구간 — 요괴 기운 기둥을 찾아라`
        : `임시 ${D.DRAGONS[id].name}(이번 판만) · ${si + 1}구간 — 요괴 기운 기둥을 찾아라`,
      t: 3.4
    };
    if (!home) G.banner = { text: '용이 되어 새 기술을 익힌다 · 강화는 그대로', t: 3.6 }; // v37 ②: 이어 옴 시작 안내
    sv.shoot = sv.shoot || {};
    const S2 = sv.shoot.sky || (sv.shoot.sky = { plays: 0, clears: 0, best: {}, last: '' });
    S2.plays++;
    S2.last = id;
    Store.save(); // 저장: shoot.v 는 그대로(1), 새 열쇠 shoot.sky 만 더함
    skyBtn(true);
    if (!dbg.bot) showStory(sec.name, sec.line, 4200);
    else hideStory();
  }
  // v34 홈 2부 버튼 '하늘 길': 2부 용 고르기 화면을 다시 써서 용 + 열린 구간을 고름 → 1부 빌드 없이 Lv 1 + 숨결로 하늘 판
  function skyPickOpen() {
    trialHold();
    const sv = save(),
      own = Object.keys(D.DRAGONS).filter((k) => sv.dragons[k] && sv.dragons[k].n > 0);
    if (!own.length && !dbg.skyAny) return toast('용을 한 마리 얻으면 하늘 길이 열려요'); // 홈 2부 버튼: 2부 용 고르기 화면에서 용 + 구간 → 하늘 판
    foldSwap(() => {
      state = 'shoot';
      LAYERS.forEach(hide);
      hideStory();
      $('hudbtns').classList.remove('on');
      joy.on = false;
      for (const k in keys) keys[k] = false;
      $('shootHost').style.display = 'block';
      const o = shootOpts();
      if (dbg.skyAny && !own.length) o.dragons.fire = 1;
      Shoot.mount(
        $('shootHost'),
        Object.assign(o, {
          skyPick: {
            lines: Object.fromEntries(Object.keys(D.DRAGONS).map((k) => [k, skySkLine(k)])),
            onPick: (id, si) =>
              foldSwap(() => {
                Shoot.unmount();
                $('shootHost').style.display = 'none';
                skyStartHome(id, si);
              })
          }
        })
      );
    });
  }
  function skyStartHome(id, si) {
    const sv = save(),
      own = Object.keys(D.DRAGONS).filter((k) => sv.dragons[k] && sv.dragons[k].n > 0);
    if (!own.length && !dbg.skyAny) return toast('용을 한 마리 얻으면 하늘 길이 열려요');
    id = id || (own.includes((sv.shoot || {}).last) ? sv.shoot.last : own[0] || 'fire');
    si = clamp(si == null ? skyOpen() : si, 0, skyOpen());
    initAudio();
    newGame();
    G.charm = {};
    const p = G.p,
      Hm = SK.home;
    p.stage = 4;
    p.form = skyForm(id);
    G.S = D.STAGES[4].S;
    G.zoomRel = D.STAGES[4].zoom;
    G.evoAt = 0;
    G.skills = {};
    p.lv = Hm.lv;
    recalc(); // v34: 1부 카드 없음 — 기본 무기는 용의 숨결
    p.xp = 0;
    recalc();
    p.hp = p.maxHp;
    G.skyHome = true;
    LAYERS.forEach(hide);
    $('hudbtns').classList.add('on');
    state = 'play';
    last = performance.now();
    skyLoadArt(id);
    skyBegin(id, !!(sv.dragons[id] && sv.dragons[id].n > 0), true, si);
    p.need = skyNeed(p.lv);
  }
  // 필살 버튼: 2부 필살 버튼과 같은 자리·같은 크기(2부 상자 360×640 오른쪽 아래)
  function skyBtn(on) {
    let b = $('skyUlt');
    if (!b) {
      b = document.createElement('button');
      b.id = 'skyUlt';
      b.innerHTML = '<span class="f"></span><span class="l">필살</span>';
      Object.assign(b.style, {
        position: 'absolute',
        zIndex: 5,
        borderRadius: '50%',
        border: '3px solid #1f1a15',
        background: '#f6eedb',
        font: `700 15px ${FONT}`,
        color: '#1f1a15',
        padding: 0,
        overflow: 'hidden',
        touchAction: 'none',
        display: 'none'
      });
      b.querySelector('.f').setAttribute('style', 'position:absolute;left:0;right:0;bottom:0;background:rgba(31,26,21,.22);');
      b.querySelector('.l').setAttribute('style', 'position:relative;line-height:1.1');
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        skyUseUlt();
      });
      $('app1').append(b);
    }
    if (on) {
      const vw = W * BOXK,
        vh = H * BOXK,
        sc = Math.min((vw - 16) / 360, (vh - 16) / 640),
        ox = (vw - 360 * sc) / 2,
        oy = (vh - 640 * sc) / 2,
        bs = Math.round(Math.max(30, Math.min(160, 70 * sc)));
      Object.assign(b.style, {
        width: bs / BOXK + 'px',
        height: bs / BOXK + 'px',
        left: (ox + 360 * sc - bs - 14 * sc) / BOXK + 'px',
        top: (oy + 640 * sc - bs - 16 * sc) / BOXK + 'px',
        fontSize: Math.round((15 * bs) / 70) / BOXK + 'px'
      });
    }
    b.style.display = on ? 'block' : 'none';
    if (!on && b._hero) b._hero.style.display = 'none';
  }
  function skySyncBtn() {
    const b = $('skyUlt'),
      K = G && G.sky;
    if (!b || !K) return;
    const k = clamp(K.gauge / 100, 0, 1),
      hf = !!HF && (K.pip || 0) >= HF.C.need,
      ready = K.hero ? false : (hf || k >= 1) && !K.ult && !K.enc,
      U = SK.ULT[K.id];
    if (HF) HF.btn(b, { show: !K.enc, id: K.id, pip: K.pip || 0, ready: hf && ready, t: K.hero ? K.hero.t : null, now: G.t });
    b.querySelector('.f').style.height = (k * 100).toFixed(0) + '%';
    b.style.background = ready ? '#fff8e6' : '#f6eedb';
    b.style.boxShadow = ready ? '0 0 0 3px #f6eedb, 0 0 0 5px #1f1a15' : 'none';
    const t = K.hero
        ? Math.max(0, Math.ceil(HF.C.dur - K.hero.t)) + '초'
        : hf
          ? '화신'
          : ready
            ? U.name
            : '필살 ' + Math.floor(k * 100) + '%',
      l = b.querySelector('.l');
    if (l.dataset.t !== t) {
      l.dataset.t = t;
      l.innerHTML = ready && t.length > 3 ? t.replace(' ', '<br>') : t;
    }
  }
  function skyPick() {
    let tot = 0;
    const c = [];
    for (const [k, w] of Object.entries(G.sky.sec.en)) {
      const d = SK.EN[k];
      if (!d || (d.spr ? !A['m_' + d.spr] : !A[SK.Z2[d.z2].img])) continue;
      c.push([k, w]);
      tot += w;
    }
    let r = Math.random() * tot;
    for (const [k, w] of c) {
      r -= w;
      if (r <= 0) return k;
    }
    return c.length ? c[c.length - 1][0] : null;
  }
  const skyP = () => SK.home; // v37: 이어 옴도 홈 시작과 같은 흐름(home 값) — 차이는 cont.hpX·dmgX   // v34: 홈 시작(home) / 1000년 이어하기(cont) 처음 몇 분 누그러뜨림 값
  const skyHomeK = (t, a0, a1 = 1) => {
    const H = skyP();
    return a0 + (a1 - a0) * Math.pow(Math.min(1, t / H.ramp), H.pow);
  }; // v34 홈 시작: 처음엔 적이 약하고 ramp 초에 걸쳐 보통
  function skyEnemy(key, x, y, d = SK.EN[key]) {
    const T = D.TIER[4],
      t = G.sky.t,
      sec = G.sky.sec,
      hp =
        d.hp *
        T.hp *
        SK.hp(t) *
        sec.k *
        skyHomeK(t, skyP().hp0, skyP().hp1) *
        (SK.home.hpB *
          (G.sky.home ? 1 : SK.cont.hpX * ((SK.cont.secR || [])[G.sky.si] || 1) * ((SK.cont.drK || {})[G.sky.id] || 1)) *
          (SK.home.secK[G.sky.si] || 1)) *
        lapK('hp'); /* v37: secK = 구간마다 기울기 맞춤(새 규칙만) */ /* v37 B: 카드가 적게 붙는 만큼 적 체력 배율 */
    const e = {
      fz: 1,
      type: key,
      d,
      mk: d.spr || '',
      z2: d.z2 ? SK.Z2[d.z2] : null,
      oct: 2,
      col: 0,
      tier: 4,
      x,
      y,
      hp,
      maxHp: hp,
      spd: d.spd * T.spd * SK.spd(t) * rand(0.9, 1.1),
      r: d.size * 0.3,
      size: d.size,
      dmg:
        d.dmg *
        T.dmg *
        SK.dmg(t) *
        (0.6 + 0.4 * sec.k) *
        skyHomeK(t, skyP().dmg0) *
        (SK.home.dmgB * (G.sky.home ? 1 : SK.cont.dmgX) * (SK.home.secK[G.sky.si] || 1)) *
        lapK('dmg'),
      xp: d.xp * T.xp * SK.xp * SK.home.xp,
      flash: 0,
      kx: 0,
      ky: 0,
      face: 1,
      ph: rand(TAU),
      shot: rand(1.2, d.shoot ? d.shoot.cd : 3),
      hitCd: {},
      boss: false,
      dead: false,
      born: G.t,
      burn: 0,
      burnDps: 0,
      slow: 0,
      stun: 0,
      el: 'none'
    };
    G.enemies.push(e);
    return e;
  }
  function skySpawn(dt) {
    const K = G.sky,
      t = K.t,
      H = skyP(),
      hr = Math.min(1, t / H.ramp);
    K.acc += dt;
    const iv = SK.interval(t) / (H.rate0 + (1 - H.rate0) * hr); // v34 홈 시작: 처음엔 적이 드물게
    while (K.acc >= iv) {
      K.acc -= iv;
      if (G.enemies.length >= SK.cap(t) * (H.cap0 + (1 - H.cap0) * hr)) continue;
      for (let k = 0, n = SK.batch(t); k < n; k++) {
        const ty = skyPick();
        if (!ty) break;
        const [x, y] = ringPos(SK.EN[ty].size * 0.6);
        skyEnemy(ty, x, y);
      }
    }
    K.eliteT -= dt;
    if (K.eliteT <= 0) {
      K.eliteT = SK.eliteEvery;
      const mk2 = K.sec.mid[K.midN++ % K.sec.mid.length],
        M = SK.MIDS[mk2];
      if (M && A[SK.Z2[M.z2].img]) {
        const n = K.sec.twin ? 2 : 1,
          [x, y] = ringPos(300); // v34: 강적 = 그 구간 2부 중간 보스 (2부 잡몹 시트 그림을 크게)
        for (let i = 0; i < n; i++) {
          const e = skyEnemy(mk2, x + i * 700, y, M);
          e.elite = true;
          e.mid = true;
          e.hp *= 10 / n;
          e.maxHp = e.hp;
          e.dmg *= 1.4;
          G.elites++;
        }
        G.banner = { text: `하늘의 강적 — ${M.name}${n > 1 ? ' 둘' : ''}! 쓰러뜨리면 보물 상자`, t: 2.4, warn: true };
      }
    }
    K.flockT -= dt;
    if (K.flockT <= 0 && A['m_bat']) {
      K.flockT = SK.flockEvery;
      const a = rand(TAU),
        R = Math.hypot(VW, VH) * 0.6,
        sx = G.p.x + Math.cos(a) * R,
        sy = G.p.y + Math.sin(a) * R,
        side = a + Math.PI / 2,
        v = 1500; // 떼가 화면을 가로지름 (2부 줄 비행처럼 곧게)
      for (let i = 0; i < SK.flockN; i++) {
        const o = (i - SK.flockN / 2) * 260,
          e = skyEnemy('bat', sx + Math.cos(side) * o - Math.cos(a) * (i % 3) * 200, sy + Math.sin(side) * o - Math.sin(a) * (i % 3) * 200);
        e.lin = [-Math.cos(a) * v, -Math.sin(a) * v];
        e.spd = 0;
        e.hp *= 0.5;
        e.maxHp = e.hp;
        e.flockT = 4.5;
      }
      G.banner = { text: '그슨새 떼가 몰려온다!', t: 1.8, warn: true };
    }
  }
  const OLDWAVE2 = new URLSearchParams(location.search).has('oldwave2'),
    FLOCK_MAX = 20; // v53 웨이브 소멸: 그슨새 떼는 4.5초가 지나도 화면 밖으로 빠져나간 뒤에만 지움(전: 화면 한가운데서 그냥 사라짐). 끝내 안 나가면 4.5+20초에 먹으로 흩어짐. ?oldwave2 = v52
  function skyFlockGone(e) {
    if (OLDWAVE2) return true;
    const dx = e.x - G.cam.x,
      dy = e.y - G.cam.y,
      m = e.size,
      off = dx < -VW / 2 - m || dx > VW / 2 + m || dy < -VH / 2 - m * 1.3 || dy > VH / 2 + m;
    /* off = 그리기 목록(skyWorld)에서 빠지는 자리 */ if (off && dx * e.lin[0] + dy * e.lin[1] > 0) return true;
    if (e.flockT > -FLOCK_MAX) return false;
    if (!off) burst(e.x, e.y - e.size * 0.3, 6, 'ink', e.size * 2, e.size * 0.16, 0.5);
    return true;
  }
  // 탄 쏘는 적: aim = 용을 겨눈 부채꼴, ring = 둥근 탄. 2부 탄 색 규칙(진분홍 0·주황 1, 흰 심지·어두운 테)
  function skyShooters(dt) {
    const p = G.p,
      vk = Math.min(1, (G.zoomRel || SK.zoom) / SK.zoom),
      hw = VW * 0.56 * vk,
      hh = VH * 0.56 * vk; /* v37 C: 쏘기 시작하는 거리는 v36 화면 넓이 그대로(줌아웃해도 탄 압박 같게) */
    for (const e of G.enemies) {
      if (e.dead) continue;
      if (e.lin) {
        e.x += e.lin[0] * dt;
        e.y += e.lin[1] * dt;
        e.flockT -= dt;
        if (e.flockT <= 0 && skyFlockGone(e)) e.dead = true;
        continue;
      }
      const S = e.d.shoot;
      if (!S || e.stun > 0 || Math.abs(e.x - G.cam.x) > hw || Math.abs(e.y - G.cam.y) > hh) continue;
      e.shot -= dt;
      if (e.shot > 0) continue;
      e.shot = S.cd * rand(0.85, 1.15);
      if (G.sky.inDark && !e.mid) continue; // v34 먹구름 안: 잡몹은 용을 못 찾아 쏘지 않음
      const y0 = e.y - e.size * 0.3,
        [ax0, ay0] = skyHitPt(),
        a0 = Math.atan2(ay0 - y0, ax0 - e.x),
        dmg = e.dmg * SK.shotDmg,
        push = (a) => {
          if (G.eshots.length < 260) {
            G.eshots.push({
              x: e.x,
              y: y0,
              vx: Math.cos(a) * S.spd * lapK('spd'),
              vy: Math.sin(a) * S.spd * lapK('spd'),
              r: SK.shotR * (e.elite ? 1.3 : 1),
              dmg,
              t: SK.shotT,
              c: S.c,
              sky: 1
            });
            G.sky.shots++;
          }
        };
      if (S.k === 'ring') {
        const o = rand(TAU);
        for (let i = 0; i < S.n; i++) push(o + (i * TAU) / S.n);
      } else for (let i = 0; i < S.n; i++) push(a0 + (i - (S.n - 1) / 2) * (S.spread || 0));
    }
  }
  // 바람길: 흐르는 바람 띠. 지나가면 2초 동안 빨라짐
  function skyWind(dt) {
    const K = G.sky,
      p = G.p,
      Wd = SK.wind,
      far = Math.hypot(VW, VH) * 1.3;
    K.winds = K.winds.filter((w) => Math.hypot(w.x - p.x, w.y - p.y) < far);
    while (K.winds.length < Math.max(1, Math.min(Wd.n, Math.round(K.sec.terr.wind)))) {
      const mv = Math.hypot(p.vx, p.vy) > 50 ? Math.atan2(p.vy, p.vx) : rand(TAU),
        a = mv + rand(-1.1, 1.1),
        d = rand(0.55, 1.1) * Math.hypot(VW, VH) * 0.6;
      K.winds.push({
        x: p.x + Math.cos(a) * d,
        y: p.y + Math.sin(a) * d,
        a: rand(TAU),
        len: Wd.len * rand(0.8, 1.2),
        w: Wd.w,
        ph: rand(10)
      });
    }
    for (const w of K.winds) {
      const dx = p.x - w.x,
        dy = p.y - w.y,
        al = dx * Math.cos(w.a) + dy * Math.sin(w.a),
        pe = -dx * Math.sin(w.a) + dy * Math.cos(w.a);
      if (Math.abs(al) < w.len / 2 && Math.abs(pe) < w.w / 2) {
        if (K.boost <= 0) {
          K.windN++;
          G.texts.push({ x: p.x, y: p.y - 420, t: 0.8, s: '바람길!', c: '#e8f4ff' });
        }
        K.boost = Wd.dur * (ms('speed', 5) ? D.SKY.ms.windK : 1);
        const f = Math.cos(angDiff(Math.atan2(p.vy, p.vx), w.a));
        p.vx += Math.cos(w.a) * 900 * dt * (f >= 0 ? 1 : -1);
        p.vy += Math.sin(w.a) * 900 * dt * (f >= 0 ? 1 : -1);
      }
    }
  }
  // v34 구름 지형: 먹구름(안에서 느려지고 화면이 흐려짐, 잡몹 탄이 겨누지 못함) · 벼락 구름(먹선 예고 0.6초 뒤 내리침 — 용·적 모두, 2부 '예고 없는 즉사 없음' 규칙)
  function skyTerr(dt) {
    const K = G.sky,
      p = G.p,
      T = SK.terr,
      far = Math.hypot(VW, VH) * 1.5,
      tw = K.sec.terr;
    K.terr = K.terr.filter((c) => (c.life -= dt) > 0 && Math.hypot(c.x - p.x, c.y - p.y) < far);
    while (K.terr.length < T.n) {
      const k = Math.random() * (tw.dark + tw.bolt) < tw.dark ? 'dark' : 'bolt',
        C = T[k],
        mv = Math.hypot(p.vx, p.vy) > 50 ? Math.atan2(p.vy, p.vx) : rand(TAU),
        a = mv + rand(-1.3, 1.3),
        d = rand(0.6, 1.25) * Math.hypot(VW, VH) * 0.6;
      K.terr.push({
        k,
        x: p.x + Math.cos(a) * d,
        y: p.y + Math.sin(a) * d,
        r: (k === 'dark' ? C.r : C.cloudR) * rand(0.85, 1.15),
        life: C.life * rand(0.8, 1.2),
        next: rand(0.8, C.every || 1),
        ph: rand(10)
      });
    }
    K.inDark = false;
    for (const c of K.terr) {
      const d = Math.hypot(p.x - c.x, p.y - c.y);
      if (c.k === 'dark') {
        if (d < c.r * 0.85) K.inDark = true;
        for (const e of G.enemies)
          if (!e.dead && !e.mid && Math.abs(e.x - c.x) < c.r && Math.hypot(e.x - c.x, e.y - c.y) < c.r * 0.8)
            e.slow = Math.max(e.slow, 0.3);
      } else {
        c.next -= dt;
        if (c.next <= 0) {
          c.next = T.bolt.every * rand(0.75, 1.25);
          const near = d < c.r * 1.1,
            tx = near ? p.x + p.vx * 0.5 + rand(-160, 160) : c.x + rand(-0.6, 0.6) * c.r,
            ty = near ? p.y + p.vy * 0.5 + rand(-160, 160) : c.y + rand(-0.6, 0.6) * c.r; // 용이 구름 밑이면 용이 갈 자리를 노림
          K.bolts.push({ x: tx, y: ty, t: T.bolt.warn, d: T.bolt.warn, hit: false, fade: 0.35 });
        }
      }
    }
    if (K.inDark) K.darkT += dt;
    K.darkK += ((K.inDark ? 1 : 0) - K.darkK) * Math.min(1, dt * 4);
    for (const b of K.bolts) {
      if (!b.hit) {
        b.t -= dt;
        if (b.t <= 0) {
          b.hit = true;
          const R = T.bolt.r;
          G.shake = Math.max(G.shake, 0.25);
          sfx('zap');
          if (Math.hypot(skyHitPt()[0] - b.x, skyHitPt()[1] - b.y) < R + SP_R() * 0.5 && p.inv <= 0) {
            hurtPlayer(p.maxHp * T.bolt.dmg * (ms('armor', 5) ? D.SKY.ms.boltK : 1));
            K.boltHit++;
          }
          for (const e of G.enemies)
            if (!e.dead && Math.hypot(e.x - b.x, e.y - b.y) < R + e.r)
              hurtEnemy(e, e.maxHp * T.bolt.enemyK * (e.elite ? 0.15 : 1), b.x, b.y, 0, 'elec');
        }
      } else b.fade -= dt;
    }
    K.bolts = K.bolts.filter((b) => !b.hit || b.fade > 0);
  }
  // v34 용의 숨결 = 하늘 판 기본 무기 (용마다 2부 탄을 1부식 자동 공격으로). 가까운 적을 겨눔, 없으면 가는 쪽. 피해 = 1부 피해 배율(카드·레벨·영구 성장) × 2부 강화 공격
  function skyFireDir() {
    const K = G.sky;
    return K.dh;
  } // v36: 하늘 판 발사 방향 = 그림 머리 방향(그림이 스틱 쪽으로 일정한 빠르기로 돎)
  function skyBreath(dt) {
    const K = G.sky,
      p = G.p,
      B0 = SK.BREATH[K.id] || SK.BREATH.fire,
      S = G.S,
      X = SK.skill.brX && SK.skill.brX[K.id],
      B = X ? X._m || (X._m = Object.assign({}, B0, X)) : B0,
      bl = lvOf('br_' + K.id),
      R = SK.skill.br;
    K.bT -= dt; // v37: 숨결 = 기본 공격 카드(br_용) 단계 bl
    for (const s of G.shots)
      if (s.br && s.br.home && s.t > 0) {
        const e = nearestEnemy(s.x, s.y, 700 * S);
        if (e) {
          const a = Math.atan2(e.y - s.y, e.x - s.x),
            v = Math.hypot(s.vx, s.vy),
            c = Math.atan2(s.vy, s.vx),
            tr = dt * (s.hk || 3),
            n = c + clamp(angDiff(a, c), -tr, tr);
          s.vx = Math.cos(n) * v;
          s.vy = Math.sin(n) * v;
        }
      }
    if (!bl) return;
    if (K.bT > 0) return;
    K.bT += B.cd * G.stat.haste * (bl >= 4 ? R.cd4 : 1);
    const [mx, my] = mouth(),
      a0 = skyFireDir(),
      /* v36: 조준 보정 0 — 그림 머리 쪽(=스틱 쪽으로 일정하게 도는 중) */ /* v35 B-2: 숨결은 머리(그림 각도)가 향한 쪽으로 — 전엔 가까운 적을 겨눔. 흑룡 먹 구슬만 날아가며 유도(그대로) */ up =
        (save().shoot && save().shoot.up && save().shoot.up[K.id]) || {};
    const dmg =
        B.dmg *
        G.stat.power *
        ((1 + R.dmg2 * (bl >= 2) + R.dmg5 * (bl >= 5)) * (SK.skill.brK[K.id] || 1) * (G.stat.elemK || 1)) *
        (1 + 0.04 * (up.atk || 0)),
      el = { fire: 'fire', water: 'water', elec: 'elec', wind: 'wind', dark: 'none', blue: 'water' }[K.id] || 'fire'; // v37: 레벨마다 +3%(lvGrow) 대신 카드 2·5단계 +25%씩
    const id = K.id,
      n = B.n + (bl >= 3 && id !== 'water' ? 1 : 0) + (bl >= 6 ? (id === 'dark' ? 1 : id === 'blue' ? 2 : 0) : 0),
      pc = B.pierce + (bl >= 3 && id === 'water' ? 3 : 0),
      rr0 = B.r * S * (bl >= 6 && id === 'wind' ? R.size6 : 1) * (ms('area', 5) ? SK.ms.brSize : 1),
      pc2 = pc + (ms('area', 10) ? 1 : 0),
      reps = ms('haste', 10) ? 2 : 1; // v37(05b) 거대한 기운 5·10 · 빠른 호흡 10(한 번 더)
    const xtra = {
      ch: id === 'elec' ? (B.chain || 0) + (bl >= 6 ? 2 : 0) : 0,
      burn6: id === 'fire' && bl >= 6,
      frz: id === 'water' && bl >= 6,
      hk: id === 'dark' && bl >= 6 ? R.hk6 || 5 : R.hk || 3,
      boomB: ms('area', 15)
    }; // 6단계: 화 불탐 ×2 · 수 얼림 · 뇌 튐 +2 · 풍 크기 · 흑 구슬+1·유도 · 청 갈래 +2
    for (let q = 0; q < reps; q++)
      for (let i = 0; i < n; i++) {
        const a = a0 + (i - (n - 1) / 2) * B.spread,
          bk = q * B.spd * S * 0.12;
        G.shots.push(
          Object.assign(
            {
              k: 'fire',
              el: B.rainbow ? EL4[i % 4] : el,
              br: B,
              bi: i,
              x: mx - Math.cos(a) * bk,
              y: my - Math.sin(a) * bk,
              vx: Math.cos(a) * B.spd * S,
              vy: Math.sin(a) * B.spd * S,
              r: rr0,
              dmg,
              pierce: pc2,
              t: 1.6 + q * 0.12,
              hit: new Set()
            },
            xtra
          )
        );
      } // 둘째 줄은 0.12초 뒤에 나간 것처럼 뒤에서
    p.kick = 0.6;
    sfx('shoot');
  }
  // v37(05b) 강화 카드 고비 효과 (하늘 판만)
  function skyHurtMs() {
    const p = G.p,
      K = G.sky,
      M = SK.ms;
    if (lvOf('armor') >= 10) {
      const [hx, hy] = skyHitPt(),
        R = M.clearR * G.S;
      G.eshots = G.eshots.filter((q) => Math.hypot(q.x - hx, q.y - hy) > R);
      G.fx.push({ k: 'ring', x: hx, y: hy, t: 0.3, d: 0.3, s: R, c: '200,190,170' });
    }
    if (lvOf('maxhp') >= 5 && p.hp > 0 && p.hp < p.maxHp * M.hpInvAt && !(K.hpMsT > 0)) {
      K.hpMsT = M.hpInvCd;
      p.inv = Math.max(p.inv, M.hpInv);
      G.texts.push({ x: p.x, y: p.y - 300, t: 1, s: '강한 심장!', c: '#ffd0c0' });
    }
  }
  function skyKillMs(e) {
    const p = G.p,
      M = SK.ms;
    if (e.elite && lvOf('regen') >= 5) p.hp = Math.min(p.maxHp, p.hp + p.maxHp * M.eliteHeal);
    if (e.mark > G.t && lvOf('elem') >= 10) {
      const used = new Set([e]);
      for (let i = 0; i < M.markN; i++) {
        const o = nearestEnemy(e.x, e.y, M.markR * G.S, used);
        if (!o) break;
        used.add(o);
        o.mark = G.t + M.markT;
      }
    } // 용의 속성 10: 표식이 번짐
    if (lvOf('power') >= 15 && !G.msBoom) {
      G.msBoom = 1;
      const R = M.boomR * G.S;
      hitCircle(e.x, e.y, R, M.boomDmg * G.stat.power, 0, null, 0, 'none');
      if (G.fx.length < 90) G.fx.push({ k: 'boom', x: e.x, y: e.y, t: 0.3, d: 0.3, s: R * 2 });
      G.msBoom = 0;
    }
  }
  function skyGemMs() {
    const K = G.sky,
      p = G.p,
      M = SK.ms;
    if (!K) return;
    if (lvOf('magnet') >= 10) K.gauge = Math.min(100, K.gauge + M.gemGauge);
    if (lvOf('surge') >= 10 && !(K.surT > 0)) {
      K.surT = M.pulseCd;
      const R = M.pulseR * G.S;
      hitCircle(p.x, p.y, R, M.pulseDmg * G.stat.power, 200 * G.S, null, 0, 'none');
      G.fx.push({ k: 'ring', x: p.x, y: p.y, t: 0.3, d: 0.3, s: R, c: '120,220,200' });
    } // 기운 폭주 10
    if (lvOf('surge') >= 15 && (K.gemN = (K.gemN || 0) + 1) % M.burstN === 0) {
      const R = M.burstR * G.S;
      hitCircle(p.x, p.y, R, M.burstDmg * G.stat.power, 400 * G.S, null, 0, 'none');
      G.fx.push({ k: 'ring', x: p.x, y: p.y, t: 0.5, d: 0.5, s: R, c: '120,220,200' });
      G.shake = Math.max(G.shake, 0.2);
    } // 기운 폭주 15
    if (lvOf('magnet') >= 15 && !(K.zapT > 0)) {
      const e = nearestEnemy(p.x, p.y, M.gemZapR * G.S);
      if (e) {
        K.zapT = M.gemZapCd;
        hurtEnemy(e, M.gemZap * G.stat.power, e.x, e.y, 0, 'elec');
        G.fx.push({ k: 'bolt', x: e.x, y: e.y, t: 0.2, d: 0.2, lv: 2 });
      }
    }
  }
  function skyMs(dt) {
    const K = G.sky,
      p = G.p,
      M = SK.ms,
      S = G.S;
    K.hpMsT = Math.max(0, (K.hpMsT || 0) - dt);
    K.turnT = Math.max(0, (K.turnT || 0) - dt);
    K.zapT = Math.max(0, (K.zapT || 0) - dt);
    K.surT = Math.max(0, (K.surT || 0) - dt);
    if (lvOf('speed') >= 10 && K.turnT <= 0 && Math.abs(K.td) > 0.85) {
      K.turnT = M.turnCd;
      p.inv = Math.max(p.inv, M.turnInv);
      G.fx.push({ k: 'wpuff', x: p.x, y: p.y, t: 0.3, d: 0.3, s: 140 * S });
    }
    if (lvOf('speed') >= 15) {
      K.trT = (K.trT || 0) - dt;
      if (K.trT <= 0) {
        K.trT = 0.15;
        const a = anchors();
        (K.trail || (K.trail = [])).push({ x: a.tx, y: a.ty, t: 1.2 });
        if (G.fx.length < 90) G.fx.push({ k: 'wpuff', x: a.tx, y: a.ty, t: 0.5, d: 0.5, s: M.trailR * S * 1.4 });
      }
      if (K.trail) {
        for (const q of K.trail) {
          q.t -= dt;
          hitCircle(q.x, q.y, M.trailR * S, M.trailDmg * G.stat.power, 0, 'trail', 0.5, 'wind');
        }
        K.trail = K.trail.filter((q) => q.t > 0);
      }
    }
    if (lvOf('armor') >= 15) {
      K.shT = (K.shT ?? M.shieldEvery) - dt;
      if (K.shT <= 0) {
        K.shT = M.shieldEvery;
        if (p.shield < 1) {
          p.shield = 1;
          G.fx.push({ k: 'ring', x: p.x, y: p.y, t: 0.4, d: 0.4, s: 160 * S, c: '120,200,255' });
        }
      }
    }
  }
  // v37(05b) 봇 고르는 버릇: atk 공격 먼저 · pas 강화 먼저 · mix 섞어서(세 장 중 아무거나) · deep 강화 한 장에 몰기 · wide 강화 여러 장 5까지
  function skyBotPick(c) {
    if (!c.length) return '_meat';
    const m = dbg.botPick || 'mix',
      W2 = c.filter((k) => D.SKILLS[k].kind === 'w'),
      P2 = c.filter((k) => D.SKILLS[k].kind === 'p');
    if (m === 'atk') return W2[0] || c[0];
    if (m === 'pas') return P2[0] || c[0];
    if (m === 'new3') return c.find((k) => D.SKILLS[k].sky === '*') || c[0];
    if (m === 'atk8') return (Math.random() < 0.8 ? W2[0] : P2[0]) || c[0];
    if (m === 'pas8') return (Math.random() < 0.8 ? P2[0] : W2[0]) || c[0];
    if (m === 'new8') {
      const n3 = c.find((k) => D.SKILLS[k].sky === '*');
      return (Math.random() < 0.8 && n3) || c[0];
    }
    /* 8 = 80% 쏠린 버릇(현실 쪽). deep5/wide5 = 절반은 강화, 그 강화 안에서 몰기/나누기 */ if (
      (m === 'deep5' || m === 'wide5') &&
      !(Math.random() < 0.5 && P2.length)
    )
      return W2[0] || c[0];
    if (m === 'deep5') return P2.slice().sort((a, b) => lvOf(b) - lvOf(a))[0];
    if (m === 'wide5') return P2.slice().sort((a, b) => lvOf(a) - lvOf(b))[0]; // new3 = 용 전용 강화 3종 먼저
    if (m === 'deep') return P2.slice().sort((a, b) => lvOf(b) - lvOf(a))[0] || c[0];
    if (m === 'wide') {
      const o = P2.slice().sort((a, b) => lvOf(a) - lvOf(b))[0];
      return (o && lvOf(o) < 5 ? o : W2[0]) || c[0];
    }
    return c[0];
  }
  function skyBrHit(s, e) {
    const R = SK.skill.br,
      S = G.S; // v37 숨결 카드 6단계·번개 숨 튐
    if (s.burn6) e.burnDps = Math.max(e.burnDps, s.dmg * 0.22 * R.burn6);
    if (s.frz && !e.elite && !e.mid) e.stun = Math.max(e.stun, R.frz6);
    if (lvOf('elem') >= 5) e.mark = G.t + SK.ms.markT; // v37(06c) 용의 속성 5: 표식
    if (s.boomB) {
      const M = SK.ms;
      hitCircle(s.x, s.y, M.brBoomR * S, s.dmg * M.brBoom, 0, null, 0, 'none');
      if (G.fx.length < 90) G.fx.push({ k: 'boom', x: s.x, y: s.y, t: 0.25, d: 0.25, s: M.brBoomR * S * 2 });
    } // 거대한 기운 15
    if (s.ch > 0) {
      const used = new Set([e]),
        pts = [[e.x, e.y - e.size * 0.3]];
      let cur = e;
      for (let i = 0; i < s.ch; i++) {
        const nx = nearestEnemy(cur.x, cur.y, R.chainR * S, used);
        if (!nx) break;
        used.add(nx);
        s.hit.add(nx);
        pts.push([nx.x, nx.y - nx.size * 0.3]);
        hurtEnemy(nx, s.dmg * R.chain, cur.x, cur.y, 0, 'elec');
        cur = nx;
      }
      if (pts.length > 1) G.fx.push({ k: 'chain', pts, t: 0.2, d: 0.2, x: e.x, y: e.y });
    }
  }
  function skyDrawBreath(s, a) {
    const S = G.S,
      B = s.br,
      fr = anim(14, s.x * 0.01); // 숨결 그리기 (1부 효과 시트, 흑룡은 먹 구슬)
    const N8id = B.home ? 'dark' : B.gust || B.rainbow ? '' : ['fire', 'water', 'elec'][B.row];
    if (N8id && N58.ready(N8id)) {
      const z = B.home ? s.r * 5.6 : s.r * [5.25, 5.45, 6.45][B.row] || (B.row === 1 ? 110 : 88) * S;
      N58.breath(ctx, N8id, s.x, s.y, z * (G.VS || 1), a, EFA, (s.bi || 0) & 3, G.t);
      return;
    } // v58: 먹 덩이 + 고유색 심
    if (B.home) {
      FXINK = 1;
      const q = s.r * 0.925;
      blob(s.x, s.y, q * 2.6, q * 2.6, '#3a3142', 0.35);
      blob(s.x, s.y, q * 1.6, q * 1.6, '#1d1720', 0.9);
      fxd('f3', 0, fr, s.x, s.y, q * 4.4, a, 0.5, 0.5, 0.5, 0.8);
      FXINK = 0;
      return;
    }
    if (B.gust && N57.ready('wind')) {
      N57.gust(ctx, s.x, s.y, s.r * 5.6, a, 1, (s.bi || 0) & 3, G.t);
      return;
    } // v57: 먹 바람결
    if (B.gust) {
      fxd('f6', 0, fr, s.x, s.y, s.r * 5.2, a, 0.95, 0.66, 0.5);
      return;
    } // v52 E4: 6단계·기운 5 고비로 판정이 커지면 그림도 같이
    if (B.rainbow) {
      if (S69 && S69.ready()) S69.breath(ctx, s, a, G.t, LOWFX || !!G.sky.ult);
      else IK.shot(ctx, s.x, s.y, s.r * 6.1, a, 1, s.bi);
      return;
    } // v54: 별빛 숨
    const row = B.row,
      z = s.r * [5.25, 5.45, 6.45][row];
    glow(s.el, s.x, s.y, 40 * S, 0.45);
    for (let j = 2; j >= 1; j--)
      fxd(
        'f2',
        row,
        fr,
        s.x - s.vx * 0.03 * j,
        s.y - s.vy * 0.03 * j,
        (z ? z * 0.95 : 84 * S) * (1 - 0.2 * j),
        a,
        0.4 / j,
        row === 2 ? 0.72 : 0.78,
        0.5
      );
    fxd('f2', row, fr, s.x, s.y, z || (row === 1 ? 110 : 88) * S, a, 1, row === 2 ? 0.72 : 0.78, 0.5);
  }
  // 필살기 (그 용의 2부 필살기를 1부 엔진에서): 화면 안 적 최대 체력의 비율로 피해 (강적은 × SK.eliteK)
  function skyOnScreen(m = 1) {
    const hw = VW * 0.5 * m,
      hh = VH * 0.5 * m;
    return G.enemies.filter((e) => !e.dead && Math.abs(e.x - G.cam.x) < hw + e.size * 0.3 && Math.abs(e.y - G.cam.y) < hh + e.size * 0.3);
  }
  const skyHit = (e, k, el) =>
    hurtEnemy(e, e.maxHp * k * (e.elite ? SK.eliteK : 1) * (ms('orbres', 5) ? SK.ms.ultK5 : 1), G.p.x, G.p.y, 0, el); // v37(06c) 여의주 공명 5
  // v48 화신: 필살을 쓸 때마다 여의주 1개, 다 모이면 같은 버튼이 화신(10초 무적 · 카드 공격 쉼 · 화면 안 적을 박마다 최대 체력 비율로)
  function heroTip(K, n) {
    const S2 = save().shoot.sky;
    if ((S2.heroTip || 0) >= n) return;
    S2.heroTip = n;
    Store.save();
    K.tip = n === 1 ? '여의주가 맺혔다. 셋이 모이면 화신' : '필살 버튼을 눌러 화신으로!';
  } // 안내는 저장마다 한 번씩만
  function heroPip(K) {
    if (!HF || (K.pip || 0) >= HF.C.need) return;
    K.pip = (K.pip || 0) + 1;
    if (dbg.bot) return;
    if (K.pip >= HF.C.need) heroTip(K, 2);
    else if (K.pip === 1) heroTip(K, 1);
  }
  function heroStart(K) {
    const p = G.p;
    if (state !== 'play' || K.hero || K.ult || K.enc || G.skyAsc) return false;
    K.pip = 0;
    K.tip = null;
    K.heroes = (K.heroes || 0) + 1;
    (K.heroT || (K.heroT = [])).push(+K.t.toFixed(1));
    K.hero = Object.assign(HF.start(K.id, K.gauge), { k0: G.kills });
    p.inv = Math.max(p.inv, HF.C.dur + HF.C.inv);
    G.flash = 0.1;
    G.shake = 0.35;
    G.banner = null;
    sfx('evo');
    return true;
  }
  function heroHit(k) {
    const c = skyOnScreen();
    for (const e of c) hurtEnemy(e, e.maxHp * k * (e.elite ? HF.C.elite : 1), G.p.x, G.p.y, 0, 'none');
    return c;
  }
  function heroEnd(K) {
    const n = G.kills - K.hero.k0;
    (K.heroK || (K.heroK = [])).push(n);
    if (!dbg.bot) G.banner = { text: `화신이 요괴 ${n}마리를 쓸어버렸다`, t: 1.8 };
    K.hero = null;
    K.heroHold = HF.C.hold;
  }
  function heroStep(dt) {
    const K = G.sky,
      h = K.hero,
      C = HF.C;
    if (!h) {
      K.heroHold = Math.max(0, (K.heroHold || 0) - dt);
      if (K.tip && !G.banner && !K.ult) {
        G.banner = { text: K.tip, t: 3 };
        K.tip = null;
      }
      return;
    }
    G.eshots = G.eshots.filter((s) => Math.hypot(s.x - G.p.x, s.y - G.p.y) > C.clrSky);
    const end = HF.step(
      h,
      dt,
      (n) => HF.pick(heroHit(C.sky), 6, n),
      () => {
        const c = heroHit(C.skyFin);
        G.flash = 0.1;
        G.shake = 0.5;
        sfx('boom');
        return HF.pick(c, 6, 0);
      }
    );
    if (end) heroEnd(K);
  }
  function heroFx(layer) {
    if (!HF || !G.sky) return;
    const K = G.sky,
      [x, y] = skyHitPt();
    HF.layer(
      ctx,
      layer,
      { mode: 'sky', x0: G.cam.x - VW / 2, y0: G.cam.y - VH / 2, w: VW, h: VH, u: 1 / (zoomBase * G.zoomRel), now: G.t, low: LOWFX },
      K.hero,
      { x, y },
      {
        A: A.ufxA,
        D: A['sk_' + K.id],
        near: (n) => {
          const L = skyOnScreen(0.95);
          if (!L.length) return null;
          L.sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y));
          return L[Math.min(n, L.length - 1)];
        }
      }
    );
  } /* v52: near = 화신이 파고들 적(그리기용) */
  // v64: 여섯 용 필살 모두 쓰는 순간 화면의 적 탄을 전부 지움(먹으로 흩어짐).  ?clr63 = v63(용마다 다른 범위)
  const CLR64 = !/[?&](clr63|v63)(=|&|$)/.test(location.search);
  function skyWipe() {
    if (!G.eshots.length) return;
    G.sky.wipe = { t: G.t, it: G.eshots.slice(0, 120).map((s, i) => [s.x, s.y, s.r, i]) };
    G.eshots.length = 0;
  }
  function skyWipeDraw() {
    const q = G.sky.wipe;
    if (!q) return;
    const k = (G.t - q.t) / 0.5;
    if (k >= 1 || k < 0 || !A.inkfx) {
      G.sky.wipe = null;
      return;
    }
    for (const [x, y, r, i] of q.it) inkCell(A.inkfx, 6, x, y, r * (4 + 4 * k), 0.75 * (1 - k * k), i * 2.4);
  } // 그림만: 게임 난수·효과 목록을 안 씀
  function skyUseUlt() {
    const K = G && G.sky;
    if (HF && K && (K.hero || (K.pip || 0) >= HF.C.need)) return heroStart(K);
    if (!K || state !== 'play' || K.ult || K.enc || G.skyAsc || K.gauge < 100) return false;
    const U0 = SK.ULT[K.id],
      U = ms('orbres', 15) ? Object.assign({}, U0, { dur: U0.dur * SK.ms.ultDur15 }) : U0,
      p = G.p; /* v37(06c) 여의주 공명 15: 지속 +50% */
    K.gauge = 0;
    K.ults++;
    heroPip(K);
    K.ult = {
      U,
      t: 0,
      next: 0,
      hit: new Set(),
      x: p.x + Math.cos(K.dh) * (U.ahead || 0),
      y: p.y + Math.sin(K.dh) * (U.ahead || 0),
      a: K.dh
    };
    p.inv = Math.max(p.inv, U.dur + 0.4);
    G.flash = window.UltFX ? 0.1 : 0.3;
    G.shake = 0.35;
    if (CLR64) skyWipe();
    sfx('evo'); /* v39 F: 흰 번쩍 0.1 */
    G.banner = { text: `${D.DRAGONS[K.id].name} 필살 — ${U.name}!`, t: 1.4 };
    if (U.kind === 'firesea') {
      G.eshots.length = 0;
      for (const e of skyOnScreen()) skyHit(e, U.hit, 'fire');
    }
    if (U.kind === 'storm' || U.kind === 'shield' || U.kind === 'beam' || U.kind === 'vortex')
      G.eshots = G.eshots.filter((s) => Math.hypot(s.x - p.x, s.y - p.y) > 700);
    return true;
  }
  // v56 동방칠수: 별자리가 찍힐 때마다 작은 별이 가까운 적에게(한 적에 pair 개까지 짝으로), 2.5초에 큰 별 일곱이 함께(강적 먼저). 화면 안의 적만, 겨눌 필요 없음. 게임 난수 안 씀
  function starRain(u, U) {
    const N = S54.ST,
      sc = U.dur / 3, // 여의주 공명 15(지속 +50%)면 박자가 늘어난 만큼 세기도 늘림(전: 같은 초당 피해가 1.5배 오래)
      k = u.t,
      x0 = G.cam.x - VW / 2,
      y0 = G.cam.y - VH / 2;
    u.a = G.sky.dh;
    if (!u.falls) {
      u.falls = [];
      u.si = 0;
      u.hn = new Map();
      u.eb = new Set();
    }
    const pick = (x, y, big) => {
      let b = null,
        bd = 1e18;
      for (const e of skyOnScreen()) {
        const h = u.hn.get(e) || 0;
        if (big ? h > 0 && !e.elite : h >= U.pair) continue;
        const d = (e.x - x) ** 2 + (e.y - y) ** 2 - (big && e.elite && !u.eb.has(e) ? 1e12 : 0) - (!big && h ? 1e11 : 0);
        if (d < bd) {
          bd = d;
          b = e;
        }
      }
      if (b) {
        u.hn.set(b, (u.hn.get(b) || 0) + 1);
        if (big) u.eb.add(b);
      }
      return b;
    };
    const add = (i, j, t, big) => {
      const m = N.MAN[i][j],
        x = x0 + m[0] * VW,
        y = y0 + m[1] * VH,
        e = pick(x, y, big);
      u.falls.push({ e, u: m[0], w: m[1], x: e ? e.x : x, y: e ? e.y : y + 120 * G.S, t, big });
    };
    while (u.si < 7 && k >= N.T(u.si) * sc) {
      const i = u.si++;
      N.MAN[i].forEach((_, j) => {
        if (j !== N.BIG[i]) add(i, j, k + N.FALL + j * 0.02, false);
      });
    }
    if (u.si === 7 && k >= (N.FIN - N.FALL) * sc) {
      u.si = 8;
      N.BIG.forEach((j, i) => add(i, j, N.FIN * sc + i * 0.02, true));
    }
    for (const f of u.falls) {
      if (f.ok) continue;
      if (f.e && !f.e.dead) {
        f.x = f.e.x;
        f.y = f.e.y;
      }
      if (k < f.t) continue;
      f.ok = 1;
      if (f.e && !f.e.dead) skyHit(f.e, (f.big ? U.big : U.small) * sc, 'water');
      const r = U.clr * (f.big ? 1.6 : 1);
      G.eshots = G.eshots.filter((s) => Math.hypot(s.x - f.x, s.y - f.y) > r);
    }
  }
  function skyUlt(dt) {
    const K = G.sky,
      u = K.ult,
      p = G.p;
    if (!u) return;
    const U = u.U;
    u.t += dt;
    const el = { firesea: 'fire', tide: 'water', storm: 'elec', shield: 'wind', vortex: 'dark', beam: 'water' }[U.kind];
    if (U.kind === 'firesea') {
      for (const e of skyOnScreen()) skyHit(e, U.dps * dt, 'fire');
    } else if (U.kind === 'tide') {
      const top = G.cam.y - VH / 2,
        line = G.cam.y + VH / 2 + 100 - Math.min(1, u.t / U.rise) * (VH + 300);
      u.line = line;
      for (const e of skyOnScreen(1.1))
        if (e.y > line && !u.hit.has(e)) {
          u.hit.add(e);
          skyHit(e, U.hit, 'water');
          e.ky -= 900;
        }
      G.eshots = G.eshots.filter((s) => s.y < line || s.y < top);
    } else if (U.kind === 'storm') {
      u.next -= dt;
      while (u.next <= 0 && u.t < U.dur) {
        u.next += U.every;
        const c = skyOnScreen();
        let x, y;
        if (c.length) {
          const e = c[(Math.random() * c.length) | 0];
          x = e.x;
          y = e.y;
          for (const o of c) if (Math.hypot(o.x - x, o.y - y) < U.r) skyHit(o, U.hit * (o === e ? 1 : 0.5), 'elec');
        } else {
          x = G.cam.x + rand(-0.4, 0.4) * VW;
          y = G.cam.y + rand(-0.4, 0.4) * VH;
        }
        (u.bolts || (u.bolts = [])).push({ x, y, t: 0.3 });
        G.eshots = G.eshots.filter((s) => Math.hypot(s.x - x, s.y - y) > U.r * 1.4);
      }
      if (u.bolts) {
        for (const b of u.bolts) b.t -= dt;
        u.bolts = u.bolts.filter((b) => b.t > 0);
      }
    } else if (U.kind === 'shield') {
      for (const e of G.enemies) {
        if (e.dead) continue;
        const dx = e.x - p.x,
          dy = e.y - p.y,
          d = Math.hypot(dx, dy) || 1;
        if (d < U.r + e.r) {
          skyHit(e, U.dps * dt, 'wind');
          e.kx += (dx / d) * 1400 * dt;
          e.ky += (dy / d) * 1400 * dt;
        }
      }
      G.eshots = G.eshots.filter((s) => Math.hypot(s.x - p.x, s.y - p.y) > U.r);
    } else if (U.kind === 'vortex') {
      for (const e of G.enemies) {
        if (e.dead) continue;
        const dx = u.x - e.x,
          dy = u.y - e.y,
          d = Math.hypot(dx, dy) || 1;
        if (d < U.r) {
          skyHit(e, U.dps * dt, 'dark');
          e.x += (dx / d) * Math.min(d, 1100 * dt);
          e.y += (dy / d) * Math.min(d, 1100 * dt);
        }
      }
      G.eshots = G.eshots.filter((s) => Math.hypot(s.x - u.x, s.y - u.y) > U.r * 0.8);
    } else if (U.kind === 'beam' && S54.on) starRain(u, U);
    else if (U.kind === 'beam') {
      u.a = K.dh;
      const ca = Math.cos(u.a),
        sa = Math.sin(u.a),
        inB = (x, y, r) => {
          const dx = x - p.x,
            dy = y - p.y,
            al = dx * ca + dy * sa,
            pe = Math.abs(-dx * sa + dy * ca);
          return al > 0 && al < U.len && pe < U.w / 2 + r;
        };
      for (const e of G.enemies) if (!e.dead && inB(e.x, e.y, e.r)) skyHit(e, U.dps * dt, 'water');
      G.eshots = G.eshots.filter((s) => !inB(s.x, s.y, 0));
    }
    if (u.t >= U.dur) {
      K.ult = null;
      if (ms('orbres', 10)) K.gauge = Math.min(100, K.gauge + SK.ms.ultBack);
    }
    void el;
  } // 여의주 공명 10
  // 보스전 화력 정산 4가지: 탄 단계(하늘에서 오른 레벨 6 이상이면 3, 아니면 2) · 피해(오른 레벨 × 5%, 1.0~1.6) · 목숨(3, 강한 심장 Lv3+ 면 4) · 필살 게이지(그대로)
  /* 보스안2(3): 하늘 판에서 고른 카드가 보스전 능력치로 — 레벨 몫은 줄이고(피해 상한 1.6 → 1.3) 패시브 카드마다 한 가지씩 */
  const CV2 = {
    lvPer: 0.03,
    lvCap: 1.35,
    power: 0.05,
    elem: 0.04,
    haste: 0.05,
    orbres: 0.1,
    armor: 1,
    regen: 0.2,
    bigiG: 30,
    bigiGk: 1.15,
    cap: 1.75
  }; /* v40 (c): 가져온 피해 전체 상한 */
  function skyCarryV2(R, gain) {
    const K = G.sky;
    R.pw0 = R.pw;
    const L = (k) => lvOf(k),
      c = {
        dmg: (1 + CV2.power * L('power')) * (1 + CV2.elem * L('elem')),
        rate: 1 + CV2.haste * L('haste'),
        gk: 1 + CV2.orbres * L('orbres'),
        keep: Math.floor(CV2.armor * L('armor')),
        invul: CV2.regen * L('regen'),
        rows: []
      };
    const pwLv = clamp(1 + CV2.lvPer * gain, 1, CV2.lvCap),
      pc = (x) => `+${Math.round((x - 1) * 100)}%`;
    R.pw = +Math.min(CV2.cap, pwLv * c.dmg).toFixed(2);
    c.rows.push(['키운 기운', `레벨 +${Math.round(gain * skyP().gainDiv)} → 탄 ${R.tan}단계 · 피해 ${pc(pwLv)}`]);
    if (c.dmg > 1) c.rows.push([[L('power') && '날카로운 이빨', L('elem') && '용의 속성'].filter(Boolean).join('·'), `피해 ${pc(c.dmg)}`]);
    if (c.rate > 1) c.rows.push(['빠른 호흡', `연사 ${pc(c.rate)}`]);
    if (c.gk > 1) c.rows.push(['여의주 공명', `필살 충전 ${pc(c.gk)}`]);
    if (c.keep) c.rows.push(['단단한 비늘', `맞아도 잃는 기운 -${c.keep}`]);
    if (c.invul) c.rows.push(['생명의 잎', `되살아날 때 무적 +${c.invul.toFixed(1)}초`]);
    if (R.lives > SK.boss.lives) c.rows.push(['강한 심장', `목숨 +${R.lives - SK.boss.lives}`]);
    const bg = (R.hid || []).filter((h) => /^bigi_/.test(h));
    if (bg.length) {
      c.gk *= CV2.bigiGk;
      R.gauge = Math.min(100, R.gauge + CV2.bigiG);
      c.rows.push(['용의 비기', `필살 시작 +${CV2.bigiG} · 충전 +${Math.round((CV2.bigiGk - 1) * 100)}%`]);
    } /* 안 (다): 히든 비기를 띄웠으면(히든 패치가 있을 때만) */
    if (HF && K.pip) c.rows.push(['여의주', K.pip >= HF.C.need ? `${K.pip}개 — 화신 준비` : `${K.pip}개`]); /* v48 */
    if (pwLv * c.dmg > CV2.cap) c.rows.push(['합친 피해', `${pc(CV2.cap)} (상한)`]); /* v40 (c) */
    if (R.assist.length) c.rows.push(['보조 공격', R.assist.map((x) => x.name).join(' · ')]);
    R.guard = SKC ? SKC.guardOf() : null;
    if (R.guard)
      c.rows.push([
        [R.guard.fb && D.SKILLS.sf_b.name, R.guard.wb && D.SKILLS.sw_b.name].filter(Boolean).join('·'),
        '보스전에서도 적 탄을 막음(굵은 탄 빼고)'
      ]);
    R.carry = c;
    /* v53 */ R.line = `가져온 힘 — 피해 ${pc(R.pw)} · 목숨 ${R.lives}`;
    return R;
  }
  function skySettle() {
    const K = G.sky,
      p = G.p,
      B = SK.boss,
      gain = Math.max(0, p.lv - K.lv0) / skyP().gainDiv,
      tan = gain >= B.lv3 ? 3 : 2,
      pw = clamp(1 + B.dmgPerLv * gain, 1, B.dmgCap),
      lives = Math.min(B.livesMax, B.lives + (lvOf('maxhp') >= B.heartLv ? 1 : 0)),
      gauge = Math.round(K.gauge);
    const assist = Object.entries(G.skills)
      .filter(([k, l]) => {
        const d = D.SKILLS[k];
        return d && d.kind === 'w' && k !== 'bubble' && l > 0;
      })
      .map(([k, l]) => ({ k, lv: D.SKILLS[k].base ? 6 : l, name: D.SKILLS[k].name, el: D.SKILLS[k].el }))
      .sort((a, b) => b.lv - a.lv)
      .slice(0, 2); // v34 보조 공격: 가장 높이 올린 공격 카드 2장
    const R = {
      gain: Math.round(gain),
      tan,
      orbs: B.orbs[tan - 1],
      pw: +pw.toFixed(2),
      lives,
      gauge,
      assist,
      hid: HID ? HID.list('sky') : [],
      line: `하늘에서 키운 힘 — 탄 ${tan}단계 · 피해 +${Math.round((pw - 1) * 100)}% · 목숨 ${lives}`
    };
    return skyCarryV2(R, gain);
  }
  function skyEncounter(force) {
    const K = G.sky;
    if (K.enc) return;
    if (K.hero) {
      if (HF.C.dur - K.hero.t >= HF.C.refund) K.pip = HF.C.need;
      heroEnd(K);
      K.heroHold = 0;
      G.banner = null;
    }
    /* v48: 화신 중 보스를 만나면 5초 넘게 남았을 때 여의주를 돌려줌 */ K.set = skySettle();
    K.enc = { t: 0, d: 2.6, force };
    G.eshots.length = 0;
    G.p.inv = 99;
    G.flash = 0.5;
    G.shake = 0.4;
    sfx('boss');
    if (dbg.bot) K.encAt = K.t;
  }
  function skyToBoss() {
    const K = G.sky,
      s = K.set;
    skyBtn(false);
    if (dbg.bot) {
      state = 'skyboss';
      return;
    } // 봇 시험: 하늘 판만 재고 멈춤(보스전은 2부 봇으로 따로 잼)
    foldSwap(() => {
      state = 'shoot';
      LAYERS.forEach(hide);
      hideStory();
      $('hudbtns').classList.remove('on');
      joy.on = false;
      for (const k in keys) keys[k] = false;
      $('shootHost').style.display = 'block';
      Shoot.mount(
        $('shootHost'),
        Object.assign(shootOpts(), {
          boss: {
            bigi: HID
              ? HID.held()
                  .filter((x) => x.id.startsWith('bigi_'))
                  .map((x) => ({ name: x.name, cell: skCell(x.d, skKey(x.d)) }))[0]
              : null,
            id: K.id,
            temp: !K.real,
            orbs: s.orbs,
            pw: s.pw,
            lives: s.lives,
            gauge: s.gauge,
            pip: K.pip || 0,
            line: s.line,
            hpK: K.sec.hpK * lapK('boss'),
            spdK: lapK('spd'),
            noEnd: !!K.laps,
            endless: ENDL2,
            si: K.si,
            sky: true,
            assist: s.assist,
            carry: s.carry,
            guard: s.guard || null,
            assistEvery: SK.assist.every,
            assistK: SK.assist.k,
            held: (cb) => openHeld('boss', cb),
            chips: Object.keys(G.skills)
              .filter((k) => D.SKILLS[k] && D.SKILLS[k].kind === 'w' && !D.SKILLS[k].hid)
              .slice(0, 3)
              .map((k) => skCell(D.SKILLS[k], k)),
            onResult: skyBossDone
          },
          onExit: () => skyBossDone(false, null, !!(G.sky && G.sky.laps))
        })
      );
    });
  }
  function skyBossDone(won, sum, fin) {
    const K = G.sky;
    if (!K || K.done) return;
    if (sum) {
      K.pip = sum.pip || 0;
      K.heroes = (K.heroes || 0) + (sum.heroes || 0);
    }
    /* v48: 여의주는 다음 바퀴로 이어짐 */ if (won && ENDL2) {
      K.done = true;
      return skyLap(sum, fin === 'stop');
    }
    /* X2 */ K.done = true;
    if (fin) K.boss = null;
    else K.boss = { won: !!won, time: sum ? sum.time : 0, gold: sum ? sum.gold || 0 : 0, deaths: sum ? sum.deaths : 0 };
    foldSwap(() => {
      Shoot.unmount();
      $('shootHost').style.display = 'none';
      last = performance.now();
      skyResult(fin ? 'fin' : won ? 'win' : 'lose');
    });
  }
  // ---------- X2 하늘 길 무한: 보스를 잡으면 그 자리에서 저장하고 같은 구간 하늘 판을 처음부터 다시(바퀴마다 더 셈) ----------
  const EN2 = D.ENDLESS2 || { on: false },
    ENDL2 = !!EN2.on && !/[?&]noendless2(=|&|$)/.test(location.search); // 주소 ?noendless2 = 끔(v41 그대로)
  function lapK(k) {
    const K = G && G.sky;
    return K && K.laps ? Math.pow(EN2[k] || 1, K.laps) : 1;
  } // 1바퀴째 = 1
  function skyLap(sum, stop) {
    const K = G.sky,
      p = G.p,
      sv = save(),
      S2 = sv.shoot.sky,
      kills = G.kills - K.kills0,
      bg = sum ? sum.gold || 0 : 0,
      bt = sum ? sum.time || 0 : 0;
    const gold = Math.floor((D.GOLD({ time: Math.floor(K.t), kills, bosses: 0, stage: K.laps ? 0 : 4 }) + G.coins) * (SK.goldK || 1)); // skyResult 와 같은 식(이번 바퀴 하늘 판 몫). 구간 기본값(stage*30)은 판에 한 번만: 1바퀴째에만
    for (const e of KI5) {
      sv.ki[e] = (sv.ki[e] || 0) + G.ki[e];
      G.ki[e] = 0;
    }
    sv.gold += gold;
    S2.clears++;
    {
      const b = S2.best[K.si + 1];
      if (!b || bt < b) S2.best[K.si + 1] = +bt.toFixed(1);
    }
    Store.save(); // 그 자리 저장: 하늘 판 기운·엽전·깸 수·최고 기록. 다음 구간 열림·첫 깸 보상·보스 엽전은 보스전이 잡는 순간 이미 저장
    const T = K.tot || (K.tot = { t: 0, kills: 0, gold: 0, bg: 0, bt: 0 });
    T.t += K.t;
    T.kills += kills;
    T.gold += gold;
    T.bg += bg;
    T.bt += bt;
    K.laps = (K.laps || 0) + 1;
    K.lastBoss = bt;
    G.coins = 0;
    if (stop) {
      Object.assign(K, { t: 0, kills0: G.kills, boss: null });
      return foldSwap(() => {
        Shoot.unmount();
        $('shootHost').style.display = 'none';
        last = performance.now();
        skyResult('fin');
      });
    } /* v43b: 끝 화면 '여기서 마치기' = 이번 바퀴를 깸으로 저장(위) 뒤 결과 'N바퀴를 날았다'. 이번 바퀴 몫은 이미 넣었으니 결과에서는 0 */
    foldSwap(() => {
      Shoot.unmount();
      $('shootHost').style.display = 'none';
      Object.assign(K, {
        t: 0,
        pillar: null,
        warned: false,
        enc: null,
        set: null,
        boss: null,
        acc: 0,
        eliteT: SK.eliteEvery * 0.6,
        midN: 0,
        flockT: 14,
        kills0: G.kills,
        winds: [],
        terr: [],
        bolts: [],
        darkK: 0,
        inDark: false,
        darkT: 0,
        boltHit: 0,
        boost: 0,
        ult: null,
        hero: null,
        heroHold: 0,
        swap: 2,
        encAt: undefined
      }); // 레벨·카드·필살 게이지·lv0(가져온 힘 계산)은 그대로
      G.enemies.length = 0;
      G.eshots.length = 0;
      G.zones.length = 0;
      G.gems.length = 0;
      G.boss = null;
      G.over = false;
      p.hp = p.maxHp;
      p.inv = EN2.inv;
      p.vx = p.vy = 0;
      G.cam.x = p.x;
      G.cam.y = p.y;
      G.banner = { text: `${K.laps + 1}바퀴째 — 요괴가 더 세졌다`, t: EN2.notice };
      G.flash = 0.5;
      sfx('evo');
      LAYERS.forEach(hide);
      $('hudbtns').classList.add('on');
      state = 'play';
      K.done = false;
      last = performance.now();
      skyBtn(true);
    });
  }
  function skyLapPause() {
    const K = G && G.sky,
      r = $('skyFinRow');
    if (r) r.style.display = K && K.laps && !K.enc ? '' : 'none';
    if (K && K.laps) $('pauseNote').textContent = `하늘 길 ${K.si + 1}구간 · ${K.laps + 1}바퀴째 · Lv ${G.p.lv}`;
  }
  {
    const b = $('btnSkyFin');
    if (b)
      b.addEventListener('click', () => {
        const K = G && G.sky;
        if (!K || !K.laps || state !== 'pause') return;
        hide('pause');
        skyResult('fin');
      });
  } // 여기서 마치기 = 지금까지를 깸으로
  // 결과 한 장: 하늘 판 기운·골드 + 보스 골드 (1000년에서 이어진 판이면 1부 결과도 한 줄)
  function skyResult(kind) {
    const K = G.sky,
      p = G.p,
      sv = save(),
      S2 = sv.shoot.sky;
    skyBtn(false);
    state = 'over';
    LAYERS.forEach(hide);
    hideStory();
    $('hudbtns').classList.remove('on');
    const kills = G.kills - K.kills0,
      gold = Math.floor((D.GOLD({ time: Math.floor(K.t), kills, bosses: 0, stage: K.laps ? 0 : 4 }) + G.coins) * (SK.goldK || 1)),
      bg = K.boss ? K.boss.gold : 0; // v34: goldK — 하늘 길 1분당 골드를 1부의 0.6~0.85배로
    for (const e of KI5) sv.ki[e] = (sv.ki[e] || 0) + G.ki[e];
    sv.gold += gold;
    if (kind === 'win') {
      S2.clears++;
      const b = S2.best[K.si + 1];
      if (!b || K.boss.time < b) S2.best[K.si + 1] = +K.boss.time.toFixed(1);
    }
    Store.save();
    G.runGold = gold + bg;
    $('overArt').style.display = 'none';
    $('overTitle').textContent = K.laps
      ? `${K.laps}바퀴를 날았다` + (kind === 'fin' ? '' : kind === 'lose' ? ` — ${K.sec.boss}에게 졌다` : ' — 하늘에서 쓰러졌다')
      : kind === 'win'
        ? `${K.sec.boss}${jong(K.sec.boss) ? '을' : '를'} 물리쳤다!`
        : kind === 'lose'
          ? `${K.sec.boss}에게 졌다`
          : '하늘에서 쓰러졌다';
    const fin = K.si >= SK.SEC.length - 1,
      cl = kind === 'win' || K.laps > 0;
    G.skyNext = cl && !fin ? K.si + 1 : K.si;
    $('btnRetry').textContent = cl && !fin ? `${K.si + 2}구간으로 →` : '다시 도전';
    $('overNote').textContent =
      (K.real ? '' : `임시 ${D.DRAGONS[K.id].name}로 날았다 — 여의주를 만들면 진짜 용이 된다. `) +
      (cl
        ? fin
          ? '하늘 길 여섯 구간을 모두 날았다. 다른 용으로 다시 날 수 있다.'
          : `${K.si + 2}구간 「${SK.SEC[K.si + 1].boss}」 길이 열렸다.`
        : '하늘 판에서 모은 기운·엽전은 받는다');
    const box = $('overStats');
    box.innerHTML = '';
    for (const [k, v] of [
      ['구간', `${K.si + 1} · ${K.sec.boss}`],
      ['하늘 판', fmtTime(K.t)],
      ['처치', kills + '마리'],
      ['레벨', `Lv ${K.lv0} → ${p.lv}`],
      ['필살', K.ults + '번' + (K.heroes ? ` · 화신 ${K.heroes}번` : '')],
      ['보스전', K.boss ? fmtTime(K.boss.time) : K.laps ? fmtTime(K.lastBoss) : '—'],
      ...(K.laps ? [['바퀴', `${K.laps}바퀴 깸 · 하늘 판 모두 ${fmtTime(K.tot.t + K.t)}`]] : [])
    ]) {
      const d = mk('div', '', k);
      d.append(mk('b', '', v));
      box.append(d);
    }
    $('goldLine').textContent = `엽전 +${(gold + bg).toLocaleString()}` + (bg ? ` (하늘 판 ${gold} · 보스 ${bg})` : '');
    $('overNext').style.display = 'none';
    $('newList').innerHTML = '';
    const got = KI5.filter((e) => G.ki[e] > 0).map((e) => `${D.ELEMENTS[e].name} +${G.ki[e]}`);
    $('newList').append(mk('div', '', got.length ? `하늘 판 기운: ${got.join(', ')}` : '하늘 판 기운: 없음'));
    if (K.laps)
      $('newList').append(
        mk(
          'div',
          '',
          `앞 ${K.laps}바퀴 몫은 깰 때마다 이미 저장됨: 엽전 +${(K.tot.gold + K.tot.bg).toLocaleString()} (하늘 판 ${K.tot.gold} · 보스 ${K.tot.bg})`
        )
      );
    if (K.set) $('newList').append(mk('div', '', K.set.line));
    if (G.res1)
      $('newList').append(
        mk(
          'div',
          '',
          `${G.endlessYr ? '1부 결과(' + fmtY(G.endlessYr) + '년)는' : '천 년 결과는'} 이미 저장됨: 천년 묵은 이무기 +1${G.skyAscInfo ? ' · ' + G.skyAscInfo : ''} · 엽전 +${G.res1.gold.toLocaleString()}`
        )
      );
    if (Store.held) {
      $('overNote').textContent = '시험 모드라 기록·엽전이 저장되지 않아요 (홈으로 가면 시험 전으로 돌아가요)';
      $('goldLine').textContent += ' — 시험이라 안 받음';
    }
    upNextLine(gold + bg);
    $('btnDouble').style.display = 'none';
    show('over');
  }
  // 그리기: 구름 바닥(겹겹이 다른 속도) · 바람길 · 기둥 · 위에서 본 용(가는 쪽으로 몸을 틂) · 2부 색 탄
  function skyDrawBack(left, top) {
    const S = G.S,
      cx = G.cam.x,
      cy = G.cam.y,
      I = F74 ? A.ink4v || null : A.ink4 && !STUB.has('ink4') ? A.ink4 : null; // v74a: 1부 ink4 는 새 시트라 하늘은 옛 그림(ink4v)
    ctx.fillStyle = '#e9e2d2';
    ctx.fillRect(left, top, VW, VH);
    ctx.fillStyle = 'rgba(120,140,165,0.13)';
    ctx.fillRect(left, top, VW, VH);
    const layer = (par, cell, seed, alpha, scale, idxs, drift) => {
      if (!I) return;
      const ox = cx * (1 - par) + G.t * drift,
        oy = cy * (1 - par),
        L0 = left - ox,
        T0 = top - oy,
        C = cell; // par: 1 = 땅과 같이, 작을수록 멀리(느리게)
      for (let gy = Math.floor(T0 / C) - 1; gy <= Math.floor((T0 + VH) / C) + 1; gy++)
        for (let gx = Math.floor(L0 / C) - 1; gx <= Math.floor((L0 + VW) / C) + 1; gx++) {
          if (hash2(gx, gy, seed) > 0.55) continue;
          const i = idxs[(hash2(gx, gy, seed + 1) * idxs.length) | 0],
            w = C * scale * (0.7 + hash2(gx, gy, seed + 2) * 0.6),
            x = gx * C + hash2(gx, gy, seed + 3) * C + ox,
            y = gy * C + hash2(gx, gy, seed + 4) * C + oy;
          ctx.globalAlpha = alpha;
          ctx.drawImage(I, (i % 4) * 384, ((i / 4) | 0) * 384, 384, 384, x - w / 2, y - w / 2, w, w);
        }
      ctx.globalAlpha = 1;
    };
    layer(0.35, (2300 * S) / 8, 901, 0.28, 0.75, [7, 3, 1, 6], 0); // 아주 아래 봉우리·떠 있는 바위 (느림)
    layer(0.6, (1500 * S) / 8, 911, 0.42, 1.1, [0, 0, 5], -14 * S); // 구름 바다 (조금 흐름)
    if (!LOWFX && CLOUD) {
      const par = 0.8,
        C = (1300 * S) / 8,
        ox = cx * (1 - par) - G.t * 24 * S,
        oy = cy * (1 - par),
        L0 = left - ox,
        T0 = top - oy; // 옅은 흰 구름 띠
      for (let gy = Math.floor(T0 / C) - 1; gy <= Math.floor((T0 + VH) / C) + 1; gy++)
        for (let gx = Math.floor(L0 / C) - 1; gx <= Math.floor((L0 + VW) / C) + 1; gx++) {
          if (hash2(gx, gy, 921) > 0.5) continue;
          const w = C * (1.2 + hash2(gx, gy, 922));
          ctx.globalAlpha = 0.55;
          ctx.drawImage(CLOUD, gx * C + hash2(gx, gy, 923) * C + ox - w / 2, gy * C + hash2(gx, gy, 924) * C + oy - w * 0.23, w, w * 0.46);
        }
      ctx.globalAlpha = 1;
    }
    const K = G.sky;
    if (!K) return;
    for (const w of K.winds) {
      ctx.save();
      ctx.translate(w.x, w.y);
      ctx.rotate(w.a);
      ctx.globalAlpha = 0.16;
      ctx.fillStyle = '#f8fbff';
      ctx.beginPath();
      ctx.ellipse(0, 0, w.len / 2, w.w / 2, 0, 0, TAU);
      ctx.fill();
      ctx.globalAlpha = 1; // 바람길: 옅은 띠 + 흐르는 먹 획
      ctx.strokeStyle = 'rgba(70,90,110,0.35)';
      ctx.lineWidth = ((9 * S) / 8) * 3;
      ctx.lineCap = 'round';
      for (let i = 0; i < 6; i++) {
        const yy = (i / 5 - 0.5) * w.w * 0.8,
          ph = (G.t * 1.4 + i * 0.37 + w.ph) % 1,
          x0 = -w.len / 2 + ph * w.len,
          sl = w.len * 0.18;
        ctx.globalAlpha = Math.sin(ph * Math.PI) * 0.9;
        ctx.beginPath();
        ctx.moveTo(x0 - sl, yy);
        ctx.quadraticCurveTo(x0 - sl / 2, yy - ((18 * S) / 8) * 3, x0, yy);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.restore();
    }
    for (const c of K.terr) {
      const fade = Math.min(1, c.life / 2),
        wob = Math.sin(G.t * 0.7 + c.ph); // v34 먹구름(옅은 먹 덩어리) · 벼락 구름(진한 먹 + 노란 번쩍임)
      if (c.k === 'dark') {
        for (let i = 0; i < 5; i++) {
          const a = i * 1.26 + c.ph,
            rr = c.r * (0.55 + 0.1 * Math.sin(G.t * 0.5 + i));
          blob(c.x + Math.cos(a) * c.r * 0.35, c.y + Math.sin(a) * c.r * 0.28, rr, rr * 0.72, '#2b2730', 0.2 * fade);
        }
        blob(c.x, c.y, c.r * 0.7, c.r * 0.5, '#1f1c22', 0.22 * fade);
      } else {
        for (let i = 0; i < 4; i++) {
          const a = i * 1.57 + c.ph + wob * 0.1,
            rr = c.r * 0.5;
          blob(c.x + Math.cos(a) * c.r * 0.3, c.y + Math.sin(a) * c.r * 0.22, rr, rr * 0.7, '#25222a', 0.32 * fade);
        }
        if ((G.t * 3 + c.ph) % 4 < 0.12) blob(c.x, c.y, c.r * 0.6, c.r * 0.4, 'rgba(255,225,110,1)', 0.35 * fade);
      }
    }
    for (const b of K.bolts) {
      const R = SK.terr.bolt.r;
      if (!b.hit) {
        const k = 1 - b.t / b.d;
        ctx.strokeStyle = `rgba(31,26,21,${0.25 + 0.55 * k})`;
        ctx.lineWidth = 10 + 26 * k;
        ctx.setLineDash([60, 40]);
        ctx.beginPath();
        ctx.ellipse(b.x, b.y, R, R * 0.8, 0, 0, TAU);
        ctx.stroke();
        ctx.setLineDash([]);
        blob(b.x, b.y, R * k, R * 0.8 * k, '#3a2a1e', 0.25);
      } // 예고 0.6초: 먹선 원이 진해지며 안이 차오름
      else {
        const q = b.fade / 0.35;
        ctx.strokeStyle = `rgba(30,26,21,${q})`;
        ctx.lineWidth = 40;
        ctx.beginPath();
        let x = b.x + 240,
          y = b.y - VH * 0.7;
        ctx.moveTo(x, y);
        for (let i = 1; i <= 7; i++) {
          x = b.x + (1 - i / 7) * 240 + (hash2(i, b.x | 0) - 0.5) * 300;
          y = b.y - VH * 0.7 * (1 - i / 7);
          ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.strokeStyle = `rgba(255,220,90,${q})`;
        ctx.lineWidth = 14;
        ctx.stroke();
        blob(b.x, b.y, R * 1.1, R * 0.8, 'rgba(240,200,70,1)', 0.5 * q);
      }
    }
    if (K.pillar) {
      const P = K.pillar,
        pulse = 0.5 + 0.5 * Math.sin(G.t * 4);
      blob(P.x, P.y, P.r * 1.6, P.r * 0.7, 'rgba(60,20,40,1)', 0.35 + 0.15 * pulse);
      blob(P.x, P.y, P.r * 0.9, P.r * 0.45, 'rgba(150,40,60,1)', 0.25 + 0.2 * pulse);
      for (let i = 0; i < 5; i++) {
        const h = P.r * (5 + i * 0.6),
          x = P.x + Math.sin(G.t * 1.3 + i * 1.7) * P.r * 0.25,
          wv = P.r * (0.5 - i * 0.07);
        ctx.globalAlpha = 0.18 + 0.05 * i;
        ctx.fillStyle = i % 2 ? '#3a1828' : '#22181a';
        ctx.beginPath();
        ctx.moveTo(x - wv, P.y);
        ctx.quadraticCurveTo(x - wv * 0.3 + Math.sin(G.t * 2 + i) * wv, P.y - h * 0.5, x, P.y - h);
        ctx.quadraticCurveTo(x + wv * 0.3 + Math.cos(G.t * 2 + i) * wv, P.y - h * 0.5, x + wv, P.y);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  }
  function skyDrawFront(left, top) {
    const S = G.S;
    if (LOWFX || !CLOUD) return;
    const par = 1.35,
      C = (2600 * S) / 8,
      ox = G.cam.x * (1 - par) - G.t * 60 * S,
      oy = G.cam.y * (1 - par),
      L0 = left - ox,
      T0 = top - oy; // 앞 구름(빠르게 지나감, 아주 옅게)
    for (let gy = Math.floor(T0 / C) - 1; gy <= Math.floor((T0 + VH) / C) + 1; gy++)
      for (let gx = Math.floor(L0 / C) - 1; gx <= Math.floor((L0 + VW) / C) + 1; gx++) {
        if (hash2(gx, gy, 931) > 0.3) continue;
        const w = C * (0.9 + hash2(gx, gy, 932));
        ctx.globalAlpha = 0.22;
        ctx.drawImage(CLOUD, gx * C + hash2(gx, gy, 933) * C + ox - w / 2, gy * C + hash2(gx, gy, 934) * C + oy - w * 0.23, w, w * 0.46);
      }
    ctx.globalAlpha = 1;
  }
  const SKY_DTURN = (240 * Math.PI) / 180; // v35 B-1: 하늘 판 용 그림이 도는 빠르기 상한(라디안/초)
  let SKYLEN = 1700; // 하늘 판 용 길이(세계 단위). v34: 1000 → 1700, 2부 강적 크기 ×0.85 — 용이 강적·화마보다 확실히 크게(총괄 지시 6). 비교 캡처용으로 __dbg.sky.len 으로 바꿀 수 있음
  // v36 C(03b): 하늘 길 용 피격 자리. 여섯 그림 모두 주둥이 끝 = 칸 위 0, 뿔 뿌리 ≈ 40/300, 회전축 = 120/300(0.4) → 머리 가운데(20/300)는 회전축에서 몸 길이의 1/3 앞
  //  그림·회전축·카메라·줍기·기둥은 몸 가운데(p) 그대로, 맞는 판정만 머리 쪽 점(머리 방향 dh × 길이/3)
  const SKY_HD = () => SKYLEN / 3;
  const skyZoom = () => SK.zoom * clamp(SK.zoomK || 1, 0.3, 2); // v37 C: 하늘 판 줌 (SK.zoom 0.21 = v36)
  function skyBodyC() {
    const p = G.p,
      K = G.sky;
    return [p.x, p.y];
  } // 그림 회전축
  const SKYHK = 0.5; /* 보스안2(6): 하늘 판 적 탄 판정 = SP_R × 이 값. v41 0.5(봇 통과, v40 은 0.8). 판정 고리도 이 크기로 그림 */
  function skyHitPt() {
    const p = G.p,
      K = G.sky;
    if (K) return [p.x + Math.cos(K.dh) * SKY_HD(), p.y + Math.sin(K.dh) * SKY_HD()];
    return [p.x, p.y];
  } // 맞는 자리   // v35a2: 그림 중심(회전축)과 판정점(p.x,p.y)의 거리. 전엔 36·S(판정이 배 아래에 매달려 보임) → 0
  function skyDrawDragon() {
    const K = G.sky,
      p = G.p,
      im = A['sk_' + K.id],
      [bx, y0] = skyBodyC();
    blob(bx, y0 + 36 * G.S + 240, SKYLEN * 0.32, SKYLEN * 0.1, 'rgba(40,40,60,1)', 0.12); // 아래 구름에 비친 그림자
    if (K.hero) {
      const z = zoomBase * G.zoomRel,
        [x, y] = skyHitPt();
      if (HF.body(ctx, { mode: 'sky', x0: G.cam.x - VW / 2, y0: G.cam.y - VH / 2, w: VW, h: VH, u: 1 / z, now: G.t, low: LOWFX }, K.hero, { x, y })) {
        hitRing(x, y, SP_R() * SKYHK, 1.6 / z);
        return;
      }
    } // v48: 화신 전신(늘 똑바로, 가슴 = 맞는 자리)
    const blinkOff = !K.hero && !K.ult && p.inv > 0 && p.hurt <= 0 && !K.enc && ((G.t * 14) | 0) % 2; // v35: 흰 번쩍(0.25초) 뒤부터 깜박임   // v34: 반투명(0.5) 대신 그렸다 안 그렸다(1부와 같게 — 두 겹·반투명 없음)
    if (blinkOff) {
    } else if (im) {
      if (S69) S69.tick(G.t);
      if (S69 && K.id === 'blue' && S69.ready() && !K.enc) S69.tail(ctx, bx, y0, K.dh, SKYLEN, G.t, 0.95, LOWFX, !!K.ult); // v69: 꼬리를 따라오는 별자리
      const cw = im.width / 3,
        ch = im.height / 2,
        h = SKYLEN,
        w = (h * cw) / ch,
        t = Math.sign(K.td) === K.side ? Math.abs(K.td) : 0,
        col = t > 0.55 ? 2 : t > 0.18 ? 1 : 0,
        row = (((G.sky.wigT || 0) * 3.2) | 0) % 2,
        /* v36(01b): 구불 모션(두 줄 번갈아) 주기 = 가만히 있을 때 빠르기(초당 3.2칸, 한 주기 0.625초)로 늘 같게 — 전: 3.2+2×빠르기(최고 속도 5.2~5.6칸/초) */ hurtK =
          p.hurt > 0 ? clamp(p.hurt / 0.25, 0, 1) : 0;
      ctx.save();
      ctx.translate(bx, y0);
      ctx.rotate(K.dh + Math.PI / 2);
      if (K.side < 0) ctx.scale(-1, 1); // v35: 그림 각도 dh(돌림 상한), 굽은 쪽 side(바꿈 간격)   // 그림은 위를 봄 → 가는 쪽으로 돌림, 도는 쪽으로 기운 칸(가운데/조금/많이)
      const hitR = (G.hitFx || 0) > 0;
      if (!LOWFX || hitR) {
        const sx = (cw + 8) / cw,
          sy = (ch + 8) / ch;
        ctx.drawImage(
          skyRim(K.id, im, hitR ? '#d8261c' : null),
          col * (cw + 8),
          row * (ch + 8),
          cw + 8,
          ch + 8,
          -w / 2 - (4 * w) / cw,
          -h * 0.4 - (4 * h) / ch,
          w * sx,
          h * sy
        );
      } // v35 B-3: 맞으면 붉은 테(LOWFX 에서도)
      ctx.drawImage(im, col * cw, row * ch, cw, ch, -w / 2, -h * 0.4, w, h);
      if (hurtK > 0) {
        ctx.globalAlpha = 0.85 * hurtK;
        ctx.drawImage(skyWhite(K.id, im), col * cw, row * ch, cw, ch, -w / 2, -h * 0.4, w, h);
        ctx.globalAlpha = 1;
      }
      ctx.restore();
    } // 맞는 순간 흰 번쩍
    else {
      ctx.fillStyle = '#7a2a1c';
      ctx.beginPath();
      ctx.ellipse(bx, y0, 120, 300, K.dh + Math.PI / 2, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    const u = K.ult;
    if (u && !window.UltFX) skyDrawUlt(u); // v39 F: 필살 그림은 skyUltFx (이것은 ultfx.js 가 없을 때만)
    if (!K.enc) {
      const z = zoomBase * G.zoomRel;
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#1a0f0a';
      ctx.lineWidth = 1.6 / z;
      const [hx1, hy1] = skyHitPt(),
        hr = Math.max(SKYLEN * 0.024, 3.2 / z);
      hitRing(hx1, hy1, SP_R() * SKYHK, 1.6 / z);
    }
  } /* v39: 속 빈 고리(판정 크기 그대로, 얼굴이 비침) */ // v36 C: 흰 점 = 맞는 자리(머리)   // v35a2: 점 크기는 2부 보스전 비율(용 높이의 2.4%)로 작게 — 실제 적 탄 판정 반지름(SP_R×0.8)은 그대로. v35 B-3: 판정점(2부 보스전과 같은 흰 점·먹 테). 자리·크기 = 적 탄 판정(p.x,p.y · SP_R×0.8) 그대로
  const SKYRIM = {};
  const SKYWH = {};
  function skyWhite(id, im) {
    return SKYWH[id] || (SKYWH[id] = tinted(im, '#ffffff'));
  } // v35 B-3: 맞을 때 흰 그림
  function skyRim(id, im, col) {
    const ck = id + (col || '');
    if (SKYRIM[ck]) return SKYRIM[ck];
    const cw = im.width / 3,
      ch = im.height / 2,
      c = document.createElement('canvas');
    c.width = (cw + 8) * 3;
    c.height = (ch + 8) * 2;
    const x = c.getContext('2d'),
      t = tinted(im, col || '#f4ead2'); // 종이색 테(적 떼 속에서도 용이 보이게)
    for (let r = 0; r < 2; r++)
      for (let q = 0; q < 3; q++)
        for (let k = 0; k < 8; k++) {
          const a = (k * TAU) / 8;
          x.drawImage(t, q * cw, r * ch, cw, ch, q * (cw + 8) + 4 + Math.cos(a) * 3.5, r * (ch + 8) + 4 + Math.sin(a) * 3.5, cw, ch);
        }
    return (SKYRIM[ck] = c);
  }
  function skyDrawUlt(u) {
    const U = u.U,
      p = G.p,
      k = u.t / U.dur,
      fade = Math.min(1, (1 - k) * 4, u.t * 6),
      S = G.S;
    if (U.kind === 'firesea') {
      const g = ctx.createLinearGradient(0, G.cam.y + VH / 2, 0, G.cam.y - VH / 2);
      g.addColorStop(0, `rgba(200,70,30,${0.38 * fade})`);
      g.addColorStop(Math.min(1, u.t / 0.4), `rgba(230,120,40,${0.2 * fade})`);
      g.addColorStop(1, 'rgba(230,120,40,0)');
      ctx.fillStyle = g;
      ctx.fillRect(G.cam.x - VW / 2, G.cam.y - VH / 2, VW, VH);
      for (let i = 0; i < 14; i++) {
        const fx = G.cam.x + (hash2(i, 3) - 0.5) * VW,
          fy = G.cam.y + VH / 2 - ((u.t * 0.9 + hash2(i, 4)) % 1) * VH * 0.8;
        blob(fx, fy, 420, 520, 'rgba(225,95,35,1)', 0.32 * fade);
        blob(fx, fy - 120, 200, 260, 'rgba(40,24,18,1)', 0.12 * fade);
      }
    } else if (U.kind === 'tide' && u.line !== undefined) {
      ctx.fillStyle = `rgba(50,110,170,${0.28 * fade})`;
      ctx.fillRect(G.cam.x - VW / 2, u.line, VW, G.cam.y + VH / 2 - u.line);
      ctx.strokeStyle = `rgba(30,40,60,${0.6 * fade})`;
      ctx.lineWidth = 30;
      ctx.beginPath();
      for (let x = -VW / 2; x <= VW / 2; x += 120) {
        const y = u.line + Math.sin(x * 0.004 + G.t * 6) * 40;
        if (x === -VW / 2) ctx.moveTo(G.cam.x + x, y);
        else ctx.lineTo(G.cam.x + x, y);
      }
      ctx.stroke();
    } else if (U.kind === 'storm' && u.bolts) {
      for (const b of u.bolts) {
        ctx.strokeStyle = `rgba(30,26,21,${b.t / 0.3})`;
        ctx.lineWidth = 34;
        ctx.beginPath();
        let x = b.x + 200,
          y = b.y - VH * 0.6;
        ctx.moveTo(x, y);
        for (let i = 1; i <= 6; i++) {
          x = b.x + (1 - i / 6) * 200 + (hash2(i, b.x | 0) - 0.5) * 260;
          y = b.y - VH * 0.6 * (1 - i / 6);
          ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.strokeStyle = `rgba(255,220,90,${b.t / 0.3})`;
        ctx.lineWidth = 12;
        ctx.stroke();
        blob(b.x, b.y, 380, 240, 'rgba(240,200,70,1)', (0.4 * b.t) / 0.3);
      }
    } else if (U.kind === 'shield') {
      for (let i = 0; i < 3; i++) {
        ctx.strokeStyle = `rgba(60,150,120,${0.45 * fade})`;
        ctx.lineWidth = 50 - i * 12;
        ctx.beginPath();
        ctx.arc(p.x, p.y, U.r * (0.7 + i * 0.15), G.t * 5 + i, G.t * 5 + i + 4.2);
        ctx.stroke();
      }
    } else if (U.kind === 'vortex') {
      for (let i = 0; i < 4; i++) {
        ctx.strokeStyle = `rgba(40,25,60,${0.5 * fade})`;
        ctx.lineWidth = 60 - i * 12;
        ctx.beginPath();
        ctx.arc(u.x, u.y, U.r * (0.25 + i * 0.18), -G.t * 6 + i, -G.t * 6 + i + 3.6);
        ctx.stroke();
      }
    } else if (U.kind === 'beam') {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(u.a);
      const g = ctx.createLinearGradient(0, -U.w / 2, 0, U.w / 2);
      for (const [o, c] of [
        [0, '255,90,90'],
        [0.25, '255,200,80'],
        [0.5, '255,255,240'],
        [0.75, '90,190,255'],
        [1, '160,110,230']
      ])
        g.addColorStop(o, `rgba(${c},${0.55 * fade})`);
      ctx.fillStyle = g;
      ctx.fillRect(0, -U.w / 2, U.len, U.w);
      ctx.restore();
    }
  }
  // v39 F: 필살 그림을 js/ultfx.js 에 넘김 (그리기만). 층: under·main = 적 아래, fx = 적 위·적 탄 아래, top = 화면 글자 층
  function skyUltFx(layer) {
    const X = window.UltFX;
    if (!X || !G.sky) return;
    const K = G.sky,
      u = K.ult,
      z = zoomBase * G.zoomRel,
      scr = layer === 'top';
    const v = scr
      ? { mode: 'sky', x0: 0, y0: 0, w: W, h: H, u: 1, now: G.t, low: LOWFX }
      : { mode: 'sky', x0: G.cam.x - VW / 2, y0: G.cam.y - VH / 2, w: VW, h: VH, u: 1 / z, now: G.t, low: LOWFX };
    let s = null;
    if (u) {
      const U = u.U,
        [hx, hy] = skyHitPt(),
        p = G.p;
      s = {
        kind: U.kind,
        t: u.t,
        dur: U.dur,
        ox: hx,
        oy: hy,
        a: u.a,
        line: u.line,
        falls: u.falls,
        rise: U.rise,
        bolts: (u.bolts || []).map((b) => ({ x: b.x, y: b.y, k: 1 - b.t / 0.3 })),
        cx: u.x,
        cy: u.y,
        r: U.r,
        w: U.w,
        len: U.len,
        bx: p.x,
        by: p.y,
        A: A.ufxA,
        B: A.ufxB,
        D: A['sk_' + K.id],
        name: U.name
      };
    }
    X.layer(ctx, layer, v, s);
  }
  function skyDrawShots() {
    skyWipeDraw();
    const lw = ((12 * G.S) / 8) * 1.6; // 2부 탄 색: 진분홍·주황 + 흰 심지 + 어두운 테
    const shk = clamp(
      Math.pow(SK.zoom / (G.zoomRel || SK.zoom), 0.6),
      1,
      1.6
    ); /* v37 C: 줌아웃한 만큼 탄 그림만 조금 크게(판정은 그대로) — 휴대폰에서 자홍 점이 너무 작아지지 않게 */
    for (const s of G.eshots) {
      const r = s.r * 1.35 * shk;
      ctx.fillStyle = '#3A0A1A';
      ctx.beginPath();
      ctx.arc(s.x, s.y, r + lw * 0.6, 0, TAU);
      ctx.fill();
      ctx.fillStyle = s.c ? '#C8186A' : '#FF3D7F';
      ctx.beginPath();
      ctx.arc(s.x, s.y, r, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#fff6ea';
      ctx.beginPath();
      ctx.arc(s.x, s.y, r * 0.5, 0, TAU);
      ctx.fill();
    }
  }
  function drawZ2(e) {
    const z = e.z2,
      img = A[z.img];
    if (!img) return;
    const cw = img.width / 4,
      ch = img.height / 4,
      fr = ((e.ph * 1.3) | 0) % 4,
      s = e.size,
      fly = s * 0.5 + Math.sin(e.ph * 0.7) * s * 0.06; // 2부 잡몹(위에서 내려오는 그림): 방향이 보이는 것(까마귀)만 가는 쪽으로 돌림
    shadow(e.x, e.y, s * 0.3, 0.18);
    if (e.elite) inkMark(2, e.x, e.y, s * 1.35, G.t * 0.8, 0.85, 0.38);
    ctx.save();
    ctx.translate(e.x, e.y - fly);
    if (e.d.rot) ctx.rotate(Math.atan2(G.p.y - e.y, G.p.x - e.x) - Math.PI / 2);
    if (G.t - e.born < 0.25) {
      const pp = clamp((G.t - e.born) / 0.25, 0.05, 1);
      ctx.scale(pp, pp);
    }
    ctx.drawImage(img, fr * cw, z.row * ch, cw, ch, -s / 2, -s / 2, s, s);
    if (e.flash > 0) {
      ctx.globalAlpha = 0.7;
      ctx.drawImage(whiteOf(z.img), fr * cw, z.row * ch, cw, ch, -s / 2, -s / 2, s, s);
      ctx.globalAlpha = 1;
      if (G.sky && G.sky.id === 'wind' && !G.sky.hero && window.WIND74 && window.WIND74.on) window.WIND74.cut(ctx, 0, 0, 0.75 + (e.born % 1) * 0.6, s * 0.85, 1, 1 - e.flash / 0.12); // v74b: 풍룡 판에서 맞은 적에 베인 자국
    }
    ctx.restore();
  }
  function skyDrawOver() {
    const K = G.sky,
      a = G.skyAsc; // 화면 위 글: 승천 / 기둥 화살표 / 남은 시간 / 마주침
    if (a) {
      const k = a.t / a.d;
      ctx.fillStyle = `rgba(246,238,220,${Math.min(0.85, k * 2.2)})`;
      ctx.fillRect(0, 0, W, H);
      const ink = blobImg('rgba(35,30,26,1)');
      for (let i = 0; i < 6; i++) {
        const r = Math.min(1, k * 1.6 - i * 0.06) * W * 0.5;
        if (r > 0) {
          ctx.globalAlpha = 0.16;
          ctx.drawImage(ink, W / 2 + Math.cos(i * 1.1) * r * 0.3 - r, H * 0.42 + Math.sin(i * 1.1) * r * 0.25 - r, r * 2, r * 2);
        }
      }
      ctx.globalAlpha = 1;
      const im = A['sk_' + a.id];
      if (im && k > 0.25) {
        const cw = im.width / 3,
          ch = im.height / 2,
          h = Math.min(H * 0.42, W * 0.9),
          w = (h * cw) / ch,
          up = (1 - Math.min(1, (k - 0.25) / 0.6)) * H * 0.3;
        ctx.globalAlpha = Math.min(1, (k - 0.25) * 4);
        ctx.drawImage(im, 0, (((a.t * 4) | 0) % 2) * ch, cw, ch, W / 2 - w / 2, H * 0.36 - h * 0.4 + up, w, h);
        ctx.globalAlpha = 1;
      }
      label('하늘 문이 열렸다', W / 2, H * 0.2, Math.min(40, W / 10), '#2b2622', 'center');
      if (k > 0.45)
        label(
          a.real ? `${ro(D.DRAGONS[a.id].name)} 승천!` : `임시 ${D.DRAGONS[a.id].name}로 날아오른다 (이번 판만)`,
          W / 2,
          H * 0.76,
          Math.min(28, W / 14),
          '#7a2a1c',
          'center'
        );
      if (k > 0.6) label('천 년의 보상은 이미 받았다', W / 2, H * 0.76 + 34, 16, '#4a3f36', 'center');
      if (k > 0.7) label('용이 되어 새 기술을 익힌다 · 강화는 그대로', W / 2, H * 0.76 + 60, 16, '#7a2a1c', 'center');
      return;
    } // v37 ②
    if (!K) return;
    skyUltFx('top'); // v39 F: 낙관
    if (G.hitFx > 0) {
      const k = G.hitFx / 0.45;
      ctx.save();
      ctx.translate(W / 2, H / 2);
      ctx.scale(W / 2, H / 2);
      const g = ctx.createRadialGradient(0, 0, 0.72, 0, 0, 1.3);
      g.addColorStop(0, 'rgba(200,24,16,0)');
      g.addColorStop(1, `rgba(200,24,16,${0.5 * k})`);
      ctx.fillStyle = g;
      ctx.fillRect(-1, -1, 2, 2);
      ctx.restore();
    } // v35a2: 화면 모양 따라 타원 — 가운데 72%는 그대로, 가장자리만 붉게(전: 휴대폰에서 화면 전체가 분홍)   // v35 B-3: 화면 가장자리 붉은 번쩍
    if (Store.held) label('시험 모드', W - 12, 138, 15, '#7a2a1c', 'right'); // v34b: 오른쪽 위(멈춤·소리 버튼·동전 줄 아래)
    if (K.darkK > 0.02) {
      const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.18, W / 2, H / 2, Math.max(W, H) * 0.62);
      g.addColorStop(0, 'rgba(36,32,40,0)');
      g.addColorStop(1, `rgba(36,32,40,${0.62 * K.darkK})`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      if (K.darkK > 0.5) label('먹구름 속 — 느려지지만 잡귀가 못 겨눈다', W / 2, H - 84, 14, '#efe6d6', 'center');
    } // v34 먹구름
    {
      const tl = Math.max(0, SK.forceAt - K.t),
        bw = Math.min(150, W * 0.36),
        bx = (W - bw) / 2,
        by = 8 + 20 + 3;
      ctx.fillStyle = 'rgba(246,238,220,0.9)';
      rr(bx, by, bw, 7, 3);
      ctx.fill();
      ctx.strokeStyle = 'rgba(35,30,26,0.8)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      const fw = (bw - 2) * clamp(K.t / SK.forceAt, 0, 1);
      if (fw > 2) {
        ctx.fillStyle = K.pillar ? '#7a2a3c' : '#4f6f8a';
        rr(bx + 1, by + 1, fw, 5, 2);
        ctx.fill();
      }
      label(
        K.pillar ? `기둥까지 · ${fmtTime(tl)}` : `${K.si + 1}구간 · ${fmtTime(K.t)}`,
        W / 2,
        8 + 20 + 34,
        24,
        K.pillar ? '#ffd9c9' : '#fff',
        'center'
      );
      if (K.boost > 0) label('바람길 ▶▶', W / 2, 8 + 20 + 58, 15, '#e8f4ff', 'center');
    }
    if (K.pillar && !K.enc) {
      const P = K.pillar,
        z = zoomBase * G.zoomRel,
        sx = (P.x - G.cam.x) * z + W / 2,
        sy = (P.y - G.cam.y) * z + H / 2,
        m = 34,
        topM = 120;
      if (!(sx > m && sx < W - m && sy > topM && sy < H - m)) {
        const cx = W / 2,
          cy = (H + topM) / 2,
          dx = sx - cx,
          dy = sy - cy,
          kk = Math.min((W / 2 - m) / Math.max(1e-6, Math.abs(dx)), ((H - topM) / 2 - m) / Math.max(1e-6, Math.abs(dy))),
          ax = cx + dx * kk,
          ay = cy + dy * kk,
          an = Math.atan2(dy, dx),
          pu = 1 + 0.12 * Math.sin(G.t * 6);
        ctx.save();
        ctx.translate(ax, ay);
        ctx.rotate(an);
        ctx.scale(pu, pu);
        ctx.fillStyle = 'rgba(122,42,60,0.92)';
        ctx.strokeStyle = 'rgba(246,238,220,0.95)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(20, 0);
        ctx.lineTo(-12, -14);
        ctx.lineTo(-5, 0);
        ctx.lineTo(-12, 14);
        ctx.closePath();
        ctx.stroke();
        ctx.fill();
        ctx.restore();
        label('요괴 기운', ax - Math.cos(an) * 30, ay - Math.sin(an) * 30 + 5, 13, '#ffd9c9', 'center');
      }
    }
    if (K.enc) {
      const k = K.enc.t / K.enc.d;
      ctx.fillStyle = `rgba(28,22,20,${Math.min(0.78, k * 1.6)})`;
      ctx.fillRect(0, 0, W, H);
      if (k > 0.15) {
        const fs = Math.min(40, W / 9);
        label(`${K.sec.boss}${jong(K.sec.boss) ? '과' : '와'} 마주쳤다`, W / 2, H * 0.36, fs, '#ffd9c9', 'center');
        const s = K.set.line,
          f2 = Math.min(19, W / 21);
        ctx.font = `${f2}px ${FONT}`;
        const tw = Math.min(W - 16, ctx.measureText(s).width + 36);
        inkPanel((W - tw) / 2, H * 0.46 - f2, tw, f2 * 1.9, 8, 0.95);
        label(s, W / 2, H * 0.46 + f2 * 0.3, f2, '#2b2622', 'center');
        {
          const t3 = '보스전: 손가락을 움직인 만큼 용이 움직여요',
            f3 = 14;
          ctx.font = `${f3}px ${FONT}`;
          const w3 = Math.min(W - 16, ctx.measureText(t3).width + 28);
          inkPanel((W - w3) / 2, H * 0.56 - f3 * 1.1, w3, f3 * 1.8, 6, 0.9);
          label(t3, W / 2, H * 0.56 + 1, f3, '#4a3f36', 'center');
        }
      }
    }
  }
  // 하늘 판 한 걸음 (G.sky 또는 승천 연출 중일 때 update 대신)
  function skyUpdate(dt) {
    const p = G.p,
      K = G.sky;
    G.hitFx = Math.max(0, (G.hitFx || 0) - dt);
    if (G.sky) G.hpGhost = Math.max(p.hp / p.maxHp, (G.hpGhost ?? 1) - dt * 0.6); // v35 B-3
    if (G.hitStop > 0) {
      G.hitStop -= dt;
      return;
    }
    G.S = lerp(G.S, D.STAGES[4].S, Math.min(1, dt * 1.6));
    G.zoomRel = lerp(G.zoomRel, K ? skyZoom() : D.STAGES[4].zoom, Math.min(1, dt * 0.9));
    VW = W / (zoomBase * G.zoomRel);
    VH = H / (zoomBase * G.zoomRel);
    if (G.skyAsc) {
      const a = G.skyAsc;
      a.t += dt;
      G.flash = Math.max(0, G.flash - dt);
      if (a.t >= a.d) {
        G.skyAsc = null;
        G.skyAscInfo = a.real ? `${D.DRAGONS[a.id].name} 승천${a.made ? '(여의주를 만들어)' : ''}` : '';
        skyBegin(a.id, a.real);
      }
      return;
    }
    if (K.enc) {
      K.enc.t += dt;
      G.flash = Math.max(0, G.flash - dt);
      if (K.enc.t >= K.enc.d && !K.enc.gone) {
        K.enc.gone = true;
        skyToBoss();
      }
      return;
    }
    G.t += dt;
    K.t += dt;
    K.wigT = (K.wigT || 0) + dt;
    const k0 = G.kills;
    const [ix, iy] = inputVec();
    K.boost = Math.max(0, K.boost - dt);
    if (Math.hypot(ix, iy) > 0.2) p.look = Math.atan2(iy, ix);
    relAim(dt, ix, iy); // v36: 스틱으로 마지막에 향한 쪽(놓으면 그대로)
    const spd = G.stat.speed * SK.speed * (K.boost > 0 ? SK.wind.boost : 1) * (K.inDark && K.boost <= 0 ? SK.terr.dark.slow : 1),
      ak = 1 - Math.exp(-dt * SK.accel); // 관성: 천천히 붙고 천천히 멈춤
    p.vx += (ix * spd - p.vx) * ak;
    p.vy += (iy * spd - p.vy) * ak;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    const sp = Math.hypot(p.vx, p.vy);
    p.sr = Math.min(1.2, sp / (G.stat.speed * SK.speed));
    if (sp > G.stat.speed * 0.12) {
      const d = angDiff(Math.atan2(p.vy, p.vx), K.head),
        mx = dt * SK.turn,
        da = clamp(d, -mx, mx);
      K.head += da;
      K.turn += (da / dt / SK.turn - K.turn) * Math.min(1, dt * 8);
    } else K.turn *= Math.pow(0.05, dt);
    {
      const W = SKY_DTURN,
        da = clamp(angDiff(p.look, K.dh), -dt * W, dt * W);
      K.dh += da;
      K.td += ((dt > 0 ? da / dt / W : 0) - K.td) * Math.min(1, dt * 6); // v36 B-1: 그림은 스틱 쪽을 향해 늘 같은 빠르기 W(240°/s) 로 돎 — 180° = 0.75초
      const want = K.td > 0.15 ? 1 : K.td < -0.15 ? -1 : K.side;
      K.sideT += dt;
      if (want !== K.side && K.sideT > 0.35) {
        K.side = want;
        K.sideT = 0;
      }
    } // 굽은 칸 좌우 바꿈은 0.35초에 한 번까지
    p.face = Math.cos(K.head) >= 0 ? 1 : -1;
    p.frame += (dt * (7 + 6 * p.sr)) / 1.8;
    p.inv -= dt;
    p.hurt -= dt;
    p.lunge = Math.max(0, p.lunge - dt * 5);
    p.kick = Math.max(0, p.kick - dt * 6);
    p.spin = Math.max(0, p.spin - dt);
    p.charge = Math.max(0, p.charge - dt);
    G.cam.x += (p.x + p.vx * 0.3 - G.cam.x) * Math.min(1, dt * 4);
    G.cam.y += (p.y + p.vy * 0.3 - G.cam.y) * Math.min(1, dt * 4);
    if (G.stat.regen)
      p.hp = Math.min(p.maxHp, p.hp + p.maxHp * G.stat.regen * dt * (ms('regen', 15) && p.hp < p.maxHp * SK.ms.lowAt ? SK.ms.lowRegen : 1));
    G.wf = 1;
    G.solids = NONE;
    if (SKYV()) skyMs(dt);
    skySpawn(dt);
    skyWind(dt);
    skyTerr(dt);
    skyShooters(dt);
    if (!K.hero) {
      skyBreath(dt);
      updateSkills(dt);
    }
    if (HF) heroStep(dt);
    updateShots(dt);
    updateEnemies(dt);
    skyUlt(dt);
    updateFx(dt);
    updateGems(dt);
    if (K.hero) K.gauge = K.hero.g0;
    else
      K.gauge = Math.min(
        100,
        K.gauge + ((G.kills - k0) * SK.gaugeKill + SK.gaugeSec * dt * (ms('haste', 5) ? SK.ms.gaugeK : 1)) * (SKYV() ? G.stat.ultG || 1 : 1)
      );
    /* v37(06c) 여의주 공명 */ K.minHp = Math.min(K.minHp, p.hp / p.maxHp);
    if (dbg.bot && (K.gauge >= 100 || (HF && K.pip >= HF.C.need)) && !K.ult && !K.hero && skyOnScreen().length >= 30) skyUseUlt(); // 봇: 적이 많을 때 필살
    if (!K.pillar && K.t >= SK.pillarAt) {
      const a = rand(TAU),
        d = Math.hypot(VW, VH) * 0.85;
      K.pillar = { x: p.x + Math.cos(a) * d, y: p.y + Math.sin(a) * d, r: 420 };
      G.banner = { text: '요괴 기운 기둥이 솟았다! 화살표를 따라가면 큰 요괴와 마주친다', t: 3.4, warn: true };
      sfx('boss');
    }
    if (K.pillar && Math.hypot(K.pillar.x - p.x, K.pillar.y - p.y) < K.pillar.r + 260) skyEncounter(false);
    else if (K.t >= SK.forceAt) skyEncounter(true);
    else if (K.t >= SK.warnAt && !K.warned) {
      K.warned = true;
      G.banner = { text: '요괴 기운이 용을 끌어당긴다…', t: 2.4, warn: true };
    }
    G.shake = Math.max(0, G.shake - dt);
    G.flash = Math.max(0, G.flash - dt);
    if (G.banner) {
      G.banner.t -= dt;
      if (G.banner.t <= 0) G.banner = null;
    }
    if (G.over) {
      if (dbg.bot) {
        K.dead = K.t;
        state = 'skyboss';
        return;
      }
      return skyResult('sky');
    }
    if (K.hero || K.heroHold > 0) return; /* v48: 화신 중에 오른 레벨의 카드 화면은 끝나고 0.5초 뒤 */
    if (K.swap === 1 && !K.enc) {
      K.swap = 2;
      if (dbg.bot) skyBotSwap();
      else {
        openSwap(1);
        return;
      }
    } /* v37d(06f): 5칸 꽉 찬 이어 옴 = 한 판에 한 번 강화 바꾸기 */
    if (G.pendingLv > 0 && !K.enc) {
      K.picks = (K.picks || 0) + 1;
      if (dbg.bot) {
        const c = upgradeChoices();
        let k = SKYV() ? skyBotPick(c) : c.length ? c[0] : '_meat';
        if (need72(k)) {
          const E = el72Keys();
          if (Math.min(...E.map(lvOf)) > 1) k = c.find((x) => !need72(x)) || k; // v72: 속성 칸이 찼고 다 2단계 넘으면 새 속성 기술을 안 받음
          if (need72(k)) comboDrop(E.sort((a, b) => lvOf(a) - lvOf(b))[0], k);
        }
        applyUpgrade(k);
        G.pendingLv--;
        G.chest = false;
      } else openLevelUp();
    }
  }

  function skyWorld(left, top) {
    const p = G.p;
    skyDrawBack(left, top);
    PFM('ground');
    heroFx('under');
    heroFx('main');
    skyUltFx('under');
    skyUltFx('main'); /* v39 F: 필살 큰 면은 적·적 예고 아래 */
    for (const z of G.zones) {
      const k = 1 - z.t / z.d;
      ctx.fillStyle = 'rgba(230,40,40,0.16)';
      ctx.beginPath();
      ctx.ellipse(z.x, z.y, z.r, z.r * 0.8, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = 'rgba(230,40,40,0.3)';
      ctx.beginPath();
      ctx.ellipse(z.x, z.y, z.r * k, z.r * 0.8 * k, 0, 0, TAU);
      ctx.fill();
    }
    G.VS = 1;
    EFA = effA();
    for (const f of G.fx)
      if (f.k === 'whirl' && f.p1 && ON61 && A.p1wet && A.p1big) {
        P72 = true;
        drawWhirl61(f);
        P72 = false;
      } else if (f.k === 'whirl' && f.p1) fxd('f3', 0, anim(9), f.x, f.y, f.r * 2.3, 0, Math.min(1, f.t * 2) * 0.92 * LQ(f.t, 0.55), 0.5, 0.5, 0.8);
      else if (f.k === 'whirl') {
        if (f.ink && SKC && SKC.inkPool(f)) continue;
        const fa = Math.min(1, f.t * 2);
        if (f.ink) {
          blob(f.x, f.y, f.r * 1.5, f.r * 1.25, '#2a2034', 0.42 * fa * LQ(f.t, 0.55));
          blob(f.x, f.y, f.r * 0.9, f.r * 0.75, 'rgba(110,70,170,1)', 0.22 * fa * LQ(f.t, 0.55));
          FXINK = 1;
        }
        fxd('f3', 0, anim(9), f.x, f.y, f.r * 2.3, 0, fa * 0.92 * LQ(f.t, 0.55), 0.5, 0.5, 0.8);
        FXINK = 0;
      } // v37 먹 늪: 먹 웅덩이 + 먹색 소용돌이
    if (SKC) SKC.draw('under'); /* v53 */
    if (G.fieldR2) {
      const r0 = G.fieldR;
      G.fieldR = G.fieldR2;
      P72 = true;
      if (p1ink() && A.p1elec) drawField60(p);
      else drawField(p, 1, 0.13);
      P72 = false;
      G.fieldR = r0;
    } /* v72 속성 기술 전기장(1부 그림, 뇌운 전기장보다 안쪽) */
    if (G.fieldR && !(S54.fieldOn && S54.fieldOn() && SKC)) drawField(p, 1.4, 0.18); /* v37 뇌운 전기장(하늘 판에서도 그림) · v44b 번개 갈래 */
    const list = G.enemies.filter(
      (e) => e.x > left - e.size && e.x < left + VW + e.size && e.y > top - e.size * 1.3 && e.y < top + VH + e.size
    );
    list.sort((a, b) => a.y - b.y);
    const crowd = list.length > 140,
      fr2 = Math.pow(Math.min(VW, VH) * 0.42, 2);
    for (const e of list) {
      if (crowd && !e.elite && dist2(e.x, e.y, p.x, p.y) > fr2) {
        ctx.globalAlpha = 0.72;
        drawEnemy(e);
        ctx.globalAlpha = 1;
      } else drawEnemy(e);
    }
    if (SKYV() && lvOf('elem') >= 5) {
      ctx.strokeStyle = ELC[skyForm(G.sky.id)] || '#ff7a3c';
      ctx.lineWidth = 3 * G.S;
      for (const e of list)
        if (e.mark > G.t && !e.dead) {
          ctx.beginPath();
          ctx.arc(e.x, e.y - e.size * 0.3, e.size * 0.42, 0, TAU);
          ctx.stroke();
        }
    }
    /* v37(06c) 속성 표식 */ PFM('enemies·tall');
    skyUltFx('fx');
    heroFx('fx');
    drawGems(left, top);
    PFM('gems');
    drawCoinFx();
    G.VS = 1;
    EFA = effA();
    drawEffects();
    if (SKC) SKC.draw('fx');
    EFA = 1;
    PFM('effects');
    drawInkHits();
    PFM('inkhits');
    if (G.sky) {
      skyDrawDragon();
      if (G.p.shield > 0) {
        const [hx, hy] = skyHitPt();
        ctx.strokeStyle = 'rgba(120,200,255,0.75)';
        ctx.lineWidth = 5 * G.S;
        ctx.beginPath();
        ctx.arc(hx, hy, SKYLEN * 0.13, 0, TAU);
        ctx.stroke();
      }
    }
    /* v37(05b) 단단한 비늘 15 방패 */ PFM('player');
    skyDrawFront(left, top);
    heroFx('top');
    drawDanger();
    EFA = 1;
    ctx.restore();
  }

  // ---------- 입력 ----------
  addEventListener('keydown', (e) => {
    if (state === 'shoot') return; // v21: 2부 중에는 1부 키 입력을 받지 않음 (2부가 따로 받음)
    keys[e.code] = true;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if ((e.code === 'Space' || e.code === 'Enter') && state === 'play' && G && G.dice)
      diceNext(); /* v42 L: PC 는 스페이스·엔터로 주사위 넘김 */
    else if (e.code === 'Space' && state === 'play' && G && G.sky) skyUseUlt();
    if (state === 'levelup' && /^(Digit|Numpad)[1-3]$/.test(e.code)) chooseUpgrade(+e.code.slice(-1) - 1);
    if (e.code === 'Escape' || e.code === 'KeyP') togglePause();
    if (state === 'home' && e.code === 'Enter') goStart();
  });
  addEventListener('keyup', (e) => {
    keys[e.code] = false;
  });
  addEventListener('blur', () => {
    for (const k in keys) keys[k] = false;
    joy.on = false;
    if (state === 'play') togglePause();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      for (const k in keys) keys[k] = false;
      joy.on = false;
      if (state === 'play') togglePause();
    }
  }); // v25: 탭이 숨겨져도 멈춤
  // v25: 뒤로 가기 — 판 중이면 멈춤, 창이 열려 있으면 닫고 홈, 홈에서는 한 번 더 눌러야 나감
  history.pushState({ dr: 1 }, '');
  let backAt = 0;
  addEventListener('popstate', () => {
    if (heldOn()) {
      closeHeld();
      history.pushState({ dr: 1 }, '');
      return;
    }
    if (state === 'play') {
      togglePause();
      history.pushState({ dr: 1 }, '');
      return;
    }
    if (state === 'pause' || state === 'levelup' || state === 'revive' || state === 'shoot' || state === 'loading') {
      /* 2부는 2부가 따로 처리 */ history.pushState({ dr: 1 }, '');
      return;
    }
    const open = LAYERS.find((l) => l !== 'home' && $(l).classList.contains('on'));
    if (open && open !== 'over') {
      hide(open);
      showHome();
      history.pushState({ dr: 1 }, '');
      return;
    }
    if (state === 'over') {
      showHome();
      history.pushState({ dr: 1 }, '');
      return;
    }
    if (Date.now() - backAt < 2000) {
      history.back();
      return;
    }
    backAt = Date.now();
    toast('한 번 더 누르면 게임을 나가요');
    history.pushState({ dr: 1 }, '');
  });
  cv.addEventListener('pointerdown', (e) => {
    if (state !== 'play') return;
    if (G && G.dice) {
      e.preventDefault();
      diceNext();
      return;
    }
    /* v40 R: 주사위 건너뛰기 */ const [px, py] = toApp(e);
    tapS = !joy.on && inHbox(px, py) ? { id: e.pointerId, t: e.timeStamp } : null;
    /* v52c */ joy.on = true;
    joy.id = e.pointerId;
    joy.ox = joy.x = px;
    joy.oy = joy.y = py;
    try {
      cv.setPointerCapture(e.pointerId);
    } catch (err) {
      /* 무시 */
    }
  });
  cv.addEventListener('pointermove', (e) => {
    if (joy.on && e.pointerId === joy.id) {
      const [mx, my] = toApp(e);
      if (tapS) {
        if (Math.hypot(mx - joy.ox, my - joy.oy) <= 10) return;
        tapS = null;
      }
      /* v52c: 칩 위에서 10px 넘게 끌면 이동 */ joy.x = mx;
      joy.y = my;
    }
  });
  const joyEnd = (e) => {
    if (e.pointerId === joy.id) joy.on = false;
  };
  cv.addEventListener('pointerup', (e) => {
    const s = tapS;
    joyEnd(e);
    if (!s || e.pointerId !== s.id) return;
    tapS = null;
    if (e.timeStamp - s.t <= 500 && inHbox(...toApp(e))) openHeldPlay();
  });
  cv.addEventListener('pointercancel', (e) => {
    tapS = null;
    joyEnd(e);
  });
  addEventListener('contextmenu', (e) => e.preventDefault());
  addEventListener('resize', resize);
  addEventListener('resize', () => {
    if (G && G.sky && $('skyUlt') && $('skyUlt').style.display === 'block') skyBtn(true);
  });
  $('story').addEventListener('click', hideStory);
  $('btnStart').addEventListener('click', goStart);
  $('btnRetry').addEventListener('click', () =>
    G && G.sky
      ? skyStartHome(G.sky.id, G.skyNext)
      : G && G.endless && G.endless.done && G.endless.pk && state === 'over'
        ? endlessAscend()
        : goStart()
  );
  $('btnHome').addEventListener('click', showHome); // v34: 하늘 길 결과 → 같은 용으로 다음 구간(이겼을 때) 또는 그 구간 다시 (v34b: '처음으로' 연결이 이 주석 뒤에 붙어 꺼져 있던 것을 앞으로 옮김)
  $('btnQuit').addEventListener('click', () => {
    const b = $('btnQuit');
    if (!b.classList.contains('ask')) {
      b.classList.add('ask');
      b.textContent = '정말 그만할까요? 한 번 더 누르면 끝나요';
      clearTimeout(b.h);
      b.h = setTimeout(() => {
        b.classList.remove('ask');
        b.textContent = '그만하기';
      }, 3000);
      return;
    }
    b.classList.remove('ask');
    b.textContent = '그만하기';
    hide('pause');
    G.revived = true;
    finishRun();
  });
  /* v25: 한 번 더 눌러야 끝남 */ $('btnResume').addEventListener('click', togglePause);
  $('btnPauseX').addEventListener('click', togglePause);
  $('btnPause').addEventListener('click', togglePause);
  $('btnSound').addEventListener('click', () => {
    muted = !muted;
    $('btnSound').style.opacity = muted ? 0.45 : 1;
    save().sound = !muted;
    Store.save();
  }); // v25: 소리 끔을 저장
  $('btnFx').addEventListener('click', () => {
    save().fxLow = !save().fxLow;
    Store.save();
    fxBtnText();
  });
  $('btnHelp').addEventListener('click', () => {
    save().noHelp = !save().noHelp;
    Store.save();
    helpBtnText();
  });
  $('btnMigOk').addEventListener('click', () => hide('mig'));
  $('btnMigShop').addEventListener('click', () => {
    hide('mig');
    openShop();
  });
  $('btnTrial').addEventListener('click', trialToggle);
  $('btnShop').addEventListener('click', openShop);
  $('btnStore').addEventListener('click', openStore);
  $('btnShoot').addEventListener('click', () => skyPickOpen());
  $('btnLore').addEventListener('click', () => openLore('home'));
  $('btnPauseLore').addEventListener('click', () => openLore('pause'));
  $('btnPauseHeld').addEventListener('click', () => openHeld('pause'));
  $('btnHeldX').addEventListener('click', closeHeld);
  $('btnHeldClose').addEventListener('click', closeHeld);
  $('btnLoreClose').addEventListener('click', closeLore);
  $('btnLoreX').addEventListener('click', closeLore);
  $('btnMission').addEventListener('click', openMission);
  $('btnDex').addEventListener('click', openDex);
  $('btnOrb').addEventListener('click', openOrb);
  $('btnAscShoot').addEventListener('click', () => {
    hide('ascend');
    skyPickOpen();
  });
  $('btnAscOk').addEventListener('click', () => {
    hide('ascend');
    openOrb();
  });
  document.querySelectorAll('[data-close]').forEach((b) =>
    b.addEventListener('click', () => {
      hide(b.dataset.close);
      showHome();
    })
  );
  $('btnSwapSkip').addEventListener('click', () => {
    if (state === 'levelup' && G.swap) swapApply(null, null);
  });
  $('btnReroll').addEventListener('click', () => {
    if (state === 'levelup' && G.cswap) return comboSwapBack();
    if (state === 'levelup' && G.swap) return openSwap(1);
    if (state === 'levelup' && G.rerolls > 0) {
      G.rerolls--;
      openLevelUp(false);
    }
  });
  $('btnRevive').addEventListener('click', async () => {
    const ok = await Ads.showRewarded('부활');
    hide('revive');
    if (ok) {
      G.revived = true;
      G.over = false;
      G.p.hp = G.p.maxHp * 0.6;
      G.p.inv = 3;
      for (const e of G.enemies)
        if (!e.boss && dist2(e.x, e.y, G.p.x, G.p.y) < Math.pow(380 * G.S, 2)) hurtEnemy(e, 99999, G.p.x, G.p.y, 0);
      G.fx.push({ k: 'ring', x: G.p.x, y: G.p.y, t: 0.6, d: 0.6, s: 380 * G.S });
      G.eshots.length = 0;
      state = 'play';
      last = performance.now();
    } else {
      G.revived = true;
      finishRun();
    }
  });
  $('btnGiveUp').addEventListener('click', () => {
    G.revived = true;
    finishRun();
  });
  {
    const eb = $('btnEndFin');
    if (eb)
      eb.addEventListener('click', () => {
        if (!G || !G.endless || G.endless.done) return;
        hide('pause');
        G.revived = true;
        finishRun();
      });
  } /* X1 */
  $('btnDouble').addEventListener('click', async () => {
    $('btnDouble').disabled = true;
    const ok = await Ads.showRewarded('엽전 2배');
    if (ok) {
      save().gold += G.runGold;
      Store.save();
      $('goldLine').textContent = `엽전 +${(G.runGold * 2 + (G.jinGold || 0)).toLocaleString()} (광고 2배)`;
      toast('엽전을 두 배로 받았어요');
      $('btnDouble').style.display = 'none';
      upNextLine(G.runGold, false);
    } else $('btnDouble').disabled = false;
  });

  // ---------- 반복 ----------
  function loop(now) {
    requestAnimationFrame(loop);
    const raw = now - last,
      dt = clamp(raw / 1000, 0, 0.05);
    last = now;
    if (state === 'shoot') return; // v21: 2부가 떠 있는 동안 1부는 갱신·그리기 모두 쉼
    FRDT = dt;
    LOWA = LOWFX ? Math.max(0, LOWA - dt / 0.6) : Math.min(1, LOWA + dt / 0.6);
    if (state === 'play' && !dbg.fast && raw < 250 && G && G.t > 4 && G.t - (G.evoAt || 0) > 3 && !G.evo) {
      frameMs += (raw - frameMs) * 0.05;
      /* v27b: 첫 4초·성장 직후 3초는 세지 않음 */ if (frameMs > 23) slowT += raw / 1000;
      else slowT = Math.max(0, slowT - raw / 500);
      if (slowT > 1.5) {
        slowT = 0;
        frameMs = 16;
        if (!LOWFX && !dbg.hiFX) LOWFX = true;
        else if (QS > 0.56) {
          QS = Math.max(0.55, QS * 0.85);
          resize();
        }
      }
    }
    if (state === 'play' && !dbg.freeze) {
      const n = dbg.fast ? 20 : 1,
        t0 = dbg.prof ? performance.now() : 0;
      for (let i = 0; i < n && state === 'play'; i++) update(dbg.fast ? 1 / 30 : dt);
      if (dbg.prof) PROF.update = (PROF.update || 0) + performance.now() - t0;
    }
    if (G && state !== 'home' && state !== 'loading') {
      try {
        render();
      } catch (err) {
        console.error(err);
      } finally {
        for (let i = 0; i < 64; i++) ctx.restore();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'source-over';
        ctx.filter = 'none';
        FXINK = 0; /* v50: 무지개 효과를 그리다 오류가 나도 필터가 남지 않게 */
      }
    }
  }
  // v25: 디버그 손잡이는 주소에 ?dbg 가 있을 때만 (출시 판에서는 꺼짐)
  const DEBUG = /[?&]dbg(=|&|$)/.test(location.search);
  (DEBUG ? window : {}).__dbg = {
    b71: { in71, PAT71, ph71, BP71: () => BP71() }, // v71b 검사용
    PROF,
    skyNeed,
    get SKYHK() {
      return SKYHK;
    },
    addXp,
    mouth,
    p1Circ,
    skyHitPt,
    skyBodyC,
    SP_R,
    get WH() {
      return [W, H];
    },
    get G() {
      return G;
    },
    get state() {
      return state;
    },
    dbg,
    openShoot,
    closeShoot,
    start: startGame,
    Store,
    step60(n = 1) {
      for (let i = 0; i < n && state === 'play'; i++) update(1 / 60);
    },
    pscr() {
      const z = zoomBase * G.zoomRel;
      return [(G.p.x - G.cam.x) * z + W / 2, (G.p.y - G.cam.y) * z + H / 2, z * G.S];
    },
    get AN() {
      return { mode: 'anim', on: animOn(), an: G.p.an, key: anKey(G.p.stage) };
    },
    get IMG() {
      return A;
    },
    pts() {
      const z = zoomBase * G.zoomRel,
        sc = (x, y) => [(x - G.cam.x) * z + W / 2, (y - G.cam.y) * z + H / 2],
        a = anchors(),
        m = mouth();
      return [sc(m[0], m[1]), sc(a.hx, a.hy), sc(a.tx, a.ty)];
    } /* v30 시험: 16ms 한 걸음, 주인공 화면 자리 */,
    sim(sec) {
      const n = Math.round(sec * 30);
      for (let i = 0; i < n && state === 'play'; i++) update(1 / 30);
      const w = elWeights();
      return {
        ki: G.ki,
        xp: Math.round(G.xpTot || 0),
        t: Math.round(G.t),
        year: Math.floor(G.won && !G.endless ? 1000 : G.year),
        eT0: G.endless ? Math.round(G.endless.t0) : 0,
        skip: G.skip,
        won: G.won,
        luck: G.luck,
        lv: G.p.lv,
        stage: G.p.stage,
        form: G.p.form,
        hp: Math.round(G.p.hp),
        kills: G.kills,
        en: G.enemies.length,
        state,
        w: `${w.fire}/${w.water}/${w.elec}`,
        hurt: +(G.hurtN || 0).toFixed(2),
        minHp: +(G.minHp ?? 1).toFixed(2),
        sk: Object.assign({}, G.skills),
        evoN: G.evoN,
        hid: HID ? HID.list() : []
      };
    },
    renderNow() {
      render();
    } /* v39 B 시험: 그림만 한 번 (갱신 없음) */,
    bench(n = 60) {
      const t0 = performance.now();
      for (let i = 0; i < n; i++) {
        update(1 / 60);
        render();
      }
      return +((performance.now() - t0) / n).toFixed(2);
    },
    overview(k) {
      G.zoomRel = D.STAGES[G.p.stage].zoom * k;
      VW = W / (zoomBase * G.zoomRel);
      VH = H / (zoomBase * G.zoomRel);
      render();
    },
    grant,
    openOrb,
    setLow(v) {
      LOWFX = !!v;
    },
    findDeco(sheet, idx, R) {
      const st = G.p.stage,
        C = D.DECOR[st].cell,
        n = Math.ceil(R / C);
      for (let r = 0; r <= n; r++)
        for (let gy = -r; gy <= r; gy++)
          for (let gx = -r; gx <= r; gx++) {
            if (Math.max(Math.abs(gx), Math.abs(gy)) !== r) continue;
            for (const o of decoMake(st, gx, gy, st)) if ((o.sheet || D.DECOR[st].sheet) === sheet && o.idx === idx) return [o.x, o.y];
          }
      return null;
    } /* v28 시험: 드문 장식 찾기 */,
    decoScan(R) {
      const st = G.p.stage,
        C = D.DECOR[st].cell,
        n = Math.ceil(R / C),
        out = {};
      for (let gy = -n; gy <= n; gy++)
        for (let gx = -n; gx <= n; gx++)
          for (const o of decoMake(st, gx, gy, st)) {
            const k = (o.sheet || '') + ':' + o.idx + (o.solid ? 's' : '');
            out[k] = (out[k] || 0) + 1;
          }
      return out;
    },
    setEsc(v) {
      ESC = v;
    },
    get LOWFX() {
      return LOWFX;
    },
    riftSeed,
    riftRoll,
    diceNext,
    draw: () => render(),
    ink: (x, y, el, big) => {
      inkLast = 0;
      inkHit(x, y, el, big);
    },
    inkAge(a) {
      const now = performance.now();
      dbg.inkNow = a < 0 ? 0 : now;
      for (const h of INKHITS) h.t0 = now - a * 1000;
    },
    get INKHITS() {
      return INKHITS;
    },
    get SNAP() {
      return SNAP;
    },
    spawnAround(n, R) {
      const p = G.p;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU,
          r = R * G.S * rand(0.7, 1.3);
        spawnEnemy(pick(byTier[p.stage]), p.x + Math.cos(a) * r, p.y + Math.sin(a) * r);
      }
    },
    setYear(y) {
      G.skip = y - G.t;
      G.year = y;
    },
    marks: () => G.marks,
    gotoMark(i) {
      const m = G.marks[i];
      G.p.x = m.x;
      G.p.y = m.y + m.s * 0.2;
    },
    choices: () => upgradeChoices(),
    el72: { need: (k) => need72(k), keys: () => el72Keys(), list: () => el72List(), N: () => el72N(), on: () => !!EL72(), choose: (i) => chooseUpgrade(i) } /* v72 검사용 */,
    pick: (k) => applyUpgrade(k),
    lvUp: (c) => {
      G.choice = c;
      G.pendingLv = Math.max(1, G.pendingLv);
      openLevelUp(true);
    } /* v37 캡처용: 정한 카드로 레벨업 화면 */,
    setStage(st, form) {
      const p = G.p;
      G.needMarks = true;
      p.stage = st;
      p.form = st ? form || 'fire' : 'none';
      const t = D.STAGES[st];
      G.S = t.S;
      G.zoomRel = t.zoom;
      G.evoAt = G.t;
      recalc();
    },
    setSkills(o) {
      G.skills = Object.assign({}, o);
      recalc();
    },
    recalc: () => recalc(),
    grow: { list: growList, now: studyNow, migrate: migrate65, shut: gateShut, full: cardFull, tip: growTip, tips: tipLines },
    goStart: () => goStart(),
    view: () => ({ W, H, DPR, BOXK, BOXED, zoomBase, VW, VH, worldW: G ? VW : 0, worldH: G ? VH : 0 }),
    give(k, n = 1) {
      for (let i = 0; i < n; i++) if (lvOf(k) < D.SKILLS[k].max) G.skills[k] = lvOf(k) + 1;
      recalc();
    },
    finish: () => {
      G.revived = true;
      finishRun();
    },
    dropGem: (x, y, v, tier) => dropGem(x, y, v, tier || 0),
    sky: {
      set len(v) {
        SKYLEN = v;
      },
      get len() {
        return SKYLEN;
      },
      start: (id, si) => skyStartHome(id, si),
      enemy: (k, x, y) => skyEnemy(k || Object.keys(SK.EN)[0], x, y),
      SK /* v35 시험: 적 하나 두기 */,
      cont: (id, si, lv = 42) => {
        initAudio();
        newGame();
        G.charm = {};
        const p = G.p;
        p.stage = 4;
        G.S = D.STAGES[4].S;
        G.zoomRel = D.STAGES[4].zoom;
        G.evoAt = 0;
        G.year = D.WIN_YEAR; // 시험용: 1000년 이어하기 흉내(1부 빌드 Lv lv, 봇처럼 카드 고름) → 하늘 판
        while (p.lv < lv) {
          p.lv++;
          const c = upgradeChoices();
          applyUpgrade(c.length ? c[0] : '_meat');
        }
        p.xp = 0;
        p.need = D.XP_NEED(p.lv);
        recalc();
        p.hp = p.maxHp;
        LAYERS.forEach(hide);
        state = 'play';
        last = performance.now();
        skyLoadArt(id);
        skyBegin(id, true, false, si);
      },
      pick: () => skyPickOpen(),
      open: () => skyOpen(),
      ult: () => skyUseUlt(),
      get K() {
        return G && G.sky;
      },
      settle: () => skySettle(),
      swap: () => openSwap(1),
      enc: () => skyEncounter(false),
      result: (k) => skyResult(k),
      done: (w, s) => skyBossDone(w, s),
      toBoss: () => skyToBoss(),
      ascend: () => skyAscend(),
      get on() {
        return true;
      },
      get laps() {
        return G && G.sky ? G.sky.laps || 0 : 0;
      },
      get lap() {
        return G && G.sky ? (G.sky.laps || 0) + 1 : 0;
      },
      get tot() {
        return G && G.sky ? G.sky.tot || null : null;
      },
      get endless2() {
        return ENDL2;
      }
    }
  };

  resize();
  Store.load();
  const MIG = migrate65(); // v65
  Store.onSync(() => {
    // 탭 사이: 다른 탭이 쓴 기록을 다시 읽었을 때. 홈이면 다시 그림, 다른 창이 떠 있으면 엽전 글만
    if (state !== 'home' || Store.held) return;
    if (LAYERS.some((id) => id !== 'home' && $(id).classList.contains('on'))) $('goldTag').textContent = `엽전 ${save().gold.toLocaleString()}`;
    else showHome();
  });
  Store.cloudStart(() => { if (state === 'home' && !Store.held) showHome(); }); // 01c 계정 저장: 늦게 온 더 새 기록은 홈에서 바꿔 끼움(window.claude 없으면 아무것도 안 함)
  muted = save().sound === false;
  $('btnSound').style.opacity = muted ? 0.45 : 1; // v25: 저장된 소리 끔
  function boot() {
    $('btnLoadRetry').style.display = 'none';
    $('ldText').textContent = '그림을 받는 중…';
    loadImages()
      .then(() => {
        for (const [k, v] of Object.entries({
          fire: '255,140,50',
          water: '90,180,255',
          elec: '255,230,90',
          wind: '120,235,200',
          white: '255,255,255',
          gold: '255,215,120',
          none: '255,255,255',
          shade: '0,15,25'
        }))
          GLOW[k] = makeGlow(v);
        CLOUD = makeCloud();
        groundPat = ctx.createPattern(F73 ? paper73(A.ground) : A.ground, 'repeat'); // v73: 종이 한 번 구움
        $('home').style.backgroundImage = `url('assets/${HOME_BG}')`;
        $('loading').style.display = 'none';
        showHome();
        showMig(MIG);
        requestAnimationFrame(loop);
      })
      .catch((err) => {
        console.warn('그림 받기 실패', err.message);
        $('ldText').textContent = '그림을 다 받지 못했어요. 인터넷 연결을 확인하고 다시 시도해 주세요.';
        $('btnLoadRetry').style.display = '';
      });
  }
  $('btnLoadRetry').addEventListener('click', boot);
  document.body.classList.toggle('noAds', !D.ADS.show);
  boot();
})();
