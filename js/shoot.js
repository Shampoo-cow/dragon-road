// 「용이 되는 길」 2부 '요괴 퇴치' 세로 비행 슈팅 시제품 (2026-12-06)
// 따로 서는 페이지(shoot.html). 1부 파일(index.html, game.js, core.js, data.js)은 쓰지도 고치지도 않는다.
// 저장 키: dragon_road_shoot_proto_v1 (1부 저장 dragon_road_save_v3 는 읽지도 쓰지도 않음)
// 그리는 순서(아트방향서 D-2): 배경 → 적 → 내 탄·효과·먹 강조 → 용 → 적탄 → 판정점 → HUD
// 끼워 넣는 모듈 (2026-12-06 합본 준비): window.Shoot.mount(container, opts) / Shoot.unmount()
//  - 화면 틀(HTML·CSS)도 이 파일이 container 안에 만든다. id·클래스는 모두 sh- 로 시작, CSS는 .sh-root 아래로만.
//  - 바깥에 내놓는 이름: window.Shoot (+ 붙어 있는 동안만 시험용 window.__shoot). 1부의 G·Store·DATA 등과 겹치지 않음.
//  - opts (모두 선택, 없으면 단독 모드 = shoot.html):
//      dragons: { fire: 별수, water: …, blue: … }  별 0 = 아직 없음(잠김). 없으면 여섯 용 모두
//      save:    { load() → 객체|null, save(객체) }   없으면 localStorage 'dragon_road_shoot_proto_v1'
//      gold:    { get() → 수, add(수, 까닭), spend(수) → true/false }  있을 때만 골드 벌이·용 강화가 켜짐
//      onExit:  () => {}   있으면 고르기 화면에 '홈으로'
//      font:    CSS font-family 문자열,  base: 그림 경로 앞에 붙일 글자(기본 ''),  fxLow: 효과 줄이기
(() => {
  'use strict';
  const CSS = (B, F) => `
  .sh-root { --ink:#1f1a15; --paper:#efe4cc; --paper2:#f6eedb; --seal:#b8322a; --dim:rgba(31,26,21,.55);
    position:relative; overflow:hidden; background:#2a2520; color:var(--ink); font-family:${F}; user-select:none; -webkit-user-select:none; touch-action:none; word-break:keep-all; overflow-wrap:break-word; }   /* v25: 한국어 낱말 중간 줄바꿈 없앰 */
  .sh-root, .sh-root * { box-sizing:border-box; -webkit-tap-highlight-color:transparent; }
  .sh-root button { font-family:inherit; }
  .sh-root .sh-uptabs { display:flex; gap:4px; justify-content:center; margin:0 0 8px; flex-wrap:wrap; }
  .sh-root .sh-uptab { font:inherit; font-size:13px; padding:4px 8px; background:#fbf6ea; border:1.6px solid var(--ink); color:var(--ink); cursor:pointer; min-height:var(--tapMin, 0px); min-width:var(--tapMin, 0px); }   /* v25: 용 탭도 화면 44px 이상 (전 38×26) */
  .sh-root .sh-uptab.sel { background:var(--ink); color:var(--paper2); }
  .sh-root .sh-uplist { display:grid; gap:7px; text-align:left; }
  .sh-root .sh-upit { display:grid; grid-template-columns:42px 1fr auto; gap:8px; align-items:center; background:rgba(250,245,234,.92); border:1.4px solid rgba(35,30,26,.8); border-radius:6px; padding:7px 8px; }
  .sh-root .sh-upic { width:42px; height:42px; border:1.4px solid var(--ink); border-radius:50%; display:flex; align-items:center; justify-content:center; font-size:22px; background:#f6eedb; }
  .sh-root .sh-upimg { width:48px; height:48px; border:none; border-radius:9px; background:url(${B}assets/shoot/up_icons.webp) 0 0 / 400% 200% no-repeat; }
  .sh-root .sh-upit .t { font-size:16px; } .sh-root .sh-upit .d { font-size:12px; color:#5c524a; line-height:1.35; }
  .sh-root .sh-upbuy { font:inherit; font-size:14px; padding:7px 8px; background:rgba(246,238,220,.96); border:1.6px solid rgba(35,30,26,.85); border-radius:6px; color:#2b2622; cursor:pointer; white-space:nowrap; min-height:var(--tapMin, 0px); }
  .sh-root .sh-upbuy[disabled] { opacity:.5; cursor:default; }
  .sh-root .sh-gold { font-size:12px; margin:-6px 0 6px; color:#6a4a10; }
  .sh-root .sh-reward { font-size:15px; color:#6a4a10; font-weight:700; margin:4px 0; }
  .sh-root #sh-cv { position:absolute; inset:0; width:100%; height:100%; display:block; }
  .sh-root .sh-hit { position:absolute; left:calc(-1 * var(--hl, 0px) - var(--bw, 0px)); top:calc(-1 * var(--ht, 0px) - var(--bw, 0px)); right:calc(-1 * var(--hr, 0px) - var(--bw, 0px)); bottom:calc(-1 * var(--hb, 0px) - var(--bw, 0px)); border-radius:inherit; z-index:3; }
  .sh-root #sh-spBtn { --bw:3px; } .sh-root #sh-pauseBtn { --bw:2px; }
  .sh-root.sh-tight .sh-sheet { padding-top:10px; padding-bottom:10px; } .sh-root.sh-tight .sh-pick { margin:4px 0 8px; } .sh-root.sh-tight .sh-note { margin-top:6px; }   /* v23 a2: 작은 상자에서 44px 버튼 자리 마련 */   /* v23 a2: 누르는 영역 넓힘(투명) */
  .sh-root .sh-layer { position:absolute; display:none; flex-direction:column; align-items:center; justify-content:center; z-index:5; text-align:center; }
  .sh-root .sh-layer.on { display:flex; }
  .sh-root .sh-loadbar { height:10px; border:1.6px solid var(--ink); background:#fbf6ea; }   /* v25: 2부 그림 받기 진행 */
  .sh-root .sh-loadbar i { display:block; height:100%; width:0; background:var(--ink); transition:width .15s; }
  .sh-root #sh-loadLayer { background:#2a2520; }
  .sh-root .sh-sheet { background:var(--paper2); border:3px double var(--ink); padding:18px 16px; width:min(330px, 88%); box-shadow:0 0 0 6px rgba(239,228,204,.6); }
  .sh-root h1 { font-size:30px; margin:0 0 4px; letter-spacing:4px; font-weight:700; }
  .sh-root h2 { font-size:15px; margin:0 0 14px; font-weight:400; color:#5a4a3a; }
  .sh-root .sh-pick { display:grid; grid-template-columns:repeat(3,1fr); gap:6px; margin:6px 0 12px; }
  .sh-root .sh-card { border:2px solid var(--ink); background:#fbf6ea; padding:5px 3px 6px; cursor:pointer; font:inherit; color:inherit; }
  .sh-root .sh-card.locked { cursor:default; opacity:.62; border-style:dashed; }
  .sh-root .sh-card.locked canvas { filter:saturate(.55); }
  .sh-root .sh-card.sel { background:#e9dcbd; outline:3px solid var(--ink); outline-offset:-6px; }
  .sh-root .sh-card canvas { width:38px; height:79px; display:block; margin:0 auto 2px; }
  .sh-root .sh-card b { font-size:15px; display:block; }
  .sh-root .sh-card small { font-size:10px; line-height:1.3; display:block; color:#4a3c30; min-height:39px; }
  .sh-root .sh-card small .sh-sky { color:#7a2a1c; }
  .sh-root .sh-card i { font-style:normal; font-size:11px; color:var(--seal); }
  .sh-root .sh-stagepick { display:flex; gap:6px; margin:-4px 0 10px; }
  .sh-root .sh-stg { flex:1; font:inherit; font-size:13px; padding:6px 0; background:#fbf6ea; border:2px solid var(--ink); color:var(--ink); cursor:pointer; }
  .sh-root .sh-stg.sel { background:var(--ink); color:var(--paper2); }
  .sh-root .sh-go { font:inherit; font-size:20px; font-weight:700; letter-spacing:3px; background:var(--ink); color:var(--paper2); border:0; padding:11px 0; width:100%; cursor:pointer; min-height:var(--tapMin, 0px); }
  .sh-root .sh-go.sh-alt { background:transparent; color:var(--ink); border:2px solid var(--ink); margin-top:8px; font-size:16px; padding:8px 0; }
  .sh-root #sh-pauseLayer .sh-sheet { position:relative; } .sh-root #sh-pauseX { position:absolute; top:2px; right:2px; width:max(44px, var(--tapMin, 0px)); height:max(44px, var(--tapMin, 0px)); padding:0; border:0; background:none; color:var(--ink); font-size:24px; line-height:1; cursor:pointer; } .sh-root #sh-pauseX:active { opacity:.55; }   /* v44b: 멈춤 창 오른쪽 위 닫기 */
  .sh-root .sh-note { font-size:11px; color:#6a5a48; margin-top:10px; line-height:1.4; }
  .sh-root #sh-spBtn { position:absolute; z-index:4; display:none; border-radius:50%; border:3px solid var(--ink); background:var(--paper2);
    font:inherit; font-weight:700; color:var(--ink); padding:0; touch-action:none; }
  .sh-root #sh-spBtn.on { display:block; }
  .sh-root #sh-spBtn.under { opacity:.38; }
  .sh-root #sh-spBtn .sh-lab { position:relative; z-index:2; font-size:15px; line-height:1.1; }
  .sh-root #sh-spBtn .sh-fill { position:absolute; left:0; right:0; bottom:0; background:rgba(31,26,21,.22); border-radius:0 0 50% 50%; z-index:1; }
  .sh-root #sh-spBtn.ready { background:#fff8e6; box-shadow:0 0 0 3px var(--paper2), 0 0 0 5px var(--ink); }
  .sh-root #sh-spBtn.ready .sh-fill { background:transparent; }
  .sh-root #sh-pauseBtn { position:absolute; z-index:4; display:none; border:2px solid var(--ink); background:var(--paper2); padding:0; border-radius:4px; touch-action:none; }
  .sh-root #sh-pauseBtn.on { display:block; }
  .sh-root #sh-pauseBtn::before, .sh-root #sh-pauseBtn::after { content:''; position:absolute; top:28%; height:44%; width:16%; background:var(--ink); }
  .sh-root #sh-pauseBtn::before { left:28%; } #sh-pauseBtn::after { right:28%; }
  .sh-root #sh-endLayer { background:#efe4cc center/cover no-repeat; justify-content:flex-start; }
  .sh-root #sh-selLayer { background:url(${B}assets/shoot/select_screen_2x.jpg) center/cover no-repeat; }
  .sh-root #sh-selLayer .sh-sheet { background:rgba(246,238,219,.9); flex:none; }
  .sh-root #sh-selScroll { display:contents; } .sh-root #sh-selScroll.on { position:absolute; left:0; width:100%; padding:6px 0; display:flex; flex-direction:column; align-items:center; overflow-x:hidden; overflow-y:auto; overscroll-behavior:contain; touch-action:pan-y; scrollbar-width:none; }   /* v45b: 용 고르기 창이 화면보다 길면 끌어 내려 봄 (자리는 fitSelect) */
  .sh-root #sh-selScroll::-webkit-scrollbar { display:none; }
  .sh-root .sh-short .sh-sheet { padding-top:10px; padding-bottom:10px; } .sh-root .sh-short h2 { margin-bottom:6px; } .sh-root .sh-short .sh-card canvas { width:31px; height:64px; }   /* v45b: 작은 세로 폰에서 '출발' 버튼까지 첫 화면에 */
  .sh-root #sh-resLayer.fail { background:url(${B}assets/shoot/fail_rain_2x.jpg) center/cover no-repeat; }
  .sh-root #sh-resLayer.fail .sh-sheet { background:rgba(240,236,228,.88); }
  .sh-root #sh-endLayer .sh-endbox { margin-top:31%; width:78%; background:rgba(250,245,232,.82); border-top:2px solid var(--ink); border-bottom:2px solid var(--ink); padding:10px 8px 12px; }
  .sh-root #sh-endLayer h3 { font-size:24px; letter-spacing:5px; margin:2px 0 2px; }
  .sh-root #sh-endLayer .sh-sub { font-size:12px; color:#5a4a3a; margin-bottom:8px; line-height:1.45; }
  .sh-root #sh-endLayer table { width:100%; border-collapse:collapse; font-size:12px; margin:4px 0 6px; }
  .sh-root #sh-endLayer td { border-bottom:1px dotted rgba(31,26,21,.35); padding:2px 3px; }
  .sh-root #sh-endLayer td:first-child { text-align:left; } #sh-endLayer td:last-child { text-align:right; }
  .sh-root #sh-endLayer .sh-tot { font-size:14px; font-weight:700; margin:4px 0; }
  .sh-root .sh-res-big { font-size:42px; font-weight:700; letter-spacing:8px; margin:4px 0; }
  .sh-root .sh-res-row { font-size:15px; margin:3px 0; }
  .sh-root .sh-seal { display:inline-block; border:2px solid var(--seal); color:var(--seal); padding:2px 6px; font-size:13px; transform:rotate(-4deg); margin-top:4px; }
`;
  const HTML = `
<canvas id="sh-cv"></canvas>
<button id="sh-spBtn"><span class="sh-hit"></span><span class="sh-fill"></span><span class="sh-lab">필살</span></button>

<button id="sh-pauseBtn" aria-label="일시정지"><span class="sh-hit"></span></button>
<div class="sh-layer on" id="sh-loadLayer">
  <div class="sh-sheet">
    <div class="sh-title" style="font-size:26px">요괴 퇴치</div>
    <div class="sh-note" id="sh-loadMsg" style="margin:8px 0 10px">그림을 펼치는 중…</div>
    <div class="sh-loadbar"><i id="sh-loadFill"></i></div>
    <div class="sh-note" id="sh-loadNum" style="margin-top:6px">0 / 0</div>
    <div id="sh-loadFail" style="display:none; margin-top:12px">
      <button class="sh-go" id="sh-loadRetry">다시 시도</button>
      <button class="sh-go sh-alt" id="sh-loadHome" style="display:none">홈으로</button>
    </div>
  </div>
</div>
<div class="sh-layer" id="sh-pauseLayer" style="background:rgba(31,26,21,.35)">
  <div class="sh-sheet">
    <button id="sh-pauseX" aria-label="닫기">✕</button>
    <div class="sh-res-big" style="font-size:32px">멈춤</div>
    <div class="sh-note" style="margin:4px 0 12px">화면을 벗어나면 저절로 멈춥니다 · PC: Esc/P</div>
    <button class="sh-go" id="sh-resumeBtn">계속</button>
    <button class="sh-go sh-alt" id="sh-pHeldBtn" style="display:none">지닌 기술</button>
    <button class="sh-go sh-alt" id="sh-pRetryBtn">처음부터</button>
    <button class="sh-go sh-alt" id="sh-pBackBtn">용 고르기</button>
    <button class="sh-go sh-alt" id="sh-pHomeBtn" style="display:none">홈으로</button>
  </div>
</div>
<div class="sh-layer" id="sh-selLayer"><div id="sh-selScroll">
  <div class="sh-sheet">
    <h1>요괴 퇴치</h1>
    <h2>용이 되는 길 · 2부</h2>
    <div class="sh-pick" id="sh-pick"></div>
    <div class="sh-gold" id="sh-goldTag" style="display:none"></div>
    <button class="sh-go sh-alt" id="sh-upBtn" style="display:none;margin:-2px 0 10px">용 강화</button>
    <div class="sh-stagepick" id="sh-stagePick"></div>
    <button class="sh-go" id="sh-goBtn">출격</button>
    <button class="sh-go sh-alt" id="sh-exitBtn" style="display:none">홈으로</button>
    <div class="sh-note" id="sh-selNote">끌기: 화면 어디든 끌면 용이 따라 움직임 · 공격은 자동<br>PC: 방향키/WASD 이동 · Space 필살기</div>
  </div>
</div></div>
<div class="sh-layer" id="sh-upLayer" style="background:rgba(31,26,21,.35)">
  <div class="sh-sheet sh-upsheet">
    <h1 style="font-size:24px">용 강화</h1>
    <div class="sh-note" id="sh-upGold" style="margin:0 0 8px"></div>
    <div class="sh-uptabs" id="sh-upTabs"></div>
    <div class="sh-uplist" id="sh-upList"></div>
    <div class="sh-note" style="margin:6px 0 10px">강화는 그 용에만 · 첫 깸이 어려우면 강화로 조금 편해져요</div>
    <button class="sh-go" id="sh-upClose">닫기</button>
  </div>
</div>
<div class="sh-layer" id="sh-endLayer">
  <div class="sh-endbox">
    <h3>요괴 퇴치</h3>
    <div class="sh-sub" id="sh-endSub"></div>
    <table id="sh-endTable"></table>
    <div class="sh-tot" id="sh-endTot"></div>
    <div id="sh-endSeal"></div>
    <div class="sh-reward" id="sh-endGold"></div>
    <div style="height:8px"></div>
    <button class="sh-go" id="sh-endBtn">용 고르기</button>
    <button class="sh-go sh-alt" id="sh-endFin" style="display:none">여기서 마치기</button>
  </div>
</div>
<div class="sh-layer" id="sh-resLayer">
  <div class="sh-sheet">
    <div class="sh-res-big" id="sh-resTitle">깸</div>
    <div class="sh-res-row" id="sh-resScore"></div>
    <div class="sh-res-row" id="sh-resInfo"></div>
    <div class="sh-res-row" id="sh-resBest"></div>
    <div id="sh-resSeal"></div>
    <div class="sh-reward" id="sh-resGold"></div>
    <div style="height:12px"></div>
    <button class="sh-go" id="sh-againBtn">다시 하기</button>
    <button class="sh-go sh-alt" id="sh-backBtn">용 고르기</button>
  </div>
</div>
`;
  let live = null; // 붙어 있는 판 (한 번에 하나)

  function create(root, opts) {
    opts = opts || {};
    const OPTS = opts;
    let BOSS1 = opts.boss || null; // v31 하늘 길(시험): 보스만 판 { id, temp, si, orbs, pw, lives, gauge, line, hpK, onResult(이김, 요약) } — 없으면 지금 2부 그대로
    const B = opts.base || '',
      FONT = opts.font || "'Jua','Apple SD Gothic Neo','Malgun Gothic','Noto Sans KR',sans-serif"; // v25 a3: 단독판도 묶음 글꼴 Jua(assets/fonts/fonts.css) 먼저
    const OWN = opts.dragons || null,
      GOLD = opts.gold || null;
    let dead = false,
      raf = 0,
      ro = null;
    const offs = [];
    function on(t, ty, fn, o) {
      t.addEventListener(ty, fn, o);
      offs.push(() => t.removeEventListener(ty, fn, o));
    }
    root.classList.add('sh-root');
    const styleEl = document.createElement('style');
    styleEl.textContent = CSS(B, FONT);
    root.innerHTML = HTML;
    root.prepend(styleEl);
    if (OPTS.trial) {
      const tb = document.createElement('div');
      tb.className = 'sh-trial';
      tb.textContent = '시험 모드';
      tb.setAttribute(
        'style',
        'position:absolute;top:6px;right:52px;z-index:60;pointer-events:none;font-size:13px;color:#b8322a;background:rgba(246,238,219,.88);border:1.5px solid #b8322a;border-radius:5px;padding:1px 6px;'
      );
      root.append(tb);
    } // v34b: 고르기·보스전 오른쪽 위
    const $id = (k) => root.querySelector('#sh-' + k);
    const D = window.SHOOT_DATA;
    const FXLOW = !!opts.fxLow;
    // 잠김: 데이터에서 잠근 용 + (합본) 아직 없는 용
    const locked = (id) => !!D.DRAGONS[id].locked || (!!OWN && !(OWN[id] >= 1));
    // 이 판의 보너스: 별(합본일 때만), 강화(골드가 있을 때만). 시험용 api.bonus 가 있으면 그것을 씀
    function bonusOf(id) {
      if (api.bonus) return Object.assign({ stars: 1, atk: 0, gauge: 0, orb: 0, life: 0 }, api.bonus);
      const u = (GOLD && Save.data.up[id]) || {};
      return {
        stars: OWN ? Math.max(1, OWN[id] || 1) : 1,
        atk: GOLD ? u.atk || 0 : 0,
        gauge: GOLD ? u.gauge || 0 : 0,
        orb: GOLD ? u.orb || 0 : 0,
        life: GOLD ? u.life || 0 : 0
      };
    }
    const W = D.W,
      H = D.H,
      PL = D.PLAYER;
    const INK = '#1f1a15',
      PAPER = '#efe4cc',
      PAPER2 = '#f6eedb',
      SEAL = '#b8322a';
    const RAD = Math.PI / 180;

    // ── 저장 (따로 키) ──────────────────────────────────────────
    const Save = {
      data: null,
      load() {
        let d = null;
        if (opts.save) {
          try {
            d = opts.save.load();
          } catch (e) {
            d = null;
          }
        } else {
          try {
            d = JSON.parse(localStorage.getItem(D.SAVE_KEY) || 'null');
          } catch (e) {
            d = null;
          }
        }
        if (d && d.v && d.v !== 1) {
          for (const k in d) delete d[k];
        } // 모르는 판 → 비우고 새로. v 없는 것(1부 빈 칸 {stage, best})은 이어 씀
        if (!d || typeof d !== 'object') d = {};
        const def = { v: 1, stage: 0, best: {}, plays: 0, clears: 0, last: 'fire', up: {}, firstClear: {} };
        for (const k in def) if (d[k] === undefined) d[k] = def[k]; // 새 객체를 만들지 않고 채움 (1부 저장과 같은 객체를 씀)
        d.v = 1;
        d.stage = d.stage || 0;
        d.best = d.best || {};
        d.up = d.up || {};
        d.firstClear = d.firstClear || {}; // stage = 깬 폭 수, up = 용 강화, firstClear = 폭별 첫 깸 골드 받음
        this.data = d;
        return d;
      },
      save() {
        if (opts.save) {
          try {
            opts.save.save(this.data);
          } catch (e) {
            /* 진행 */
          }
          return;
        }
        try {
          localStorage.setItem(D.SAVE_KEY, JSON.stringify(this.data));
        } catch (e) {
          /* 저장 못 해도 진행 */
        }
      }
    };
    Save.load();

    // ── 난수 (시드 고정 가능: 봇 시험용) ─────────────────────────
    let seed = 12345;
    function rnd() {
      seed |= 0;
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }

    // ── 화면 배치 ───────────────────────────────────────────────
    const cv = $id('cv');
    const ctx = cv.getContext('2d');
    const spBtn = $id('spBtn');
    const spFill = spBtn.querySelector('.sh-fill');
    const spLab = spBtn.querySelector('.sh-lab');
    let dpr = 1,
      scale = 1,
      ox = 0,
      oy = 0,
      vw = 0,
      vh = 0,
      RS = 1;
    const S0 = Math.min((390 - 16) / W, (780 - 16) / H);
    const TAP = 44; // v23 a2: 누르는 것 최소 크기(화면 실제 px). 비율로 계산한 값이 더 작을 때만 씀   // v23: 기준 배율 = 휴대폰 390×780 상자일 때
    function resize() {
      vw = root.clientWidth || window.innerWidth;
      vh = root.clientHeight || window.innerHeight;
      dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = Math.round(vw * dpr);
      cv.height = Math.round(vh * dpr);
      const m = 8;
      scale = Math.min((vw - m * 2) / W, (vh - m * 2) / H);
      ox = Math.round((vw - W * scale) / 2);
      oy = Math.round((vh - H * scale) / 2);
      RS = scale * dpr;
      const bs = Math.round(Math.max(30, Math.min(160, 70 * scale))); // v23: 상자 크기에 비례(전: 60~78px 고정 → 큰 상자에선 작고 작은 상자에선 화면을 가림)
      spLab.style.fontSize = Math.round((15 * bs) / 70) + 'px'; // 글자도 버튼과 같은 비율
      Object.assign(spBtn.style, {
        width: bs + 'px',
        height: bs + 'px',
        left: ox + W * scale - bs - 14 * scale + 'px',
        top: oy + H * scale - bs - 16 * scale + 'px'
      });
      const pb = Math.round(32 * scale);
      Object.assign($id('pauseBtn').style, {
        width: pb + 'px',
        height: pb + 'px',
        left: ox + 2 * scale + 'px',
        top: oy + 1 * scale + 'px'
      });
      for (const [el, sz] of [
        [spBtn, bs],
        [$id('pauseBtn'), pb]
      ]) {
        // v23 a2: 그림은 비율대로, 누르는 영역만 화면 44px 이상(투명 .sh-hit). 상자 밖으로 나갈 만큼은 반대쪽으로 → 배치·HUD 그대로
        const e = Math.max(0, (TAP - sz) / 2),
          x = parseFloat(el.style.left),
          y = parseFloat(el.style.top);
        const l = Math.min(e, x),
          t = Math.min(e, y),
          r = Math.min(vw - x - sz, 2 * e - l),
          b = Math.min(vh - y - sz, 2 * e - t);
        for (const [k, v] of [
          ['--hl', l],
          ['--ht', t],
          ['--hr', r],
          ['--hb', b]
        ])
          el.style.setProperty(k, v.toFixed(1) + 'px');
      }
      frameCache = null;
      root.classList.toggle('sh-tight', (TAP * S0) / scale > 60); // 작은 상자(배율 < 약 0.75): 층 여백을 줄여 44px 버튼이 넘치지 않게
      for (const id of ['selLayer', 'resLayer', 'pauseLayer', 'endLayer', 'upLayer', 'loadLayer']) {
        Object.assign($id(id).style, {
          left: ox + 'px',
          top: oy + 'px',
          width: W * S0 + 'px',
          height: H * S0 + 'px',
          transform: `scale(${scale / S0})`,
          transformOrigin: '0 0'
        });
        $id(id).style.setProperty('--tapMin', ((TAP * S0) / scale).toFixed(1) + 'px'); // 층 안 버튼 최소 높이(층 좌표) = 화면 44px   // v23: 휴대폰(390×780) 크기로 짜고 상자 배율만큼 키우거나 줄임 → 글자·버튼·카드가 어느 상자에서나 같은 비율
      }
      fitSelect();
      buildSprites();
    }
    // v45b: 용 고르기 창 자리. 화면에 들어가면 감싼 상자를 없는 셈 침(display:contents) = 전과 똑같음. 길면 스크롤 — 가운데에 두면 제목이 잘릴 때는 맨 위(제목)부터, 안 잘리면 전과 같은 가운데. 높이 780 미만 세로 폰은 조금 줄이고 늘 맨 위부터
    let selAuto = 0;
    function fitSelect(reset) {
      const sc = $id('selScroll'),
        sh = sc.firstElementChild,
        st = sc.scrollTop,
        small = window.innerHeight < 780 && window.innerWidth / window.innerHeight <= 0.75; // PC·가로의 세로 상자는 작은 폰이 아님
      const LH = Math.floor(H * S0 * 64) / 64,
        view = LH + (2 * oy * S0) / scale,
        hOf = () => parseFloat(getComputedStyle(sh).height); // 1/64 = 브라우저 자리 단위(반올림까지 전과 같게)
      sc.classList.remove('sh-short', 'on');
      if (!sh.offsetHeight) return; // 꺼져 있으면 showSelect 에서 다시 잼
      if (hOf() <= view) {
        selAuto = 0;
        return;
      }
      if (small) {
        sc.classList.add('sh-short');
        if (hOf() <= view) {
          selAuto = 0;
          return;
        }
      }
      const all = hOf() + 12,
        half = Math.max(0, Math.floor((all - view) / 2) - 1),
        vh2 = all - 2 * half; // 위아래 6 = 창 테 그림자. 스크롤 값이 정수가 되게 높이를 맞춤
      sc.classList.add('on');
      Object.assign(sc.style, { top: (LH - vh2) / 2 + 'px', height: vh2 + 'px' });
      const keep = !reset && Math.abs(st - selAuto) > 2;
      selAuto = small || sh.querySelector('h1').offsetTop - half < (vh2 - view) / 2 ? 0 : half;
      sc.scrollTop = keep ? st : selAuto; // 이미 끌어 내렸으면 그 자리 그대로
    }

    // ── 그림 불러오기 ────────────────────────────────────────────
    const IMG = {};
    // v25: 그림마다 3번까지 다시 받기(0.4s·1.2s 뒤, 두 번째부터 주소 뒤에 ?r=n 붙여 캐시 우회) + 진행 표시. 끝내 못 받으면 IMG[key] = null, LOAD.fail 에 남김
    const LOAD = { total: 0, done: 0, fail: [] };
    function loadImg(key, src) {
      LOAD.total++;
      loadShow();
      return new Promise((res) => {
        const go = (n) => {
          const im = new Image();
          im.onload = () => {
            IMG[key] = im;
            LOAD.done++;
            loadShow();
            res(im);
            if (key === 'fxShotB' && window.UltFX && !/[?&]oldload(=|&|$)/.test(location.search))
              window.UltFX.unpack(im).then((c) => {
                IMG[key] = c;
              });
          }; // v54-C: 화신이 처음 적을 맞히는 순간 이 시트가 풀리며 멈췄음 → 미리 올려 둠
          im.onerror = () => {
            if (dead) return res(null);
            if (n < 2) return setTimeout(() => go(n + 1), n ? 1200 : 400);
            IMG[key] = null;
            LOAD.fail.push([key, src]);
            LOAD.done++;
            loadShow();
            res(null);
          };
          im.src = B + src + (n ? (src.includes('?') ? '&' : '?') + 'r=' + n : '');
        };
        go(0);
      });
    }
    function loadShow() {
      const f = root.querySelector('#sh-loadFill'),
        t = root.querySelector('#sh-loadNum');
      if (!f) return;
      f.style.width = (LOAD.total ? (100 * LOAD.done) / LOAD.total : 0) + '%';
      t.textContent = `${LOAD.done} / ${LOAD.total}`;
    }

    // ── 미리 그려 두는 그림 (탄·적·안개·옆 소나무) ────────────────
    const SPR = { bullet: {}, enemy: {}, mist: null, pine: null };
    function mkCanvas(w, h) {
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.ceil(w));
      c.height = Math.max(1, Math.ceil(h));
      return c;
    }

    function buildBulletSprites() {
      const k = D.BULLET.kinds;
      for (const name in k) {
        for (let ci = 0; ci < 2; ci++) {
          const r = k[name].r,
            long = k[name].long || 1;
          const pad = 3,
            w = (r * long + pad) * 2,
            h = (r + pad) * 2;
          const c = mkCanvas(w * RS, h * RS),
            g = c.getContext('2d');
          g.scale(RS, RS);
          g.translate(w / 2, h / 2);
          const ell = (rr, a) => {
            g.beginPath();
            g.ellipse(0, 0, rr * long, rr, 0, 0, Math.PI * 2);
            g.fillStyle = a;
            g.fill();
          };
          ell(r + 2, D.BULLET.rim); // 어두운 테 2px
          ell(r, D.BULLET.colors[ci]); // 진분홍 / 주황
          ell(r * (name === 'big' ? 0.5 : 0.45), '#ffffff'); // 흰 심지
          SPR.bullet[name + ci] = { c, w, h };
        }
      }
    }

    // 적 그림: 코드로 그린 먹빛 도형 (임시). 진한 먹 + 종이색 테.
    function inkShape(g, pathFn, wash) {
      g.save();
      g.lineJoin = 'round';
      g.lineCap = 'round';
      pathFn();
      g.strokeStyle = PAPER;
      g.lineWidth = 6;
      g.stroke(); // 종이색 테
      pathFn();
      g.fillStyle = 'rgba(28,23,19,0.92)';
      g.fill();
      if (wash) {
        pathFn();
        g.fillStyle = wash;
        g.fill();
      }
      pathFn();
      g.strokeStyle = '#0d0b09';
      g.lineWidth = 1.6;
      g.stroke();
      g.restore();
    }
    function dots(g, list, col, rr) {
      g.fillStyle = col;
      for (const [x, y] of list) {
        g.beginPath();
        g.arc(x, y, rr, 0, Math.PI * 2);
        g.fill();
      }
    }

    const ENEMY_DRAW = {
      crow(g, f) {
        // 세 눈 까마귀 (아래로 날아옴)
        const sp = f ? 0.7 : 1;
        inkShape(g, () => {
          g.beginPath();
          g.moveTo(0, -4);
          g.lineTo(-17 * sp, -10 + 6 * (1 - sp));
          g.lineTo(-6, 4);
          g.lineTo(0, 12);
          g.lineTo(6, 4);
          g.lineTo(17 * sp, -10 + 6 * (1 - sp));
          g.closePath();
        });
        inkShape(g, () => {
          g.beginPath();
          g.ellipse(0, 2, 6, 9, 0, 0, Math.PI * 2);
        });
        dots(
          g,
          [
            [-2.6, 6],
            [2.6, 6],
            [0, 3]
          ],
          PAPER,
          1.4
        );
      },
      soldier(g, f) {
        // 도깨비 졸병: 둥근 몸 + 뿔 하나 + 창
        g.save();
        g.strokeStyle = PAPER;
        g.lineWidth = 5;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(-13, -14);
        g.lineTo(13, 16);
        g.stroke();
        g.strokeStyle = INK;
        g.lineWidth = 2.2;
        g.beginPath();
        g.moveTo(-13, -14);
        g.lineTo(13, 16);
        g.stroke();
        g.restore();
        inkShape(g, () => {
          g.beginPath();
          g.moveTo(10, 12);
          g.lineTo(17, 20);
          g.lineTo(9, 18);
          g.closePath();
        });
        inkShape(g, () => {
          g.beginPath();
          g.arc(0, 0, 11, 0, Math.PI * 2);
        });
        inkShape(g, () => {
          g.beginPath();
          g.moveTo(-3, -9);
          g.lineTo(0, -18 - f * 1.5);
          g.lineTo(3, -9);
          g.closePath();
        });
        dots(
          g,
          [
            [-4, 4],
            [4, 4]
          ],
          PAPER,
          2
        );
      },
      hwama(g, f) {
        // 화마: 불 귀신 덩어리 (먹), 혀가 위로 나부낌
        inkShape(g, () => {
          g.beginPath();
          g.moveTo(-13, 4);
          const t = [
            [-11, -10 - f * 4],
            [-5, -6],
            [-2, -19 + f * 3],
            [3, -7],
            [8, -15 - f * 3],
            [11, -5]
          ];
          for (const [x, y] of t) g.lineTo(x, y);
          g.lineTo(13, 4);
          g.quadraticCurveTo(12, 14, 0, 15);
          g.quadraticCurveTo(-12, 14, -13, 4);
          g.closePath();
        });
        g.fillStyle = PAPER;
        g.beginPath();
        g.ellipse(-4.5, 5, 2.6, 3.4, 0, 0, Math.PI * 2);
        g.ellipse(4.5, 5, 2.6, 3.4, 0, 0, Math.PI * 2);
        g.fill();
        dots(
          g,
          [
            [-4.5, 6],
            [4.5, 6]
          ],
          INK,
          1.3
        );
      },
      talisman(g, f) {
        // 종이 부적 귀신: 종이 몸 + 읽히지 않는 먹 무늬
        g.save();
        g.rotate((f ? 4 : -4) * RAD);
        g.strokeStyle = INK;
        g.lineWidth = 2;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(-5, 15);
        g.quadraticCurveTo(-9, 22, -4 + f * 3, 27);
        g.moveTo(5, 15);
        g.quadraticCurveTo(9, 22, 4 - f * 3, 27);
        g.stroke();
        g.fillStyle = PAPER;
        g.fillRect(-12, -17, 24, 34);
        g.strokeStyle = '#0d0b09';
        g.lineWidth = 2.4;
        g.strokeRect(-12, -17, 24, 34);
        g.strokeStyle = 'rgba(28,23,19,0.85)';
        g.lineWidth = 1.6;
        g.beginPath();
        g.moveTo(-6, -11);
        g.quadraticCurveTo(0, -14, 6, -10);
        g.moveTo(0, -12);
        g.lineTo(-1, 11);
        g.moveTo(-7, -2);
        g.quadraticCurveTo(-1, 2, 7, -3);
        g.moveTo(-5, 6);
        g.lineTo(5, 9);
        g.stroke();
        g.fillStyle = INK;
        g.beginPath();
        g.arc(-5, -3, 1.8, 0, Math.PI * 2);
        g.arc(5, -3, 1.8, 0, Math.PI * 2);
        g.fill();
        g.restore();
      },
      toad(g, f) {
        // 바위 두꺼비: 크고 울퉁불퉁
        inkShape(g, () => {
          g.beginPath();
          g.moveTo(-20, -8);
          g.lineTo(-27, -16 + f * 2);
          g.lineTo(-17, -16);
          g.moveTo(20, -8);
          g.lineTo(27, -16 + f * 2);
          g.lineTo(17, -16);
        });
        inkShape(g, () => {
          g.beginPath();
          g.moveTo(-18, 10);
          g.lineTo(-27, 18 - f * 2);
          g.lineTo(-16, 19);
          g.moveTo(18, 10);
          g.lineTo(27, 18 - f * 2);
          g.lineTo(16, 19);
        });
        inkShape(g, () => {
          g.beginPath();
          const n = 11;
          for (let i = 0; i <= n; i++) {
            const a = (i / n) * Math.PI * 2,
              rr = i % 2 ? 20 : 23;
            g.lineTo(Math.cos(a) * rr * 1.05, Math.sin(a) * rr * 0.95);
          }
          g.closePath();
        });
        dots(
          g,
          [
            [-9, -6],
            [6, -10],
            [10, 2],
            [-4, 3],
            [-12, 6],
            [2, -2]
          ],
          'rgba(239,228,204,0.35)',
          2.4
        );
        inkShape(g, () => {
          g.beginPath();
          g.arc(-8, 16, 5, 0, Math.PI * 2);
          g.moveTo(13, 16);
          g.arc(8, 16, 5, 0, Math.PI * 2);
        });
        dots(
          g,
          [
            [-8, 17],
            [8, 17]
          ],
          PAPER,
          2
        );
      },
      midboss(g, f) {
        // 해골 장수: 녹슨 갑주 (먹), 해골 얼굴은 종이색
        inkShape(g, () => {
          g.beginPath();
          g.moveTo(-34, -6);
          g.lineTo(-20, -16);
          g.lineTo(20, -16);
          g.lineTo(34, -6);
          g.lineTo(26, 10);
          g.lineTo(-26, 10);
          g.closePath();
        });
        inkShape(g, () => {
          g.beginPath();
          g.moveTo(-14, -18);
          g.lineTo(0, -34);
          g.lineTo(14, -18);
          g.closePath();
        });
        g.save();
        g.strokeStyle = PAPER;
        g.lineWidth = 6;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(28, 0);
        g.lineTo(36, 32 + f * 2);
        g.stroke();
        g.strokeStyle = INK;
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(28, 0);
        g.lineTo(36, 32 + f * 2);
        g.stroke();
        g.restore();
        g.fillStyle = '#e6d9bd';
        g.strokeStyle = '#0d0b09';
        g.lineWidth = 2;
        g.beginPath();
        g.ellipse(0, 4, 13, 15, 0, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.fillStyle = INK;
        g.beginPath();
        g.ellipse(-5, 3, 3.6, 4.4, 0, 0, Math.PI * 2);
        g.ellipse(5, 3, 3.6, 4.4, 0, 0, Math.PI * 2);
        g.fill();
        g.beginPath();
        g.moveTo(-5, 13);
        g.lineTo(5, 13);
        g.lineWidth = 1.5;
        g.stroke();
        g.fillStyle = 'rgba(150,120,90,0.25)';
        g.fillRect(-26, -12, 52, 6); // 녹 (회갈 담채 한 가지)
      }
    };

    function buildEnemySprites() {
      for (const kind in ENEMY_DRAW) {
        const r = kind === 'midboss' ? D.MIDBOSS.r : D.ENEMIES[kind].r;
        const box = (r + 14) * 2 * (kind === 'midboss' ? 1.3 : 1);
        SPR.enemy[kind] = [0, 1].map((f) => {
          const c = mkCanvas(box * RS, box * RS),
            g = c.getContext('2d');
          g.scale(RS, RS);
          g.translate(box / 2, box / 2);
          ENEMY_DRAW[kind](g, f);
          return { c, s: box };
        });
      }
    }

    // 시차 스크롤 층 2개 (코드): 안개 띠, 양옆 먹 소나무 가지
    function buildLayers() {
      const R = 2;
      const m = mkCanvas(W * R, H * R),
        g = m.getContext('2d');
      g.scale(R, R);
      let s = 777;
      const r2 = () => {
        s = (s * 16807) % 2147483647;
        return s / 2147483647;
      };
      for (let i = 0; i < 9; i++) {
        const y = (i / 9) * H + r2() * 30,
          x = r2() * W,
          w = 120 + r2() * 140,
          h = 22 + r2() * 20;
        for (const dy of [0, -H, H]) {
          const gr = g.createRadialGradient(x, y + dy, 0, x, y + dy, w);
          gr.addColorStop(0, 'rgba(246,238,219,0.55)');
          gr.addColorStop(1, 'rgba(246,238,219,0)');
          g.fillStyle = gr;
          g.save();
          g.translate(x, y + dy);
          g.scale(1, h / w);
          g.translate(-x, -(y + dy));
          g.beginPath();
          g.arc(x, y + dy, w, 0, Math.PI * 2);
          g.fill();
          g.restore();
        }
      }
      SPR.mist = m;
      const p = mkCanvas(W * R, H * R),
        q = p.getContext('2d');
      q.scale(R, R);
      q.globalAlpha = 0.6;
      q.strokeStyle = 'rgba(28,23,19,0.55)';
      q.lineCap = 'round';
      const branch = (x, y, dir, len) => {
        q.lineWidth = 3.2;
        q.beginPath();
        q.moveTo(x, y);
        q.quadraticCurveTo(x + dir * len * 0.5, y - 12, x + dir * len, y - 4);
        q.stroke();
        for (let k = 0; k < 4; k++) {
          const bx = x + dir * len * (0.35 + k * 0.18),
            by = y - 8 - k * 1.5;
          q.fillStyle = 'rgba(28,23,19,0.32)';
          q.beginPath();
          q.ellipse(bx, by - 6, 15, 6, dir * -0.15, 0, Math.PI * 2);
          q.fill();
          q.lineWidth = 1;
          q.strokeStyle = 'rgba(28,23,19,0.45)';
          for (let n = -3; n <= 3; n++) {
            q.beginPath();
            q.moveTo(bx + n * 4, by - 2);
            q.lineTo(bx + n * 4.6, by - 11);
            q.stroke();
          }
          q.strokeStyle = 'rgba(28,23,19,0.55)';
        }
      };
      for (let i = 0; i < 4; i++) {
        const y = (i * H) / 4 + 60;
        if (i % 2 === 0) branch(-6, y, 1, 54);
        else branch(W + 6, y, -1, 54);
      }
      SPR.pine = p;
    }

    // 테 + 바닥 그림자를 미리 그린 판 (h: {w 테 두께, a 테 진하기, shadow 그림자 진하기, sy 그림자 아래로} 논리px)
    function haloify(src, h) {
      if (!h || !h.on) return src;
      const w = src.width,
        ht = src.height,
        out = mkCanvas(w, ht),
        o = out.getContext('2d');
      // 반투명한 곳(연기·불꽃)까지 꽉 찬 실루엣을 먼저 만들어 씀 → 테는 실루엣 바깥에만 (그림이 바래지 않게)
      // (픽셀 읽기는 file://로 열면 막히므로 쓰지 않음: 같은 그림을 12번 겹쳐 찍으면 옅은 곳도 거의 꽉 참)
      const m = mkCanvas(w, ht),
        mg = m.getContext('2d');
      for (let k = 0; k < 12; k++) mg.drawImage(src, 0, 0);
      const tint = (col) => {
        const c = mkCanvas(w, ht),
          g = c.getContext('2d');
        g.drawImage(m, 0, 0);
        g.globalCompositeOperation = 'source-in';
        g.fillStyle = col;
        g.fillRect(0, 0, w, ht);
        return c;
      };
      const paper = tint(h.col || '#f7efdc'),
        ink = tint('#1f1a15'),
        R = h.w * RS;
      o.globalAlpha = h.shadow; // 바닥 그림자: 아래로 조금, 번지게
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        o.drawImage(ink, Math.cos(a) * R * 0.8, h.sy * RS + Math.sin(a) * R * 0.5);
      }
      o.globalAlpha = h.a / 3; // 종이색 테: 둘레 여러 방향으로 겹쳐 찍기
      for (const rr of [R, R * 0.66, R * 0.33])
        for (let k = 0; k < 12; k++) {
          const a = (k / 12) * Math.PI * 2;
          o.drawImage(paper, Math.cos(a) * rr, Math.sin(a) * rr);
        }
      o.globalAlpha = 1;
      o.globalCompositeOperation = 'destination-out';
      o.drawImage(m, 0, 0); // 실루엣 안쪽 테·그림자 지움
      o.globalCompositeOperation = 'source-over';
      o.drawImage(src, 0, 0);
      return out;
    }
    // 그림 세션 시트는 화면 해상도에 맞춰 칸마다 한 번 줄여 둠 (큰 칸을 매 프레임 줄이면 느림)
    function buildArtSprites() {
      SPR.zako = {};
      SPR.zakoSz = {};
      SPR.boss = null;
      for (const key of ['zakoA', 'zakoB', 'zakoC']) {
        const A = D.ART[key],
          im = IMG[key];
        if (im)
          for (const kind in A.row) {
            const cw = im.width / A.cols,
              ch = im.height / A.rows,
              sz = A.size[kind];
            SPR.zako[kind] = [];
            SPR.zakoSz[kind] = sz;
            for (let f = 0; f < A.cols; f++) {
              const c = mkCanvas(sz * RS, sz * RS);
              c.getContext('2d').drawImage(im, f * cw, A.row[kind] * ch, cw, ch, 0, 0, c.width, c.height);
              SPR.zako[kind].push(haloify(c, D.ART.halo.zako));
            }
          }
      }
      buildBossSprites();
    }
    // 지금 스테이지 보스 그림 2×2 (스테이지가 바뀔 때·화면 크기가 바뀔 때만)
    function bossKey(si) {
      return si === 0 ? 'boss1' : 'boss' + (si + 1);
    }
    function bgKey(si) {
      return si === 0 ? 'bg' : 'bg' + (si + 1);
    }
    function buildBossSprites() {
      SPR.boss = null;
      const si = G ? G.si : 0,
        B = D.STAGES[si].boss.art,
        bi = IMG[bossKey(si)];
      if (!bi) return;
      const size = si === 0 ? D.ART.boss1.size : B.size; // 스테이지 1은 시험 손잡이(D.ART.boss1.size)로 바꿀 수 있게
      const halo = B.halo ? D.ART.halo[B.halo] : D.ART.halo.boss;
      const cw = bi.width / 2,
        ch = bi.height / 2;
      SPR.boss = [];
      SPR.bossSize = size;
      for (let r = 0; r < 2; r++)
        for (let c2 = 0; c2 < 2; c2++) {
          const c = mkCanvas(size * RS, size * RS);
          c.getContext('2d').drawImage(bi, c2 * cw, r * ch, cw, ch, 0, 0, c.width, c.height);
          SPR.boss[r * 2 + c2] = haloify(c, halo);
        }
    }
    function buildSprites() {
      buildBulletSprites();
      buildEnemySprites();
      buildArtSprites();
      if (!SPR.mist) buildLayers();
    }

    // ── 객체 풀 (재사용) ────────────────────────────────────────
    function Pool(n, make) {
      this.items = [];
      this.free = [];
      for (let i = 0; i < n; i++) this.free.push(make());
      this.make = make;
    }
    Pool.prototype.get = function () {
      const o = this.free.pop() || this.make();
      this.items.push(o);
      return o;
    };
    Pool.prototype.kill = function (i) {
      const a = this.items,
        o = a[i];
      a[i] = a[a.length - 1];
      a.pop();
      this.free.push(o);
    };
    Pool.prototype.clear = function () {
      while (this.items.length) this.free.push(this.items.pop());
    };

    const bullets = new Pool(700, () => ({
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      k: 'small',
      c: 0,
      hit: 2,
      ang: 0,
      long: false,
      acc: 0,
      rv: 0,
      rvk: 1,
      tt: 0,
      bx: 0,
      by: 0
    }));
    const shots = new Pool(300, () => ({
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      dmg: 1,
      type: 'fire',
      w: 4,
      hits: [],
      life: 0,
      tgt: null,
      retT: 0,
      chain: 0
    }));
    const enemies = new Pool(60, () => ({}));
    const orbs = new Pool(150, () => ({ x: 0, y: 0, vx: 0, vy: 0, t: 0 }));
    const fx = new Pool(220, () => ({ x: 0, y: 0, t: 0, life: 0.3, r: 10, kind: 'ink', x2: 0, y2: 0, seed: 0 }));

    // ── 게임 상태 ───────────────────────────────────────────────
    let state = 'loading';
    let paused = false;
    let G = null,
      P = null;
    const keys = {};
    let eid = 1;
    let SRC = ''; // 시험용: 탄을 쏜 쪽 이름 (죽은 원인 기록)

    function ST() {
      return D.STAGES[G.si];
    }
    function newGame(dragonId, s, si) {
      if (s != null) seed = s >>> 0 || 1;
      si = Math.max(0, Math.min(D.STAGES.length - 1, si || 0));
      const base = D.DRAGONS[dragonId];
      const dr = base.borrow ? Object.assign({}, D.DRAGONS[base.borrow], { name: base.name, temp: true, borrowed: true }) : base;
      bullets.clear();
      shots.clear();
      enemies.clear();
      orbs.clear();
      fx.clear();
      const bo = bonusOf(dragonId),
        U = D.UPGRADE;
      const pw = (1 + D.STAR.per * (Math.min(D.STAR.cap, bo.stars) - 1)) * (1 + U.atk.per * bo.atk),
        gk = 1 + U.gauge.per * bo.gauge,
        maxL = PL.lives + (U.life ? U.life.per * bo.life : 0),
        orb0 = U.orb ? U.orb.per * bo.orb : 0;
      P = {
        id: dragonId,
        dr,
        pw,
        gk,
        maxL,
        bonus: bo,
        hitR: dr.hitR || PL.hitR,
        x: W / 2,
        y: H - 80,
        lastX: W / 2,
        mvx: 0,
        lives: maxL,
        invul: 1.0,
        dead: false,
        respawnT: 0,
        shotT: 0,
        gauge: PL.gaugeStart,
        orbs: (si > 0 ? D.CONTINUE.orbs : 0) + orb0,
        lv: 1,
        frame: 0
      };
      G = {
        si,
        startSi: si,
        t: 0,
        scroll: 0,
        seg: 'A',
        segT: 0,
        ev: 0,
        pending: [],
        block: null,
        mid: null,
        boss: null,
        warnT: 0,
        score: 0,
        sp: null,
        emph: [],
        label: null,
        over: null,
        overT: 0,
        deaths: 0,
        specials: 0,
        reachedMid: false,
        reachedBoss: false,
        deathLog: [],
        lastCause: '',
        score0: 0,
        goldRun: 0,
        wave: 0,
        guardT: 0,
        shake: 0,
        hitstop: 0,
        ghost: null,
        finale: null,
        scoreShow: 0,
        endT: 0,
        result: null,
        killed: 0,
        trans: null,
        stageLog: [],
        stageT0: 0,
        cleared: 0
      };
      setLevel();
      buildBossSprites();
      G.label = { text: D.STAGES[si].name, t: 0, life: 2.4, big: true };
      state = 'play';
    }
    // 다음 스테이지로 (병풍 폭 넘김의 가운데에서 부름). 점수·기운·필살 게이지는 이어 가고, 목숨은 하나 돌려줌(최대 3)
    function nextStage() {
      G.stageLog.push({ n: G.si + 1, time: +(G.t - G.stageT0).toFixed(1), deaths: G.deaths });
      G.si++;
      G.stageT0 = G.t;
      G.score0 = G.score;
      Object.assign(G, {
        scroll: 0,
        seg: 'A',
        segT: 0,
        ev: 0,
        block: null,
        mid: null,
        boss: null,
        warnT: 0,
        wave: 0,
        reachedMid: false,
        reachedBoss: false,
        sp: null
      });
      G.pending.length = 0;
      bullets.clear();
      enemies.clear();
      orbs.clear();
      shots.clear();
      P.lives = Math.min(P.maxL, P.lives + 1);
      P.x = W / 2;
      P.y = H - 80;
      P.dead = false;
      buildBossSprites();
    }

    // ── 탄 쏘기 ─────────────────────────────────────────────────
    function addBullet(x, y, angDeg, spd, kind, col) {
      if (bullets.items.length >= 690) return null;
      const b = bullets.get(),
        kd = D.BULLET.kinds[kind];
      if (SRC.startsWith('boss')) spd *= bhCfg().sK;
      if (BOSS1 && BOSS1.spdK && BOSS1.spdK !== 1 && G && G.bossOnly) spd *= BOSS1.spdK; // X2: 바퀴마다 탄 빠르기(1바퀴째는 안 곱함)   // v36 D: 보스 탄 빠르기
      b.x = x;
      b.y = y;
      b.ang = angDeg * RAD;
      b.vx = Math.cos(b.ang) * spd;
      b.vy = Math.sin(b.ang) * spd;
      if (G && G.gd) G.gd.fired++;
      /* v53: 막은 비율 셈 */ b.k = kind;
      b.c = col;
      b.hit = kd.hit;
      b.long = !!kd.long;
      b.acc = 0;
      b.src = SRC;
      b.rv = 0;
      b.tt = 0;
      b.ttl = 0;
      b.bh = 0;
      return b;
    }
    // 되돌아오는 탄: rv초 동안 점점 느려지다가 방향을 뒤집어 rvk 배 속도로 돌아옴
    function setReturn(b, rv, rvk) {
      if (!b) return;
      b.rv = rv;
      b.rvk = rvk;
      b.tt = 0;
      b.bx = b.vx;
      b.by = b.vy;
    }
    function addBolt(x, y, x2, y2, life) {
      // 번개 선 효과 (먹선 + 옅은 금빛)
      if (fx.items.length >= 215) return;
      const f = fx.get();
      f.x = x;
      f.y = y;
      f.x2 = x2;
      f.y2 = y2;
      f.kind = 'bolt';
      f.life = life || 0.16;
      f.t = 0;
      f.r = 0;
      f.seed = ((rnd() * 1e6) | 0) + 1;
    }
    // v36 C(03b): 피격 자리 = 머리. 그림 칸에서 가슴(판정점 P, anchorY 0.24 = 72/300) → 머리 가운데(20/300)로 위로 (0.24−20/300)×drawH ≈ 19.4px

    const DSZ = 0.85; // 보스안2: 보스전 용 그림 크기
    // v52 E2: 보스 단계가 바뀔 때 날아오던 탄은 그대로 둠. v64: 요괴왕 탈이 바뀔 때도 그대로(전에는 여기서만 지웠음).  ?mask63 = 전처럼 지움
    const MASK64 = !/[?&](mask63|v63)(=|&|$)/.test(location.search),
      CLR64 = !/[?&](clr63|v63)(=|&|$)/.test(location.search); // v64: 여섯 용 필살 모두 쓰는 순간 적 탄을 전부 지움.  ?clr63 = v63
    // ---------- v40 보스안(지인 피드백 2·4·5): 보스 고유 무늬 · 보스전 졸개 · 숨결 바꾸는 구슬 ----------
    // 고유 무늬: every = 체력 구간별 간격(초, 박자 tK 적용), warn = 예고(먹선·이름) 초. 졸개가 남아 있는 동안은 쉼
    const SIG = {
      dokkaebi: { name: '방망이 튕김', every: [5.6, 5.0, 4.4], warn: 0.65 }, // 큰 탄 부채가 양 벽에서 한 번(마지막 구간 두 번) 튕김
      gumiho: { name: '꼬리 휘감기', every: [5.2, 4.6, 4.0], warn: 0.55 }, // 두 줄기가 서로 반대로 휘어 감김
      bulgasari: { name: '쇳조각 멈춤', every: [5.4, 4.8, 4.4], warn: 0.55 }, // 퍼지다 멈칫 → 하나하나 용을 노림
      jangsanbeom: { name: '발톱 자국', every: [4.8, 4.4, 4.0], warn: 0.95 }, // 용 자리에 비스듬한 발톱 세 줄(먹 긁힘 예고) → 그 줄의 탄이 줄을 따라 흘러내림. v40: 용은 두 줄 사이 틈에 서게(가만히 있으면 안 맞음), 예고 0.75→0.95
      dueoksini: { name: '번개 꺾임', every: [5.0, 4.5, 4.0], warn: 0.55 } // 아래 부채가 두 번 꺾이며 내려옴
    };
    // v40 봇 맞춤: aim = 공통 조준 부채를 몇 배 느리게 남길지(0 = 끔), ev = 고유 무늬 간격 배율
    const BV2T = {
      aim: { dokkaebi: 0, gumiho: 1, bulgasari: 1, jangsanbeom: 0, dueoksini: 1, yogoewang: 1.5 },
      ev: { dokkaebi: 1, gumiho: 0.75, bulgasari: 0.75, jangsanbeom: 1.1, dueoksini: 1, yogoewang: 1 }
    };
    function bv2AimK(b) {
      return BV2T.aim[b.def.key] || 0;
    }
    function bv2EvK(b) {
      return BV2T.ev[b.def.key] || 1;
    }
    const ESC = { first: 6, every: 13, phaseCall: 1.2, maxN: 5 }; // 졸개: 6초에 처음, 13초마다 + 체력 구간이 바뀔 때. 그 폭 1~4물결의 잡몹 무리를 그대로 빌림(최대 5마리)
    const MOD = {
      dur: 10,
      kinds: {
        // 숨결 바꾸는 구슬(졸개 한 무리를 다 잡으면 마지막 자리에 떨어짐). 같은 것을 또 주우면 시간만 다시 참
        spread: { name: '퍼짐', ch: '散', col: '#c8502a', side: 16, k: 0.3, elecK: 0.15 }, // 양옆 ±16° 한 발씩 더(힘 0.3, 쫓아가는 번개는 0.15)
        pierce: { name: '꿰뚫기', ch: '貫', col: '#2a6fb8', k: 1.15 }, // 졸개·분신을 뚫고 지나감, 힘 ×1.15
        seek: { name: '따라가기', ch: '追', col: '#2a9a78', turn: 150, k: 0.75 }, // 보스·졸개를 따라 휨(초당 150°), 힘 ×0.75
        rapid: { name: '잦은 숨', ch: '連', col: '#8a5ab0', rate: 1.45, k: 0.85 }
      }, // 연사 ×1.45, 힘 ×0.85
      pref: {
        fire: ['spread', 'rapid', 'seek'],
        water: ['pierce', 'spread', 'rapid'],
        elec: ['rapid', 'pierce', 'spread'],
        wind: ['spread', 'seek', 'pierce'],
        dark: ['pierce', 'seek', 'rapid'],
        blue: ['seek', 'spread', 'pierce']
      }
    }; // 첫째 50%, 둘째·셋째 25%
    function bv2Key(b) {
      if (b.def.key !== 'yogoewang') return b.def.key;
      const s = b.s;
      if (b.phase < 2 && s.mi != null) return D.STAGES[(b.phase === 0 ? b.def.masks1 : b.def.masks2)[s.mi][0]].boss.key;
      return s.v2k || (s.v2k = ['dokkaebi', 'gumiho', 'bulgasari', 'jangsanbeom', 'dueoksini'][(rnd() * 5) | 0]);
    } // 요괴왕: 쓴 탈의 무늬, 본모습은 하나를 골라 씀
    function bv2Boss(b, dt) {
      const v = b.v2 || (b.v2 = { t: 2.4, w: 0, k: null, ph: b.phase, et: ESC.first, ew: [] });
      if (v.ph !== b.phase) {
        v.ph = b.phase;
        v.et = Math.min(v.et, ESC.phaseCall);
        if (b.def.key === 'yogoewang') b.s.v2k = null;
      }
      if (G.bossOnly) {
        v.et -= dt;
        if (v.et <= 0) {
          v.et = ESC.every;
          bv2Call();
        }
      }
      const busy = enemies.items.some((e) => e.esc);
      if (v.w > 0) {
        v.w -= dt;
        if (v.w <= 0) bv2Fire(b, v);
        return;
      }
      const S = SIG[bv2Key(b)];
      if (!S || busy || b.warn > 0 || b.hold) return;
      v.t -= dt;
      if (v.t <= 0) {
        v.t = S.every[b.phase] * bv2EvK(b);
        v.k = bv2Key(b);
        v.w = S.warn;
        v.wm = S.warn;
        v.nm = S.name;
        v.px = P.x;
        v.py = P.y - hoy();
        v.g = rnd();
      }
    }
    function bv2Fire(b, v) {
      const k = v.k,
        ph = b.phase,
        x = b.x,
        y = b.y + 24;
      b.atkT = 0.4;
      SRC = 'boss' + ph + 'sig'; // 죽은 원인 기록에 '고유 무늬'로 남음(보스 탄 빠르기 sK 는 그대로 받음)
      if (k === 'dokkaebi') {
        const n = 5 + (ph > 1 ? 1 : 0);
        for (let i = 0; i < n; i++) {
          const t = addBullet(x, y, 52 + (i * 76) / (n - 1) + (v.g - 0.5) * 8, 118, 'big', 1);
          if (t) {
            t.bh = 1;
            t.nb = ph > 1 ? 2 : 1;
            t.tt = 0;
          }
        }
        G.shake = 0.12;
      } else if (k === 'gumiho') {
        for (const sd of [-1, 1])
          for (let i = 0; i < 9; i++) {
            const t = addBullet(x + sd * 30, y, 90 - sd * 46, 70 + i * 13, 'rice', 0);
            if (t) {
              t.bh = 2;
              t.cw = sd * (64 + ph * 8);
              t.cl = 1.5;
              t.tt = 0;
            }
          }
      } else if (k === 'bulgasari') {
        const n = 12 + ph * 2,
          off = (v.g * 360) / n;
        for (let i = 0; i < n; i++) {
          const t = addBullet(x, y - 10, off + (i * 360) / n, 112, 'small', 1);
          if (t) {
            t.bh = 3;
            t.st = 0;
            t.ag = null;
            t.tt = 0;
            t.s0 = 0.55;
            t.s1 = 0.4 + i * 0.03;
            t.s2 = 135;
          }
        }
      } else if (k === 'jangsanbeom') {
        for (const L of bv2Claw(v))
          for (const [qx, qy] of L) {
            const t = addBullet(qx, qy, 90, 0.01, 'rice', 0);
            if (t) {
              t.bh = 3;
              t.st = 0;
              t.tt = 0;
              t.s0 = 0.01;
              t.s1 = 0.3;
              t.s2 = 95 + ph * 15;
              t.ag = v.ca;
            }
          }
        G.shake = 0.1;
      } else if (k === 'dueoksini') {
        const n = 8,
          a0 = 90;
        for (let i = 0; i < n; i++) {
          const t = addBullet(x, y, a0 + (i - (n - 1) / 2) * 13, 120, 'rice', 0);
          if (t) {
            t.bh = 4;
            t.zn = 0;
            t.tt = 0;
            t.z1 = 0.4;
            t.z2 = 0.85;
            t.za = (i % 2 ? 1 : -1) * 48;
          }
        }
      }
    }
    const CLAW = { gap: 56, step: 24 }; // v40: 줄 사이(46→56)·탄 간격(19→24) — 장산범 서툰 봇 깸이 크게 떨어져서
    function bv2Claw(v) {
      const out = [],
        ang = (v.g < 0.5 ? 1 : -1) * 0.5,
        c = Math.cos(ang),
        sn = Math.sin(ang),
        sh = ((v.g * 4) | 0) % 2 ? 0.5 : -0.5;
      v.ca = Math.atan2(c, sn) / RAD; // 용 자리 둘레 비스듬한 세 줄 (줄 사이 46px, 줄 길이 170px, 탄 간격 21px). v40: 줄을 반 칸 밀어 용이 틈에 섬, 탄은 줄 방향(v.ca)으로 흐름
      for (let l = -1; l <= 1; l++) {
        const L = [],
          ox = v.px + (l + sh) * CLAW.gap * c,
          oy = v.py - (l + sh) * CLAW.gap * sn;
        for (let d = -85; d <= 85; d += CLAW.step) {
          const qx = ox + d * sn,
            qy = oy + d * c;
          if (qx > 6 && qx < W - 6 && qy > 50 && qy < H - 10) L.push([qx, qy]);
        }
        out.push(L);
      }
      return out;
    }
    function bv2Bullet(t, dt) {
      t.tt += dt;
      if (t.bh === 1) {
        if (t.nb > 0 && ((t.x < 8 && t.vx < 0) || (t.x > W - 8 && t.vx > 0))) {
          t.vx = -t.vx;
          t.nb--;
          t.ang = Math.atan2(t.vy, t.vx);
        }
      } else if (t.bh === 2) {
        if (t.tt < t.cl) {
          const a = Math.atan2(t.vy, t.vx) + t.cw * RAD * dt,
            sp = Math.hypot(t.vx, t.vy);
          t.vx = Math.cos(a) * sp;
          t.vy = Math.sin(a) * sp;
          t.ang = a;
        }
      } else if (t.bh === 3) {
        if (!t.st && t.tt >= t.s0) {
          t.st = 1;
          t.vx = 0;
          t.vy = 0;
        } else if (t.st === 1 && t.tt >= t.s0 + t.s1) {
          const a = t.ag != null ? t.ag * RAD : Math.atan2(P.y - hoy() - t.y, P.x - t.x);
          t.vx = Math.cos(a) * t.s2;
          t.vy = Math.sin(a) * t.s2;
          t.ang = a;
          t.bh = 0;
          t.st = 0;
          t.ag = null;
        }
      } else if (t.bh === 4) {
        const z = t.zn || 0;
        if ((z === 0 && t.tt >= t.z1) || (z === 1 && t.tt >= t.z2)) {
          const a = Math.atan2(t.vy, t.vx) + (z === 0 ? t.za : -t.za * 1.6) * RAD,
            sp = Math.hypot(t.vx, t.vy) * 1.12;
          t.vx = Math.cos(a) * sp;
          t.vy = Math.sin(a) * sp;
          t.ang = a;
          t.zn = z + 1;
          if (t.zn > 1) t.bh = 0;
        }
      }
    }
    function bv2Call() {
      const L = ST().segA.filter((ev) => ev.e && !ev.mid && !ev.boss && (ev.wave || 1) <= 4 && ev.sp !== 'one');
      if (!L.length || !G.boss) return;
      const ev = L[(rnd() * L.length) | 0],
        n = Math.min(ESC.maxN, ev.n || (ev.xs ? ev.xs.length : 1)),
        id = (G.escN = (G.escN || 0) + 1);
      const base = {
        y: ev.y != null ? ev.y * H : undefined,
        move: ev.move,
        spd: ev.spd,
        amp: ev.amp,
        stopY: ev.stopY,
        stay: ev.stay,
        fire: ev.fire,
        fireP: ev.fireP,
        path: ev.path,
        esc: id
      };
      (G.escW || (G.escW = {}))[id] = { n, k: 0, gone: 0 };
      if (ev.sp === 'col')
        for (let i = 0; i < n; i++) G.pending.push({ at: G.t + 0.6 + i * ev.gap, kind: ev.e, opt: { ...base, x: ev.x * W } });
      else if (ev.sp === 'row')
        for (let i = 0; i < n; i++) G.pending.push({ at: G.t + 0.6, kind: ev.e, opt: { ...base, x: ev.xs[i] * W } });
      else for (let i = 0; i < n; i++) G.pending.push({ at: G.t + 0.6 + i * ev.gap, kind: ev.e, opt: { ...base, move: 'line', x: 0 } });
      G.v2t = {
        s: G.boss.def.name + ((G.boss.def.name.charCodeAt(G.boss.def.name.length - 1) - 0xac00) % 28 ? '이' : '가') + ' 졸개를 부른다',
        t: 0
      };
    } // v40: 받침 있으면 '이'
    function bv2Kill(e) {
      const w = G.escW && G.escW[e.esc];
      if (!w) return;
      w.k++;
      if (w.k + w.gone >= w.n && w.k === w.n) bv2Item(e.x, e.y);
    } // 한 무리를 모두 잡으면(놓친 것 없이) 구슬
    function bv2Item(x, y) {
      const pr = MOD.pref[P.id] || MOD.pref.fire,
        r = rnd(),
        k = r < 0.5 ? pr[0] : r < 0.75 ? pr[1] : pr[2];
      (G.v2i || (G.v2i = [])).push({ x, y, vy: -50, t: 0, k });
    }
    function bv2Step(dt) {
      if (G.v2i)
        for (let i = G.v2i.length - 1; i >= 0; i--) {
          const o = G.v2i[i];
          o.t += dt;
          const dx = P.x - o.x,
            dy = P.y - o.y,
            d = Math.hypot(dx, dy);
          if (!P.dead && d < 60) {
            o.x += (dx / d) * 260 * dt;
            o.y += (dy / d) * 260 * dt;
          } else {
            o.vy = Math.min(55, o.vy + 120 * dt);
            o.y += o.vy * dt;
          }
          if (!P.dead && d < 18) {
            P.mod = { k: o.k, t: MOD.dur };
            G.v2t = { s: MOD.kinds[o.k].name + ' — 숨결이 바뀌었다 (' + MOD.dur + '초)', t: 0, col: MOD.kinds[o.k].col };
            sfx('power');
            G.v2i.splice(i, 1);
            continue;
          }
          if (o.y > H + 20) G.v2i.splice(i, 1);
        }
      if (P.mod) {
        P.mod.t -= dt;
        if (P.mod.t <= 0) P.mod = null;
      }
      if (G.v2t) {
        G.v2t.t += dt;
        if (G.v2t.t > 1.8) G.v2t = null;
      }
    }
    function bv2Mod(n0) {
      const M = MOD.kinds[P.mod.k],
        k = P.mod.k,
        end = shots.items.length;
      for (let i = n0; i < end; i++) {
        const s = shots.items[i];
        if (k === 'spread') {
          for (const sd of [-1, 1]) {
            if (shots.items.length > 290) break;
            const c = shots.get();
            Object.assign(c, s);
            c.hits = [];
            const a = Math.atan2(s.vy, s.vx) + sd * M.side * RAD,
              sp = Math.hypot(s.vx, s.vy);
            c.vx = Math.cos(a) * sp;
            c.vy = Math.sin(a) * sp;
            c.dmg = s.dmg * (s.type === 'elec' ? M.elecK : M.k);
            c.v2c = 1;
          }
        } else if (k === 'pierce') {
          s.pc = 1;
          s.dmg *= M.k;
        } else if (k === 'seek') {
          if (s.type !== 'elec') {
            s.hm = M.turn;
            s.dmg *= M.k;
          } else s.dmg *= 1.15;
        } // 번개는 원래 쫓아가므로 힘만 조금
        else if (k === 'rapid') s.dmg *= M.k;
      }
    }
    function bv2Home(s, dt) {
      let tg = bossOk() ? G.boss : null,
        bd = tg ? Math.hypot(tg.x - s.x, tg.y - s.y) : 1e9;
      for (const e of enemies.items) {
        if (e.hidden || e.y < 20) continue;
        const d = Math.hypot(e.x - s.x, e.y - s.y);
        if (d < bd && e.y < s.y) {
          bd = d;
          tg = e;
        }
      }
      if (!tg) return;
      const want = Math.atan2(tg.y - s.y, tg.x - s.x),
        cur = Math.atan2(s.vy, s.vx);
      let da = want - cur;
      while (da > Math.PI) da -= Math.PI * 2;
      while (da < -Math.PI) da += Math.PI * 2;
      const mx = s.hm * RAD * dt,
        na = cur + Math.max(-mx, Math.min(mx, da)),
        sp = Math.hypot(s.vx, s.vy);
      s.vx = Math.cos(na) * sp;
      s.vy = Math.sin(na) * sp;
    }
    function bv2Draw() {
      const b = G.boss,
        v = b && b.v2;
      if (v && v.w > 0) {
        const k = 1 - v.w / v.wm,
          cA = 'rgba(31,26,21,' + (0.35 + 0.5 * k).toFixed(3) + ')'; // 예고: 무늬 이름 + 무늬마다 먹선
        txt(v.nm, b.x, b.y + b.r + 30, 14, INK, 'center', true);
        if (v.k === 'jangsanbeom') {
          for (const L of bv2Claw(v))
            if (L.length > 1)
              brushPoly(segPts(L[0][0], L[0][1], L[L.length - 1][0], L[L.length - 1][1], 6, 4, L[0][0] | 0), 3 + 4 * k, cA, L[0][1] | 0, {
                head: 0.1,
                tail: 0.6,
                dry: true
              });
        } else if (v.k === 'dokkaebi') {
          for (const sx of [8, W - 8])
            brushPoly(segPts(sx, b.y + 60, sx, H * 0.75, 5, 2, sx | 0), 2 + 3 * k, cA, sx | 0, { head: 0.2, tail: 0.5 });
        } else brushRing(b.x, b.y + 10, b.r + 26 - 14 * k, 3 + 2 * k, cA, 71);
      }
      if (G.v2i)
        for (const o of G.v2i) {
          const M = MOD.kinds[o.k],
            r = 9 + Math.sin(o.t * 6) * 0.8; // 숨결 구슬: 기운 구슬보다 크고 속성 색 테 + 글자
          ctx.fillStyle = '#fffaf0';
          ctx.beginPath();
          ctx.arc(o.x, o.y, r + 3, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = M.col;
          ctx.lineWidth = 3;
          ctx.stroke();
          brushRing(o.x, o.y, r + 7 + Math.sin(o.t * 4) * 1.5, 1.6, 'rgba(31,26,21,0.55)', 33);
          txt(M.ch, o.x, o.y + 1, 13, M.col, 'center', true);
        }
      if (P.mod) {
        const M = MOD.kinds[P.mod.k],
          q = P.mod.t / MOD.dur;
        ctx.fillStyle = 'rgba(246,238,219,0.9)';
        ctx.fillRect(W - 92, 38, 84, 20);
        ctx.strokeStyle = M.col;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(W - 92, 38, 84, 20);
        txt(M.ch + ' ' + M.name, W - 50, 48, 11, M.col, 'center', true);
        ctx.fillStyle = M.col;
        ctx.fillRect(W - 90, 55, 80 * q, 2);
      }
      if (G.v2t) {
        const a = Math.min(1, (1.8 - G.v2t.t) * 2);
        ctx.globalAlpha = a;
        txt(G.v2t.s, W / 2, H * 0.46, 14, G.v2t.col || INK, 'center', true, W - 30);
        ctx.globalAlpha = 1;
      }
    }
    function hoy() {
      return (PL.anchorY - 20 / 300) * PL.drawH;
    }
    function aimAt(x, y) {
      return Math.atan2(P.y - hoy() - y, P.x - x) / RAD;
    }
    // v36 D(03b): 하늘 길 보스전(보스만 판) 난이도. 구간마다 세기 x(뒤 구간일수록 큼 → 기울기)에서
    //  박자 tK = 1+0.15x (모든 보스 타이머가 빨리 돎 → 탄 수/초↑), 보스 탄 빠르기 sK = 1+0.075x, 섞는 조준 탄(간격 3.6/x 초, x<1.5 면 3갈래·둘째 체력 구간부터, 넘으면 5갈래·처음부터),
    //  체력 hpK = 1+0.05·max(0,x−1)(하늘 구간 배율에 곱함, 전투가 길어지지 않게 조금만). 탄 색은 그대로 자홍(col 0)

    const BHX = [0.3, 1.15, 1.7, 1.65, 1.6, 3.2]; // [구간] 세기 x — 봇 시범(구간마다 48판)으로 서툰 봇 깸이 1구간 → 6구간으로 갈수록 내려가게 맞춤(1구간은 원래 가장 어려웠음)
    const BH0 = { x: 0, tK: 1, sK: 1, aim: null, hpK: 1 },
      BHC = {};
    function bhCfg() {
      if (!G || !G.bossOnly) return BH0;
      const si = Math.min(5, G.si || 0),
        key = si;
      if (BHC[key]) return BHC[key];
      const x = BHX[si];
      return (BHC[key] =
        x <= 0
          ? BH0
          : {
              x,
              tK: 1 + 0.15 * x,
              sK: 1 + 0.075 * x,
              aim: x < 1.5 ? [1, 3.6 / x, 3, 14, 150] : [0, 3.6 / x, 5, 12, 160],
              hpK: 1 + 0.05 * Math.max(0, x - 1)
            });
    }
    function firePattern(x, y, f, state2) {
      const st = state2 || {};
      if (f.pat === 'aim' || f.pat === 'fan') {
        const base = f.pat === 'aim' ? aimAt(x, y) : 90;
        for (let i = 0; i < f.n; i++)
          addBullet(x, y, base + (i - (f.n - 1) / 2) * f.spread + (st.off || 0) + (f.off || 0), f.spd, f.kind, f.col);
      } else if (f.pat === 'ring') {
        const off = f.off != null ? f.off : (rnd() * 360) / f.n;
        for (let i = 0; i < f.n; i++) addBullet(x, y, off + (i * 360) / f.n, f.spd, f.kind, f.col);
      } else if (f.pat === 'wall') {
        // 가로 한 줄 탄 벽 (곧게 내려옴, 옆으로 돌아 피함)
        for (let i = 0; i < f.n; i++) addBullet(x + (i - (f.n - 1) / 2) * f.gap, y, 90, f.spd, f.kind, f.col);
      } else if (f.pat === 'mix') {
        const off = (rnd() * 360) / f.n;
        for (let i = 0; i < f.n; i++) addBullet(x, y, off + (i * 360) / f.n, f.spd, 'big', 1);
        const a = aimAt(x, y);
        for (let i = 0; i < f.fastN; i++) addBullet(x, y, a + (i - (f.fastN - 1) / 2) * f.fastSpread, f.fastSpd, 'small', 0);
      }
    }
    const INKT = 0.55; // v52 E2: 먹 번짐 초
    function inkAway() {
      if (bullets.items.length) G.inkB = { t: G.t, it: bullets.items.map((b) => [b.x, b.y, b.long ? b.ang : 0, SPR.bullet[b.k + b.c]]) };
    } // 그림 전용: 난수·효과 목록을 안 씀
    function drawInkB() {
      const q = G.inkB;
      if (!q) return;
      const k = (G.t - q.t) / INKT;
      if (k >= 1 || k < 0) {
        G.inkB = null;
        return;
      }
      const im = IMG.fxShotB,
        fr = Math.min(3, (k * 4) | 0),
        a0 = Math.max(0, 1 - k * 2.2),
        a1 = 0.8 * (1 - k * k);
      for (const [x, y, ang, sp] of q.it) {
        const ink = sp && inkOf(sp.c);
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(ang);
        if (im && !FXLOW) {
          const z = (sp ? Math.max(sp.w, sp.h) : 16) * (1.5 + 0.9 * k);
          ctx.globalAlpha = a1;
          ctx.drawImage(im, fr * 256, 2 * 256, 256, 256, -z / 2, -z / 2, z, z);
        } // 먹 번짐(처치 때 쓰는 그림)
        if (ink && (a0 > 0 || FXLOW)) {
          const g = 1 + 0.5 * k;
          ctx.globalAlpha = FXLOW ? 0.7 * (1 - k) : 0.8 * a0;
          ctx.drawImage(ink, (-sp.w * g) / 2, (-sp.h * g) / 2, sp.w * g, sp.h * g);
        } // 탄 모양 먹 자국(색이 바로 빠져 살아 있는 탄으로 안 보임)
        ctx.restore();
      }
    }
    function clearBullets(toScore) {
      for (const b of bullets.items) {
        if (toScore) G.score += 10;
        if (rnd() < 0.35 && fx.items.length < 200) addFx(b.x, b.y, 'pop', 0.2, 4);
      }
      bullets.clear();
    }

    // ── 효과 ───────────────────────────────────────────────────
    function addFx(x, y, kind, life, r) {
      if (fx.items.length >= 215 || (FXLOW && (kind === 'hit' || kind === 'splash' || kind === 'orbget' || kind === 'pop'))) return;
      const f = fx.get();
      f.x = x;
      f.y = y;
      f.kind = kind;
      f.life = life;
      f.t = 0;
      f.r = r;
    }
    function emphasis(kind, x, y) {
      G.emph.push({ kind, x, y, t: 0, life: 0.25 });
    } // 먹 강조 0.25초

    // ── 적 만들기 ───────────────────────────────────────────────
    function spawnEnemy(kind, opt) {
      const def = D.ENEMIES[kind];
      const e = enemies.get();
      for (const k in e) delete e[k];
      const hpk = ST().zakoHp || 1; // 뒤 폭일수록 잡몹이 단단함 (스테이지 1은 1)
      Object.assign(e, {
        id: eid++,
        kind,
        def,
        hp: def.hp * hpk,
        maxhp: def.hp * hpk,
        r: def.r,
        t: 0,
        flash: 0,
        move: opt.move,
        spd: opt.spd || 100,
        x: opt.x,
        y: opt.y != null ? opt.y : -24,
        x0: opt.x,
        amp: opt.amp || 0,
        stopY: (opt.stopY || 0.2) * H,
        stay: opt.stay || 4,
        phase: 0,
        hidden: false,
        alpha: 1,
        fire: opt.fire ? D.FIRE[opt.fire] : null,
        fireT: 0,
        fireN: 0,
        path: null,
        dist: 0,
        entered: false,
        vx: 0,
        vy: opt.spd || 100
      });
      if (e.fire) {
        e.fireT = e.fire.first;
        if (opt.fireP != null && rnd() > opt.fireP) e.fire = null;
      }
      if (opt.esc) e.esc = opt.esc;
      if (opt.move === 'appear') {
        e.hidden = true;
        e.alpha = 0;
        e.t2 = 0;
      } // 0.7초 동안 나타남 (맞지도 닿지도 않음)
      if (opt.move === 'aimdive') {
        const a = Math.atan2(P.y - hoy() - e.y, P.x - e.x);
        e.vx = Math.cos(a) * e.spd;
        e.vy = Math.max(Math.sin(a) * e.spd, e.spd * 0.55);
      }
      if (opt.move === 'line') {
        const pts = D.PATHS[opt.path].map(([px, py]) => [px * W, py * H]);
        const seg = [];
        let tot = 0;
        for (let i = 1; i < pts.length; i++) {
          const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
          seg.push(l);
          tot += l;
        }
        e.path = { pts, seg, tot };
        e.x = pts[0][0];
        e.y = pts[0][1];
      }
      return e;
    }

    function runEvent(ev) {
      if (ev.wave) G.wave = Math.max(G.wave, ev.wave);
      if (ev.mid) {
        spawnMidboss();
        return;
      }
      if (ev.boss) {
        G.warnT = 2.6;
        G.block = 'boss';
        G.reachedBoss = true;
        return;
      }
      const base = {
        y: ev.y != null ? ev.y * H : undefined,
        move: ev.move,
        spd: ev.spd,
        amp: ev.amp,
        stopY: ev.stopY,
        stay: ev.stay,
        fire: ev.fire,
        fireP: ev.fireP,
        path: ev.path
      };
      if (ev.sp === 'col')
        for (let i = 0; i < ev.n; i++) G.pending.push({ at: G.t + i * ev.gap, kind: ev.e, opt: { ...base, x: ev.x * W } });
      else if (ev.sp === 'row') for (const x of ev.xs) G.pending.push({ at: G.t, kind: ev.e, opt: { ...base, x: x * W } });
      else if (ev.sp === 'line')
        for (let i = 0; i < ev.n; i++) G.pending.push({ at: G.t + i * ev.gap, kind: ev.e, opt: { ...base, move: 'line', x: 0 } });
      else if (ev.sp === 'one') G.pending.push({ at: G.t, kind: ev.e, opt: { ...base, x: ev.x * W } });
    }

    // ── 중간 보스 / 보스 ────────────────────────────────────────
    function spawnMidboss() {
      const M = ST().mid;
      G.mid = {
        def: M,
        x: W / 2,
        y: -50,
        bx: W / 2,
        hp: M.hp,
        maxhp: M.hp,
        r: M.r,
        t: 0,
        pi: 0,
        pt: 0,
        fired: 0,
        flash: 0,
        leaving: false,
        bl: 0,
        nbx: 0,
        alpha: 1
      };
      G.block = 'mid';
      G.reachedMid = true;
      sfx('mid');
      emphasis('boss', W / 2, H * 0.2);
      G.label = { text: M.name, t: 0, life: 1.8 };
    }
    function spawnBoss() {
      const B = ST().boss;
      const bh = B.hp * ((G.bossOnly && BOSS1 && BOSS1.hpK) || 1) * bhCfg().hpK; // v36 D: ×난이도 체력.   // v31: 보스만 판은 체력 배율(하늘 길 시험)
      G.boss = {
        def: B,
        x: W / 2,
        y: -80,
        hp: bh,
        maxhp: bh,
        r: B.r,
        t: 0,
        phase: 0,
        pause: 0,
        flash: 0,
        s: {},
        alpha: 1,
        decoys: null,
        fadeT: 0,
        fanT: 1.2,
        fanN: 0,
        spin: 0,
        spT: 0,
        aimT: 1.5,
        slamT: 1.6,
        warn: 0,
        warnMax: 0.6,
        rainT: 0,
        entering: true,
        club: 0
      };
      emphasis('boss', W / 2, H * 0.19);
      G.label = { text: B.name, sub: B.phases[0].name, t: 0, life: 2.6, big: true, boss: true };
      sfx('boss', B.key);
    }

    // v31 번개 수정: 피해를 받을 수 있는 보스·중간 보스만 노리고 맞힘 (쉬는·사라지는·등장 중 보스, 떠나는 중간 보스는 탄이 그냥 지나감)
    function bossOk() {
      const b = G.boss;
      return !!b && !b.entering && !(b.pause > 0) && !(b.fadeT > 0) && !G.result;
    }
    function midOk() {
      const m = G.mid;
      return !!m && !m.leaving && m.y >= 10 && m.alpha > 0.5;
    }
    function damageMid(d) {
      const m = G.mid;
      if (!m || m.leaving || m.y < 10) return;
      m.hp -= d;
      m.flash = 0.06;
      if (m.hp <= 0) {
        const M = m.def;
        G.score += M.score;
        P.gauge = Math.min(PL.gaugeMax, P.gauge + M.gauge * P.gk);
        for (let i = 0; i < M.orb; i++) dropOrb(m.x, m.y);
        for (let i = 0; i < 14; i++) addFx(m.x + (rnd() - 0.5) * 60, m.y + (rnd() - 0.5) * 50, 'ink', 0.4, 10 + rnd() * 12);
        clearBullets(true);
        G.mid = null;
        endMid();
      }
    }
    function endMid() {
      G.block = null;
      G.seg = 'B';
      G.segT = 0;
      G.ev = 0;
    }

    function damageBoss(d, type) {
      const b = G.boss;
      if (!b || b.entering || b.pause > 0 || G.result || b.fadeT > 0) return;
      G.dAll = (G.dAll || 0) + d;
      if (P.mod) G.dMod = (G.dMod || 0) + d; // v40 시험 숫자: 보스에 넣은 피해 · 구슬 든 동안 몫 (값만 셈)
      if (b.def.key === 'bulgasari' && b.phase === 1 && b.s.armor > 0) {
        // 쇠 갑옷: 갑옷이 먼저 받음. 물줄기는 갑옷에 덜 들지만 몸까지 꿰뚫음
        const p = b.def.p2,
          w = type === 'water';
        b.s.armor -= d * (w ? p.waterArmor : 1);
        b.s.af = 0.06;
        d *= w ? p.waterLeak : p.leak;
        if (b.s.armor <= 0) {
          b.s.armor = 0;
          emphasis('boss', b.x, b.y);
          for (let i = 0; i < 12; i++) addFx(b.x + (rnd() - 0.5) * 90, b.y + 20 + (rnd() - 0.5) * 40, 'ink', 0.4, 10);
          G.label = { text: '쇠 갑옷이 깨졌다', t: 0, life: 1.4 };
          G.shake = 0.15;
        }
      }
      b.hp -= d;
      b.flash = 0.05;
      const ratio = b.hp / b.maxhp,
        ph = b.def.phases;
      if (b.hp <= 0) {
        bossDie();
        return;
      }
      if (b.phase < ph.length - 1 && ratio <= ph[b.phase].until) {
        b.phase++;
        heroPip();
        b.pause = 1.4;
        emphasis('boss', b.x, b.y); // v52 E2: 날아오던 탄은 그대로 날아감
        b.phT = 1.0;
        G.hitstop = 0.14;
        G.shake = 0.3;
        for (let i = 0; i < 12; i++) addFx(b.x + (frnd() - 0.5) * 100, b.y + (frnd() - 0.5) * 80, 'splash', 0.5, 30 + frnd() * 30);
        addFx(b.x, b.y, 'inkring', 0.6, b.r * 4);
        addFx(b.x, b.y - 10, 'stroke', 0.5, b.r * 4.2);
        for (let i = 0; i < 6; i++) dropOrb(b.x, b.y);
        G.label = { text: ph[b.phase].name, t: 0, life: 1.6 };
        sfx('phase', b.phase);
        b.fanT = 0.6;
        b.slamT = 1.0;
        b.warn = 0;
        b.aimT = 1.4;
        b.spT = 0;
        b.s = {};
        b.decoys = null;
        b.alpha = 1;
        b.fadeT = 0;
        b.atkT = 0;
        b.hold = false;
      }
    }
    // 골드 (합본에서 opts.gold 가 있을 때만): 폭을 깨면 첫 깸 보상 또는 다시 깸(점수 ÷ 100), 지면 점수 ÷ 200
    function payGold(clear) {
      if (!GOLD || api.headless) return 0;
      const R = D.GOLDR,
        sc = Math.max(0, G.score - G.score0);
      let n = 0,
        why = '';
      if (clear && !Save.data.firstClear[G.si]) {
        n = R.first[G.si] || 0;
        Save.data.firstClear[G.si] = true;
        why = 'shoot_first_' + (G.si + 1);
      } else if (clear) {
        n = Math.min(R.replayMax, Math.floor(sc / R.replayDiv));
        why = 'shoot_replay_' + (G.si + 1);
      } else {
        n = Math.min(R.failMax, Math.floor(sc / R.failDiv));
        why = 'shoot_fail_' + (G.si + 1);
      }
      if (n > 0) {
        try {
          GOLD.add(n, why);
        } catch (e) {
          /* 진행 */
        }
        G.goldRun += n;
        G.label = { text: '엽전 +' + n + (OPTS.trial ? ' (시험 — 안 받음)' : ''), t: 0, life: 1.4 };
      } // K: 시험 모드는 홈에서 저장을 되돌리므로 받는다고 보이지 않게
      return n;
    }
    function bossDie() {
      const b = G.boss;
      G.score += b.def.score;
      for (let i = 0; i < 26; i++) addFx(b.x + (rnd() - 0.5) * 110, b.y + (rnd() - 0.5) * 90, 'ink', 0.5, 12 + rnd() * 18);
      for (let i = 0; i < 8; i++) addFx(b.x + (frnd() - 0.5) * 120, b.y + (frnd() - 0.5) * 90, 'splash', 0.7, 40 + frnd() * 40);
      addFx(b.x, b.y, 'inkring', 0.8, b.r * 5);
      clearBullets(true);
      emphasis('boss', b.x, b.y);
      G.hitstop = 0.3;
      G.shake = 0.45;
      G.ghost = { x: b.x, y: b.y, t: 0, si: G.si, yOff: b.def.art.yOff };
      G.boss = null;
      G.cleared = G.si + 1;
      G.result = G.si < D.STAGES.length - 1 && !api.oneStage && !G.bossOnly ? 'stage' : 'clear';
      G.endT = 2.2; // oneStage = 봇 시험용(그 폭만)
      if (G.result === 'clear' && G.si === D.STAGES.length - 1 && !api.oneStage) {
        G.endT = 5.6;
        G.finale = { t: 0, x: b.x, y: b.y };
      } // 끝 연출: 느린 먹 번짐 → 병풍이 고요해짐 → 끝 그림
      P.invul = 99;
      sfx(G.result === 'clear' ? 'clear' : 'stage', G.si + 1);
      // 깬 스테이지 저장 (이어 하기). 봇 시험(그리지 않음) 때는 저장하지 않음
      if (!api.headless) {
        payGold(true);
        Save.data.stage = Math.max(Save.data.stage, G.si + 1);
        Save.save();
      }
    }
    // 병풍 폭 넘김 (1.6초, 가운데에서 스테이지 바뀜)
    function beginTrans() {
      G.result = null;
      G.trans = { t: 0, dur: 1.6, swapped: false, from: G.si };
      P.invul = 99;
    }

    function dropOrb(x, y) {
      if (orbs.items.length >= 145) return;
      const o = orbs.get();
      o.x = x + (rnd() - 0.5) * 16;
      o.y = y + (rnd() - 0.5) * 16;
      o.vx = (rnd() - 0.5) * 90;
      o.vy = -60 - rnd() * 70;
      o.t = 0;
    }
    function killEnemy(i) {
      const e = enemies.items[i],
        d = e.def;
      G.score += d.score;
      G.killed++;
      P.gauge = Math.min(PL.gaugeMax, P.gauge + d.gauge * P.gk);
      let n = d.orb;
      if (n < 1) n = rnd() < n ? 1 : 0;
      for (let k = 0; k < n; k++) dropOrb(e.x, e.y);
      addFx(e.x, e.y, 'splash', 0.36, e.r * 2.6);
      addFx(e.x + (rnd() - 0.5) * 10, e.y + (rnd() - 0.5) * 10, 'ink', 0.22, e.r * 0.6);
      if (e.r >= 17 && G.hitstop <= 0) G.hitstop = 0.035; // 단단한 적은 아주 짧게 멈춤
      if (e.esc) bv2Kill(e);
      sfx('kill', e.kind);
      enemies.kill(i);
    }

    // ── 플레이어 ────────────────────────────────────────────────
    function setLevel() {
      P.lv = P.orbs >= PL.powerNeed[2] ? 3 : P.orbs >= PL.powerNeed[1] ? 2 : 1;
    }
    function playerHit() {
      if (P.invul > 0 || P.dead || G.result || G.trans) return;
      P.lives--;
      G.deaths++;
      G.deathLog.push([
        +G.t.toFixed(1),
        G.lastCause || '?',
        's' + (G.si + 1) + ':' + (G.boss ? 'boss' + G.boss.phase : G.mid ? 'mid' : 'w' + G.wave)
      ]);
      G.lastCause = '';
      addFx(P.x, P.y, 'ink', 0.45, 26);
      addFx(P.x, P.y, 'ring', 0.4, 30);
      G.hurtFx = 0.5;
      if (!api.headless) G.hitstop = Math.max(G.hitstop || 0, 0.08); // v35 B-3: 붉은 가장자리·목숨 강조·짧은 멈칫(봇은 끔)
      clearBullets(false);
      P.orbs = Math.max(0, P.orbs - Math.max(0, PL.powerLossOnHit - (P.keepOrb || 0)));
      setLevel();
      for (let k = 0; k < 4; k++) dropOrb(P.x, P.y - 20);
      if (P.lives <= 0) {
        P.dead = true;
        G.result = 'fail';
        G.endT = 1.6;
        sfx('fail');
        return;
      }
      sfx('hurt');
      P.dead = true;
      P.respawnT = PL.respawnBlank;
    }
    // v48 화신(js/hero.js): 보스만 판에서. 여의주 need 개면 필살 버튼이 화신 — 보스가 나오는 중·쉬는 중에는 안 눌림(낭비 방지)
    const HF = window.HeroFX && window.HeroFX.on ? window.HeroFX : null;
    const heroFull = () => !!(HF && BOSS1 && G && (G.pip || 0) >= HF.C.need),
      heroOk = () => heroFull() && !G.hero && !G.sp && !P.dead && bossOk();
    function heroPip() {
      if (!HF || !BOSS1 || (G.pip || 0) >= HF.C.need) return;
      G.pip = (G.pip || 0) + 1;
      if (G.pip >= HF.C.need && !G.heroTip) G.heroTip = 1;
    }
    function heroStart() {
      if (!heroOk()) return false;
      G.pip = 0;
      G.heroTip = 2;
      G.heroes = (G.heroes || 0) + 1;
      G.hero = HF.start(P.id, P.gauge);
      (G.heroT || (G.heroT = [])).push([+G.t.toFixed(1), G.boss.phase, +(G.boss.hp / G.boss.maxhp).toFixed(2)]);
      P.invul = Math.max(P.invul, HF.C.dur + HF.C.inv);
      G.label = null;
      G.shake = Math.max(G.shake || 0, 0.2);
      sfx('special', P.dr.special.kind);
      return true;
    }
    function heroStep(dt) {
      const h = G.hero,
        C = HF.C;
      P.gauge = h.g0;
      clearNear(P.x, P.y, C.clrBoss);
      for (let i = enemies.items.length - 1; i >= 0; i--) {
        const e = enemies.items[i];
        if (!e.hidden && e.y > -10) {
          e.hp -= 40 * dt;
          if (e.hp <= 0) killEnemy(i);
        }
      }
      const tg = () =>
        (G.boss ? [{ x: G.boss.x, y: G.boss.y }] : []).concat(
          enemies.items
            .filter((e) => !e.hidden && e.y > 0)
            .slice(0, 2)
            .map((e) => ({ x: e.x, y: e.y }))
        );
      const end = HF.step(
        h,
        dt,
        () => {
          const t = tg();
          if (G.boss && !G.result) damageBoss(G.boss.maxhp * C.bossHit);
          return t;
        },
        () => {
          if (!bossOk()) return null;
          const t = tg();
          G.shake = Math.max(G.shake || 0, 0.35);
          sfx('phase', 2);
          damageBoss(G.boss.maxhp * C.bossFin);
          return t;
        }
      );
      if (end || G.result) G.hero = null;
    }
    function heroFx(layer) {
      if (!HF || !BOSS1) return;
      HF.layer(
        ctx,
        layer,
        { mode: 'boss', x0: 0, y0: 0, w: W, h: H, u: 1, now: G.t, low: FXLOW },
        G.hero,
        { x: P.x, y: P.y },
        { A: IMG.fxSpA, D: IMG[P.id], near: () => (G.boss ? { x: G.boss.x, y: G.boss.y } : null) }
      );
    }
    function useSpecial() {
      if (state === 'play' && P && G && !G.result && !G.trans) {
        if (G.hero) return false;
        if (heroFull()) return heroStart();
      }
      if (state !== 'play' || !P || P.dead || G.result || G.trans || G.sp || P.gauge < PL.gaugeMax) return false;
      const sp =
        G.bossOnly && window.SKYCARD && window.SKYCARD.ultB
          ? window.SKYCARD.ultB(P.id, P.dr.special)
          : P.dr.special; /* v53: 하늘 길 보스전만 필살 조정(?oldult2 면 그대로) */
      P.gauge = 0;
      G.specials++;
      heroPip();
      G.sp = { kind: sp.kind, t: 0, dur: sp.dur, def: sp, hitIds: {} };
      P.invul = Math.max(P.invul, sp.invul);
      emphasis('sp', P.x, P.y);
      sfx('special', sp.kind);
      let near = 0;
      if (CLR64) {
        if (sp.kind === 'vortex')
          for (const t of bullets.items) near += Math.hypot(t.x - P.x, t.y - Math.max(90, P.y + sp.oy)) < sp.r; // 먹 소용돌이는 삼킨 만큼 되쏘므로, 삼켰을 탄 수는 그대로 셈(피해가 줄지 않게)
        inkAway();
        clearBullets(true);
      }
      if (sp.kind === 'firesea') {
        clearBullets(true);
        for (let i = enemies.items.length - 1; i >= 0; i--) {
          const e = enemies.items[i];
          if (e.y > -10) {
            e.hp -= sp.hit;
            e.flash = 0.1;
            if (e.hp <= 0) killEnemy(i);
          }
        }
        damageMid(sp.hit * 3);
        damageBoss(sp.bossHit);
      }
      if (sp.kind === 'shield') {
        clearNear(P.x, P.y, sp.r + 20);
      } // 회오리 방패
      if (sp.kind === 'beam') {
        clearNear(P.x, P.y, 70);
      } // 오색 광선
      if (sp.kind === 'vortex') {
        G.sp.x = P.x;
        G.sp.y = Math.max(90, P.y + sp.oy);
        G.sp.eaten = near;
        clearNear(P.x, P.y, 60);
      } // 먹 소용돌이: 용 앞에 생김
      if (sp.kind === 'storm') {
        // 번개 폭풍: 먼저 용 둘레 적탄을 지움
        clearNear(P.x, P.y, sp.startClearR);
        G.sp.next = 0.05;
      }
      return true;
    }
    function clearNear(x, y, r) {
      for (let i = bullets.items.length - 1; i >= 0; i--) {
        const t = bullets.items[i];
        if ((t.x - x) ** 2 + (t.y - y) ** 2 < r * r) {
          G.score += 10;
          if (rnd() < 0.3) addFx(t.x, t.y, 'pop', 0.18, 4);
          bullets.kill(i);
        }
      }
    }

    // ── 입력: 끌기 상대 이동 · 키보드 ─────────────────────────────
    let drag = null;
    // v52c: 보스전 왼쪽 위 기술 칩 — 짧게 누르면 '지닌 기술' 창. HB = 누르는 자리(게임 좌표)
    let HB = null,
      tapS = null,
      heldQ = false;
    const inHB = (e) => {
      if (!HB) return false;
      const r = cv.getBoundingClientRect(),
        x = (e.clientX - r.left - ox) / scale,
        y = (e.clientY - r.top - oy) / scale;
      return x >= HB[0] && y >= HB[1] && x <= HB[0] + HB[2] && y <= HB[1] + HB[3];
    };
    function openHeldQ() {
      if (state !== 'play' || paused || !G || G.result || !BOSS1 || !BOSS1.held) return;
      setPause(true);
      if (!paused) return;
      pauseLayer.classList.remove('on');
      heldQ = true;
      BOSS1.held(() => {
        if (heldQ) setPause(false);
      });
    } // 창이 떠 있는 동안 화면이 가려지면(blur) heldQ 가 풀려, 닫았을 때 멈춤 창이 남음
    function drawChips() {
      const C = BOSS1 && G.bossOnly && BOSS1.held && BOSS1.chips;
      if (!C || !C.length) {
        HB = null;
        return;
      }
      const z = 22,
        x0 = 6,
        y0 = 57;
      let x = x0;
      ctx.save();
      ctx.globalAlpha = 0.9;
      ctx.lineWidth = 1;
      for (const q of C) {
        ctx.fillStyle = 'rgba(246,238,219,0.92)';
        ctx.fillRect(x, y0, z, z);
        if (q[0]) ctx.drawImage(q[0], q[1] + 13, q[2] + 13, 70, 70, x + 1.5, y0 + 1.5, z - 3, z - 3);
        ctx.strokeStyle = INK;
        ctx.strokeRect(x, y0, z, z);
        x += z + 3;
      }
      ctx.fillStyle = 'rgba(246,238,219,0.92)';
      ctx.fillRect(x, y0, 11, z);
      ctx.strokeRect(x, y0, 11, z);
      txt('›', x + 5.5, y0 + z / 2, 14, SEAL, 'center', true);
      x += 11;
      ctx.restore();
      const m = 46 / scale;
      HB = [0, y0 - 4, Math.max(m, x + 5), Math.max(m, z + 8)];
    }
    cv.addEventListener('pointerdown', (e) => {
      if (state !== 'play' || paused) return;
      tapS = !drag && inHB(e) ? { id: e.pointerId, t: e.timeStamp } : null; // v52c
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
      try {
        cv.setPointerCapture(e.pointerId);
      } catch (er) {
        /* 무시 */
      }
      e.preventDefault();
    });
    cv.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.id || state !== 'play' || !P) return;
      if (tapS) {
        if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) <= 10) return;
        tapS = null;
      } // v52c: 칩 위에서 10px 넘게 끌면 전처럼 이동
      const dk = P.dr.dragK || PL.dragH,
        dx = ((e.clientX - drag.x) / scale) * dk,
        dy = ((e.clientY - drag.y) / scale) * dk;
      drag.x = e.clientX;
      drag.y = e.clientY;
      if (!P.dead) {
        P.x += dx;
        P.y += dy;
        clampP();
      }
      e.preventDefault();
    });
    const endDrag = (e) => {
      if (drag && e.pointerId === drag.id) drag = null;
    };
    cv.addEventListener('pointerup', (e) => {
      const s = tapS;
      endDrag(e);
      if (!s || e.pointerId !== s.id) return;
      tapS = null;
      if (e.timeStamp - s.t <= 500 && inHB(e)) openHeldQ();
    });
    cv.addEventListener('pointercancel', (e) => {
      tapS = null;
      endDrag(e);
    });
    spBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (!paused) useSpecial();
    });
    const pauseBtn = $id('pauseBtn'),
      pauseLayer = $id('pauseLayer');
    function setPause(on) {
      if (state !== 'play' || (G && G.result)) on = false;
      paused = !!on;
      drag = null;
      tapS = null;
      heldQ = false;
      last = 0;
      acc = 0;
      for (const k in keys) keys[k] = false;
      pauseLayer.classList.toggle('on', paused);
      $id('pHeldBtn').style.display = BOSS1 && BOSS1.held ? '' : 'none';
      if (paused) $id('pHomeBtn').textContent = BOSS1 && BOSS1.noEnd ? '여기서 마치기' : '홈으로'; // X2: 2바퀴째부터는 지금까지를 깸으로 끝냄
    }
    pauseBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      setPause(true);
    });
    $id('resumeBtn').addEventListener('click', () => setPause(false));
    $id('pauseX').addEventListener('click', () => setPause(false));
    $id('pHeldBtn').addEventListener('click', () => {
      if (BOSS1 && BOSS1.held) BOSS1.held();
    }); // v52 E1: 1부와 같은 '지닌 기술' 창(index.html #held)
    $id('pRetryBtn').addEventListener('click', () => {
      setPause(false);
      chosen = P ? P.id : chosen;
      startFromSelect();
    });
    $id('pBackBtn').addEventListener('click', () => {
      setPause(false);
      showSelect();
    });
    on(window, 'keydown', (e) => {
      keys[e.code] = true;
      if (e.code === 'Space') {
        e.preventDefault();
        if (state === 'play' && !paused) useSpecial();
      }
      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (state === 'play') setPause(!paused);
      }
      if (e.code === 'Enter' && state === 'select') startFromSelect();
    });
    on(window, 'keyup', (e) => {
      keys[e.code] = false;
    });
    const PY_MAX = H - 56; // v25 a2: 판정점 아래 한계 (전: H-14 → 몸 대부분이 아래 틀 밑). a1 의 H-80 은 둔한 봇 깸 -5%p라 총괄 결정으로 절충 — 머리·몸통은 틀 안, 꼬리 끝만 걸침
    function clampP() {
      P.x = Math.max(10, Math.min(W - 10, P.x));
      P.y = Math.max(44, Math.min(PY_MAX, P.y));
    }

    // ── 갱신 ────────────────────────────────────────────────────
    const DT = 1 / 60;
    const api = { ctl: null, onStep: null };
    // v25 소리 갈고리: 합본이 opts.sfx(name, arg) 를 주면 부름(지금은 아무 소리 안 냄 — 소리 묶음 때 연결). 그리지 않는 봇 시험 중에는 부르지 않음. 게임 계산과 무관
    //   이름: shoot(용 id) · hurt · fail · kill(적 종류) · special(필살 종류) · mid · boss(보스 key) · phase(단계 번호) · stage(폭 깸, 폭 번호) · clear(여섯 폭 끝)
    function sfx(name, arg) {
      if (!OPTS.sfx || api.headless) return;
      try {
        OPTS.sfx(name, arg);
      } catch (e) {
        /* 소리 쪽 오류가 게임을 멈추지 않게 */
      }
    }

    function update(dt) {
      if (G.hitstop > 0) {
        G.hitstop -= dt;
        for (let i = fx.items.length - 1; i >= 0; i--) {
          const f = fx.items[i];
          if (f.kind === 'splash') {
            f.t += dt * 0.5;
            if (f.t >= f.life) fx.kill(i);
          }
        }
        return;
      }
      G.t += dt;
      G.scroll += ST().scroll * dt;
      if (api.onStep) api.onStep();
      if (BOSS1 && G.bossOnly && BOSS1.assist && BOSS1.assist.length && G.boss && !P.dead) assistStep(dt); // v34 하늘 길: 보조 공격
      if (G.trans) {
        // 병풍 폭 넘김: 적·탄 없음, 용만 움직임
        const tr = G.trans;
        tr.t += dt;
        if (!tr.swapped && tr.t >= tr.dur / 2) {
          tr.swapped = true;
          nextStage();
        }
        if (api.ctl && !P.dead) {
          P.x += api.ctl.vx * dt;
          P.y += api.ctl.vy * dt;
          clampP();
        }
        for (let i = fx.items.length - 1; i >= 0; i--) {
          const f = fx.items[i];
          f.t += dt;
          if (f.t >= f.life) fx.kill(i);
        }
        if (tr.t >= tr.dur) {
          G.trans = null;
          P.invul = 1.6;
          G.label = { text: ST().name, t: 0, life: 2.4, big: true };
        }
        return;
      }

      // 플레이어 이동
      if (!P.dead) {
        let mx = 0,
          my = 0;
        if (keys.ArrowLeft || keys.KeyA) mx -= 1;
        if (keys.ArrowRight || keys.KeyD) mx += 1;
        if (keys.ArrowUp || keys.KeyW) my -= 1;
        if (keys.ArrowDown || keys.KeyS) my += 1;
        if (mx || my) {
          const l = Math.hypot(mx, my);
          P.x += (mx / l) * P.dr.speed * dt;
          P.y += (my / l) * P.dr.speed * dt;
        }
        if (api.ctl) {
          P.x += api.ctl.vx * dt;
          P.y += api.ctl.vy * dt;
          if (api.ctl.bomb) {
            api.ctl.bomb = false;
            useSpecial();
          }
        }
        clampP();
      } else if (!G.result) {
        P.respawnT -= dt;
        if (P.respawnT <= 0) {
          P.dead = false;
          P.x = W / 2;
          P.y = PY_MAX;
          P.invul = PL.invul + (P.invAdd || 0);
          P.gauge = Math.max(P.gauge, PL.gaugeOnRespawn);
        }
      }
      const v = (P.x - P.lastX) / dt;
      P.mvx += (v - P.mvx) * Math.min(1, dt * 10);
      P.lastX = P.x;
      P.invul = Math.max(0, P.invul - dt);
      G.hurtFx = Math.max(0, (G.hurtFx || 0) - dt);
      P.gauge = Math.min(PL.gaugeMax, P.gauge + PL.gaugePerSec * dt * P.gk);
      if (P.dr.shot.cycle) {
        P.cT = (P.cT || 0) + dt;
        if (P.cT >= P.dr.shot.every) {
          P.cT = 0;
          P.ci = ((P.ci || 0) + 1) % P.dr.shot.cycle.length;
        }
      } // 청룡: 기운 바꿈

      // 자동 연사
      if (G.heroTip === 1 && !G.label && bossOk()) {
        G.heroTip = 2;
        G.label = { text: '여의주 셋 — 화신!', t: 0, life: 1.6 };
      }
      if (G.hero) heroStep(dt);
      if (!P.dead && !G.result && !G.hero) {
        P.shotT -= dt;
        if (P.shotT <= 0) {
          const sh = curShot(),
            L = sh.lv[P.lv - 1];
          const favK =
            (ST().fav === P.id && ST().favK ? ST().favK : 1) *
            (P.dr.shot.cycle ? P.dr.shot.k : 1) *
            ((ST().assist && ST().assist[P.id]) || 1) *
            P.pw; // 상성 ×favK (스테이지 1은 없음) · 청룡은 빌린 기운 ×k · assist = 그 폭에서 너무 약한 용 보정(바닥 0.2)
          P.shotT += 1 / (sh.rate * (P.rateK || 1));
          sfx('shoot', P.id);
          const n0 = shots.items.length;
          if (sh.lv[0].ang && !L.bend) {
            for (let i = 0; i < L.ang.length; i++) {
              if (shots.items.length > 290) break;
              const a = (-90 + L.ang[i]) * RAD,
                s = shots.get();
              s.x = P.x + L.ang[i] * 0.25;
              s.y = P.y - 26;
              s.vx = Math.cos(a) * L.spd;
              s.vy = Math.sin(a) * L.spd;
              s.dmg = L.dmg * favK;
              s.type = 'fire';
              s.w = 4;
              s.hits.length = 0;
            }
          } else if (L.bend) {
            // 풍룡: 바깥으로 나갔다 안쪽으로 휘어 들어오는 바람 칼날 (적 2마리 꿰뚫음)
            const tB = G.boss && !G.boss.entering ? G.boss : G.mid,
              wf = tB ? Math.max(160, Math.min(L.focus, P.y - tB.y)) : L.focus; // 보스·중간 보스가 있으면 그 높이에서 모임
            for (let i = 0; i < L.ang.length; i++) {
              if (shots.items.length > 290) break;
              const a = (-90 + L.ang[i]) * RAD,
                s = shots.get();
              s.x = P.x + L.ang[i] * 0.3;
              s.y = P.y - 22;
              s.vx = Math.cos(a) * L.spd;
              s.vy = Math.sin(a) * L.spd;
              s.dmg = L.dmg * favK;
              s.type = 'wind';
              s.w = 6;
              s.hits.length = 0;
              s.side = L.ang[i] < 0 ? 1 : -1;
              s.turn = 2 * Math.abs(L.ang[i]);
              s.bend = (s.turn * L.spd) / wf;
              s.pierce = L.pierce;
              s.life = 0; // focus 거리 앞에서 가운데로 모였다가 엇갈려 곧게 감
            }
          } else if (L.orbs) {
            // 흑룡: 느리고 센 검은 구슬
            for (let i = 0; i < L.orbs; i++) {
              if (shots.items.length > 290) break;
              const a = (-90 + (i - (L.orbs - 1) / 2) * L.spread) * RAD,
                s = shots.get();
              s.x = P.x + (i - (L.orbs - 1) / 2) * 10;
              s.y = P.y - 26;
              s.vx = Math.cos(a) * L.spd;
              s.vy = Math.sin(a) * L.spd;
              s.dmg = L.dmg * favK;
              s.type = 'dark';
              s.w = L.w;
              s.hits.length = 0;
              s.life = 0;
            }
          } else if (L.bolts) {
            // 뇌룡: 쫓아가는 번개
            for (let i = 0; i < L.bolts; i++) {
              if (shots.items.length > 290) break;
              const off = i - (L.bolts - 1) / 2,
                a = (-90 + off * 22) * RAD,
                s = shots.get();
              s.x = P.x + off * 9;
              s.y = P.y - 24;
              s.vx = Math.cos(a) * L.spd;
              s.vy = Math.sin(a) * L.spd;
              s.dmg = L.dmg * favK;
              s.type = 'elec';
              s.w = 4;
              s.hits.length = 0;
              s.life = 0;
              s.tgt = null;
              s.retT = 0;
              s.chain = L.chain;
            }
          } else {
            for (let i = 0; i < L.lines; i++) {
              if (shots.items.length > 290) break;
              const s = shots.get();
              s.x = P.x + (i - (L.lines - 1) / 2) * L.gap;
              s.y = P.y - 30;
              s.vx = 0;
              s.vy = -L.spd;
              s.dmg = L.dmg * favK;
              s.type = 'water';
              s.w = L.w;
              s.hits.length = 0;
              s.vid = ++vidSeq; // vid: 그림 전용 번호(탄마다 물줄기 모양이 달라짐, 판정과 무관)
            }
          }
          const bl = !!P.dr.shot.cycle;
          for (let i = n0; i < shots.items.length; i++) {
            shots.items[i].sd = sh;
            shots.items[i].blue = bl;
          }
          if (!OLDNEAR) nearZako(n0); // v54-A
          for (let i = n0; i < shots.items.length; i++) {
            shots.items[i].pc = 0;
            shots.items[i].hm = 0;
          }
          if (P.mod) {
            if (P.mod.k === 'rapid') {
              const rk = P.rateK || 1;
              P.shotT -= 1 / (sh.rate * rk) - 1 / (sh.rate * Math.max(rk, MOD.kinds.rapid.rate));
            }
            /* v40 (d): 잦은 숨 ×1.45와 가져온 연사는 곱하지 않고 큰 쪽만 */ bv2Mod(n0);
          } // 탄마다 어느 기운인지 (번개 꺾기·튐에 씀)
        }
      }

      // 물결 시간표
      if (!G.block) {
        G.segT += dt;
        const list = G.seg === 'A' ? ST().segA : ST().segB;
        while (G.ev < list.length && list[G.ev].t <= G.segT) runEvent(list[G.ev++]);
      }
      for (let i = G.pending.length - 1; i >= 0; i--) {
        const p = G.pending[i];
        if (p.at <= G.t) {
          spawnEnemy(p.kind, p.opt);
          G.pending.splice(i, 1);
        }
      }
      if (G.warnT > 0) {
        G.warnT -= dt;
        if (G.warnT <= 0) spawnBoss();
      }
      bv2Step(dt);
      if (G.boss && !G.result) {
        G.bossT = (G.bossT || 0) + dt;
        if (P.mod) G.modT = (G.modT || 0) + dt;
      } // v40 시험 숫자: 보스 나온 뒤 시간 · 구슬 든 시간

      // 내 탄
      for (let i = shots.items.length - 1; i >= 0; i--) {
        const s = shots.items[i];
        if (s.type === 'elec') {
          if (!steerBolt(s, dt)) {
            shots.kill(i);
            continue;
          }
        } else if (s.type === 'wind') {
          // 위쪽(-90°)을 넘어 반대편까지 휘어 감 (가운데에서 엇갈림)
          s.life += dt;
          const sp = Math.hypot(s.vx, s.vy),
            da = Math.min(s.turn, s.bend * dt);
          s.turn -= da;
          let a = Math.atan2(s.vy, s.vx) + s.side * da * RAD;
          s.vx = Math.cos(a) * sp;
          s.vy = Math.sin(a) * sp;
        } else if (s.type === 'dark' || s.type === 'back') s.life += dt;
        if (s.hm) bv2Home(s, dt);
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        if (s.y < -20 || s.x < -20 || s.x > W + 20 || s.y > H + 20) {
          shots.kill(i);
          continue;
        }
        let gone = false;
        for (let j = enemies.items.length - 1; j >= 0; j--) {
          const e = enemies.items[j];
          if (!e || e.y < 0 || e.hidden) continue; // v40: 꿰뚫는 탄이 한 번에 여럿을 지울 때 칸이 비는 일
          const rr = e.r + s.w;
          if (Math.abs(e.x - s.x) < rr && Math.abs(e.y - s.y) < rr + 6) {
            if (s.type === 'water' || s.type === 'wind' || s.pc) {
              if (s.hits.indexOf(e.id) >= 0) continue;
              s.hits.push(e.id);
            }
            e.hp -= (s.type === 'elec' ? s.dmg * (s.sd.zakoK || 1) : s.dmg) * ((e.def.weak && e.def.weak[s.type]) || 1);
            e.flash = 0.05; // weak = 그 적이 약한 기운(외뿔 쇠돼지는 불에 녹음) if (frnd() < 0.3) addFx(s.x, s.y - 4, 'hit', 0.16, 14);   // 뇌룡: 쫓아가는 대신 잡몹에는 약함
            const ex = e.x,
              ey = e.y,
              eid0 = e.id,
              left = -e.hp;
            if (e.hp <= 0) killEnemy(j);
            if (s.type === 'dark' && left > 0.5) {
              s.dmg = left;
              continue;
            } // 흑룡 구슬: 잡고 남은 힘으로 계속 나아감(약한 잡몹 여럿을 뚫음)
            if (s.type === 'elec' && s.chain > 0) chainBolt(ex, ey, eid0, s.dmg * s.sd.chainK, s.chain, s.sd);
            if (s.type === 'wind' && s.hits.length < s.pierce) continue;
            if (s.type !== 'water' && !s.pc) {
              gone = true;
              break;
            }
          }
        }
        if (
          !gone &&
          midOk() &&
          Math.abs(G.mid.y - s.y) < G.mid.r &&
          (G.mid.def.twin
            ? Math.min(Math.abs(G.mid.x - G.mid.def.twin - s.x), Math.abs(G.mid.x + G.mid.def.twin - s.x))
            : Math.abs(G.mid.x - s.x)) <
            G.mid.r + s.w
        ) {
          if (s.type !== 'water' || s.hits.indexOf(-1) < 0) {
            if (rnd() < 0.25) addFx(s.x, s.y, 'pop', 0.12, 3);
            damageMid(s.dmg);
            if (s.type === 'water') s.hits.push(-1);
            else gone = true;
          }
        }
        if (!gone && s.type !== 'elec' && !s.pc && G.boss && G.boss.decoys && G.boss.def.p2.decoyBlock) {
          // 구미호 분신: 화룡·수룡 탄을 막음 (피해 없음)
          for (const d of G.boss.decoys)
            if (Math.abs(d.x - s.x) < G.boss.r + s.w && Math.abs(G.boss.y - s.y) < G.boss.r * 0.9) {
              if (rnd() < 0.3) addFx(s.x, s.y, 'pop', 0.12, 3);
              gone = true;
              break;
            }
        }
        if (!gone && bossOk() && Math.abs(G.boss.x - s.x) < G.boss.r + s.w && Math.abs(G.boss.y - s.y) < G.boss.r * 0.9) {
          // v31: 피해를 못 받는 보스면 탄이 지나감(전: 탄만 사라지고 피해 0)
          if (s.type !== 'water' || s.hits.indexOf(-2) < 0) {
            if (rnd() < 0.25) addFx(s.x, s.y - 4, 'pop', 0.12, 3);
            damageBoss(s.dmg, s.type);
            if (s.type === 'water') s.hits.push(-2);
            else gone = true;
          }
        }
        if (gone) shots.kill(i);
      }

      // 적
      for (let i = enemies.items.length - 1; i >= 0; i--) {
        const e = enemies.items[i];
        e.t += dt;
        e.flash = Math.max(0, e.flash - dt);
        switch (e.move) {
          case 'dive':
          case 'slow':
            e.y += e.spd * dt;
            break;
          case 'aimdive':
            e.x += e.vx * dt;
            e.y += e.vy * dt;
            break;
          case 'sway':
            e.y += e.spd * dt;
            e.x = e.x0 + Math.sin(e.t * 1.7) * e.amp;
            break;
          case 'stop':
            if (e.phase === 0) {
              e.y += Math.max(30, (e.stopY - e.y) * 2.4) * dt;
              if (e.y >= e.stopY - 2) {
                e.phase = 1;
                e.t2 = 0;
              }
            } else if (e.phase === 1) {
              e.t2 += dt;
              if (e.t2 > e.stay) e.phase = 2;
            } else {
              e.y -= 80 * dt;
              e.vxL = (e.vxL || 0) + (e.x < W / 2 ? -40 : 40) * dt;
              e.x += e.vxL * dt;
            }
            break;
          case 'blink': // 그슨대: 내려오다 옅어져 사라짐 → 0.45초 뒤 옆자리에 나타남(나타날 자리에 먹 고리) → 한 발 쏘고 계속 내려옴
            if (e.phase === 0) {
              e.y += e.spd * dt;
              if (e.y >= e.stopY) {
                e.phase = 1;
                e.t2 = 0;
              }
            } else if (e.phase === 1) {
              e.t2 += dt;
              e.y += e.spd * 0.3 * dt;
              e.alpha = Math.max(0, 1 - e.t2 / 0.22);
              if (e.t2 >= 0.22) {
                e.phase = 2;
                e.t2 = 0;
                e.hidden = true;
                e.nx = Math.max(30, Math.min(W - 30, e.x + (rnd() - 0.5) * 200));
                e.ny = Math.min(H * 0.5, e.y + 30 + rnd() * 40);
              }
            } else if (e.phase === 2) {
              e.t2 += dt;
              if (e.t2 >= 0.45) {
                e.phase = 3;
                e.hidden = false;
                e.x = e.nx;
                e.y = e.ny;
                e.alpha = 1;
                if (e.fire) e.fireT = e.fire.first;
              }
            } else e.y += e.spd * 0.7 * dt;
            break;
          case 'appear':
            if (e.phase === 0) {
              e.t2 += dt;
              e.alpha = Math.min(1, e.t2 / 0.7);
              if (e.t2 >= 0.7) {
                e.phase = 1;
                e.hidden = false;
                e.alpha = 1;
              }
            } else {
              e.y += e.spd * dt;
              e.x = e.x0 + Math.sin(e.t * 1.3) * e.amp;
            }
            break;
          case 'line': {
            e.dist += e.spd * dt;
            let d = e.dist,
              k = 0;
            const pt = e.path;
            if (d >= pt.tot) {
              if (e.esc && G.escW && G.escW[e.esc]) G.escW[e.esc].gone++;
              enemies.kill(i);
              continue;
            }
            while (k < pt.seg.length - 1 && d > pt.seg[k]) {
              d -= pt.seg[k];
              k++;
            }
            const f = Math.min(1, d / pt.seg[k]),
              a = pt.pts[k],
              b = pt.pts[k + 1];
            e.x = a[0] + (b[0] - a[0]) * f;
            e.y = a[1] + (b[1] - a[1]) * f;
            break;
          }
        }
        if (e.y > 6 && e.x > 0 && e.x < W) e.entered = true;
        if (e.y > H + 40 || (e.entered && (e.y < -60 || e.x < -60 || e.x > W + 60))) {
          if (e.esc && G.escW && G.escW[e.esc]) G.escW[e.esc].gone++;
          enemies.kill(i);
          continue;
        }
        // 쏘기: 화면 안, 아래 30%에 들어오면 안 쏨(코앞 탄 방지), 정지형은 멈춘 동안만
        if (
          e.fire &&
          e.y > 10 &&
          e.y < H * 0.7 &&
          !G.result &&
          (e.move !== 'stop' || e.phase === 1) &&
          (e.move !== 'blink' || e.phase === 3) &&
          (e.move !== 'appear' || e.phase === 1)
        ) {
          e.fireT -= dt;
          if (e.fireT <= 0) {
            SRC = e.kind;
            firePattern(e.x, e.y + 4, e.fire);
            e.fireN++;
            e.fireT = e.fire.every;
            if (e.fire.times && e.fireN >= e.fire.times) e.fire = null;
          }
        }
        if (!P.dead && P.invul <= 0 && !G.result && !e.hidden) {
          const dx = e.x - P.x,
            dy = e.y - (P.y - hoy()),
            rr = e.r * 0.7 + P.hitR;
          if (dx * dx + dy * dy < rr * rr) {
            G.lastCause = 'body:' + e.kind;
            playerHit();
          }
        }
      }

      // 중간 보스
      const m = G.mid;
      if (m) {
        const M = m.def;
        m.t += dt;
        m.flash = Math.max(0, m.flash - dt);
        if (m.leaving) {
          m.alpha = 1;
          m.y -= 70 * dt;
          if (m.y < -70) {
            G.mid = null;
            endMid();
          }
        } else {
          if (m.y < H * 0.2) m.y += 70 * dt;
          else if (M.blink) {
            // 사라졌다 나타남: 0.6초 (가운데에서 자리 바뀜)
            if (m.bl > 0) {
              m.bl -= dt;
              if (m.bl <= 0.3 && m.bx !== m.nbx) m.bx = m.nbx;
              m.alpha = Math.min(1, Math.abs(m.bl - 0.3) / 0.3);
              if (m.bl <= 0) m.alpha = 1;
            }
            m.x = m.bx + Math.sin(m.t * 1.1) * 18;
          } else m.x = W / 2 + Math.sin(m.t * 0.6) * (M.twin ? 30 : 80);
          if (m.t > M.leaveAfter) {
            m.leaving = true;
            G.label = {
              text: M.name + ((M.name.charCodeAt(M.name.length - 1) - 0xac00) % 28 ? '이' : '가') + ' 물러난다',
              t: 0,
              life: 1.4
            };
          }
          if (m.y >= H * 0.2 - 1 && m.bl <= 0) {
            const pat = M.patterns[m.pi];
            m.pt += dt;
            while (m.fired < pat.list.length && pat.list[m.fired].at <= m.pt) {
              SRC = 'mid';
              const tx = M.twin ? m.x + ((m.fired + m.pi) % 2 ? M.twin : -M.twin) : m.x;
              firePattern(tx, m.y + 10, pat.list[m.fired]);
              m.fired++;
            }
            if (m.pt >= pat.dur) {
              m.pi = (m.pi + 1) % M.patterns.length;
              m.pt = 0;
              m.fired = 0;
              if (M.blink) {
                m.bl = 0.6;
                m.nbx = 60 + rnd() * (W - 120);
              }
            }
          }
        }
        if (G.mid && m.alpha > 0.5 && !P.dead && P.invul <= 0)
          for (const ox of M.twin ? [-M.twin, M.twin] : [0])
            if (Math.hypot(m.x + ox - P.x, m.y - (P.y - hoy())) < m.r * 0.8) {
              G.lastCause = 'body:mid';
              playerHit();
              break;
            }
      }

      // 보스
      const b = G.boss;
      if (b) updateBoss(b, dt);

      // 적탄
      const gx = P.x,
        gy = P.y - hoy();
      if (G.gd === undefined)
        G.gd = BOSS1 && G.bossOnly && window.SKYCARD && window.SKYCARD.bossGuard ? window.SKYCARD.bossGuard(BOSS1.guard) : null; // v53: 화염 고리·물 방벽 탄 막기(?oldsk2 면 null)
      if (G.gd) G.gd.step(dt, gx, gy);
      for (let i = bullets.items.length - 1; i >= 0; i--) {
        const t = bullets.items[i];
        if (t.rv) {
          t.tt += dt;
          if (t.tt >= t.rv) {
            t.vx = -t.bx * t.rvk;
            t.vy = -t.by * t.rvk;
            t.ang += Math.PI;
            t.rv = 0;
          } else {
            const k = 1 - (0.85 * t.tt) / t.rv;
            t.vx = t.bx * k;
            t.vy = t.by * k;
          }
        }
        if (t.bh) bv2Bullet(t, dt); // v40: 튕김·휨·멈칫·꺾임
        t.x += t.vx * dt;
        t.y += t.vy * dt;
        if (t.ttl > 0) {
          t.ttl -= dt;
          if (t.ttl <= 0) {
            bullets.kill(i);
            continue;
          }
        } // 빨려 들어가는 탄: 가운데에 닿으면 사라짐
        if (t.y > H + 14 || t.y < -30 || t.x < -14 || t.x > W + 14) {
          bullets.kill(i);
          continue;
        }
        if (G.gd && !P.dead && G.gd.test(t)) {
          bullets.kill(i);
          continue;
        } // v53 탄 막기
        if (!P.dead && P.invul <= 0) {
          const dx = t.x - gx,
            dy = t.y - gy,
            rr = t.hit + P.hitR;
          if (dx * dx + dy * dy < rr * rr) {
            G.lastCause = 'tan:' + t.src;
            playerHit();
            if (!bullets.items.length) break;
          }
        }
      }

      // 필살기
      if (G.sp) updateSpecial(dt);
      if (G.guardT > 0) {
        G.guardT -= dt;
        for (const t of bullets.items) {
          G.score += 10;
          addFx(t.x, t.y, 'pop', 0.18, 4);
        }
        bullets.clear();
      }

      // 기운 구슬
      for (let i = orbs.items.length - 1; i >= 0; i--) {
        const o = orbs.items[i];
        o.t += dt;
        const dx = P.x - o.x,
          dy = P.y - o.y,
          d = Math.hypot(dx, dy);
        if (!P.dead && (d < 72 || G.result === 'clear' || G.result === 'stage')) {
          const s = 420 / Math.max(d, 1);
          o.vx = dx * s * 0.9;
          o.vy = dy * s * 0.9;
        } else {
          o.vx *= 0.96;
          o.vy = Math.min(70, o.vy + 160 * dt);
        }
        o.x += o.vx * dt;
        o.y += o.vy * dt;
        if (!P.dead && d < 16) {
          const lv0 = P.lv;
          P.orbs = Math.min(PL.powerNeed[2] + 20, P.orbs + 1);
          setLevel();
          P.gauge = Math.min(PL.gaugeMax, P.gauge + P.gk);
          G.score += 20;
          if (fx.items.length < 200) addFx(o.x, o.y, 'orbget', 0.22, 0);
          if (P.lv > lv0) {
            G.label = { text: '기운 ' + P.lv + '단계', t: 0, life: 1.0 };
            addFx(P.x, P.y, 'inkring', 0.4, 70);
          }
          orbs.kill(i);
          continue;
        }
        if (o.y > H + 12) orbs.kill(i);
      }

      // 효과
      for (let i = fx.items.length - 1; i >= 0; i--) {
        const f = fx.items[i];
        f.t += dt;
        if (f.t >= f.life) fx.kill(i);
      }
      for (let i = G.emph.length - 1; i >= 0; i--) {
        G.emph[i].t += dt;
        if (G.emph[i].t >= G.emph[i].life) G.emph.splice(i, 1);
      }
      if (G.label) {
        G.label.t += dt;
        if (G.label.t > G.label.life) G.label = null;
      }

      // 끝
      if (G.ghost) {
        G.ghost.t += dt;
        if (G.ghost.t > 1.6) G.ghost = null;
      }
      if (G.finale) G.finale.t += dt;
      if (G.result) {
        G.endT -= dt;
        if (G.endT <= 0 && state === 'play') {
          if (G.result === 'stage') beginTrans();
          else finish();
        }
      }
    }

    const OLDNEAR = /[?&]oldnear(=|&|$)/.test(location.search);
    // v54-A 겹친 졸개: 이번에 쏜 탄 가운데 아무것도 못 맞힐 만큼 안쪽(가슴 둘레)에 붙은 졸개는 가장 가까운 탄 하나가 그 자리에서 나감
    function nearZako(n0) {
      const gy = P.y - hoy();
      for (const e of enemies.items) {
        if (e.hidden || e.y < 0) continue;
        const R = e.r * 0.7 + P.hitR + 2,
          dx = e.x - P.x,
          dy = e.y - gy;
        if (dx * dx + dy * dy > R * R) continue;
        let best = null,
          bd = 1e9;
        for (let i = n0; i < shots.items.length; i++) {
          const s = shots.items[i],
            rr = e.r + s.w,
            ax = Math.abs(e.x - s.x),
            ay = Math.abs(e.y - s.y - s.vy / 60);
          if (ax < rr && ay < rr + 5) {
            best = null;
            break;
          }
          if (ax + ay < bd) {
            bd = ax + ay;
            best = s;
          }
        }
        if (best) {
          best.x = e.x;
          best.y = e.y;
        }
      }
    }
    function curShot() {
      const c = P.dr.shot.cycle;
      return c ? D.DRAGONS[c[P.ci || 0]].shot : P.dr.shot;
    }
    // 뇌룡 번개: 0.1초마다 가장 가까운 앞쪽 적(또는 보스)을 골라 꺾어 감. 수명이 다하면 사라짐
    function steerBolt(s, dt) {
      const L = s.sd.lv[P.lv - 1];
      s.life += dt;
      if (s.life > L.life) return false;
      s.retT -= dt;
      if (s.retT <= 0) {
        s.retT = 0.1;
        s.tgt = null;
        let best = 1e9;
        for (const e of enemies.items) {
          if (e.y < 36 || e.hidden) continue;
          const d = Math.hypot(e.x - s.x, e.y - s.y) + (e.y > s.y ? 160 : 0);
          if (d < best) {
            best = d;
            s.tgt = e;
          }
        }
        const B = bossOk() ? G.boss : midOk() ? G.mid : null; // v31: 쉬는·사라지는 보스, 떠나는 중간 보스는 노리지 않음
        if (B) {
          const d = Math.hypot(B.x - s.x, B.y - s.y) + 60;
          if (d < best) {
            best = d;
            s.tgt = B;
          }
        }
      }
      const tg = s.tgt;
      if (tg && ((tg === G.boss && bossOk()) || (tg === G.mid && midOk()) || (enemies.items.indexOf(tg) >= 0 && !tg.hidden))) {
        const want = Math.atan2(tg.y - s.y, tg.x - s.x),
          cur = Math.atan2(s.vy, s.vx);
        let da = want - cur;
        while (da > Math.PI) da -= Math.PI * 2;
        while (da < -Math.PI) da += Math.PI * 2;
        const mx = L.turn * RAD * dt,
          na = cur + Math.max(-mx, Math.min(mx, da)),
          sp = Math.hypot(s.vx, s.vy);
        s.vx = Math.cos(na) * sp;
        s.vy = Math.sin(na) * sp;
      }
      return true;
    }
    // 맞은 적 옆으로 튀는 번개 (가까운 적 n마리, 피해 dmg)
    function chainBolt(x, y, fromId, dmg, n, sd) {
      const R = sd.chainR,
        done = [fromId];
      for (let k = 0; k < n; k++) {
        let best = null,
          bd = R * R,
          bj = -1;
        for (let j = 0; j < enemies.items.length; j++) {
          const e = enemies.items[j];
          if (e.hidden || e.y < 0 || done.indexOf(e.id) >= 0) continue;
          const d = (e.x - x) ** 2 + (e.y - y) ** 2;
          if (d < bd) {
            bd = d;
            best = e;
            bj = j;
          }
        }
        if (!best) break;
        addBolt(x, y, best.x, best.y, 0.14);
        done.push(best.id);
        const nx = best.x,
          ny = best.y;
        best.hp -= dmg * (sd.zakoK || 1);
        best.flash = 0.05;
        if (best.hp <= 0) killEnemy(bj);
        x = nx;
        y = ny;
      }
    }

    function updateBoss(b, dt) {
      b.t += dt;
      b.flash = Math.max(0, b.flash - dt);
      b.phT = Math.max(0, (b.phT || 0) - dt);
      if (b.entering) {
        b.y += 60 * dt;
        if (b.y >= H * 0.19) {
          b.entering = false;
          b.t = 0;
        }
        return;
      }
      if (!b.decoys && !b.hold) {
        b.x = W / 2 + Math.sin(b.t * 0.45) * 78;
        b.y = H * 0.19 + Math.sin(b.t * 0.9) * 8;
      }
      if (b.alpha > 0.5 && !P.dead && P.invul <= 0 && Math.hypot(b.x - P.x, b.y - (P.y - hoy())) < b.r * 0.8) {
        G.lastCause = 'body:boss';
        playerHit();
      }
      if (b.pause > 0) {
        b.pause -= dt;
        return;
      }
      if (G.result) return;
      SRC = 'boss' + b.phase;
      const hk = bhCfg();
      BOSS_AI[b.def.key](b, dt * hk.tK, b.def); // v36 D: 무늬 박자
      bv2Boss(b, dt * hk.tK); // v40: 고유 무늬 + 졸개 부르기
      const amk = bv2AimK(b); // v40: 보스안에서는 공통 조준 부채를 보스마다 amk배 느리게(0 = 끔)
      if (hk.aim && amk > 0 && b.phase >= hk.aim[0]) {
        b.mixT = (b.mixT == null ? hk.aim[1] * 0.6 * amk : b.mixT) - dt;
        if (b.mixT <= 0) {
          b.mixT = hk.aim[1] * amk;
          aimFan(b.x, b.y + 24, hk.aim[2], hk.aim[3], hk.aim[4], 'rice', 0);
        }
      } // v36 D: 섞는 조준 탄
      b.club = Math.max(0, b.club - dt * 2);
      b.atkT = Math.max(0, (b.atkT || 0) - dt);
    }
    // 공격 준비(예고) 공통: warn초 동안 '공격 준비' 칸 + 먹 고리
    function bossWarn(b, w) {
      b.warn = w;
      b.warnMax = w;
    }
    const BOSS_AI = {};
    const BOSS_DRAW = {}; // 보스마다 덧그림(예고 선 등)
    // 스테이지 1 큰 도깨비 (시제품 그대로)
    BOSS_AI.dokkaebi = function (b, dt, B) {
      if (b.phase === 0) {
        const p = B.p1;
        b.fanT -= dt;
        if (b.fanT <= 0) {
          b.fanT = p.fanEvery;
          b.fanN++;
          const base = aimAt(b.x, b.y + 30) + (b.fanN % 2 ? p.fanSpread / 2 : -p.fanSpread / 2);
          for (let i = 0; i < p.fanN; i++)
            addBullet(b.x + (b.fanN % 2 ? 26 : -26), b.y + 30, base + (i - (p.fanN - 1) / 2) * p.fanSpread, p.fanSpd, 'rice', 0);
          if (b.fanN % p.ringEvery === 0) {
            const off = rnd() * 22;
            for (let i = 0; i < p.ringN; i++) addBullet(b.x, b.y + 10, off + (i * 360) / p.ringN, p.ringSpd, 'big', 1);
          }
          b.club = 0.3;
          b.atkT = 0.25;
        }
      } else if (b.phase === 1) {
        const p = B.p2;
        b.spT -= dt;
        b.aimT -= dt;
        if (b.spT <= 0) {
          b.spT += p.every;
          b.spin += p.turn;
          for (let a = 0; a < p.arms; a++) addBullet(b.x, b.y + 6, b.spin + (a * 360) / p.arms, p.spd, 'small', 1);
        }
        if (b.aimT <= 0) {
          b.aimT = p.aimEvery;
          const a0 = aimAt(b.x, b.y);
          for (let i = 0; i < p.aimN; i++) addBullet(b.x, b.y + 20, a0 + (i - (p.aimN - 1) / 2) * p.aimSpread, p.aimSpd, 'rice', 0);
        }
      } else {
        const p = B.p3;
        if (b.warn > 0) {
          b.warn -= dt;
          b.club = 1;
          if (b.warn <= 0) {
            const off = rnd() * 30;
            for (let i = 0; i < p.bigN; i++) addBullet(b.x, b.y + 30, off + (i * 360) / p.bigN, p.bigSpd, 'big', 1);
            const a0 = aimAt(b.x, b.y + 30);
            for (let i = 0; i < p.fastN; i++) addBullet(b.x, b.y + 30, a0 + (i - (p.fastN - 1) / 2) * p.fastSpread, p.fastSpd, 'small', 0);
            b.club = 0;
            b.atkT = 0.45;
            G.shake = 0.15;
          }
        } else {
          b.slamT -= dt;
          if (b.slamT <= 0) {
            b.slamT = p.slamEvery;
            bossWarn(b, p.warn);
          }
        }
        b.rainT -= dt;
        if (b.rainT <= 0) {
          b.rainT = p.rainEvery;
          addBullet(20 + rnd() * (W - 40), -6, 90 + (rnd() - 0.5) * 16, p.rainSpd, 'small', 1);
        }
      }
    };
    // 조준 n갈래 (보스 공통 도우미)
    function aimFan(x, y, n, spread, spd, kind, col) {
      const a0 = aimAt(x, y);
      for (let i = 0; i < n; i++) addBullet(x, y, a0 + (i - (n - 1) / 2) * spread, spd, kind || 'rice', col || 0);
    }
    // 스테이지 2 구미호
    BOSS_AI.gumiho = function (b, dt, B) {
      const s = b.s;
      if (b.phase === 0) {
        // ① 아홉 꼬리 부채: 준비(꼬리 펼침) → 꼬리마다 탄 줄 (줄 사이가 빈 길)
        const p = B.p1;
        if (s.t == null) {
          s.t = 1.0;
          s.ta = 2.0;
          s.n = 0;
        }
        if (b.warn > 0) {
          b.warn -= dt;
          if (b.warn <= 0) {
            s.n++;
            const off = ((s.n % 2 ? 1 : -1) * (p.to - p.from)) / (p.streams - 1) / 4;
            for (let k = 0; k < p.streams; k++) {
              const a = p.from + (k * (p.to - p.from)) / (p.streams - 1) + off;
              for (let j = 0; j < p.per; j++) addBullet(b.x, b.y + 22, a, p.spd0 + j * p.spdStep, 'rice', 0);
            }
            b.atkT = 0.4;
          }
        } else {
          s.t -= dt;
          if (s.t <= 0) {
            s.t = p.every;
            bossWarn(b, p.warn);
          }
        }
        s.ta -= dt;
        if (s.ta <= 0) {
          s.ta = p.aimEvery;
          aimFan(b.x, b.y + 20, p.aimN, p.aimSpread, p.aimSpd);
        }
      } else if (b.phase === 1) {
        // ② 분신 셋: 진짜는 세 자리 중 하나. 가짜(옅음)는 맞지 않고 탄만 쏨
        const p = B.p2,
          slots = [0.17, 0.5, 0.83];
        if (s.t == null) {
          s.t = 0;
          s.sh = 1.0;
          s.sd = 1.6;
        }
        if (b.fadeT > 0) {
          b.fadeT -= dt;
          const half = p.fade / 2;
          if (b.fadeT <= half && !s.moved) {
            // 가운데에서 자리 섞기
            s.moved = true;
            const order = [0, 1, 2];
            for (let i = 2; i > 0; i--) {
              const j = (rnd() * (i + 1)) | 0;
              const t = order[i];
              order[i] = order[j];
              order[j] = t;
            }
            b.x = slots[order[0]] * W;
            b.decoys = [{ x: slots[order[1]] * W }, { x: slots[order[2]] * W }];
          }
          b.alpha = Math.min(1, Math.abs(b.fadeT - half) / half);
          if (b.fadeT <= 0) {
            b.alpha = 1;
            b.fadeT = 0;
          }
          return;
        }
        s.t -= dt;
        if (s.t <= 0) {
          s.t = p.swapEvery;
          b.fadeT = p.fade;
          s.moved = false;
          return;
        }
        if (b.decoys) {
          b.y = H * 0.19 + Math.sin(b.t * 0.9) * 6;
          s.sh -= dt;
          if (s.sh <= 0) {
            s.sh = p.shootEvery;
            s.k = (s.k || 0) + 1; // 한 번은 정조준, 한 번은 반 칸 어긋나게
            const a0 = aimAt(b.x, b.y + 20) + (s.k % 2 ? p.spread / 2 : 0);
            for (let i = 0; i < p.n; i++) addBullet(b.x, b.y + 20, a0 + (i - (p.n - 1) / 2) * p.spread, p.spd, 'rice', 0);
            b.atkT = 0.25;
          }
          s.sd -= dt;
          if (s.sd <= 0) {
            s.sd = p.decoyEvery;
            s.di = (s.di || 0) + 1;
            const d = b.decoys[s.di % 2];
            for (let i = 0; i < p.decoyN; i++)
              addBullet(d.x, b.y + 20, 90 + (i - (p.decoyN - 1) / 2) * p.decoySpread, p.decoySpd, 'small', 1);
          } // 가짜: 아래로 부채꼴(조준 안 함)
        }
      } else {
        // ③ 여우불 고리: 준비 → 고리로 퍼졌다 멈칫하고 되돌아옴 + 조준 3갈래
        b.decoys = null;
        const p = B.p3;
        if (s.t == null) {
          s.t = 0.8;
          s.ta = 1.4;
          s.n = 0;
        }
        if (b.warn > 0) {
          b.warn -= dt;
          if (b.warn <= 0) {
            s.n++;
            const off = (rnd() * 360) / p.n;
            for (let i = 0; i < p.n; i++) setReturn(addBullet(b.x, b.y + 10, off + (i * 360) / p.n, p.spd, 'small', 1), p.rv, p.rvk);
            b.atkT = 0.4;
          }
        } else {
          s.t -= dt;
          if (s.t <= 0) {
            s.t = p.every;
            bossWarn(b, p.warn);
          }
        }
        s.ta -= dt;
        if (s.ta <= 0) {
          s.ta = p.aimEvery;
          aimFan(b.x, b.y + 20, p.aimN, p.aimSpread, p.aimSpd);
        }
      }
    };

    // 스테이지 3 강철 불가사리
    BOSS_AI.bulgasari = function (b, dt, B) {
      const s = b.s;
      if (b.phase === 0) {
        // ① 쇳조각 고리: 준비 → 큰 탄 고리 / 따로 조준 3갈래
        const p = B.p1;
        if (s.t == null) {
          s.t = 1.0;
          s.ta = 1.6;
        }
        if (b.warn > 0) {
          b.warn -= dt;
          if (b.warn <= 0) {
            const off = (rnd() * 360) / p.ringN;
            for (let i = 0; i < p.ringN; i++) addBullet(b.x, b.y + 16, off + (i * 360) / p.ringN, p.ringSpd, 'big', 1);
            b.atkT = 0.4;
          }
        } else {
          s.t -= dt;
          if (s.t <= 0) {
            s.t = p.every;
            bossWarn(b, p.warn);
          }
        }
        s.ta -= dt;
        if (s.ta <= 0) {
          s.ta = p.aimEvery;
          aimFan(b.x, b.y + 24, p.aimN, p.aimSpread, p.aimSpd, 'arrow', 0);
        }
      } else if (b.phase === 1) {
        // ② 쇠 갑옷: 갑옷이 남아 있는 동안 몸에 피해가 조금만 들어감. 두 팔 소용돌이 + 조준 부채
        const p = B.p2;
        if (s.armor == null) {
          s.armor = p.armor;
          s.sp = 0;
          s.spT = 0;
          s.ta = 1.6;
          s.af = 0;
        }
        s.af = Math.max(0, s.af - dt);
        s.spT -= dt;
        if (s.spT <= 0) {
          s.spT += p.every;
          s.sp += p.turn;
          for (let a = 0; a < p.arms; a++) addBullet(b.x, b.y + 10, s.sp + (a * 360) / p.arms, p.spd, 'small', 1);
        }
        s.ta -= dt;
        if (s.ta <= 0) {
          s.ta = p.aimEvery;
          aimFan(b.x, b.y + 24, p.aimN, p.aimSpread, p.aimSpd);
          b.atkT = 0.3;
        }
      } else {
        // ③ 빨아들였다 터뜨림: 준비(0.7초) 동안 둘레에서 탄이 빨려 들어감(가운데에서 사라짐) → 바깥으로 터짐
        const p = B.p3;
        if (s.t == null) {
          s.t = 1.2;
        }
        if (b.warn > 0) {
          if (!s.sucked) {
            s.sucked = true;
            const off = rnd() * 360;
            for (let i = 0; i < p.inN; i++) {
              const a = (off + (i * 360) / p.inN) * RAD,
                x = b.x + Math.cos(a) * p.inR,
                y = b.y + Math.sin(a) * p.inR * 0.8;
              const t = addBullet(x, y, Math.atan2(b.y - y, b.x - x) / RAD, p.inSpd, 'small', 1);
              if (t) t.ttl = Math.hypot(b.x - x, b.y - y) / p.inSpd - 0.05;
            }
          }
          b.warn -= dt;
          if (b.warn <= 0) {
            s.sucked = false;
            const off = (rnd() * 360) / p.burstN;
            for (let i = 0; i < p.burstN; i++) addBullet(b.x, b.y + 10, off + (i * 360) / p.burstN, p.burstSpd, 'small', 0);
            const o2 = (rnd() * 360) / p.bigN;
            for (let i = 0; i < p.bigN; i++) addBullet(b.x, b.y + 10, o2 + (i * 360) / p.bigN, p.bigSpd, 'big', 1);
            b.atkT = 0.45;
            G.shake = 0.12;
          }
        } else {
          s.t -= dt;
          if (s.t <= 0) {
            s.t = p.every;
            bossWarn(b, p.warn);
          }
        }
      }
    };
    BOSS_DRAW.bulgasari = function (b) {
      if (b.phase === 1 && b.s.armor > 0) {
        // 쇠 갑옷: 몸 앞 먹 테두리 + 남은 갑옷 띠
        const k = b.s.armor / b.def.p2.armor;
        {
          const pts = [];
          for (let i = 0; i <= 14; i++) {
            const an = (0.15 + (0.7 * i) / 14) * Math.PI;
            pts.push([b.x + Math.cos(an) * (b.r + 8), b.y + 10 + Math.sin(an) * (b.r + 8)]);
          } // 쇠 갑옷 테: 붓 획
          brushPoly(pts, 7, b.s.af > 0 ? 'rgba(255,250,235,0.9)' : 'rgba(40,36,34,0.75)', 77, { head: 0.15, tail: 0.3, dry: true });
        }
        ctx.fillStyle = 'rgba(31,26,21,0.55)';
        ctx.fillRect(b.x - 40, b.y + b.r + 22, 80, 5);
        ctx.fillStyle = 'rgba(120,120,128,0.95)';
        ctx.fillRect(b.x - 40, b.y + b.r + 22, 80 * k, 5);
      }
    };

    // 스테이지 4 장산범
    BOSS_AI.jangsanbeom = function (b, dt, B) {
      const s = b.s;
      if (b.phase === 0) {
        // ① 흰 털 안개: 안개가 화면 일부를 가림(탄은 안개 위에 그려짐) + 조준 부채 + 가끔 고리
        const p = B.p1;
        if (!s.fog) {
          s.fog = [];
          for (let i = 0; i < p.fogN; i++) s.fog.push({ x: ((i + 0.5) * W) / p.fogN, y: H * (0.38 + 0.12 * (i % 2)), ph: i * 2.1 });
          s.f = 1.0;
          s.r = 2.2;
        }
        for (const f of s.fog) {
          f.ph += dt * 0.5;
          f.x += Math.cos(f.ph) * 22 * dt;
          f.y += Math.sin(f.ph * 0.7) * 10 * dt;
        }
        s.f -= dt;
        if (s.f <= 0) {
          s.f = p.fanEvery;
          aimFan(b.x, b.y + 24, p.fanN, p.fanSpread, p.fanSpd);
          b.atkT = 0.25;
        }
        s.r -= dt;
        if (s.r <= 0) {
          s.r = p.ringEvery;
          const off = (rnd() * 360) / p.ringN;
          for (let i = 0; i < p.ringN; i++) addBullet(b.x, b.y + 10, off + (i * 360) / p.ringN, p.ringSpd, 'small', 1);
        }
      } else if (b.phase === 1) {
        // ② 할퀴기 돌진: 예고 선(0.9초) → 그 줄로 내려왔다(발톱 부채) → 올라감
        const p = B.p2;
        s.fog = null;
        if (s.t == null) {
          s.t = 1.2;
          s.st = 0;
          s.ta = 1.5;
        }
        if (s.st === 0) {
          if (b.warn > 0) {
            b.warn -= dt;
            b.hold = true;
            b.x += (s.lx - b.x) * Math.min(1, dt * 6);
            if (b.warn <= 0) {
              s.st = 1;
              s.k = 0;
              s.y0 = b.y;
            }
          } else {
            s.t -= dt;
            if (s.t <= 0) {
              s.t = p.every;
              s.lx = Math.max(50, Math.min(W - 50, P.x));
              bossWarn(b, p.warn);
            }
          }
          s.ta -= dt;
          if (s.ta <= 0 && b.warn <= 0) {
            s.ta = p.aimEvery;
            aimFan(b.x, b.y + 24, 3, 14, 140);
          }
        } else if (s.st === 1) {
          // 내려옴
          s.k += dt / p.downT;
          b.y = s.y0 + (H * p.downY - s.y0) * Math.min(1, s.k * s.k);
          if (s.k >= 1) {
            s.st = 2;
            s.k = 0;
            for (let i = 0; i < p.clawN; i++) addBullet(b.x, b.y + 10, 90 + (i - (p.clawN - 1) / 2) * p.clawSpread, p.clawSpd, 'rice', 0);
            b.atkT = 0.4;
            G.shake = 0.12;
          }
        } else {
          // 올라감
          s.k += dt / p.upT;
          b.y = H * p.downY + (s.y0 - H * p.downY) * Math.min(1, s.k);
          if (s.k >= 1) {
            s.st = 0;
            b.hold = false;
            b.t = Math.asin(Math.max(-1, Math.min(1, (b.x - W / 2) / 78))) / 0.45;
          }
        }
      } else {
        // ③ 울음소리 세 겹: 준비 → 속도 다른 고리 셋(벌어지며 틈이 생김) + 조준 한 발
        const p = B.p3;
        b.hold = false;
        if (s.t == null) {
          s.t = 1.0;
          s.ta = 1.0;
        }
        if (b.warn > 0) {
          b.warn -= dt;
          if (b.warn <= 0) {
            const off = (rnd() * 360) / p.n;
            p.spds.forEach((v, k) => {
              for (let i = 0; i < p.n; i++) addBullet(b.x, b.y + 10, off + ((i + k * 0.5) * 360) / p.n, v, k === 1 ? 'big' : 'small', 1);
            });
            b.atkT = 0.45;
            G.shake = 0.1;
          }
        } else {
          s.t -= dt;
          if (s.t <= 0) {
            s.t = p.every;
            bossWarn(b, p.warn);
          }
        }
        s.ta -= dt;
        if (s.ta <= 0) {
          s.ta = p.aimEvery;
          aimFan(b.x, b.y + 24, 1, 0, p.aimSpd, 'arrow', 0);
        }
      }
    };
    BOSS_DRAW.jangsanbeom = function (b) {
      const s = b.s;
      if (b.phase === 1 && s.st === 0 && b.warn > 0) {
        // 돌진 예고 선: 먹 띠가 점점 진해짐 (보스 폭)
        const k = 1 - b.warn / b.warnMax;
        const y0 = b.y,
          y1 = H * b.def.p2.downY + b.r,
          cA = 'rgba(31,26,21,' + (0.35 + 0.45 * k) + ')'; // 돌진 예고: 옆이 번지는 먹 띠 + 양옆 끊어진 붓 획 (점선 대신)
        softBand(s.lx, b.r * 2.0, y0, y1, '31,26,21', 0.08 + 0.16 * k);
        for (const sx of [-1, 1])
          for (let q = 0; q < 4; q++) {
            const ya = y0 + ((y1 - y0) * q) / 4 + 6,
              yb = y0 + ((y1 - y0) * (q + 0.8)) / 4;
            brushPoly(segPts(s.lx + sx * b.r * 0.8, ya, s.lx + sx * b.r * 0.8, yb, 5, 3, 90 + q + sx), 3.5 + 1.5 * k, cA, 90 + q * 2 + sx, {
              head: 0.15,
              tail: 0.5
            });
          }
      }
    };
    // 스테이지 5 천둥 두억시니
    // 세로 번개 줄: 준비 동안 먹 점선 → 줄을 따라 위에서 번개 탄이 연달아 떨어짐 (줄 하나는 용 자리, 나머지는 colGap 이상 떨어짐)
    function pickCols(n, gap) {
      const xs = [Math.max(24, Math.min(W - 24, P.x))];
      for (let k = 0; k < 40 && xs.length < n; k++) {
        const x = 24 + rnd() * (W - 48);
        if (xs.every((v) => Math.abs(v - x) >= gap)) xs.push(x);
      }
      return xs;
    }
    function dropCols(xs, n, step, spd) {
      for (const x of xs) for (let i = 0; i < n; i++) addBullet(x, -8 - i * step, 90, spd, 'rice', 0);
    }
    BOSS_AI.dueoksini = function (b, dt, B) {
      const s = b.s;
      if (b.phase === 0) {
        // ① 북 연타 · 세로 번개
        const p = B.p1;
        if (s.t == null) {
          s.t = 1.0;
          s.d = 2.0;
        }
        if (b.warn > 0) {
          b.warn -= dt;
          if (b.warn <= 0) {
            dropCols(s.cols, p.colN, p.colStep, p.colSpd);
            s.cols = null;
            b.atkT = 0.4;
            G.shake = 0.1;
          }
        } else {
          s.t -= dt;
          if (s.t <= 0) {
            s.t = p.every;
            s.cols = pickCols(p.cols, p.colGap);
            bossWarn(b, p.warn);
          }
        }
        s.d -= dt;
        if (s.d <= 0) {
          s.d = p.drumEvery;
          const off = (rnd() * 360) / p.drumN;
          for (let i = 0; i < p.drumN; i++) addBullet(b.x, b.y + 14, off + (i * 360) / p.drumN, p.drumSpd, 'small', 1);
        }
      } else if (b.phase === 1) {
        // ② 먹구름 소용돌이: 네 팔, flip초마다 도는 방향이 바뀜
        const p = B.p2;
        if (s.sp == null) {
          s.sp = 0;
          s.spT = 0;
          s.dir = 1;
          s.f = p.flip;
          s.ta = 1.4;
        }
        s.f -= dt;
        if (s.f <= 0) {
          s.f = p.flip;
          s.dir = -s.dir;
          s.spT = 0.8;
        } // 바뀔 때 잠깐 쉼
        s.spT -= dt;
        if (s.spT <= 0) {
          s.spT += p.every;
          s.sp += p.turn * s.dir;
          for (let a = 0; a < p.arms; a++) addBullet(b.x, b.y + 10, s.sp + (a * 360) / p.arms, p.spd, 'small', 1);
        }
        s.ta -= dt;
        if (s.ta <= 0) {
          s.ta = p.aimEvery;
          aimFan(b.x, b.y + 24, p.aimN, p.aimSpread, p.aimSpd);
          b.atkT = 0.3;
        }
      } else {
        // ③ 번개 그물: 가로 탄 줄(빈 틈 하나) + 세로 번개 둘
        const p = B.p3;
        if (s.t == null) {
          s.t = 0.8;
          s.hole = W / 2;
        }
        if (b.warn > 0) {
          b.warn -= dt;
          if (b.warn <= 0) {
            for (let x = 10; x < W - 4; x += p.rowGap)
              if (Math.abs(x - s.hole) > p.holeW / 2) addBullet(x, b.y + 30, 90, p.rowSpd, 'small', 1);
            dropCols(s.cols, p.colN, p.colStep, p.colSpd);
            s.cols = null;
            b.atkT = 0.4;
          }
        } else {
          s.t -= dt;
          if (s.t <= 0) {
            s.t = p.every;
            s.hole = Math.max(p.holeW / 2 + 6, Math.min(W - p.holeW / 2 - 6, s.hole + (rnd() - 0.5) * 2 * p.holeMove));
            s.cols = pickCols(p.cols, p.holeW).filter((x) => Math.abs(x - s.hole) > p.holeW * 0.6);
            bossWarn(b, p.warn);
          }
        }
      }
    };
    BOSS_DRAW.dueoksini = function (b) {
      const s = b.s;
      if (s.cols && b.warn > 0) {
        // 세로 번개 줄 예고: 먹 점선이 점점 진해짐
        const k = 1 - b.warn / b.warnMax;
        const cB = 'rgba(31,26,21,' + (0.3 + 0.55 * k) + ')'; // 세로 번개 줄 예고: 점선 → 끊어진 붓 획 여러 개 (자리·진해짐 그대로)
        for (const x of s.cols)
          for (let q = 0; q < 7; q++) {
            const ya = (q * H) / 7 + 4,
              yb = ((q + 0.78) * H) / 7;
            brushPoly(segPts(x, ya, x, yb, 5, 3, (x | 0) + q), 3.5 + 3 * k, cB, (x | 0) * 3 + q, { head: 0.15, tail: 0.5 });
          }
      }
      if (b.phase === 2 && b.warn > 0) {
        // 번개 그물: 빈 틈 자리를 옅은 종이색으로 보여 줌
        softBand(s.hole, b.def.p3.holeW * 1.3, b.y + 22, b.y + 40, '255,250,235', 0.5); // 빈 틈 자리: 테 없는 종이색 번짐
        brushPoly(
          segPts(s.hole - b.def.p3.holeW / 2, b.y + 40, s.hole + b.def.p3.holeW / 2, b.y + 40, 5, 2, 61),
          3,
          'rgba(31,26,21,0.5)',
          61,
          { head: 0.2, tail: 0.4 }
        );
      }
    };

    // 스테이지 6 요괴왕: 탈마다 앞 보스의 패턴을 빌려 씀 → 본모습
    BOSS_AI.yogoewang = function (b, dt, B) {
      const s = b.s;
      if (b.phase < 2) {
        const list = b.phase === 0 ? B.masks1 : B.masks2;
        if (s.mi == null) {
          s.mi = 0;
          s.mt = B.maskT;
          s.sub = {};
          s.mp = 0.4;
        }
        if (s.mp > 0) {
          s.mp -= dt;
          return;
        } // 탈이 바뀌는 사이 잠깐 멈춤
        s.mt -= dt;
        if (s.mt <= 0) {
          s.mi = (s.mi + 1) % list.length;
          s.mt = B.maskT;
          s.sub = {};
          s.mp = B.maskPause;
          b.warn = 0;
          b.decoys = null;
          if (!MASK64) {
            inkAway();
            clearBullets(true);
          }
          const src = D.STAGES[list[s.mi][0]].boss;
          G.label = { text: src.name + '의 탈', t: 0, life: 1.2 };
          emphasis('boss', b.x, b.y);
          return;
        }
        const [si, ph] = list[s.mi],
          src = D.STAGES[si].boss;
        const keep = b.phase,
          keepS = b.s,
          keepDef = b.def;
        b.phase = ph;
        b.s = s.sub;
        b.def = src;
        BOSS_AI[src.key](b, dt, src);
        b.phase = keep;
        b.s = keepS;
        b.def = keepDef;
        b.hold = false;
        b.decoys = null;
      } else {
        // ③ 본모습 · 먹 번짐
        const p = B.p3;
        if (!s.blots) {
          s.blots = [];
          s.t = 0.6;
          s.spT = 0;
          s.sp = 0;
        }
        s.t -= dt;
        if (s.t <= 0) {
          s.t = p.every;
          let x = 0,
            y = 0;
          for (let k = 0; k < 20; k++) {
            x = 40 + rnd() * (W - 80);
            y = 90 + rnd() * H * 0.42;
            if (Math.hypot(x - P.x, y - P.y) >= p.minDist) break;
          }
          s.blots.push({ x, y, t: p.warn });
        }
        for (let i = s.blots.length - 1; i >= 0; i--) {
          const o = s.blots[i];
          o.t -= dt;
          if (o.t <= 0) {
            const off = (rnd() * 360) / p.blotN;
            for (let k = 0; k < p.blotN; k++) addBullet(o.x, o.y, off + (k * 360) / p.blotN, p.blotSpd, 'small', 1);
            addFx(o.x, o.y, 'ink', 0.4, 18);
            s.blots.splice(i, 1);
          }
        }
        s.spT -= dt;
        if (s.spT <= 0) {
          s.spT += p.armEvery;
          s.sp += p.turn;
          for (let a = 0; a < p.arms; a++) addBullet(b.x, b.y + 10, s.sp + (a * 360) / p.arms, p.armSpd, 'rice', 0);
        }
      }
    };
    BOSS_DRAW.yogoewang = function (b) {
      const s = b.s;
      if (b.phase < 2 && s.sub) {
        // 빌린 패턴의 덧그림(세로 번개 줄 등)
        const list = b.phase === 0 ? b.def.masks1 : b.def.masks2,
          src = D.STAGES[list[s.mi || 0][0]].boss;
        if (BOSS_DRAW[src.key] && src.key !== 'jangsanbeom') {
          const keepS = b.s,
            keepP = b.phase,
            keepD = b.def;
          b.s = s.sub;
          b.phase = list[s.mi || 0][1];
          b.def = src;
          BOSS_DRAW[src.key](b);
          b.s = keepS;
          b.phase = keepP;
          b.def = keepD;
        }
        // 남은 탈: 보스 아래 작은 먹 동그라미
        const left = list.length - (s.mi || 0);
        for (let i = 0; i < left; i++) {
          ctx.fillStyle = 'rgba(31,26,21,0.7)';
          ctx.beginPath();
          ctx.arc(b.x - (left - 1) * 8 + i * 16, b.y + b.r + 18, 5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      if (s.blots)
        for (const o of s.blots) {
          // 먹 번짐 예고: 번짐이 진해지며 고리가 좁혀 옴
          const k = 1 - o.t / b.def.p3.warn;
          ctx.fillStyle = 'rgba(28,23,19,' + (0.1 + 0.3 * k) + ')';
          ctx.beginPath();
          ctx.arc(o.x, o.y, 8 + 10 * k, 0, Math.PI * 2);
          ctx.fill();
          brushRing(o.x, o.y, 34 - 20 * k, 4, 'rgba(28,23,19,' + (0.3 + 0.5 * k) + ')', (o.x | 0) + (o.y | 0) * 3);
        }
    };

    // 쓰러진 보스: 1.6초 동안 위로 떠오르며 옅어지고 먹 덩이로 흩어짐
    function drawGhost() {
      const g = G.ghost;
      if (!g) return;
      const im = IMG[bossKey(g.si)],
        k = g.t / 1.6;
      if (!im) return;
      const sz = (g.si === 0 ? D.ART.boss1.size : D.STAGES[g.si].boss.art.size) * (1 + k * 0.15);
      ctx.globalAlpha = Math.max(0, 0.8 * (1 - k));
      ctx.drawImage(im, 0, 0, im.width / 2, im.height / 2, g.x - sz / 2, g.y - sz / 2 + g.yOff - k * 30, sz, sz);
      ctx.globalAlpha = 1;
    }
    // 끝 연출 (요괴왕 뒤): 0~2초 먹이 천천히 번져 화면을 덮음 → 2~3.6초 먹이 걷히며 빈 한지(고요) → 3.6~5.4초 끝 그림이 떠오름
    function drawFinale() {
      const f = G.finale,
        t = f.t;
      if (t < 2.4) {
        // 느린 먹 번짐: 보스 자리에서 퍼지는 먹 덩이 여럿
        const k = Math.min(1, t / 2.0);
        let sd = 77;
        const r = () => {
          sd = (sd * 16807) % 2147483647;
          return sd / 2147483647;
        };
        for (let i = 0; i < 9; i++) {
          const x = f.x + (r() - 0.5) * 260,
            y = f.y + (r() - 0.3) * 420,
            rr = (60 + r() * 120) * Math.min(1, k * (1.2 + r()));
          const g = ctx.createRadialGradient(x, y, 4, x, y, Math.max(6, rr));
          g.addColorStop(0, 'rgba(28,23,19,' + 0.55 * k + ')');
          g.addColorStop(1, 'rgba(28,23,19,0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(x, y, Math.max(6, rr), 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // 고요: 한지색이 덮음 (먹이 걷힘)
      const pk = t < 1.6 ? 0 : Math.min(1, (t - 1.6) / 1.4);
      if (pk > 0) {
        ctx.fillStyle = 'rgba(244,236,218,' + pk + ')';
        ctx.fillRect(0, 0, W, H);
      }
      if (t > 2.6 && t < 4.2) {
        const a = Math.min(1, (t - 2.6) / 0.4, (4.2 - t) / 0.5);
        txt('고요', W / 2, H * 0.46, 30, 'rgba(31,26,21,' + 0.75 * a + ')', 'center', true);
      }
      const ek = t < 3.6 ? 0 : Math.min(1, (t - 3.6) / 1.6);
      if (ek > 0 && IMG.endBg) {
        ctx.globalAlpha = ek;
        ctx.drawImage(IMG.endBg, 0, 0, W, H);
        ctx.globalAlpha = 1;
      }
    }
    // 단계마다 몸에 먹 금(깨진 수만큼). 요괴왕은 탈 자리(얼굴 높이)에 금 + 먹 가림
    function drawCracks(b, sz) {
      if (b.phase <= 0) return;
      const seed = b.def.key.length * 7 + 3;
      let sd = seed;
      const r = () => {
        sd = (sd * 16807) % 2147483647;
        return sd / 2147483647;
      };
      ctx.save();
      ctx.strokeStyle = 'rgba(20,16,12,' + 0.75 * b.alpha + ')';
      ctx.lineCap = 'round';
      const mask = b.def.key === 'yogoewang',
        cy = b.y + (mask ? -sz * 0.12 : 0);
      for (let k = 0; k < b.phase; k++) {
        const x0 = b.x + (r() - 0.5) * sz * 0.5,
          y0 = cy - sz * 0.22 + r() * sz * 0.1;
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        let x = x0,
          y = y0;
        for (let i = 0; i < 4; i++) {
          x += (r() - 0.5) * 22;
          y += sz * 0.08 + r() * 8;
          ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x0 + 4, y0 + 10);
        ctx.lineTo(x0 + 14 * (r() - 0.5) * 2, y0 + 26);
        ctx.stroke();
        if (mask) {
          ctx.fillStyle = 'rgba(20,16,12,' + 0.35 * b.alpha + ')';
          ctx.beginPath();
          ctx.ellipse(x0, y0 + 14, 13, 9, r() * 2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      if (b.phT > 0) {
        ctx.strokeStyle = 'rgba(255,250,235,' + 0.8 * b.phT + ')';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r * (1.6 - b.phT * 0.5), 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }
    function drawAura(b, sz) {
      // 먹 번짐 기운: 몸 뒤에서 천천히 도는 옅은 먹 덩이
      ctx.save();
      for (let i = 0; i < 7; i++) {
        const a = b.t * 0.7 + i * 0.9,
          rr = sz * (0.42 + 0.06 * Math.sin(b.t * 2 + i)),
          x = b.x + Math.cos(a) * rr,
          y = b.y + Math.sin(a) * rr * 0.8;
        const g = ctx.createRadialGradient(x, y, 2, x, y, 30);
        g.addColorStop(0, 'rgba(28,23,19,0.32)');
        g.addColorStop(1, 'rgba(28,23,19,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, 30, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 보스 위 덧그림(안개 등): 용·적 위, 적탄 아래
    function drawBossOver() {
      const b = G.boss;
      if (!b || !b.s.fog) return;
      for (const f of b.s.fog) {
        const g = ctx.createRadialGradient(f.x, f.y, 4, f.x, f.y, b.def.p1.fogR);
        g.addColorStop(0, 'rgba(246,242,232,0.78)');
        g.addColorStop(0.6, 'rgba(246,242,232,0.5)');
        g.addColorStop(1, 'rgba(246,242,232,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(f.x, f.y, b.def.p1.fogR, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    function updateSpecial(dt) {
      const s = G.sp,
        d = s.def;
      s.t += dt;
      if (s.kind === 'beam' && G.bossOnly && window.STAR54.on) {
        // v56 동방칠수(하늘 길 보스전): 별자리마다 큰 별 하나가 보스에게(d.hit), 마지막에 일곱이 함께(d.fin 을 나눔). 별이 찍힌 자리 둘레 적탄 지움. 겨눌 필요 없음
        const N = window.STAR54.ST,
          b = G.boss;
        if (!s.falls) {
          s.falls = [];
          s.si = 0;
        }
        const add = (i, j, t, dmg) => {
          const m = N.MAN[i][j];
          s.falls.push({ u: m[0], w: m[1], t, dmg, big: dmg > 0, ang: i * 2.4 + j * 1.7 });
        };
        while (s.si < 7 && s.t >= N.T(s.si)) {
          const i = s.si++;
          N.MAN[i].forEach((_, j) => add(i, j, s.t + N.FALL + j * 0.02, j === N.BIG[i] ? d.hit : 0));
        }
        if (s.si === 7 && s.t >= N.FIN - N.FALL) {
          s.si = 8;
          for (let i = 0; i < 7; i++) add(i, N.BIG[i], N.FIN + i * 0.02, d.fin / 7);
        }
        for (const f of s.falls) {
          if (f.ok) continue;
          const sx = W * f.u,
            sy = H * f.w;
          if (b) {
            const r = b.r * (f.big ? 1.15 : 2.2);
            f.x = b.x + Math.cos(f.ang) * r;
            f.y = b.y + Math.sin(f.ang) * r * 0.85;
          } else {
            f.x = sx;
            f.y = sy;
          } // 그림 자리: 얼굴을 비켜 보스 둘레
          if (s.t < f.t) continue;
          f.ok = 1;
          if (f.dmg) damageBoss(f.dmg);
          for (let i = bullets.items.length - 1; i >= 0; i--) {
            const t = bullets.items[i];
            if ((t.x - sx) ** 2 + (t.y - sy) ** 2 < d.clr * d.clr) {
              G.score += 10;
              bullets.kill(i);
            }
          }
        }
        clearNear(P.x, P.y, d.guardR);
      } else if (s.kind === 'beam') {
        // 용 위로 세로 기둥. 기둥 안 적탄 지움 · 적 깎음. 용을 따라 움직임
        const hw = d.w / 2;
        for (let i = bullets.items.length - 1; i >= 0; i--) {
          const t = bullets.items[i];
          if (Math.abs(t.x - P.x) < hw + 6 && t.y < P.y + 10) {
            G.score += 10;
            if (rnd() < 0.3) addFx(t.x, t.y, 'pop', 0.18, 4);
            bullets.kill(i);
          }
        }
        for (let i = enemies.items.length - 1; i >= 0; i--) {
          const e = enemies.items[i];
          if (!e.hidden && e.y < P.y && Math.abs(e.x - P.x) < hw + e.r) {
            e.hp -= d.dps * dt;
            e.flash = 0.05;
            if (e.hp <= 0) killEnemy(i);
          }
        }
        if (G.mid && Math.abs(G.mid.x - P.x) < hw + G.mid.r + (G.mid.def.twin || 0)) damageMid(d.dps * dt);
        if (G.boss && Math.abs(G.boss.x - P.x) < hw + G.boss.r) damageBoss(d.bossDps * dt);
        clearNear(P.x, P.y, d.guardR); // 용 둘레도 조금 지켜 줌
      } else if (s.kind === 'shield') {
        // 용 둘레 회오리: 적탄 지움 + 닿은 적 깎음
        const r = d.r,
          r2 = r * r;
        for (let i = bullets.items.length - 1; i >= 0; i--) {
          const t = bullets.items[i];
          if ((t.x - P.x) ** 2 + (t.y - P.y) ** 2 < r2) {
            G.score += 10;
            if (rnd() < 0.3) addFx(t.x, t.y, 'pop', 0.18, 4);
            bullets.kill(i);
          }
        }
        for (let i = enemies.items.length - 1; i >= 0; i--) {
          const e = enemies.items[i];
          if (!e.hidden && (e.x - P.x) ** 2 + (e.y - P.y) ** 2 < (r + e.r) ** 2) {
            e.hp -= d.dps * dt;
            e.flash = 0.05;
            if (e.hp <= 0) killEnemy(i);
          }
        }
        if (G.mid && Math.hypot(G.mid.x - P.x, G.mid.y - P.y) < r + G.mid.r) damageMid(d.dps * dt);
        if (G.boss && Math.hypot(G.boss.x - P.x, G.boss.y - P.y) < r + G.boss.r) damageBoss(d.bossDps * dt);
        // 바람이 위로 쳐 올림: 화면 위쪽 보스에게도 조금씩 (붙지 않아도 쓸모 있게)
        if (G.boss) damageBoss(d.bossDps * 0.35 * dt);
      } else if (s.kind === 'vortex') {
        // 먹 소용돌이: 둘레 적탄을 빨아들임(먹은 수를 셈) → 끝날 때 먹은 만큼 되쏨
        const R = d.r,
          R2 = R * R;
        for (let i = bullets.items.length - 1; i >= 0; i--) {
          const t = bullets.items[i],
            dx = s.x - t.x,
            dy = s.y - t.y,
            dd = dx * dx + dy * dy;
          if (dd < 14 * 14) {
            s.eaten++;
            G.score += 10;
            bullets.kill(i);
            continue;
          }
          if (dd < R2) {
            const l = Math.sqrt(dd),
              k = d.pull / l;
            t.vx = dx * k - (dy / l) * 60;
            t.vy = dy * k + (dx / l) * 60;
            t.rv = 0;
          }
        }
        // 소용돌이에 닿은 적은 먹힘 (보스·중간 보스는 끝날 때 한 번 크게)
        for (let i = enemies.items.length - 1; i >= 0; i--) {
          const e = enemies.items[i];
          if (!e.hidden && (e.x - s.x) ** 2 + (e.y - s.y) ** 2 < (R * 0.55) ** 2) {
            e.hp -= d.hit * dt * 2;
            e.flash = 0.05;
            if (e.hp <= 0) killEnemy(i);
          }
        }
        // 화면 밖에서 새로 생기는 탄까지 끝없이 먹지 않게: 1.6배 범위 안 탄은 천천히 끌어당김
        if (s.t + dt >= s.dur) {
          const n = Math.min(d.maxBack, 12 + s.eaten);
          for (let k = 0; k < n; k++) {
            if (shots.items.length > 290) break;
            const a = (-90 + (k - (n - 1) / 2) * (150 / Math.max(1, n - 1))) * RAD,
              sh = shots.get();
            sh.x = s.x;
            sh.y = s.y;
            sh.vx = Math.cos(a) * 300;
            sh.vy = Math.sin(a) * 300;
            sh.dmg = d.perBullet;
            sh.type = 'back';
            sh.w = 5;
            sh.hits.length = 0;
            sh.life = 0;
            sh.blue = false;
            sh.pc = 0;
            sh.hm = 0;
          }
          if (G.boss) damageBoss(d.bossHit);
          if (G.mid) damageMid(d.bossHit);
          for (let k = 0; k < 10; k++) addFx(s.x + (rnd() - 0.5) * 80, s.y + (rnd() - 0.5) * 80, 'ink', 0.4, 12 + rnd() * 10);
          emphasis('sp', s.x, s.y);
          G.shake = Math.max(G.shake || 0, 0.12);
        }
      } else if (s.kind === 'storm') {
        // 번개가 차례로 떨어짐: 적(보스 포함) 하나를 치고, 떨어진 둘레 적탄을 지움
        s.next -= dt;
        while (s.next <= 0 && s.t < d.dur) {
          s.next += d.every;
          const cand = enemies.items.filter((e) => e.y > 10 && e.y < H && !e.hidden);
          let x, y;
          const B = bossOk() ? G.boss : midOk() ? G.mid : null; // v31: 쉬는 보스를 골라 번개를 버리던 것 고침
          if (B && (rnd() < 0.5 || !cand.length)) {
            x = B.x + (rnd() - 0.5) * 30;
            y = B.y;
            if (B === G.boss) damageBoss(d.bossHit);
            else damageMid(d.bossHit * 1.5);
          } else if (cand.length) {
            const e = cand[(rnd() * cand.length) | 0];
            x = e.x;
            y = e.y;
            e.hp -= d.hit;
            e.flash = 0.1;
            if (e.hp <= 0) killEnemy(enemies.items.indexOf(e));
          } else {
            x = 30 + rnd() * (W - 60);
            y = 80 + rnd() * H * 0.6;
          }
          addBolt(x + (rnd() - 0.5) * 40, -10, x, y, 0.32);
          addFx(x, y, 'ring', 0.35, 30);
          addFx(x, y, 'ink', 0.3, 14);
          addFx(x, y - 30, 'zap', 0.25, 90);
          if (G.sp) clearNear(x, y, d.clearR);
        }
      } else if (s.kind === 'firesea') {
        for (let i = enemies.items.length - 1; i >= 0; i--) {
          const e = enemies.items[i];
          if (e.y > -10) {
            e.hp -= d.dps * dt;
            e.flash = 0.05;
            if (e.hp <= 0) killEnemy(i);
          }
        }
        if (G.mid) damageMid(d.dps * 2 * dt);
        if (G.boss) damageBoss(d.bossDps * dt);
        for (let i = bullets.items.length - 1; i >= 0; i--) {
          const t = bullets.items[i];
          if (t.y > H * (1 - Math.min(1, s.t / 0.4))) {
            G.score += 10;
            bullets.kill(i);
          }
        }
      } else {
        const line = H + 20 - Math.min(1, s.t / d.rise) * (H + 60);
        s.line = line;
        for (let i = bullets.items.length - 1; i >= 0; i--) {
          const t = bullets.items[i];
          if (t.y > line) {
            G.score += 10;
            if (rnd() < 0.3) addFx(t.x, t.y, 'pop', 0.2, 4);
            bullets.kill(i);
          }
        }
        for (let i = enemies.items.length - 1; i >= 0; i--) {
          const e = enemies.items[i];
          if (e.y > line && !s.hitIds[e.id]) {
            s.hitIds[e.id] = 1;
            e.hp -= d.hit;
            e.flash = 0.1;
            if (e.hp <= 0) killEnemy(i);
          }
        }
        if (G.mid && G.mid.y > line && !s.hitIds.mid) {
          s.hitIds.mid = 1;
          damageMid(d.hit * 3);
        }
        if (G.boss && G.boss.y > line && !s.hitIds.boss) {
          s.hitIds.boss = 1;
          damageBoss(d.bossHit);
        }
      }
      if (G.sp && s.t >= s.dur) {
        if (s.kind === 'tide') G.guardT = d.guardAfter;
        G.sp = null;
      }
    }

    // ── 그리기 ──────────────────────────────────────────────────
    function L() {
      ctx.setTransform(RS, 0, 0, RS, ox * dpr, oy * dpr);
    } // 논리 좌표

    function drawBg() {
      const im = IMG[bgKey(G ? G.si : 0)] || IMG.bg;
      if (im) {
        const bh = (W * im.height) / im.width,
          s = G ? G.scroll : 0;
        const i0 = Math.floor(s / bh);
        for (let i = i0; i <= i0 + 2; i++) {
          const y = H - (i + 1) * bh + s;
          if (y > H || y + bh < 0) continue;
          // 한 장씩 위아래 뒤집어 이어 붙임 (아트방향서 E-1: 이음매가 맞음). 1px 겹쳐 틈 방지
          if (i % 2) {
            ctx.save();
            ctx.translate(0, y + bh);
            ctx.scale(1, -1);
            ctx.drawImage(im, 0, -0.75, W, bh + 1.5);
            ctx.restore();
          } else ctx.drawImage(im, 0, y - 0.75, W, bh + 1.5);
        }
      } else {
        ctx.fillStyle = PAPER;
        ctx.fillRect(0, 0, W, H);
      }
      const s = G ? G.scroll : 0;
      const my = (s * 1.9) % H,
        py = (s * 3.2) % H;
      ctx.drawImage(SPR.mist, 0, my - H, W, H);
      ctx.drawImage(SPR.mist, 0, my, W, H);
      if (!G || ST().pine) {
        ctx.drawImage(SPR.pine, 0, py - H, W, H);
        ctx.drawImage(SPR.pine, 0, py, W, H);
      }
    }

    function drawEnemy(e) {
      if (e.esc) escMark(e); // v40 (a): 보스가 부른 졸개 — 한지색 받침 + 먹 테, 나올 때 먹 고리가 좁혀 옴 (그림만)
      if (e.move === 'appear' && e.phase === 0) {
        // 망량: 안개 속에서 드러남 — 옅은 먹 번짐이 진해지며 모양이 떠오름 (아직 맞지도 닿지도 않음)
        const k = e.alpha;
        ctx.fillStyle = 'rgba(28,23,19,' + (0.1 + 0.12 * k) + ')';
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.r * (2.2 - k), 0, Math.PI * 2);
        ctx.fill();
        brushRing(e.x, e.y, e.r * (2.2 - k), 4, 'rgba(28,23,19,' + (0.25 + 0.4 * k) + ')', (e.x | 0) + 5);
        const Z0 = SPR.zako && SPR.zako[e.kind];
        if (Z0) {
          const sz = SPR.zakoSz[e.kind];
          ctx.globalAlpha = k * 0.6;
          ctx.drawImage(Z0[0], e.x - sz / 2, e.y - sz / 2, sz, sz);
          ctx.globalAlpha = 1;
        }
        return;
      }
      if (e.hidden) {
        // 사라진 그슨대: 나타날 자리에 먹 고리가 좁혀 옴 (예고)
        const k = Math.min(1, e.t2 / 0.45);
        brushRing(e.nx, e.ny, 26 - 14 * k, 4, 'rgba(28,23,19,' + (0.25 + 0.45 * k) + ')', (e.nx | 0) + (e.ny | 0));
        return;
      }
      const Z = SPR.zako && SPR.zako[e.kind];
      if (Z) {
        // 그림 세션 시트 (4프레임, 미리 줄여 둔 것)
        const f = ((e.t * 6) | 0) % Z.length,
          sz = SPR.zakoSz[e.kind];
        ctx.globalAlpha = e.alpha * (e.flash > 0 ? 0.6 : 1);
        ctx.drawImage(Z[f], e.x - sz / 2, e.y - sz / 2, sz, sz);
        ctx.globalAlpha = 1;
        return;
      }
      const sp = SPR.enemy[e.kind][((e.t * 4) | 0) % 2];
      if (e.flash > 0) ctx.globalAlpha = 0.55;
      ctx.drawImage(sp.c, e.x - sp.s / 2, e.y - sp.s / 2, sp.s, sp.s);
      ctx.globalAlpha = 1;
    }

    function escMark(e) {
      const Z = SPR.zako && SPR.zako[e.kind],
        r = Z ? SPR.zakoSz[e.kind] * 0.42 : e.r * 1.4,
        ta = e.t || 0,
        a = e.move === 'appear' && e.phase === 0 ? e.alpha : e.alpha == null ? 1 : e.alpha;
      ctx.fillStyle = 'rgba(248,241,224,' + 0.62 * a + ')';
      ctx.beginPath();
      ctx.arc(e.x, e.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(28,23,19,' + 0.55 * a + ')';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      if (ta < 0.6) brushRing(e.x, e.y, r * (2.4 - (2 * ta) / 0.6), 3, 'rgba(28,23,19,' + 0.6 * (1 - ta / 0.6) + ')', (e.x | 0) + 11);
    }
    function drawBossWarn(b) {
      // 공격 준비 먹 고리 + 우두머리별 예고(BOSS_DRAW) — 그림만, 판정 없음
      if (!SPR.boss) return;
      if (b.warn > 0) {
        // 공격 준비: 먹 고리가 퍼짐 (빛 없음)
        const k = 1 - b.warn / b.warnMax;
        brushRing(b.x, b.y + 30, 18 + 40 * k, 6, 'rgba(31,26,21,' + (0.25 + 0.5 * k) + ')', 101);
      }
      if (BOSS_DRAW[b.def.key]) BOSS_DRAW[b.def.key](b);
    }
    function drawBoss(b) {
      const A = b.def.art;
      if (SPR.boss) {
        // 그림 세션 시트 2×2 (미리 줄여 둔 것)
        let c = ((b.t * 2) | 0) & 1,
          r = 0;
        if (b.warn > 0) {
          c = 0;
          r = 1;
        } else if (b.atkT > 0) {
          c = 1;
          r = 1;
        }
        const sz = SPR.bossSize,
          im = SPR.boss[r * 2 + c];
        if (b.decoys) {
          // 분신: 옅게 (진짜와 구분되게)
          ctx.globalAlpha = b.def.p2.decoyAlpha * b.alpha;
          for (const d of b.decoys) ctx.drawImage(SPR.boss[((b.t * 2 + 1) | 0) % 2], d.x - sz / 2, b.y - sz / 2 + A.yOff, sz, sz);
        }
        if (b.phase === b.def.phases.length - 1) drawAura(b, sz); // 마지막 단계: 몸 둘레 먹 기운
        ctx.globalAlpha = b.alpha;
        ctx.drawImage(im, b.x - sz / 2, b.y - sz / 2 + A.yOff, sz, sz);
        ctx.globalAlpha = 1;
        drawCracks(b, sz);
        // v39 B: 보스 예고는 render()에서 필살·내 효과·안개 위에 그림
        return;
      }
      ctx.save();
      ctx.translate(b.x, b.y);
      const wash = 'rgba(176,138,82,0.30)'; // 우두머리 담채 한 가지 (황토, 채도 낮게)
      // 방망이 (오른쪽), 내려치기 예고 때 높이 듦
      ctx.save();
      ctx.translate(38, 6);
      ctx.rotate((-35 - b.club * 70) * RAD);
      inkShape(
        ctx,
        () => {
          ctx.beginPath();
          ctx.moveTo(-4, 0);
          ctx.lineTo(-9, 44);
          ctx.quadraticCurveTo(0, 54, 9, 44);
          ctx.lineTo(4, 0);
          ctx.closePath();
        },
        wash
      );
      dots(
        ctx,
        [
          [-4, 30],
          [4, 36],
          [-3, 42],
          [3, 24]
        ],
        PAPER,
        1.8
      );
      ctx.restore();
      // 팔
      inkShape(ctx, () => {
        ctx.beginPath();
        ctx.ellipse(-40, 8, 12, 9, 0.4, 0, Math.PI * 2);
        ctx.moveTo(52, 8);
        ctx.ellipse(40, 8, 12, 9, -0.4, 0, Math.PI * 2);
      });
      // 몸통·머리
      inkShape(
        ctx,
        () => {
          ctx.beginPath();
          ctx.ellipse(0, 0, 40, 36, 0, 0, Math.PI * 2);
        },
        wash
      );
      inkShape(ctx, () => {
        ctx.beginPath();
        ctx.moveTo(-8, -30);
        ctx.quadraticCurveTo(-4, -58, 6, -62);
        ctx.quadraticCurveTo(4, -44, 9, -30);
        ctx.closePath();
      });
      // 털 (먹 갈필)
      ctx.strokeStyle = 'rgba(239,228,204,0.35)';
      ctx.lineWidth = 1.4;
      for (let i = -3; i <= 3; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 9, -30);
        ctx.lineTo(i * 11, -38 - (i % 2) * 4);
        ctx.stroke();
      }
      // 눈·입
      ctx.fillStyle = PAPER;
      ctx.beginPath();
      ctx.ellipse(-14, 2, 8, 7, 0, 0, Math.PI * 2);
      ctx.ellipse(14, 2, 8, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = INK;
      const lx = Math.max(-3, Math.min(3, (P.x - b.x) / 40));
      ctx.beginPath();
      ctx.arc(-14 + lx, 4, 3.4, 0, Math.PI * 2);
      ctx.arc(14 + lx, 4, 3.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = PAPER;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-16, 20);
      ctx.quadraticCurveTo(0, 28, 16, 20);
      ctx.stroke();
      ctx.fillStyle = PAPER;
      ctx.beginPath();
      ctx.moveTo(-11, 21);
      ctx.lineTo(-8, 29);
      ctx.lineTo(-5, 22.5);
      ctx.moveTo(11, 21);
      ctx.lineTo(8, 29);
      ctx.lineTo(5, 22.5);
      ctx.fill();
      ctx.restore();
      if (b.warn > 0) {
        // 내려치기 예고: 먹 고리 (빛 없음)
        brushRing(
          b.x,
          b.y + 30,
          18 + 40 * (1 - b.warn / b.warnMax),
          6,
          'rgba(31,26,21,' + (0.25 + 0.5 * (1 - b.warn / b.warnMax)) + ')',
          103
        );
      }
    }

    function drawMid(m) {
      if (m.bl > 0 && m.bl < 0.3) {
        // 나타날 자리 예고
        brushRing(m.bx, m.y, 40 - m.bl * 60, 5, 'rgba(28,23,19,0.55)', 107);
      }
      if (m.def.shadow) {
        m.def.shadow.forEach((si, k) => {
          const im = IMG[bossKey(si)];
          if (!im) return;
          const ox = k ? m.def.twin : -m.def.twin,
            sz = 96;
          ctx.globalAlpha = 0.5 * m.alpha;
          ctx.drawImage(im, 0, 0, im.width / 2, im.height / 2, m.x + ox - sz / 2, m.y - sz / 2 + Math.sin(m.t * 2 + k) * 3, sz, sz);
        });
        ctx.globalAlpha = 1;
        return;
      }
      const Z = SPR.zako && SPR.zako[m.def.spr];
      if (Z) {
        const sz = SPR.zakoSz[m.def.spr];
        ctx.globalAlpha = m.alpha;
        for (const ox of m.def.twin ? [-m.def.twin, m.def.twin] : [0])
          ctx.drawImage(Z[((m.t * 5 + (ox > 0 ? 2 : 0)) | 0) % Z.length], m.x + ox - sz / 2, m.y - sz / 2, sz, sz);
        ctx.globalAlpha = 1;
        return;
      }
      const sp = SPR.enemy.midboss[((m.t * 3) | 0) % 2];
      ctx.drawImage(sp.c, m.x - sp.s / 2, m.y - sp.s / 2, sp.s, sp.s);
    }

    // 보스안2(7): 내 탄 그림 시트의 먹 실루엣(한 번만 구움) — 그림 탄 뒤에 1.35배로 깔아 구름·종이 바탕에서 테처럼 보이게
    const INKS = new Map();
    function inkOf(im) {
      if (!im) return null;
      let c = INKS.get(im);
      if (!c) {
        c = mkCanvas(im.width, im.height);
        const g = c.getContext('2d');
        g.drawImage(im, 0, 0);
        g.globalCompositeOperation = 'source-in';
        g.fillStyle = 'rgb(30,24,20)';
        g.fillRect(0, 0, c.width, c.height);
        INKS.set(im, c);
      }
      return c;
    }
    function shotSpr(im, sx, sy, dx, dy, dw, dh, a) {
      // (0,0) 둘레로 이미 옮겨 둔 상태에서 그림 탄 한 발

      const cx = dx + dw / 2,
        cy = dy + dh / 2,
        ink = inkOf(im);
      if (ink) {
        ctx.globalAlpha = 0.42;
        ctx.drawImage(ink, sx, sy, 256, 256, cx - dw * 0.68, cy - dh * 0.68, dw * 1.36, dh * 1.36);
      }
      ctx.globalAlpha = 0.95;
      ctx.drawImage(im, sx, sy, 256, 256, cx - dw * 0.57, cy - dh * 0.57, dw * 1.14, dh * 1.14);
    }
    function drawShots() {
      // 내 탄 규칙(보완 1): 적탄보다 아래 층, 옅고 반투명, 가는 붓 획 모양. 테·흰 심지·둥근 모양은 적탄 전용.
      // 성능: 같은 모양은 한 경로로 모아 한 번에 그림.
      const it = shots.items;
      const fa = IMG.fxShotA,
        fb = IMG.fxShotB;
      // 흑룡 되쏜 탄(필살)은 용 종류와 상관없이 먹 획으로
      let has = 0;
      for (const s of it) has |= s.blue ? 64 : TYPEBIT[s.type] || 0;
      if (has & 64) {
        // 청룡 탄: 먹 꼬리를 끄는 별(기운이 바뀌어도 같은 색)
        ctx.globalAlpha = window.STAR54.on ? 0.92 : 0.78;
        for (const s of it)
          if (s.blue) window.INK53.shot(ctx, s.x, s.y - 5, s.type === 'dark' ? s.w * 3.2 + 6 : window.STAR69 && window.STAR69.ready() ? 35 : 28, Math.atan2(s.vy, s.vx), 1, (s.x | 0) & 1);
        ctx.globalAlpha = 1;
      }
      if (has & 32) {
        // 흑룡 필살로 되쏜 탄: 먹 획
        ctx.strokeStyle = 'rgba(40,30,50,0.78)';
        ctx.lineWidth = 3.8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        for (const s of it)
          if (s.type === 'back') {
            const k = 1 / Math.hypot(s.vx, s.vy);
            ctx.moveTo(s.x - s.vx * k * 10, s.y - s.vy * k * 10);
            ctx.lineTo(s.x + s.vx * k * 4, s.y + s.vy * k * 4);
          }
        ctx.stroke();
        ctx.lineCap = 'butt';
      }
      // v58 화·수·뇌·흑룡 탄: 하늘 판 숨결과 같은 먹 덩이(그 용 그림을 받은 때만)
      const N58 = window.INK58;
      if (N58 && N58.on) {
        ctx.globalAlpha = 0.86;
        for (const id in BOSS58) {
          if (!(has & TYPEBIT[id]) || !N58.ready(id)) continue;
          for (const s of it)
            if (s.type === id && !s.blue) N58.bossShot(ctx, id, s.x, s.y, Math.atan2(s.vy, s.vx), id === 'dark' ? s.w * 3.8 : BOSS58[id], s.x | 0);
          has &= ~TYPEBIT[id];
        }
        ctx.globalAlpha = 1;
      }
      const N57 = window.INK57;
      if (has & 8 && N57 && N57.ready('wind')) {
        // v57 풍룡 탄: 먹 바람결(풀빛 심)
        ctx.globalAlpha = 0.92;
        for (const s of it) if (s.type === 'wind' && !s.blue) N57.bossGust(ctx, s.x, s.y, Math.atan2(s.vy, s.vx), s.side < 0 ? 1 : 0);
        ctx.globalAlpha = 1;
      } else if (has & 8) {
        // 풍룡: 바람 칼날 그림(4×4 넷째 줄), 움직이는 쪽으로 돌림
        ctx.globalAlpha = 0.66;
        for (const s of it) {
          if (s.type !== 'wind' || s.blue) continue;
          const f = ((s.life * 14) | 0) % 4,
            a = Math.atan2(s.vy, s.vx) + Math.PI / 2;
          ctx.save();
          ctx.translate(s.x, s.y);
          ctx.rotate(a);
          if (s.side < 0) ctx.scale(-1, 1);
          if (fa) shotSpr(fa, f * 256, 3 * 256, -10, -11.5, 20, 20, 0.66);
          else {
            ctx.fillStyle = 'rgba(80,150,120,0.5)';
            ctx.fillRect(-2, -8, 4, 16);
          }
          ctx.restore();
        }
        ctx.globalAlpha = 1;
      }
      if (has & 16) {
        // 흑룡: 검은 구슬 그림(둘째 시트 첫 줄)
        ctx.globalAlpha = 0.7;
        for (const s of it) {
          if (s.type !== 'dark' || s.blue) continue;
          const f = ((s.life * 10) | 0) % 4,
            z = s.w * 3.2;
          if (fb) shotSpr(fb, f * 256, 0, s.x - z / 2, s.y - z / 2, z, z, 0.7);
          else {
            ctx.fillStyle = 'rgba(40,30,50,0.6)';
            ctx.beginPath();
            ctx.arc(s.x, s.y, s.w, 0, 6.29);
            ctx.fill();
          }
        }
        ctx.globalAlpha = 1;
      }
      if (has & 1) {
        // 화룡: 주홍~주황 먹빛 붓 획 (v23: 진홍 → 주홍. 구미호 자홍 적탄과 한눈에 갈리게) — 먹 그림자 + 주홍 + 주황 속
        ctx.lineCap = 'round';
        ctx.strokeStyle = 'rgba(46,24,12,0.5)';
        ctx.lineWidth = 8.2;
        ctx.beginPath();
        for (const s of it) {
          if (s.type !== 'fire' || s.blue) continue;
          const k = 1 / Math.hypot(s.vx, s.vy),
            c = s.vx * k,
            n = s.vy * k;
          ctx.moveTo(s.x - c * 10, s.y - n * 10);
          ctx.lineTo(s.x + c * 4, s.y + n * 4);
        }
        ctx.stroke();
        ctx.strokeStyle = 'rgba(206,82,22,0.9)';
        ctx.lineWidth = 5;
        ctx.beginPath();
        for (const s of it) {
          if (s.type !== 'fire' || s.blue) continue;
          const k = 1 / Math.hypot(s.vx, s.vy),
            c = s.vx * k,
            n = s.vy * k;
          ctx.moveTo(s.x - c * 9, s.y - n * 9);
          ctx.lineTo(s.x + c * 5, s.y + n * 5);
        }
        ctx.stroke();
        ctx.strokeStyle = 'rgba(250,186,90,0.85)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (const s of it) {
          if (s.type !== 'fire' || s.blue) continue;
          const k = 1 / Math.hypot(s.vx, s.vy),
            c = s.vx * k,
            n = s.vy * k;
          ctx.moveTo(s.x - c * 5, s.y - n * 5);
          ctx.lineTo(s.x + c * 4, s.y + n * 4);
        }
        ctx.stroke();
        ctx.lineCap = 'butt';
      }
      if (has & 4) {
        // 뇌룡: 번개 그림(4×4 셋째 줄), 나아가는 쪽으로 돌림 + 아주 옅은 황토 획(밝은 바탕에서도 보이게)
        if (fa) {
          ctx.globalAlpha = 0.68;
          for (const s of it) {
            if (s.type !== 'elec' || s.blue) continue;
            const fr = ((s.life * 16) | 0) % 4;
            ctx.save();
            ctx.translate(s.x, s.y);
            ctx.rotate(Math.atan2(s.vy, s.vx) + Math.PI / 2);
            shotSpr(fa, fr * 256, 2 * 256, -12, -16, 24, 28, 0.68);
            ctx.restore();
          }
          ctx.globalAlpha = 1;
        }
        ctx.strokeStyle = 'rgba(70,50,14,0.5)';
        ctx.lineWidth = 3.4;
        ctx.beginPath();
        for (const s of it) {
          if (s.type !== 'elec' || s.blue) continue;
          const k = 1 / Math.hypot(s.vx, s.vy),
            c = s.vx * k,
            n = s.vy * k,
            z = ((s.life * 40) | 0) % 2 ? 3 : -3;
          ctx.moveTo(s.x - c * 12, s.y - n * 12);
          ctx.lineTo(s.x - c * 5 - n * z, s.y - n * 5 + c * z);
          ctx.lineTo(s.x + c * 4, s.y + n * 4);
        }
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255,236,170,0.40)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      if (has & 2) {
        // 수룡: 물줄기 붓 획 (v23) — 머리가 굵고 꼬리가 가늘게 빠지며 바깥으로 살짝 휨 + 물방울 튐. 한 발마다 길이·휨이 달라 나란한 막대로 안 읽힘
        const stream = (x, y, hw, len, bend) => {
          ctx.moveTo(x, y - 11);
          ctx.quadraticCurveTo(x + hw * 1.15, y - 9, x + hw * 0.85, y - 2);
          ctx.quadraticCurveTo(x + hw * 0.35 + bend * 0.45, y + len * 0.45, x + bend, y + len);
          ctx.quadraticCurveTo(x - hw * 0.3 + bend * 0.45, y + len * 0.45, x - hw * 0.85, y - 2);
          ctx.quadraticCurveTo(x - hw * 1.15, y - 9, x, y - 11);
        };
        const W2 = [];
        for (const s of it)
          if (s.type === 'water' && !s.blue) {
            const id = (s.vid || 0) * 13 + (s.x | 0),
              v = hsh(id, 3),
              sg = Math.abs(s.x - P.x) > 4 ? Math.sign(s.x - P.x) : hsh(id, 4) < 0.5 ? -1 : 1,
              ph = s.life * 9 + v * 6;
            W2.push([s, v, sg * (2 + 4 * v) + Math.sin(ph) * 1.8, 15 + 16 * v, id]);
          } // id = 탄 번호 → 탄마다 길이·휨이 다름
        ctx.fillStyle = 'rgba(34,70,146,0.85)';
        ctx.beginPath();
        for (const [s, v, bend, len] of W2) stream(s.x, s.y, s.w * (0.36 + 0.14 * v) * 1.95, len, bend);
        ctx.strokeStyle = 'rgba(20,26,44,0.5)';
        ctx.lineWidth = 2.2;
        ctx.stroke();
        ctx.fill();
        ctx.fillStyle = 'rgba(170,200,235,0.42)';
        ctx.beginPath(); // 밝은 속 획
        for (const [s, v, bend, len] of W2) stream(s.x - s.w * 0.08, s.y - 2, s.w * 0.13, len * 0.55, bend * 0.6);
        ctx.fill();
        ctx.fillStyle = 'rgba(40,78,150,0.38)';
        ctx.beginPath(); // 물방울 튐 (머리 옆, 깜빡이며 자리 바뀜)
        for (const [s, v, , , id] of W2) {
          const t = ((G.t * 6) | 0) + id;
          for (let q = 0; q < 2; q++) {
            const h = hsh(id + q * 31, t);
            if (h < 0.45) continue;
            const dx = (q ? 1 : -1) * (s.w * 0.55 + h * 5),
              dy = -4 + hsh(t, id + q) * 12,
              r = 0.9 + h * 1.2;
            ctx.moveTo(s.x + dx + r, s.y + dy);
            ctx.arc(s.x + dx, s.y + dy, r, 0, 6.29);
          }
        }
        ctx.fill();
      }
    }
    const frnd = Math.random; // 겉모습 효과용(게임 결과에 쓰는 rnd 와 따로 → 봇 결과가 그대로)
    let vidSeq = 0; // 수룡 탄 그림 번호 (겉모습만)
    const BOSS58 = { fire: 27, water: 31, elec: 30, dark: 0 }; // v58 보스전 탄 그림 너비
    const TYPEBIT = { fire: 1, water: 2, elec: 4, wind: 8, dark: 16, back: 32 };
    const BLUECOL = { wind: 0, elec: 1, water: 2, fire: 3 };

    function drawOrbs() {
      for (const o of orbs.items) {
        // 기운 구슬: 옥색, 흰 테 (줍는 것 층, 채도 높게)
        const r = 4.6 + Math.sin(o.t * 8) * 0.5;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(o.x, o.y, r + 1.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#16b38a';
        ctx.beginPath();
        ctx.arc(o.x, o.y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#7ff0cf';
        ctx.beginPath();
        ctx.arc(o.x - 1.3, o.y - 1.3, r * 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    function drawFx() {
      for (const f of fx.items) {
        const k = f.t / f.life;
        if (f.kind === 'ink') {
          // 먹 번짐 (빛 대신 먹)
          ctx.fillStyle = 'rgba(28,23,19,' + 0.55 * (1 - k) + ')';
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r * (0.6 + k * 0.7), 0, Math.PI * 2);
          ctx.fill();
          brushRing(f.x, f.y, f.r * (0.6 + k * 0.7), 3, 'rgba(239,228,204,' + 0.5 * (1 - k) + ')', (f.x | 0) + (f.y | 0) * 3);
        } else if (f.kind === 'bolt') {
          // 번개: 먹선 지그재그 + 옅은 금빛 속선
          let sd = f.seed;
          const r2 = () => {
            sd = (sd * 16807) % 2147483647;
            return sd / 2147483647 - 0.5;
          };
          const n = 6,
            a = 1 - k,
            pts = [[f.x, f.y]]; // 고른 굵기 선 → 굵기가 변하고 끝이 빠지는 먹 획 + 금빛 속 획
          for (let i = 1; i < n; i++) {
            const q = i / n;
            pts.push([f.x + (f.x2 - f.x) * q + r2() * 16, f.y + (f.y2 - f.y) * q + r2() * 10]);
          }
          pts.push([f.x2, f.y2]);
          brushPoly(pts, f.life > 0.2 ? 8 : 5, 'rgba(28,23,19,' + 0.8 * a + ')', f.seed % 997, {
            head: 0.08,
            tail: 0.3,
            dry: f.life > 0.2
          });
          brushPoly(pts, f.life > 0.2 ? 3 : 1.8, 'rgba(246,214,120,' + 0.9 * a + ')', f.seed % 991, { head: 0.1, tail: 0.35 });
        } else if (f.kind === 'splash' || f.kind === 'hit') {
          // 먹 번짐(처치) · 명중 획: 그림 4프레임
          const im = IMG.fxShotB,
            row = f.kind === 'splash' ? 2 : 3,
            fr = Math.min(3, (k * 4) | 0),
            z = f.r;
          if (im) {
            ctx.globalAlpha = f.kind === 'splash' ? 0.85 : 0.6;
            ctx.drawImage(im, fr * 256, row * 256, 256, 256, f.x - z / 2, f.y - z / 2, z, z);
            ctx.globalAlpha = 1;
          } else {
            ctx.fillStyle = 'rgba(28,23,19,' + 0.5 * (1 - k) + ')';
            ctx.beginPath();
            ctx.arc(f.x, f.y, z * 0.3, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (f.kind === 'zap') {
          // 연쇄 번개 그림(필살A 셋째 줄)
          const im = IMG.fxSpA,
            fr = Math.min(3, (k * 4) | 0),
            z = f.r;
          if (im) {
            ctx.globalAlpha = 0.85 * (1 - k);
            ctx.drawImage(im, fr * 256, 2 * 256, 256, 256, f.x - z / 2, f.y - z / 2, z, z);
            ctx.globalAlpha = 1;
          }
        } else if (f.kind === 'orbget') {
          // 구슬 주움: 옥색 작은 고리
          ctx.strokeStyle = 'rgba(22,179,138,' + 0.8 * (1 - k) + ')';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(f.x, f.y, 5 + k * 12, 0, Math.PI * 2);
          ctx.stroke();
        } else if (f.kind === 'inkring') {
          // 큰 먹 고리 그림(필살B 넷째 줄)
          const im = IMG.fxSpB,
            fr = Math.min(3, (k * 4) | 0),
            z = f.r * (0.7 + k * 0.6);
          if (im) {
            ctx.globalAlpha = 0.9 * (1 - k * 0.6);
            ctx.drawImage(im, fr * 256, 3 * 256, 256, 256, f.x - z / 2, f.y - z / 2, z, z);
            ctx.globalAlpha = 1;
          }
        } else if (f.kind === 'stroke') {
          // 큰 먹 획 그림(필살B 셋째 줄): 단계 전환 · 등장
          const im = IMG.fxSpB,
            fr = Math.min(3, (k * 4) | 0),
            z = f.r;
          if (im) {
            ctx.globalAlpha = 0.9 * (1 - k * 0.5);
            ctx.drawImage(im, fr * 256, 2 * 256, 256, 256, f.x - z / 2, f.y - z / 4, z, z / 2);
            ctx.globalAlpha = 1;
          }
        } else if (f.kind === 'ring') {
          brushRing(f.x, f.y, f.r * (0.4 + k), 4 * (1 - k * 0.5), 'rgba(28,23,19,' + 0.7 * (1 - k) + ')', (f.x | 0) * 3 + (f.y | 0));
        } else {
          ctx.fillStyle = 'rgba(28,23,19,' + 0.5 * (1 - k) + ')';
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r * (1 - k * 0.5), 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // 먹 강조 (0.25초, 0.12초부터 옅어짐). 용보다 먼저 그려 용을 덮지 않음.
    function drawEmphasis() {
      for (const e of G.emph) {
        if (e.kind === 'sp' && window.UltFX) continue; // v39 F: 필살 시작 먹 획은 용마다 다른 새 그림(ultfx)이 대신함
        const k = e.t / e.life,
          a = e.t < 0.12 ? 0.75 : 0.75 * (1 - (e.t - 0.12) / 0.13);
        ctx.save();
        ctx.strokeStyle = 'rgba(20,16,12,' + Math.max(0, a) + ')';
        ctx.lineCap = 'round';
        if (e.kind === 'sp') {
          const col = 'rgba(20,16,12,' + Math.max(0, a) + ')',
            sd = (e.x | 0) * 7 + (e.y | 0),
            cv = [];
          for (let i = 0; i <= 18; i++) {
            const t = i / 18,
              u = 1 - t;
            cv.push([
              u * u * -10 + 2 * u * t * W * 0.5 + t * t * (W + 10),
              u * u * (e.y + 70) + 2 * u * t * (e.y - 40 - k * 30) + t * t * (e.y - 120)
            ]);
          }
          brushPoly(cv, 30 * (1 - k * 0.4), col, sd, { head: 0.12, tail: 0.4, dry: true, dots: 3 });
          brushRing(e.x, e.y, 40 + k * 70, 6, col, sd + 1);
          for (let i = 0; i < 10; i++) {
            const an = (i / 10) * Math.PI * 2 + hsh(sd, i) * 0.25,
              r0 = 80 + hsh(sd, i + 9) * 14,
              r1 = 150 + k * 40 - hsh(sd, i + 5) * 30;
            brushPoly(
              segPts(e.x + Math.cos(an) * r0, e.y + Math.sin(an) * r0, e.x + Math.cos(an) * r1, e.y + Math.sin(an) * r1, 4, 3, sd + i),
              4.5,
              col,
              sd + i,
              { head: 0.08, tail: 0.75 }
            );
          } // 방사 획: 바깥으로 빠지는 붓
        } else {
          const col = 'rgba(20,16,12,' + Math.max(0, a) + ')',
            sd = (e.x | 0) * 5 + (e.y | 0),
            cv = [];
          for (let i = 0; i <= 18; i++) {
            const t = i / 18,
              u = 1 - t;
            cv.push([
              u * u * -10 + 2 * u * t * W * 0.45 + t * t * (W + 10),
              u * u * (e.y - 50) + 2 * u * t * (e.y - 80 + k * 20) + t * t * (e.y - 40)
            ]);
          }
          brushPoly(cv, 24 * (1 - k * 0.3), col, sd, { head: 0.12, tail: 0.4, dry: true });
          brushPoly(segPts(10, e.y - 34, W * (0.3 + k * 0.6), e.y - 60, 6, 3, sd + 2), 4, col, sd + 2, { head: 0.1, tail: 0.6, dry: true });
        }
        ctx.restore();
      }
    }

    // ── 붓 획 도구 (마감품질: 자로 그은 듯한 고른 선 대신 굵기가 변하고 끝이 빠지는 먹 획) ──
    // 흔들림은 seed 로 정해짐(같은 획은 매 프레임 같은 모양 → 떨림 없음). 게임 난수(rnd)는 쓰지 않음 → 판정·봇 결과 그대로.
    function hsh(a, b) {
      const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453;
      return v - Math.floor(v);
    }
    function brushPoly(pts, w, col, seed, o) {
      // pts=[[x,y],...] 를 따라 채운 획. o: head/tail(들어감·빠짐 비율), dry(끝 갈라짐), dots(먹 튐)
      o = o || {};
      const n = pts.length;
      if (n < 2 || w <= 0) return;
      const head = o.head == null ? 0.15 : o.head,
        tail = o.tail == null ? 0.35 : o.tail,
        Lp = [],
        Rp = [];
      for (let i = 0; i < n; i++) {
        const pp = pts[i],
          a = pts[Math.max(0, i - 1)],
          b = pts[Math.min(n - 1, i + 1)];
        let dx = b[0] - a[0],
          dy = b[1] - a[1];
        const l = Math.hypot(dx, dy) || 1;
        dx /= l;
        dy /= l;
        const t = i / (n - 1);
        let k = t < head ? Math.sqrt(t / head) : t > 1 - tail ? Math.pow((1 - t) / tail, 0.8) : 1;
        k = Math.max(0.12, k) * (0.72 + 0.45 * hsh(seed, i));
        const hw = (w * k) / 2;
        Lp.push([pp[0] - dy * hw, pp[1] + dx * hw]);
        Rp.push([pp[0] + dy * hw, pp[1] - dx * hw]);
      }
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(Lp[0][0], Lp[0][1]);
      for (let i = 1; i < n; i++) ctx.lineTo(Lp[i][0], Lp[i][1]);
      for (let i = n - 1; i >= 0; i--) ctx.lineTo(Rp[i][0], Rp[i][1]);
      ctx.closePath();
      ctx.fill();
      if (o.dry && n >= 4) {
        // 끝이 갈라짐: 꼬리 쪽에 가는 획 둘
        const i0 = Math.floor(n * 0.55);
        for (const off of [-0.34, 0.3]) {
          const sub = [];
          for (let i = i0; i < n; i++) {
            const pp = pts[i],
              a = pts[Math.max(0, i - 1)],
              b = pts[Math.min(n - 1, i + 1)];
            let dx = b[0] - a[0],
              dy = b[1] - a[1];
            const l = Math.hypot(dx, dy) || 1;
            sub.push([pp[0] - (dy / l) * w * off, pp[1] + (dx / l) * w * off]);
          }
          brushPoly(sub, w * 0.2, col, seed + off * 10, { head: 0.1, tail: 0.7 });
        }
      }
      if (o.dots) {
        // 먹 튐 몇 점
        const e = pts[n - 1];
        for (let j = 0; j < o.dots; j++) {
          const an = hsh(seed, 50 + j) * 6.28,
            d = w * (0.8 + 1.6 * hsh(seed, 60 + j));
          ctx.beginPath();
          ctx.arc(e[0] + Math.cos(an) * d, e[1] + Math.sin(an) * d, w * (0.08 + 0.14 * hsh(seed, 70 + j)), 0, 6.29);
          ctx.fill();
        }
      }
    }
    function segPts(x1, y1, x2, y2, n, wob, seed) {
      // 곧은 두 점 사이를 n 칸으로, 옆으로 조금 흔들림
      const out = [],
        l = Math.hypot(x2 - x1, y2 - y1) || 1,
        nx = -(y2 - y1) / l,
        ny = (x2 - x1) / l;
      for (let i = 0; i <= n; i++) {
        const t = i / n,
          j = i && i < n ? (hsh(seed, i + 20) - 0.5) * wob : 0;
        out.push([x1 + (x2 - x1) * t + nx * j, y1 + (y2 - y1) * t + ny * j]);
      }
      return out;
    }
    function brushRing(cx, cy, r, w, col, seed) {
      // 원 테 대신 한 붓 원(이 빠진 먹 고리, 굵기 변함)
      if (r <= 0) return;
      const a0 = hsh(seed, 1) * 6.28,
        span = 5.2 + 0.7 * hsh(seed, 2),
        n = Math.max(18, Math.min(48, ((r * span) / 3) | 0)),
        pts = [];
      for (let i = 0; i <= n; i++) {
        const a = a0 + (span * i) / n,
          rr = r * (1 + (hsh(seed, i + 3) - 0.5) * 0.08);
        pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
      }
      brushPoly(pts, w, col, seed, { head: 0.12, tail: 0.45, dry: w >= 4 });
    }
    function softDisc(cx, cy, r, rgb, a) {
      // 테 없는 먹 번짐 면 (가장자리로 갈수록 옅어짐)
      if (r <= 0 || a <= 0) return;
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
      g.addColorStop(0, 'rgba(' + rgb + ',' + a + ')');
      g.addColorStop(0.55, 'rgba(' + rgb + ',' + a * 0.8 + ')');
      g.addColorStop(1, 'rgba(' + rgb + ',0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, 6.29);
      ctx.fill();
    }
    function softBand(x, w, y0, y1, rgb, a) {
      // 세로 띠: 옆 가장자리가 번지는 면 (자로 그은 경계 없음)
      const g = ctx.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
      g.addColorStop(0, 'rgba(' + rgb + ',0)');
      g.addColorStop(0.28, 'rgba(' + rgb + ',' + a + ')');
      g.addColorStop(0.72, 'rgba(' + rgb + ',' + a + ')');
      g.addColorStop(1, 'rgba(' + rgb + ',0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - w / 2, y0, w, y1 - y0);
    }
    function softTop(y, h, rgb, a, fadeH) {
      // 아래를 채우는 면: 윗가장자리가 fadeH 만큼 번짐
      const g = ctx.createLinearGradient(0, y - fadeH / 2, 0, y + fadeH / 2);
      g.addColorStop(0, 'rgba(' + rgb + ',0)');
      g.addColorStop(1, 'rgba(' + rgb + ',' + a + ')');
      ctx.fillStyle = g;
      ctx.fillRect(0, y - fadeH / 2, W, fadeH);
      ctx.fillStyle = 'rgba(' + rgb + ',' + a + ')';
      ctx.fillRect(0, y + fadeH / 2, W, Math.max(0, h - fadeH / 2));
    }

    // v39 F: 필살 그림을 js/ultfx.js 에 넘김 (그리기만 — rnd·효과 풀 안 씀)
    function ultFx(layer) {
      if (!window.UltFX) return;
      const s = G.sp,
        v = { mode: 'boss', x0: 0, y0: 0, w: W, h: H, u: 1, now: G.t, low: FXLOW };
      let st = null;
      if (s) {
        const d = s.def,
          bl = [];
        if (s.kind === 'storm') for (const f of fx.items) if (f.kind === 'bolt') bl.push({ x: f.x2, y: f.y2, k: f.t / f.life });
        st = {
          kind: s.kind,
          t: s.t,
          dur: s.dur,
          ox: P.x,
          oy: P.y - 22,
          a: -Math.PI / 2,
          line: s.line,
          falls: s.falls,
          foe: G.boss && { x: G.boss.x, y: G.boss.y, r: G.boss.r },
          rise: d.rise,
          bolts: bl,
          cx: s.x,
          cy: s.y,
          r: d.r,
          w: d.w,
          len: P.y + 20,
          bx: P.x,
          by: P.y - 20,
          A: IMG.fxSpA,
          B: IMG.fxSpB,
          D: IMG[P.id],
          name: P.dr.sp
        };
      }
      window.UltFX.layer(ctx, layer, v, st);
    }
    function drawSpecial() {
      if (window.UltFX) {
        ultFx('main');
        ultFx('fx');
        ultFx('top');
        return;
      }
      const s = G.sp;
      if (!s) return;
      const sa = IMG.fxSpA,
        sb = IMG.fxSpB;
      if (s.kind === 'beam') {
        // 오색 광선 그림(필살B 둘째 줄)을 세로로 이어 붙임, 폭은 넓혀 씀
        const fade = Math.max(0, Math.min(1, s.t / 0.15, (s.dur - s.t) / 0.3)),
          w = s.def.w * 1.7,
          f = ((s.t * 12) | 0) % 4,
          top = -20,
          len = P.y - 20 - top;
        softBand(P.x, s.def.w * 1.6, top, top + len, '255,250,235', 0.3 * fade); // 옆이 번지는 빛 면 (판정 폭 s.def.w 그대로)
        ctx.globalAlpha = 0.8 * fade;
        if (sb) for (let y = P.y - 20; y > top - 60; y -= 64) ctx.drawImage(sb, f * 256, 256, 256, 256, P.x - w / 2, y - 64, w, 66);
        ctx.globalAlpha = 1;
        // (가장자리 자 선 2개는 뺌 — 마감품질)
      } else if (s.kind === 'shield') {
        // 회오리 방패 그림(필살A 넷째 줄)을 용 둘레에서 돌림
        const fade = Math.max(0, Math.min(1, s.t / 0.2, (s.dur - s.t) / 0.4)),
          z = s.def.r * 2.5;
        ctx.globalAlpha = 0.75 * fade;
        ctx.save();
        ctx.translate(P.x, P.y);
        ctx.rotate(s.t * 7);
        if (sa) ctx.drawImage(sa, (((s.t * 12) | 0) % 4) * 256, 3 * 256, 256, 256, -z / 2, -z / 2, z, z);
        else brushRing(0, 0, s.def.r, 6, 'rgba(60,130,100,0.7)', 31);
        ctx.restore();
        ctx.globalAlpha = 1;
      } else if (s.kind === 'vortex') {
        // 먹 소용돌이 그림(필살B 첫 줄): 커지며 돎
        const k = Math.min(1, s.t / 0.5),
          fade = Math.min(1, (s.dur - s.t) / 0.3),
          z = s.def.r * (0.9 + 0.5 * k);
        softDisc(s.x, s.y, s.def.r * 1.1, '28,23,19', 0.13 * fade); // 범위 원판 → 테 없는 먹 번짐
        ctx.globalAlpha = 0.85 * fade;
        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.rotate(-s.t * 5);
        if (sb) ctx.drawImage(sb, Math.min(3, (k * 3.99) | 0) * 256, 0, 256, 256, -z / 2, -z / 2, z, z);
        ctx.restore();
        ctx.globalAlpha = 1;
      } else if (s.kind === 'storm') {
        // 번개 폭풍: 위쪽 먹구름 띠 (번개 선은 효과 층)
        const fade = Math.max(0, Math.min(1, s.t / 0.25, (s.dur - s.t) / 0.3));
        const g = ctx.createLinearGradient(0, 0, 0, 230);
        g.addColorStop(0, 'rgba(28,23,19,' + 0.55 * fade + ')');
        g.addColorStop(1, 'rgba(28,23,19,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, 230);
      } else if (s.kind === 'firesea' && sa) {
        // 불바다 불길 그림(필살A 첫 줄)을 가로로 이어 깔고 아래에서 차오름
        const k = Math.min(1, s.t / 0.4),
          fade = s.t > s.dur - 0.4 ? (s.dur - s.t) / 0.4 : 1,
          hh = H * (0.25 + 0.6 * k);
        softTop(H - hh, hh, '204,58,40', 0.14 * fade, 90);
        ctx.globalAlpha = 0.75 * fade;
        for (let row = 0; row < 3; row++) {
          const y = H - hh * (row / 3) - 110,
            fr = (((s.t * 10) | 0) + row) % 4;
          for (let x = -((s.t * 40 + row * 50) % 90); x < W; x += 90) ctx.drawImage(sa, fr * 256, 0, 256, 256, x, y, 120, 120);
        }
        ctx.globalAlpha = 1;
      } else if (s.kind === 'firesea') {
        const k = Math.min(1, s.t / 0.4),
          fade = s.t > s.dur - 0.4 ? (s.dur - s.t) / 0.4 : 1;
        for (let i = 0; i < 13; i++) {
          const x = (i * W) / 12,
            hh = H * (0.25 + 0.75 * k) * (0.75 + 0.25 * Math.sin(s.t * 18 + i * 1.7));
          ctx.fillStyle = 'rgba(204,58,40,' + 0.22 * fade + ')';
          ctx.beginPath();
          ctx.moveTo(x - 26, H);
          ctx.quadraticCurveTo(x - 10, H - hh * 0.6, x + Math.sin(s.t * 9 + i) * 8, H - hh);
          ctx.quadraticCurveTo(x + 12, H - hh * 0.6, x + 26, H);
          ctx.closePath();
          ctx.fill();
        }
      } else {
        const y = s.line != null ? s.line : H;
        softTop(y, H - y, '38,74,135', 0.2, 70);
        if (sa) {
          ctx.globalAlpha = 0.8;
          const fr = ((s.t * 10) | 0) % 4;
          for (let x = -((s.t * 60) % 80); x < W; x += 80) ctx.drawImage(sa, fr * 256, 256, 256, 256, x, y - 40, 100, 100);
          ctx.globalAlpha = 1;
        } // 해일 물마루 그림
        for (let q = 0; q < 3; q++) {
          // 물결: 고른 사인선 2줄 → 끊어진 붓 획 여러 개 (먹 + 흰 물보라)
          const x0 = (q * W) / 3 - 20 + ((s.t * 30) % 40),
            pa = [],
            pb = [];
          for (let x = x0; x <= x0 + W / 3 + 30; x += 10) {
            pa.push([x, y + Math.sin(x * 0.07 + s.t * 10) * 6]);
            pb.push([x + 12, y + 6 + Math.sin(x * 0.09 - s.t * 8) * 4]);
          }
          brushPoly(pa, 5, 'rgba(28,23,19,0.55)', 40 + q, { head: 0.2, tail: 0.4, dry: true });
          brushPoly(pb.slice(0, -3), 2.6, 'rgba(239,228,204,0.8)', 50 + q, { head: 0.3, tail: 0.4 });
        }
      }
    }

    function drawDragon() {
      if (P.dead) return;
      if (G.hero && HF.body(ctx, { mode: 'boss', x0: 0, y0: 0, w: W, h: H, u: 1, now: G.t, low: FXLOW }, G.hero, { x: P.x, y: P.y })) return; // v48: 화신 전신
      if (P.invul > 0 && !G.result && !G.hero && !G.sp && ((G.t * 12) | 0) % 2) ctx.globalAlpha = 0.45; // v52: 필살 중에는 안 깜박임
      const im = IMG[P.id];
      if (im) {
        const cw = im.width / 3,
          ch = im.height / 2,
          h = PL.drawH,
          w = (h * cw) / ch;
        const t = Math.abs(P.mvx),
          col = t > 260 ? 2 : t > 90 ? 1 : 0,
          row = ((G.t * 3.2) | 0) % 2; /* v36(01b): 구불 모션은 원래 이동과 상관없이 초당 3.2칸(하늘 판도 이제 같음) */
        ctx.save();
        ctx.translate(P.x, P.y);
        // 15° 칸이 정면과 비슷해 보이는 것을 코드로 보완: 움직이는 쪽으로 몸을 살짝 돌림 (가슴=판정점 기준, 최대 6°)
        const tilt = Math.min(PL.tiltMax, (Math.max(0, Math.abs(P.mvx) - 30) / 150) * PL.tiltAt150);
        if (tilt > 0.1) ctx.rotate(Math.sign(P.mvx) * tilt * RAD);
        if (P.mvx < -90) ctx.scale(-1, 1);
        {
          const hy = -hoy();
          ctx.translate(0, hy);
          ctx.scale(DSZ, DSZ);
          ctx.translate(0, -hy);
        } // 보스안2(6): 그림만 줄임, 머리(판정점)는 제자리
        ctx.drawImage(im, col * cw, row * ch, cw, ch, -w / 2, -h * PL.anchorY, w, h);
        ctx.restore();
      } else {
        ctx.fillStyle = '#c8452c';
        ctx.fillRect(P.x - 10, P.y - 20, 20, 60);
      }
      ctx.globalAlpha = 1;
    }

    function drawBullets() {
      for (const b of bullets.items) {
        const sp = SPR.bullet[b.k + b.c];
        if (b.long) {
          const c = Math.cos(b.ang),
            s = Math.sin(b.ang);
          ctx.setTransform(c * RS, s * RS, -s * RS, c * RS, (ox + b.x * scale) * dpr, (oy + b.y * scale) * dpr);
          ctx.drawImage(sp.c, -sp.w / 2, -sp.h / 2, sp.w, sp.h);
        } else {
          ctx.setTransform(RS, 0, 0, RS, (ox + b.x * scale) * dpr, (oy + b.y * scale) * dpr);
          ctx.drawImage(sp.c, -sp.w / 2, -sp.h / 2, sp.w, sp.h);
        }
      }
      L();
    }

    function drawHitDot() {
      if (P.dead || G.result === 'clear') return;
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#1a0f0a';
      ctx.lineWidth = 1.5;
      const hx = P.x,
        hy = P.y - hoy(),
        r = P.hitR + 0.6;
      ctx.strokeStyle = 'rgba(26,15,10,0.8)';
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.arc(hx, hy, r, 0, Math.PI * 2);
      ctx.stroke(); // v39: 속 빈 고리(판정 크기 그대로)
      ctx.strokeStyle = 'rgba(255,255,255,0.95)';
      ctx.lineWidth = 0.85;
      ctx.stroke();
      ctx.strokeStyle = '#1a0f0a';
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.arc(hx, hy, r * 0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    function txt(s, x, y, size, col, align, bold, maxW) {
      ctx.font = (bold ? '700 ' : '') + size + 'px ' + FONT;
      if (maxW)
        while (size > 10 && ctx.measureText(s).width > maxW) {
          size--;
          ctx.font = (bold ? '700 ' : '') + size + 'px ' + FONT;
        } // 띠 안에 맞게 줄임
      ctx.textAlign = align || 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = col;
      ctx.fillText(s, x, y);
    }

    function drawHud() {
      // 한지색 띠
      ctx.fillStyle = 'rgba(246,238,219,0.92)';
      ctx.fillRect(0, 0, W, 32);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, 32.5);
      ctx.lineTo(W, 32.5);
      ctx.stroke();
      // 목숨: 작은 여의주 (먹 테)
      for (let i = 0; i < P.maxL; i++) {
        ctx.beginPath();
        ctx.arc(46 + i * (P.maxL > 3 ? 11 : 14), 16, 5, 0, Math.PI * 2);
        ctx.fillStyle = i < P.lives ? SEAL : 'rgba(31,26,21,0.12)';
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      // 공격 단계
      txt('기운', 90, 16, 12, INK);
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = i < P.lv ? '#16b38a' : 'rgba(31,26,21,0.12)';
        ctx.fillRect(117 + i * 10, 10, 7, 12);
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1;
        ctx.strokeRect(117 + i * 10, 10, 7, 12);
      }
      G.scoreShow += (G.score - G.scoreShow) * 0.18;
      if (G.score - G.scoreShow < 1) G.scoreShow = G.score;
      txt(String(Math.round(G.scoreShow)).padStart(7, '0'), W - 10, 16, 17, INK, 'right', true);
      txt(P.dr.name, 152, 16, 12, '#5a4a3a');
      // 보스 체력
      const bb = G.boss || G.mid;
      if (bb && !(G.boss && G.boss.entering)) {
        const nm = bb.def.name,
          r = Math.max(0, bb.hp / bb.maxhp);
        ctx.font = '11px ' + FONT;
        const nw = 12 + ctx.measureText(nm).width,
          hx = nw > 66 ? Math.ceil(nw) + 5 : 66,
          hw = W - 16 - hx; // v46: 이름이 막대를 덮을 만큼 길면 막대를 이름 뒤에서 시작
        ctx.fillStyle = 'rgba(246,238,219,0.85)';
        ctx.fillRect(8, 38, W - 16, 14);
        ctx.fillStyle = 'rgba(28,23,19,0.8)';
        ctx.fillRect(hx, 42, hw * r, 6);
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1;
        ctx.strokeRect(hx, 42, hw, 6);
        if (G.boss)
          for (const ph of G.boss.def.phases)
            if (ph.until > 0) {
              const x = hx + hw * ph.until;
              ctx.beginPath();
              ctx.moveTo(x, 39);
              ctx.lineTo(x, 51);
              ctx.stroke();
            }
        txt(nm, 12, 45, 11, INK);
      }
      // 임시 그림 표시
      if (P.dr.borrowed) txt('이 용의 탄은 화룡 것을 빌림(준비 중)', 8, H - 8, 9, 'rgba(31,26,21,0.55)');
      // 물결/구간 표시
      if (G.label) {
        const a = Math.min(1, G.label.t / 0.2, (G.label.life - G.label.t) / 0.3);
        ctx.globalAlpha = Math.max(0, a);
        const Lb = G.label,
          bw = Lb.big ? W - 40 : W - 80,
          bh = Lb.big ? (Lb.sub ? 58 : 50) : 36,
          cy = H * 0.36,
          slide = Lb.big ? (1 - Math.min(1, Lb.t / 0.35)) * 40 : 0;
        if (Lb.big && IMG.fxSpB) {
          ctx.globalAlpha = Math.max(0, a) * 0.85;
          ctx.drawImage(IMG.fxSpB, 256, 2 * 256, 256, 256, -30 - slide, cy - 70, W + 60, 140);
          ctx.globalAlpha = Math.max(0, a);
        } // 큰 먹 획 바탕
        ctx.fillStyle = 'rgba(246,238,219,0.92)';
        ctx.fillRect((W - bw) / 2 + slide, cy - bh / 2, bw, bh);
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
        ctx.strokeRect((W - bw) / 2 + slide, cy - bh / 2, bw, bh);
        const isStage = Lb.big && !Lb.boss && G && ST().name === Lb.text,
          ic = IMG.stageIcons;
        if (isStage && ic) {
          const z = 44;
          ctx.drawImage(ic, G.si * 256, 0, 256, 256, (W - bw) / 2 + slide + 4, cy - z / 2, z, z);
        }
        if (Lb.boss) ((ctx.fillStyle = SEAL), ctx.fillRect((W - bw) / 2 + slide + 8, cy - 9, 18, 18));
        txt(
          Lb.text,
          W / 2 + slide + (isStage ? 24 : 0),
          cy - (Lb.sub ? 9 : 0),
          Lb.big ? (Lb.boss ? 22 : 19) : 17,
          INK,
          'center',
          true,
          bw - (isStage ? 64 : 40)
        );
        if (Lb.sub) txt(Lb.sub, W / 2 + slide, cy + 14, 13, '#5a4a3a', 'center');
        ctx.globalAlpha = 1;
      }
      if (BOSS1 && BOSS1.bigi && G.bossOnly) {
        // v52 E3: 가져온 용의 비기(필살 시작 +30 · 충전 +15%) — 작은 아이콘. 보스가 나올 때와 필살이 가득 찰 때 강조. 그림만(판정·rnd 와 무관)
        const q = BOSS1.bigi,
          full = P.gauge >= PL.gaugeMax;
        if (G.bgT == null) G.bgT = G.t;
        if (full && !G.bgF) G.bgT = G.t;
        G.bgF = full;
        const k = Math.min(1, (G.t - G.bgT) / 0.7),
          x = W - 20,
          y = 98,
          z = 24 * (1 + 0.35 * Math.sin(Math.PI * k) * (k < 1 ? 1 : 0)),
          im = q.cell[0];
        if (im) {
          ctx.globalAlpha = k < 1 ? 1 : 0.8;
          ctx.fillStyle = 'rgba(246,238,219,0.92)';
          ctx.fillRect(x - z / 2, y - z / 2, z, z);
          ctx.drawImage(im, q.cell[1] + 13, q.cell[2] + 13, 70, 70, x - z / 2 + 2, y - z / 2 + 2, z - 4, z - 4);
          ctx.strokeStyle = SEAL;
          ctx.lineWidth = 1.6;
          ctx.strokeRect(x - z / 2, y - z / 2, z, z);
          if (k < 1) {
            ctx.globalAlpha = 1 - k;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(x, y, 14 + 12 * k, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.globalAlpha = 1;
        }
      }
      if (G.trans) drawTrans();
      if (G.finale) drawFinale();
      if (G.warnT > 0) {
        const a = 0.5 + 0.5 * Math.sin(G.warnT * 9);
        ctx.fillStyle = 'rgba(20,16,12,' + (0.65 + 0.2 * a) + ')';
        ctx.fillRect(0, H * 0.42 - 26, W, 52);
        txt('큰 요괴가 다가온다', W / 2, H * 0.42, 22, PAPER2, 'center', true);
      }
    }

    // 병풍 폭 넘김: 한지 폭이 오른쪽에서 왼쪽으로 덮었다가(가운데에서 스테이지 바뀜) 왼쪽으로 빠짐
    function drawTrans() {
      const tr = G.trans,
        k = tr.t / tr.dur,
        e = k < 0.5 ? 1 - Math.pow(1 - k * 2, 2) : Math.pow((k - 0.5) * 2, 2);
      const x = k < 0.5 ? W * (1 - e) : -W * e;
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.fillRect(x - 10, 0, 10, H); // 접힌 선 그림자
      ctx.fillStyle = PAPER2;
      ctx.fillRect(x, 0, W, H);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.5;
      ctx.strokeRect(x + 8, 8, W - 16, H - 16);
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 14, 14, W - 28, H - 28);
      const g = ctx.createLinearGradient(x, 0, x + 24, 0);
      g.addColorStop(0, 'rgba(31,26,21,0.25)');
      g.addColorStop(1, 'rgba(31,26,21,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x, 0, 24, H);
      const nx = tr.swapped ? ST() : D.STAGES[Math.min(D.STAGES.length - 1, tr.from + 1)];
      const sub = nx.name.indexOf('·') >= 0 ? nx.name.split('·')[1].trim() : nx.name;
      txt(nx.short, x + W / 2, H * 0.42, 34, INK, 'center', true);
      txt(sub, x + W / 2, H * 0.42 + 40, 17, '#5a4a3a', 'center');
      ctx.fillStyle = SEAL;
      ctx.fillRect(x + W / 2 - 9, H * 0.42 + 70, 18, 18);
    }

    // 병풍 한 폭 틀 (먹 테 두 줄 + 왼쪽 접힌 선 그림자 + 오른쪽 접힌 면 빛 + 낙관)
    // 병풍 표구 (보완 3): 그림 바깥 여백 = 비단 띠. 쪽빛이 도는 회청 비단 + 옅은 구름·마름모 무늬 + 금빛이 아닌 미색 선.
    // 크기가 바뀔 때 한 번만 그려 두고 매 프레임 찍음(성능).
    let frameCache = null;
    function buildFrameCache() {
      const c = mkCanvas(cv.width, cv.height),
        g = c.getContext('2d');
      g.scale(dpr, dpr);
      const fw = W * scale,
        fh = H * scale;
      g.fillStyle = '#46534f';
      g.fillRect(0, 0, vw, vh); // 비단 바탕
      // 비단 결 (가는 가로줄)
      g.strokeStyle = 'rgba(255,255,255,0.035)';
      g.lineWidth = 1;
      for (let y = 0; y < vh; y += 3) {
        g.beginPath();
        g.moveTo(0, y + 0.5);
        g.lineTo(vw, y + 0.5);
        g.stroke();
      }
      // 옅은 무늬: 마름모 격자 + 그 안 작은 구름 고리 (읽히는 글자·상표 없음)
      const st = 26;
      g.strokeStyle = 'rgba(214,224,214,0.10)';
      g.lineWidth = 1;
      for (let y = -st; y < vh + st; y += st)
        for (let x = -st; x < vw + st; x += st) {
          const cx = x + ((y / st) % 2 ? st / 2 : 0),
            cy = y;
          g.beginPath();
          g.moveTo(cx, cy - 7);
          g.lineTo(cx + 7, cy);
          g.lineTo(cx, cy + 7);
          g.lineTo(cx - 7, cy);
          g.closePath();
          g.stroke();
          g.beginPath();
          g.arc(cx - 2, cy, 2.4, Math.PI * 0.2, Math.PI * 1.7);
          g.arc(cx + 2.4, cy - 0.5, 2, Math.PI * 1.1, Math.PI * 2.6);
          g.stroke();
        }
      // 위아래 축(족자 막대 느낌 대신 병풍 테: 짙은 띠) — 그림 바로 바깥에 미색 선 + 짙은 비단 선
      g.fillStyle = 'rgba(20,24,22,0.35)';
      g.fillRect(ox - 12, oy - 12, fw + 24, 6);
      g.fillRect(ox - 12, oy + fh + 6, fw + 24, 6);
      g.fillRect(ox - 12, oy - 6, 6, fh + 12);
      g.fillRect(ox + fw + 6, oy - 6, 6, fh + 12);
      g.strokeStyle = '#d9cbaa';
      g.lineWidth = 3;
      g.strokeRect(ox - 3.5, oy - 3.5, fw + 7, fh + 7);
      // 그림을 넣을 자리는 비움
      g.clearRect(ox, oy, fw, fh);
      frameCache = c;
    }
    function drawFrame() {
      if (!frameCache || frameCache.width !== cv.width || frameCache.height !== cv.height) buildFrameCache();
      // 그림 자리는 빼고 테두리 띠 4개만 찍음 (전체 화면 찍기보다 가벼움)
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      const X0 = Math.floor((ox - 14) * dpr),
        Y0 = Math.floor((oy - 14) * dpr),
        X1 = Math.ceil((ox + W * scale + 14) * dpr),
        Y1 = Math.ceil((oy + H * scale + 14) * dpr);
      const cw2 = cv.width,
        ch2 = cv.height,
        blit = (x, y, w, h) => {
          if (w > 0 && h > 0) ctx.drawImage(frameCache, x, y, w, h, x, y, w, h);
        };
      blit(0, 0, cw2, Math.max(0, Y0) + Math.round(20 * dpr));
      blit(0, Y1 - Math.round(20 * dpr), cw2, ch2 - Y1 + Math.round(20 * dpr));
      blit(0, Y0, Math.max(0, X0) + Math.round(20 * dpr), Y1 - Y0);
      blit(X1 - Math.round(20 * dpr), Y0, cw2 - X1 + Math.round(20 * dpr), Y1 - Y0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const fw = W * scale,
        fh = H * scale;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.5;
      ctx.strokeRect(ox + 1, oy + 1, fw - 2, fh - 2);
      ctx.lineWidth = 1;
      ctx.strokeRect(ox + 6, oy + 6, fw - 12, fh - 12);
      let g = ctx.createLinearGradient(ox, 0, ox + 16, 0);
      g.addColorStop(0, 'rgba(31,26,21,0.28)');
      g.addColorStop(1, 'rgba(31,26,21,0)');
      ctx.fillStyle = g;
      ctx.fillRect(ox, oy, 16, fh);
      g = ctx.createLinearGradient(ox + fw - 14, 0, ox + fw, 0);
      g.addColorStop(0, 'rgba(255,250,236,0)');
      g.addColorStop(1, 'rgba(255,250,236,0.25)');
      ctx.fillStyle = g;
      ctx.fillRect(ox + fw - 14, oy, 14, fh);
      // 낙관 (오른쪽 위, HUD 아래)
      const s = 16 * scale,
        x = ox + fw - s - 10 * scale,
        y = oy + 40 * scale + (G && (G.boss || G.mid) ? 18 * scale : 0);
      ctx.fillStyle = SEAL;
      ctx.fillRect(x, y, s, s);
      ctx.strokeStyle = PAPER2;
      ctx.lineWidth = Math.max(1, 1.2 * scale);
      ctx.beginPath();
      ctx.moveTo(x + s * 0.25, y + s * 0.3);
      ctx.lineTo(x + s * 0.75, y + s * 0.3);
      ctx.moveTo(x + s * 0.5, y + s * 0.2);
      ctx.lineTo(x + s * 0.5, y + s * 0.8);
      ctx.moveTo(x + s * 0.25, y + s * 0.65);
      ctx.quadraticCurveTo(x + s * 0.5, y + s * 0.5, x + s * 0.75, y + s * 0.7);
      ctx.stroke();
    }

    function render() {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, cv.width, cv.height);
      L();
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, W, H);
      ctx.clip();
      if (G && G.shake > 0) ctx.translate((rnd() - 0.5) * 4, (rnd() - 0.5) * 4);
      drawBg();
      if (G && P) {
        heroFx('under');
        heroFx('main');
        ultFx('under'); // v39 F: 필살 예고(종이가 어두워짐)는 적 아래
        for (const e of enemies.items) drawEnemy(e);
        if (G.mid) drawMid(G.mid);
        if (G.boss) drawBoss(G.boss);
        drawSpecial();
        drawShots();
        drawEmphasis();
        drawFx();
        heroFx('fx');
        drawInkB(); // v52 E2: 적탄·용보다 아래
        drawOrbs();
        drawGhost();
        if (G.gd) G.gd.draw(ctx); // v53 탄 막기(용·적탄 아래)
        drawDragon();
        heroFx('top');
        drawBossOver();
        if (G.boss) drawBossWarn(G.boss);
        bv2Draw(); // v39 B: 위험한 것(보스 예고)을 필살·내 효과·안개 위에, 탄환은 그 위
        if (BOSS1 && G.bossOnly && G.t < (BOSS1.carry ? 14 : 4.4)) drawSettle(); // v40 (b): 가져온 힘 판은 보스가 나오고 이름 띠가 사라진 뒤 4.5초. v41: 적 탄 아래에 그려 판이 탄을 가리지 않게
        drawChips(); // v52c: 적탄보다 아래
        drawBullets();
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, W, H);
        ctx.clip();
        drawHitDot();
        drawHud();
        if (G.hurtFx > 0) {
          const k = G.hurtFx / 0.5,
            g = ctx.createRadialGradient(W / 2, H / 2, H * 0.22, W / 2, H / 2, H * 0.62);
          g.addColorStop(0, 'rgba(200,24,16,0)');
          g.addColorStop(1, 'rgba(200,24,16,' + (0.5 * k).toFixed(3) + ')');
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, W, H);
          const cx = 46 + P.lives * (P.maxL > 3 ? 11 : 14);
          ctx.strokeStyle = 'rgba(210,30,20,' + Math.min(1, k * 1.5).toFixed(3) + ')';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(cx, 16, 5 + 7 * (1 - k), 0, Math.PI * 2);
          ctx.stroke();
        } // v35 B-3: 맞음 — 가장자리 붉은 번쩍 + 잃은 목숨 자리 붉은 고리
        if (BOSS1 && G.bossOnly) drawAssist();
        ctx.restore();
      }
      ctx.restore();
      drawFrame();
    }

    // ── 버튼 상태 ───────────────────────────────────────────────
    function syncButton() {
      const on = state === 'play' && P && !G.result && !G.trans;
      spBtn.classList.toggle('on', !!on);
      if (HF && BOSS1 && G && P)
        HF.btn(spBtn, { show: !!on, id: P.id, pip: G.pip || 0, ready: heroOk(), t: G.hero ? G.hero.t : null, now: G.t });
      pauseBtn.classList.toggle('on', !!on && !paused);
      if (!on) return;
      {
        const bw = parseFloat(spBtn.style.width) / scale,
          bx = W - 14 - bw,
          by = H - 16 - bw; // v25: 용 그림이 필살 버튼 밑에 들어가면 버튼을 옅게 (누르기는 그대로)
        const under = !P.dead && P.x + 26 > bx && P.y + PL.drawH * (1 - PL.anchorY) > by;
        if (spBtn.classList.contains('under') !== under) spBtn.classList.toggle('under', under);
      }
      const k = P.gauge / PL.gaugeMax;
      spFill.style.height = (k * 100).toFixed(0) + '%';
      const hf = heroFull(),
        ready = G.hero ? false : hf ? heroOk() : k >= 1 && !G.sp && !P.dead;
      spBtn.classList.toggle('ready', ready);
      const t = G.hero
        ? Math.max(0, Math.ceil(HF.C.dur - G.hero.t)) + '초'
        : hf
          ? '화신'
          : ready
            ? P.dr.sp
            : '필살 ' + Math.floor(k * 100) + '%';
      if (spLab.dataset.t !== t) {
        spLab.dataset.t = t;
        spLab.innerHTML = ready && t.length > 3 ? t.replace(' ', '<br>') : t;
      } // 긴 이름은 두 줄
    }

    // ── 화면 전환: 용 고르기 / 결과 ──────────────────────────────
    const selLayer = $id('selLayer'),
      resLayer = $id('resLayer');
    let chosen =
      Save.data.last && D.DRAGONS[Save.data.last] && !locked(Save.data.last)
        ? Save.data.last
        : Object.keys(D.DRAGONS).find((k) => !locked(k)) || 'fire';
    function buildSelect() {
      const pick = $id('pick');
      if (OPTS.skyPick && !locked(chosen)) window.PH67.want(chosen);
      pick.innerHTML = '';
      for (const id in D.DRAGONS) {
        const d = D.DRAGONS[id],
          b = document.createElement('button');
        b.className = 'sh-card' + (id === chosen ? ' sel' : '') + (locked(id) ? ' locked' : '');
        b.dataset.id = id;
        const c = document.createElement('canvas'),
          im = IMG[id];
        c.width = 96;
        c.height = 200;
        if (im) {
          const cw = im.width / 3,
            ch = im.height / 2,
            w = (200 * cw) / ch,
            g = c.getContext('2d');
          g.drawImage(im, 0, 0, cw, ch, (96 - w) / 2, 0, w, 200);
          if (OWN && locked(id) && !d.locked) {
            g.globalCompositeOperation = 'source-in';
            g.fillStyle = 'rgba(31,26,21,0.78)';
            g.fillRect(0, 0, 96, 200);
            g.globalCompositeOperation = 'source-over';
          }
        } // 아직 없는 용 = 먹 실루엣
        b.appendChild(c);
        const stars = OWN && OWN[id] >= 1 && !OPTS.trial ? '★'.repeat(Math.min(D.STAR.cap, OWN[id])) : '&nbsp;';
        if (locked(id))
          b.insertAdjacentHTML(
            'beforeend',
            `<b>${d.name}</b><small>${d.cardDesc || d.desc}</small><i>${d.locked ? '준비 중' : '아직 없음'}</i>`
          );
        else
          b.insertAdjacentHTML(
            'beforeend',
            `<b>${d.name}</b><small>${d.cardDesc || d.desc}<br>필살: ${d.sp}${OPTS.skyPick && OPTS.skyPick.lines && OPTS.skyPick.lines[id] ? '<br><span class="sh-sky">하늘: ' + OPTS.skyPick.lines[id] + '</span>' : ''}</small><i>${stars}</i>`
          ); // v37: 하늘 길 고르기 = 용마다 하늘 기술 한 줄
        b.title = d.spDesc || '';
        if (locked(id)) b.disabled = true;
        else
          b.addEventListener('click', () => {
            chosen = id;
            if (OPTS.skyPick) window.PH67.want(id);
            for (const x of pick.children) x.classList.toggle('sel', x.dataset.id === id);
            buildUp();
          });
        pick.appendChild(b);
      }
      // 이어 하기: 깬 폭 다음부터 (처음부터도 고를 수 있음)
      const sp = $id('stagePick'),
        cont = Math.min(D.STAGES.length - 1, Save.data.stage || 0),
        SKP = OPTS.skyPick;
      if (SKP && !buildSelect.once) {
        buildSelect.once = true;
        chosenStage = cont;
      } // v34 하늘 길: 처음엔 열린 마지막 구간
      if (chosenStage > cont) chosenStage = cont;
      sp.innerHTML = '';
      const opts = SKP ? [...Array(cont + 1).keys()] : cont > 0 ? [0, cont] : [0];
      for (const si of opts) {
        const b = document.createElement('button');
        b.className = 'sh-stg' + (si === chosenStage ? ' sel' : '');
        b.dataset.si = si;
        b.textContent = SKP ? `${si + 1}구간 · ${D.STAGES[si].boss.name}` : si === 0 ? '처음부터' : '이어 하기 · ' + D.STAGES[si].short;
        b.addEventListener('click', () => {
          chosenStage = si;
          for (const x of sp.children) x.classList.toggle('sel', +x.dataset.si === si);
        });
        sp.appendChild(b);
      }
      sp.style.display = opts.length > 1 || SKP ? '' : 'none';
      buildUp();
      $id('exitBtn').style.display = OPTS.onExit ? '' : 'none';
      const best = Save.data.best.all;
      if (SKP) {
        $id('selNote').innerHTML =
          '하늘 판(4~5분)에서 키운 힘으로 그 구간의 보스와 싸워요<br>하늘 판: 끌어서 이동 · 숨결은 자동 · 필살 버튼' +
          (OPTS.trial
            ? '<br><span class="sh-seal">시험 모드 · 저장 안 됨</span>'
            : Save.data.stage >= 1
              ? `<br><span class="sh-seal">${Math.min(6, Save.data.stage)}구간까지 깸</span>`
              : '');
        return;
      }
      $id('selNote').innerHTML =
        '끌기: 화면 어디든 끌면 용이 따라 움직임 · 공격은 자동<br>PC: 방향키/WASD 이동 · Space 필살기' +
        (Save.data.stage >= 1
          ? `<br><span class="sh-seal">${D.STAGES[Math.min(D.STAGES.length, Save.data.stage) - 1].short}까지 깸</span>` +
            (best ? ` 최고 ${best.score}` : '')
          : '');
    }
    let chosenStage = 0;
    // 고르기 화면의 골드·'용 강화' 버튼 (골드가 있을 때만)
    function buildUp() {
      const tag = $id('goldTag'),
        ub = $id('upBtn');
      if (!GOLD) {
        tag.style.display = 'none';
        ub.style.display = 'none';
        return;
      }
      const u = Save.data.up[chosen] || {},
        sum = Object.keys(D.UPGRADE).reduce((a, k) => a + (u[k] || 0), 0),
        all = Object.values(D.UPGRADE).reduce((a, U) => a + U.max, 0);
      tag.style.display = '';
      tag.textContent = '엽전 ' + GOLD.get().toLocaleString() + ' · ' + D.DRAGONS[chosen].name + ' 강화 ' + sum + '/' + all;
      ub.style.display = OPTS.trial ? 'none' : ''; // v34b 시험 모드: 강화(골드 쓰기)는 안 보임
    }
    // 용 강화 화면 (1부 '성장' 화면과 같은 줄 모양: 그림 · 이름 단/최대 · 설명 · 값 버튼)
    const UPICON = { atk: '攻', gauge: '必', orb: '氣', life: '命' };
    const UPCELL = { atk: 1, gauge: 2, orb: 3 }; // v23: assets/shoot/up_icons.webp(icons4, 4×2) 아래 줄 칸 5·6·7 = 공격·필살·기운. 생명은 그림 없어 글자 그대로
    let upFor = null;
    function openUp() {
      upFor = chosen;
      buildUpLayer();
      $id('upLayer').classList.add('on');
    }
    function buildUpLayer() {
      const g = GOLD.get(),
        list = $id('upList'),
        tabs = $id('upTabs');
      $id('upGold').textContent = '가진 엽전 ' + g.toLocaleString();
      tabs.innerHTML = '';
      for (const id in D.DRAGONS) {
        if (locked(id)) continue;
        const t = document.createElement('button');
        t.className = 'sh-uptab' + (id === upFor ? ' sel' : '');
        t.textContent = D.DRAGONS[id].name;
        t.addEventListener('click', () => {
          upFor = id;
          buildUpLayer();
        });
        tabs.appendChild(t);
      }
      list.innerHTML = '';
      const u = Save.data.up[upFor] || {};
      for (const k in D.UPGRADE) {
        const U = D.UPGRADE[k],
          lv = u[k] || 0,
          cost = U.cost[lv],
          it = document.createElement('div');
        it.className = 'sh-upit';
        const now = U.unit === '%' ? '+' + Math.round(U.per * 100 * lv) + '%' : lv ? '켜짐' : '없음';
        const desc =
          k === 'atk'
            ? `내 탄 피해 +${Math.round(U.per * 100)}%씩 (필살기 제외) · 지금 ${now}`
            : k === 'gauge'
              ? `필살 게이지가 ${Math.round(U.per * 100)}%씩 빨리 참 · 지금 ${now}`
              : k === 'orb'
                ? `시작할 때 기운 구슬 +${U.per} (탄 단계가 빨리 오름) · 지금 ${now}`
                : `목숨 +${U.per} · 지금 ${now}`;
        it.innerHTML = `${UPCELL[k] != null ? `<div class="sh-upic sh-upimg" style="background-position:${(UPCELL[k] * 100) / 3}% 100%"></div>` : `<div class="sh-upic">${UPICON[k] || '?'}</div>`}<div><div class="t">${U.name}  ${lv}/${U.max}</div><div class="d">${desc}</div></div>`;
        const b = document.createElement('button');
        b.className = 'sh-upbuy';
        b.dataset.k = k;
        b.textContent = lv >= U.max ? '완료' : cost.toLocaleString() + ' 엽전'; // v39: 값이 다섯 자리라 쉼표
        b.disabled = lv >= U.max || g < cost;
        b.addEventListener('click', () => {
          const uu = Save.data.up[upFor] || (Save.data.up[upFor] = {}),
            l2 = uu[k] || 0;
          if (l2 >= U.max || GOLD.get() < U.cost[l2] || !GOLD.spend(U.cost[l2])) return;
          uu[k] = l2 + 1;
          Save.save();
          buildUpLayer();
          buildUp();
        });
        it.appendChild(b);
        list.appendChild(it);
      }
    }
    // v31 하늘 길(시험): 보스만 판 — 물결·중간 보스 없이 바로 보스. 화력 정산(탄 단계=구슬 수, 피해 배율, 목숨, 필살 게이지)을 넣음
    function startBoss() {
      const o = BOSS1;
      selLayer.classList.remove('on');
      resLayer.classList.remove('on');
      $id('endLayer').classList.remove('on');
      newGame(o.id, o.seed || Date.now() & 0xffffff || 1, o.si || 0);
      G.bossOnly = true;
      if (window.UltFX) window.UltFX.load(o.id);
      if (HF) {
        G.pip = Math.min(HF.C.need, o.pip || 0);
        HF.load(o.id);
        if (G.pip >= HF.C.need) G.heroTip = 1;
      }
      P.orbs += o.orbs || 0;
      setLevel();
      P.pw *= (o.pw || 1) * (window.SKYCARD && window.SKYCARD.pwK && o.sky ? window.SKYCARD.pwK(P.id) : 1);
      if (o.carry) {
        P.gk *= o.carry.gk;
        P.rateK = o.carry.rate;
        P.keepOrb = o.carry.keep;
        P.invAdd = o.carry.invul;
      }
      /* 보스안2(3) */ P.maxL = o.lives || PL.lives;
      P.lives = P.maxL;
      P.gauge = Math.max(0, Math.min(PL.gaugeMax, o.gauge == null ? PL.gaugeStart : o.gauge));
      G.mid = null;
      G.block = null;
      G.seg = 'B';
      G.ev = ST().segB.length - 1;
      G.segT = ST().segB[G.ev].t - 0.01;
      G.label = null;
      $id('pRetryBtn').style.display = 'none';
      $id('pBackBtn').style.display = 'none';
    }
    // v34 보조 공격: 하늘 판에서 가장 높이 올린 공격 카드 2장 → every 초마다 번갈아 보스를 침 (보스 최대 체력 × k × 레벨/6). 판정 없이 먹 번짐 + 이름
    const ASC = { fire: '#e0642a', water: '#3d8fd8', elec: '#d8b020', wind: '#3aa888', none: '#5a4a3a' };
    function assistStep(dt) {
      const o = BOSS1,
        b = G.boss;
      G.asT = (G.asT == null ? 1.5 : G.asT) - dt;
      if (G.asT > 0) return;
      G.asT = o.assistEvery || 3;
      if (b.entering || b.pause > 0 || b.fadeT > 0) return;
      const c = o.assist[(G.asN = (G.asN || 0) + 1) % o.assist.length];
      damageBoss((b.maxhp * (o.assistK || 0.012) * Math.min(6, c.lv)) / 6, c.el);
      G.asDmg = (G.asDmg || 0) + 1;
      for (let i = 0; i < 6; i++) addFx(b.x + (rnd() - 0.5) * b.r * 1.6, b.y + (rnd() - 0.5) * b.r * 1.2, 'splash', 0.4, 18 + rnd() * 16);
      addFx(b.x, b.y, 'inkring', 0.4, b.r * 2.6);
      (G.asFx || (G.asFx = [])).push({ s: c.name, el: c.el, x: b.x, y: b.y - b.r - 10, t: 0 });
    }
    function drawAssist(dt) {
      if (!G.asFx) return;
      for (const f of G.asFx) {
        f.t += 1 / 60;
        const k = f.t / 1.1;
        ctx.globalAlpha = Math.max(0, 1 - k * k);
        txt(f.s, f.x, f.y - k * 26, 14, ASC[f.el] || INK, 'center', true);
      }
      ctx.globalAlpha = 1;
      G.asFx = G.asFx.filter((f) => f.t < 1.1);
    }
    function drawSettle() {
      const o = BOSS1;
      if (o.carry) return drawCarry(o);
      const k = Math.min(1, G.t * 3, (4.4 - G.t) * 2),
        y = H * 0.4;
      if (k <= 0) return;
      ctx.globalAlpha = k; // 보스전 처음 4초: 화력 정산 한 줄
      ctx.fillStyle = 'rgba(246,238,219,0.94)';
      ctx.fillRect(10, y - 24, W - 20, 62);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.strokeRect(10, y - 24, W - 20, 62);
      txt(o.line || '', W / 2, y - 4, 16, INK, 'center', true, W - 34);
      txt(
        o.assist && o.assist.length
          ? '보조 공격: ' + o.assist.map((c) => c.name).join(' · ') + ' (3초마다)'
          : '손가락을 움직인 만큼 용이 움직여요',
        W / 2,
        y + 22,
        12,
        '#6a5a48',
        'center',
        false,
        W - 34
      );
      ctx.globalAlpha = 1;
    }
    function drawCarry(o) {
      if (o.cs != null && G.t < o.cs) o.cs = null;
      if (o.cs == null) {
        if (!G.boss || (G.label && G.label.boss)) return;
        o.cs = G.t;
      }
      const tt = G.t - o.cs,
        rows = o.carry.rows,
        k = Math.min(1, tt * 3, (4.5 - tt) * 2),
        lh = 21,
        h = 58 + rows.length * lh,
        y0 = H * 0.52 - h / 2;
      if (k <= 0) return;
      ctx.globalAlpha = k; // 보스안2(3): '가져온 힘' 한 장
      ctx.fillStyle = 'rgba(246,238,219,0.95)';
      ctx.fillRect(14, y0, W - 28, h);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.strokeRect(14, y0, W - 28, h);
      txt('하늘에서 가져온 힘', W / 2, y0 + 20, 17, INK, 'center', true);
      ctx.fillStyle = 'rgba(178,38,28,0.9)';
      ctx.fillRect(W / 2 - 40, y0 + 33, 80, 1.5);
      rows.forEach((r, i) => {
        const y = y0 + 52 + i * lh,
          a = Math.min(1, Math.max(0, (tt - 0.25 - i * 0.18) * 4));
        ctx.globalAlpha = k * a;
        txt(r[0], 30, y, 13, '#7a2a1c', 'left', true, 110);
        txt(r[1], W - 30, y, 13, INK, 'right', false, W - 160);
      });
      ctx.globalAlpha = 1;
    }
    function showSelect() {
      paused = false;
      pauseLayer.classList.remove('on');
      state = 'select';
      G = null;
      P = null;
      buildSelect();
      selLayer.classList.add('on');
      fitSelect(true);
      resLayer.classList.remove('on');
      $id('endLayer').classList.remove('on');
    }
    function startFromSelect() {
      selLayer.classList.remove('on');
      resLayer.classList.remove('on');
      Save.data.last = chosen;
      Save.data.plays++;
      Save.save();
      newGame(chosen, Date.now() & 0xffffff || 1, chosenStage);
      G.label = { text: ST().name, t: 0, life: 2.4, big: true };
    }
    function finish() {
      paused = false;
      pauseLayer.classList.remove('on');
      const clear = G.result === 'clear';
      state = 'result';
      const sd = Save.data;
      lastResult = summary();
      retrySi = clear ? 0 : G.si; // '다시 하기' = 진 폭부터 이어 함 (봇 시험에서도 같은 길을 타도록 먼저 정함)
      if (BOSS1) {
        lastResult.gold = G.goldRun;
        if (!api.headless) {
          if (!clear) payGold(false);
          Save.save();
          lastResult.gold = G.goldRun;
          if (clear && G.si === D.STAGES.length - 1 && BOSS1.sky && !BOSS1.noEnd) {
            endToSky = () => BOSS1.onResult(clear, lastResult);
            endFin = BOSS1.endless ? () => BOSS1.onResult(clear, lastResult, 'stop') : null;
            showEnding();
            return;
          }
          if (BOSS1.onResult) BOSS1.onResult(clear, lastResult);
        }
        return;
      } // v34: 요괴왕을 이기면 끝 화면 먼저   // v31: 보스만 판은 결과를 1부(하늘 길)로 넘김
      if (api.headless) return;
      if (!clear) payGold(false);
      if (clear) sd.clears++;
      const prev = sd.best.all;
      if (!prev || G.score > prev.score)
        sd.best.all = { score: G.score, dragon: P.id, time: Math.round(G.t), from: G.startSi + 1, to: G.si + 1 };
      Save.save();
      $id('resTitle').textContent = clear ? '여섯 폭을 모두 깸' : '실패';
      if (clear) $id('resTitle').style.fontSize = '28px';
      else $id('resTitle').style.fontSize = '';
      $id('resScore').textContent = '점수 ' + G.score;
      const mm = Math.floor(G.t / 60),
        ss = String(Math.floor(G.t % 60)).padStart(2, '0');
      $id('resInfo').textContent =
        `${P.dr.name} · ${ST().short} · ${mm}분 ${ss}초 · 쓰러뜨린 요괴 ${G.killed}` +
        (clear ? '' : G.boss ? ` · 보스 체력 ${Math.round((G.boss.hp / G.boss.maxhp) * 100)}% 남음` : ` · 물결 ${G.wave}/10`);
      $id('resBest').textContent = sd.best.all ? `최고 점수 ${sd.best.all.score} (${D.DRAGONS[sd.best.all.dragon].name})` : '';
      $id('resSeal').innerHTML = clear
        ? '<span class="sh-seal">요괴 퇴치 · 저장됨</span>'
        : G.si > 0
          ? `<div class="sh-note">'다시 하기'는 ${ST().short}부터 이어 합니다</div>`
          : '';
      if (clear && G.si === D.STAGES.length - 1) {
        showEnding();
        return;
      }
      $id('resGold').textContent = G.goldRun ? '엽전 +' + G.goldRun + (OPTS.trial ? ' — 시험 모드라 받지 않아요' : '') : '';
      resLayer.classList.toggle('fail', !clear); // 실패 화면: 비 내리는 그림 바탕
      resLayer.classList.add('on');
    }
    // 끝 화면 (요괴왕을 물리친 뒤): 끝 그림 바탕 + 폭마다 걸린 시간·쓰러진 횟수 + 합계
    function showEnding() {
      const L = G.stageLog.concat([{ n: G.si + 1, time: +(G.t - G.stageT0).toFixed(1), deaths: G.deaths }]);
      const mmss = (t) => Math.floor(t / 60) + '분 ' + String(Math.floor(t % 60)).padStart(2, '0') + '초';
      $id('endSub').innerHTML =
        BOSS1 && BOSS1.sky
          ? `${P.dr.name}이(가) 하늘 길 여섯 구간을 모두 날았다.<br>요괴왕의 하늘 궁궐이 무너지고, 하늘 길이 활짝 열린다.`
          : `${P.dr.name}이(가) 여섯 폭 병풍을 모두 걷었다.<br>요괴왕의 궁궐이 바로 서고, 용이 되는 길이 한 걸음 열린다.` +
            (G.startSi > 0 ? `<br>(${D.STAGES[G.startSi].short}부터 이어 함)` : '');
      let prev = L.length ? (G.startSi > 0 ? 0 : 0) : 0,
        rows = '';
      for (const r of L) {
        rows += `<tr><td>${D.STAGES[r.n - 1].short} · ${D.STAGES[r.n - 1].boss.name}</td><td>${mmss(r.time)} · 쓰러짐 ${r.deaths - prev}</td></tr>`;
        prev = r.deaths;
      }
      $id('endTable').innerHTML = rows;
      $id('endTot').textContent = `점수 ${G.score} · ${mmss(G.t)} · 요괴 ${G.killed}`;
      const b = Save.data.best.all;
      $id('endSeal').innerHTML =
        (OPTS.trial
          ? '<span class="sh-seal">시험 모드 · 저장되지 않아요</span>'
          : `<span class="sh-seal">${BOSS1 && BOSS1.sky ? '하늘 길' : '요괴 퇴치'} · 저장됨</span>`) +
        (b ? `<div class="sh-note">최고 점수 ${b.score} (${D.DRAGONS[b.dragon].name})</div>` : '');
      $id('endGold').textContent = G.goldRun ? '이번 판 엽전 +' + G.goldRun + (OPTS.trial ? ' — 시험 모드라 받지 않아요' : '') : ''; // K: 요괴왕 첫 깸 1,000 이 시험 모드에서 '받은 것처럼' 보이던 곳
      endLayer.style.backgroundImage = IMG.endBg ? `url(${IMG.endBg.src})` : '';
      {
        const ed = !!(BOSS1 && BOSS1.sky && BOSS1.endless && endFin);
        $id('endBtn').textContent = ed ? '2바퀴째로 →' : '용 고르기';
        $id('endFin').style.display = ed ? '' : 'none';
      } // v43b: 무한 켬이면 버튼 글 = 실제 동작(2바퀴째), 작은 버튼으로 마치기
      endLayer.classList.add('on');
    }
    const endLayer = $id('endLayer');
    let endToSky = null,
      endFin = null; // v43b: endFin = 2부 무한 켬일 때 끝 화면 '여기서 마치기'(1바퀴 결과)
    $id('endBtn').addEventListener('click', () => {
      endLayer.classList.remove('on');
      endFin = null;
      if (endToSky) {
        const f = endToSky;
        endToSky = null;
        f();
        return;
      }
      showSelect();
    });
    $id('endFin').addEventListener('click', () => {
      if (!endFin) return;
      endLayer.classList.remove('on');
      const f = endFin;
      endFin = null;
      endToSky = null;
      f();
    });
    let retrySi = 0;
    $id('goBtn').addEventListener('click', () => {
      if (OPTS.skyPick) {
        Save.data.last = chosen;
        Save.save();
        OPTS.skyPick.onPick(chosen, chosenStage);
        return;
      }
      startFromSelect();
    }); // v34: 하늘 길 구간 고르기
    if (OPTS.skyPick || BOSS1) {
      root.querySelectorAll('h1, h3, .sh-title').forEach((h) => {
        if (h.textContent === '요괴 퇴치') h.textContent = '하늘 길';
      });
      if (OPTS.skyPick) $id('goBtn').textContent = '하늘로 출발';
    }
    $id('exitBtn').addEventListener('click', () => {
      if (OPTS.onExit) OPTS.onExit();
    });
    $id('upBtn').addEventListener('click', () => {
      if (GOLD) openUp();
    });
    $id('upClose').addEventListener('click', () => {
      $id('upLayer').classList.remove('on');
      buildUp();
    });
    $id('pHomeBtn').addEventListener('click', () => {
      setPause(false);
      if (OPTS.onExit) OPTS.onExit();
    });
    $id('pHomeBtn').style.display = OPTS.onExit ? '' : 'none';
    $id('againBtn').addEventListener('click', () => {
      chosen = P ? P.id : chosen;
      chosenStage = retrySi;
      startFromSelect();
    });
    $id('backBtn').addEventListener('click', showSelect);

    // ── 반복 ───────────────────────────────────────────────────
    let acc = 0,
      last = 0,
      lastResult = null;
    const perf = { frames: [], upd: [], rend: [] };
    function frame(ts) {
      if (dead) return;
      raf = requestAnimationFrame(frame);
      if (api.headless) return;
      const now = ts / 1000;
      let dt = last ? now - last : DT;
      last = now;
      if (dt > 0.25) dt = 0.25;
      const t0 = performance.now();
      if (state === 'play' && !document.hidden && !paused) {
        acc += dt;
        let n = 0;
        while (acc >= DT && n < 4) {
          update(DT);
          acc -= DT;
          n++;
          if (state !== 'play') break;
        }
        if (n >= 4) acc = 0;
        if (G) G.shake = Math.max(0, G.shake - dt);
      }
      const t1 = performance.now();
      render();
      syncButton();
      const t2 = performance.now();
      if (perf.frames.length > 600) {
        perf.frames.shift();
        perf.upd.shift();
        perf.rend.shift();
      }
      perf.frames.push(dt * 1000);
      perf.upd.push(t1 - t0);
      perf.rend.push(t2 - t1);
    }

    function summary() {
      return {
        result: G.result,
        time: +G.t.toFixed(1),
        score: G.score,
        deaths: G.deaths,
        specials: G.specials,
        wave: G.wave,
        reachedMid: G.reachedMid,
        reachedBoss: G.reachedBoss,
        bossHp: G.boss ? +(G.boss.hp / G.boss.maxhp).toFixed(3) : G.result === 'clear' ? 0 : null,
        lv: P.lv,
        heroT: G.heroT || [],
        heroes: G.heroes || 0,
        pip: G.pip || 0,
        killed: G.killed,
        maxBullets: G.maxB || 0,
        deathLog: G.deathLog,
        stage: G.si + 1,
        startStage: G.startSi + 1,
        cleared: G.cleared,
        stageLog: G.stageLog,
        bossT: +(G.bossT || 0).toFixed(1),
        modT: +(G.modT || 0).toFixed(1),
        dAll: Math.round(G.dAll || 0),
        dMod: Math.round(G.dMod || 0)
      };
    }

    // ── 시험용 손잡이 (봇·캡처) ─────────────────────────────────
    Object.defineProperties(api, {
      state: { get: () => state },
      paused: { get: () => paused },
      G: { get: () => G },
      P: { get: () => P },
      bullets: { get: () => bullets.items },
      enemies: { get: () => enemies.items },
      shots: { get: () => shots.items }
    });
    Object.assign(api, {
      perf,
      D,
      bossStart(o, s) {
        BOSS1 = Object.assign({ si: 0 }, o, { seed: s || 1 });
        startBoss();
      }, // v31 봇 시험: 보스만 판
      start(id, s, si) {
        selLayer.classList.remove('on');
        resLayer.classList.remove('on');
        $id('endLayer').classList.remove('on');
        newGame(id || 'fire', s || 1, si || 0);
      },
      get hitOY() {
        return hoy();
      },
      get bhCfg() {
        return bhCfg();
      },
      showSelect,
      setPause,
      hit() {
        if (P) {
          P.invul = 0;
          playerHit();
        }
      }, // v35 시험: 맞기
      special: useSpecial,
      // 그리지 않고 n걸음 진행 (봇 시험용). 끝나면 요약을 돌려줌
      sim(maxSteps) {
        api.headless = true;
        let n = 0;
        while (state === 'play' && n < maxSteps) {
          update(DT);
          n++;
          if (bullets.items.length > (G.maxB || 0)) G.maxB = bullets.items.length;
        }
        return state === 'play' ? Object.assign(summary(), { result: 'timeout' }) : lastResult;
      },
      step(n) {
        for (let i = 0; i < n && state === 'play'; i++) update(DT);
      },
      jump(where) {
        // 캡처용: 구간 건너뛰기
        if (!G) return;
        bullets.clear();
        enemies.clear();
        G.pending.length = 0;
        if (where === 'mid') {
          G.seg = 'A';
          G.ev = ST().segA.length - 1;
          G.segT = ST().segA[G.ev].t - 0.01;
        }
        if (where === 'boss') {
          G.mid = null;
          G.block = null;
          G.seg = 'B';
          G.ev = ST().segB.length - 1;
          G.segT = ST().segB[G.ev].t - 0.01;
        }
        if (typeof where === 'number') {
          // 보스 단계로: jump(1) = 2단계, jump(2) = 3단계 (보스가 나온 뒤)
          const b = G.boss;
          if (b) {
            b.hp = b.maxhp * b.def.phases[where - 1].until + 1;
            b.pause = 0;
            damageBoss(2);
          }
        }
      },
      stress(nb, ne) {
        // 성능 측정용: 적탄 nb개 + 적 ne마리를 띄워 둠
        for (let i = 0; i < ne; i++)
          spawnEnemy(['crow', 'soldier', 'hwama', 'talisman', 'toad'][i % 5], {
            move: 'sway',
            x: 30 + (i % 10) * 33,
            y: 60 + Math.floor(i / 10) * 60,
            spd: 0.0001,
            amp: 10
          });
        for (let i = 0; i < nb; i++) {
          const b = addBullet(rnd() * W, rnd() * H * 0.9, rnd() * 360, 0.0001, ['small', 'rice', 'big', 'arrow'][i % 4], i % 2);
        }
      },
      // 그리기만 n번 연속 (성능 비교용). parts: 'all' | 'noFrame' | 'noShots'
      bench(n, parts) {
        const keepF = drawFrame,
          keepS = drawShots;
        if (parts === 'noFrame') drawFrame = () => {};
        if (parts === 'noShots') drawShots = () => {};
        const t0 = performance.now();
        for (let i = 0; i < n; i++) render();
        const ms = (performance.now() - t0) / n;
        drawFrame = keepF;
        drawShots = keepS;
        return +ms.toFixed(3);
      },
      resetPerf() {
        perf.frames.length = 0;
        perf.upd.length = 0;
        perf.rend.length = 0;
      },
      lastResult: () => lastResult,
      save: () => Save.data
    });
    api.IMG = IMG; // 시험용: 그림 보기 캡처(s_gallery.py)에서 배경·보스 그림을 바꿔 끼움
    api.spawnTest = (kind, x, y) => {
      const e = spawnEnemy(kind, { move: 'sway', x, y, spd: 0.0001, amp: 0 });
      if (e) e.hp = 1e9;
      return e;
    };
    api.sampleBullets = () => {
      ['small', 'rice', 'big', 'arrow'].forEach((k, i) => {
        for (let c = 0; c < 2; c++) for (let j = 0; j < 3; j++) addBullet(40 + i * 82 + j * 18, 370 + c * 40, 90, 0.0001, k, c);
      });
    };
    window.__shoot = api;

    // ── 시작 ───────────────────────────────────────────────────
    on(window, 'resize', resize);
    // 화면을 벗어나면(탭 전환·앱 전환·창 포커스 잃음) 자동 일시정지
    on(document, 'visibilitychange', () => {
      last = 0;
      acc = 0;
      if (document.hidden && state === 'play') setPause(true);
    });
    on(window, 'blur', () => {
      if (state === 'play' && !api.headless && !api.noAutoPause) setPause(true);
    });
    resize();
    if (document.fonts && document.fonts.ready)
      document.fonts.ready.then(() => {
        if (!dead) resize();
      }); // v25 a3: 글꼴이 늦게 오면 미리 그린 글자(틀·HUD 캐시)를 다시 그림
    const loadAll = () => [
      loadImg('fire', D.DRAGONS.fire.sheet),
      loadImg('water', D.DRAGONS.water.sheet),
      ...['elec', 'wind', 'dark', 'blue'].map((id) => loadImg(id, D.DRAGONS[id].sheet)),
      loadImg('endBg', 'assets/shoot/end_quiet_2x.jpg'),
      loadImg('stageIcons', 'assets/shoot/stage_icons.webp'),
      loadImg('fxShotA', 'assets/shoot/fx_shotA_v24.webp'),
      loadImg('fxShotB', 'assets/shoot/fx_shotB.webp'),
      loadImg('fxSpA', 'assets/shoot/fx_spA_soft.webp'),
      loadImg('fxSpB', 'assets/shoot/fx_spB.webp'),
      loadImg('zakoA', D.ART.zakoA.src),
      loadImg('zakoB', D.ART.zakoB.src),
      loadImg('zakoC', D.ART.zakoC.src),
      ...D.STAGES.map((st, i) => loadImg(bossKey(i), st.boss.art.src)),
      ...D.STAGES.map((st, i) => loadImg(bgKey(i), st.bg))
    ];
    function loadDone() {
      if (dead) return;
      if (LOAD.fail.length) {
        // 못 받은 그림이 있으면 멈추지 않고 다시 시도 / 홈으로
        $id('loadMsg').textContent = `그림 ${LOAD.fail.length}장을 받지 못했습니다. 연결을 확인하고 다시 시도해 주세요.`;
        $id('loadFail').style.display = '';
        $id('loadHome').style.display = OPTS.onExit ? '' : 'none';
        return;
      }
      $id('loadLayer').classList.remove('on');
      buildArtSprites();
      if (BOSS1) startBoss();
      else showSelect();
      raf = requestAnimationFrame(frame);
    }
    $id('loadRetry').addEventListener('click', () => {
      const again = LOAD.fail.splice(0);
      LOAD.total -= again.length;
      LOAD.done -= again.length;
      $id('loadFail').style.display = 'none';
      $id('loadMsg').textContent = '그림을 다시 받는 중…';
      Promise.all(again.map(([k, src]) => loadImg(k, src))).then(loadDone);
    });
    $id('loadHome').addEventListener('click', () => {
      if (OPTS.onExit) OPTS.onExit();
    });
    Promise.all(loadAll()).then(loadDone);
    if (window.ResizeObserver) {
      ro = new ResizeObserver(() => {
        if (!dead) resize();
      });
      ro.observe(root);
    }

    function destroy() {
      dead = true;
      cancelAnimationFrame(raf);
      for (const f of offs) f();
      offs.length = 0;
      if (ro) ro.disconnect();
      root.innerHTML = '';
      root.classList.remove('sh-root', 'sh-tight');
      if (window.__shoot === api) delete window.__shoot;
    }
    return { destroy, api };
  }

  window.Shoot = {
    mount(container, opts) {
      if (live) this.unmount();
      live = create(container, opts);
      return live.api;
    },
    unmount() {
      if (live) {
        live.destroy();
        live = null;
      }
    },
    get mounted() {
      return !!live;
    }
  };
})();
