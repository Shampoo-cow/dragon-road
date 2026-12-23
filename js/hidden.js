/* 용이 되는 길 — 히든 기술 7종 (조사_히든, v38_a1 위에 덧붙임)
   숫자·이름은 data.js 의 HIDDEN 표에만 있다. game.js 에는 부르는 줄(HID.xxx)만 있다.
   ?nohidden = 모두 끔: init 이 null 을 돌려주고 카드도 넣지 않으므로 같은 씨앗이면 원래 판과 같다.
   1부: 증기 폭발(steam) · 불바람(firewind) · 용꼬리 회오리(tailX) · 삼재 합일(trinity, 조건 숨김)
   하늘 판: 용의 비기(bigi) · 고비 공명(res) · 구름 타기(cloud)
   표현 원칙: 면을 칠하지 않고 먹선·테두리만, 짧게(0.25~0.45초) 사라짐, 적 탄 아래(그리기 순서)에 그림. */
window.HIDDEN = (() => {
  'use strict';
  const TAU = Math.PI * 2,
    OFF = /[?&]nohidden(=|&|$)/.test(location.search);
  const MISTCAP = 6; // v50: MISTCAP = 값 표에 크게 적어도 넘지 않는 구름 수(성능)
  const ST50 = /[?&]steam50(=|&|$)/.test(location.search),
    STN = !ST50; // v53: ?steam50 = v50~v52 증기 폭발(재료 불꽃 3, 구름 한 개씩·작게). STN = 새 규칙(불꽃 3 + 물 3, 큰 구름 두세 개씩, 잘 보이는 터짐)
  let A = null,
    H = null,
    D = null;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const ang = (a, b) => {
    let d = (a - b) % TAU;
    if (d > Math.PI) d -= TAU;
    if (d < -Math.PI) d += TAU;
    return d;
  };
  const EL4 = ['fire', 'water', 'elec', 'wind'],
    ELC = { fire: '232,88,42', water: '47,111,192', elec: '217,165,20', wind: '47,154,120', none: '60,52,46' };
  const MS = [5, 10, 15],
    OBANG = ['42,92,168', '178,48,36', '214,168,42', '236,230,216', '38,32,28']; // 오방색: 청·적·황·백·흑
  // 맞힌 적 집합(Set)에 새 적이 들어오면 알려 줌 — 하늘 판 비기(수룡·흑룡)가 game.js 를 고치지 않고 '맞은 순간'을 알기 위해
  class HitSet extends Set {
    constructor(src, cb) {
      super(src);
      this.cb = cb;
    }
    add(e) {
      const n = this.size;
      super.add(e);
      if (this.cb && this.size > n) this.cb(e);
      return this;
    }
  }

  // ---------- 상태 (판마다 새로: 1부 = G.hid, 하늘 판 = G.sky.hid) ----------
  const G = () => A.G;
  const st1 = () => {
    const g = G();
    return (
      g.hid ||
      (g.hid = {
        on: {},
        got: [],
        q: [],
        fl: [],
        fx: [],
        dots: [],
        rings: [],
        seal: null,
        n: {},
        lore0: Object.assign({}, A.save().lore || {}),
        stG: 0,
        fwG: 0,
        fwT: 0,
        tx: 0,
        spin: null,
        tri: 0
      })
    );
  };
  const stS = () => {
    const K = G().sky;
    if (!K) return null;
    if (!K.hid) {
      const base = {};
      for (const k in G().skills) {
        const d = D.SKILLS[k];
        if (d && d.kind === 'p') base[k] = G().skills[k];
      }
      K.hid = {
        got: [],
        cross: [],
        seen: {},
        base,
        swDone: 0,
        wn: K.windN || 0,
        wt: [],
        cl: { t: 0, n: 0, cd: 0 },
        chk: 0,
        cutN: 0,
        rage: 0,
        guard: 0,
        el0: G().eliteKills || 0,
        bigi: null,
        res: null,
        dots: [],
        n: {}
      };
    }
    return K.hid;
  };
  const lv = (k) => A.lvOf(k),
    cnt = (s, k) => {
      s.n[k] = (s.n[k] || 0) + 1;
    }; // cnt = 시험용 발동 횟수(숫자에 영향 없음)
  const AR = () => {
    const g = G();
    return g.stat.area * g.S * (1 + 0.04 * g.p.stage);
  };
  // 알림은 낙관 하나만: 같은 때 뜬 '비법서에 새 기록'·'기술 각성!' 토스트는 감추고, 처음 찾았으면 낙관 안에 한 줄로
  function quietToast() {
    const t = document.getElementById('toast');
    if (!t || t.style.display !== 'block' || !/비법서에 새 기록|기술 각성/.test(t.textContent)) return false;
    const isNew = /비법서에 새 기록/.test(t.textContent);
    t.style.display = 'none';
    return isNew;
  }
  function loreKey(key) {
    const sv = A.save(),
      L = sv.lore || (sv.lore = {});
    if (L[key]) return false;
    L[key] = 1;
    return true;
  } // learnLore 와 같은 기록, 토스트만 없음
  function seal(name, sub, isNew, eff) {
    const s = G().sky ? stS() : st1();
    if (quietToast()) isNew = true;
    s.seal = {
      name,
      sub: sub || '',
      note: isNew ? '비법서에 새로 기록' : '',
      eff: eff || '',
      t: eff ? D.COMBO.seal : 2.6,
      d: eff ? D.COMBO.seal : 2.6
    };
    A.sfx('evo');
  }
  // v45: 불벼락·폭풍우도 그 판에서 처음 얻을 때 낙관(히든이 아니므로 s.on·s.got 에는 넣지 않음 — 히든 개수·판 기록 그대로)
  function gotC(k) {
    const s = st1(),
      c = s.cb || (s.cb = {});
    if (c[k]) return;
    c[k] = 1;
    seal(D.SKILLS[k].name, '복합 카드', !s.lore0['s_' + k], D.COMBO.eff[k]);
  }
  function got1(k, name) {
    const s = st1();
    if (s.on[k]) return;
    s.on[k] = 1;
    s.got.push(k);
    if (D.SKILLS[k].req) return seal(name, '복합 카드', !s.lore0['s_' + k], D.COMBO.eff[k]);
    seal(name, D.SKILLS[k].base ? '히든 기술 · 각성' : '히든 기술', !s.lore0['s_' + k]);
  } // 판 시작 때 비법서에 없었으면 '새로 기록'
  function gotS(id, key, name) {
    const s = stS(),
      o = info(id);
    s.got.push(id);
    seal(name, '하늘 길 비기', loreKey('h_' + key));
    if (o) Object.assign(s.seal, { big: o, t: 3.4, d: 3.4 });
  } // v52 E3: 큰 두루마리 알림(이름 + 한 줄 효과)
  // 삼재 합일이 세는 각성 수. v67: 속성 없는 각성(물기·꼬리)은 뺌. H.triEl 이 없으면(?tri66) 전처럼 모두
  const triN = () => {
    if (!H.triEl) return G().evoN;
    let n = 0;
    for (const k in D.SKILLS) if (D.SKILLS[k].base && D.SKILLS[k].el !== 'none' && lv(k) > 0) n++;
    return n;
  };
  const n1 = () => {
    const s = st1();
    let n = 0;
    for (const k in H.skills) if (lv(k) > 0) n++;
    return n + (s.on.trinity ? 1 : 0);
  }; // 1부 히든 몇 개 켜졌나
  // v44 판 안 진행 알림: 조건 절반쯤에 글 한 줄(판마다 기술별 1번). 글만 — 난수·판 상태(G)는 건드리지 않고 hid 안의 hn·hq 만 씀. 삼재 합일은 없음
  function nearQ(s, id, text, key, opt) {
    const n = s.hn || (s.hn = {});
    if (n[id]) return;
    n[id] = 1;
    if (key && !H.hint.known && (A.save().lore || {})[key]) return; // 이미 비법서에 있으면 안 띄움(H.hint.known = true 면 띄움)
    (s.hq || (s.hq = [])).push(Object.assign({ text, t: H.hint.t, d: H.hint.t }, opt || {}));
  }
  function hintStep(s, dt) {
    const q = s.hq && s.hq[0];
    if (!q || s.seal) return;
    if (q.wait > 0) {
      q.wait -= dt;
      return;
    } // 낙관(기술 띄움)이 떠 있는 동안은 기다림 → 겹치지 않음
    if ((q.live && !q.live()) || (q.t -= dt) <= 0) {
      s.hq.shift();
      if (s.hq.length) s.hq[0].wait = H.hint.gap;
    }
  }
  function hint1(s) {
    if (n1() >= H.cap) return;
    const w = A.elWeights(),
      N = H.hint.near; // 1부: 카드가 뽑기에서 빠지는 상태(cap)면 알림도 없음
    for (const k of ['steam', 'firewind']) {
      if (lv(k)) continue;
      const r = D.SKILLS[k].req,
        [e1, e2] = Object.keys(r),
        a = w[e1],
        b = w[e2];
      if (STN && k === 'steam' && Math.min(a, r[e1]) + Math.min(b || 0, r[e2] || 0) >= r[e1] + (r[e2] || 0) - 1 && window.PH67 && PH67.on) loadArt(); // v67: 카드가 나오기 한 걸음 앞에서 김 구름 그림을 미리 받음(늦으면 예전 구름이 나갔음).  ?sky66 = 전처럼
      if (!e2) {
        if (a === r[e1] - 1) nearQ(s, k, N[k], 's_' + k, { live: () => !lv(k) });
        continue;
      } // v50: 재료가 한 속성뿐(증기 폭발) = 문턱 한 걸음 앞
      if ((a >= r[e1] && b >= 1 && b < r[e2]) || (b >= r[e2] && a >= 1 && a < r[e1])) nearQ(s, k, N[k], 's_' + k, { live: () => !lv(k) });
    } // 한 속성은 문턱, 다른 속성은 1 이상 문턱 아래
    if (!lv('tailX') && lv('tail') >= Math.ceil(D.SKILLS.tail.max / 2)) nearQ(s, 'tailX', N.tailX, 's_tailX', { live: () => !lv('tailX') });
    if (!s.on.trinity && triN() === 1) nearQ(s, 'trinity', N.trinity, 'h_trinity', { live: () => !s.on.trinity });
  } // v47 삼재 합일: 각성 하나를 했을 때   // live = 그 기술을 띄우면 줄에서 뺌   // 꼬리 절반 단계

  // ---------- game.js 가 부르는 곳 ----------
  // 카드 뽑기: 1부 히든이 이미 cap 개면 새 히든 카드는 빼 둔다
  function pool(arr) {
    if (G().sky || n1() < H.cap) return;
    for (let i = arr.length - 1; i >= 0; i--) {
      const d = D.SKILLS[arr[i].k];
      if (d && d.hid && !lv(arr[i].k)) arr.splice(i, 1);
    }
  }
  // 적이 맞을 때(hurtEnemy 끝): 증기 폭발·불바람 씨앗
  function hit(e, dmg, el) {
    if (G().sky) return;
    const g = G(),
      s = st1();
    const L = lv('steam');
    if (L) {
      const T = H.steam;
      if (el === 'fire' && L >= 5) e.burn = Math.max(e.burn, 3 + T.burnPlus);
      else if (el === 'water' && e.burn > 0 && !e.prop && (e.stT || 0) <= g.t && s.stG <= g.t && s.q.length < 6) {
        e.stT = g.t + T.cd[L - 1];
        s.stG = g.t + T.gcd;
        s.q.push({ x: e.x, y: e.y - e.size * 0.2, L, again: L >= 5 });
      }
    }
    if (el === 'wind' && lv('firewind') && s.fwG <= g.t) {
      s.fwG = g.t + 0.25;
      addFlame(e.x, e.y);
    }
  }
  // 내 몸이 맞을 때(hurtPlayer, 방어막 다음·갑옷 앞): 하늘 판 고비 공명(금강·역린·구름 걸음)
  function hurt(dmg) {
    const K = G().sky;
    if (!K || !K.hid || !K.hid.res) return dmg;
    const s = K.hid,
      R = H.sky.resK,
      t = K.t;
    if (s.res === 'guard' && t >= s.guard) {
      s.guard = t + R.guardEvery;
      dmg *= R.guardK;
      cnt(s, 'guard');
      dot(s, G().p.x, G().p.y - 40, 2.2);
    } else if (s.res === 'road' && K.boost > 0) {
      dmg *= R.roadK;
      cnt(s, 'road');
    } else if (s.res === 'rage') s.rage = t + R.rageT;
    return dmg;
  }
  // 적 탄이 몸에 닿았을 때: true 면 지나감(구름 타기)
  function pass(q) {
    const K = G().sky;
    if (!K || !K.hid || K.hid.cl.t <= 0 || K.enc) return false;
    if (!q.hidP) {
      q.hidP = 1;
      dot(K.hid, q.x, q.y, 1);
      cnt(K.hid, 'pass');
    }
    return true;
  }

  // ---------- 1부 ----------
  const triEls = () => {
    const w = A.elWeights();
    return EL4.slice()
      .sort((a, b) => w[b] - w[a])
      .slice(0, 3);
  }; // 삼재 합일 세 속성(점수 높은 차례)
  function addFlame(x, y) {
    const s = st1(),
      T = H.firewind,
      L = lv('firewind');
    if (s.fl.length >= T.max) s.fl.shift();
    const life = T.life[L - 1];
    cnt(s, 'flame');
    s.fl.push({ x, y, t: life, d: life, r: T.r * AR(), a: (x * 0.013 + y * 0.007) % TAU });
  }
  // v50 증기 구름. 불 공격이 닿는 곳을 game.js(hitCircle·hitCone)와 아래 mist(불 탄)가 알려 줌. half 가 있으면 a 쪽 부채꼴
  function fire(x, y, r, a, half) {
    const g = G(),
      s = g.hid;
    if (g.sky || !s || !s.mist) return;
    for (const o of s.mist) {
      const dx = o.x - x,
        dy = (o.y - y) / (o.ry || 1),
        d = Math.hypot(dx, dy);
      if (o.pop || d >= r + o.r || (half !== undefined && d > o.r && Math.abs(ang(Math.atan2(dy, dx), a)) >= half)) continue;
      const L = lv('steam');
      if (!L || s.stG > g.t || s.q.length >= 6) return; // 전역 대기(gcd)는 물 경로와 함께 씀 — 대기 중이면 구름은 남아 있다가 다음 불에 터짐
      o.pop = 1;
      s.stG = g.t + H.steam.gcd;
      s.q.push({ x: o.x, y: o.y, L, again: L >= 5, c: 1, v: o.v });
      cnt(s, 'mistPop');
      return;
    }
  }
  function addMist(s, C) {
    const g = G(),
      p = g.p,
      S = g.S,
      hw = A.VW() * 0.42,
      hh = A.VH() * 0.42,
      es = g.enemies.filter((e) => !e.dead && !e.prop && Math.abs(e.x - p.x) < A.VW() * 0.5 && Math.abs(e.y - p.y) < A.VH() * 0.5);
    if (!es.length) return false;
    for (let i = 0, nT = C.tries || 5; i < nT; i++) {
      const e = es[(Math.random() * es.length) | 0],
        d0 = Math.hypot(e.x - p.x, e.y - p.y),
        a =
          C.gap && i >= 3
            ? Math.random() * TAU
            : Math.atan2(e.y - p.y, e.x - p.x) + Math.random() * (C.spread || 0.5) - (C.spread || 0.5) / 2,
        d = clamp(d0 * (0.6 + Math.random() * 0.3), C.near * S, C.far * S);
      const x = p.x + clamp(Math.cos(a) * d, -hw, hw),
        y = p.y + clamp(Math.sin(a) * d, -hh, hh),
        r = C.r * AR();
      if ((i < 4 || C.gap) && s.mist.some((o) => Math.hypot(o.x - x, o.y - y) < r * (C.gap || 1.5))) continue; // 다른 구름과 겹치면 다시(네 번까지)
      cnt(s, 'mist');
      s.mist.push({ x, y, r, t: C.life, d: C.life, v: (s.n.mist || 0) % 3, ry: C.ry || 1 });
      return true;
    }
  }
  function mist(dt) {
    const g = G(),
      s = st1(),
      C = H.steam.cloud;
    if (!lv('steam')) {
      s.mist = null;
      return;
    }
    if (!s.mist) {
      s.mist = [];
      s.mistT = C.first;
      for (let v = 0; v < 3; v++) mistImg(v);
      if (STN) loadArt();
    }
    for (const o of s.mist) o.t -= dt;
    for (const q of g.shots) if (q.k === 'fire' && q.el === 'fire' && q.t > 0) fire(q.x, q.y, q.r);
    s.mist = s.mist.filter((o) => !o.pop && o.t > 0);
    const L4 = lv('steam') >= 4,
      mx = Math.min(L4 && C.max4 ? C.max4 : C.max, MISTCAP);
    if (s.mist.length < mx && (s.mistT -= dt) <= 0) {
      let k = 0;
      for (let i = 0, n = C.n ? Math.min(L4 ? C.n4 : C.n, mx - s.mist.length) : 1; i < n; i++) {
        if (!addMist(s, C)) break;
        k++;
      }
      s.mistT = k ? (L4 ? C.every4 : C.every) : 0.5;
    }
  } // 가득 차 있는 동안은 세지 않음, 둘레에 적이 없으면 0.5초 뒤 다시
  // v53 구름 터짐 연출: 그림·소리·글·흔들림만(판정·게임 난수 없음). 흔들림은 '효과 약하게'면 없음
  function boom(s, g, o, r) {
    const C = H.steam.cloud;
    s.fx.push({ k: 'steam', x: o.x, y: o.y, r, t: C.boomT, d: C.boomT, c: 1, v: o.v, n: 1 });
    A.sfx('boom');
    if ((s.stTx = (s.stTx || 0) + 1) <= C.txtN) g.texts.push({ x: o.x, y: o.y - r * 0.9, t: 1.1, s: '증기 폭발!', c: '#fffaf0' });
    if (!A.save().fxLow) g.shake = Math.max(g.shake, C.shake);
  }
  function one(dt) {
    const g = G(),
      p = g.p,
      s = st1(),
      S = g.S;
    for (const k in H.skills) if (lv(k) && !s.on[k]) got1(k, D.SKILLS[k].name);
    for (const k in D.COMBO.riddle) if (lv(k)) gotC(k); // v45
    if ((s.hk = (s.hk || 0) - dt) <= 0) {
      s.hk = 0.5;
      hint1(s);
    } // v44
    mist(dt);
    // 증기 폭발
    if (s.q.length) {
      const T = H.steam;
      for (const o of s.q.splice(0)) {
        const L = o.L,
          r = T.r[L - 1] * AR(),
          dmg = T.dmg[L - 1] * g.stat.power * A.elBonus('fire', 'water');
        A.hitCircle(o.x, o.y, r, dmg, T.kb * S, null, 0, 'none');
        cnt(s, 'steam');
        if (STN && o.c) boom(s, g, o, r);
        else s.fx.push({ k: 'steam', x: o.x, y: o.y, r, t: 0.32, d: 0.32, c: o.c, v: o.v });
        if (o.again) s.fx.push({ k: 'steam', x: o.x, y: o.y, r: r * 1.35, t: 0.32 + T.again, d: 0.32, w: T.again, dmg: dmg * 0.5 });
      }
      A.sfx('water');
    }
    for (const f of s.fx) if (f.w > 0 && (f.w -= dt) <= 0 && f.dmg) A.hitCircle(f.x, f.y, f.r, f.dmg, H.steam.kb * S, null, 0, 'none');
    // 불바람: 돌풍·회오리가 지나간 자리에 불길
    const FL = lv('firewind');
    if (FL) {
      const T = H.firewind,
        gap = T.r * AR() * T.gap;
      const trail = (o) => {
        if (o.hfx === undefined) {
          o.hfx = o.x;
          o.hfy = o.y;
        }
        if (Math.hypot(o.x - o.hfx, o.y - o.hfy) >= gap) {
          o.hfx = o.x;
          o.hfy = o.y;
          addFlame(o.x, o.y + (o.r || 0) * 0.3);
        }
      };
      for (const q of g.shots) if (q.k === 'gust') trail(q);
      for (const f of g.fx) if (f.k === 'cyclone') trail(f);
      if ((s.fwT -= dt) <= 0) {
        s.fwT = T.tick;
        const dmg = T.dmg[FL - 1] * g.stat.power * A.elBonus('fire', 'wind');
        for (const f of s.fl) if (f.t > 0.15) A.hitCircle(f.x, f.y, f.r, dmg, 0, 'hfw', T.hitGap, 'fire');
      }
      if (FL >= 4)
        for (const f of g.fx)
          if (f.k === 'cyclone' && (f.hEm = (f.hEm === undefined ? T.ember.cd * 0.5 : f.hEm) - dt) <= 0) {
            f.hEm = T.ember.cd;
            const e = A.nearestEnemy(f.x, f.y, T.ember.range * S);
            if (!e) continue;
            const a = Math.atan2(e.y - f.y, e.x - f.x);
            cnt(s, 'ember');
            g.shots.push({
              k: 'fire',
              el: 'fire',
              x: f.x,
              y: f.y - f.r * 0.4,
              vx: Math.cos(a) * 360 * S,
              vy: Math.sin(a) * 360 * S,
              r: 9 * S,
              dmg: T.ember.dmg * g.stat.power * A.elBonus('fire', 'wind'),
              pierce: 0,
              t: 1.2,
              hit: new Set()
            });
          }
    }
    for (const f of s.fl) f.t -= dt;
    if (s.fl.length && s.fl[0].t <= 0) s.fl = s.fl.filter((f) => f.t > 0);
    // 용꼬리 회오리: every 초마다 크게 한 바퀴 — 피해·밀기 + 꼬리가 지난 각도 안 적 탄 지움
    if (lv('tailX')) {
      const T = H.tailX;
      if ((s.tx -= dt) <= 0) {
        s.tx = T.every * g.stat.haste;
        const R = (95 + 22 + 28) * AR() * T.r,
          dmg = (20 + 10 + 12 + 18) * g.stat.power * T.dmg,
          a0 = p.aim + Math.PI,
          dir = Math.cos(p.aim) >= 0 ? 1 : -1;
        A.hitCircle(p.x, p.y, R, dmg, T.kbNew * S, 'htx', 0.5, 'none');
        cnt(s, 'spin');
        s.spin = { t: 0, d: T.dur, R, a0, dir, x: p.x, y: p.y };
        p.spin = Math.max(p.spin, T.dur);
        g.shake = Math.max(g.shake, 0.15);
        A.sfx('boom');
      }
      if (s.spin) {
        const w = s.spin;
        w.t += dt;
        w.x = p.x;
        w.y = p.y;
        const k = Math.min(1, w.t / w.d),
          sw = T.sweep * k;
        g.eshots = g.eshots.filter((q) => {
          const d = Math.hypot(q.x - w.x, q.y - w.y);
          if (d > w.R * 1.05) return true;
          const da = ang(Math.atan2(q.y - w.y, q.x - w.x), w.a0) * w.dir,
            rel = da < 0 ? da + TAU : da;
          if (rel > sw) return true;
          dot(s, q.x, q.y, 1);
          cnt(s, 'erase');
          return false;
        });
        if (w.t >= w.d + 0.15) s.spin = null;
      }
    }
    // 삼재 합일: 한 판에 (속성 기술) 각성 둘 (조건은 비법서에도 숨김)
    if (!s.on.trinity && triN() >= 2 && n1() < H.cap) {
      s.on.trinity = 1;
      s.got.push('trinity');
      s.tri = H.trinity.first;
      seal('삼재 합일', H.triEl ? H.triEl.seal : '기술 둘 각성 · 숨은 비법', loreKey('h_trinity'), H.hint.triEff);
    }
    if (s.on.trinity && (s.tri -= dt) <= 0) {
      const T = H.trinity;
      s.tri = T.every;
      s.triSum = 0;
      const els = triEls();
      cnt(s, 'ring');
      els.forEach((el, i) =>
        s.rings.push({ el, t: -i * T.gap, d: T.dur, R: T.r * AR(), hit: new Set(), dmg: T.dmg * T.k * g.stat.power * A.elBonus(el) })
      );
      A.sfx('evo');
    }
    for (const r of s.rings) {
      r.t += dt;
      if (r.t < 0) continue;
      r.x = p.x;
      r.y = p.y;
      const rad = r.R * Math.min(1, r.t / r.d),
        band = H.trinity.band * S;
      if (r.el === 'fire') fire(r.x, r.y, rad); // v50: 불 고리도 구름을 터뜨림
      for (const e of g.enemies) {
        if (e.dead || r.hit.has(e)) continue;
        const d = Math.hypot(e.x - r.x, e.y - r.y);
        if (d < rad + e.r && d > rad - band - e.r) {
          r.hit.add(e);
          const h0 = e.hp;
          A.hurtEnemy(e, r.dmg, r.x, r.y, 140 * S, r.el);
          if (!e.prop) s.triSum += h0 - Math.max(0, e.hp);
        }
      }
    } // v47: triSum = 세 고리가 준 피해 합(표시용)
    if (s.rings.length && s.rings[0].t > s.rings[0].d + 0.2) {
      s.rings = s.rings.filter((r) => r.t <= r.d + 0.2);
      if (!s.rings.length && s.triSum >= 1) s.triT = { n: Math.round(s.triSum), t: 1.4, d: 1.4 };
    }
    if (s.triT && (s.triT.t -= dt) <= 0) s.triT = null;
    for (const f of s.fx) f.t -= dt;
    if (s.fx.length) s.fx = s.fx.filter((f) => f.t > 0);
    for (const d of s.dots) d.t -= dt;
    if (s.dots.length) s.dots = s.dots.filter((d) => d.t > 0);
  } // v47: 전에는 1부에서 먹점 시간이 줄지 않아 꼬리가 지운 탄 자리에 검은 점이 판 끝까지 남았음

  // ---------- 하늘 판 ----------
  const SKV = (k) => lv(k);
  function bigiOk(id) {
    const c = H.sky.bigi[id];
    if (!c) return false;
    const pre = { fire: 'sf', water: 'sw', elec: 'se', wind: 'sn', dark: 'sd', blue: 'sb' }[id],
      a = SKV(pre + '_a'),
      b = SKV(pre + '_b');
    return Math.min(a, b) >= c.ab && a + b >= c.sum && SKV('br_' + id) >= c.br;
  }
  function dot(s, x, y, k) {
    if (s.dots.length < 40) s.dots.push({ x, y, t: 0.25, d: 0.25, k: k || 1 });
  }
  function sky(dt) {
    if (!A.SKYV()) return;
    const g = G(),
      K = g.sky,
      s = stS(),
      p = g.p,
      S = g.S,
      B = H.sky.bigiK,
      R = H.sky.resK,
      nS = () => s.got.length;
    if (K.swapped && !s.swDone) {
      s.swDone = 1;
      if (K.swapped.add) s.base[K.swapped.add] = K.swapped.to;
    } // 이어 옴 바꾸기로 들어온 단계는 '넘긴 고비'로 세지 않음
    // 고비 넘김 세기 (이번 판에 오른 단계만)
    for (const k in g.skills) {
      const d = D.SKILLS[k];
      if (!d || d.kind !== 'p') continue;
      const l = g.skills[k],
        b0 = s.base[k] || 0;
      for (const m of MS)
        if (b0 < m && l >= m && !s.seen[k + m]) {
          s.seen[k + m] = 1;
          s.cross.push({ k, m, gr: H.sky.groups[k] || 'flow' });
        }
    }
    if (!K.enc && (s.chk -= dt) <= 0) {
      s.chk = 0.5;
      if (!s.bigi && nS() < H.cap && bigiOk(K.id)) {
        s.bigi = K.id;
        const c = H.sky.bigi[K.id];
        gotS('bigi_' + K.id, 'bigi_' + K.id, `${D.DRAGONS[K.id].name} 비기 — ${c.name}`);
      }
      if (!s.res && nS() < H.cap && s.cross.length >= 2) {
        const pr = [s.cross[0].gr, s.cross[1].gr],
          ord = ['atk', 'def', 'flow'],
          key = pr.sort((a, b) => ord.indexOf(a) - ord.indexOf(b)).join('+'),
          r = H.sky.res[key];
        s.res = r.id;
        s.resName = r.name;
        gotS('res_' + r.id, 'res', `고비 공명 — ${r.name}`);
      }
      if (nS() < H.cap) {
        const N = H.hint.near,
          c = H.sky.bigi[K.id]; // v44 진행 알림: 비기 = 문턱 셋(ⓐ·ⓑ 각각·숨결) 중 둘 + 합 절반, 공명 = 고비 한 번
        if (c && !s.bigi) {
          const pre = { fire: 'sf', water: 'sw', elec: 'se', wind: 'sn', dark: 'sd', blue: 'sb' }[K.id],
            a = SKV(pre + '_a'),
            b = SKV(pre + '_b'),
            m = (a >= c.ab) + (b >= c.ab) + (SKV('br_' + K.id) >= c.br);
          if (m >= 2 && a + b >= c.sum / 2)
            nearQ(s, 'bigi', N.bigi.replace('{d}', D.DRAGONS[K.id].name), 'h_bigi_' + K.id, { live: () => !s.bigi });
        }
        if (!s.res && s.cross.length === 1) nearQ(s, 'res', N.res, 'h_res', { live: () => !s.res });
      }
    }
    // 구름 타기: 바람길을 win 초 안에 두 번
    {
      const C = H.sky.cloud,
        c = s.cl;
      c.t = Math.max(0, c.t - dt);
      c.cd -= dt;
      if ((K.windN || 0) > s.wn) {
        s.wn = K.windN;
        s.wt.push(K.t);
        while (s.wt.length > 2) s.wt.shift();
        if (s.wt.length === 1 && !K.enc && !s.got.includes('cloud') && nS() < H.cap) {
          const t0 = K.t;
          nearQ(s, 'cloud', '', 'h_cloud', {
            t: C.win,
            d: C.win,
            live: () => s.wt.length === 1 && s.wt[0] === t0 && K.t - t0 < C.win && !K.enc,
            txt: () => H.hint.near.cloud.replace('{s}', Math.max(0, C.win - (K.t - t0)).toFixed(1))
          });
        } // v44: 처음 탄 바람길(판마다 1번) — win 초 안에 한 번 더
        if (
          s.wt.length === 2 &&
          s.wt[1] - s.wt[0] <= C.win &&
          c.n < C.max &&
          c.cd <= 0 &&
          !K.enc &&
          (s.got.includes('cloud') || nS() < H.cap)
        ) {
          c.t = C.dur;
          c.n++;
          c.cd = C.cd;
          s.wt = [];
          cnt(s, 'cloud');
          if (!s.got.includes('cloud')) gotS('cloud', 'cloud', '구름 타기');
          else seal('구름 타기', `${c.n}/${C.max}`);
        }
      }
    }
    // 용의 비기 효과
    if (s.bigi) {
      const id = s.bigi,
        SKB = !!(A.SKC && A.SKC() && A.SKC().bigi(id, dt, () => cnt(s, id))); // v53: 바뀐 비기는 skycard.js
      if (!SKB && id === 'fire' && g.orbit) {
        const O = g.orbit;
        for (const q of g.shots) {
          if (q.k !== 'fire' || q.el !== 'fire' || q.br || q.hG) continue;
          for (let i = 0; i < O.n; i++) {
            const a = g.orbitA + (i / O.n) * TAU,
              ox = p.x + Math.cos(a) * O.R,
              oy = p.y + Math.sin(a) * O.R;
            if (Math.hypot(q.x - ox, q.y - oy) < 16 * S + q.r) {
              q.hG = 1;
              cnt(s, 'fire');
              q.r *= B.fireR;
              q.pierce += B.firePierce;
              dot(s, ox, oy, 1.4);
              break;
            }
          }
        }
      }
      if (!SKB && id === 'water')
        for (const q of g.shots) {
          if (q.k !== 'fire' || q.el !== 'water' || q.br || q.hit instanceof HitSet) continue;
          q.hit = new HitSet(q.hit, (e) => {
            if (e.boss || (e.hpl || 0) > g.t) return;
            let best = null,
              bd = B.waterR * S;
            for (const f of g.fx)
              if (f.k === 'whirl') {
                const d = Math.hypot(f.x - e.x, f.y - e.y);
                if (d < bd) {
                  bd = d;
                  best = f;
                }
              }
            if (!best || bd < best.r) return;
            e.hpl = g.t + B.waterCd;
            cnt(s, 'water');
            e.kx += ((best.x - e.x) / bd) * B.waterPull * S;
            e.ky += ((best.y - e.y) / bd) * B.waterPull * S;
            dot(s, e.x, e.y, 1);
          });
        }
      if (!SKB && id === 'elec' && g.fieldR)
        for (const f of g.fx) {
          if (f.k !== 'chain' || f.hE) continue;
          f.hE = 1;
          if (Math.hypot(f.pts[0][0] - p.x, f.pts[0][1] - p.y) > 40 * S) continue;
          const inF = f.pts.slice(1).some((q) => Math.hypot(q[0] - p.x, q[1] - p.y) < g.fieldR * B.elecFieldK);
          if (!inF) continue;
          const L = SKV('se_a') || 1,
            dmg =
              (15 + (L >= 3) * 8 + (L >= 6) * 14) *
              g.stat.power *
              A.elBonus('elec') *
              ((A.D.SKY.skill.dmg || {}).se_a || 1) *
              (g.stat.elemK || 1),
            used = new Set();
          let last = f.pts[f.pts.length - 1];
          for (const e of g.enemies) if (!e.dead && f.pts.some((q) => Math.hypot(q[0] - e.x, q[1] - (e.y - e.size * 0.3)) < 6)) used.add(e);
          for (let j = 0; j < B.elecJumps; j++) {
            const e = A.nearestEnemy(last[0], last[1], B.elecR * S, used);
            if (!e) break;
            used.add(e);
            A.hurtEnemy(e, dmg, e.x, e.y, 0, 'elec');
            cnt(s, 'elec');
            last = [e.x, e.y - e.size * 0.3];
            f.pts.push(last);
          }
          dot(s, last[0], last[1], 1);
        }
      if (!SKB && id === 'wind') {
        for (const q of g.shots) {
          if (q.k !== 'gust' || q.t <= 0) continue;
          for (const f of g.fx)
            if (f.k === 'cyclone' && !f.hW && Math.hypot(q.x - f.x, q.y - f.y) < q.r + f.r) {
              cnt(s, 'wind');
              f.r0 = f.r;
              f.r *= B.windR;
              f.hW = g.t + B.windT;
              q.t = 0;
              dot(s, f.x, f.y, 1.6);
              break;
            }
        }
        for (const f of g.fx)
          if (f.k === 'cyclone' && f.hW && g.t > f.hW) {
            f.r = f.r0;
            f.hW = 0;
          }
      }
      if (id === 'dark')
        for (const q of g.shots) {
          if (q.k !== 'fire' || !q.ink || q.br || q.hit instanceof HitSet) continue;
          q.hit = new HitSet(q.hit, (e) => {
            if ((s.dkG || 0) > g.t) return;
            s.dkG = g.t + B.darkCd;
            cnt(s, 'dark');
            g.fx.push({
              k: 'whirl',
              x: e.x,
              y: e.y,
              t: B.darkT,
              d: B.darkT,
              r: B.darkR * AR(),
              dmg: B.darkDmg * g.stat.power * (g.stat.elemK || 1),
              tag: 'hd' + ((g.t * 1000) | 0),
              ink: 0.5
            });
          });
        }
      if (id === 'blue')
        for (const f of g.fx) {
          if (f.k !== 'wave' || !f.cone || f.hB || f.wait > 0 || f.t > f.d * 0.2) continue;
          f.hB = 1;
          cnt(s, 'blue');
          const x = f.x + Math.cos(f.a) * f.R * 0.9,
            y = f.y + Math.sin(f.a) * f.R * 0.9;
          s.bolts = s.bolts || [];
          s.bolts.push({ x, y, t: 0.32, d: 0.32, c: OBANG[(s.n.blue || 0) % 5], ph: (x * 0.013) % 1 });
          A.hitCircle(x, y, B.blueR * AR(), B.blueDmg * g.stat.power * A.elBonus('elec') * (g.stat.elemK || 1), 0, null, 0, 'elec');
          dot(s, x, y, 1.4);
        }
    }
    // 고비 공명 효과 (금강·역린·구름 걸음은 hurt 에서)
    if (s.res) {
      if (s.res === 'cut' || s.res === 'rage')
        for (const q of g.shots) {
          if (!q.br || q.hC) continue;
          q.hC = 1;
          if (s.res === 'cut' && ++s.cutN % R.cutN === 0) {
            q.pierce += R.cutPierce;
            q.hCut = 1;
            cnt(s, 'cut');
          }
          if (s.res === 'rage' && K.t < s.rage) {
            q.dmg *= R.rageK;
            cnt(s, 'rage');
          }
        }
      if (s.res === 'surge') {
        const n = g.eliteKills || 0;
        if (n > s.el0) {
          K.gauge = Math.min(100, K.gauge + R.eliteGauge * (n - s.el0));
          s.el0 = n;
          cnt(s, 'surge');
        }
      }
      if (s.res === 'wind') {
        const Wd = A.D.SKY.wind,
          want = Math.max(1, Math.min(Wd.n, Math.round(K.sec.terr.wind))) + R.windPlus;
        if (K.winds.length < want) {
          const mv = Math.hypot(p.vx, p.vy) > 50 ? Math.atan2(p.vy, p.vx) : Math.random() * TAU,
            a = mv + (Math.random() * 2.2 - 1.1),
            dd = (0.55 + Math.random() * 0.55) * Math.hypot(A.VW(), A.VH()) * 0.6;
          cnt(s, 'windAdd');
          K.winds.push({
            x: p.x + Math.cos(a) * dd,
            y: p.y + Math.sin(a) * dd,
            a: Math.random() * TAU,
            len: Wd.len * (0.8 + Math.random() * 0.4),
            w: Wd.w,
            ph: Math.random() * 10
          });
        }
      }
    }
    for (const d of s.dots) d.t -= dt;
    if (s.dots.length) s.dots = s.dots.filter((d) => d.t > 0);
    if (s.bolts) {
      for (const b of s.bolts) b.t -= dt;
      s.bolts = s.bolts.filter((b) => b.t > 0);
    }
  }

  function skills(dt) {
    const g = G();
    if (!g) return;
    if (g.sky) sky(dt);
    else one(dt);
    const s = g.sky ? g.sky.hid : g.hid;
    if (s && s.seal && (s.seal.t -= dt) <= 0) s.seal = null;
    if (s) hintStep(s, dt);
  }

  // ---------- 그리기 (월드 좌표, 적 탄보다 먼저) ----------
  // v50 증기 구름 그림: 먹 번짐 덩이 + 갈필 감김 + 옅은 쪽빛. 세 모양을 카드를 얻을 때 한 번만 칠해 두고 한 구름에 그림 두 장만 그림. 게임 난수는 안 씀(모양용 난수 따로)
  const MIST = [];
  function mistImg(v) {
    if (MIST[v]) return MIST[v];
    const n = 256,
      c = document.createElement('canvas');
    c.width = c.height = n;
    const x = c.getContext('2d');
    let sd = 911 + v * 377;
    const R = () => ((sd = (sd * 16807) % 2147483647) & 0xffff) / 65536,
      N = () => R() + R() - 1;
    const poly = (px, py, rx, ry) => {
      const a = [];
      for (let i = 0; i < 9; i++) {
        const t = (i / 9) * TAU;
        a.push([px + Math.cos(t) * rx * (0.86 + R() * 0.28), py + Math.sin(t) * ry * (0.86 + R() * 0.28)]);
      }
      return a;
    };
    const rough = (a, k) => {
      const o = [];
      for (let i = 0; i < a.length; i++) {
        const p = a[i],
          q = a[(i + 1) % a.length],
          l = Math.hypot(q[0] - p[0], q[1] - p[1]) * k;
        o.push(p, [(p[0] + q[0]) / 2 + N() * l, (p[1] + q[1]) / 2 + N() * l]);
      }
      return o;
    }; // 변마다 가운데를 흔들어 종이에 번진 가장자리로
    const wash = (px, py, rx, ry, col, al, ly) => {
      let b = rough(rough(poly(px, py, rx, ry), 0.3), 0.3);
      for (let j = 0; j < ly; j++) {
        const a = rough(rough(b, 0.42), 0.42);
        x.fillStyle = `rgba(${col},${al})`;
        x.beginPath();
        const k = 0.8 + (j / ly) * 0.36;
        a.forEach((q, i) => x[i ? 'lineTo' : 'moveTo'](px + (q[0] - px) * k, py + (q[1] - py) * k));
        x.fill();
      }
    };
    {
      const q = x.createRadialGradient(0, 0, 0, 0, 0, 1);
      for (const [o, a] of [
        [0, 0.8],
        [0.55, 0.62],
        [0.8, 0.25],
        [1, 0]
      ])
        q.addColorStop(o, `rgba(251,246,234,${a})`);
      x.save();
      x.translate(128, 144);
      x.scale(116, 74);
      x.fillStyle = q;
      x.fillRect(-1, -1, 2, 2);
      x.restore();
    } // 종이색 김(어두운 밤에도 보이게)
    const L = [
      [-58, 16, 38, 25],
      [-22, -10, 44, 34],
      [26, -16, 40, 33],
      [60, 12, 36, 25],
      [4, 22, 66, 26]
    ];
    for (const [dx, dy, rx, ry] of L) wash(128 + dx + N() * 8, 142 + dy + N() * 6, rx, ry, '64,60,56', 0.04, 9); // 옅은 먹을 겹쳐 번지게
    wash(128 + (v - 1) * 18, 158, 62, 20, '38,34,30', 0.045, 7); // 아래쪽에 고인 짙은 먹
    wash(128 - (v - 1) * 22, 134, 50, 30, '52,108,150', 0.045, 8); // 쪽빛은 한 번만 옅게
    x.lineCap = 'butt';
    const curl = (px, py, r0, dir, a0, w0) => {
      for (let h = 0; h < 7; h++) {
        const off = (h - 3) * 0.7,
          dry = 0.04 + Math.abs(h - 3) * 0.09,
          al = 0.3 + R() * 0.3;
        let px0 = null;
        for (let j = 0; j <= 60; j++) {
          const t = j / 60,
            b = a0 + dir * t * 5.4,
            rr = (r0 + off) * (1 - t * 0.74),
            q = [px + Math.cos(b) * rr * 1.15, py + Math.sin(b) * rr * 0.9];
          if (px0 && R() > dry * (0.6 + t)) {
            x.strokeStyle = `rgba(32,29,28,${al * (1 - t * 0.45)})`;
            x.lineWidth = w0 * (0.2 + Math.sin(Math.PI * Math.min(1, t * 1.15)) * 0.9);
            x.beginPath();
            x.moveTo(px0[0], px0[1]);
            x.lineTo(q[0], q[1]);
            x.stroke();
          }
          px0 = q;
        }
      }
    }; // 갈필로 감기는 김
    const K = [
      [-44, 4, 24, 1, 2.6],
      [8, -22, 29, v === 1 ? -1 : 1, 3.2],
      [52, 4, 21, -1, 0.4],
      [-6, 26, 17, 1, 2.9]
    ];
    for (const [dx, dy, r, d, a] of K) curl(128 + dx + N() * 8, 142 + dy + N() * 6, r, d, a + N() * 0.3, 1.5);
    for (let i = 0; i < 16; i++) {
      const a = R() * TAU,
        d = 1 + R() * 0.28;
      x.fillStyle = `rgba(36,33,32,${0.12 + R() * 0.25})`;
      x.beginPath();
      x.arc(128 + Math.cos(a) * d * 94, 142 + Math.sin(a) * d * 52, 0.6 + R() * 1.6, 0, TAU);
      x.fill();
    } // 먹 튐
    return (MIST[v] = c);
  }
  function drawMist(c, s, g) {
    for (const o of s.mist) {
      const age = o.d - o.t,
        al = Math.min(1, age * 2.5) * Math.min(1, o.t / 1.5),
        im = mistImg(o.v),
        sz = o.r * 2.9 * (0.75 + 0.25 * Math.min(1, age * 2)),
        w = Math.sin(g.t * 1.3 + o.v * 2),
        o0 = c.globalAlpha;
      c.globalAlpha = o0 * al * 0.95;
      c.drawImage(im, o.x - (sz / 2) * (1 + w * 0.03), o.y - sz / 2 - w * o.r * 0.04, sz * (1 + w * 0.03), sz);
      c.globalAlpha = o0;
    }
  } // 구름 하나에 그림 한 장만(둘째 장은 프레임 비용이 커서 뺌)
  // v53 증기 구름 그림(새 그림 파일 없음): 물 필살 시트(fx_ult_water)의 흰 김 두 칸 + 먹 효과 시트(inkfx_v22)의 먹 고리·번진 먹.
  //  카드를 얻을 때 받아서 한 번만 칠해 둠(먹선 테·바닥 그림자 포함) → 구름 하나에 그림 한 장. 받기 전·못 받으면 v50 코드 그림
  let ART2 = null,
    ARTL = 0,
    RING = null,
    PUFF = null;
  const cvs = (n) => {
    const c = document.createElement('canvas');
    c.width = c.height = n;
    return c;
  };
  function inkOf(src, col) {
    const c = cvs(src.width),
      x = c.getContext('2d');
    x.drawImage(src, 0, 0);
    x.globalCompositeOperation = 'source-in';
    x.fillStyle = col;
    x.fillRect(0, 0, c.width, c.height);
    return c;
  }
  function cellOf(im, sx, sy, sw, fl, fy) {
    const n = 256,
      c = cvs(n),
      x = c.getContext('2d'),
      h = n * fy;
    if (fl) {
      x.translate(n, 0);
      x.scale(-1, 1);
    }
    x.drawImage(im, sx, sy, sw, sw, 0, (n - h) / 2, n, h);
    return c;
  }
  function bakeArt(a, b) {
    const out = [];
    for (const [sy, fl, fy] of [
      [512, 0, 1],
      [512, 1, 1],
      [872, 0, 0.82]
    ]) {
      const cl = cellOf(a, 1536, sy, 360, fl, fy),
        ink = inkOf(cl, 'rgb(38,32,28)'),
        c = cvs(256),
        x = c.getContext('2d');
      x.globalAlpha = 0.16;
      x.drawImage(ink, 0, 10, 256, 248);
      x.globalAlpha = 0.2;
      for (let i = 0; i < 10; i++) {
        const t = (i / 10) * TAU;
        x.drawImage(ink, Math.cos(t) * 2.8, Math.sin(t) * 2.4);
      }
      x.globalAlpha = 1;
      x.drawImage(cl, 0, 0);
      x.globalAlpha = 0.6;
      x.drawImage(cl, 0, 0);
      out.push(c);
    }
    RING = inkOf(cellOf(b, 0, 536, 256, 0, 1), 'rgb(40,34,30)');
    PUFF = inkOf(cellOf(b, 259, 535, 256, 0, 1), 'rgb(252,250,244)');
    ART2 = out;
  }
  function loadArt() {
    if (ARTL) return;
    ARTL = 1;
    const a = new Image(),
      b = new Image();
    let n = 0;
    const ok = () => {
      if (++n < 2) return;
      try {
        bakeArt(a, b);
      } catch (e) {
        ART2 = null;
      }
    };
    a.onload = b.onload = ok;
    a.src = 'assets/shoot/fx_ult_water.webp';
    b.src = 'assets/ink/inkfx_v22.webp';
  }
  const fireHeld = (g) => {
    for (const k in g.skills) {
      const d = D.SKILLS[k];
      if (k !== 'steam' && g.skills[k] > 0 && d && (d.el === 'fire' || d.el2 === 'fire')) return true;
    }
    return false;
  };
  // 구름: 0.4초 피어오름(아래에서 커지며 진해짐) → 천천히 일렁임 → 끝 2초 옅어짐. 불 기술이 있으면 붉은 점선 테 + 불씨 두 점(= 여기에 불을 쏘면 된다)
  function drawMist2(c, s, g) {
    const C = H.steam.cloud,
      S = g.S,
      hot = fireHeld(g),
      o0 = c.globalAlpha;
    for (const o of s.mist) {
      const age = o.d - o.t,
        b = Math.min(1, age / C.grow),
        e = 1 - (1 - b) * (1 - b),
        al = e * Math.min(1, o.t / C.fade),
        w = Math.sin(g.t * 1.1 + o.v * 2.1),
        D = o.r * 2.13 * (0.5 + 0.5 * e),
        y = o.y + (1 - e) * o.r * 0.4,
        ry = o.r * (o.ry || 1);
      c.globalAlpha = o0 * al;
      c.drawImage(
        ART2[o.v % ART2.length],
        o.x - (D / 2) * (1 + w * 0.04),
        y - (D / 2) * (1 - w * 0.03),
        D * (1 + w * 0.04),
        D * (1 - w * 0.03)
      );
      if (!hot || b < 1) continue;
      const p = 0.5 + 0.5 * Math.sin(g.t * 3.2 + o.v * 1.7);
      c.setLineDash([9 * S, 7 * S]);
      c.lineDashOffset = -g.t * 14 * S;
      c.lineWidth = 2.2 * S;
      c.strokeStyle = `rgba(200,66,34,${0.3 + 0.25 * p})`;
      c.beginPath();
      c.ellipse(o.x, y, o.r, ry, 0, 0, TAU);
      c.stroke();
      c.setLineDash([]);
      for (let i = 0; i < 2; i++) {
        const a = g.t * 0.8 + o.v + i * Math.PI,
          ex = o.x + Math.cos(a) * o.r,
          ey = y + Math.sin(a) * ry,
          z = (4.2 + 1.4 * p) * S;
        c.fillStyle = 'rgba(255,150,60,0.35)';
        c.beginPath();
        c.arc(ex, ey, z * 2.2, 0, TAU);
        c.fill();
        c.fillStyle = '#e8582a';
        c.strokeStyle = 'rgba(40,30,24,0.8)';
        c.lineWidth = S;
        c.beginPath();
        c.arc(ex, ey, z, 0, TAU);
        c.fill();
        c.stroke();
      }
    }
    c.globalAlpha = o0;
  }
  // 터짐: 구름이 부풀며 흩어짐 + 흰 김(번진 먹 칸을 희게) + 먹 고리. 고리 중심선이 폭발 판정 반지름 r 까지 번짐(그림 = 판정)
  function drawBoom(c, f, k, thin) {
    const e = 1 - Math.pow(1 - k, 3),
      al = k < 0.3 ? 1 : 1 - (k - 0.3) / 0.7,
      o0 = c.globalAlpha,
      r = f.r;
    let D = r * 2.13 * (1 + 0.35 * e);
    c.globalAlpha = o0 * al * (thin ? 0.26 : 0.9);
    c.drawImage(ART2[(f.v || 0) % ART2.length], f.x - D / 2, f.y - D / 2, D, D);
    D = r * 2.2 * (0.5 + 0.5 * e);
    c.globalAlpha = o0 * al * (thin ? 0.14 : 1);
    c.drawImage(PUFF, f.x - D / 2, f.y - D / 2, D, D);
    D = (256 * r * (0.5 + 0.5 * e)) / 95;
    c.globalAlpha = o0 * al * (thin ? 1 : 0.85);
    c.drawImage(RING, f.x - D / 2, f.y - D / 2, D, D);
    c.globalAlpha = o0;
  }
  function draw() {
    const g = G();
    if (!g) return;
    const c = A.ctx,
      S = g.S;
    if (!g.sky && g.hid) {
      const s = g.hid;
      if (s.mist && s.mist.length) (STN && ART2 ? drawMist2 : drawMist)(c, s, g);
      const I6 = A.ink61 && A.ink61(); // v61 먹선 그림(못 받았거나 ?ink60 이면 null → 옛 그림)
      // 불길: 먹선 두 줄 + 주황 결 세 가닥 (면 없음). 처음 0.5초 진하고 그 뒤 옅게
      for (const f of s.fl) {
        const age = f.d - f.t,
          al = (age < 0.5 ? 0.8 : 0.3) * Math.min(1, f.t * 3),
          r = f.r;
        if (I6) {
          // 먹 불길: 바닥이 판정 원 가운데 조금 아래
          I6.cell(7, ((g.t * 8 + f.a) | 0) & 3, f.x, f.y + r * 0.45, r * 2.7 * Math.min(1, 0.5 + age * 3), (age < 0.5 ? 0.9 : 0.5) * Math.min(1, f.t * 3), 0.5, 0.74, f.a > 3.14);
          continue;
        }
        c.save();
        c.translate(f.x, f.y);
        c.rotate(f.a);
        c.lineCap = 'round';
        c.strokeStyle = `rgba(43,36,30,${al * 0.7})`;
        c.lineWidth = 2 * S;
        c.beginPath();
        c.moveTo(-r, -r * 0.35);
        c.quadraticCurveTo(0, -r * 0.6, r, -r * 0.3);
        c.moveTo(-r, r * 0.35);
        c.quadraticCurveTo(0, r * 0.55, r, r * 0.3);
        c.stroke();
        c.strokeStyle = `rgba(232,104,40,${al})`;
        c.lineWidth = 2.6 * S;
        c.beginPath();
        for (let i = -1; i <= 1; i++) {
          const y = i * r * 0.18,
            w = Math.sin(g.t * 9 + i * 2 + f.a * 5) * r * 0.12;
          c.moveTo(-r * 0.7, y);
          c.quadraticCurveTo(0, y - r * 0.3 + w, r * 0.7, y - w);
        }
        c.stroke();
        c.restore();
      }
      // 김: 먹선 동그라미 두 겹이 퍼지며 사라짐 + 옅은 흰 김
      for (const f of s.fx) {
        if (f.w > 0) continue;
        const k = 1 - f.t / f.d,
          al = 1 - k;
        if (f.n && ART2) {
          drawBoom(c, f, k, I6);
          continue;
        }
        if (f.c) {
          const z = f.r * (1.7 + 1.1 * k),
            o0 = c.globalAlpha;
          c.globalAlpha = o0 * al * 0.85;
          c.drawImage(mistImg(f.v || 0), f.x - z / 2, f.y - z / 2, z, z);
          c.globalAlpha = o0;
        }
        /* v50: 구름이 퍼지며 터짐 */ c.lineWidth = (5 * (1 - k) + 1.5) * S;
        c.strokeStyle = `rgba(43,38,34,${0.55 * al})`;
        c.beginPath();
        c.ellipse(f.x, f.y, f.r * (0.45 + 0.6 * k), f.r * (0.36 + 0.48 * k), 0, 0, TAU);
        c.stroke();
        c.lineWidth = 2 * S;
        c.strokeStyle = `rgba(80,120,170,${0.4 * al})`;
        c.beginPath();
        c.ellipse(f.x, f.y, f.r * (0.25 + 0.8 * k), f.r * (0.2 + 0.64 * k), 0, 0, TAU);
        c.stroke();
        A.blob(f.x, f.y - f.r * 0.2 * k, f.r * 0.8, f.r * 0.5, '#fbf6ea', 0.2 * al);
      }
      // 꼬리 회오리: 먹 붓 획 한 줄(270°), 굵게 시작해 가늘게
      if (s.spin && I6) I6.tail(s.spin, H.tailX.sweep);
      else if (s.spin) {
        const w = s.spin,
          k = Math.min(1, w.t / w.d),
          fade = w.t > w.d ? 1 - (w.t - w.d) / 0.15 : 1,
          sw = H.tailX.sweep * k,
          n = 18;
        c.lineCap = 'round';
        for (let i = 0; i < n; i++) {
          const a1 = w.a0 + w.dir * sw * (i / n),
            a2 = w.a0 + w.dir * sw * ((i + 1) / n),
            q = i / n;
          c.strokeStyle = `rgba(36,30,26,${(0.25 + 0.55 * q) * fade})`;
          c.lineWidth = (3 + 12 * q) * S;
          c.beginPath();
          c.ellipse(w.x, w.y, w.R * 0.92, w.R * 0.62, 0, Math.min(a1, a2), Math.max(a1, a2));
          c.stroke();
        }
      }
      // 삼재 합일: 먹선 위에 속성색 얇은 테
      for (const r of s.rings) {
        if (r.t < 0) continue;
        const k = Math.min(1, r.t / r.d),
          al = r.t > r.d ? 1 - (r.t - r.d) / 0.2 : 1,
          rad = r.R * k;
        if (I6) {
          I6.ring(r.el, r.x, r.y, rad, r.R * 0.02 + r.t * 1.5, 0.95 * al);
          continue;
        }
        c.lineWidth = 7 * S;
        c.strokeStyle = `rgba(36,30,26,${0.45 * al})`;
        c.beginPath();
        c.ellipse(r.x, r.y, rad, rad * 0.8, 0, 0, TAU);
        c.stroke();
        c.lineWidth = 2.2 * S;
        c.strokeStyle = `rgba(${ELC[r.el]},${0.85 * al})`;
        c.stroke();
      }
      // v47 삼재 합일 예고: 터지기 pre 초 전 세 속성 구슬이 몸으로 모여듦
      if (s.on.trinity && s.tri < H.trinity.pre && s.tri > 0) {
        const q = s.tri / H.trinity.pre,
          p = g.p;
        triEls().forEach((el, i) => {
          const a = (i * TAU) / 3 + q * 2.4,
            d = (20 + 105 * q) * S,
            x = p.x + Math.cos(a) * d,
            y = p.y - 14 * S + Math.sin(a) * d * 0.8,
            al = Math.min(1, (1 - q) * 4);
          if (I6) return I6.drop(x, y, a + 1.9, 10 * S, el, al);
          c.lineCap = 'round';
          c.strokeStyle = `rgba(${ELC[el]},${0.5 * al})`;
          c.lineWidth = 3 * S;
          c.beginPath();
          c.ellipse(p.x, p.y - 14 * S, d, d * 0.8, 0, a, a + 0.5);
          c.stroke();
          c.fillStyle = `rgba(${ELC[el]},${0.95 * al})`;
          c.strokeStyle = `rgba(36,30,26,${0.8 * al})`;
          c.lineWidth = 2 * S;
          c.beginPath();
          c.arc(x, y, 7 * S, 0, TAU);
          c.fill();
          c.stroke();
        });
      }
      drawDots(c, s.dots, S);
    }
    if (g.sky && g.sky.hid) {
      const s = g.sky.hid,
        K = g.sky;
      if (s.cl.t > 0 && A.skyHitPt) {
        const [hx, hy] = A.skyHitPt(),
          k = Math.min(1, s.cl.t / 0.4),
          ph = g.t * 3;
        c.lineCap = 'round';
        for (let i = 0; i < 3; i++) {
          const a = K.dh + Math.PI + (i - 1) * 0.5,
            L0 = 160 * S,
            x0 = hx + Math.cos(a) * 60 * S,
            y0 = hy + Math.sin(a) * 60 * S,
            x1 = hx + Math.cos(a) * (60 * S + L0),
            y1 = hy + Math.sin(a) * (60 * S + L0),
            w = Math.sin(ph + i) * 30 * S;
          c.strokeStyle = `rgba(251,246,234,${0.75 * k})`;
          c.lineWidth = 16 * S;
          c.beginPath();
          c.moveTo(x0, y0);
          c.quadraticCurveTo((x0 + x1) / 2 - Math.sin(a) * w, (y0 + y1) / 2 + Math.cos(a) * w, x1, y1);
          c.stroke();
          c.strokeStyle = `rgba(60,52,46,${0.35 * k})`;
          c.lineWidth = 2 * S;
          c.stroke();
        }
        c.setLineDash([10 * S, 8 * S]);
        c.strokeStyle = `rgba(60,52,46,${0.45 * k})`;
        c.lineWidth = 2.5 * S;
        c.beginPath();
        c.arc(hx, hy, 70 * S, 0, TAU);
        c.stroke();
        c.setLineDash([]);
      }
      // 포효 낙성: 큰 별 하나
      if (s.bolts) for (const b of s.bolts) window.INK53.fall(c, b.x, b.y, 560 * S, 92 * S, 1 - b.t / b.d, 1, b.ph * 40);
      drawDots(c, s.dots, S);
    }
  }
  function drawDots(c, dots, S) {
    for (const d of dots) {
      const k = 1 - d.t / d.d;
      c.fillStyle = `rgba(36,30,26,${0.7 * (1 - k)})`;
      c.beginPath();
      c.arc(d.x, d.y, (5 + 7 * k) * S * d.k, 0, TAU);
      c.fill();
    }
  }
  // ---------- 화면 위(HUD): 띄운 순간 낙관 도장 한 번 + 하늘 판 켜진 비기 작은 도장 ----------
  function stamp(c, x, y, sz, al, ch) {
    c.save();
    c.globalAlpha = al;
    c.translate(x, y);
    c.rotate(-0.06);
    c.fillStyle = 'rgba(178,38,28,0.92)';
    c.beginPath();
    c.roundRect ? c.roundRect(-sz / 2, -sz / 2, sz, sz, sz * 0.14) : c.rect(-sz / 2, -sz / 2, sz, sz);
    c.fill();
    c.strokeStyle = 'rgba(250,240,225,0.9)';
    c.lineWidth = Math.max(1, sz * 0.05);
    c.strokeRect(-sz * 0.38, -sz * 0.38, sz * 0.76, sz * 0.76);
    c.fillStyle = 'rgba(250,240,225,0.95)';
    c.font = `${Math.round(sz * 0.56)}px serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(ch, 0, sz * 0.03);
    c.restore();
  }
  // v52 E3: 비기 아이콘(있는 기술 아이콘 + 주홍 테) 한 칸
  function bigiCell(c, o, x, y, sz, al) {
    const q = A.skCell(o.d),
      p = 13;
    if (!q[0]) return;
    c.save();
    c.globalAlpha = al;
    c.fillStyle = 'rgba(246,238,220,0.94)';
    c.beginPath();
    c.roundRect ? c.roundRect(x - sz / 2, y - sz / 2, sz, sz, sz * 0.16) : c.rect(x - sz / 2, y - sz / 2, sz, sz);
    c.fill();
    c.strokeStyle = 'rgba(178,38,28,0.92)';
    c.lineWidth = Math.max(1.6, sz * 0.06);
    c.stroke();
    const i = sz * 0.09;
    c.drawImage(q[0], q[1] + p, q[2] + p, 96 - p * 2, 96 - p * 2, x - sz / 2 + i, y - sz / 2 + i, sz - i * 2, sz - i * 2);
    c.restore();
  }
  function wrap(c, t, w) {
    const o = [];
    let l = '';
    for (const s of t.split(' ')) {
      const n = l ? l + ' ' + s : s;
      if (l && c.measureText(n).width > w) {
        o.push(l);
        l = s;
      } else l = n;
    }
    o.push(l);
    return o;
  }
  // 얻은 순간: 화면 가운데(주인공 바로 위)에 한지 두루마리 — 아이콘 + 비기 「이름」 + 한 줄 효과
  function bigNote(c, q, W, Hh, y0) {
    const k = 1 - q.t / q.d,
      al = Math.max(0, Math.min(1, k * 8, q.t * 2.5)),
      o = q.big,
      bw = Math.min(W - 24, 350),
      tx = W / 2 - bw / 2 + 74,
      room = bw - 74 - 14;
    c.save();
    c.globalAlpha = al;
    c.textBaseline = 'middle';
    c.textAlign = 'left';
    c.font = `14px ${A.FONT}`;
    const L = wrap(c, o.desc, room),
      bh = 62 + L.length * 18 + (q.note ? 16 : 0),
      y = Math.max(y0 - 20, Math.min(Hh * 0.36, Hh / 2 - 96) - bh / 2),
      open = Math.min(1, k * 9),
      w2 = bw * (0.35 + 0.65 * open);
    c.save();
    c.beginPath();
    c.rect(W / 2 - w2 / 2 - 3, y - 4, w2 + 6, bh + 8);
    c.clip();
    c.fillStyle = 'rgba(246,238,220,0.95)';
    c.strokeStyle = 'rgba(35,30,26,0.85)';
    c.lineWidth = 1.6;
    c.beginPath();
    c.roundRect ? c.roundRect(W / 2 - bw / 2, y, bw, bh, 6) : c.rect(W / 2 - bw / 2, y, bw, bh);
    c.fill();
    c.stroke();
    c.lineWidth = 0.8;
    c.strokeStyle = 'rgba(35,30,26,0.3)';
    c.strokeRect(W / 2 - bw / 2 + 4, y + 4, bw - 8, bh - 8);
    bigiCell(c, o, W / 2 - bw / 2 + 40, y + bh / 2, 46 * (k < 0.1 ? 1.5 - 5 * k : 1), al);
    stamp(c, W / 2 - bw / 2 + 60, y + bh / 2 + 20, 17, al * 0.95, '秘');
    c.font = `14px ${A.FONT}`;
    c.fillStyle = 'rgba(150,40,26,0.95)';
    c.fillText(o.sub, tx, y + 18);
    let fs = 21;
    c.font = `${fs}px ${A.FONT}`;
    const nm = `비기 「${o.name}」`,
      tw = c.measureText(nm).width;
    if (tw > room) c.font = `${Math.floor((fs * room) / tw)}px ${A.FONT}`;
    c.fillStyle = '#2b2622';
    c.fillText(nm, tx, y + 39);
    c.font = `14px ${A.FONT}`;
    L.forEach((t, i) => c.fillText(t, tx, y + 61 + i * 18));
    if (q.note) {
      c.font = `12px ${A.FONT}`;
      c.fillStyle = 'rgba(80,66,52,0.95)';
      c.fillText(q.note, tx, y + 61 + L.length * 18);
    }
    c.restore();
    c.restore();
  }
  // 지닌 동안: 오른쪽 위 작은 아이콘. 터질 때마다(s.n 이 늘 때) 0.5초 커지며 주홍 고리가 퍼짐. 금강 = 다음 준비까지, 구름 타기 = 남은 시간이 둘레 고리로 참
  const CNT = (id) => (id.startsWith('bigi_') ? id.slice(5) : id === 'cloud' ? 'cloud' : id === 'res_wind' ? 'windAdd' : id.slice(4));
  function bigiRow(c, s, W) {
    const g = G(),
      K = g.sky,
      P = s.pu || (s.pu = {});
    let x = W - 24;
    const y = 168;
    for (const id of s.got) {
      const o = info(id);
      if (!o) continue;
      const n = s.n[CNT(id)] || 0,
        p = P[id] || (P[id] = { n, t: -9 });
      if (n !== p.n) {
        p.n = n;
        if (g.t - p.t > 0.5) p.t = g.t;
      }
      const k = Math.min(1, (g.t - p.t) / 0.5),
        on = k < 1,
        sz = 30 * (on ? 1 + 0.32 * Math.sin(Math.PI * Math.min(1, k * 1.4)) : 1);
      if (on) {
        c.save();
        c.strokeStyle = `rgba(178,38,28,${0.85 * (1 - k)})`;
        c.lineWidth = 3 * (1 - k) + 1;
        c.beginPath();
        c.arc(x, y, 17 + 15 * k, 0, TAU);
        c.stroke();
        c.restore();
      }
      bigiCell(c, o, x, y, sz, on ? 1 : 0.86);
      const r =
        id === 'cloud' && s.cl.t > 0
          ? s.cl.t / H.sky.cloud.dur
          : id === 'res_guard'
            ? 1 - clamp((s.guard - K.t) / H.sky.resK.guardEvery, 0, 1)
            : 0;
      if (r > 0) {
        c.save();
        c.lineWidth = 3;
        c.strokeStyle = 'rgba(178,38,28,0.95)';
        c.beginPath();
        c.arc(x, y, 20, -Math.PI / 2, -Math.PI / 2 + TAU * r);
        c.stroke();
        c.restore();
      }
      x -= 40;
    }
  }
  function hud(W, Hh, iy) {
    const g = G();
    if (!g) return;
    const c = A.ctx,
      s = g.sky ? g.sky.hid : g.hid;
    if (!s) return;
    if (s.seal) {
      const q = s.seal,
        k = 1 - q.t / q.d,
        al = Math.min(1, k * 6, q.t * 2.5),
        sz = 46 * (k < 0.12 ? 1.6 - 5 * k : 1),
        x = W / 2 - 80;
      let y = Math.min(150, Hh * 0.2);
      // 다른 띠가 떠 있으면 그 아래로: 구간 안내·습격 띠(G.banner, 높이 H*0.2 또는 이야기 상자 아래), 이야기 상자
      const cv = c.canvas.getBoundingClientRect(),
        kk = cv.height / Hh || 1,
        sb = document.getElementById('story'),
        sbOn = sb && sb.style.display === 'block',
        sbB = sbOn ? (sb.getBoundingClientRect().bottom - cv.top) / kk : 0;
      if (sbOn) y = Math.max(y, sbB + 44);
      if (g.banner) {
        const fs = Math.min(28, W / 16),
          by0 = sbOn ? Math.max(Hh * 0.2, sbB + 40) : Hh * 0.2;
        y = Math.max(y, by0 + fs * 0.7 + 40);
      }
      y = Math.min(y, Hh * 0.6);
      if (q.big) bigNote(c, q, W, Hh, y);
      else {
        // v52 E3
        stamp(c, x, y, sz, al, '秘');
        c.save();
        c.globalAlpha = al;
        c.textAlign = 'left';
        c.textBaseline = 'middle';
        c.font = `15px ${A.FONT}`;
        c.lineWidth = 3;
        c.strokeStyle = 'rgba(246,238,220,0.92)';
        c.strokeText(q.sub, x + 32, y - 13);
        c.fillStyle = 'rgba(150,40,26,0.95)';
        c.fillText(q.sub, x + 32, y - 13);
        c.font = `21px ${A.FONT}`;
        c.lineWidth = 4;
        c.strokeText(q.name, x + 32, y + 9);
        c.fillStyle = '#2b2622';
        c.fillText(q.name, x + 32, y + 9);
        let ny = y + 30;
        if (q.eff) {
          let fs = 15;
          c.font = `${fs}px ${A.FONT}`;
          const room = W - 12 - (x + 32),
            tw = c.measureText(q.eff).width;
          if (tw > room) {
            fs = Math.max(11, Math.floor((fs * room) / tw));
            c.font = `${fs}px ${A.FONT}`;
          }
          c.lineWidth = 4;
          c.strokeText(q.eff, x + 32, ny + 1);
          c.fillStyle = '#2b2622';
          c.fillText(q.eff, x + 32, ny + 1);
          ny += 20;
        } // v45 효과 한 줄
        if (q.note) {
          c.font = `13px ${A.FONT}`;
          c.lineWidth = 3;
          c.strokeText(q.note, x + 32, ny);
          c.fillStyle = 'rgba(80,66,52,0.95)';
          c.fillText(q.note, x + 32, ny);
        }
        c.restore();
      }
    }
    if (s.hq && s.hq.length && !s.seal && !(s.hq[0].wait > 0)) {
      const q = s.hq[0],
        txt = q.txt ? q.txt() : q.text,
        al = Math.min(1, (q.d - q.t) * 4, q.t * 2.5, 1);
      c.save();
      c.globalAlpha = Math.max(0, al); // v44 진행 알림: 아래쪽 한 줄(위쪽 #toast·낙관·띠와 겹치지 않음)
      let fs = 16;
      c.font = `${fs}px ${A.FONT}`;
      let tw = c.measureText(txt).width;
      if (tw > W - 64) {
        fs = Math.max(11, Math.floor((fs * (W - 64)) / tw));
        c.font = `${fs}px ${A.FONT}`;
        tw = c.measureText(txt).width;
      }
      const y = Hh - (g.sky ? 196 : 132),
        bw = tw + 52,
        bh = fs + 16;
      c.fillStyle = 'rgba(246,238,220,0.94)';
      c.strokeStyle = 'rgba(35,30,26,0.85)';
      c.lineWidth = 1.5;
      c.beginPath();
      c.roundRect ? c.roundRect(W / 2 - bw / 2, y - bh / 2, bw, bh, 6) : c.rect(W / 2 - bw / 2, y - bh / 2, bw, bh);
      c.fill();
      c.stroke();
      stamp(c, W / 2 - bw / 2 + 16, y, 18, 0.9, '秘');
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = '#2b2622';
      c.fillText(txt, W / 2 + 10, y + 1);
      c.restore();
    }
    // v47 삼재 합일: 기술 줄 아래 도장 + 남은 시간 고리, 터진 뒤 피해 합 한 줄(주인공 머리 위)
    if (!g.sky && s.on && s.on.trinity) {
      const x = 8 + 15,
        y = (iy || 120) + 15,
        k = 1 - Math.max(0, Math.min(1, s.tri / H.trinity.every));
      stamp(c, x, y, 20, 0.9, '秘');
      c.save();
      c.lineCap = 'round';
      c.lineWidth = 3;
      c.strokeStyle = 'rgba(36,30,26,0.22)';
      c.beginPath();
      c.arc(x, y, 16, 0, TAU);
      c.stroke();
      c.strokeStyle = 'rgba(178,38,28,0.95)';
      c.beginPath();
      c.arc(x, y, 16, -Math.PI / 2, -Math.PI / 2 + TAU * k);
      c.stroke();
      c.restore();
      if (s.triT) {
        const q = s.triT,
          al = Math.min(1, (q.d - q.t) * 8, q.t * 2.5),
          ty = Hh / 2 - 92 - (q.d - q.t) * 10;
        c.save();
        c.globalAlpha = Math.max(0, al);
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.font = `18px ${A.FONT}`;
        c.lineWidth = 4;
        c.lineJoin = 'round';
        c.strokeStyle = 'rgba(246,238,220,0.94)';
        const t = `삼재 합일 ${q.n.toLocaleString()}`;
        c.strokeText(t, W / 2, ty);
        c.fillStyle = '#9b2d20';
        c.fillText(t, W / 2, ty);
        c.restore();
      }
    }
    if (g.sky && s.got && s.got.length) bigiRow(c, s, W);
    else if (g.sky && s.got && s.got.length) {
      let x = W - 22;
      const y = 162;
      for (const id of s.got) {
        stamp(c, x, y, 20, 0.85, id === 'cloud' ? '雲' : id.startsWith('res') ? '鳴' : '秘');
        x -= 24;
      }
    }
    if (g.sky && s.cl && s.cl.t > 0) {
      c.save();
      c.textAlign = 'center';
      c.font = `16px ${A.FONT}`;
      c.lineWidth = 4;
      c.strokeStyle = 'rgba(246,238,220,0.92)';
      const t = `구름 타기 ${s.cl.t.toFixed(1)}초`;
      c.strokeText(t, W / 2, Hh - 120);
      c.fillStyle = '#2b2622';
      c.fillText(t, W / 2, Hh - 120);
      c.restore();
    }
  }

  // ---------- 비법서: 1부 숨은 비법 + 하늘 길 절 ----------
  function lore(head, row, L) {
    const sv = A.save();
    head('숨은 비법');
    row(
      !!L.h_trinity,
      [3, 7],
      '삼재 합일',
      H.triEl ? H.triEl.cond : '한 판에 기술 각성 둘',
      `${H.trinity.every}초마다 가장 많이 키운 세 속성의 고리가 차례로 퍼진다`,
      H.hint.riddle.trinity,
      'h_trinity'
    ); // v47: 수수께끼에 '두 기술'을 드러냄(v44 의 '각성 둘은 숨김'을 풂)
    head('하늘 길 비기');
    for (const [id, c] of Object.entries(H.sky.bigi)) {
      const have = !!L['h_bigi_' + id],
        dd = D.DRAGONS[id],
        pre = { fire: 'sf', water: 'sw', elec: 'se', wind: 'sn', dark: 'sd', blue: 'sb' }[id];
      const icon = have && A.dragonCanvas ? A.dragonCanvas(id, 112, 96, false) : null;
      row(
        have,
        icon || (have ? D.SKILLS[pre + '_a'].icon : null),
        `${dd.name} 비기 — ${c.name}`,
        `${D.SKILLS[pre + '_a'].name}·${D.SKILLS[pre + '_b'].name} 각각 ${c.ab}단계 이상(합 ${c.sum}) + ${D.SKILLS['br_' + id].name} ${c.br}단계`,
        c.desc,
        (H.hint.riddle.bigiD || {})[id] || H.hint.riddle.bigi.replace('{d}', dd.name)
      );
    }
    row(
      !!L.h_res,
      [2, 12],
      '고비 공명',
      '하늘 판 한 판에 강화 카드 ★고비를 두 번 넘김',
      Object.values(H.sky.res)
        .map((r) => `${r.name}: ${r.desc}`)
        .join(' · '),
      H.hint.riddle.res
    );
    row(
      !!L.h_cloud,
      [1, 9],
      '구름 타기',
      `바람길을 ${H.sky.cloud.win}초 안에 두 번 탐`,
      `${H.sky.cloud.dur}초 동안 적 탄이 몸을 지나간다 (한 판 ${H.sky.cloud.max}번)`,
      H.hint.riddle.cloud
    );
    void sv;
  }

  // 판 끝 기록용 (효과 없음): 1부 = G.hid.got, 하늘 판 = G.sky.hid.got (+ 고비 공명 이름)
  function list(part) {
    const g = G();
    if (!g) return [];
    const a = part === 'sky' ? [] : ((g.hid && g.hid.got) || []).slice(),
      K = g.sky;
    if (part !== 'one' && K && K.hid) a.push(...K.hid.got);
    return a;
  }

  // v52: 지금 켜진 비기의 이름·한 줄 효과·아이콘(있는 기술 아이콘). 하늘 판 = 비기·고비 공명·구름 타기, 1부 = 삼재 합일(카드로 얻는 히든 기술은 game.js 가 카드로 보여 줌)
  const PRE = { fire: 'sf', water: 'sw', elec: 'se', wind: 'sn', dark: 'sd', blue: 'sb' };
  function info(id) {
    if (id.startsWith('bigi_')) {
      const el = id.slice(5),
        c = H.sky.bigi[el];
      return { id, d: D.SKILLS[PRE[el] + '_a'], name: c.name, desc: c.desc, sub: `${D.DRAGONS[el].name}의 비기`, sky: 1 };
    }
    if (id === 'cloud')
      return {
        id,
        d: { icon: [1, 9] },
        name: '구름 타기',
        desc: `바람길을 ${H.sky.cloud.win}초 안에 두 번 타면 ${H.sky.cloud.dur}초 동안 적 탄이 몸을 지나간다 (한 판 ${H.sky.cloud.max}번)`,
        sub: '하늘 길 비기',
        sky: 1
      };
    const r = Object.values(H.sky.res).find((x) => 'res_' + x.id === id);
    return r ? { id, d: { icon: [2, 12] }, name: r.name, desc: r.desc, sub: '고비 공명', sky: 1 } : null;
  }
  function held() {
    const g = G();
    if (!g) return [];
    if (g.sky) return ((g.sky.hid && g.sky.hid.got) || []).map(info).filter(Boolean);
    return g.hid && g.hid.on.trinity
      ? [
          {
            id: 'trinity',
            d: { icon: [3, 7] },
            name: '삼재 합일',
            desc: `${H.trinity.every}초마다 가장 많이 키운 세 속성의 고리가 차례로 퍼진다`
          }
        ]
      : [];
  }

  function init(api) {
    if (OFF) return null;
    A = api;
    D = api.D;
    H = D.HIDDEN;
    if (!H) return null;
    if (!STN) {
      H.steam.r = H.steam.r50;
      H.steam.dmg = H.steam.dmg50;
    } // v53: ?steam50 은 터지는 범위·피해도 그때 값
    if (ST50) {
      const k = H.skills.steam,
        X = H.steam.txt50;
      k.req = k.req50;
      k.wt = k.wt50;
      H.steam.cloud = H.steam.cloud50;
      k.desc = k.desc.slice();
      k.desc[0] = X.d0;
      k.desc[3] = X.d3;
      D.COMBO.eff.steam = X.eff;
      H.hint.riddle.steam = X.riddle;
      H.hint.near.steam = X.near;
      if (D.RUMOR) D.RUMOR.text.s_steam = X.rumor;
    } // v53: v50~v52 그대로
    for (const c of Object.values(H.sky.bigi))
      if (c.nw && !c.nw0) {
        c.nw0 = [c.ab, c.sum, c.br];
        [c.ab, c.sum, c.br] = c.nw;
      } // v41 Y: 비기 문턱 새 값 (한 번만, 옛 값은 nw0)
    for (const [k, d] of Object.entries(H.skills)) {
      if (!D.SKILLS[k]) D.SKILLS[k] = d;
      if (H.hint.riddle[k]) D.SKILLS[k].riddle = H.hint.riddle[k];
    } // v44: 비법서 '???' 수수께끼   // 카드는 켰을 때만 넣음 → ?nohidden 은 카드 뽑기 난수가 원래와 같음
    return (window.HIDDEN.H = {
      triN,
      full: () => n1() >= H.cap,
      pool,
      hit,
      fire,
      steam50: ST50,
      hurt,
      pass,
      skills,
      draw,
      hud,
      lore,
      list,
      held,
      get cfg() {
        return H;
      }
    });
  }
  return { init, OFF };
})();
