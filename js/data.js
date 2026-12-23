/* 용이 되는 길 — 게임 데이터 (이무기 성장, 스킬, 몬스터, 난이도, 행운, 기운·여의주·용, 영구 성장, 임무)
   숫자와 목록은 이 파일에서만 고친다. 게임 코드는 game.js 에 있다. */
window.DATA = (() => {
  // ---------- 성장 단계 ----------
  // year: 이 연수에 성장, S: 세계 속 크기 배율, zoom: 카메라 배율(작을수록 멀리 봄). 성장은 레벨이 아니라 연수(1초 = 1년 + 행운)로 정해진다
  // 그림은 임시: 0단계는 d_baby, 1~4단계는 주 속성의 d_<속성>_<단계> (④ 그래픽 단계에서 이무기 그림으로 바꾼다)
  const STAGES = [
    { year: 0,   S: 1.0, zoom: 1.00, hp: 100, dmg: 1.0, name: '새끼 뱀' },
    { year: 100, S: 1.7, zoom: 0.74, hp: 150, dmg: 1.6, name: '구렁이' },
    { year: 300, S: 2.9, zoom: 0.52, hp: 230, dmg: 2.7, name: '이무기' },
    { year: 550, S: 4.8, zoom: 0.36, hp: 340, dmg: 4.6, name: '뿔 난 이무기' },
    { year: 800, S: 8.0, zoom: 0.25, hp: 500, dmg: 8.0, name: '비늘 돋은 이무기' },
  ];
  const WIN_YEAR = 1000, WIN_NAME = '천년 묵은 이무기';
  const MAIN_BONUS = 1.2;   // 주 속성(가장 많이 키운 속성) 기술 피해 배율
  const ELEMENTS = {
    fire:  { name: '불꽃', color: '#ff7a3c' },
    water: { name: '물',   color: '#4db5ff' },
    elec:  { name: '번개', color: '#ffd93b' },
    wind:  { name: '바람', color: '#5fd3b0' },
    dark:  { name: '검은', color: '#8a5cc8' },   // 검은 기운: 카드가 없다. 강적·보스·그믐밤에서만
    none:  { name: '무속성', color: '#d8cdbd' },
  };
  // v17의 진화 형태 7종(FORMS)과 형태 조건(SKY_NEED·DUAL_MIN·DUAL_RATIO)은 이무기 개편에서 삭제. 판 안에서는 용이 되지 않고, 용은 여의주로 얻는다 (DRAGONS)

  // ---------- 스킬 카드 ----------
  // el: 속성, icon: [아이콘 묶음 번호(0/1), 칸], unlock: 임무로 해금되는 카드, req: 등장 조건(속성 합계 레벨)
  // v67 1부: 화염 숨결(한 가닥)과 세 탄의 역할. 배열 = 1~6단계. 거리·폭·반경은 '범위' 강화(AR)가 곱해짐.  ?fire66 · ?shot66 = v66 값(03_enemy_skill_growth.js 안)
  const P67 = {
    breath: { len: [172, 206, 206, 206, 246, 246], w: [44, 48, 48, 48, 60, 60], w0: 22, dmg: [7, 7, 11, 11, 11, 18],
      desc: ['바라보는 쪽으로 굵은 불줄기를 곧게 내뿜는다. 줄기 안의 적을 모두 태운다', '더 멀리, 더 굵게', '피해 증가', '더 자주 내뿜는다', '더 멀리, 더 굵게', '피해 크게 증가'] },
    bigi: { len: 1.2, w0: 0.07, w1: 0.2 },   // 2부 비기 '화룡의 숨'도 한 줄기: 길이·입 쪽 반폭·끝 반폭 = 옛 길이(sk2.bf.len) × 값. 한 대 피해·간격은 sk2.bf 그대로.  ?bigi66 = 부채꼴 세 줄기
    trinity: { riddle: '「속성을 품은 두 기술이 끝에 이르면, 세 기운이 화답한다」', near: '속성 기술 하나가 끝에 이르렀다. 하나 더…',
      rumor: '「이빨과 꼬리만 단련한 뱀에겐 아무 소식이 없었대. 속성 기술을 두 가지 익힌 뱀은… 세 기운이 먼저 알아보더래.」', cond: '한 판에 속성 기술(불·물·번개·바람) 각성 둘', seal: '속성 기술 둘 각성 · 숨은 비법' },
    fireball: { cd: 0.95, n: [1, 1, 1, 1, 2, 2], dmg: [17, 24, 28, 33, 33, 46], R: [38, 38, 50, 50, 50, 60], blast: 0.6,
      desc: ['맞으면 터져 둘레까지 태우는 불덩이를 쏜다 · 관통 없음', '피해 증가', '더 크게 터진다', '피해 증가', '불덩이 +1', '더 크게 터지고 피해 크게 증가'] },
    waterbolt: { cd: 0.95, n: [1, 1, 2, 2, 2, 3], dmg: [18, 21, 23, 25, 28, 36], pierce: [4, 6, 6, 6, 9, 9],
      desc: ['적 5마리를 꿰뚫는 물방울을 쏜다. 맞은 적은 느려진다', '적을 2마리 더 꿰뚫는다', '물방울 +1', '피해 증가', '적을 3마리 더 꿰뚫는다', '물방울 +1, 피해 증가'] },
    blade: { cd: [0.7, 0.7, 0.52, 0.52, 0.37, 0.37], dmg: [24, 31, 34, 42, 44, 70],
      desc: ['한 마리를 세게 베는 바람 칼날을 빠르게 날린다 · 관통 없음', '피해 증가', '더 빨리 날린다', '피해 증가', '훨씬 빨리 날린다', '피해 크게 증가'] },
  };
  const SKILLS = {
    claw:      { el: 'none',  icon: [4, 0],  name: '물기',        max: 6, kind: 'w', desc: ['머리를 뻗어 앞쪽 적을 문다', '피해 증가', '범위 증가', '더 빨리 문다', '피해 증가', '같은 쪽을 두 번 문다'] },   // v27: 발톱 → 물기 (기술 id 는 그대로 — 옛 저장 호환)
    tail:      { el: 'none',  icon: [4, 2],  name: '꼬리 후려치기', max: 6, kind: 'w', desc: ['꼬리로 주위를 후려쳐 적을 밀어낸다', '피해 증가', '범위 증가', '더 자주 휩쓴다', '피해 증가', '범위와 피해 크게 증가'] },
    gust:      { el: 'wind',  icon: [0, 6],  name: '돌풍',        max: 6, kind: 'w', desc: ['적을 꿰뚫고 지나가는 회오리', '피해 증가', '크기 증가', '회오리 +1', '피해 증가', '더 오래 남는다'] },
    fireball:  { el: 'fire',  icon: [0, 0],  name: '불씨탄',      max: 6, kind: 'w', desc: ['바라보는 쪽으로 불덩이를 쏜다. 맞은 적은 불탄다', '피해 증가', '불덩이 +1', '적을 1마리 더 관통', '불덩이 +1', '피해 크게 증가, 관통 +1'] },
    breath:    { el: 'fire',  icon: [4, 3],  name: '화염 숨결',   max: 6, kind: 'w', desc: ['바라보는 쪽으로 불을 내뿜는다', '범위 증가', '피해 증가', '더 자주 내뿜는다', '범위 증가', '피해 크게 증가'] },
    orbit:     { el: 'fire',  icon: [0, 3],  name: '불꽃 고리',   max: 6, kind: 'w', desc: ['불꽃이 주위를 돈다', '불꽃 +1', '피해 증가', '불꽃 +1', '더 빨리 돈다', '불꽃 +1, 피해 증가'] },
    meteor:    { el: 'fire',  icon: [0, 4],  name: '유성',        max: 6, kind: 'w', unlock: 'meteor', desc: ['하늘에서 유성이 떨어진다', '유성 +1', '폭발 범위 증가', '피해 증가', '유성 +1', '피해 크게 증가'] },
    waterbolt: { el: 'water', icon: [1, 0],  name: '물방울탄',    max: 6, kind: 'w', desc: ['적을 꿰뚫는 물방울을 쏜다. 맞은 적은 느려진다', '피해 증가', '물방울 +1', '더 자주 쏜다', '물방울 +1', '피해 크게 증가'] },
    wave:      { el: 'water', icon: [1, 1],  name: '파도',        max: 6, kind: 'w', desc: ['퍼져 나가는 파도가 적을 밀어낸다', '피해 증가', '더 멀리 퍼진다', '더 자주 친다', '피해 증가', '파도가 두 번 친다'] },
    whirlpool: { el: 'water', icon: [1, 2],  name: '소용돌이',    max: 6, kind: 'w', unlock: 'whirlpool', desc: ['적을 끌어당기는 소용돌이를 만든다', '피해 증가', '크기 증가', '소용돌이 +1', '더 오래 남는다', '피해 크게 증가'] },
    bubble:    { el: 'water', icon: [1, 3],  name: '물방울 방패', max: 5, kind: 'w', unlock: 'bubble', desc: ['일정 시간마다 공격을 한 번 막는 방패가 생긴다', '더 빨리 다시 생긴다', '터질 때 주위에 큰 피해', '더 빨리 다시 생긴다', '방패가 두 겹이 된다'] },
    lightning: { el: 'elec',  icon: [0, 5],  name: '번개',        max: 6, kind: 'w', desc: ['무작위 적에게 번개가 친다', '번개 +1', '피해 증가', '번개 +1', '더 자주 친다', '번개 +2'] },
    chain:     { el: 'elec',  icon: [1, 4],  name: '연쇄 번개',   max: 6, kind: 'w', desc: ['가까운 적부터 옆의 적으로 튀는 번개', '튀는 횟수 +2', '피해 증가', '튀는 횟수 +2', '더 자주 쏜다', '피해 크게 증가'] },
    field:     { el: 'elec',  icon: [1, 5],  name: '전기장',      max: 6, kind: 'w', desc: ['주위의 적에게 계속 전기 피해를 준다', '범위 증가', '피해 증가', '범위 증가', '피해 증가', '가끔 적을 마비시킨다'] },
    ball:      { el: 'elec',  icon: [1, 6],  name: '번개 구슬',   max: 6, kind: 'w', unlock: 'ball', desc: ['천천히 날아가며 주위를 지지는 구슬', '피해 증가', '구슬 +1', '더 오래 남는다', '피해 증가', '구슬 +1'] },
    plasma:    { el: 'fire',  el2: 'elec',  icon: [4, 7], name: '불벼락', max: 5, kind: 'w', req: { fire: 3, elec: 3 }, desc: ['[불꽃+번개] 적 무리 한가운데서 큰 폭발이 일어난다', '폭발 +1', '피해 증가', '범위 증가', '피해 크게 증가'] },
    storm:     { el: 'water', el2: 'elec',  icon: [1, 7], name: '폭풍우',       max: 5, kind: 'w', req: { water: 3, elec: 3 }, desc: ['[물+번개] 먹구름이 따라다니며 비와 번개를 내린다', '번개가 더 자주 친다', '범위 증가', '피해 증가', '먹구름 +1'] },
    blade:     { el: 'wind',  icon: [2, 0],  name: '바람 칼날',   max: 6, kind: 'w', desc: ['초승달 모양 바람 칼날 두 개를 날린다', '피해 증가', '칼날 +1', '적을 2마리 더 관통', '칼날 +1', '칼날 +1, 피해 크게 증가'] },
    cyclone:   { el: 'wind',  icon: [2, 1],  name: '회오리 소환', max: 6, kind: 'w', unlock: 'cyclone', desc: ['적을 빨아들이며 돌아다니는 회오리를 부른다', '피해 증가', '크기 증가', '회오리 +1', '더 오래 남는다', '피해 크게 증가'] },
    // ---------- 각성 기술: 기술을 최대 레벨로 올리고 짝이 되는 강화 카드를 가지고 있으면 나온다 ----------
    clawX:     { el: 'none',  icon: [4, 1],  name: '천년 독니',     max: 1, kind: 'w', base: 'claw',      with: 'power', desc: ['[각성] 네 방향을 차례로 문다. 피해 2배, 범위 증가'] },
    fireballX: { el: 'fire',  icon: [2, 3],  name: '태양 불꽃',     max: 1, kind: 'w', base: 'fireball',  with: 'area',  desc: ['[각성] 거대한 태양 불덩이 5개. 맞으면 크게 폭발한다'] },
    waterboltX:{ el: 'water', icon: [2, 4],  name: '해일창',        max: 1, kind: 'w', base: 'waterbolt', with: 'haste', desc: ['[각성] 다섯 갈래 물의 창이 모든 적을 꿰뚫는다'] },
    lightningX:{ el: 'elec',  icon: [2, 5],  name: '천둥 폭풍',     max: 1, kind: 'w', base: 'lightning', with: 'speed', desc: ['[각성] 황금 번개 기둥이 한 번에 8곳에 떨어진다'] },
    gustX:     { el: 'wind',  icon: [2, 6],  name: '대선풍',        max: 1, kind: 'w', base: 'gust',      with: 'regen', desc: ['[각성] 적을 빨아들이는 거대한 회오리 세 개'] },
    orbitX:    { el: 'fire',  icon: [2, 7],  name: '태양 고리',     max: 1, kind: 'w', base: 'orbit',     with: 'armor', desc: ['[각성] 작은 태양 여덟 개가 넓게 돌며 태운다'] },
    // ---------- v37 하늘 판 용 전용 카드: 하늘 판에서만, 그 용(sky)에게만 나옴. br = 기본 공격(숨결, 1단계를 들고 시작) · as = 그림·효과를 빌려 쓰는 1부 기술 · v = 하늘 판 변형 · ink = 아이콘을 먹색으로 ----------
    br_fire:  { el: 'fire',  icon: [4, 3], name: '불 숨결',   max: 6, kind: 'w', sky: 'fire',  br: 1, desc: ['기본 공격: 바라보는 쪽으로 불덩이 3갈래', '피해 +15%', '갈래 +1', '더 자주 쏜다', '피해 +15%', '맞은 적이 두 배로 불탄다'] },
    br_water: { el: 'water', icon: [1, 1], name: '물줄기',    max: 6, kind: 'w', sky: 'water', br: 1, desc: ['기본 공격: 적 6마리를 꿰뚫는 물줄기 2줄기', '피해 +15%', '관통 +3', '더 자주 쏜다', '피해 +15%', '맞은 적이 잠깐 얼어붙는다'] },
    br_elec:  { el: 'elec',  icon: [0, 5], name: '번개 숨',   max: 6, kind: 'w', sky: 'elec',  br: 1, desc: ['기본 공격: 번개 2갈래, 맞으면 옆 적에게 2번 튄다', '피해 +15%', '갈래 +1', '더 자주 쏜다', '피해 +15%', '튀는 횟수 +2'] },
    br_wind:  { el: 'wind',  icon: [2, 0], name: '바람 숨결', max: 6, kind: 'w', sky: 'wind',  br: 1, desc: ['기본 공격: 모두 꿰뚫는 바람 칼날 2갈래', '피해 +15%', '갈래 +1', '더 자주 쏜다', '피해 +15%', '칼날 크기 +40%'] },
    br_dark:  { el: 'none',  icon: [1, 6], name: '먹 구슬',   max: 6, kind: 'w', sky: 'dark',  br: 1, ink: 1, desc: ['기본 공격: 적을 찾아가는 먹 구슬 2갈래', '피해 +15%', '구슬 +1', '더 자주 쏜다', '피해 +15%', '구슬 +1, 더 잘 찾아간다'] },
    br_blue:  { el: 'water', icon: [1, 7], name: '오색 숨',   max: 6, kind: 'w', sky: 'blue',  br: 1, desc: ['기본 공격: 오색 숨 5갈래', '피해 +15%', '갈래 +1', '더 자주 쏜다', '피해 +15%', '갈래 +2'] },
    sf_a: { el: 'fire',  icon: [0, 0], name: '화룡 불씨탄',   max: 6, kind: 'w', sky: 'fire',  as: 'fireball',  desc: ['바라보는 쪽으로 큰 불덩이를 쏜다. 맞은 적은 불탄다', '피해 증가', '불덩이 +1', '적을 1마리 더 관통', '불덩이 +1', '피해 크게 증가, 관통 +1'] },
    sf_b: { el: 'fire',  icon: [0, 3], name: '화룡 불꽃 고리', max: 6, kind: 'w', sky: 'fire',  as: 'orbit',     desc: ['불꽃이 몸 주위를 돈다', '불꽃 +1', '피해 증가', '불꽃 +1', '더 빨리 돈다', '불꽃 +1, 피해 증가'] },
    sw_a: { el: 'water', icon: [1, 0], name: '물방울 창',     max: 6, kind: 'w', sky: 'water', as: 'waterbolt', desc: ['바라보는 쪽 부채꼴로 물방울을 쏜다. 맞은 적은 느려진다', '피해 증가', '물방울 +1', '더 자주 쏜다', '물방울 +1', '피해 크게 증가'] },
    sw_b: { el: 'water', icon: [1, 2], name: '용소 소용돌이', max: 6, kind: 'w', sky: 'water', as: 'whirlpool', desc: ['적 무리에 소용돌이가 생겨 끌어당긴다', '피해 증가', '크기 증가', '소용돌이 +1', '더 오래 남는다', '피해 크게 증가'] },
    se_a: { el: 'elec',  icon: [1, 4], name: '뇌룡 연쇄 번개', max: 6, kind: 'w', sky: 'elec',  as: 'chain', v: 'cone', desc: ['바라보는 쪽 가장 가까운 적부터 옆 적으로 튀는 번개', '튀는 횟수 +2', '피해 증가', '튀는 횟수 +2', '더 자주 쏜다', '피해 크게 증가'] },
    se_b: { el: 'elec',  icon: [1, 5], name: '뇌운 전기장',   max: 6, kind: 'w', sky: 'elec',  as: 'field',     desc: ['몸 주위의 적에게 계속 전기 피해를 준다', '범위 증가', '피해 증가', '범위 증가', '피해 증가', '가끔 적을 마비시킨다'] },
    sn_a: { el: 'wind',  icon: [0, 6], name: '풍룡 돌풍',     max: 6, kind: 'w', sky: 'wind',  as: 'gust', v: 'fwd', desc: ['바라보는 쪽으로 적을 꿰뚫고 가는 회오리', '피해 증가', '크기 증가', '회오리 +1', '피해 증가', '더 오래 남는다'] },
    sn_b: { el: 'wind',  icon: [2, 1], name: '회오리 소환',   max: 6, kind: 'w', sky: 'wind',  as: 'cyclone',   desc: ['적을 찾아다니며 빨아들이는 회오리를 부른다', '피해 증가', '크기 증가', '회오리 +1', '더 오래 남는다', '피해 크게 증가'] },
    sd_a: { el: 'wind',  icon: [2, 0], name: '먹 칼날',       max: 6, kind: 'w', sky: 'dark',  as: 'blade', v: 'ink', ink: 1, desc: ['바라보는 쪽으로 초승달 먹 칼날 두 개. 맞은 적은 느려진다', '피해 증가', '칼날 +1', '적을 2마리 더 관통', '칼날 +1', '칼날 +1, 피해 크게 증가'] },
    sd_b: { el: 'water', icon: [1, 2], name: '먹 늪',         max: 6, kind: 'w', sky: 'dark',  as: 'whirlpool', v: 'ink', ink: 1, desc: ['적 무리에 먹 늪이 생겨 끌어당기고 느리게 한다', '피해 증가', '크기 증가', '늪 +1', '더 오래 · 더 느리게', '피해 크게 증가'] },
    sb_a: { el: 'water', icon: [2, 9], name: '용신의 포효',   max: 6, kind: 'w', sky: 'blue',  as: 'wave', v: 'roar', desc: ['바라보는 쪽 부채꼴로 오색 충격파가 퍼져 적을 밀어낸다', '피해 증가', '더 멀리 퍼진다', '더 자주 친다', '피해 증가', '두 번 친다'] },
    sb_b: { el: 'elec',  icon: [2, 8], name: '천뢰 강림',     max: 6, kind: 'w', sky: 'blue',  as: 'lightning', v: 'rb', desc: ['주위 적에게 오색 벼락이 내리친다', '벼락 +1', '피해 증가', '벼락 +1', '더 자주 친다', '벼락 +2'] },
    // v17의 천룡 전용 카드(천뢰 강림·용신의 포효)는 1부에서 삭제. 2부 청룡 능력 소재로 넘긴다 (아이콘 칸 [2,8], [2,9])
    maxhp:  { el: 'none', icon: [0, 8],  name: '강한 심장',       max: 5, kind: 'p', desc: ['최대 체력 +20%'] },
    speed:  { el: 'none', icon: [4, 4],  name: '날랜 몸놀림',     max: 5, kind: 'p', desc: ['이동 속도 +8%'] },
    magnet: { el: 'none', icon: [0, 10], name: '기운 끌기',       max: 5, kind: 'p', desc: ['기운 조각을 끌어당기는 범위 +30%'] },
    haste:  { el: 'none', icon: [4, 5], name: '빠른 호흡',       max: 5, kind: 'p', desc: ['기술 대기 시간 -7%'] },
    power:  { el: 'none', icon: [0, 12], name: '날카로운 이빨',   max: 5, kind: 'p', desc: ['모든 피해 +10%'] },
    area:   { el: 'none', icon: [0, 13], name: '거대한 기운',     max: 5, kind: 'p', desc: ['공격 범위 +10%'] },
    regen:  { el: 'none', icon: [0, 14], name: '생명의 잎',       max: 5, kind: 'p', desc: ['1초마다 최대 체력의 0.2% 회복'] },
    armor:  { el: 'none', icon: [0, 15], name: '단단한 비늘',     max: 5, kind: 'p', desc: ['받는 피해 -6%'] },
    // v37(06c) 용 전용 강화 카드: 하늘 판에서만(sky '*' = 모든 용), 최대 15단계. it = 아이템 시트 칸, flt = 아이콘 색 바꿈
    elem:   { el: 'none', it: 2, name: '용의 속성',   max: 5, kind: 'p', sky: '*', desc: ['용의 공격 피해 +8%'] },
    orbres: { el: 'none', it: 11, name: '여의주 공명', max: 5, kind: 'p', sky: '*', desc: ['필살 게이지가 6% 더 빨리 참'] },
    surge:  { el: 'none', icon: [0, 10], flt: 'hue-rotate(150deg) saturate(1.6)', name: '기운 폭주', max: 5, kind: 'p', sky: '*', desc: ['줍기 범위 +20%'] },
  };
  // v40 W: 1부 파도·꼬리 후려치기 밀어내기 — on = 새 값, old = v39 값(하늘 판은 old)
  // kb = 밀어내는 힘(×S, 물기 160·유성 260), cd1/cd4 = 대기 시간(1~3레벨 / 4레벨부터), dmgK = 피해 배율, slw = 파도에 맞은 적 느려짐(초, 없으면 물 기본 2.2)
  // 측정(02_보고서_W): 파도 620 이면 2단계부터 화면 거의 전체(반지름 = 화면 짧은 쪽 절반의 78~96%)를 2.6초마다 밀어 4~10분 동안 한 대도 안 맞음
  const PUSH1 = { on: { wave: { kb: 20, cd1: 3.4, cd4: 2.6, dmgK: 1, slw: 1.2 }, tail: { kb: 200 } }, old: { wave: { kb: 620, cd1: 3.4, cd4: 2.6, dmgK: 1 }, tail: { kb: 520 } } };
  const MAX_WEAPONS = 5, MAX_PASSIVES = 5;   // 뱀서처럼: 공격 카드 5장, 강화 카드 5장까지

  // ---------- 몬스터 ----------
  // sheet: 그림 묶음(e1/e2/e3/b1/b2), i: 칸, tier: 등장 단계, size: 세계 속 크기, hp/spd/dmg/xp: 단계 배율을 곱하기 전의 기본값
  const TIER = [ // 단계별 배율
    { hp: 1,   dmg: 1.0, spd: 1.0, xp: 1 },
    { hp: 3.6, dmg: 1.7, spd: 1.55, xp: 2.6 },
    { hp: 13,  dmg: 2.8, spd: 2.3, xp: 6.5 },
    { hp: 46,  dmg: 4.4, spd: 3.4, xp: 15 },
    { hp: 160, dmg: 6.8, spd: 5.0, xp: 34 },
  ];
  const ENEMIES = {
    ant:         { sheet: 'e2', i: 0, tier: 0, size: 30,  hp: 7,  spd: 52, dmg: 5,  xp: 1, name: '좁쌀 잡귀' },
    ladybug:     { spr: 'dalgyal', sheet: 'e2', i: 1, tier: 0, size: 34,  hp: 13, spd: 42, dmg: 6,  xp: 1, name: '달걀귀신' },
    caterpillar: { sheet: 'e2', i: 2, tier: 0, size: 40,  hp: 20, spd: 30, dmg: 7,  xp: 2, name: '헌 짚신 도깨비' },
    wasp:        { spr: 'dokkaebibul', sheet: 'e2', i: 3, tier: 0, size: 34,  hp: 6,  spd: 96, dmg: 5,  xp: 1, fly: true, name: '도깨비불' },
    snail:       { sheet: 'e2', i: 4, tier: 0, size: 42,  hp: 34, spd: 20, dmg: 8,  xp: 3, name: '깨진 장독 귀신' },
    slime:       { sheet: 'e1', i: 0, tier: 0, size: 46,  hp: 11, spd: 46, dmg: 6,  xp: 1, name: '허깨비' },
    rabbit:      { sheet: 'e2', i: 7, tier: 1, size: 62,  hp: 6,  spd: 80, dmg: 5,  xp: 1, name: '야광귀' },
    snake:       { spr: 'changgwi', sheet: 'e2', i: 6, tier: 1, size: 72,  hp: 10, spd: 52, dmg: 7,  xp: 1, name: '창귀' },
    bat:         { sheet: 'e1', i: 1, tier: 1, size: 66,  hp: 6,  spd: 92, dmg: 5,  xp: 1, fly: true, name: '그슨새' },
    mushroom:    { sheet: 'e1', i: 2, tier: 1, size: 74,  hp: 15, spd: 40, dmg: 7,  xp: 2, name: '버섯 잡귀' },
    wolf:        { sheet: 'e1', i: 7, tier: 1, size: 112, hp: 14, spd: 86, dmg: 8,  xp: 2, name: '둔갑 살쾡이' },
    boar:        { sheet: 'e2', i: 5, tier: 1, size: 124, hp: 26, spd: 60, dmg: 9,  xp: 3, name: '홀린 멧돼지' },
    goblin:      { sheet: 'e1', i: 3, tier: 2, size: 112, hp: 8,  spd: 66, dmg: 6,  xp: 1, name: '외다리 도깨비' },
    skeleton:    { sheet: 'e1', i: 4, tier: 2, size: 130, hp: 13, spd: 54, dmg: 7,  xp: 2, name: '몽달귀신' },
    spider:      { sheet: 'e3', i: 2, tier: 2, size: 176, hp: 11, spd: 84, dmg: 7,  xp: 2, name: '그림자 거미' },
    bear:        { sheet: 'e3', i: 3, tier: 2, size: 206, hp: 24, spd: 56, dmg: 9,  xp: 3, name: '어둑시니' },
    ogre:        { sheet: 'e3', i: 0, tier: 2, size: 246, hp: 34, spd: 40, dmg: 11, xp: 4, name: '씨름 도깨비 장사' },
    treant:      { sheet: 'e3', i: 1, tier: 2, size: 290, hp: 46, spd: 28, dmg: 12, xp: 5, name: '고목 귀신' },
    knight:      { sheet: 'e1', i: 5, tier: 3, size: 150, hp: 9,  spd: 58, dmg: 6,  xp: 1, name: '허수아비 귀신' },
    archer:      { sheet: 'e3', i: 4, tier: 3, size: 140, hp: 6,  spd: 50, dmg: 6,  xp: 1, ranged: { cd: 3.2, spd: 150, range: 420 }, name: '방망이 도깨비' },
    mage:        { sheet: 'e1', i: 6, tier: 3, size: 150, hp: 7,  spd: 46, dmg: 7,  xp: 2, ranged: { cd: 3.6, spd: 130, range: 440 }, name: '세꼬리 여우' },
    ballista:    { sheet: 'e3', i: 5, tier: 3, size: 270, hp: 30, spd: 22, dmg: 12, xp: 5, ranged: { cd: 4.2, spd: 230, range: 620 }, name: '무쇠솥 귀신' },
    titan:       { sheet: 'e3', i: 6, tier: 4, size: 620, hp: 26, spd: 34, dmg: 10, xp: 3, name: '돌거인' },
    hydra:       { sheet: 'e3', i: 7, tier: 4, size: 570, hp: 20, spd: 44, dmg: 9,  xp: 3, ranged: { cd: 3.8, spd: 150, range: 520 }, name: '이매' },
    wyvernE:     { spr: 'B_wyvern', sheet: 'b1', i: 2, tier: 4, size: 520, hp: 14, spd: 70, dmg: 8,  xp: 2, fly: true, name: '부엉 귀신' },
    wyrmE:       { spr: 'B_wyrm', sheet: 'b2', i: 2, tier: 4, size: 560, hp: 18, spd: 60, dmg: 9,  xp: 3, fly: true, ranged: { cd: 4.4, spd: 170, range: 560 }, name: '귀왕의 그림자' },
  };
  // 보스: 단계마다 하나. pattern: slam(내려찍기) / dash(돌진) / shots(구슬 뿌리기)
  const BOSSES = [
    { key: 'beetle', sheet: 'b2', i: 0, tier: 0, size: 150,  hp: 420, spd: 38, dmg: 14, pattern: 'dash',  name: '왕지네' },
    { key: 'boar',   sheet: 'b2', i: 1, tier: 1, size: 300,  hp: 300, spd: 44, dmg: 15, pattern: 'dash',  name: '창귀 업은 늙은 범' },
    { key: 'golem',  sheet: 'b1', i: 0, tier: 2, size: 540,  hp: 270, spd: 30, dmg: 16, pattern: 'slam',  name: '맷돌 장군 도깨비' },
    { key: 'knight', sheet: 'b1', i: 1, tier: 3, size: 560,  hp: 250, spd: 42, dmg: 16, pattern: 'dash',  name: '다섯꼬리 여우' },
    { key: 'wyvern', sheet: 'b1', i: 2, tier: 4, size: 1000, hp: 230, spd: 50, dmg: 16, pattern: 'shots', fly: true, name: '부엉 귀신 왕' },
    { key: 'wyrm',   sheet: 'b2', i: 2, tier: 4, size: 1100, hp: 260, spd: 46, dmg: 17, pattern: 'shots', fly: true, name: '냉기 구름 귀왕' },
  ];
  const BOSS_EVERY = 100;     // 보스가 나오는 간격(초)
  // 난이도: '실제로 흐른 초(t)'에 따라 수와 체력이 는다 (연수가 아님 — 행운으로 연수를 건너뛰면 버틸 시간이 줄어든다).
  // 10분 뒤에는 '벽': 실력만으로 1000초(1000년)를 버틸 수 없게 가파르게 오른다.
  const DIFFICULTY = {
    hp: (t) => 1.4 + t / 60 * 0.36 + Math.max(0, t - 180) / 60 * 0.52 + Math.max(0, t - 360) / 60 * 2.4 + Math.max(0, t - 480) / 60 * 5 + Math.max(0, t - 740) / 60 * 60,
    dmg: (t) => 1.6 + t / 60 * 0.07 + Math.max(0, t - 240) / 60 * 0.2 + Math.max(0, t - 420) / 60 * 0.6 + Math.max(0, t - 540) / 60 * 1.5 + Math.max(0, t - 740) / 60 * 10,
    spawnInterval: (t) => Math.max(0.07, 0.55 - t / 60 * 0.07),
    batch: (t) => 1 + Math.floor(t / 70) + (t > 420 ? Math.floor((t - 420) / 35) : 0) + (t > 540 ? Math.floor((t - 540) / 20) : 0),
    cap: (t) => Math.min(340, 90 + t / 60 * 45),   // 340은 휴대폰 성능 때문에 올리지 않는다
    spd: (t) => 1 + Math.max(0, t - 480) / 60 * 0.06 + Math.max(0, t - 600) / 60 * 0.12 + Math.max(0, t - 740) / 60 * 1.5,
    wallT: 740, wallSwarm: 22,   // 벽: 이 실제 초가 지나면 포위 습격이 wallSwarm초마다 (보스가 있어도)
    newMixDelay: 4, newMixTime: 30, newMixMax: 1,   // 성장한 뒤 새 몬스터 비중이 서서히 늘어난다
  };
  const ELITE_EVERY = 40;   // 강적 간격(초). 천도복숭아 계산의 기준

  // ---------- 지형 꾸밈 ----------
  // tier: 어느 단계의 세계에 속하는지, sheet: 그림 묶음(items/decoA/decoB)
  const DECOR = [
    // pass = 지나갈 수 있는 낮은 장식 4종 크기, solid = 길을 막는 큰 구조물 4종 크기, solidP = 구조물 비율
    // v19 수묵: ink0 = 물가(F8), ink1 = 범의 숲(F1). inkS/inkP = 구조물/낮은 장식의 평균 크기(적의 약 4배). pass/solid 는 칸별 그림 비율
    // 2 산골 마을 ink2, 3 여우 고개 ink3, 4 구름 위 ink4 (그림 세션 묶음 3~5). 크기 값은 1단계와 같게 둠(사본과 같음). 옛 수채화 deco2~4 는 파일만 남겨 둠
    { tier: 0, cell: 150, p: 0.6,  sheet: 'ink0', inkS: 150, inkP: 70, solidP: 0.3,  pass: [46, 42, 36, 48],     solid: [58, 64, 62, 84] },
    { tier: 1, cell: 250, p: 0.52, sheet: 'ink1', inkS: 190, inkP: 80, solidP: 0.5,  pass: [130, 120, 110, 120], solid: [270, 250, 170, 200] },
    { tier: 2, cell: 250, p: 0.5,  sheet: 'ink2', inkS: 190, inkP: 80, solidP: 0.42, pass: [130, 120, 110, 120], solid: [270, 250, 170, 200] },
    { tier: 3, cell: 250, p: 0.5,  sheet: 'ink3', inkS: 190, inkP: 80, solidP: 0.42, pass: [130, 120, 110, 120], solid: [270, 250, 170, 200] },
    { tier: 4, cell: 250, p: 0.55, sheet: 'ink4', inkS: 190, inkP: 80, solidP: 0.45, pass: [130, 120, 110, 120], solid: [270, 250, 170, 200] },
  ];

  // ---------- 영구 성장 ----------
  // v39 업전 경제(안 B): costs = 단별 값(앞 단은 v38과 같고 뒤로 갈수록 가파름, 6종 합 177,995 = v38 17,811의 약 ×10). 효과는 그대로
  //  cost·grow = v38 값 공식(cost × grow^단) — costs 표가 없을 때만 씀
  const META_UPGRADES = {
    vit:    { name: '질긴 비늘',   icon: [1, 12],  max: 10, cost: 40, grow: 1.5, desc: '최대 체력 +6%', costs: [40, 70, 150, 330, 720, 1550, 3100, 6100, 11600, 21700] },
    fang:   { name: '타고난 이빨', icon: [0, 12], max: 10, cost: 50, grow: 1.5, desc: '모든 피해 +5%', costs: [50, 85, 180, 410, 910, 1900, 3900, 7600, 14500, 27100] },
    wing:   { name: '날랜 몸', icon: [0, 9],  max: 5,  cost: 60, grow: 1.7, desc: '이동 속도 +3%', costs: [60, 190, 790, 2650, 7600] },
    wisdom: { name: '옛 이무기의 지혜', icon: [1, 11], max: 8,  cost: 60, grow: 1.6, desc: '경험치 +5%', costs: [60, 120, 320, 840, 2100, 4850, 10800, 22900] },
    greed:  { name: '황금 눈',     icon: [1, 10], max: 5,  cost: 70, grow: 1.7, desc: '받는 엽전 +12%', costs: [70, 220, 920, 3100, 8900] },
    reroll: { name: '운명 다시 보기', icon: [1, 13], max: 3, cost: 120, grow: 2.2, desc: '한 판에 카드 다시 뽑기 +1번', costs: [120, 1150, 8400] },
  };
  // 임무: stat = 누적 기록 이름, goal = 목표, gold = 보상, unlock = 해금되는 카드
  const MISSIONS = [
    { id: 'm_first',  name: '첫 허물벗기',   desc: '처음으로 성장하기 (100년)',     stat: 'maxStage', goal: 1, gold: 50 },
    { id: 'm_gust',   name: '바람을 타는 법', desc: '잡귀 300마리 물리치기',         stat: 'kills', goal: 300, gold: 40, unlock: 'cyclone' },
    { id: 'm_meteor', name: '별을 부르는 불꽃', desc: '불꽃 기술로 잡귀 400마리 물리치기', stat: 'kills_fire', goal: 400, gold: 60, unlock: 'meteor' },
    { id: 'm_whirl',  name: '깊은 물의 소리', desc: '물 기술로 잡귀 400마리 물리치기',     stat: 'kills_water', goal: 400, gold: 60, unlock: 'whirlpool' },
    { id: 'm_ball',   name: '하늘의 불씨',   desc: '번개 기술로 잡귀 400마리 물리치기',   stat: 'kills_elec', goal: 400, gold: 60, unlock: 'ball' },
    { id: 'm_bubble', name: '끈질긴 생명',   desc: '한 판에서 300년 버티기',        stat: 'bestYear', goal: 300, gold: 60, unlock: 'bubble' },
    { id: 'm_boss',   name: '우두머리를 쓰러뜨린 자', desc: '우두머리 3마리 처치',            stat: 'bosses', goal: 3, gold: 80 },
    { id: 'm_time7',  name: '오래된 전설',   desc: '한 판에서 700년 버티기',        stat: 'bestYear', goal: 700, gold: 150 },
    { id: 'm_time10', name: '끝이 보인다',   desc: '한 판에서 900년 버티기',        stat: 'bestYear', goal: 900, gold: 300 },
    { id: 'm_evo',    name: '기술의 끝',     desc: '기술 하나를 각성시키기',        stat: 'evolved', goal: 1, gold: 120 },
    { id: 'm_story5', name: '첫 번째 전설',  desc: '지도에서 기운 터 5곳 찾기',     stat: 'story', goal: 5, gold: 80 },
    { id: 'm_story',  name: '천 년의 전설',  desc: '이야기 15곳 찾기', stat: 'story', goal: 15, gold: 300 },
    { id: 'm_drag1',  name: '첫 승천',       desc: '처음으로 용 얻기',              stat: 'kinds', goal: 1, gold: 300 },
    { id: 'm_drag3',  name: '세 용의 주인',  desc: '서로 다른 용 3마리 얻기',       stat: 'kinds', goal: 3, gold: 500 },
    { id: 'm_drag6',  name: '여섯 용',       desc: '여섯 용을 모두 얻기',           stat: 'kinds', goal: 6, gold: 1000 },
  ];
  const DEX_REWARD = [20, 40, 70, 120, 200];   // 이무기 성장 단계를 처음 볼 때 단계별 골드
  // ---------- 행운: 세월 건너뛰기 ----------
  // rift 시간의 틈: 실제 every초마다 chance 확률로 생기고 life초 안에 들어가면 +years
  // peach meet 기연: 판마다 chance 확률로 실제 from~to초 사이 한 번, '시간의 틈'과 '힘' 중 고른다
  // carry 실패 보상: minYear년 넘게 버티고 쓰러지면 다음 판을 step년 더 지난 채 시작 (최대 max, 1000년 성공하면 0)
  const LUCK = {
    rift: { every: 60, chance: 0.4, chanceNew: 0.5, life: 15,   // v41: 주사위 판은 chanceNew(봇: 0.4면 성공률 +14.5%p) · v42: W 켬 + 복숭아 없앰·기연 주사위에서 0.5(표준 봇 10.0%, 시작 12.5% 대비 −2.5%p. 0.33 −5.0 · 0.45 −3.5 · 0.5+간격 50초 +9.5)
      // v40 R: 12간지 주사위 두 개. 받는 년수 = 두 값의 곱. 같은 눈이면 한 번 더 던져 곱을 더함(다시 던지기 최대 maxRe 번). 진/진이면 더블마다 bonus
      dice: { han: ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'], ko: ['자', '축', '인', '묘', '진', '사', '오', '미', '신', '유', '술', '해'],
        vals: [1, 2, 3, 4, 15, 6, 7, 8, 9, 10, 11, 12], jin: 4, maxRe: 3, bonus: { coin: 1000, ki: 100 },
        rollT2: 1.8, stop1: 0.6, revealT: 0.55, tapLock: 0.8, countT: 1.2 } },   // v42 L: 굴림 1.8초(첫 주사위는 rollT2×stop1에 먼저 멈춤) → 곱셈 식 → revealT초 뒤 +N년 → 탭할 때까지 기다림(뜬 뒤 tapLock초 안의 탭은 무시) → 닫히면 HUD 년수가 countT초 동안 오름
    meet: { chance: 0.3, from: 200, to: 650, cardsNew: 1 },   // v42 L: 기연 = '시간의 틈(주사위 한 번)' / '카드 cardsNew장 더'
    carry: { minYear: 800, step: 30, max: 90 },
  };
  // ---------- 기운 조각 ----------
  // 종류: 불꽃·물·번개·바람은 (속성 점수+1)^pow 에 비례해 고른다. 검은 기운은 강적·보스·그믐밤에서만
  const KI = {
    hunt: 0.003,                     // 적을 잡을 때 조각 1개 확률
    mark: 1,                         // 기운 터(지도 속 이야기 자리)를 찾으면
    elite: { p: 0.5, dark: 0.2 },    // 강적: 조각 확률, 검은 기운 확률
    boss: { n: 1, dark: 0.4 },       // 보스: 조각 n개 + 검은 기운 확률
    gloom: { from: 600, to: 700, dark: 0.003 },   // 그믐밤(연수): 이 동안 모든 적이 검은 기운을 떨어뜨릴 수 있다
    win: 10,                         // 1000년 성공 보너스 (주 속성)
    pow: 1.5,
    byKill: 0.5,                     // v47: 1부에서 적이 떨어뜨린 조각은 이 확률로 '마지막에 때린 속성' 그대로(무속성·기운 터·하늘 판은 예외)
  };
  // ---------- 여의주·용 (판 밖) ----------
  // 구슬 임무: 한 번에 하나, 판을 넘어 누적. 끝나면 빈 구슬 1개. 0번은 처음 한 번만, 그 뒤 1~5 반복
  // v18 묶음 9: 봇 36판 실측(판당 처치 약 4,900 · 강적 10 · 보스 3.8 · 세월 780년)으로 '약 6판(1시간)에 1개'가 되게 맞춤. 기운 터는 봇 기록이 없어 추정값(판당 약 2.5곳 가정)
  const ORB_QUEST = [
    { name: '첫 고비',     desc: '처음으로 300년 버티기',   stat: 'bestYear', goal: 300, abs: true },
    { name: '잡귀 사냥',   desc: '잡귀 물리치기',               stat: 'kills',    goal: 34000 },   // v26: 30000 → 34000 (중반 적이 늘어 판당 처치 +13%)
    { name: '강적 사냥',   desc: '강적 처치',               stat: 'elites',   goal: 60 },
    { name: '기운 터 찾기', desc: '기운 터 찾기',            stat: 'marks',    goal: 12 },   /* v28 a2: 15 → 12 (총괄 결정 — 머물기·깨기가 생겨 터를 안 찾는 사람은 판당 0.33곳) */
    { name: '우두머리 사냥', desc: '우두머리 물리치기',               stat: 'bosses',   goal: 20 },
    { name: '세월 쌓기',   desc: '세월 쌓기 (판마다 버틴 연수의 합)', stat: 'years', goal: 4500, unit: '년' },
  ];
  // 여의주: 기운 + 빈 구슬 1개. 오색은 숨겨져 있다 (다섯 기운이 모두 hintAt 이상이면 실루엣이 보인다)
  const ORBS = {
    fire:    { name: '불꽃 여의주', need: { fire: 100 } },
    water:   { name: '물 여의주',   need: { water: 100 } },
    elec:    { name: '번개 여의주', need: { elec: 100 } },
    wind:    { name: '바람 여의주', need: { wind: 100 } },
    dark:    { name: '검은 여의주', need: { dark: 100 } },
    rainbow: { name: '오색 여의주', need: { fire: 50, water: 50, elec: 50, wind: 50, dark: 50 }, hidden: true, hintAt: 30 },
  };
  // 용: 천년 묵은 이무기 1 + 여의주 1. 그림은 임시 (v17 드래곤 그림을 빌려 씀, ④에서 교체)
  const DRAGONS = {
    fire:  { orb: 'fire',    name: '화룡', spr: 'fire_4' },
    water: { orb: 'water',   name: '수룡', spr: 'water_4' },
    elec:  { orb: 'elec',    name: '뇌룡', spr: 'elec_4' },
    wind:  { orb: 'wind',    name: '풍룡', spr: 'wind_4' },
    dark:  { orb: 'dark',    name: '흑룡', spr: 'storm_4', dark: true },
    blue:  { orb: 'rainbow', name: '청룡', spr: 'sky_4', hidden: true },
  };
  // ---------- v20 골드 쓸 곳 ('가볍게' 묶음, docs/골드경제_개편안.md A·B-1·D-1·G) ----------
  // 부적: 출발 전 2칸, 이번 판에만. needDragon = 첫 용을 얻은 뒤에 열림. ch = 카드 글자
  const CHARMS = {
    first: { name: '첫 기술 부적', cost: 300, ch: '技', icon: [3, 0], desc: '시작 기술을 세 장 중에서 고른다' },
    pull:  { name: '기운 끌기 부적', cost: 500, ch: '引', icon: [3, 1], desc: '이번 판 줍는 범위 +40%', mul: 0.4 },   // v23: 버팀 부적(500년 전에만 터져 값을 못 함)을 바꿈. 저장의 옛 'hold' 는 무시
    ki:    { name: '기운 부적',   cost: 500, ch: '氣', icon: [3, 2], desc: '이번 판 기운 조각 +20%', mul: 0.2, needDragon: true },
    coin:  { name: '엽전 부적',   cost: 300, ch: '錢', icon: [3, 3], desc: '이번 판 주운 엽전 +50%', mul: 0.5 },
  };
  // v25: 처음 하는 사람 보호 — 첫 runs 판의 첫 t 초 동안 적 피해·나오는 수를 줄임 (그 뒤 판·시간의 균형은 그대로)
  // v38 B 초반 손잡이(1부만). 모두 1 = v37과 같음(측정·안 단계: 아직 값 안 바꿈). xpK = 레벨업 필요 경험치 배율(lvA까지 그대로, lvB에서 1), dmgK·spawnK·meatK·magK = 적 피해·나오는 수·고기·자석 드롭 배율(t0초까지 그대로, t1초에서 1)
  const EARLY = { xpK: 1.4, lvA: 8, lvB: 16, dmgK: 1.3, dr0: 60, spawnK: 1, meatK: 0.5, magK: 0.4, t0: 150, t1: 240, magAll: 0.6 };   // v38(08 확정 B): 적 피해 = 60초까지 ×1, 60→150초 ×1.3까지 오름, 240초에 ×1 / 경험치 ×1.4(레벨 8→16) / 첫 4분 고기 ×0.5·자석 ×0.4 / 자석 판 전체 0.6%
  const NOVICE = { runs: 5, t: 180, dmg: 0.5, spawn: 0.74, cap: 0.75, hint: '화면을 끌거나 방향키로 움직여요. 적에 닿지 않게 피하며 기운 조각을 모으자' };   // v39: runs 3 → 5 (업전 경제 안 B — 5판째 첫 3분 죽음 봇 기준)
  // v25: 광고 숨김 스위치 — false 면 광고 버튼(부활·골드 2배)을 모두 숨기고 쓰러지면 바로 결과로. 광고 SDK 를 붙일지 사용자 결정 전까지 지금 그대로(true)
  const ADS = { show: true };
  const CHARM_SLOTS = 2, CHARM_FROM_RUN = 2;           // 3판째부터 부적 판을 보여 준다
  const KI_BUY = { n: 5, cost: 40, dark: 80, darkMax: 1 };   // 기운 바꾸기: 판을 끝낼 때마다 5번(쌓이지 않음), 첫 용 뒤. v24: 검은 기운은 그중 1번까지 (흑룡·청룡이 검은 기운에 막혀 있어 5번이면 골드로 용 시간이 -33%)
  // ---------- v24 골드 '제대로' (docs/골드경제_개편안.md B-2·E). 모두 첫 용 뒤에 열림 ----------
  // 빈 구슬 사기(여의주 화면): 값 cost × grow^산 개수. 살 권리 = 첫 용 뒤 구슬 임무를 every 번 끝낼 때마다 1 (쌓임)
  //  → 빈 구슬이 생기는 빠르기는 최대 (1 / (1 - SHOP.quest.cut)) × (1 + 1/every) = 1.39배 → 용 한 마리 시간 최대 -28% (골드가 아무리 많아도)
  const ORB_BUY = { cost: 5000, grow: 1.6, every: 4, it: 11 };
  // 산신령 가게(홈 '가게'): 판을 끝낼 때마다 3칸을 새로 뽑음(같은 물건 두 칸 없음), 칸마다 한 번 삼. w = 뽑힐 무게.
  //  icon: [시트, 칸] 또는 it = 줍는 것 시트 칸. big = 다음 판 한정 큰 부적(출발 전 부적과 겹치지 않고 큰 쪽만)
  const SHOP = { slots: 3, items: {
    pack:    { name: '기운 꾸러미',     cost: 1200, w: 3, it: 5, n: 10, desc: (el) => `${el} 기운 +10 (바로 받음)` },
    bigcoin: { name: '큰 엽전 부적',    cost: 1200, w: 2, icon: [3, 3], big: true, mul: 1.0, desc: () => '다음 판 주운 엽전 ×2' },
    bigpull: { name: '큰 기운 끌기 부적', cost: 900, w: 2, icon: [3, 1], big: true, mul: 1.0, desc: () => '다음 판 줍는 범위 +100%' },
    bigki:   { name: '큰 기운 부적',    cost: 1500, w: 2, icon: [3, 2], big: true, mul: 0.5, desc: () => '다음 판 불꽃·물·번개·바람 기운 +50%' },
    quest:   { name: '구슬 임무 진도',  cost: 2500, w: 1, icon: [4, 6], cut: 0.1, desc: () => '지금 구슬 임무 목표 -10% (임무마다 한 번)' },
  } };
  const SURYEON = { icon: [3, 4], max: 10, cost: 2000, grow: 1.25, dmg: 0.01, hp: 0.01, costs: [2000, 2700, 4250, 7050, 11800, 19700, 32000, 51100, 79700, 122200] };   // v39 업전 경제: costs = 곡선 ×5(합 332,500, 첫 단 그대로). cost·grow = v38 공식(costs 가 없을 때만)   // 수련: 영구 성장 6종을 다 산 뒤. v20 a1: 15단(+15%)은 성공률 +8%p 라 10단(+10%)으로
  const POUCH = { chance: 0.15, base: 30, step: 10 };   // 강적 엽전 꾸러미
  const DRAGON_REWARD = 300;   // 용을 처음 얻을 때 골드
  const WIN_GOLD = 100;   // 1000년 성공 보너스 골드
  const GOLD = (r) => Math.floor(r.time * 0.35 + r.kills * 0.06 + r.bosses * 25 + r.stage * 30);
  // 경험치: 성장(연수)과 떼어 낸 단순 곡선. 행운 없이 실제 10분에 약 Lv 50 (카드 5/5 + 기술 각성 1~2개)
  const XP_OLD = (lv) => Math.floor(4 + 2.4 * lv + 0.021 * lv * lv * lv);   // v25 까지의 필요 경험치
  // v26 레벨업 박자: 경험치 들어오는 양은 그대로 두고 곡선만 늘림. map = [새 레벨, 같은 누적 경험치의 옛 레벨] (1분까지 그대로, 5분 35→25, 10분 65→40 = 한 판 레벨 약 60%, 필요 경험치는 늘 오름)
  const PACE = { map: [[1, 1], [5, 5], [11, 12.5], [17, 22], [25, 35], [33, 50], [40, 65], [48, 83], [70, 135]] };
  // v26 단계별 레벨 상한: 상한에 닿으면 더 오르지 않고 경험치는 bank 레벨만큼 모아 두었다가 진화하는 순간 한꺼번에 레벨업. on=false 면 상한 없음
  const LV_CAP = { cap: [11, 23, 31, 37, 99], bank: 2 };   // 다음 단계에 닿는 레벨보다 조금 위 (상한에 붙은 시간 10~20% 목표)
  // v26 레벨업 한 번의 값: 레벨이 줄어든 만큼 레벨마다 피해·최대 체력을 조금씩 (카드 효과는 그대로)
  const LV_BONUS = { dmg: 0.014, hp: 0.008 };
  // v26 중반 위협: from~to 초 동안 나오는 수·화면 상한을 늘림(앞뒤 ramp 초에 걸쳐 서서히). 처음 2분은 그대로
  const MID = { from: 120, to: 420, ramp: 40, spawn: 1.25, cap: 1.2 };
  const cumOld = (L) => { const f = Math.floor(L); let c = 0; for (let l = 1; l < f; l++) c += XP_OLD(l); return c + (L - f) * XP_OLD(f); };
  const oldOf = (n) => { const m = PACE.map; for (let i = 1; i < m.length; i++) if (n <= m[i][0]) { const [a, oa] = m[i - 1], [b, ob] = m[i]; return oa + (ob - oa) * (n - a) / (b - a); } const [a, oa] = m[m.length - 2], [b, ob] = m[m.length - 1]; return ob + (ob - oa) * (n - b) / (b - a); };
  const XP_NEED = (lv) => Math.max(1, Math.round(cumOld(oldOf(lv + 1)) - cumOld(oldOf(lv))));

  // 크기 맞춤: 어느 단계에서든 이무기·같은 단계 몬스터·지형의 비율이 0단계와 같아 보이도록 (화면에서 이무기 크기도 일정)
  // 크기 맞춤: 화면에서 보이는 크기가 단계마다 크게 달라지지 않도록 단계별 평균을 정해 둔 값에 맞춘다
  //   (이무기 화면 크기는 일정 + 단계마다 6%씩만 커짐 / 몬스터·보스·지형도 단계마다 조금씩만 커짐)
  const avg = (a) => a.reduce((x, y) => x + y, 0) / a.length;
  for (let t = 0; t < STAGES.length; t++) { const S = STAGES[t].S, es = Object.values(ENEMIES).filter((e) => e.tier === t);
    const fm = (44 * (1 + 0.08 * t) * S) / avg(es.map((e) => e.size)); for (const e of es) e.size = Math.round(e.size * fm);
    for (const b of BOSSES) if (b.tier === t) b.size = Math.round(140 * (1 + 0.06 * t) * S * (b.key === 'wyrm' ? 1.08 : 1));
    const dc = DECOR[t], fp = ((dc.inkP || 44) * (1 + 0.06 * t) * S) / avg(dc.pass), fs = ((dc.inkS || 72) * (1 + 0.08 * t) * S) / avg(dc.solid);
    dc.pass = dc.pass.map((v) => Math.round(v * fp)); dc.solid = dc.solid.map((v) => Math.round(v * fs)); dc.cell = Math.round(dc.cell * fs); }
  for (const st of STAGES) st.zoom = 1 / st.S;

  // ---------- 지도 속 이야기: 기운 터 ----------
  // 단계마다 한 장(章). 장마다 기운 터 3곳 (찾으면 기운 조각 + 이야기). art = [그림 묶음, 칸 번호(0~3 낮은 장식, 4~7 구조물)]
  // v28: 줄거리는 장 도입(intro = 처음, introShort = 두 번째부터 띠 한 줄)이 맡는다 — 부탁을 못 끝내고 다음 장으로 가도 이야기가 이어진다 (docs/맵컨셉_퀘스트_개편안.md 3절, 구조 A안)
  //  부탁(기운 터) 종류 kind: find = 닿으면 끝 / stay = 터 둘레 먹 원 안에 sec 초 (밖이면 천천히 줄어듦) / brk = 터에 붙은 먹 덩어리를 자동 공격으로 부수기. hint = 터가 화면에 들어오면 뜨는 한 줄
  //  id 는 옛 저장 그대로(c0a…). 4장 c3d 는 뺌(장마다 3곳, 모두 15곳). 까치 = 글로만 나오는 동행
  const STORY = [
    { title: '1장 · 버들 물가', intro: '비가 자주 오는 버들 물가에서 작은 뱀이 눈을 떴다. 버들가지 위 까치가 깍깍 웃는다. "천 년만 버티면 용이 된대. 별거 아니지?"', introShort: '버들 물가. 오늘도 물이 넉넉하다.', marks: [
      { id: 'c0a', art: ['deco0', 4], kind: 'find', name: '늙은 버드나무', text: '버들 줄기에 커다란 비늘 자국. 까치 왈, "네 증조할머니뻘 이무기가 여기서 천 년을 버텼대."' },
      { id: 'c0b', art: ['deco0', 7], kind: 'find', name: '쓰러진 고목', text: '고목 속에 벗어 놓은 허물이 수북하다. 허물 한 번 벗을 때마다 한 뼘씩 자란다니, 부지런히 버텨 보자.' },
      { id: 'c0c', art: ['deco0', 6], kind: 'stay', sec: 3, name: '연꽃 연못', hint: '연못가에서 잠깐 쉬어 가자.', text: '가만히 있으니 봉오리가 톡 벌어진다. 연꽃이 속삭인다. "물이 있는 곳에 기운이 모인단다. 물을 잊지 마."' } ] },
    { title: '2장 · 범의 숲', intro: '한 뼘 자란 구렁이는 물가를 떠나 소나무 숲에 들어섰다. 늙은 범이 창귀를 부려 숲을 어지럽힌단다. 까치는 슬그머니 높은 가지로 올라갔다.', introShort: '범의 숲. 창귀들이 길을 막는다.', marks: [
      { id: 'c1a', art: ['deco1', 7], kind: 'find', name: '할퀸 벼랑 솔', text: '소나무마다 범 발톱 자국이 깊다. 창귀들은 범이 시키는 대로 길을 막고 선다. 까치가 소곤댄다. "범 앞에선 숨도 작게 쉬어."' },
      { id: 'c1b', art: ['deco1', 3], kind: 'brk', name: '창귀의 먹 끈', hint: '창귀를 묶은 먹 끈이 있다. 끊어 주자!', text: '끈이 툭 끊어지자 창귀 하나가 꾸벅 절하고 사라졌다. 숲이 한결 밝아졌다.' },
      { id: 'c1c', art: ['deco1', 4], kind: 'find', name: '이름 새긴 나무', text: '나무껍질에 아이의 서툰 글씨. "이무기야, 꼭 용이 되어 비 좀 내려 줘." …비? 왜 하필 비일까.' } ] },
    { title: '3장 · 산골 마을', intro: '숲을 빠져나오니 초가 마을이다. 사람들은 "올해는 비가 늦네" 하며 하늘만 보는데, 도깨비들은 신이 나서 밤마다 장독을 굴린다.', introShort: '산골 마을. 오늘도 비 소식은 없다.', marks: [
      { id: 'c2a', art: ['deco2', 3], kind: 'find', name: '꺼진 모닥불', text: '모닥불 옆에 낡은 지도. 고개 너머 들녘에 붉은 줄이 죽 그어져 있고 "물 마름"이라고 적혀 있다.' },
      { id: 'c2b', art: ['deco2', 7], kind: 'stay', sec: 6, name: '도깨비 씨름판', hint: '도깨비가 씨름을 걸어왔다! 원 밖으로 밀려나지 말자.', text: '도깨비가 벌러덩 넘어져 껄껄 웃는다. "졌다, 졌어! 비구름? 냉기 구름 귀왕 그놈이 몽땅 얼려 갔지."' },
      { id: 'c2c', art: ['deco2', 6], kind: 'find', name: '버려진 망루', text: '망루 기둥에 기우제 부적이 붙어 있다. "비를 부르려면 용이 있어야 한다." 마을 사람들의 바람이 몸에 스민다.' } ] },
    { title: '4장 · 가뭄 든 들녘', intro: '고개 너머 들녘은 비 한 방울 오지 않아 쩍쩍 갈라졌다. 허수아비마저 목이 말라 비틀거린다. 까치 왈, "구름이 다 어디 갔지?"', introShort: '가뭄 든 들녘. 땅이 쩍쩍 갈라져 있다.', marks: [
      { id: 'c3a', art: ['deco3', 4], kind: 'stay', sec: 5, name: '마른 우물', hint: '바닥까지 마른 우물이다. 두레박 곁을 지켜 보자.', text: '두레박을 지키고 있으니 물 대신 기운이 찰랑 올라왔다. 땅속 깊은 곳엔 아직 물기가 남아 있다.' },
      { id: 'c3b', art: ['deco3', 2], kind: 'find', name: '갈라진 논', text: '논바닥에 쇠붙이를 끌고 간 자국이 길다. 지나가는 곳마다 가뭄이 든다는 쇠 요괴, 강철이의 발자국이다.' },
      { id: 'c3c', art: ['deco3', 7], kind: 'brk', name: '여우가 막은 샘', hint: '여우굴 앞을 먹 덩어리가 막고 있다. 부숴 보자!', text: '먹 덩어리가 깨지자 맑은 샘물이 졸졸. 여우가 혼자 숨겨 두고 마시던 샘이었다. 들녘 사람들이 한 바가지씩 나눠 마신다.' } ] },
    { title: '5장 · 비구름 영산', intro: '구름 위 영산. 산허리마다 비구름이 꽁꽁 언 채 걸려 있다. 냉기 구름 귀왕의 짓이다. 천 년이 얼마 남지 않았다.', introShort: '비구름 영산. 언 구름이 걸려 있다.', marks: [
      { id: 'c4a', art: ['deco4', 5], kind: 'brk', name: '얼어붙은 비구름', hint: '꽁꽁 언 비구름이 걸려 있다. 깨 보자!', text: '언 구름이 깨지자 빗방울이 후드득 아래 들녘으로 떨어진다. 저 멀리서 까치 우는 소리.' },
      { id: 'c4b', art: ['deco4', 6], kind: 'stay', sec: 6, name: '용소', hint: '옛 용들이 몸을 씻던 못이다. 잠시 몸을 담가 보자.', text: '가만히 있으니 비늘 끝까지 기운이 차오른다. 옛 용들도 여기서 마지막 숨을 골랐겠지.' },
      { id: 'c4c', art: ['deco4', 4], kind: 'find', name: '구름 옥좌', text: '봉우리 꼭대기 빈자리에 새긴 글. "천 년을 버틴 자여, 여의주를 품고 오너라."' } ] },
  ];
  // v28 맺음 (판 밖): win = 1000년 결과 화면 한 줄, ascend = 용 승천 화면 한 줄
  const ENDING = { win: '천 년을 버텼다! 이제 여의주만 품으면 하늘로 오를 수 있다. 까치가 먼저 신이 났다.', ascend: '용이 하늘로 솟자 얼었던 비구름이 풀리고, 갈라진 들녘에 첫 비가 내렸다. 까치가 마을마다 소식을 전한다.' };
  // v28 부탁 규칙: stay 원 반지름 = 터 크기 × r, 밖에서 줄어드는 빠르기(초당), brk 먹 덩어리 체력 = 그 단계 잡귀 가장 센 체력 × hp (처치·기운 사냥·구슬 임무 '잡귀'에 세지 않음)
  const QUEST = { stayR: 0.62, stayDecay: 0, brkHp: 6, hintR: 1.0 };   /* v28: stayDecay 0 = 원 밖으로 밀려나면 진행이 멈춤(줄지 않음) — 지시서 '밀려나면 멈춤' */
  // v39 이야기 손질(01h): more = 장마다 새 후보 3곳 → 한 판에는 marks+more 6곳 중 3곳(못 본 것 먼저, 종류 고르게). hidden = 숨은 이야기(가끔 네 번째 터, 화살표·힌트 없음, 옅은 금빛 고리)
  STORY[0].more = [ { id: 'n0a', art: ['ink0', 0], kind: 'find', name: "갈대숲 둥지", text: "갈대 사이에 빈 까치 둥지가 있다. \"내 옛집이야. 물이 줄 때마다 다들 이사 갔지.\" 까치가 괜히 먼 산을 본다." },
    { id: 'n0b', art: ['ink0', 2], kind: 'stay', sec: 3, name: "징검다리", hint: "돌다리 위에서 물소리를 들어 보자.", text: "가만히 서 있으니 발밑으로 물이 쉼 없이 흐른다. 흐르는 것은 멈추지 않는다. 천 년도 그렇게 흘러가 주겠지." },
    { id: 'n0c', art: ['ink0', 1], kind: 'brk', name: "걸린 잉어", hint: "먹 그물에 잉어가 걸렸다. 끊어 주자!", text: "그물이 풀리자 붉은 잉어가 꼬리를 탁 치고 사라졌다. 까치 왈, \"잉어도 용문을 넘으면 용이 된대. 맞수 하나 늘었네.\"" } ];
  STORY[0].hidden = [ { id: 'h0a', art: ['ink0', 5], kind: 'find', name: "묶인 깃털", text: "바위 밑에 낡은 까치 깃털 한 묶음과 커다란 비늘 한 장이 함께 묶여 있다. 백 년 묵은 약속의 표시 같다. 까치는 모르는 척한다." } ];
  STORY[1].more = [ { id: 'n1a', art: ['ink1', 3], kind: 'stay', sec: 4, name: "솔잎 쉼터", hint: "솔잎 깔린 자리에서 숨을 고르자.", text: "솔향 속에 가만히 있으니 창귀 발소리가 멀어진다. 범도 솔잎 냄새는 싫어한다나. 까치는 벌써 꾸벅꾸벅 존다." },
    { id: 'n1b', art: ['ink1', 6], kind: 'find', name: "산신 바위", text: "바위틈에 범을 거느린 산신 할아버지 그림. 범은 원래 산을 지키던 짐승이었다는데, 언제부터 길을 막게 됐을까." },
    { id: 'n1c', art: ['ink1', 2], kind: 'brk', name: "창귀의 덫", hint: "길목에 창귀가 놓은 먹 덫이 있다. 부수자!", text: "덫이 부서지자 나무꾼이 휴 숨을 쉰다. \"고맙구나, 작은 이무기야. 비 오는 날 막걸리 한 사발 놓아 주마.\"" } ];
  STORY[1].hidden = [ { id: 'h1a', art: ['ink1', 7], kind: 'find', name: "범의 옛 굴", text: "굴 벽에 이무기와 범이 나란히 그려져 있다. 옛날엔 둘이 이 산을 함께 지켰다. 이무기가 하늘로 오르려 떠난 뒤 범은 홀로 사나워졌다." }, { id: 'h1b', art: ['ink1', 5], kind: 'find', name: "비늘 무덤", text: "소나무 아래 커다란 비늘이 묻혀 있다. 까치가 처음으로 조용히 말한다. \"네 증조할머니 거야. 하늘 문 앞에서 떨어졌어.\"" } ];
  STORY[2].more = [ { id: 'n2a', art: ['ink2', 5], kind: 'find', name: "장독대", text: "깨진 장독마다 도깨비 발자국. 할머니가 혀를 찬다. \"비가 와야 장도 익지. 저 녀석들도 비만 오면 꼼짝 못 한단다.\"" },
    { id: 'n2b', art: ['ink2', 2], kind: 'brk', name: "도깨비 방망이", hint: "도깨비가 두고 간 먹 방망이다. 깨뜨려 보자!", text: "방망이가 깨지자 금 대신 마른 콩만 와르르. 까치 왈, \"가뭄엔 도깨비 방망이도 별수 없네.\" 아이들이 콩을 줍는다." },
    { id: 'n2c', art: ['ink2', 7], kind: 'stay', sec: 4, name: "서낭 문", hint: "서낭당 문 앞에서 잠시 빌어 보자.", text: "오색 천이 바람에 나부낀다. 천마다 서툰 글씨로 \"우리 마을에 비를\". 빌어 둔 마음들이 비늘 사이로 스민다." } ];
  STORY[2].hidden = [ { id: 'h2a', art: ['ink2', 4], kind: 'find', name: "헛간의 북", text: "헛간에 찢어진 기우제 북. 백 년 전 이무기 하나가 하늘에 오르다 떨어지던 날, 이 북이 마지막으로 울렸단다. 그날부터 비가 줄었다." } ];
  STORY[3].more = [ { id: 'n3a', art: ['ink3', 3], kind: 'find', name: "웃는 장승", text: "장승 둘이 껄껄 웃는 얼굴로 서 있다. \"쇠 요괴가 지나갈 때도 우린 웃기만 했지. 웃는 것 말고는 할 줄 아는 게 없거든.\"" },
    { id: 'n3b', art: ['ink3', 5], kind: 'stay', sec: 5, name: "마른 고목", hint: "마른 나무 그늘이라도 쉬어 가자.", text: "바싹 마른 가지 끝에 새순 하나가 고개를 든다. 뿌리는 아직 살아 있다. 비만 오면 들녘 전체가 이렇게 깨어나겠지." },
    { id: 'n3c', art: ['ink3', 1], kind: 'brk', name: "여우불", hint: "여우가 피운 불이 마른 들을 태운다. 꺼 주자!", text: "불씨가 꺼지자 여우가 꼬리를 말고 달아난다. 마른 들에 불까지 났으면 큰일 날 뻔했다. 까치가 날개로 재를 턴다." } ];
  STORY[3].hidden = [ { id: 'h3a', art: ['ink3', 6], kind: 'find', name: "녹슨 칼", text: "제단 위 녹슨 쇠붙이. 강철이는 원래 하늘 문지기의 칼이었다. 떨어지는 이무기를 붙잡지 못한 벌로 땅에 버려졌다고 한다." }, { id: 'h3b', art: ['ink3', 7], kind: 'find', name: "여우의 거울", text: "여우굴 안 깨진 거울에 얼음 관을 쓴 이무기가 비친다. 하늘에 오르지 못한 서러움이 차갑게 굳으면 구름도 얼릴 수 있단다." } ];
  STORY[4].more = [ { id: 'n4a', art: ['ink4', 2], kind: 'find', name: "구름 징검돌", text: "구름 위 돌마다 용 발자국. 하나, 둘… 아흔아홉. 앞서 오른 용이 아흔아홉이나 된다니. 백 번째가 되어 보자." },
    { id: 'n4b', art: ['ink4', 3], kind: 'stay', sec: 5, name: "구름 소나무", hint: "구름 소나무 곁에서 바람을 읽어 보자.", text: "가지가 모두 한쪽으로만 휘어 있다. 귀왕의 찬바람이 늘 같은 쪽에서 불어온 탓이다. 그 바람 끝에 귀왕이 있다." },
    { id: 'n4c', art: ['ink4', 7], kind: 'brk', name: "고드름 벼랑", hint: "고드름이 길을 막았다. 깨뜨리자!", text: "고드름이 와르르 무너지자 아래 마을까지 물소리가 내려간다. 까치 왈, \"봄 오는 소리네. 겨울도 아직 안 갔는데.\"" } ];
  STORY[4].hidden = [ { id: 'h4a', art: ['ink4', 5], kind: 'find', name: "얼음 속 편지", text: "언 구름 속에 갇힌 편지. \"까치야, 내 증손이 오거든 전해 다오. 나는 아무도 원망하지 않는다고.\" 냉기가 조금 누그러진다." } ];
  // 글 상자: 보이는 시간 = base + 글자 수 × per 초 (min~max), 나타남 fadeIn 초, 사라짐 fadeOut 초, 누르면 close 초. 다시 푼 터(글 없이 이름+보상)는 short 초
  // readInv = 처음 보는 이야기일 때 무적에 더하는 초(지금 1.2초 + 이것). 난이도 손잡이라 보수적으로. hiddenP = 한 장에서 숨은 터가 나올 확률. hidden = 숨은 터 보상: 처음 찾은 숨은 이야기는 그 판 주 속성 기운 kiFirst개(7편 평생 70개 = 용 하나의 0.7번), 다시 만나면 엽전 coinAgain
  const STORY_RULE = { pick: 3, base: 3, per: 0.12, min: 5, max: 14, fadeIn: 0.35, fadeOut: 1.0, close: 0.25, short: 3.2, readInv: 0.6, hiddenP: 0.12, hidden: { kiFirst: 10, coinAgain: 100 } };

  // ---------- v31 시험판 → v34 「하늘 길」 정식 2부 (docs/2부_복합컨셉_기획안.md 4~7절 B안). 1부 값은 하나도 바꾸지 않음 ----------
  // 하늘 판은 '비늘 돋은 이무기'(4단계) 엔진 그대로 + 막는 지형 없음 + 나는 적만. t = 하늘 판에서 흐른 초
  const SKY = {
    pillarAt: 180, forceAt: 270, warnAt: 255,   // 3분에 요괴 기운 기둥, 4분 30초에 끌려감
    zoom: 0.21, zoomK: 0.60, speed: 1.12, accel: 3.4, turn: 5.5,   // v37 C: zoomK 0.60 → 실제 0.125 = 1부와 같은 넓이(1부는 모든 단계 zoom = 1/S = 0.125). 0.21 은 v36 값, 관성(1부 가속 9 → 3.4), 몸 돌림(라디안/초)
    hp: (t) => 30 + t / 60 * 9,          // 적 체력 배율 (1부 1000년 무렵 실제 초 ≈ 657초의 36과 비슷하게 시작)
    dmg: (t) => 7 + t / 60 * 0.7,        // 적 피해 배율 (봇 조정: 8.5 → 7, 생존율 63% → 약 85%)
    spd: () => 1.15,
    xp: 12,   // 레벨이 빨리 오름 (4~5분 판에 약 +8): 1000년 무렵 레벨 42~50 은 한 레벨에 경험 1.7~3.5만
    interval: (t) => Math.max(0.09, 0.32 - t / 60 * 0.045),
    batch: (t) => 3 + Math.floor(t / 50),
    cap: (t) => Math.min(230, 120 + t / 60 * 28),
    eliteEvery: 35, flockEvery: 22, flockN: 12,
    shotR: 46, shotT: 6, shotDmg: 0.5,   // v34: 탄 피해 = 적 피해 × shotDmg (시험판 0.75 — 2부 잡몹 탄이 늘어 줄임)
    // 하늘 판 적: 1부 4단계 나는 적 + 2부 잡몹 그림. z2 = 2부 잡몹 시트(4칸 × 4줄), shoot = 탄 (2부 탄 색: 진분홍·주황 + 흰 심지)
    EN: {
      wisp:    { spr: 'dokkaebibul', size: 230, hp: 6,  spd: 100, dmg: 5, xp: 1, fly: true, w: 3, name: '도깨비불' },
      bat:     { spr: 'bat', size: 300, hp: 7,  spd: 92, dmg: 5, xp: 1, fly: true, w: 3, name: '그슨새' },
      owl:     { spr: 'B_wyvern', size: 500, hp: 14, spd: 70, dmg: 8, xp: 2, fly: true, w: 1.6, name: '부엉 귀신' },
      cloud:   { spr: 'B_wyrm', size: 540, hp: 18, spd: 58, dmg: 8, xp: 3, fly: true, w: 1.0, shoot: { k: 'aim', n: 3, spread: 0.24, cd: 3.4, spd: 620, c: 1 }, name: '귀왕의 그림자' },
      crow:    { z2: 'crow', size: 330, hp: 7,  spd: 96, dmg: 6, xp: 1, fly: true, w: 1.8, rot: true, shoot: { k: 'aim', n: 1, cd: 2.6, spd: 760, c: 0 }, name: '까마귀 요괴' },
      hwama:   { z2: 'hwama', size: 380, hp: 12, spd: 62, dmg: 7, xp: 2, fly: true, w: 1.0, shoot: { k: 'ring', n: 10, cd: 3.8, spd: 520, c: 1 }, name: '화마' },
      talisman:{ z2: 'talisman', size: 370, hp: 10, spd: 70, dmg: 7, xp: 2, fly: true, w: 1.2, shoot: { k: 'aim', n: 5, spread: 0.2, cd: 4.2, spd: 560, c: 0 }, name: '종이 부적 귀신' },
      // v34: 구간마다 그 폭의 2부 잡몹 그림 (z_sheetA·B·C)
      soldier: { z2: 'soldier', size: 360, hp: 12, spd: 74, dmg: 7, xp: 2, fly: true, w: 1.2, name: '도깨비 졸병' },
      toad:    { z2: 'toad', size: 470, hp: 22, spd: 46, dmg: 9, xp: 3, fly: true, w: 0.7, shoot: { k: 'ring', n: 8, cd: 4.4, spd: 470, c: 0 }, name: '바위 두꺼비' },
      gseundae:{ z2: 'gseundae', size: 330, hp: 6,  spd: 132, dmg: 6, xp: 1, fly: true, w: 2.2, name: '그슨대' },
      mangryang:{ z2: 'mangryang', size: 350, hp: 10, spd: 84, dmg: 7, xp: 2, fly: true, w: 1.4, shoot: { k: 'aim', n: 2, spread: 0.3, cd: 3.2, spd: 600, c: 1 }, name: '망량' },
      mulgwisin:{ z2: 'mulgwisin', size: 360, hp: 12, spd: 66, dmg: 8, xp: 2, fly: true, w: 1.1, shoot: { k: 'aim', n: 3, spread: 0.22, cd: 3.8, spd: 540, c: 0 }, name: '물귀신' },
      gangcheol:{ z2: 'gangcheol', size: 360, hp: 14, spd: 70, dmg: 8, xp: 2, fly: true, w: 1.6, name: '외뿔 쇠돼지' },
      spider:  { z2: 'spider', size: 390, hp: 18, spd: 60, dmg: 8, xp: 3, fly: true, w: 1.0, shoot: { k: 'ring', n: 9, cd: 5.2, spd: 480, c: 1 }, name: '쇠그물 거미' },
      noego:   { z2: 'noego', size: 380, hp: 16, spd: 66, dmg: 8, xp: 2, fly: true, w: 1.2, shoot: { k: 'aim', n: 4, spread: 0.2, cd: 4.4, spd: 600, c: 0 }, name: '천둥북 도깨비' },
    },
    Z2: { crow: { img: 'z2A', row: 0 }, soldier: { img: 'z2A', row: 1 }, hwama: { img: 'z2A', row: 2 }, talisman: { img: 'z2A', row: 3 }, toad: { img: 'z2B', row: 0 }, gseundae: { img: 'z2B', row: 1 }, mangryang: { img: 'z2B', row: 2 }, mulgwisin: { img: 'z2B', row: 3 },
      gangcheol: { img: 'z2C', row: 0 }, spider: { img: 'z2C', row: 1 }, noego: { img: 'z2C', row: 2 }, skull: { img: 'z2C', row: 3 } },
    Z2IMG: { z2A: 'shoot/z_sheetA.webp', z2B: 'shoot/z_sheetB.webp', z2C: 'shoot/z_sheetC.webp' },
    // v34 2부 중간 보스 = 하늘 판 강적 (그림 = 2부 잡몹 시트의 그 줄을 크게). shoot = 탄, hp = 보통 적 체력 기준 배수
    MIDS: {
      skull:  { z2: 'skull', name: '해골 장수', size: 530, hp: 16, dmg: 12, spd: 60, xp: 30, shoot: { k: 'aim', n: 5, spread: 0.16, cd: 2.6, spd: 640, c: 0 } },
      gbig:   { z2: 'gseundae', name: '큰 그슨대', size: 500, hp: 14, dmg: 11, spd: 92, xp: 30, shoot: { k: 'ring', n: 14, cd: 3.0, spd: 520, c: 1 } },
      spbig:  { z2: 'spider', name: '쇠그물 거미 어미', size: 540, hp: 18, dmg: 12, spd: 54, xp: 32, shoot: { k: 'ring', n: 18, cd: 3.4, spd: 480, c: 0 } },
      nbig:   { z2: 'noego', name: '천둥북 도깨비 대장', size: 530, hp: 18, dmg: 13, spd: 62, xp: 34, shoot: { k: 'aim', n: 7, spread: 0.14, cd: 2.4, spd: 700, c: 1 } },
    },
    // v34 「하늘 길」 6구간 = 보스 6마리 (2부 폭 순서 그대로). en = 나오는 적과 무게, k = 적 체력·피해 배율, mid = 강적(2부 중간 보스) 순서, terr = 구름 지형 무게, hpK = 보스 체력 배율(2부 보스 체력 ×)
    SEC: [
      { name: '첫째 구간 · 대숲 하늘', boss: '큰 도깨비', line: '대숲 위 하늘에 도깨비불이 떠돈다. 큰 도깨비가 길목을 막고 있다', en: { crow: 2, soldier: 1.6, hwama: 1, talisman: 1, wisp: 2.4, bat: 2 }, k: 1.0, mid: ['skull'], terr: { wind: 3, dark: 1.2, bolt: 0.4 }, hpK: 1.45 },
      { name: '둘째 구간 · 달 없는 하늘', boss: '구미호', line: '달빛이 사라진 하늘. 그슨대와 망량이 구미호의 꼬리를 따라온다', en: { gseundae: 2.4, mangryang: 1.4, mulgwisin: 1, crow: 1.2, wisp: 1.4, owl: 1 }, k: 1.05, mid: ['gbig'], terr: { wind: 2, dark: 2, bolt: 0.7 }, hpK: 1.4 },
      { name: '셋째 구간 · 쇠 비 내리는 하늘', boss: '강철 불가사리', line: '쇠를 먹는 요괴들이 하늘까지 올라왔다. 강철 불가사리가 쇠 비를 뿌린다', en: { gangcheol: 2.2, spider: 1.2, toad: 0.8, soldier: 1.4, cloud: 1, bat: 1.6 }, k: 1.1, mid: ['spbig'], terr: { wind: 2, dark: 1.2, bolt: 1.2 }, hpK: 1.3 },
      { name: '넷째 구간 · 산 너머 하늘', boss: '장산범', line: '흰 털 짐승이 사람 목소리로 부른다. 대답하지 말고 날아라', en: { mangryang: 1.6, mulgwisin: 1.4, talisman: 1.4, spider: 1, bat: 2, gseundae: 1.2 }, k: 1.15, mid: ['skull'], twin: true, terr: { wind: 2.4, dark: 1.6, bolt: 1 }, hpK: 1.3 },
      { name: '다섯째 구간 · 천둥 구름 속', boss: '천둥 두억시니', line: '먹구름마다 천둥북 소리가 울린다. 벼락을 피해 두억시니에게 가라', en: { noego: 1.4, gseundae: 1.8, hwama: 0.8, cloud: 0.8, crow: 1.2, wisp: 1.6, bat: 1 }, k: 1.2, mid: ['nbig'], terr: { wind: 1.6, dark: 1.6, bolt: 1.4 }, hpK: 1.1 },
      { name: '여섯째 구간 · 요괴왕의 하늘 궁궐', boss: '요괴왕', line: '하늘 궁궐 문이 열렸다. 앞서 쓰러뜨린 요괴들의 그림자가 다시 일어선다', en: { soldier: 1, gseundae: 1.2, gangcheol: 1.2, noego: 1.2, mangryang: 1, talisman: 1, bat: 1.4, owl: 0.8 }, k: 1.26, mid: ['skull', 'gbig', 'spbig', 'nbig'], terr: { wind: 2, dark: 2, bolt: 2 }, hpK: 1.1 },
    ],
    // v34 구름 지형 3종 (바람길은 위 wind). 먹구름: 안에서 느려지고 화면이 흐려짐 · 적 탄이 겨누지 못함(숨기 좋음). 벼락 구름: 먹선 예고 warn 초 뒤 내리침(용·적 모두)
    terr: { n: 4, dark: { r: 1100, slow: 0.62, life: 26 }, bolt: { r: 520, warn: 0.6, every: 3.2, dmg: 0.12, enemyK: 0.5, life: 20, cloudR: 900 } },
    // v34 용의 숨결 = 하늘 판 기본 무기 (2부 탄을 1부식 기술로). cd = 초, dmg = 1부 피해 배율(power) 곱하기 전, n·spread = 갈래, pierce, spd = 세계 단위/초(× S), r = 판정(× S)
    BREATH: {
      fire:  { name: '불 숨결', cd: 0.62, dmg: 15, n: 3, spread: 0.2, pierce: 0, spd: 430, r: 13, row: 0 },
      water: { name: '물줄기', cd: 0.7, dmg: 22, n: 1, spread: 0, pierce: 6, spd: 560, r: 15, row: 1 },
      elec:  { name: '번개 숨', cd: 0.5, dmg: 24, n: 2, spread: 0.12, pierce: 2, spd: 650, r: 11, row: 2, chain: 2 },
      wind:  { name: '바람 숨결', cd: 0.6, dmg: 23, n: 2, spread: 0.5, pierce: 99, spd: 380, r: 22, row: 0, gust: true },
      dark:  { name: '먹 구슬', cd: 0.8, dmg: 26, n: 2, spread: 0.6, pierce: 2, spd: 330, r: 17, row: 3, home: true },
      blue:  { name: '오색 숨', cd: 0.6, dmg: 18, n: 5, spread: 0.14, pierce: 1, spd: 500, r: 12, row: 0, rainbow: true },
    },
    // v37 용 전용 기술. dmg = 하늘 판에서 ⓐ·ⓑ(1부 기술 갈래) 피해 배율(카드마다), br = 숨결 카드 단계 값, w* / p* = 고르기에 나올 무게(공격 새·가진 것 / 강화 새·가진 것)
    // v72 2부 속성 기술: 그 용 속성의 1부 기술이 카드로 나옴(임무 잠금 없이). slots = 속성 칸, from = 나오기 시작하는 레벨, p = 셋째 장이 속성 기술일 몫, own = 그중 가진 것의 다음 단계 몫,
    //  combo = 흑룡·청룡의 조합(조합 칸 COMBO.slots 에 듦, req = 속성 카드만 센 두 속성 단계), dmg = 용마다 카드 피해 배율(목표: 전용 A·B 평균의 60~80%), fieldK = 1부 전기장 반지름 ×(뇌운 전기장 안쪽)
    el72: { slots: { fire: 2, water: 2, elec: 2, wind: 2, dark: 3, blue: 3 }, from: 4, p: 0.4, own: 0.6, req: 2, cw: 0.35, fieldK: 0.7,
      list: { fire: ['fireball', 'breath', 'orbit', 'meteor'], water: ['waterbolt', 'wave', 'whirlpool', 'bubble'], elec: ['lightning', 'chain', 'field', 'ball'], wind: ['gust', 'blade', 'cyclone'] },
      combo: ['plasma', 'storm'],
      dmg: { fire: { fireball: 0.653, breath: 0.506, orbit: 0.589, meteor: 0.146 }, water: { waterbolt: 3.869, wave: 2.67, whirlpool: 1.528 }, elec: { lightning: 2.308, chain: 2.706, field: 2.613, ball: 0.524 }, wind: { gust: 0.552, blade: 0.612, cyclone: 0.319 }, dark: { fireball: 1.633, breath: 1.275, orbit: 1.493, meteor: 0.363, waterbolt: 1.429, wave: 0.969, whirlpool: 0.59, lightning: 2.118, chain: 2.552, field: 2.495, ball: 0.499, gust: 1.103, blade: 1.222, cyclone: 0.546, plasma: 0.237, storm: 1.295 }, blue: { fireball: 1.286, breath: 1.0, orbit: 1.17, meteor: 0.294, waterbolt: 0.93, wave: 0.634, whirlpool: 0.398, lightning: 1.678, chain: 2.002, field: 1.949, ball: 0.391, gust: 1.04, blade: 1.152, cyclone: 0.485, plasma: 0.195, storm: 0.834 } } },
    skill: { brX: { water: { n: 2, spread: 0.16 } }, brK: { fire: 2.76, water: 2.24, elec: 0.83, wind: 1.26, dark: 0.83, blue: 1.26 },
      dmg: { sf_a: 2.19, sf_b: 2.19, sw_a: 2.42, sw_b: 2.42, se_a: 0.59, se_b: 0.59, sn_a: 0.98, sn_b: 0.98, sd_a: 0.62, sd_b: 0.62, sb_a: 0.95, sb_b: 0.95 },
      br: { dmg2: 0.15, dmg5: 0.15, cd4: 0.85, burn6: 2, frz6: 0.35, chain: 0.6, chainR: 190, size6: 1.4 }, rK: 1.5, roarCone: 1.05, wNew: 2, wOwn: 2.4, pNew: 1, pOwn: 1.3 },
    // v53 용 전용 카드 재정비(js/skycard.js 가 씀, ?oldsk2 면 안 씀). own = skycard.js 가 맡는 카드(1부 기술 빌려 쓰기에서 빠짐). 길이는 × S(또는 × 기술 범위 AR), 피해는 × 힘·속성·카드 배율(skill.dmg)
    sk2: { v54: {   /* v54-A 밸런스. ?bal53 = v53 수치 */
        wb: { hp: 3, hp2: 2, re: 8, re4: 5.5, half: 1.0, half3: 1.25 },   /* 물 방벽(하늘 판): 막는 탄 수 5+3 → 3+2, 다시 서기 5·3.2초 → 8·5.5초, 반각 1.2·1.5 → 1.0·1.25 */
        bw: { dmg: 32 },   /* 되돌이 물결: 막는 탄이 절반이 된 만큼 물방울 피해 20 → 32 */
        fb: { cool: 4.5 },   /* 화염 고리: 막은 불꽃이 식는 초 0.8 → 4.5 */
        boss: { wbHp: 1, wbHp2: 1, wbRe: 8, wbRe4: 5.5, fbCool: 5 },   /* 보스전 막기 */
        dmgK: { sf_b: 0.66, sw_b: 1.0, se_b: 2.8, sd_a: 3.4, sd_b: 0.13 }, brK: { fire: 3.0, water: 2.45, elec: 0.88, wind: 1.32, dark: 0.85, blue: 1.17 }, br: { hk: 2, hk6: 3.5, chain: 0.3 }, pwK: { fire: 1.1, water: 0.8, elec: 1.1, dark: 1.06 },   /* 카드 · 하늘 숨결 · 하늘 길 보스전 숨결 배율 */
        desc: { sw_b: { 0: '앞쪽에 반원 물막이가 서서 1.4초마다 앞으로 물살을 밀어 낸다. 적 탄을 3발까지 막고, 부서지면 한동안 뒤에 다시 선다', 1: '막는 탄 +2' } } },
      own: { sf_a: 1, sf_b: 1, sw_a: 1, sw_b: 1, se_a: 1, sn_a: 1 },
      fa: { cd: 1.1, cd5: 0.95, dmg: 32, dmg2: 4, dmg6: 2, spread: 0.22, cone: 0.6, seek: 700, home: 2.6, spd: 520, r: 20, life: 1.3, boom: 90, boom3: 15, boomK: 0.7, emSpd: 420, emR: 10, emK: 0.3, emLife: 0.45, drawK: 7, drawB: 3.2, artA: 0.65 },   // 화염탄: boom = 터지는 반지름(× AR), boomK = 폭발 피해(맞은 피해 ×), em = 6단계 불씨
      fb: { R: 90, r: 34, dmg: 13, dmg3: 3, kb: 60, spin: 2.6, spin5: 3.6, blockK: 1.15, cool: 0.8, pulse: 2.5, pulseT: 0.4, pulseK: 2.2, pulseDmg: 0.6, drawK: 3.2 },   // 화염 고리: R = 궤도(× AR × rK, 옛 80의 1.3배), r = 불꽃 판정(옛 16의 2.1배), cool = 막은 뒤 식는 초, pulse = 6단계 불 파동 간격
      bf: { first: 1.5, every: 4, dur: 0.8, half: 0.35, len: 0.5, tick: 0.14, dmg: 30 },   // 화룡의 숨: len = 화면 짧은 쪽 × , half = 부채꼴 반각(약 20°)
      wa: { cd: 1.5, cd4: 1.15, hw: 110, hw3: 40, th: 55, spd: 360, life: 1.6, r0: 60, dmg: 20, dmg2: 8, dmg5: 12, kb: 260, gap: 0.3, drawK: 3.0 },   // 해일: hw = 띠 반폭(× AR), th = 띠 두께 반(× S)
      wb: { R: 110, half: 1.2, half3: 1.5, band: 25, hp: 5, hp2: 3, re: 5, re4: 3.2, dmg: 40, dmg5: 25, tick: 0.35, kb: 160, burstR: 1.4, burstK: 4, drawK: 3, surge: 1.4, surge5: 1.0, surgeR: 2.4, surgeT: 0.35, surgeK: 0.25 },   // 물 방벽: R = 반지름(× AR), half = 반각, hp = 막는 탄 수, re = 부서진 뒤 다시 서는 초
      bw: { range: 450, spd: 600, r: 12, life: 1.3, dmg: 20 },   // 되돌이 물결 물방울
      ea: { cd: 1.3, cd4: 0.95, dmg: 40, dmg2: 8, dmg5: 10, w: 26, spread: 0.2, over: 1.0, fork: 0.5, forkL: 0.3, stun: 0.3, show: 0.24 },   // 뇌창: w = 줄기 판정 반폭(× S), over = 화면 끝까지 거리 ×, fork = 6단계 갈래 각·길이(줄기 ×)
      be: { n: 6, len: 360, dmg: 24, fieldK: 1.3 },   // 뇌운 공명: 전기장 둘레에서 n 줄기, 길이(× S)
      na: { cd: 2.2, cd4: 1.7, hw: 120, hw3: 45, th: 45, spd: 420, life: 1.4, r0: 60, dmg: 12, dmg2: 6, dmg6: 0, kb: 900, kb5: 1400, trailT: 1, drawK: 4.2 },   // 돌풍 벽: hw = 벽 반폭(× AR), kb = 밀어내기(× S)
      cyc: { r: 1.25, pull: 130 },   // 회오리 소환(하늘 판): 크기 ×, 빨아들임(1부 85)
      dmgK: { sf_a: 0.115, sf_b: 0.58, sw_a: 0.4, sw_b: 0.9, se_a: 0.72, se_b: 2.4, sn_a: 0.38, sn_b: 0.3, sd_a: 2.2, sd_b: 0.085, sb_a: 0.2, sb_b: 4 },   // 카드 피해 배율(v52c: 화 2.19 수 2.42 뇌 0.59 풍 0.98 흑 0.62 청 0.95)
      roarR: 2.0, roarAim: { cone: 2.0 }, rbR: 1.3,   // 청룡 포효(1부 파도 엔진) 반지름 배율, 겨눔(바라보는 쪽 ±cone 안 R 안의 가장 가까운 적 쪽) — 하늘 판만
      brK54: { blue: 0.9 },   // v56: 새 청룡일 때 skill.brK 에 덮어씀(1.17 → 0.9). 동방칠수가 잡몹을 더 잡는 만큼 하늘 판 숨결을 낮춤. ?blue54 면 1.17 그대로
      ultB: { fire: { bossHit: 210, bossDps: 47 }, water: { bossHit: 185 }, elec: { bossHit: 17 }, wind: { bossDps: 200 }, dark: { bossHit: 185 }, blue: { bossDps: 120, hit: 34, fin: 102, clr: 85 } },   // v56 청룡 = 별자리마다 hit × 7 + 마지막 fin(모두 340), 별 둘레 clr 적탄 지움. bossDps 는 ?blue54 만   // v52c: 화 360·80 수 120 뇌 26 풍 40 흑 160 청 95   // 하늘 길 보스전 필살 조정값(SHOOT_DATA special 에 덮어씀, 2부 이야기 판은 그대로)
      ult: { fire: { hit: 0.7, dps: 0.25 }, water: { rise: 4.2 }, elec: { hit: 1.1 }, wind: { r: 950, dps: 2.2 }, dark: { dps: 1.05 }, blue: { w: 520, dps: 1.6, small: 0.3, big: 1.6, clr: 420, pair: 2 } },   // v56 청룡 = 작은 별 23(최대 체력 × small, 한 적에 pair 개까지)·큰 별 7(× big)·별이 내린 자리 clr 적탄 지움. w·dps 는 ?blue54 만   // v52c: 화 hit .9 dps .3 · 수 rise 1.3(차오름 초, dur 2.6 보다 길면 화면 일부만 쓸음) · 뇌 1.2 · 풍 r 620 dps .9 · 흑 .8 · 청 w 420 dps 1.0   // 하늘 판 필살 조정값(단계3). 예: fire: { dps: 0.35 }
      boss: { ringR: 34, fbR: 7, fbDraw: 4.2, wallR: 44, band: 4, wbHp: 2, wbHp2: 1 },   // 보스전 탄 막기(2부 화면 단위, 판정점 기준): 고리 반지름·불꽃 막는 반지름, 방벽 반지름·두께 반, 방벽 내구(막기만, 피해 없음)
      text: {
        sf_a: { name: '화룡 화염탄', icon: [0, 4], desc: ['바라보는 쪽의 적에게 큰 불덩이를 쏜다(살짝 따라감). 맞으면 터져 둘레에 불이 붙는다', '피해 증가', '폭발 범위 증가', '불덩이 +1', '더 자주 쏜다', '피해 증가, 터진 자리에서 불씨 3개가 튄다'] },
        sf_b: { name: '화룡 화염 고리', desc: ['큰 불꽃 둘이 몸 주위를 돌며 태운다. 불꽃에 닿은 적 탄은 타서 없어진다(막은 불꽃은 잠깐 식음)', '불꽃 +1', '피해 증가', '불꽃 +1', '더 빨리 돈다', '2.5초마다 고리에서 불 파동이 퍼진다'] },
        sw_a: { name: '해일', desc: ['바라보는 쪽으로 넓은 물마루가 밀려간다. 모든 적을 꿰뚫고 밀어내며 느리게 한다', '피해 증가', '물마루 폭 증가', '더 자주 친다', '피해 증가', '물마루가 두 줄로 밀려간다'] },
        sw_b: { name: '물 방벽', icon: [1, 3], desc: ['앞쪽에 반원 물막이가 서서 1.4초마다 앞으로 물살을 밀어 낸다. 적 탄을 5발까지 막고, 부서지면 잠시 뒤 다시 선다', '막는 탄 +3', '물막이 폭 증가', '더 빨리 다시 선다', '피해 증가, 물살이 더 자주 나간다', '부서질 때 물보라가 터진다'] },
        se_a: { name: '뇌룡 뇌창', desc: ['바라보는 쪽 화면 끝까지 곧은 번개 줄기를 꽂는다. 줄기에 닿은 적은 잠깐 마비된다', '피해 증가', '줄기 +1 (부채꼴)', '더 자주 쏜다', '피해 증가', '줄기 끝에서 번개가 세 갈래로 갈라진다'] },
        se_b: { desc: ['몸 주위에 먹구름 뇌운이 감돌아 안의 적에게 계속 전기 피해를 준다', '범위 증가', '피해 증가', '범위 증가', '피해 증가', '가끔 적을 마비시킨다'] },
        sn_a: { name: '풍룡 돌풍 벽', desc: ['바라보는 쪽으로 넓은 바람 벽이 밀고 나가 적을 꿰뚫고 크게 밀어낸다', '피해 증가', '벽 폭 증가', '더 자주 친다', '더 세게 밀어낸다', '벽이 지나간 자리에 1초 동안 바람길이 남는다'] },
        sn_b: { desc: ['적을 찾아다니며 세게 빨아들이는 큰 회오리를 부른다', '피해 증가', '크기 증가', '회오리 +1', '더 오래 남는다', '피해 크게 증가'] },
        sd_b: { name: '먹물 번짐', desc: ['적 무리에 먹물이 번져 끌어당기고 느리게 한다', '피해 증가', '크기 증가', '먹물 +1', '더 오래 · 더 느리게', '피해 크게 증가'] },
        sb_a: { desc: ['가까운 적 쪽으로 고개를 돌려 포효한다. 오색 음파 고리가 부채꼴로 멀리 퍼져 적을 밀어낸다', '피해 증가', '더 멀리 퍼진다', '더 자주 친다', '피해 증가', '두 번 친다'] },
      },
      bigiText: {
        fire: { name: '화룡의 숨', desc: '4초마다 바라보는 쪽으로 불을 뿜는다. 맞은 적은 불탄다' },
        water: { name: '되돌이 물결', desc: '물 방벽이 막은 적 탄이 물방울이 되어 가까운 적에게 되날아간다' },
        elec: { name: '뇌운 공명', desc: '뇌창이 전기장 안의 적을 지나면 전기장 둘레에서 번개가 여섯 갈래로 뻗는다' },
        wind: { desc: '돌풍 벽이 소환 회오리에 닿으면 합쳐져 회오리가 2초 동안 커진다' },
        dark: { name: '먹물 칼날', desc: '먹 칼날에 맞은 자리에 작은 먹물 번짐이 1초 생긴다' },
        blue: { desc: '포효 음파가 끝나는 자리에 오색 벼락이 한 줄기 떨어진다' },
      },
      riddle: { fire: '「불덩이와 불꽃 고리가 무르익으면, 용이 스스로 불을 뿜는다」', water: '「막아 낸 것은 물이 되어 되돌아간다」', elec: '「번개 창이 먹구름을 꿰뚫으면 구름이 울린다」', wind: '「벽처럼 부는 바람이 회오리를 만나면」', dark: '「칼날이 지난 자리에 먹이 번진다」', blue: '「포효가 멎는 자리에 하늘이 답한다」' } },
    // v37 하늘 판 강화 카드 최대 단계 pmax(1부는 5 그대로). 1~5단계는 1부와 같은 폭, 6~10단계는 pas[0], 11~15단계는 pas[1] 만큼 오름(빠른 호흡은 곱: 단계마다 × 값), 상한 cap
    pmax: 15,
    // v37 균형: 하늘 판 강화 카드 값 배율(1~15단계 모두에 곱함, 빠른 호흡은 지수에 곱함). 1부 값은 그대로 — 강화 쪽 빌드도 공격 쪽만큼 되게
    pasR: { maxhp: 2.1, speed: 1.2, magnet: 1, haste: 2.1, power: 2.5, area: 2.1, regen: 2.1, armor: 1.5, elem: 2.5, orbres: 1.8, surge: 1.2 },
    // v37(05b) 강화 카드 고비 효과: 하늘 판에서 5·10·15단계에 놀이가 달라짐 (1부에서는 없음). 글 = pasMs[카드][0·1·2], 숫자 = ms
    pasMs: {
      maxhp:  ['체력이 절반 아래로 떨어지면 2초 무적(30초마다)', '레벨이 오를 때 체력 15% 회복', '쓰러지면 한 번 체력 절반으로 일어선다'],
      speed:  ['바람길 빨라짐이 1.5배 오래 감', '크게 방향을 틀면 잠깐 무적(3초마다)', '지나간 자리에 바람 자국이 남아 적에게 피해'],
      magnet: ['경험치 +10%', '기운 조각을 주우면 필살 게이지도 참', '기운 조각을 주우면 가까운 적에게 번개'],
      haste:  ['필살 게이지가 1.5배 빨리 참', '숨결이 한 번 더 나감', '전용 기술 대기 시간 -20% 더'],
      power:  ['강적에게 피해 +25%', '10% 확률로 두 배 피해', '쓰러뜨린 적이 작게 터져 주위에 피해'],
      area:   ['숨결이 20% 커짐', '숨결 관통 +1', '숨결이 맞은 자리에 작은 폭발'],
      regen:  ['강적을 쓰러뜨리면 체력 10% 회복', '맞은 뒤 무적 시간 +0.3초', '체력 30% 아래면 회복 3배'],
      armor:  ['벼락 구름 피해 절반', '맞으면 주위 적 탄을 지움', '20초마다 방패 1겹'],
      elem:   ['숨결에 맞은 적에 속성 표식(4초) — 표식 적은 피해 +15%', '표식 적을 쓰러뜨리면 가까운 적 3마리에 표식이 번짐', '표식 적이 받는 피해 +45%로'],
      orbres: ['필살 피해 +25%', '필살이 끝나면 게이지 20% 돌려받음', '필살 지속 시간 +50%'],
      surge:  ['줍기 범위 안의 적에게 피해 +10%', '기운 조각을 주우면 짧은 기운 파동(0.5초마다)', '조각 10개를 주울 때마다 큰 기운 폭발'],
    },
    ms: { hpInvAt: 0.5, hpInv: 2, hpInvCd: 30, lvHeal: 0.15, revive: 0.5, windK: 1.5, turnInv: 0.4, turnCd: 3, trailDmg: 14, trailR: 55, xpK: 1.1, gemGauge: 0.15, gemZap: 30, gemZapCd: 0.25,
      gemZapR: 420, gaugeK: 1.5, skHaste: 0.8, eliteK: 1.25, crit: 0.1, boomDmg: 20, boomR: 70, brSize: 1.2, brBoom: 0.4, brBoomR: 50, eliteHeal: 0.1, invPlus: 0.3, lowAt: 0.3, lowRegen: 3, boltK: 0.5,
      clearR: 130, shieldEvery: 20, armorCap: 0.6, markT: 4, markK: 1.15, markK15: 1.45, markN: 3, markR: 300, ultK5: 1.25, ultBack: 20, ultDur15: 1.5, surK: 1.1, pulseCd: 0.5, pulseR: 140, pulseDmg: 14,
      burstN: 10, burstR: 320, burstDmg: 50 },
    pas: { maxhp: [0.10, 0.05], speed: [0.03, 0.02], magnet: [0.15, 0.10], haste: [0.97, 0.98], power: [0.06, 0.04], area: [0.05, 0.03], regen: [0.001, 0.0006], armor: [0.03, 0.01], elem: [0.05, 0.03], orbres: [0.04, 0.02], surge: [0.1, 0.05] },
    form: { fire: 'fire', water: 'water', elec: 'elec', wind: 'wind', dark: 'wind', blue: 'water' },   // 1부 엔진 속성(카드 보너스·기운): 흑룡은 바람, 청룡은 물 — 불(주황) 효과가 흑룡을 덮지 않게
    // v34 홈에서 바로 시작: 1부 빌드 없이 Lv 1 + 숨결 → 레벨이 빨리 오름. 적 체력은 시작에 낮고 ramp 초에 걸쳐 보통 값으로
    home: { lv: 1, xp: 1, needShift: 4, dmg0New: 0.04, hp1New: 0.14, needB0: 36, needBPow: 2.5, need6K: 1.5, hpB: 0.15, dmgB: 0.6, secK: [0.98, 0.97, 0.99, 1.22, 0.99, 1.04], hp0: 0.012, hp1: 0.2, pow: 1.3, ramp: 300, dmg0: 0.18, rate0: 0.35, cap0: 0.3, gainDiv: 1.6 },
    // Y (v40 후보): needShift = 하늘 판 필요 경험치 곡선을 몇 레벨 밀지. 하늘 판 n레벨에 필요한 양 = 옛 (n+4)레벨 양. 0 = v39. 이어 옴(cont)도 같은 곡선을 씀
    cont: { hp0: 0.45, hp1: 0.75, pow: 1, ramp: 240, dmg0: 0.5, rate0: 0.5, cap0: 0.5, gainDiv: 0.4, hpX: 9.0, dmgX: 3.0, secR: [0.9, 0.92, 1, 1.12, 1.25, 1.45],
      drK: { fire: 0.61, water: 1.56, elec: 0.73, wind: 0.9, dark: 1.07, blue: 1.5 }, swapK: 1 },
      /* v38(01b): drK = 이어 옴 용별 적 체력 배율(1부 강화와 용 기술 궁합 차이), swapK = 교체 새 카드 = 내려놓은 단계 × swapK */   /* v37(06h): 이어 옴 = 1부 강화 5칸을 들고 와 훨씬 셈 → 적 체력·피해 배율, secR = 이어 옴만 구간 기울기 */   // v37 ②: 이어 옴도 홈 시작과 같은 흐름(home 값·느린 곡선·용 기술)에 1부 강화·레벨을 들고 옴 → 적 체력 × hpX · 피해 × dmgX 로 맞춤   // gainDiv 0.4: 1부 경험치 곡선이라 Lv42 에서 3~4 레벨만 올라 정산이 바닥값 가까이 → 오른 레벨 ×2.5 로 셈. v34 1000년 이어하기(1부 빌드): 처음엔 적을 덜·약하게 → 240초에 다 참
    goldK: 1.15,   // 하늘 판 골드 배율(보스 골드 제외). v34 봇: 1부 성장 최대 약 333/분, 하늘 판+보스 약 190/분(0.57배) → ×1.15 로 약 0.62배
    assist: { every: 3, k: 0.006 },   // 봇 v34_boss_cal2: 0.012 는 보스전이 53~56초로 짧아짐   // 보스전 보조 공격: 가장 높이 올린 공격 카드 2장 → 3초마다 보스 최대 체력 × k × 카드 레벨/6
    wind: { n: 3, len: 2600, w: 420, boost: 1.6, dur: 2 },   // 바람길: 지나가면 2초 동안 1.6배 빠름
    gaugeKill: 0.4, gaugeSec: 0.8, gaugeStart: 100,          // 필살 게이지 (2부처럼 처음엔 가득)
    // 필살기 (용마다 2부 필살기를 하늘 판에): k = 화면 안 적 최대 체력에 대한 피해 비율, 강적은 × elite
    ULT: { fire: { kind: 'firesea', name: '불바다', dur: 1.6, hit: 0.9, dps: 0.3 }, water: { kind: 'tide', name: '해일', dur: 2.6, rise: 1.3, hit: 1.1 },
      elec: { kind: 'storm', name: '번개 폭풍', dur: 2.0, every: 0.1, hit: 1.2, r: 260 }, wind: { kind: 'shield', name: '회오리 방패', dur: 4.5, r: 620, dps: 0.9 },
      dark: { kind: 'vortex', name: '먹 소용돌이', dur: 2.2, r: 1500, dps: 0.8, ahead: 1000 }, blue: { kind: 'beam', name: '오색 광선', dur: 3.0, w: 420, len: 3800, dps: 1.0 } },
    eliteK: 0.15,
    // 보스전 화력 정산 (탄 단계·피해·목숨·게이지) — 바닥값: 탄 2단계·피해 1.0·목숨 3
    boss: { lv3: 6, dmgPerLv: 0.05, dmgCap: 1.6, lives: 3, heartLv: 3, livesMax: 4, orbs: [0, 12, 26], hpK: 1.3 },   // v34: hpK 는 구간마다 SEC[si].hpK 를 씀(이 값은 안 씀)   // 목숨: 3, '강한 심장' Lv3 이상이면 +1 (기획안의 '체력 절반 아래면 2'는 둔한 봇 깸 35% → 12% 로 너무 가혹해 뺌 — 보고서). hpK 1.3 = 큰 도깨비 체력 3,600 → 4,680 (봇 v31_boss_k13: 실제 흐름의 보통 정산(탄 3·피해 ≈1.5) 62~70초, 바닥값 121초·잘 피하면 100% 깸)
    start: { lv: 42 },   // (v31 시험판 값 — v34 부터 안 씀: 홈 시작은 home.lv)
  };

  // ---------- 조사_히든: 히든 기술 7종 (판정·그리기는 js/hidden.js, 이 표가 손잡이 전부. ?nohidden = 모두 끔) ----------
  // 1부: 증기 폭발·불바람(복합 카드, 불벼락과 같은 규칙) · 용꼬리 회오리(각성, 각성과 같은 규칙) · 삼재 합일(한 판에 각성 둘, 조건 숨김)
  // 하늘 판: 용의 비기(용마다 문턱 bigi) · 고비 공명(이번 판 ★고비 2번) · 구름 타기(바람길 12초 안 2번). cap = 한 판에 1부·하늘 판 각각 최대 개수
  // X2 하늘 길 무한(보스를 잡아도 끝나지 않고 같은 구간을 다시 돎). 주소 ?noendless2 = 끔(v41 그대로)
  //  바퀴 배율 = 값^(깬 바퀴 수): 1바퀴째는 1(그대로), 2바퀴째 ×값, 3바퀴째 ×값² …
  //  hp = 하늘 판 적 체력, dmg = 하늘 판 적 피해(부딪힘·탄), boss = 보스 체력, spd = 적 탄 빠르기(하늘 판·보스전 모두). notice = 'N바퀴째' 알림 초, inv = 그동안 무적 초
  // v45 속성 조합(복합 카드 4종): pity = 뽑기 후보가 된 뒤 이 번째 고르기 안에 한 번은 보여 줌(한 번 보이면 끝, 그 뒤는 무게 2.2), seal = 얻을 때 낙관 초, eff = 낙관의 효과 한 줄, riddle = 비법서 '???' 수수께끼(증기 폭발·불바람은 HIDDEN.hint)
  const COMBO = { pity: 3, seal: 3.2, slots: 2, mul: 0.85,   // v70: slots = 조합 전용 칸 수(공격 칸 MAX_WEAPONS 와 따로), mul = 1부 조합 넷의 피해 배수(칸이 는 만큼 쉬워진 것을 되돌림)
    eff: { plasma: '적 무리 한가운데 큰 폭발', storm: '먹구름이 적을 쫓으며 비와 번개', steam: '김 구름에 불꽃을 맞히면 증기 폭발!', firewind: '바람이 지나간 자리에 불길' },
    riddle: { plasma: '「불길 속에 벼락이 떨어지면 하늘이 터진다」', storm: '「먹구름이 물을 머금고 번개를 품는다」' } };
  // v47 까치의 소문: 기운 터를 풀면 p 확률로 아직 못 찾은 비법 하나를 돌려 말해 줌(miss 번 연달아 꽝이면 다음은 꼭, 한 판 perRun 번까지). held = 지금 든 기술과 이어진 비법의 무게. 들은 것은 save().rumor(비법서 '???' 칸에 남음)
  const RUMOR = { p: 0.3, miss: 3, perRun: 2, held: 3, lead: '까치가 소곤댄다. ', text: {
    s_tailX: '「꼬리와 심장을 꾸준히 단련한 뱀이 있었대. 한번 휘돌면 날아오던 화살도 떨어졌다나.」',
    s_clawX: '「이빨만 갈고 또 간 뱀이 있었지. 나중엔 사방을 한꺼번에 물더래.」',
    s_fireballX: '「작은 불씨도 큰 기운을 만나면 해만 해진다더라.」',
    s_waterboltX: '「숨을 가쁘게 몰아쉬던 뱀이 물방울을 창처럼 쏘았대.」',
    s_lightningX: '「번개를 부르던 뱀이 바람처럼 빨라지니, 하늘이 통째로 울었다지.」',
    s_gustX: '「상처가 절로 아무는 뱀 곁에선 바람도 좀처럼 그치지 않더래.」',
    s_orbitX: '「비늘이 쇠처럼 단단한 뱀만이 해를 몸에 두를 수 있대.」',
    s_plasma: '「불과 벼락을 똑같이 아낀 뱀이 있었어. 그 하늘은 밤에도 환했다지.」',
    s_storm: '「물장구치던 뱀이 벼락까지 배우니 먹구름이 졸졸 따라다녔대.」',
    s_steam: '「불과 물을 함께 품은 뱀 곁엔 뿌연 김이 피어올랐대. 거기 불똥이 튀니 펑!」',
    s_firewind: '「바람 부는 날엔 불장난하지 말랬지? 그 뱀은 거꾸로 했대.」',
    h_trinity: '「한 가지를 끝까지 익힌 뱀은 많아. 두 가지를 익힌 뱀은… 세 기운이 먼저 알아보더래.」' } };
  const ENDLESS2 = { on: true, hp: 3.0, dmg: 2.5, boss: 1.4, spd: 1.15, notice: 2.4, inv: 2.4 };   // v43 바퀴 봇 맞춤(X2 처음 값 1.4·1.15·1.35·1.06 은 보통 봇이 15바퀴를 넘김). 죽는 곳은 거의 하늘 판 → hp·dmg 가 바퀴 수, boss 는 보스전 길이(엽전/분)를 정함. 바퀴마다 곱함, 1바퀴째 = 1
  const HIDDEN = {
    cap: 2,
    // v44 힌트: riddle = 비법서 '???' 칸의 수수께끼(찾으면 정확한 조건으로 바뀜). near = 판 안 진행 알림(조건 절반쯤, 판마다 기술별 1번, 이미 비법서에 있으면 안 띄움). 문턱·효과와 무관(글만)
    hint: { t: 3.4, gap: 0.6, known: false, triEff: '이따금 세 속성 고리가 퍼져 적을 친다',
      riddle: { steam: '「불과 물이 함께 깊어지면 김이 서리고, 그 김에 불이 닿으면 터진다」', firewind: '「바람이 불씨를 머금고 달린다」', tailX: '「꼬리를 끝까지 단련한, 심장이 강한 용」', trinity: '「두 기술이 끝에 이르면, 세 기운이 화답한다」',
        bigi: '「{d}의 두 재주와 숨결이 모두 무르익으면 서로 맞물린다」', res: '「한 판에 ★고비를 두 번 넘으면 기운이 공명한다」', cloud: '「바람길을 숨 돌릴 틈 없이 잇달아 타면」' },
      near: { steam: '불과 물이 만나면 김이 서린다…', firewind: '바람이 불씨를 만나면…', tailX: '꼬리를 끝까지 단련하고 심장이 강하면…', trinity: '기술 하나가 끝에 이르렀다. 하나 더…',
        bigi: '{d}의 비기가 가까워진다…', res: '★고비를 한 번 더 넘으면…', cloud: '바람길을 잇달아 타면… {s}초' } },
    skills: {
      steam:    { el: 'fire', el2: 'water', icon: [1, 9], name: '증기 폭발', max: 5, kind: 'w', req: { fire: 3, water: 3 }, req50: { fire: 3 }, wt: 2.2, wt50: 0.55, hid: 1, desc: ['[불꽃+물] 큰 김 구름이 두세 개씩 피어오른다. 불꽃을 맞히면 펑 터져 둘레를 밀어낸다. 불타는 적이 물에 맞아도 터진다', '터지는 범위 증가', '피해 증가', '김 구름이 세 개씩 더 자주 피어오른다. 불타는 적이 물에 맞을 때도 더 자주 터진다', '화상 +1초, 김이 한 번 더 퍼진다'] },
      firewind: { el: 'fire', el2: 'wind',  icon: [0, 1], name: '불바람',   max: 5, kind: 'w', req: { fire: 3, wind: 3 }, hid: 1, desc: ['[불꽃+바람] 돌풍·회오리가 지나간 자리와 바람에 맞은 자리에 불길이 남는다', '불길이 더 오래 남는다', '피해 증가', '회오리가 불씨를 던진다', '피해 크게 증가'] },
      tailX:    { el: 'none', icon: [0, 2], name: '용꼬리 회오리', max: 1, kind: 'w', base: 'tail', with: 'maxhp', hid: 1, desc: ['[각성] 5초마다 꼬리가 몸 둘레를 크게 휘돌아 적을 밀어내고, 꼬리에 닿은 적 탄을 지운다'] },
    },
    // 증기 폭발: 단계별 [1,2,3,4,5]
    steam: { r: [76, 92, 92, 92, 92], dmg: [16, 16, 23, 23, 23], r50: [62, 80, 80, 80, 80], dmg50: [18, 18, 26, 26, 26], cd: [2.0, 2.0, 2.0, 1.2, 1.2], gcd: 0.45, kb: 180, burnPlus: 1, again: 0.25,
      // v50 증기 구름: 카드가 있는 동안 every 초마다(카드 4단계부터 every4 초, 처음은 first 초) 하나, 동시에 max 개까지, life 초 뒤 사라짐. r = 구름 크기(불이 닿는 반지름), near·far = 주인공에게서 떨어지는 거리. 불 공격이 닿으면 위 범위·피해·밀기로 터지고 gcd 를 함께 씀
      // plasmaAll: true = 불벼락 폭발이 (불·번개 어느 쪽이 나오든) 구름에는 항상 반응 — 제안만, 승인 전이라 꺼 둠
      // v53 가시성: n 개씩(4단계부터 n4 개) every 초마다(4단계부터 every4), 동시에 max 개(4단계부터 max4)까지. r = 구름 가로 반지름(그림 = 판정), ry = 세로/가로(판정도 타원), gap = 구름 사이 최소 거리(×r), spread = 적 쪽 각도 흩음(라디안), tries = 자리 찾기 횟수(4번째부터는 아무 방향)
      //  grow = 피어오르는 초, fade = 사라지기 전 옅어지는 초, boomT = 터짐 그림 초, txtN = 판마다 처음 몇 번 '증기 폭발!' 글, shake = 흔들림(효과 약하게면 없음)
      cloud: { every: 8, every4: 7, n: 2, n4: 3, first: 1.5, max: 4, max4: 4, life: 11, r: 72, ry: 0.8, near: 80, far: 170, gap: 1.9, spread: 1.4, tries: 8, grow: 0.4, fade: 2, boomT: 0.5, txtN: 3, shake: 0.12, plasmaAll: false },
      cloud50: { every: 6, every4: 4.5, first: 1.5, max: 3, life: 12, r: 48, near: 60, far: 120, plasmaAll: false },   // ?steam50 = v50~v52 값
      txt50: { d0: '[불꽃] 김 구름이 피어오른다. 불이 닿으면 퍽 터져 둘레를 밀어낸다. 불타는 적이 물에 맞아도 터진다', d3: '김 구름이 더 자주 피어오른다. 불타는 적이 물에 맞을 때도 더 자주 터진다', eff: '김 구름에 불이 닿으면 퍽 터짐',
        riddle: '「불이 깊어지면 김이 서리고, 그 김에 불이 닿으면 터진다」', near: '불이 조금만 더 깊어지면 김이 서린다…', rumor: '「불을 아끼던 뱀 곁엔 뿌연 김이 피어올랐대. 거기 불똥이 튀니 퍽!」' } },
    // 불바람: gap = 불길 사이 거리(×반지름), life 불길 시간, tick = 피해 간격, ember = 4단계 불씨(cd초)
    firewind: { r: 26, gap: 1.3, life: [1.2, 1.7, 1.7, 1.7, 1.7], dmg: [5, 5, 7, 7, 10], tick: 0.3, max: 36, hitGap: 0.3, ember: { cd: 1.8, dmg: 14, range: 420 } },
    // 용꼬리 회오리: every 초마다(빠른 호흡 적용), r = 꼬리 6단계 반지름 ×, dmg = 꼬리 6단계 피해 ×, 지우는 탄은 꼬리가 지나간 각도 안
    tailX: { every: 5, r: 1.4, dmg: 1.5, kbNew: 250, dur: 0.38, sweep: 4.71 },   // v40 W: kbNew = 1부 밀어내기(v39 는 640)
    // 삼재 합일: every 초마다 세 속성 고리, dmg = 기본 피해 × k
    trinity: { every: 15, first: 3, dmg: 40, k: 1.5, r: 270, gap: 0.2, dur: 0.45, band: 34, pre: 0.6 },   // v47: 30 → 15초. pre = 터지기 전 구슬이 모이는 초(표시만)
    sky: {
      // 용의 비기 문턱: 전용 ⓐ·ⓑ 각각 ab 이상 + 둘의 합 sum 이상 + 숨결 br 이상 (v38z_sky_nm/cl/ct_attr 판 끝 단계로 맞춤: 용마다 약 15~30%)
      bigi: {   // v41 Y: nw = 새 문턱 [ab, sum, br] (하늘 판 성장을 늦춘 만큼 낮춤). 옛 ab·sum·br 자리에 (hidden.js init 에서 바꿔 씀)
        fire:  { ab: 4, sum: 8,  br: 3, nw: [3, 6, 2], name: '불고리 관문', desc: '화룡 불씨탄이 불꽃 고리를 지나면 불덩이가 커지고 1마리 더 꿰뚫는다' },
        water: { ab: 4, sum: 10, br: 4, nw: [3, 8, 3], name: '용소 물길',   desc: '물방울 창에 맞은 적이 가까운 소용돌이 쪽으로 끌려간다' },
        elec:  { ab: 3, sum: 7,  br: 4, nw: [2, 5, 3], name: '뇌운 연쇄',   desc: '연쇄 번개가 전기장 둘레(반지름 1.3배 안)의 적을 맞히면 두 번 더, 두 배 멀리 튄다' },
        wind:  { ab: 4, sum: 9,  br: 3, nw: [3, 6, 2], name: '회오리 합류', desc: '돌풍이 소환 회오리에 닿으면 합쳐져 회오리가 2초 동안 커진다' },
        dark:  { ab: 3, sum: 6,  br: 6, nw: [2, 4, 5], name: '먹 늪 칼날',  desc: '먹 칼날에 맞은 자리에 작은 먹 늪이 1초 생긴다' },
        blue:  { ab: 3, sum: 9,  br: 3, nw: [2, 7, 2], name: '포효 낙뢰',   desc: '포효 충격파가 끝나는 자리에 오색 벼락이 한 줄기 떨어진다' },
      },
      bigiK: { fireR: 1.3, firePierce: 1, waterPull: 420, waterR: 560, waterCd: 1.0, elecJumps: 2, elecR: 380, elecFieldK: 1.3, windR: 1.5, windT: 2, darkR: 40, darkT: 1, darkDmg: 4, darkCd: 0.3, blueDmg: 28, blueR: 70 },
      // 고비 공명: 이번 판에 넘긴 ★고비 두 번의 갈래 짝 → 여섯 가지 중 하나
      groups: { power: 'atk', area: 'atk', elem: 'atk', maxhp: 'def', regen: 'def', armor: 'def', speed: 'flow', magnet: 'flow', haste: 'flow', orbres: 'flow', surge: 'flow' },
      res: {
        'atk+atk':   { id: 'cut',   name: '비늘 칼', desc: '숨결 다섯 발마다 한 발이 2마리 더 꿰뚫는다' },
        'def+def':   { id: 'guard', name: '금강',    desc: '15초마다 다음 한 번 맞는 피해가 반으로' },
        'flow+flow': { id: 'wind',  name: '바람 마음', desc: '바람길이 하나 더 생긴다' },
        'atk+def':   { id: 'rage',  name: '역린',    desc: '맞으면 0.5초 동안 숨결 피해 +30%' },
        'atk+flow':  { id: 'surge', name: '기세',    desc: '강적을 쓰러뜨리면 필살 게이지 +10' },
        'def+flow':  { id: 'road',  name: '구름 걸음', desc: '바람길을 탄 동안 받는 피해 -30%' },
      },
      resK: { cutN: 5, cutPierce: 2, guardEvery: 15, guardK: 0.5, windPlus: 1, rageT: 0.5, rageK: 1.3, eliteGauge: 10, roadK: 0.7 },
      // 구름 타기: win 초 안에 바람길 두 번 → dur 초 동안 적 탄이 몸을 지나감. 한 판 max 번, 다시 쓰기 cd 초. 보스전(마주침 뒤)에는 없음
      cloud: { win: 12, dur: 3, max: 3, cd: 20 },
    },
  };
  // v65 1차(난이도·누적 성장). 배수는 모두 1부에서만(하늘 길·끝없는 길에는 우두머리 배수·공부 없음)
  //  boss = 단계(100·300·550·800·1000년)별 우두머리 배수: hp 체력 · dmg 공격 · act 다음 공격까지 빠르기 / ring = 체력이 at 아래면 every 초마다 탄 고리 n 발(warn 초 전에 먹 고리로 예고)
  //  cards = 관문에서 멈춘 뒤 고를 수 있는 카드 수 / deep = 깊은 수련(단마다 per, 값 costs) / study = 관문 공부(단마다 그 우두머리에게 주는 피해 +hit, 그 싸움 동안 받는 피해 −arm)
  //  insight = 깨달음 엽전: 관문 우두머리 체력을 깎은 몫 × k × 그 판 벌이(절반 깎으면 +20%) / help = 같은 우두머리에게 n 판 이어 지면 공부를 1단 높게 침 / gift = 옮길 때 이미 닿은 관문에 주는 공부 단
  const GROW = {
    boss: { hp: [1.04, 2.8, 4.2, 3.2, 1.8], dmg: [1.0, 1.35, 1.5, 1.3, 1.1], act: 1.25 },
    b71: { gold: 15, rk: [1.6, 1.9, 2.0, 1.1, 0.9], touch: [1, 0.8, 0.65, 1, 1], rest: [2.4, 1.6], dmg: [0.4, 0.5, 0.4, 0.4, 0.4] }, // v71b 우두머리 패턴: 패턴 사이 쉼(초, 최소·덤 / act), 패턴 피해 배율(단계마다)
    ring: { at: 0.5, every: 3, first: 0.6, warn: 0.5, n: [6, 8, 8, 10, 12] },
    cards: 3, bossAt: 0.7,   // bossAt = v71 그 단계 년수가 이만큼 찼을 때 우두머리가 나옴(한 단계에 한 번)
    carry: { year: 100, chest: 2, xp: 4 },   // v74d xp = 미뤄 둔 경험은 다음 탄 시작 레벨에서 이만큼 레벨치까지(?v74x = 끔) · v74c 관문에서 미뤄 두었다가 우두머리를 잡은 뒤 한꺼번에 들어오는 몫의 한도: year = 넘친 세월(년), chest = 카드 3번 뒤 주운 상자(개). 넘는 몫은 버림. ?v74h = 끔
    deep: {
      fang2: { name: '어금니', icon: [4, 1], per: 0.2, desc: (n) => `공격 +${n * 20}%`, costs: [450, 650, 900, 1290, 1830, 2600, 3690, 5240, 7440, 10560] },
      vit2: { name: '껍질', icon: [0, 15], per: 0.25, desc: (n) => `체력 +${n * 25}%`, costs: [450, 650, 900, 1290, 1830, 2600, 3690, 5240, 7440, 10560] },
      hard: { name: '단단함', icon: [1, 3], per: 0.04, desc: (n) => `받는 피해 −${n * 4}%`, costs: [750, 1280, 2160, 3690, 6270] },
    },
    study: { hit: 0.3, arm: 0.1, name: ['왕지네', '늙은 범', '도깨비 장군', '다섯꼬리 여우', '천 년 우두머리'], year: [100, 300, 550, 800, 1000],
      costs: [[50, 65, 95, 130, 185], [200, 280, 390, 550, 770], [800, 1120, 1570, 2200, 3070], [2250, 3150, 4410, 6180, 8650], [4690, 6560, 9190, 12860, 18000]] },
    insight: 0.4, help: 5, gift: 3,
    // v66 ? 안내 글. 값(+6% 같은 것)은 적지 않음 — 화면이 desc·per·hit·arm 에서 읽어 만든다
    tip: {
      vit: '어느 판에서나 몸이 튼튼해지는 강화예요', fang: '어느 판에서나 모든 기술이 세지는 강화예요', wing: '어느 판에서나 빨리 움직이는 강화예요',
      wisdom: '레벨이 더 빨리 오르는 강화예요', greed: '천 년 버티기를 마치고 받는 엽전이 느는 강화예요', reroll: '마음에 안 드는 카드를 다시 뽑는 강화예요',
      fang2: '천 년 버티기에서만 공격이 크게 세지는 강화예요', vit2: '천 년 버티기에서만 체력이 크게 느는 강화예요', hard: '천 년 버티기에서만 덜 아프게 맞는 강화예요',
      study: '(이름) 싸울 때만 힘이 나는 강화예요',
      deepAll: '천 년 버티기에서 늘 힘이 나요. 하늘 길에는 안 붙어요', studyAll: '우두머리마다 따로 배워요. 그 우두머리와 싸울 때만 힘이 나고, 그 우두머리를 한 번 만나면 열려요',
    },
  };
  // X1 무한 모드(1000년 뒤에도 판이 이어짐). 1000년 전에는 하나도 쓰지 않음. 주소 ?noendless = 끔(1000년에 끝, v39 그대로)
  //  적 세기 시계: 1000년을 넘기면 DIFFICULTY 를 '실제 초' 대신 tStart + (넘긴 뒤 실제 초) × rate 로 잰다 → 1000년에 언제 닿았든 같은 세기(벽 740초 바로 앞)에서 시작해 같은 빠르기로 벽을 오른다
  //  hp·dmg·spd = 그 위에 더 곱하는 배율 1 + a·m + b·m² (m = 넘긴 뒤 실제 분, 지금은 0 = 안 씀). batchEvery = 몇 초마다 한 번에 나오는 수 +1 (0 = 안 씀). eliteEvery·bossEvery·swarm = 무한 구간의 강적·우두머리·포위 습격 간격(초)
  const ENDLESS = { on: true, notice: 2.4, inv: 1.5, tStart: 580, rate: 0.6, hp: [0, 0], dmg: [0, 0], spd: [0, 0], batchEvery: 0, eliteEvery: 40, bossEvery: 100, swarm: 22,   // v42 봇 200판(표준, 틈 0.5): 넘긴 22판 중앙값 1,209년 · 1,500↑ 1판(4.5%) · 넘자마자 60초 안 죽음 4판. (660·0.5 = 1,135년 / 660·0.4 = 1,140 / 580·0.4 = 1,188이나 1,500↑ 16%)
    names: [[1000, '천년 묵은 이무기'], [1200, '구름 부르는 이무기'], [1500, '하늘 문 앞의 이무기'], [2000, '전설 속 이무기']] };   // names: 이 년수부터 이 이름(HUD·결과). 바뀔 때 띠 알림
  return { P67, GROW, RUMOR, COMBO, PUSH1, STORY, STORY_RULE, ENDING, QUEST, STAGES, WIN_YEAR, WIN_NAME, MAIN_BONUS, ELEMENTS, SKILLS, MAX_WEAPONS, MAX_PASSIVES, TIER, ENEMIES, BOSSES, BOSS_EVERY, ELITE_EVERY, DIFFICULTY, DECOR,
    META_UPGRADES, MISSIONS, DEX_REWARD, GOLD, WIN_GOLD, LUCK, KI, ORB_QUEST, ORBS, DRAGONS, DRAGON_REWARD, XP_NEED, LV_CAP, LV_BONUS, MID, CHARMS, NOVICE, ADS, CHARM_SLOTS, CHARM_FROM_RUN, KI_BUY, SURYEON, POUCH, ORB_BUY, SHOP, ENDLESS2, SKY, EARLY, HIDDEN, ENDLESS };
})();
