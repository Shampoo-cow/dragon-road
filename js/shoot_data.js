// 「용이 되는 길」 2부 '요괴 퇴치' 시제품 데이터 (2026-12-06)
// 1부 파일(data.js 등)과 따로 선다. 수치는 docs/2부_시제품_노트.md 에 표로 정리.
// 좌표 단위: 논리 화면 360 × 640 (세로). 속도는 초당 논리 px.
window.SHOOT_DATA = (() => {
  const W = 360, H = 640;

  // ── 용 (기획서 G-3) ──────────────────────────────────────────
  // lv 1~3 별 공격. rate = 초당 발사 횟수, dmg = 한 발 피해.
  const DRAGONS = {
    fire: {
      name: '화룡', sheet: 'assets/shoot/d_fire_top_v24.webp', temp: false,
      desc: '넓게 퍼지는 불꽃 다섯 갈래 · 잡몹 정리에 강함', cardDesc: '다섯 갈래 불꽃 · 잡몹에 강함',   // v25: 고르기 카드용 짧은 설명(낱말 단위 줄바꿈)
      sp: '불바다', spDesc: '화면 전체를 태워 큰 피해 + 적탄 한 번 지움',
      speed: 230,          // 키보드 이동 속도
      shot: {
        rate: 9,
        lv: [
          // ang = 갈래별 각도(°, 0 = 바로 위). 가운데는 좁게·바깥은 넓게 → 멀리 있는 보스엔 가운데 2~3갈래만 맞음
          { ang: [-13, -5, 0, 5, 13],               dmg: 1.0, spd: 560 },   // 5갈래
          { ang: [-16, -6, 0, 6, 16],               dmg: 1.35, spd: 580 },
          { ang: [-22, -11, -4, 0, 4, 11, 22],      dmg: 1.5, spd: 600 },   // 7갈래
        ],
      },
      special: { kind: 'firesea', dur: 1.6, hit: 60, dps: 45, bossHit: 360, bossDps: 80, invul: 2.0 },
    },
    water: {
      name: '수룡', sheet: 'assets/shoot/d_water_top_v24.webp', temp: false,
      desc: '꿰뚫는 물줄기 한 줄 · 단단한 적·보스에 강함', cardDesc: '꿰뚫는 물줄기 · 보스에 강함',   // v25: 고르기 카드용 짧은 설명(낱말 단위 줄바꿈)
      sp: '해일', spDesc: '아래에서 물결이 올라오며 적탄을 모두 씻어 냄',
      speed: 220,
      shot: {
        rate: 12,
        lv: [
          { lines: 1, gap: 0,  dmg: 2.4, spd: 700, w: 5 },
          { lines: 2, gap: 9,  dmg: 2.1, spd: 720, w: 6 },
          { lines: 3, gap: 10, dmg: 1.9, spd: 740, w: 7 },
        ],
      },
      special: { kind: 'tide', dur: 2.6, rise: 1.3, hit: 30, bossHit: 120, invul: 2.8, guardAfter: 0.8 },
    },
  };

  // 그림만 있고 탄·필살기를 아직 정하지 않은 용 4종: 용 고르기에 '준비 중'으로 잠가 그림만 보임 (기획서 G-3 안).
  // 시험 손잡이 __shoot.start(id) 로는 그림 확인용으로 열 수 있고, 그때는 화룡 탄을 빌려 씀(화면에 임시 표시).
  DRAGONS.elec = {
    name: '뇌룡', sheet: 'assets/shoot/d_elec_top_v24.webp', temp: false,
    desc: '적을 쫓아가는 번개 · 맞으면 옆 적에게 튐 · 빠른 적에 강함', cardDesc: '쫓아가는 번개 · 옆 적에게 튐',   // v25: 고르기 카드용 짧은 설명(낱말 단위 줄바꿈)
    sp: '번개 폭풍', spDesc: '번개가 화면 곳곳에 떨어져 적을 치고, 떨어진 둘레 적탄을 지움',
    speed: 235,
    shot: {
      rate: 9, zakoK: 0.6,   // 잡몹에는 피해 ×0.5 (보스·중간 보스는 그대로)
      lv: [   // bolts = 한 번에 나가는 번개 수, turn = 초당 꺾는 각도(°), chain = 맞은 뒤 옆 적에게 튀는 횟수(피해 60%)
        { bolts: 2, dmg: 1.65, spd: 520, turn: 420, chain: 1, life: 1.5 },
        { bolts: 3, dmg: 1.6, spd: 540, turn: 460, chain: 1, life: 1.5 },
        { bolts: 4, dmg: 1.5, spd: 560, turn: 500, chain: 2, life: 1.5 },
      ],
      chainR: 85, chainK: 0.6,
    },
    special: { kind: 'storm', dur: 2.0, every: 0.12, hit: 40, bossHit: 26, clearR: 70, startClearR: 120, invul: 2.4 },
  };
  DRAGONS.wind = {
    name: '풍룡', sheet: 'assets/shoot/d_wind_top_v24.webp', temp: false,
    desc: '휘어 들어오는 바람 칼날 · 판정 가장 작고 가장 빠름', cardDesc: '휘어 드는 바람 · 작고 빠름',   // v25: 고르기 카드용 짧은 설명(낱말 단위 줄바꿈)
    sp: '회오리 방패', spDesc: '4.5초 동안 용 둘레 회오리가 적탄을 지우고 닿은 적을 깎음',
    speed: 270, dragK: 1.3, hitR: 2.0,   // 끌기 감도 ×1.3 (다른 용 1.15), 판정 반지름 2.0 (다른 용 2.6)
    shot: {
      rate: 7,
      lv: [   // ang = 처음 각도(바깥쪽), focus = 이 거리 앞에서 가운데로 모임(그때까지 고르게 휨), pierce = 꿰뚫는 적 수
        { ang: [-16, 16], bend: 1, focus: 400, dmg: 2.0, spd: 470, pierce: 2 },
        { ang: [-22, -8, 8, 22], bend: 1, focus: 400, dmg: 1.6, spd: 480, pierce: 3 },
        { ang: [-28, -17, -6, 6, 17, 28], bend: 1, focus: 400, dmg: 1.38, spd: 490, pierce: 3 },
      ],
    },
    special: { kind: 'shield', dur: 4.5, r: 50, dps: 70, bossDps: 40, invul: 4.8 },
  };
  DRAGONS.dark = {
    name: '흑룡', sheet: 'assets/shoot/d_dark_top_v24.webp', temp: false,
    desc: '느리지만 센 검은 구슬 · 보스에 가장 강함 · 빠른 적에 약함', cardDesc: '느리고 센 구슬 · 보스에 강함',   // v25: 고르기 카드용 짧은 설명(낱말 단위 줄바꿈)
    sp: '먹 소용돌이', spDesc: '앞에 먹 소용돌이가 생겨 적탄을 빨아들였다가, 빨아들인 만큼 되쏨',
    speed: 215,
    shot: {
      rate: 3.2,
      lv: [   // orbs = 구슬 수, spread = 사이 각도, w = 맞는 폭
        { orbs: 1, spread: 0, dmg: 9.5, spd: 330, w: 9 },
        { orbs: 2, spread: 7, dmg: 8.0, spd: 340, w: 9 },
        { orbs: 3, spread: 8, dmg: 8.1, spd: 350, w: 10 },
      ],
    },
    special: { kind: 'vortex', dur: 2.2, r: 150, oy: -110, pull: 260, hit: 40, bossHit: 160, perBullet: 4.5, maxBack: 70, invul: 2.6 },
  };
  DRAGONS.blue = {
    name: '청룡', sheet: 'assets/shoot/d_blue_top_v24.webp', temp: false,
    desc: '다섯 기운(풍·화·뇌·수·흑)이 2.5초마다 번갈아 · 무엇이든 무난', cardDesc: '다섯 기운 번갈아 · 무난함',   // v25: 고르기 카드용 짧은 설명(낱말 단위 줄바꿈)
    sp: '오색 광선', spDesc: '3초 동안 용 위로 오색 기둥: 기둥 안 적탄을 지우고 적을 크게 깎음. 용을 따라 움직임',
    speed: 235,
    shot: { cycle: ['wind', 'fire', 'elec', 'water', 'dark'], every: 2.5, k: 1.05, rate: 8, lv: [{}, {}, {}] },   // 빌린 기운의 피해 ×1.05
    special: { kind: 'beam', dur: 3.0, w: 46, dps: 110, bossDps: 95, guardR: 34, invul: 3.3 },
  };
  const LOCKED = {
  };
  for (const id in LOCKED) DRAGONS[id] = Object.assign({ locked: true, borrow: 'fire', sp: '—', spDesc: '준비 중' }, LOCKED[id]);

  // 2부 적 그림 (그림 세션 묶음 7). 없는 적은 코드 도형(임시)으로 그림.
  const ART = {
    zakoA: { src: 'assets/shoot/z_sheetA.webp', cols: 4, rows: 4, row: { crow: 0, soldier: 1, hwama: 2, talisman: 3 }, size: { crow: 40, soldier: 44, hwama: 46, talisman: 46 } },
    zakoB: { src: 'assets/shoot/z_sheetB.webp', cols: 4, rows: 4, row: { toad: 0, gseundae: 1, mangryang: 2, mulgwisin: 3, gseundaeBig: 1 }, size: { toad: 66, gseundae: 46, mangryang: 46, mulgwisin: 46, gseundaeBig: 92 } },
    zakoC: { src: 'assets/shoot/z_sheetC.webp', cols: 4, rows: 4, row: { gangcheol: 0, spider: 1, noego: 2, midboss: 3, spiderBig: 1, noegoBig: 2 }, size: { gangcheol: 46, spider: 50, noego: 48, midboss: 88, spiderBig: 96, noegoBig: 92 } },
    // 묻힘 보완(10_검토): 잡몹 둘레 옅은 종이색 테 + 아주 옅은 바닥 그림자. 처음 한 번 미리 그려 둠(실행 중 filter 없음)
    halo: { zako: { on: true, w: 2.5, a: 0.75, shadow: 0.16, sy: 2.5 }, boss: { on: false, w: 3, a: 0.6, shadow: 0.2, sy: 4 },
      // 흰 보스(구미호·장산범)용으로 고른 안: 약한 먹 테. 큰 도깨비는 테 없이 둠. 스테이지 2·4를 만들 때 이 값을 halo.boss에 넣어 씀
      bossWhite: { on: true, col: '#3a3128', w: 1.0, a: 0.28, shadow: 0.2, sy: 4 } },
    boss1: { src: 'assets/shoot/b_dokkaebi.webp', cols: 2, rows: 2, size: 144, yOff: 6 },   // 128 → 144 (+12.5%, 08_검토). 판정 반지름 44 그대로   // [0,0][0,1] 대기 / [1,0] 공격 준비 / [1,1] 공격
  };

  // ── 플레이어 공통 ───────────────────────────────────────────
  const PLAYER = {
    lives: 3, hitR: 2.6, invul: 2.6, respawnBlank: 0.6,
    dragH: 1.15,                 // 끌기 감도 (화면 이동량 × 1.15)
    drawH: 112, anchorY: 0.24,   // 시트 한 칸을 112px 높이로, 위에서 24% = 가슴(판정점)
    tiltAt150: 3.5, tiltMax: 6,  // 옆으로 움직일 때 몸 돌림(°): 초당 150px에서 약 3°, 최대 6° (판정점은 그대로)
    gaugeMax: 100, gaugeStart: 100, gaugeOnRespawn: 100, gaugePerSec: 0.8,
    powerNeed: [0, 12, 26],      // 단계 2까지 구슬 12, 단계 3까지 누적 26 (다시 말해 +14)
    powerLossOnHit: 8,           // 맞으면 구슬 8개 잃음 (단계가 내려갈 수 있음)
  };

  // ── 적탄 (아트방향서 D-2: 진분홍·주황 + 흰 심지 + 어두운 테) ──
  const BULLET = {
    colors: ['#FF3D7F', '#FF8A00'], rim: '#3A0A1A',
    kinds: {                 // r = 그림 반지름, hit = 판정 반지름 (그림보다 작게)
      small: { r: 4.5, hit: 2.6 },
      rice:  { r: 4.0, hit: 2.4, long: 2.0 },
      big:   { r: 9.0, hit: 6.2 },
      arrow: { r: 3.6, hit: 2.2, long: 3.0 },
    },
  };

  // ── 잡몹 (1부_요괴개편안 B 의 2부 명단 중 스테이지 1에 맞는 것) ──
  // 그림은 아직 없음 → 코드로 그린 먹빛 도형(임시).
  const ENEMIES = {
    crow:     { name: '까마귀 요괴',   hp: 2,  r: 13, score: 100,  orb: 0.35, gauge: 1.5 },
    soldier:  { name: '도깨비 졸병',   hp: 7,  r: 15, score: 200,  orb: 1,    gauge: 2.5 },
    hwama:    { name: '화마',          hp: 10, r: 16, score: 300,  orb: 1,    gauge: 3 },
    talisman: { name: '종이 부적 귀신', hp: 16, r: 16, score: 500,  orb: 2,    gauge: 5 },
    toad:     { name: '바위 두꺼비',   hp: 48, r: 24, score: 1200, orb: 4,    gauge: 9 },
    // 스테이지 2~6
    gseundae: { name: '그슨대',       hp: 4,  r: 13, score: 250,  orb: 0.6,  gauge: 2 },     // 빠름, 사라졌다 나타남(blink)
    mangryang:{ name: '망량',         hp: 9,  r: 15, score: 300,  orb: 1,    gauge: 3 },
    mulgwisin:{ name: '물귀신',       hp: 12, r: 15, score: 400,  orb: 1,    gauge: 3.5 },
    gangcheol:{ name: '외뿔 쇠돼지',  hp: 22, r: 15, score: 450,  orb: 1.5,  gauge: 4, weak: { fire: 1.6 } },   // 단단함 · 불에 녹음(화룡 ×1.6)
    spider:   { name: '쇠그물 거미',  hp: 26, r: 17, score: 600,  orb: 2,    gauge: 5 },
    noego:    { name: '천둥북 도깨비',    hp: 18, r: 16, score: 600,  orb: 2,    gauge: 5 },
  };

  // 경로 (0~1 정규화 좌표). line 움직임이 따라간다.
  const PATHS = {
    swoopL: [[-0.08, 0.06], [0.25, 0.22], [0.55, 0.34], [0.8, 0.26], [1.12, 0.10]],
    swoopR: [[1.08, 0.06], [0.75, 0.22], [0.45, 0.34], [0.2, 0.26], [-0.12, 0.10]],
    sL:     [[0.18, -0.06], [0.18, 0.30], [0.82, 0.52], [0.82, 1.10]],
    sR:     [[0.82, -0.06], [0.82, 0.30], [0.18, 0.52], [0.18, 1.10]],
    uL:     [[0.12, -0.06], [0.12, 0.42], [0.50, 0.56], [0.88, 0.42], [0.88, -0.10]],
  };

  // 적의 탄 패턴 (적 하나가 쏘는 것)
  // aim: 조준탄 n발 (spread 도), fan: 아래쪽 부채꼴, ring: 원형, mix: 느린 큰 탄 고리 + 빠른 작은 조준탄
  const FIRE = {
    aim1:   { pat: 'aim', n: 1, spread: 0, spd: 105, kind: 'small', col: 0, every: 2.2, first: 0.9 },
    aim3:   { pat: 'aim', n: 3, spread: 14, spd: 125, kind: 'rice', col: 0, every: 2.4, first: 0.8 },
    fan3:   { pat: 'fan', n: 3, spread: 22, spd: 115, kind: 'small', col: 1, every: 2.0, first: 0.7 },
    ring10: { pat: 'ring', n: 10, spd: 95, kind: 'small', col: 1, every: 1.3, first: 0.4, times: 3 },
    aim5:   { pat: 'aim', n: 5, spread: 13, spd: 130, kind: 'rice', col: 0, every: 1.4, first: 0.4, times: 3 },
    mix:    { pat: 'mix', n: 8, spd: 62, kind: 'big', col: 1, fastN: 3, fastSpread: 10, fastSpd: 175, every: 2.6, first: 1.0 },
    crowAim:{ pat: 'aim', n: 1, spread: 0, spd: 135, kind: 'arrow', col: 0, every: 99, first: 0.5 },
    drum:   { pat: 'ring', n: 10, spd: 76, kind: 'small', col: 1, every: 2.6, first: 1.0 },   // 천둥북 도깨비: 북을 치면 원형 탄
    web:    { pat: 'wall', n: 5, gap: 18, spd: 50, kind: 'small', col: 1, every: 2.8, first: 0.8, times: 2 },   // 쇠그물 거미: 느린 탄 벽(옆으로 돌아 피함)
    blinkAim:{ pat: 'aim', n: 1, spread: 0, spd: 125, kind: 'small', col: 0, every: 99, first: 0.3 },   // 그슨대: 다시 나타난 뒤 한 발
  };

  // ── 스테이지 1: 도깨비 대숲 마을 ────────────────────────────
  // 물결 10개. t = 구간 시작부터 초. 'midboss' / 'boss' 는 구간을 막는다(쓰러뜨리거나 떠날 때까지).
  // spawn 종류: col(같은 x에서 차례로), row(여러 x 동시에), line(경로를 따라 줄지어), one
  const STAGE1 = {
    name: '첫째 폭 · 도깨비 대숲 마을',
    scroll: 22,
    segA: [
      // 물결 1 (0~16초): 까마귀 요괴 — 직선 강하. 쏘지 않음 → 조작 익히기
      { t: 1.5, wave: 1, sp: 'col', e: 'crow', move: 'dive', x: 0.28, n: 5, gap: 0.32, spd: 170 },
      { t: 3.6, wave: 1, sp: 'col', e: 'crow', move: 'dive', x: 0.72, n: 5, gap: 0.32, spd: 170 },
      { t: 7, wave: 1, sp: 'row', e: 'crow', move: 'dive', xs: [0.2, 0.4, 0.6, 0.8], spd: 150, fire: 'crowAim', fireP: 0.5 },
      { t: 11, wave: 1, sp: 'col', e: 'crow', move: 'dive', x: 0.5, n: 6, gap: 0.3, spd: 175 },

      // 물결 2 (16~36초): 도깨비 졸병 — 줄지어 오기 + 느린 조준탄
      { t: 16, wave: 2, sp: 'line', e: 'soldier', path: 'swoopL', n: 6, gap: 0.45, spd: 115, fire: 'aim1' },
      { t: 21, wave: 2, sp: 'line', e: 'soldier', path: 'swoopR', n: 6, gap: 0.45, spd: 115, fire: 'aim1' },
      { t: 27, wave: 2, sp: 'line', e: 'soldier', path: 'swoopL', n: 5, gap: 0.45, spd: 120, fire: 'aim1' },
      { t: 29, wave: 2, sp: 'line', e: 'soldier', path: 'swoopR', n: 5, gap: 0.45, spd: 120, fire: 'aim1' },

      // 물결 3 (36~56초): 화마 — 좌우 흔들기 + 부채꼴
      { t: 37, wave: 3, sp: 'row', e: 'hwama', move: 'sway', xs: [0.25, 0.5, 0.75], spd: 42, amp: 50, fire: 'fan3' },
      { t: 41, wave: 3, sp: 'col', e: 'crow', move: 'dive', x: 0.1, n: 4, gap: 0.3, spd: 180 },
      { t: 43, wave: 3, sp: 'col', e: 'crow', move: 'dive', x: 0.9, n: 4, gap: 0.3, spd: 180 },
      { t: 48, wave: 3, sp: 'row', e: 'hwama', move: 'sway', xs: [0.35, 0.65], spd: 46, amp: 40, fire: 'fan3' },

      // 물결 4 (56~78초): 종이 부적 귀신 — 멈춰서 쏘기 (원형)
      { t: 57, wave: 4, sp: 'row', e: 'talisman', move: 'stop', xs: [0.3, 0.7], stopY: 0.22, spd: 120, fire: 'ring10', stay: 4.4 },
      { t: 60, wave: 4, sp: 'row', e: 'crow', move: 'aimdive', xs: [0.1, 0.9], spd: 190 },
      { t: 63, wave: 4, sp: 'row', e: 'crow', move: 'aimdive', xs: [0.15, 0.85], spd: 190 },
      { t: 68, wave: 4, sp: 'one', e: 'talisman', move: 'stop', x: 0.5, stopY: 0.18, spd: 120, fire: 'ring10', stay: 4.4 },
      { t: 70, wave: 4, sp: 'line', e: 'soldier', path: 'uL', n: 5, gap: 0.45, spd: 125 },

      // 물결 5 (78~98초): 졸병 두 줄 S자
      { t: 79, wave: 5, sp: 'line', e: 'soldier', path: 'sL', n: 5, gap: 0.5, spd: 120, fire: 'aim1' },
      { t: 79, wave: 5, sp: 'line', e: 'soldier', path: 'sR', n: 5, gap: 0.5, spd: 120, fire: 'aim1' },
      { t: 89, wave: 5, sp: 'row', e: 'crow', move: 'dive', xs: [0.15, 0.35, 0.65, 0.85], spd: 165, fire: 'crowAim', fireP: 0.5 },

      // 물결 6 (98~122초): 바위 두꺼비 — 느린 큰 탄 + 빠른 작은 탄 섞기
      { t: 99, wave: 6, sp: 'one', e: 'toad', move: 'slow', x: 0.5, spd: 26, fire: 'mix' },
      { t: 101, wave: 6, sp: 'row', e: 'hwama', move: 'sway', xs: [0.15, 0.85], spd: 40, amp: 30, fire: 'fan3' },
      { t: 110, wave: 6, sp: 'col', e: 'crow', move: 'dive', x: 0.3, n: 5, gap: 0.28, spd: 185 },
      { t: 112, wave: 6, sp: 'col', e: 'crow', move: 'dive', x: 0.7, n: 5, gap: 0.28, spd: 185 },

      { t: 124, mid: true },
    ],
    segB: [
      // 물결 7 (0~20초): 까마귀 무리 조준 강하 + 두꺼비 둘
      { t: 2, wave: 7, sp: 'row', e: 'crow', move: 'aimdive', xs: [0.1, 0.3, 0.5, 0.7, 0.9], spd: 175 },
      { t: 4.5, wave: 7, sp: 'row', e: 'toad', move: 'slow', xs: [0.28, 0.72], spd: 24, fire: 'mix' },
      { t: 10, wave: 7, sp: 'row', e: 'crow', move: 'aimdive', xs: [0.2, 0.4, 0.6, 0.8], spd: 175 },
      { t: 15, wave: 7, sp: 'row', e: 'crow', move: 'aimdive', xs: [0.1, 0.5, 0.9], spd: 180 },

      // 물결 8 (22~48초): 부적 귀신 넷 (원형 + 조준 5갈래) + 졸병 줄
      { t: 23, wave: 8, sp: 'row', e: 'talisman', move: 'stop', xs: [0.18, 0.82], stopY: 0.18, spd: 120, fire: 'ring10', stay: 4.4 },
      { t: 26, wave: 8, sp: 'line', e: 'soldier', path: 'uL', n: 7, gap: 0.42, spd: 125, fire: 'aim1' },
      { t: 31, wave: 8, sp: 'row', e: 'talisman', move: 'stop', xs: [0.4, 0.6], stopY: 0.26, spd: 120, fire: 'aim5', stay: 4.6 },
      { t: 40, wave: 8, sp: 'line', e: 'soldier', path: 'swoopR', n: 6, gap: 0.42, spd: 125, fire: 'aim1' },

      // 물결 9 (48~72초): 화마 넷 + 까마귀 기둥
      { t: 49, wave: 9, sp: 'row', e: 'hwama', move: 'sway', xs: [0.15, 0.38, 0.62, 0.85], spd: 44, amp: 34, fire: 'fan3' },
      { t: 54, wave: 9, sp: 'col', e: 'crow', move: 'dive', x: 0.3, n: 5, gap: 0.28, spd: 190 },
      { t: 56, wave: 9, sp: 'col', e: 'crow', move: 'dive', x: 0.7, n: 5, gap: 0.28, spd: 190 },
      { t: 62, wave: 9, sp: 'one', e: 'talisman', move: 'stop', x: 0.5, stopY: 0.2, spd: 120, fire: 'aim5', stay: 4.6 },

      // 물결 10 (72~100초): 마무리 — 졸병 조준 3갈래 두 줄 + 두꺼비
      { t: 73, wave: 10, sp: 'line', e: 'soldier', path: 'swoopL', n: 7, gap: 0.4, spd: 125, fire: 'aim3' },
      { t: 76, wave: 10, sp: 'one', e: 'toad', move: 'slow', x: 0.5, spd: 26, fire: 'mix' },
      { t: 80, wave: 10, sp: 'line', e: 'soldier', path: 'swoopR', n: 7, gap: 0.4, spd: 125, fire: 'aim3' },
      { t: 88, wave: 10, sp: 'row', e: 'crow', move: 'dive', xs: [0.1, 0.3, 0.5, 0.7, 0.9], spd: 170 },

      { t: 100, boss: true },
    ],
  };

  // ── 중간 보스: 해골 장수 (녹슨 갑주) ─────────────────────────
  const MIDBOSS = {
    name: '해골 장수', hp: 900, r: 30, score: 8000, orb: 10, gauge: 25, leaveAfter: 42,
    patterns: [
      // 화살 부채: 조준 5갈래 3번 연달아
      { name: '화살비', dur: 4.2, list: [
        { at: 0.4, pat: 'aim', n: 5, spread: 12, spd: 150, kind: 'arrow', col: 0 },
        { at: 0.75, pat: 'aim', n: 5, spread: 12, spd: 150, kind: 'arrow', col: 0 },
        { at: 1.1, pat: 'aim', n: 5, spread: 12, spd: 150, kind: 'arrow', col: 0 },
      ] },
      // 원형 두 번 (어긋나게)
      { name: '녹슨 바퀴', dur: 4.0, list: [
        { at: 0.3, pat: 'ring', n: 20, spd: 85, kind: 'small', col: 1, off: 0 },
        { at: 1.0, pat: 'ring', n: 20, spd: 85, kind: 'small', col: 1, off: 9 },
        { at: 1.7, pat: 'ring', n: 20, spd: 85, kind: 'small', col: 1, off: 0 },
      ] },
    ],
  };

  // ── 보스: 큰 도깨비 (체력 단계 3개, 패턴 3가지 + 마지막 단계에 엽전 비) ──
  const BOSS = {
    name: '큰 도깨비', hp: 3600, r: 44, score: 50000,
    phases: [
      { until: 0.66, name: '방망이 휘두르기' },   // 부채꼴 쓸기 + 느린 큰 고리
      { until: 0.33, name: '도깨비불 바퀴' },     // 3갈래 소용돌이 + 조준 3갈래
      { until: 0.0,  name: '금방망이 내려치기' }, // 예고 → 큰 느린 탄 + 빠른 작은 조준탄 섞기 + 엽전 비
    ],
    p1: { fanEvery: 1.1, fanN: 7, fanSpread: 11, fanSpd: 105, ringEvery: 4, ringN: 14, ringSpd: 60 },
    p2: { arms: 3, every: 0.18, turn: 14, spd: 95, aimEvery: 2.8, aimN: 3, aimSpread: 16, aimSpd: 140 },
    p3: { slamEvery: 2.6, warn: 0.6, bigN: 12, bigSpd: 62, fastN: 5, fastSpread: 9, fastSpd: 185, rainEvery: 0.38, rainSpd: 115 },
  };

  // ══ 스테이지 2: 여우 고개 억새밭 (빠른 적·흩어지는 탄, 유리한 용 = 뇌룡) ══════════
  const B2 = { move: 'blink', stopY: 0.28 };   // 그슨대 기본: 내려오다 사라졌다 옆에서 나타남
  const STAGE2 = {
    name: '둘째 폭 · 여우 고개 억새밭', scroll: 24,
    segA: [
      { t: 20, wave: 2, sp: 'line', e: 'crow', path: 'swoopL', n: 7, gap: 0.22, spd: 165 },   // 메움: 쏘지 않는 까마귀 줄
      { t: 34, wave: 3, sp: 'line', e: 'crow', path: 'swoopR', n: 7, gap: 0.22, spd: 165 },   // 메움: 쏘지 않는 까마귀 줄
      { t: 60, wave: 4, sp: 'line', e: 'crow', path: 'sL', n: 7, gap: 0.22, spd: 165 },   // 메움: 쏘지 않는 까마귀 줄
      { t: 72, wave: 5, sp: 'line', e: 'crow', path: 'sR', n: 7, gap: 0.22, spd: 165 },   // 메움: 쏘지 않는 까마귀 줄
      { t: 92, wave: 5, sp: 'line', e: 'crow', path: 'swoopL', n: 7, gap: 0.22, spd: 165 },   // 메움: 쏘지 않는 까마귀 줄
      { t: 118, wave: 6, sp: 'line', e: 'crow', path: 'swoopR', n: 7, gap: 0.22, spd: 165 },   // 메움: 쏘지 않는 까마귀 줄
      { t: 1.5, wave: 1, sp: 'col', e: 'gseundae', ...B2, x: 0.3, n: 3, gap: 0.5, spd: 160 },
      { t: 4, wave: 1, sp: 'col', e: 'gseundae', ...B2, x: 0.7, n: 3, gap: 0.5, spd: 160 },
      { t: 8, wave: 1, sp: 'row', e: 'crow', move: 'dive', xs: [0.2, 0.4, 0.6, 0.8], spd: 160 },
      { t: 11, wave: 1, sp: 'row', e: 'gseundae', ...B2, xs: [0.2, 0.5, 0.8], spd: 170, stopY: 0.3, fire: 'blinkAim' },
      { t: 15, wave: 1, sp: 'col', e: 'crow', move: 'dive', x: 0.5, n: 5, gap: 0.3, spd: 175 },

      { t: 19, wave: 2, sp: 'row', e: 'crow', move: 'aimdive', xs: [0.1, 0.3, 0.7, 0.9], spd: 180 },
      { t: 22, wave: 2, sp: 'col', e: 'gseundae', ...B2, x: 0.25, n: 4, gap: 0.45, spd: 175, fire: 'blinkAim' },
      { t: 25, wave: 2, sp: 'col', e: 'gseundae', ...B2, x: 0.75, n: 4, gap: 0.45, spd: 175, fire: 'blinkAim' },
      { t: 31, wave: 2, sp: 'line', e: 'crow', path: 'swoopL', n: 8, gap: 0.25, spd: 160 },
      { t: 35, wave: 2, sp: 'line', e: 'crow', path: 'swoopR', n: 8, gap: 0.25, spd: 160 },

      { t: 41, wave: 3, sp: 'row', e: 'talisman', move: 'stop', xs: [0.3, 0.7], stopY: 0.2, spd: 120, fire: 'ring10', stay: 4.4 },
      { t: 44, wave: 3, sp: 'row', e: 'gseundae', ...B2, xs: [0.15, 0.85], spd: 170, fire: 'blinkAim' },
      { t: 50, wave: 3, sp: 'row', e: 'crow', move: 'aimdive', xs: [0.2, 0.5, 0.8], spd: 185 },
      { t: 53, wave: 3, sp: 'one', e: 'talisman', move: 'stop', x: 0.5, stopY: 0.17, spd: 120, fire: 'aim5', stay: 4.6 },
      { t: 56, wave: 3, sp: 'col', e: 'gseundae', ...B2, x: 0.3, n: 3, gap: 0.45, spd: 175 },
      { t: 57, wave: 3, sp: 'col', e: 'gseundae', ...B2, x: 0.7, n: 3, gap: 0.45, spd: 175 },

      { t: 63, wave: 4, sp: 'line', e: 'gseundae', path: 'swoopL', n: 6, gap: 0.35, spd: 190, fire: 'aim1' },
      { t: 67, wave: 4, sp: 'line', e: 'gseundae', path: 'swoopR', n: 6, gap: 0.35, spd: 190, fire: 'aim1' },
      { t: 72, wave: 4, sp: 'row', e: 'crow', move: 'dive', xs: [0.1, 0.3, 0.5, 0.7, 0.9], spd: 170, fire: 'crowAim', fireP: 0.5 },
      { t: 77, wave: 4, sp: 'line', e: 'gseundae', path: 'sL', n: 5, gap: 0.4, spd: 170, fire: 'aim1' },
      { t: 77, wave: 4, sp: 'line', e: 'gseundae', path: 'sR', n: 5, gap: 0.4, spd: 170, fire: 'aim1' },

      { t: 85, wave: 5, sp: 'row', e: 'talisman', move: 'stop', xs: [0.2, 0.8], stopY: 0.2, spd: 120, fire: 'ring10', stay: 4.4 },
      { t: 88, wave: 5, sp: 'col', e: 'crow', move: 'dive', x: 0.5, n: 6, gap: 0.28, spd: 185 },
      { t: 92, wave: 5, sp: 'row', e: 'gseundae', ...B2, xs: [0.3, 0.5, 0.7], spd: 175, fire: 'blinkAim' },
      { t: 97, wave: 5, sp: 'row', e: 'talisman', move: 'stop', xs: [0.4, 0.6], stopY: 0.26, spd: 120, fire: 'aim5', stay: 4.6 },
      { t: 101, wave: 5, sp: 'row', e: 'crow', move: 'aimdive', xs: [0.1, 0.9], spd: 190 },

      { t: 107, wave: 6, sp: 'col', e: 'gseundae', ...B2, x: 0.2, n: 5, gap: 0.35, spd: 175, fire: 'blinkAim' },
      { t: 109, wave: 6, sp: 'col', e: 'gseundae', ...B2, x: 0.8, n: 5, gap: 0.35, spd: 175, fire: 'blinkAim' },
      { t: 114, wave: 6, sp: 'line', e: 'crow', path: 'uL', n: 8, gap: 0.25, spd: 165 },
      { t: 118, wave: 6, sp: 'row', e: 'gseundae', ...B2, xs: [0.15, 0.38, 0.62, 0.85], spd: 175, fire: 'blinkAim' },
      { t: 122, wave: 6, sp: 'one', e: 'talisman', move: 'stop', x: 0.5, stopY: 0.2, spd: 120, fire: 'ring10', stay: 4.4 },
      { t: 130, mid: true },
    ],
    segB: [
      { t: 19, wave: 8, sp: 'line', e: 'crow', path: 'swoopL', n: 7, gap: 0.22, spd: 165 },   // 메움
      { t: 41, wave: 9, sp: 'line', e: 'crow', path: 'sR', n: 7, gap: 0.22, spd: 165 },   // 메움
      { t: 64, wave: 10, sp: 'line', e: 'crow', path: 'swoopR', n: 7, gap: 0.22, spd: 165 },   // 메움
      { t: 2, wave: 7, sp: 'row', e: 'crow', move: 'aimdive', xs: [0.1, 0.3, 0.5, 0.7, 0.9], spd: 180 },
      { t: 5, wave: 7, sp: 'col', e: 'gseundae', ...B2, x: 0.3, n: 4, gap: 0.4, spd: 175, fire: 'blinkAim' },
      { t: 6.5, wave: 7, sp: 'col', e: 'gseundae', ...B2, x: 0.7, n: 4, gap: 0.4, spd: 175, fire: 'blinkAim' },
      { t: 12, wave: 7, sp: 'row', e: 'talisman', move: 'stop', xs: [0.25, 0.75], stopY: 0.2, spd: 120, fire: 'ring10', stay: 4.4 },
      { t: 17, wave: 7, sp: 'line', e: 'gseundae', path: 'swoopL', n: 7, gap: 0.3, spd: 195, fire: 'aim1' },

      { t: 23, wave: 8, sp: 'line', e: 'gseundae', path: 'swoopR', n: 7, gap: 0.3, spd: 195, fire: 'aim1' },
      { t: 27, wave: 8, sp: 'row', e: 'talisman', move: 'stop', xs: [0.18, 0.5, 0.82], stopY: 0.2, spd: 120, fire: 'aim5', stay: 4.6 },
      { t: 34, wave: 8, sp: 'row', e: 'crow', move: 'dive', xs: [0.15, 0.35, 0.65, 0.85], spd: 175, fire: 'crowAim', fireP: 0.6 },
      { t: 38, wave: 8, sp: 'row', e: 'gseundae', ...B2, xs: [0.2, 0.4, 0.6, 0.8], spd: 175, fire: 'blinkAim' },

      { t: 47, wave: 9, sp: 'line', e: 'gseundae', path: 'sL', n: 6, gap: 0.35, spd: 180, fire: 'aim1' },
      { t: 47, wave: 9, sp: 'line', e: 'gseundae', path: 'sR', n: 6, gap: 0.35, spd: 180, fire: 'aim1' },
      { t: 55, wave: 9, sp: 'row', e: 'talisman', move: 'stop', xs: [0.3, 0.7], stopY: 0.2, spd: 120, fire: 'ring10', stay: 4.4 },
      { t: 60, wave: 9, sp: 'col', e: 'crow', move: 'dive', x: 0.2, n: 6, gap: 0.28, spd: 185 },
      { t: 61, wave: 9, sp: 'col', e: 'crow', move: 'dive', x: 0.8, n: 6, gap: 0.28, spd: 185 },
      { t: 65, wave: 9, sp: 'row', e: 'gseundae', ...B2, xs: [0.25, 0.5, 0.75], spd: 175, fire: 'blinkAim' },

      { t: 71, wave: 10, sp: 'row', e: 'gseundae', ...B2, xs: [0.1, 0.3, 0.5, 0.7, 0.9], spd: 180, fire: 'blinkAim' },
      { t: 76, wave: 10, sp: 'row', e: 'talisman', move: 'stop', xs: [0.2, 0.8], stopY: 0.18, spd: 120, fire: 'aim5', stay: 4.6 },
      { t: 82, wave: 10, sp: 'line', e: 'crow', path: 'swoopL', n: 8, gap: 0.25, spd: 165 },
      { t: 84, wave: 10, sp: 'line', e: 'crow', path: 'swoopR', n: 8, gap: 0.25, spd: 165 },
      { t: 89, wave: 10, sp: 'col', e: 'gseundae', ...B2, x: 0.5, n: 5, gap: 0.3, spd: 180, fire: 'blinkAim' },
      { t: 100, boss: true },
    ],
  };
  const MID2 = {
    name: '큰 그슨대', spr: 'gseundaeBig', hp: 800, r: 30, score: 9000, orb: 10, gauge: 25, leaveAfter: 42,
    blink: true,   // 무늬가 바뀔 때마다 사라졌다 다른 자리에서 나타남 (나타날 자리에 먹 고리 예고)
    patterns: [
      { name: '연기 부채', dur: 3.6, list: [
        { at: 0.5, pat: 'fan', n: 9, spread: 14, spd: 105, kind: 'rice', col: 0 },
        { at: 1.2, pat: 'aim', n: 3, spread: 12, spd: 135, kind: 'arrow', col: 0 },
        { at: 2.2, pat: 'fan', n: 8, spread: 15, off: 7, spd: 100, kind: 'rice', col: 0 },
      ] },
      { name: '흩날림', dur: 3.8, list: [
        { at: 0.5, pat: 'ring', n: 14, spd: 80, kind: 'small', col: 1, off: 0 },
        { at: 1.3, pat: 'ring', n: 14, spd: 80, kind: 'small', col: 1, off: 13 },
        { at: 1.8, pat: 'aim', n: 3, spread: 13, spd: 130, kind: 'rice', col: 0 },
      ] },
    ],
  };
  const BOSS2 = {
    key: 'gumiho', name: '구미호', hp: 3100, r: 40, score: 60000,
    art: { src: 'assets/shoot/b_gumiho.webp', size: 144, yOff: 4, halo: 'bossWhite' },
    phases: [
      { until: 0.66, name: '아홉 꼬리 부채' },   // 공격 준비(꼬리 펼침) → 꼬리마다 탄 줄 9갈래
      { until: 0.33, name: '분신 셋' },          // 셋 중 진짜만 맞음(가짜는 옅음), 가짜도 탄은 쏨
      { until: 0.0,  name: '여우불 고리' },      // 고리로 퍼졌다 멈칫하고 되돌아오는 탄
    ],
    p1: { every: 2.5, warn: 0.45, streams: 9, from: 30, to: 150, per: 2, spd0: 76, spdStep: 16, aimEvery: 3.6, aimN: 3, aimSpread: 14, aimSpd: 140 },
    p2: { swapEvery: 4.6, fade: 0.6, shootEvery: 2.2, n: 3, spread: 16, spd: 110, decoyN: 5, decoySpread: 22, decoySpd: 110, decoyEvery: 3.2, decoyAlpha: 0.42, decoyBlock: true },   // 가짜는 번갈아 하나씩 쏨. 가짜는 화룡·수룡 탄을 막음(뇌룡 번개는 진짜를 쫓아감)
    p3: { every: 2.3, warn: 0.45, n: 18, spd: 125, rv: 0.85, rvk: 0.7, aimEvery: 1.8, aimN: 3, aimSpread: 12, aimSpd: 150 },
  };

  // ══ 스테이지 3: 쇠를 먹은 폐광 마을 (단단한 적·줄지은 적, 유리한 용 = 수룡) ══════════
  const STAGE3 = {
    name: '셋째 폭 · 쇠를 먹은 폐광 마을', scroll: 20,
    segA: [
      { t: 1.5, wave: 1, sp: 'line', e: 'gangcheol', path: 'swoopL', n: 5, gap: 0.5, spd: 110, fire: 'aim1', fireP: 0.5 },
      { t: 5, wave: 1, sp: 'line', e: 'gangcheol', path: 'swoopR', n: 5, gap: 0.5, spd: 110, fire: 'aim1', fireP: 0.5 },
      { t: 10, wave: 1, sp: 'col', e: 'crow', move: 'dive', x: 0.3, n: 5, gap: 0.3, spd: 170 },
      { t: 11, wave: 1, sp: 'col', e: 'crow', move: 'dive', x: 0.7, n: 5, gap: 0.3, spd: 170 },

      { t: 18, wave: 2, sp: 'row', e: 'spider', move: 'stop', xs: [0.3, 0.7], stopY: 0.18, spd: 110, fire: 'web', stay: 5 },
      { t: 24, wave: 2, sp: 'row', e: 'gangcheol', move: 'sway', xs: [0.2, 0.5, 0.8], spd: 38, amp: 30, fire: 'aim1' },
      { t: 30, wave: 2, sp: 'row', e: 'crow', move: 'aimdive', xs: [0.15, 0.5, 0.85], spd: 180 },

      { t: 38, wave: 3, sp: 'one', e: 'toad', move: 'slow', x: 0.5, spd: 26, fire: 'mix' },
      { t: 42, wave: 3, sp: 'line', e: 'gangcheol', path: 'sL', n: 5, gap: 0.5, spd: 110, fire: 'aim1', fireP: 0.5 },
      { t: 42, wave: 3, sp: 'line', e: 'gangcheol', path: 'sR', n: 5, gap: 0.5, spd: 110, fire: 'aim1', fireP: 0.5 },

      { t: 56, wave: 4, sp: 'row', e: 'spider', move: 'stop', xs: [0.2, 0.5, 0.8], stopY: 0.18, spd: 110, fire: 'web', stay: 5 },
      { t: 62, wave: 4, sp: 'col', e: 'crow', move: 'dive', x: 0.5, n: 6, gap: 0.28, spd: 180 },
      { t: 66, wave: 4, sp: 'line', e: 'gangcheol', path: 'uL', n: 6, gap: 0.45, spd: 115, fire: 'aim1', fireP: 0.5 },

      { t: 78, wave: 5, sp: 'row', e: 'gangcheol', move: 'sway', xs: [0.15, 0.38, 0.62, 0.85], spd: 36, amp: 26, fire: 'aim1' },
      { t: 86, wave: 5, sp: 'one', e: 'toad', move: 'slow', x: 0.5, spd: 24, fire: 'mix' },

      { t: 98, wave: 6, sp: 'row', e: 'spider', move: 'stop', xs: [0.25, 0.75], stopY: 0.2, spd: 110, fire: 'web', stay: 5 },
      { t: 104, wave: 6, sp: 'line', e: 'gangcheol', path: 'swoopL', n: 6, gap: 0.45, spd: 115, fire: 'aim1', fireP: 0.5 },
      { t: 107, wave: 6, sp: 'line', e: 'gangcheol', path: 'swoopR', n: 6, gap: 0.45, spd: 115, fire: 'aim1', fireP: 0.5 },
      { t: 114, wave: 6, sp: 'row', e: 'crow', move: 'dive', xs: [0.1, 0.3, 0.5, 0.7, 0.9], spd: 170 },
      { t: 128, mid: true },
    ],
    segB: [
      { t: 2, wave: 7, sp: 'row', e: 'gangcheol', move: 'sway', xs: [0.2, 0.4, 0.6, 0.8], spd: 38, amp: 26, fire: 'aim1' },
      { t: 8, wave: 7, sp: 'one', e: 'spider', move: 'stop', x: 0.5, stopY: 0.16, spd: 110, fire: 'web', stay: 5 },
      { t: 14, wave: 7, sp: 'row', e: 'crow', move: 'aimdive', xs: [0.1, 0.3, 0.7, 0.9], spd: 180 },

      { t: 22, wave: 8, sp: 'one', e: 'toad', move: 'slow', x: 0.5, spd: 24, fire: 'mix' },
      { t: 28, wave: 8, sp: 'line', e: 'gangcheol', path: 'uL', n: 7, gap: 0.42, spd: 115, fire: 'aim1', fireP: 0.5 },
      { t: 36, wave: 8, sp: 'row', e: 'spider', move: 'stop', xs: [0.15, 0.85], stopY: 0.2, spd: 110, fire: 'web', stay: 5 },

      { t: 46, wave: 9, sp: 'line', e: 'gangcheol', path: 'sL', n: 6, gap: 0.45, spd: 115, fire: 'aim1', fireP: 0.5 },
      { t: 46, wave: 9, sp: 'line', e: 'gangcheol', path: 'sR', n: 6, gap: 0.45, spd: 115, fire: 'aim1', fireP: 0.5 },
      { t: 54, wave: 9, sp: 'col', e: 'crow', move: 'dive', x: 0.2, n: 6, gap: 0.28, spd: 185 },
      { t: 55, wave: 9, sp: 'col', e: 'crow', move: 'dive', x: 0.8, n: 6, gap: 0.28, spd: 185 },
      { t: 60, wave: 9, sp: 'one', e: 'spider', move: 'stop', x: 0.5, stopY: 0.18, spd: 110, fire: 'web', stay: 5 },

      { t: 70, wave: 10, sp: 'row', e: 'gangcheol', move: 'sway', xs: [0.1, 0.3, 0.5, 0.7, 0.9], spd: 36, amp: 22, fire: 'aim1' },
      { t: 76, wave: 10, sp: 'one', e: 'toad', move: 'slow', x: 0.5, spd: 26, fire: 'mix' },
      { t: 82, wave: 10, sp: 'line', e: 'gangcheol', path: 'swoopL', n: 7, gap: 0.4, spd: 120, fire: 'aim1', fireP: 0.5 },
      { t: 88, wave: 10, sp: 'row', e: 'crow', move: 'dive', xs: [0.1, 0.3, 0.5, 0.7, 0.9], spd: 170 },
      { t: 98, boss: true },
    ],
  };
  const MID3 = {
    name: '쇠그물 거미 어미', spr: 'spiderBig', hp: 850, r: 32, score: 9500, orb: 10, gauge: 25, leaveAfter: 42,
    patterns: [
      { name: '그물 장막', dur: 4.0, list: [
        { at: 0.4, pat: 'wall', n: 7, gap: 22, spd: 52, kind: 'small', col: 1 },
        { at: 1.8, pat: 'aim', n: 3, spread: 13, spd: 130, kind: 'rice', col: 0 },
      ] },
      { name: '거미줄 바퀴', dur: 3.8, list: [
        { at: 0.4, pat: 'ring', n: 12, spd: 72, kind: 'small', col: 1, off: 0 },
        { at: 1.4, pat: 'ring', n: 12, spd: 72, kind: 'small', col: 1, off: 15 },
      ] },
    ],
  };
  const BOSS3 = {
    key: 'bulgasari', name: '강철 불가사리', hp: 3700, r: 46, score: 70000,
    art: { src: 'assets/shoot/b_bulgasari.webp', size: 152, yOff: 2, halo: null },
    phases: [
      { until: 0.66, name: '쇳조각 고리' },        // 준비 → 큰 탄 고리 + 조준 화살
      { until: 0.33, name: '쇠 갑옷' },            // 앞쪽 갑옷을 먼저 깨야 몸에 피해(수룡 물줄기는 꿰뚫어 몸에도 들어감)
      { until: 0.0,  name: '빨아들였다 터뜨림' },  // 준비 동안 둘레에서 탄이 빨려 들어감 → 바깥으로 터짐
    ],
    p1: { every: 2.8, warn: 0.5, ringN: 10, ringSpd: 64, aimEvery: 2.6, aimN: 3, aimSpread: 12, aimSpd: 165 },
    p2: { armor: 550, leak: 0.15, waterArmor: 0.8, waterLeak: 0.7, arms: 2, every: 0.3, turn: 17, spd: 84, aimEvery: 3.2, aimN: 3, aimSpread: 13, aimSpd: 135 },
    p3: { every: 3.6, warn: 0.7, inN: 16, inR: 210, inSpd: 150, burstN: 20, burstSpd: 104, bigN: 8, bigSpd: 62 },
  };

  // ══ 스테이지 4: 안개 낀 깊은 산 (잡몹 물량, 유리한 용 = 화룡) ══════════════════
  const AP = { move: 'appear' };   // 망량: 안개 속에서 0.7초 동안 나타남(그동안 맞지도 닿지도 않음) → 천천히 내려옴
  const STAGE4 = {
    name: '넷째 폭 · 안개 낀 깊은 산', scroll: 22,
    segA: [
      { t: 1.5, wave: 1, sp: 'col', e: 'crow', move: 'dive', x: 0.2, n: 5, gap: 0.3, spd: 170 },
      { t: 3, wave: 1, sp: 'col', e: 'crow', move: 'dive', x: 0.5, n: 5, gap: 0.3, spd: 170 },
      { t: 4.5, wave: 1, sp: 'col', e: 'crow', move: 'dive', x: 0.8, n: 5, gap: 0.3, spd: 170 },
      { t: 8, wave: 1, sp: 'row', e: 'mangryang', ...AP, xs: [0.3, 0.7], y: 0.22, spd: 30, amp: 24, fire: 'fan3' },
      { t: 12, wave: 1, sp: 'row', e: 'crow', move: 'aimdive', xs: [0.1, 0.5, 0.9], spd: 180 },

      { t: 18, wave: 2, sp: 'row', e: 'hwama', move: 'sway', xs: [0.2, 0.5, 0.8], spd: 42, amp: 40, fire: 'fan3' },
      { t: 24, wave: 2, sp: 'row', e: 'mangryang', ...AP, xs: [0.15, 0.5, 0.85], y: 0.3, spd: 30, amp: 20, fire: 'aim1' },
      { t: 28, wave: 2, sp: 'line', e: 'crow', path: 'swoopL', n: 8, gap: 0.25, spd: 160 },

      { t: 38, wave: 3, sp: 'col', e: 'crow', move: 'dive', x: 0.3, n: 6, gap: 0.28, spd: 180 },
      { t: 39, wave: 3, sp: 'col', e: 'crow', move: 'dive', x: 0.7, n: 6, gap: 0.28, spd: 180 },
      { t: 44, wave: 3, sp: 'row', e: 'mangryang', ...AP, xs: [0.25, 0.75], y: 0.2, spd: 30, amp: 24, fire: 'fan3' },
      { t: 50, wave: 3, sp: 'row', e: 'hwama', move: 'sway', xs: [0.15, 0.38, 0.62, 0.85], spd: 44, amp: 30, fire: 'fan3' },

      { t: 60, wave: 4, sp: 'row', e: 'mangryang', ...AP, xs: [0.1, 0.3, 0.5, 0.7, 0.9], y: 0.26, spd: 28, amp: 14, fire: 'aim1' },
      { t: 66, wave: 4, sp: 'line', e: 'crow', path: 'swoopR', n: 8, gap: 0.25, spd: 160 },
      { t: 70, wave: 4, sp: 'row', e: 'hwama', move: 'sway', xs: [0.3, 0.7], spd: 44, amp: 40, fire: 'fan3' },

      { t: 80, wave: 5, sp: 'row', e: 'crow', move: 'aimdive', xs: [0.1, 0.3, 0.7, 0.9], spd: 180 },
      { t: 84, wave: 5, sp: 'row', e: 'crow', move: 'aimdive', xs: [0.2, 0.5, 0.8], spd: 185 },
      { t: 88, wave: 5, sp: 'row', e: 'mangryang', ...AP, xs: [0.2, 0.5, 0.8], y: 0.18, spd: 30, amp: 22, fire: 'fan3' },
      { t: 94, wave: 5, sp: 'row', e: 'hwama', move: 'sway', xs: [0.25, 0.75], spd: 44, amp: 36, fire: 'fan3' },

      { t: 102, wave: 6, sp: 'row', e: 'hwama', move: 'sway', xs: [0.15, 0.38, 0.62, 0.85], spd: 44, amp: 30, fire: 'fan3' },
      { t: 108, wave: 6, sp: 'row', e: 'mangryang', ...AP, xs: [0.2, 0.4, 0.6, 0.8], y: 0.24, spd: 28, amp: 16, fire: 'aim1' },
      { t: 114, wave: 6, sp: 'col', e: 'crow', move: 'dive', x: 0.25, n: 6, gap: 0.26, spd: 185 },
      { t: 115, wave: 6, sp: 'col', e: 'crow', move: 'dive', x: 0.75, n: 6, gap: 0.26, spd: 185 },
      { t: 126, mid: true },
    ],
    segB: [
      { t: 2, wave: 7, sp: 'row', e: 'crow', move: 'aimdive', xs: [0.1, 0.3, 0.5, 0.7, 0.9], spd: 180 },
      { t: 6, wave: 7, sp: 'row', e: 'crow', move: 'aimdive', xs: [0.2, 0.4, 0.6, 0.8], spd: 180 },
      { t: 10, wave: 7, sp: 'row', e: 'mangryang', ...AP, xs: [0.1, 0.3, 0.5, 0.7, 0.9], y: 0.22, spd: 28, amp: 14, fire: 'aim1' },
      { t: 16, wave: 7, sp: 'row', e: 'hwama', move: 'sway', xs: [0.2, 0.5, 0.8], spd: 44, amp: 36, fire: 'fan3' },

      { t: 24, wave: 8, sp: 'line', e: 'crow', path: 'swoopL', n: 8, gap: 0.25, spd: 165 },
      { t: 26, wave: 8, sp: 'line', e: 'crow', path: 'swoopR', n: 8, gap: 0.25, spd: 165 },
      { t: 32, wave: 8, sp: 'row', e: 'mangryang', ...AP, xs: [0.2, 0.5, 0.8], y: 0.2, spd: 30, amp: 22, fire: 'fan3' },
      { t: 38, wave: 8, sp: 'row', e: 'hwama', move: 'sway', xs: [0.15, 0.38, 0.62, 0.85], spd: 44, amp: 30, fire: 'fan3' },

      { t: 48, wave: 9, sp: 'row', e: 'mangryang', ...AP, xs: [0.1, 0.3, 0.5, 0.7, 0.9], y: 0.28, spd: 28, amp: 14, fire: 'aim1' },
      { t: 54, wave: 9, sp: 'col', e: 'crow', move: 'dive', x: 0.2, n: 6, gap: 0.26, spd: 185 },
      { t: 55, wave: 9, sp: 'col', e: 'crow', move: 'dive', x: 0.8, n: 6, gap: 0.26, spd: 185 },
      { t: 60, wave: 9, sp: 'row', e: 'hwama', move: 'sway', xs: [0.25, 0.5, 0.75], spd: 44, amp: 30, fire: 'fan3' },

      { t: 70, wave: 10, sp: 'row', e: 'crow', move: 'aimdive', xs: [0.1, 0.3, 0.5, 0.7, 0.9], spd: 185 },
      { t: 74, wave: 10, sp: 'row', e: 'mangryang', ...AP, xs: [0.2, 0.4, 0.6, 0.8], y: 0.2, spd: 30, amp: 18, fire: 'fan3' },
      { t: 80, wave: 10, sp: 'row', e: 'hwama', move: 'sway', xs: [0.15, 0.38, 0.62, 0.85], spd: 44, amp: 30, fire: 'fan3' },
      { t: 86, wave: 10, sp: 'line', e: 'crow', path: 'swoopL', n: 8, gap: 0.25, spd: 165 },
      { t: 88, wave: 10, sp: 'line', e: 'crow', path: 'swoopR', n: 8, gap: 0.25, spd: 165 },
      { t: 98, boss: true },
    ],
  };
  const MID4 = { name: '해골 장수 둘', spr: 'midboss', twin: 74, hp: 950, r: 30, score: 12000, orb: 12, gauge: 25, leaveAfter: 42,   // 체력 하나, 두 자리에서 번갈아 쏨
    patterns: [
      { name: '엇갈린 화살', dur: 4.2, list: [
        { at: 0.4, pat: 'aim', n: 3, spread: 14, spd: 135, kind: 'arrow', col: 0 },
        { at: 1.4, pat: 'aim', n: 3, spread: 14, spd: 130, kind: 'arrow', col: 0 },
      ] },
      { name: '녹슨 바퀴 둘', dur: 4.2, list: [
        { at: 0.4, pat: 'ring', n: 14, spd: 78, kind: 'small', col: 1, off: 0 },
        { at: 1.3, pat: 'ring', n: 14, spd: 78, kind: 'small', col: 1, off: 12 },
      ] },
    ] };   // 둘이 체력을 나눠 씀, 번갈아 쏨
  const BOSS4 = {
    key: 'jangsanbeom', name: '장산범', hp: 3700, r: 42, score: 80000,
    art: { src: 'assets/shoot/b_jangsanbeom.webp', size: 156, yOff: 4, halo: 'bossWhite' },
    phases: [
      { until: 0.66, name: '흰 털 안개' },        // 옅은 털 안개가 화면 일부를 가림(탄은 안개 위에 그려 늘 보임)
      { until: 0.33, name: '할퀴기 돌진' },       // 예고 선 → 그 줄을 따라 내려왔다 올라감, 끝에서 발톱 탄
      { until: 0.0,  name: '울음소리 세 겹' },    // 준비 → 고리 세 겹(속도가 달라 벌어짐)
    ],
    p1: { fogN: 3, fogR: 70, fanEvery: 2.2, fanN: 5, fanSpread: 14, fanSpd: 105, ringEvery: 4.4, ringN: 14, ringSpd: 80 },
    p2: { every: 3.8, warn: 0.9, downY: 0.55, downT: 0.4, upT: 0.7, clawN: 5, clawSpread: 18, clawSpd: 105, aimEvery: 2.9 },
    p3: { every: 3.2, warn: 0.55, n: 14, spds: [82, 98, 114], aimEvery: 1.9, aimSpd: 150 },
  };

  // ══ 스테이지 5: 천둥 먹구름 위 (탄막 가장 많음, 유리한 용 = 풍룡) ══════════════
  const B5 = { move: 'blink', stopY: 0.26 };
  const STAGE5 = {
    name: '다섯째 폭 · 천둥 먹구름 위', scroll: 26,
    segA: [
      { t: 1.5, wave: 1, sp: 'row', e: 'noego', move: 'stop', xs: [0.3, 0.7], stopY: 0.17, spd: 110, fire: 'drum', stay: 5 },
      { t: 6, wave: 1, sp: 'line', e: 'crow', path: 'swoopL', n: 7, gap: 0.22, spd: 165 },
      { t: 10, wave: 1, sp: 'row', e: 'mulgwisin', move: 'sway', xs: [0.2, 0.8], spd: 40, amp: 30, fire: 'aim1' },

      { t: 18, wave: 2, sp: 'row', e: 'gseundae', ...B5, xs: [0.25, 0.75], spd: 90, fire: 'blinkAim' },
      { t: 22, wave: 2, sp: 'line', e: 'crow', path: 'swoopR', n: 7, gap: 0.22, spd: 165 },
      { t: 26, wave: 2, sp: 'one', e: 'noego', move: 'stop', x: 0.5, stopY: 0.2, spd: 110, fire: 'drum', stay: 5 },

      { t: 36, wave: 3, sp: 'row', e: 'mulgwisin', move: 'sway', xs: [0.15, 0.5, 0.85], spd: 40, amp: 26, fire: 'aim1' },
      { t: 42, wave: 3, sp: 'col', e: 'crow', move: 'dive', x: 0.3, n: 5, gap: 0.3, spd: 175 },
      { t: 43, wave: 3, sp: 'col', e: 'crow', move: 'dive', x: 0.7, n: 5, gap: 0.3, spd: 175 },
      { t: 48, wave: 3, sp: 'row', e: 'gseundae', ...B5, xs: [0.2, 0.5, 0.8], spd: 90, fire: 'blinkAim' },

      { t: 58, wave: 4, sp: 'row', e: 'noego', move: 'stop', xs: [0.2, 0.8], stopY: 0.18, spd: 110, fire: 'drum', stay: 5 },
      { t: 64, wave: 4, sp: 'line', e: 'crow', path: 'uL', n: 8, gap: 0.22, spd: 160 },
      { t: 70, wave: 4, sp: 'row', e: 'mulgwisin', move: 'sway', xs: [0.3, 0.7], spd: 40, amp: 30, fire: 'aim3' },

      { t: 80, wave: 5, sp: 'row', e: 'gseundae', ...B5, xs: [0.15, 0.38, 0.62, 0.85], spd: 90, fire: 'blinkAim' },
      { t: 86, wave: 5, sp: 'line', e: 'crow', path: 'sL', n: 7, gap: 0.22, spd: 165 },
      { t: 90, wave: 5, sp: 'one', e: 'noego', move: 'stop', x: 0.5, stopY: 0.16, spd: 110, fire: 'drum', stay: 5 },

      { t: 100, wave: 6, sp: 'row', e: 'mulgwisin', move: 'sway', xs: [0.1, 0.3, 0.7, 0.9], spd: 40, amp: 20, fire: 'aim1' },
      { t: 106, wave: 6, sp: 'line', e: 'crow', path: 'swoopL', n: 7, gap: 0.22, spd: 165 },
      { t: 108, wave: 6, sp: 'line', e: 'crow', path: 'swoopR', n: 7, gap: 0.22, spd: 165 },
      { t: 114, wave: 6, sp: 'row', e: 'noego', move: 'stop', xs: [0.3, 0.7], stopY: 0.2, spd: 110, fire: 'drum', stay: 4 },
      { t: 128, mid: true },
    ],
    segB: [
      { t: 2, wave: 7, sp: 'row', e: 'gseundae', ...B5, xs: [0.2, 0.4, 0.6, 0.8], spd: 90, fire: 'blinkAim' },
      { t: 8, wave: 7, sp: 'line', e: 'crow', path: 'uL', n: 8, gap: 0.22, spd: 160 },
      { t: 14, wave: 7, sp: 'one', e: 'noego', move: 'stop', x: 0.5, stopY: 0.18, spd: 110, fire: 'drum', stay: 5 },

      { t: 24, wave: 8, sp: 'row', e: 'mulgwisin', move: 'sway', xs: [0.15, 0.5, 0.85], spd: 40, amp: 26, fire: 'aim3' },
      { t: 30, wave: 8, sp: 'col', e: 'crow', move: 'dive', x: 0.2, n: 6, gap: 0.28, spd: 180 },
      { t: 31, wave: 8, sp: 'col', e: 'crow', move: 'dive', x: 0.8, n: 6, gap: 0.28, spd: 180 },
      { t: 38, wave: 8, sp: 'row', e: 'noego', move: 'stop', xs: [0.25, 0.75], stopY: 0.17, spd: 110, fire: 'drum', stay: 5 },

      { t: 50, wave: 9, sp: 'row', e: 'gseundae', ...B5, xs: [0.1, 0.3, 0.5, 0.7, 0.9], spd: 90, fire: 'blinkAim' },
      { t: 56, wave: 9, sp: 'line', e: 'crow', path: 'sR', n: 7, gap: 0.22, spd: 165 },
      { t: 62, wave: 9, sp: 'row', e: 'mulgwisin', move: 'sway', xs: [0.3, 0.7], spd: 40, amp: 30, fire: 'aim1' },

      { t: 72, wave: 10, sp: 'row', e: 'noego', move: 'stop', xs: [0.2, 0.5, 0.8], stopY: 0.18, spd: 110, fire: 'drum', stay: 4 },
      { t: 80, wave: 10, sp: 'line', e: 'crow', path: 'swoopL', n: 8, gap: 0.22, spd: 165 },
      { t: 86, wave: 10, sp: 'row', e: 'mulgwisin', move: 'sway', xs: [0.15, 0.85], spd: 40, amp: 24, fire: 'aim3' },
      { t: 98, boss: true },
    ],
  };
  const MID5 = {
    name: '천둥북 도깨비 대장', spr: 'noegoBig', hp: 1100, r: 32, score: 11000, orb: 12, gauge: 25, leaveAfter: 42,
    patterns: [
      { name: '북 연타', dur: 4.0, list: [
        { at: 0.4, pat: 'ring', n: 12, spd: 80, kind: 'small', col: 1, off: 0 },
        { at: 0.9, pat: 'ring', n: 12, spd: 80, kind: 'small', col: 1, off: 15 },
        { at: 1.4, pat: 'ring', n: 12, spd: 80, kind: 'small', col: 1, off: 7 },
      ] },
      { name: '천둥 화살', dur: 3.6, list: [
        { at: 0.4, pat: 'aim', n: 3, spread: 13, spd: 140, kind: 'arrow', col: 0 },
        { at: 1.3, pat: 'fan', n: 7, spread: 16, spd: 95, kind: 'rice', col: 0 },
      ] },
    ],
  };
  const BOSS5 = {
    key: 'dueoksini', name: '천둥 두억시니', hp: 5400, r: 44, score: 90000,
    art: { src: 'assets/shoot/b_dueoksini.webp', size: 152, yOff: 4, halo: null },
    phases: [
      { until: 0.66, name: '북 연타 · 세로 번개' },   // 준비(0.6초): 번개가 떨어질 세로 줄을 먹 점선으로 보여 줌 → 그 줄로 번개 탄이 쏟아짐
      { until: 0.33, name: '먹구름 소용돌이' },       // 네 팔 소용돌이(돌아가는 방향이 바뀜) + 조준 3갈래
      { until: 0.0,  name: '번개 그물' },             // 준비 → 가로 탄 줄(늘 빈 틈 하나, 틈은 조금씩 옮겨감) + 세로 번개 둘
    ],
    p1: { every: 2.3, warn: 0.6, cols: 3, colGap: 80, colN: 12, colStep: 34, colSpd: 270, drumEvery: 2.8, drumN: 12, drumSpd: 78 },
    p2: { arms: 4, every: 0.28, turn: 13, flip: 5.0, spd: 80, aimEvery: 2.6, aimN: 3, aimSpread: 13, aimSpd: 135 },
    p3: { every: 2.2, warn: 0.6, rowGap: 26, holeW: 78, rowSpd: 72, holeMove: 90, cols: 2, colN: 10, colStep: 36, colSpd: 260 },
  };

  // ══ 스테이지 6: 요괴왕의 거꾸로 선 궁궐 (모든 패턴의 마무리, 유리한 용 = 흑룡) ══════
  const STAGE6 = {
    name: '여섯째 폭 · 요괴왕의 거꾸로 선 궁궐', scroll: 20,
    segA: [
      { t: 1.5, wave: 1, sp: 'line', e: 'soldier', path: 'swoopL', n: 6, gap: 0.4, spd: 115, fire: 'aim1', fireP: 0.5 },
      { t: 4, wave: 1, sp: 'line', e: 'soldier', path: 'swoopR', n: 6, gap: 0.4, spd: 115, fire: 'aim1', fireP: 0.5 },
      { t: 10, wave: 1, sp: 'row', e: 'talisman', move: 'sway', xs: [0.25, 0.75], spd: 36, amp: 30, fire: 'fan3' },

      { t: 18, wave: 2, sp: 'row', e: 'noego', move: 'stop', xs: [0.3, 0.7], stopY: 0.18, spd: 110, fire: 'drum', stay: 4 },
      { t: 24, wave: 2, sp: 'line', e: 'crow', path: 'uL', n: 8, gap: 0.22, spd: 160 },
      { t: 30, wave: 2, sp: 'row', e: 'gangcheol', move: 'sway', xs: [0.2, 0.5, 0.8], spd: 38, amp: 26, fire: 'aim1' },

      { t: 40, wave: 3, sp: 'one', e: 'toad', move: 'slow', x: 0.5, spd: 26, fire: 'mix' },
      { t: 44, wave: 3, sp: 'row', e: 'gseundae', move: 'blink', stopY: 0.26, xs: [0.2, 0.8], spd: 90, fire: 'blinkAim' },
      { t: 50, wave: 3, sp: 'line', e: 'soldier', path: 'sL', n: 6, gap: 0.4, spd: 115, fire: 'aim1', fireP: 0.5 },

      { t: 60, wave: 4, sp: 'row', e: 'talisman', move: 'sway', xs: [0.15, 0.5, 0.85], spd: 36, amp: 26, fire: 'fan3' },
      { t: 66, wave: 4, sp: 'row', e: 'mangryang', move: 'appear', xs: [0.3, 0.7], y: 0.24, spd: 30, amp: 22, fire: 'aim1' },
      { t: 72, wave: 4, sp: 'line', e: 'crow', path: 'swoopL', n: 7, gap: 0.22, spd: 165 },

      { t: 82, wave: 5, sp: 'row', e: 'spider', move: 'stop', xs: [0.25, 0.75], stopY: 0.18, spd: 110, fire: 'web', stay: 5 },
      { t: 88, wave: 5, sp: 'line', e: 'soldier', path: 'uL', n: 7, gap: 0.38, spd: 115, fire: 'aim1', fireP: 0.5 },
      { t: 94, wave: 5, sp: 'row', e: 'mulgwisin', move: 'sway', xs: [0.2, 0.8], spd: 40, amp: 28, fire: 'aim1' },

      { t: 104, wave: 6, sp: 'row', e: 'hwama', move: 'sway', xs: [0.15, 0.38, 0.62, 0.85], spd: 44, amp: 30, fire: 'fan3' },
      { t: 110, wave: 6, sp: 'line', e: 'crow', path: 'swoopR', n: 7, gap: 0.22, spd: 165 },
      { t: 114, wave: 6, sp: 'one', e: 'noego', move: 'stop', x: 0.5, stopY: 0.18, spd: 110, fire: 'drum', stay: 4 },
      { t: 128, mid: true },
    ],
    segB: [
      { t: 2, wave: 7, sp: 'line', e: 'soldier', path: 'swoopL', n: 7, gap: 0.38, spd: 120, fire: 'aim1', fireP: 0.5 },
      { t: 5, wave: 7, sp: 'line', e: 'soldier', path: 'swoopR', n: 7, gap: 0.38, spd: 120, fire: 'aim1', fireP: 0.5 },
      { t: 12, wave: 7, sp: 'row', e: 'talisman', move: 'sway', xs: [0.2, 0.5, 0.8], spd: 36, amp: 26, fire: 'fan3' },

      { t: 22, wave: 8, sp: 'row', e: 'gseundae', move: 'blink', stopY: 0.26, xs: [0.15, 0.5, 0.85], spd: 90, fire: 'blinkAim' },
      { t: 28, wave: 8, sp: 'one', e: 'toad', move: 'slow', x: 0.5, spd: 26, fire: 'mix' },
      { t: 34, wave: 8, sp: 'line', e: 'crow', path: 'uL', n: 8, gap: 0.22, spd: 160 },

      { t: 44, wave: 9, sp: 'row', e: 'noego', move: 'stop', xs: [0.25, 0.75], stopY: 0.17, spd: 110, fire: 'drum', stay: 4 },
      { t: 50, wave: 9, sp: 'row', e: 'gangcheol', move: 'sway', xs: [0.1, 0.3, 0.7, 0.9], spd: 38, amp: 20, fire: 'aim1' },
      { t: 58, wave: 9, sp: 'line', e: 'crow', path: 'sR', n: 7, gap: 0.22, spd: 165 },

      { t: 68, wave: 10, sp: 'row', e: 'talisman', move: 'sway', xs: [0.15, 0.38, 0.62, 0.85], spd: 36, amp: 22, fire: 'fan3' },
      { t: 74, wave: 10, sp: 'line', e: 'soldier', path: 'sL', n: 7, gap: 0.38, spd: 120, fire: 'aim1', fireP: 0.5 },
      { t: 80, wave: 10, sp: 'row', e: 'hwama', move: 'sway', xs: [0.25, 0.75], spd: 44, amp: 36, fire: 'fan3' },
      { t: 86, wave: 10, sp: 'line', e: 'crow', path: 'swoopL', n: 8, gap: 0.22, spd: 165 },
      { t: 98, boss: true },
    ],
  };
  const MID6 = {   // 앞 보스 둘의 그림자 (구미호·강철 불가사리 그림을 옅게): 체력 하나, 두 자리에서 번갈아 쏨
    name: '지나간 요괴의 그림자', spr: null, shadow: [1, 2], twin: 80, hp: 1050, r: 34, score: 13000, orb: 12, gauge: 25, leaveAfter: 42,
    patterns: [
      { name: '여우불 부채', dur: 4.0, list: [
        { at: 0.4, pat: 'fan', n: 7, spread: 16, spd: 95, kind: 'rice', col: 0 },
        { at: 1.4, pat: 'aim', n: 3, spread: 13, spd: 135, kind: 'rice', col: 0 },
      ] },
      { name: '쇳조각 고리', dur: 4.2, list: [
        { at: 0.4, pat: 'ring', n: 10, spd: 64, kind: 'big', col: 1, off: 0 },
        { at: 1.6, pat: 'aim', n: 3, spread: 13, spd: 135, kind: 'arrow', col: 0 },
      ] },
    ],
  };
  const BOSS6 = {
    key: 'yogoewang', name: '요괴왕', hp: 5500, r: 44, score: 150000,
    art: { src: 'assets/shoot/b_yogoewang.webp', size: 156, yOff: 4, halo: null },
    phases: [
      { until: 0.66, name: '탈 셋 · 지나간 요괴' },     // 깨진 탈마다 앞 보스 패턴 하나: 도깨비 부채 → 구미호 꼬리 → 불가사리 고리 (7초씩 돌아감)
      { until: 0.33, name: '탈 둘 · 깊은 그림자' },     // 장산범 울음 세 겹 → 두억시니 세로 번개 → 구미호 여우불 고리
      { until: 0.0,  name: '본모습 · 먹 번짐' },        // 화면 여기저기 먹 번짐 예고(0.7초) → 그 자리에서 탄이 터짐 + 느린 두 팔 소용돌이
    ],
    masks1: [[0, 0], [1, 0], [2, 0]], masks2: [[3, 2], [4, 0], [1, 2]], maskT: 7.0, maskPause: 0.8,   // [스테이지 번호(0부터), 그 보스의 단계]
    p3: { every: 0.8, warn: 0.7, blotN: 11, blotSpd: 86, minDist: 140, arms: 2, armEvery: 0.4, turn: 19, armSpd: 70 },
  };

  // ══ 스테이지 묶음 ═════════════════════════════════════════════
  // bg = 배경, mist/pine = 코드 시차 층, fav = 유리한 용(노트 9절)
  const STAGES = [
    Object.assign({ n: 1, short: '첫째 폭', bg: 'assets/shoot/bg_s1_bamboo.jpg', pine: false, fav: 'fire',   // 1폭 배경 = 대숲 마을(총괄 결정)
      mid: Object.assign({ spr: 'midboss' }, MIDBOSS),
      boss: Object.assign({ key: 'dokkaebi', art: { src: 'assets/shoot/b_dokkaebi.webp', size: 144, yOff: 6, halo: null } }, BOSS) }, STAGE1),
    Object.assign({ n: 2, short: '둘째 폭', bg: 'assets/shoot/bg_s2.jpg', pine: false, zakoHp: 1.9, fav: 'elec', favK: 1.35, mid: MID2, boss: BOSS2 }, STAGE2),
    Object.assign({ n: 3, short: '셋째 폭', bg: 'assets/shoot/bg_s3.jpg', pine: false, zakoHp: 1.3, fav: 'water', favK: 1.2, mid: MID3, boss: BOSS3 }, STAGE3),
    Object.assign({ n: 4, short: '넷째 폭', bg: 'assets/shoot/bg_s4.jpg', pine: true, zakoHp: 1.7, fav: 'fire', favK: 1.2, assist: { wind: 1.25 }, mid: MID4, boss: BOSS4 }, STAGE4),
    Object.assign({ n: 5, short: '다섯째 폭', bg: 'assets/shoot/bg_s5.jpg', pine: false, zakoHp: 2.3, fav: 'wind', favK: 1.45, assist: { fire: 1.4 }, mid: MID5, boss: BOSS5 }, STAGE5),
    Object.assign({ n: 6, short: '여섯째 폭', bg: 'assets/shoot/bg_s6.jpg', pine: false, zakoHp: 2.1, fav: 'dark', favK: 1.8, assist: { wind: 1.3, fire: 1.3 }, mid: MID6, boss: BOSS6 }, STAGE6),
  ];

  // 이어 하기로 2폭 이후부터 시작할 때: 기운 구슬 12개(공격 2단계)로 시작
  // 폭 늘이기·채우기 (스테이지 2~6, 1폭은 그대로): 6~8분 목표 + 뒤 폭일수록 화면이 붐비게
  //  addA/addB: 중간 보스·보스 앞에 앞쪽 물결 한 덩이(w0초부터)를 다시 넣어 그만큼 늘림
  //  fill: every초마다 메움 물결(목록을 돌아가며). 쏘는 적은 fireP 확률로만 쏨
  function pad(st, o) {
    for (const [k, add] of [['segA', o.addA], ['segB', o.addB]]) {
      const L = st[k], end = L.find(e => e.mid || e.boss), et = end.t, w0 = o.w0 || 14;
      const chunk = L.filter(e => !e.mid && !e.boss && e.t >= w0 && e.t < w0 + add).map(e => Object.assign({}, e, { t: et + (e.t - w0) }));
      end.t = et + add; L.push(...chunk);
      let i = 0; for (let t = o.fillFrom || 6; t < end.t - 6; t += o.every) { const f = o.fill[i++ % o.fill.length]; L.push(Object.assign({ t, wave: 0 }, f)); }
    }
  }
  const CR = (path) => ({ sp: 'line', e: 'crow', path, n: 7, gap: 0.22, spd: 165 });
  pad(STAGES[1], { addA: 40, addB: 24, every: 11, fillFrom: 9, fill: [CR('sL'), { sp: 'row', e: 'gseundae', move: 'blink', stopY: 0.3, xs: [0.3, 0.7], spd: 90, fire: 'blinkAim', fireP: 0.5 }, CR('sR')] });
  pad(STAGES[2], { addA: 40, addB: 24, every: 13, fillFrom: 8, fill: [{ sp: 'line', e: 'gangcheol', path: 'uL', n: 6, gap: 0.42, spd: 115, fire: 'aim1', fireP: 0.2 }, CR('swoopL'), { sp: 'row', e: 'crow', move: 'dive', xs: [0.15, 0.4, 0.6, 0.85], spd: 165 }, CR('swoopR')] });
  pad(STAGES[3], { addA: 40, addB: 24, every: 10, fillFrom: 6, fill: [CR('swoopL'), { sp: 'row', e: 'mangryang', move: 'appear', xs: [0.2, 0.5, 0.8], y: 0.24, spd: 30, amp: 18, fire: 'aim1', fireP: 0.4 }, CR('swoopR'), { sp: 'row', e: 'crow', move: 'dive', xs: [0.1, 0.3, 0.5, 0.7, 0.9], spd: 170 }] });
  pad(STAGES[4], { addA: 40, addB: 24, every: 11, fillFrom: 7, fill: [CR('uL'), { sp: 'row', e: 'gseundae', move: 'blink', stopY: 0.28, xs: [0.25, 0.5, 0.75], spd: 90, fire: 'blinkAim', fireP: 0.4 }, CR('sR'), { sp: 'row', e: 'mulgwisin', move: 'sway', xs: [0.2, 0.5, 0.8], spd: 40, amp: 24, fire: 'aim1', fireP: 0.4 }] });
  pad(STAGES[5], { addA: 44, addB: 26, every: 5, fillFrom: 5, fill: [   // 마지막 폭: 가장 붐비게(쏘는 적은 드물게, 몸으로 막는 떼가 많음)
    { sp: 'line', e: 'soldier', path: 'swoopL', n: 8, gap: 0.32, spd: 120, fire: 'aim1', fireP: 0.2 }, CR('sR'), { sp: 'row', e: 'talisman', move: 'sway', xs: [0.15, 0.5, 0.85], spd: 36, amp: 24, fire: 'fan3', fireP: 0.3 },
    { sp: 'line', e: 'soldier', path: 'swoopR', n: 8, gap: 0.32, spd: 120, fire: 'aim1', fireP: 0.2 }, CR('sL'), { sp: 'row', e: 'crow', move: 'dive', xs: [0.1, 0.3, 0.5, 0.7, 0.9], spd: 170 },
    { sp: 'line', e: 'gangcheol', path: 'uL', n: 5, gap: 0.45, spd: 110 }, CR('swoopL'), { sp: 'row', e: 'mangryang', move: 'appear', xs: [0.25, 0.75], y: 0.22, spd: 30, amp: 18, fire: 'aim1', fireP: 0.3 }, CR('swoopR')] });
  for (const st of STAGES) for (const k of ['segA', 'segB']) st[k] = st[k].map((e, i) => [e, i]).sort((x, y) => x[0].t - y[0].t || x[1] - y[1]).map(x => x[0]);   // 시간 순(같은 시간이면 적힌 순)
  const CONTINUE = { orbs: 12 };
  // 합본용 초안 (골드경제_개편안 C절). opts.gold 가 있을 때만 쓰임. 단독 실행(shoot.html)에서는 꺼져 있음
  //  강화: 용마다 3갈래. 값 = 단마다. 공격은 내 탄 피해(필살기 제외), 게이지는 차는 속도, 목숨은 시작·최대 목숨
  const UPGRADE = {
    atk:   { name: '공격',  per: 0.04, max: 5, cost: [400, 1000, 3050, 7900, 17600], unit: '%' },   // 최대 +20%, 합 29,950 (v38 6,000)
    gauge: { name: '필살',  per: 0.06, max: 3, cost: [500, 2250, 9750], unit: '%' },               // 최대 +18%, 합 12,500 (v38 2,500)
    orb:   { name: '기운',  per: 6,    max: 1, cost: [2500], unit: '' },                            // 시작 구슬 +6 (탄 단계가 빨리 오름), 합 2,500 (v38 500)
  };   // v39 업전 경제: 곡선 ×5 — 용 하나 합 44,950 · 여섯 마리 269,700 (v38 9,000 · 54,000). 효과는 그대로
  
  // 첫 초안(C절: 공격 +6%·필살 +8%·목숨 +1, 별 +5%)은 최대 강화 때 둔한 봇 깬 비율이 0.4 → 0.8(별까지 0.9)로 너무 올라 줄임(구현노트 9-2)
  //  벌이: 폭 첫 깸(한 번만) / 다시 깸 = 그 폭 점수 ÷ 100 (상한) / 진 판 = 그 폭 점수 ÷ 200 (상한)
  const GOLDR = { first: [400, 500, 600, 700, 800, 1000], replayDiv: 100, replayMax: 800, failDiv: 200, failMax: 300 };   // v21 a2: 2부만 돌려도 1부의 0.6~1.0배 (전 replayMax 300·failMax 120)
  //  별(1부에서 같은 용을 또 얻은 수): 별 하나마다 내 탄 피해 +3%, 별 5개(+12%)에서 멈춤 (기획 G-3의 +5%는 너무 셈 → 9-2)
  const STAR = { per: 0.03, cap: 5 };
  return { W, H, DRAGONS, ART, PLAYER, BULLET, ENEMIES, PATHS, FIRE, STAGE1, MIDBOSS, BOSS, STAGES, CONTINUE, UPGRADE, GOLDR, STAR,
    SAVE_KEY: 'dragon_road_shoot_proto_v1' };   // 저장 키는 시제품과 같게 둠(이어 하기 정보만 추가)
})();
