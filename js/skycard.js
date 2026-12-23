'use strict';
// v53 용 전용 카드 재정비 (2026-12-17 용기술밸런스 E). 하늘 판 용 전용 카드 A·B·비기 중 바뀐 것의 동작과 그림.
// game.js 가 init(api) 로 부르고, updateSkills 끝에서 update(dt), 하늘 판 그리기에서 draw('under'|'fx') 를 부른다.
// ?oldsk2 = v52c 그대로(이 파일은 아무것도 안 함 → 같은 씨앗 결과 같음). 1부에서는 아무것도 안 함.
// 바뀐 카드: 화룡 A 화염탄(sf_a)·B 화염 고리(sf_b)·비기 화룡의 숨 / 수룡 A 해일(sw_a)·B 물 방벽(sw_b)·비기 되돌이 물결
//  (단계2: 뇌룡 A 뇌창(se_a)·비기 뇌운 공명 / 풍룡 A 돌풍 벽(sn_a) / 그림만: 뇌운 전기장·회오리·먹물 번짐·포효)
window.SKYCARD = (() => {
  const N8 = (id) => (window.INK58 && window.INK58.ready(id) ? window.INK58 : null); // v58 먹선 3차(못 받았거나 ?ink57 이면 null → v57)
  const N7 = (id) => (window.INK57 && window.INK57.ready(id) ? window.INK57 : null); // v57 먹선 그림(못 받았거나 ?ink56 이면 null → v56)
  const JET = !/[?&](bigi66|ink5[0-6]|v([1-5]\d|6[0-6]))(=|&|$)/.test(location.search) && window.DATA && window.DATA.P67 && window.DATA.P67.bigi; // v67 화룡의 숨 한 줄기. ?bigi66 = 전처럼 부채꼴
  const OLD = /[?&]oldsk2(=|&|$)/.test(location.search),
    TAU = Math.PI * 2;
  const D = window.DATA,
    C = D && D.SKY && D.SKY.sk2;
  // ---- v54-A 밸런스 수치(sk2.v54). ?bal53 = v53 수치
  const V4 = !OLD && C && C.v54 && !/[?&]bal53(=|&|$)/.test(location.search) ? C.v54 : null;
  if (V4) {
    for (const k of Object.keys(V4)) if (k !== 'brK' && k !== 'pwK' && k !== 'desc' && k !== 'br' && C[k]) Object.assign(C[k], V4[k]);
    Object.assign(D.SKY.skill.brK, V4.brK);
    Object.assign(D.SKY.skill.br, V4.br);
    for (const k in V4.desc) Object.assign(C.text[k].desc, V4.desc[k]);
  }
  const cl01 = (v) => Math.max(0, Math.min(1, v));
  const pwK = (id) => (V4 && V4.pwK[id]) || 1; // 하늘 길 보스전 숨결(기본 탄) 피해 배율
  // ---- 하늘 판 필살 수치 (sk2.ult[용] 을 D.SKY.ULT[용] 에 덮어씀). ?oldult2 면 v52c 그대로. 하늘 판만(2부 이야기 판의 필살은 안 건드림)
  if (C && C.ult && !/[?&]oldult2(=|&|$)/.test(location.search))
    for (const [id, u] of Object.entries(C.ult)) Object.assign(D.SKY.ULT[id], u);
  if (C && C.brK54 && window.STAR54 && window.STAR54.on) Object.assign(D.SKY.skill.brK, C.brK54); // v56 청룡 하늘 숨결 배율(?blue54 면 안 함)
  // ---- 카드 피해 배율 (sk2.dmgK 를 D.SKY.skill.dmg 에 덮어씀: 1부 엔진을 빌려 쓰는 카드도 여기서 맞춤). ?oldsk2 면 v52c 그대로
  if (!OLD && C && C.dmgK) Object.assign(D.SKY.skill.dmg, C.dmgK);
  // ---- 글 바꾸기 (data.js 를 읽는 쪽이 모두 늦게 읽으므로 여기서 덮어씀). ?oldsk2 면 그대로
  if (!OLD && C) {
    for (const [k, t] of Object.entries(C.text)) Object.assign(D.SKILLS[k], t);
    for (const [id, t] of Object.entries(C.bigiText)) Object.assign(D.HIDDEN.sky.bigi[id], t);
    D.HIDDEN.hint.riddle.bigiD = C.riddle;
  }
  const IK = window.INK53 || {};
  if (IK.text) IK.text(); // v54 B: 붓 획 그림 · 청룡 글
  const OWN = OLD || !C ? {} : C.own; // 이 파일이 맡는 카드(게임의 1부 기술 빌려 쓰기에서 빠짐)
  let A = null;
  const angDiff = (a, b) => {
    let d = (a - b) % TAU;
    if (d > Math.PI) d -= TAU;
    if (d < -Math.PI) d += TAU;
    return d;
  };
  function init(api) {
    A = api;
    return OLD || !C ? null : pub;
  }
  const lv = (k) => A.lvOf(k);
  const st = () => {
    const K = A.G.sky;
    return (
      K.sk2 ||
      (K.sk2 = {
        blk: {},
        shot: 0,
        dmg: {},
        ring: [],
        cool: [],
        waves: [],
        walls: [],
        lances: [],
        gw: { hp: 0, max: 0, re: 0, hitT: 0, flash: 0 },
        bt: {},
        pulseT: 0,
        br: null,
        drops: 0
      })
    );
  };
  // 피해: 카드마다 배율(D.SKY.skill.dmg) · 속성 보너스 · 용의 속성(elemK). src 별로 준 피해를 셈(측정용, 판정과 무관)
  function P(k, el) {
    const g = A.G,
      s = g.stat;
    return s.power * A.elBonus(el) * ((D.SKY.skill.dmg || {})[k] || 1) * (s.elemK || 1);
  }
  function hit(e, dmg, x, y, kb, el, src) {
    const h0 = e.hp,
      BL = window.__BAL;
    if (BL && BL.as) BL.as(src === 'bigi' ? 'bigi' : BL.card(src), () => A.hurtEnemy(e, dmg, x, y, kb, el));
    else A.hurtEnemy(e, dmg, x, y, kb, el);
    /* __BAL = F 측정 도구(계측 사본에만 있음) */ const s = st();
    if (!e.prop) s.dmg[src] = (s.dmg[src] || 0) + Math.max(0, h0 - Math.max(0, e.hp));
  }
  function hitC(x, y, r, dmg, kb, tag, cdT, el, src) {
    const g = A.G;
    let n = 0;
    for (const e of g.enemies) {
      if (e.dead) continue;
      const rr = r + e.r;
      if ((e.x - x) * (e.x - x) + (e.y - y) * (e.y - y) < rr * rr) {
        if (tag) {
          if ((e.hitCd[tag] || 0) > g.t) continue;
          e.hitCd[tag] = g.t + cdT;
        }
        hit(e, dmg, x, y, kb, el, src);
        n++;
      }
    }
    return n;
  }
  const hs = () => {
    const g = A.G;
    return g.stat.haste * (1 - 0.04 * g.p.stage) * (A.ms('haste', 15) ? D.SKY.ms.skHaste : 1);
  };
  const AR = () => {
    const g = A.G;
    return g.stat.area * g.S * (1 + 0.04 * g.p.stage);
  };
  const ready = (k, base) => {
    const cd = A.G.cd;
    cd[k] = (cd[k] === undefined ? base * 0.4 : cd[k]) - A.dt;
    if (cd[k] <= 0) {
      cd[k] += base * hs();
      return true;
    }
    return false;
  };
  // 적 탄 막기: 막은 탄은 바로 빼고 수를 셈(측정 칸 '막은 수')
  const SOFT = {}; // 필살 시트 낱장의 네모 테두리를 둥글게 지운 복사본(한 번만 만듦)
  function softCell(key, id) {
    if (SOFT[key]) return SOFT[key];
    const U = window.UltFX;
    if (!U || !U.ready(id)) return null;
    const c = document.createElement('canvas');
    c.width = c.height = 192;
    const o = c.getContext('2d');
    U.art(o, key, 96, 96, 192, 192, 1, 0, false);
    o.globalCompositeOperation = 'destination-in';
    const g = o.createRadialGradient(96, 96, 30, 96, 96, 96);
    g.addColorStop(0, 'rgba(0,0,0,1)');
    g.addColorStop(0.6, 'rgba(0,0,0,0.8)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    o.fillStyle = g;
    o.fillRect(0, 0, 192, 192);
    return (SOFT[key] = c);
  }
  const SMALL = {}; // 불꽃 낱장(688×1024)을 작은 캔버스에 한 번만 줄여 둔 것 — 매 프레임 큰 그림을 줄이면 느린 기기에서 무거움(4배 느린 CPU에서 프레임당 ~2ms)
  function smallCell(key, id) {
    if (SMALL[key]) return SMALL[key];
    const U = window.UltFX;
    if (!U || !U.ready(id)) return null;
    const c = document.createElement('canvas');
    c.width = 172;
    c.height = 256;
    U.art(c.getContext('2d'), key, 86, 128, 172, 256, 1, 0, false);
    return (SMALL[key] = c);
  }
  window.PH67.clr.push(() => {
    for (const o of [SOFT, SMALL]) for (const k in o) delete o[k];
  }); // v67: 예비 시트로 만든 작은 사본은 진짜 시트가 오면 다시 만듦
  function sart(ctx, key, id, x, y, w, h, a, rot, flip) {
    const im = smallCell(key, id);
    if (!im) return window.UltFX.art(ctx, key, x, y, w, h, a, rot, flip);
    if (a <= 0.004 || w <= 0) return;
    ctx.save();
    ctx.globalAlpha = Math.min(1, a);
    ctx.translate(x, y);
    if (rot) ctx.rotate(rot);
    if (flip) ctx.scale(-1, 1);
    ctx.drawImage(im, -w / 2, -h / 2, w, h);
    ctx.restore();
  }
  function block(test, id) {
    const g = A.G,
      E = g.eshots;
    let n = 0,
      w = 0;
    for (let i = 0; i < E.length; i++) {
      const q = E[i];
      if (q.t > 0 && test(q)) {
        q.blocked = id;
        n++;
        continue;
      }
      if (n) E[w] = q;
      w++;
    }
    if (n) E.length = w;
    return n;
  } // 제자리에서 빼기(막은 게 없으면 배열을 새로 만들지 않음)

  // 바라보는 쪽 ±cone 안에서 가장 가까운 적(없으면 null) / 그 쪽 각도(없으면 바라보는 쪽). 게임 난수 안 씀
  function coneNear(x, y, a, cone, R) {
    let best = null,
      bd = R * R;
    for (const e of A.G.enemies) {
      if (e.dead || e.prop) continue;
      const dx = e.x - x,
        dy = e.y - y,
        d = dx * dx + dy * dy;
      if (d >= bd) continue;
      if (Math.abs(angDiff(Math.atan2(dy, dx), a)) > cone) continue;
      bd = d;
      best = e;
    }
    return best;
  }
  function aimCone(x, y, a, cone, R) {
    const e = coneNear(x, y, a, cone, R);
    return e ? Math.atan2(e.y - y, e.x - x) : a;
  }
  // 바라보는 쪽 화면 끝까지 거리(용 중심 기준 보이는 사각형)
  function toEdge(x, y, a) {
    const g = A.G,
      c = Math.cos(a),
      sn = Math.sin(a),
      hx = A.VW() / 2,
      hy = A.VH() / 2,
      ox = x - g.p.x,
      oy = y - g.p.y;
    let t = 1e9;
    if (Math.abs(c) > 1e-6) t = Math.min(t, ((c > 0 ? hx : -hx) - ox) / c);
    if (Math.abs(sn) > 1e-6) t = Math.min(t, ((sn > 0 ? hy : -hy) - oy) / sn);
    return Math.max(t, 400 * g.S);
  }
  function lineHit(x, y, a, l, hw, fn) {
    const c = Math.cos(a),
      sn = Math.sin(a);
    for (const e of A.G.enemies) {
      if (e.dead) continue;
      const dx = e.x - x,
        dy = e.y - y,
        al = dx * c + dy * sn;
      if (al < -e.r || al > l + e.r) continue;
      if (Math.abs(-dx * sn + dy * c) < hw + e.r) fn(e);
    }
  }
  // ================= 갱신 =================
  function update(dt) {
    const g = A.G;
    if (!g || !g.sky || !A.SKYV()) return;
    A.dt = dt;
    const s = st(),
      p = g.p,
      S = g.S,
      aim = p.aim;
    let L;
    // ---- 화룡 A 화염탄: 큰 불덩이 → 처음 맞거나 사거리 끝에서 터져 둘레에 불
    if ((L = lv('sf_a')) && ready('sf_a', L >= 5 ? C.fa.cd5 : C.fa.cd)) {
      const n = 1 + (L >= 4),
        dmg = (C.fa.dmg + C.fa.dmg2 * (L >= 2) + C.fa.dmg6 * (L >= 6)) * P('sf_a', 'fire'),
        R = (C.fa.boom + C.fa.boom3 * (L >= 3)) * AR(),
        NR = A.near().length,
        [mx, my] = NR ? A.nearPt() : A.mouth(); /* v54-A: 몸에 겹친 적이 있으면 불덩이가 몸에서 나가 바로 터짐 */
      const a0 = aimCone(mx, my, aim, C.fa.cone, C.fa.seek * S);
      for (let i = 0; i < n; i++) {
        const a = a0 + (i - (n - 1) / 2) * C.fa.spread;
        g.shots.push({
          k: 'sk2',
          kind: 'fb',
          el: 'fire',
          x: mx,
          y: my,
          vx: Math.cos(a) * C.fa.spd * S,
          vy: Math.sin(a) * C.fa.spd * S,
          r: C.fa.r * S,
          dmg,
          R,
          t: C.fa.life,
          ember: L >= 6,
          src: 'sf_a'
        });
      }
      A.sfx('shoot');
      p.kick = 0.8;
    }
    // ---- 화룡 B 화염 고리: 큰 불꽃이 돌며 태움 + 적 탄을 태워 없앰(불꽃마다 막은 뒤 식음)
    if ((L = lv('sf_b'))) {
      const n = 2 + (L >= 2) + (L >= 4),
        R = C.fb.R * AR() * D.SKY.skill.rK,
        fr = C.fb.r * S,
        dmg = (C.fb.dmg + C.fb.dmg3 * (L >= 3)) * P('sf_b', 'fire');
      g.orbitA = (g.orbitA || 0) + dt * (L >= 5 ? C.fb.spin5 : C.fb.spin);
      while (s.cool.length < n) s.cool.push(0);
      s.ring = [];
      for (let i = 0; i < n; i++) {
        s.cool[i] = Math.max(0, s.cool[i] - dt);
        const a = g.orbitA + (i / n) * TAU,
          x = p.x + Math.cos(a) * R,
          y = p.y + Math.sin(a) * R;
        s.ring.push({ x, y, a, c: s.cool[i] });
        hitC(x, y, fr, dmg, C.fb.kb * S, 'sk_fb', 0.45, 'fire', 'sf_b');
        if (s.cool[i] <= 0) {
          const br = fr * C.fb.blockK;
          let got = 0;
          block((q) => {
            if (got || q.big) return false;
            const ok = (q.x - x) * (q.x - x) + (q.y - y) * (q.y - y) < (br + q.r) * (br + q.r);
            if (ok) got = 1;
            return ok;
          }, 'sf_b');
          if (got) {
            s.cool[i] = C.fb.cool;
            s.blk.sf_b = (s.blk.sf_b || 0) + 1;
            s.bt.fb = s.bt.fb || [];
            if (s.bt.fb.length < 12) s.bt.fb.push({ x, y, t: 0.3 });
          }
        }
      }
      for (const e of A.near())
        if ((e.hitCd.sk_fb || 0) <= g.t) {
          e.hitCd.sk_fb = g.t + 0.45;
          hit(e, dmg, p.x, p.y, C.fb.kb * S, 'fire', 'sf_b');
        } /* v54-A 고리 안쪽에 겹친 적 */
      s.fbR = R;
      s.fbr = fr;
      s.fbN = n;
      if (L >= 6 && (s.pulseT -= dt) <= 0) {
        s.pulseT = C.fb.pulse * hs();
        s.pulses = s.pulses || [];
        s.pulses.push({ t: 0, d: C.fb.pulseT, R0: R, R1: R * C.fb.pulseK, dmg: dmg * C.fb.pulseDmg, tag: 'skp' + ((g.t * 1000) | 0) });
      }
    } else {
      s.ring = [];
      s.cool.length = 0;
    }
    if (s.pulses) {
      for (const q of s.pulses) {
        q.t += dt;
        const r = q.R0 + (q.R1 - q.R0) * Math.min(1, q.t / q.d),
          band = 60 * S;
        for (const e of g.enemies) {
          if (e.dead || (e.hitCd[q.tag] || 0) > g.t) continue;
          const d = Math.hypot(e.x - p.x, e.y - p.y);
          if (d < r + e.r && d > r - band - e.r) {
            e.hitCd[q.tag] = g.t + 5;
            hit(e, q.dmg, p.x, p.y, 220 * S, 'fire', 'sf_b');
          }
        }
      }
      s.pulses = s.pulses.filter((q) => q.t < q.d + 0.15);
    }
    // ---- 수룡 A 해일: 1부 파도 물마루를 가로 띠로 세워 바라보는 쪽으로 직진, 모두 꿰뚫고 살짝 밀고 느려지게
    if ((L = lv('sw_a')) && ready('sw_a', L >= 4 ? C.wa.cd4 : C.wa.cd)) {
      const go = (wait) =>
        s.waves.push({
          x: p.x,
          y: p.y,
          a: aim,
          t: 0,
          d: C.wa.life,
          wait,
          hw: (C.wa.hw + C.wa.hw3 * (L >= 3)) * AR(),
          th: C.wa.th * S,
          v: C.wa.spd * S,
          dmg: (C.wa.dmg + C.wa.dmg2 * (L >= 2) + C.wa.dmg5 * (L >= 5)) * P('sw_a', 'water'),
          tag: 'skw' + ((Math.random() * 1e6) | 0)
        });
      go(0);
      if (L >= 6) go(C.wa.gap);
      A.sfx('water');
    }
    for (const w of s.waves) {
      if (w.wait > 0) {
        w.wait -= dt;
        if (w.wait <= 0) {
          w.x = p.x;
          w.y = p.y;
          w.a = aim;
        }
        continue;
      }
      w.t += dt;
      const c = Math.cos(w.a),
        sn = Math.sin(w.a),
        fwd = C.wa.r0 * S + w.v * w.t;
      for (const e of g.enemies) {
        if (e.dead || (e.hitCd[w.tag] || 0) > g.t) continue;
        const dx = e.x - w.x,
          dy = e.y - w.y,
          al = dx * c + dy * sn,
          pr = -dx * sn + dy * c;
        if (Math.abs(al - fwd) < w.th + e.r && Math.abs(pr) < w.hw + e.r) {
          e.hitCd[w.tag] = g.t + 9;
          hit(e, w.dmg, e.x - c * 50, e.y - sn * 50, C.wa.kb * S, 'water', 'sw_a');
        }
      }
    }
    s.waves = s.waves.filter((w) => w.wait > 0 || w.t < w.d);
    // ---- 수룡 B 물 방벽: 바라보는 쪽 반원 물막이. 적 탄을 막고(내구 N발), 다 막으면 부서졌다가 다시 섬. 닿은 적은 피해 + 밀림
    const W = s.gw;
    if ((L = lv('sw_b'))) {
      const max = C.wb.hp + C.wb.hp2 * (L >= 2),
        R = C.wb.R * AR(),
        half = L >= 3 ? C.wb.half3 : C.wb.half,
        band = C.wb.band * S,
        dmg = (C.wb.dmg + C.wb.dmg5 * (L >= 5)) * P('sw_b', 'water');
      if (W.max !== max) {
        W.hp += max - W.max;
        W.max = max;
      }
      W.R = R;
      W.half = half;
      W.a = aim;
      W.flash = Math.max(0, W.flash - dt);
      if (W.hp <= 0) {
        W.re -= dt;
        if (W.re <= 0) {
          W.hp = max;
          W.up = 0.35;
        }
      }
      W.up = Math.max(0, (W.up || 0) - dt);
      if (W.hp > 0) {
        const inW = (x, y, rr) => {
          const d = Math.hypot(x - p.x, y - p.y);
          return Math.abs(d - R) < band + rr && Math.abs(angDiff(Math.atan2(y - p.y, x - p.x), aim)) < half + rr / R;
        };
        let n = 0;
        const B = [];
        block((q) => {
          if (W.hp - n <= 0 || q.big) return false;
          if (!inW(q.x, q.y, q.r)) return false;
          n++;
          B.push([q.x, q.y]);
          return true;
        }, 'sw_b');
        if (n) {
          W.hp -= n;
          W.flash = 0.18;
          s.blk.sw_b = (s.blk.sw_b || 0) + n;
          s.bt.wb = (s.bt.wb || []).concat(B.slice(0, 6).map(([x, y]) => ({ x, y, t: 0.3 }))).slice(-12);
          if (s.bigiW) for (const [x, y] of B) s.bigiW.push([x, y]);
          if (W.hp <= 0) {
            W.hp = 0;
            W.re = (L >= 4 ? C.wb.re4 : C.wb.re) * hs();
            W.brk = 0.5;
            if (L >= 6) {
              const bx = p.x + Math.cos(aim) * R,
                by = p.y + Math.sin(aim) * R;
              hitC(bx, by, R * C.wb.burstR, dmg * C.wb.burstK, 420 * S, null, 0, 'water', 'sw_b');
              s.splash = { x: bx, y: by, t: 0.45, d: 0.45, r: R * C.wb.burstR };
            }
            A.sfx('water');
          }
        }
        W.sT = (W.sT ?? C.wb.surge) - dt;
        if (W.sT <= 0) {
          W.sT = (L >= 5 ? C.wb.surge5 : C.wb.surge) * hs();
          (s.surges || (s.surges = [])).push({
            a: aim,
            half,
            R0: R,
            R1: R * C.wb.surgeR,
            t: 0,
            d: C.wb.surgeT,
            dmg: dmg * C.wb.surgeK,
            hit: new Set()
          });
          const q = s.surges[s.surges.length - 1];
          for (const e of A.near()) {
            q.hit.add(e);
            hit(e, q.dmg, p.x, p.y, C.wb.kb * S, 'water', 'sw_b');
          }
        } /* 물살: 서 있는 방벽이 앞으로 밀려 나가 적을 침 */
        for (const e of g.enemies) {
          if (e.dead || (e.hitCd.sk_wb || 0) > g.t) continue;
          if (inW(e.x, e.y, e.r)) {
            e.hitCd.sk_wb = g.t + C.wb.tick;
            hit(e, dmg, p.x, p.y, C.wb.kb * S, 'water', 'sw_b');
          }
        }
      }
    } else {
      W.hp = 0;
      W.max = 0;
      W.re = 0;
    }
    if (s.surges) {
      for (const q of s.surges) {
        q.t += dt;
        const k = Math.min(1, q.t / q.d),
          r = q.R0 + (q.R1 - q.R0) * k,
          bw = C.wb.band * S * 2.2;
        for (const e of g.enemies) {
          if (e.dead || q.hit.has(e)) continue;
          const d = Math.hypot(e.x - p.x, e.y - p.y);
          if (Math.abs(d - r) < bw + e.r && Math.abs(angDiff(Math.atan2(e.y - p.y, e.x - p.x), q.a)) < q.half + e.r / r) {
            q.hit.add(e);
            hit(e, q.dmg, p.x, p.y, C.wb.kb * S, 'water', 'sw_b');
          }
        }
      }
      s.surges = s.surges.filter((q) => q.t < q.d);
    }
    W.brk = Math.max(0, (W.brk || 0) - dt);
    if (s.splash && (s.splash.t -= dt) <= 0) s.splash = null;
    for (const k in s.bt) {
      for (const q of s.bt[k]) q.t -= dt;
      s.bt[k] = s.bt[k].filter((q) => q.t > 0);
    }
    // ---- 뇌룡 A 뇌창: 바라보는 쪽 화면 끝까지 곧은 번개 줄기(순간 관통). 맞은 적 잠깐 마비. 3단계 줄기 +1(부채꼴), 6단계 끝에서 세 갈래
    if ((L = lv('se_a')) && ready('se_a', L >= 4 ? C.ea.cd4 : C.ea.cd)) {
      const n = 1 + (L >= 3),
        dmg = (C.ea.dmg + C.ea.dmg2 * (L >= 2) + C.ea.dmg5 * (L >= 5)) * P('se_a', 'elec'),
        [mx, my] = A.mouth(),
        hw = C.ea.w * S,
        hitE = new Set();
      for (let i = 0; i < n; i++) {
        const a = aim + (i - (n - 1) / 2) * C.ea.spread,
          len = toEdge(mx, my, a) * C.ea.over,
          segs = [[mx, my, a, len]];
        if (L >= 6) {
          const ex = mx + Math.cos(a) * len,
            ey = my + Math.sin(a) * len;
          for (const o of [-C.ea.fork, 0, C.ea.fork]) segs.push([ex, ey, a + o, len * C.ea.forkL]);
        }
        for (const [x0, y0, aa, l] of segs) {
          lineHit(x0, y0, aa, l, hw, (e) => {
            if (hitE.has(e)) return;
            hitE.add(e);
            hit(e, dmg, e.x, e.y, 0, 'elec', 'se_a');
            if (!e.boss) e.stun = Math.max(e.stun || 0, C.ea.stun);
          });
          s.lances.push({ x: x0, y: y0, a: aa, l, t: C.ea.show, d: C.ea.show, seed: (g.t * 977 + i * 13 + l) % 97 });
        }
      }
      for (const e of A.near())
        if (!hitE.has(e)) {
          hitE.add(e);
          hit(e, dmg, e.x, e.y, 0, 'elec', 'se_a');
          if (!e.boss) e.stun = Math.max(e.stun || 0, C.ea.stun);
        }
      s.lanceHit = [...hitE];
      A.sfx('zap');
    }
    for (const q of s.lances) q.t -= dt;
    if (s.lances.length) s.lances = s.lances.filter((q) => q.t > 0);
    // ---- 풍룡 A 돌풍 벽: 넓은 바람 벽이 밀고 나가며(관통) 적을 크게 뒤로 밀어냄. 6단계: 지나간 자리에 1초 바람길(이동 빨라짐)
    if ((L = lv('sn_a')) && ready('sn_a', L >= 4 ? C.na.cd4 : C.na.cd)) {
      s.walls.push({
        x: p.x,
        y: p.y,
        a: aim,
        t: 0,
        d: C.na.life,
        hw: (C.na.hw + C.na.hw3 * (L >= 3)) * AR(),
        th: C.na.th * S,
        v: C.na.spd * S,
        kb: (L >= 5 ? C.na.kb5 : C.na.kb) * S,
        dmg: (C.na.dmg + C.na.dmg2 * (L >= 2) + C.na.dmg6 * (L >= 6)) * P('sn_a', 'wind'),
        tag: 'skn' + ((Math.random() * 1e6) | 0),
        trail: L >= 6
      });
      A.sfx('shoot');
    }
    for (const w of s.walls) {
      w.t += dt;
      const c = Math.cos(w.a),
        sn = Math.sin(w.a),
        fwd = C.na.r0 * S + w.v * w.t;
      w.cx = w.x + c * fwd;
      w.cy = w.y + sn * fwd;
      for (const e of g.enemies) {
        if (e.dead || (e.hitCd[w.tag] || 0) > g.t) continue;
        const dx = e.x - w.x,
          dy = e.y - w.y,
          al = dx * c + dy * sn,
          pr = -dx * sn + dy * c;
        if (Math.abs(al - fwd) < w.th + e.r && Math.abs(pr) < w.hw + e.r) {
          e.hitCd[w.tag] = g.t + 9;
          hit(e, w.dmg, e.x - c * 100, e.y - sn * 100, w.kb, 'wind', 'sn_a');
        }
      }
      if (w.trail) {
        const dx = p.x - w.x,
          dy = p.y - w.y,
          al = dx * c + dy * sn,
          pr = -dx * sn + dy * c;
        if (al > 0 && al < fwd && Math.abs(pr) < w.hw) g.sky.boost = Math.max(g.sky.boost, 0.12);
      }
    }
    s.walls = s.walls.filter((w) => w.t < w.d + (w.trail ? C.na.trailT : 0));
    // 화염탄 날기·터지기 (G.shots 안 k:'sk2' — 게임의 updateShots 는 움직이기만 함)
    if (s.booms) {
      for (const b of s.booms) b.t += dt;
      s.booms = s.booms.filter((b) => b.t < b.d);
    }
    for (const q of g.shots) {
      if (q.k !== 'sk2') continue;
      if (q.kind === 'fb' && C.fa.home) {
        const c0 = Math.atan2(q.vy, q.vx),
          e = coneNear(q.x, q.y, c0, 1.0, C.fa.seek * 0.7 * S);
        if (e) {
          const v = Math.hypot(q.vx, q.vy),
            tr = dt * C.fa.home,
            n2 = c0 + Math.max(-tr, Math.min(tr, angDiff(Math.atan2(e.y - q.y, e.x - q.x), c0)));
          q.vx = Math.cos(n2) * v;
          q.vy = Math.sin(n2) * v;
        }
      }
      if (q.kind === 'fb') {
        let boom = q.t <= dt + 1e-6;
        /* 다음 updateShots 에서 사라지기 전에 터짐 */ if (!boom)
          for (const e of g.enemies) {
            if (e.dead) continue;
            const rr = q.r + e.r;
            if ((e.x - q.x) * (e.x - q.x) + (e.y - q.y) * (e.y - q.y) < rr * rr) {
              hit(e, q.dmg, q.x - q.vx * 0.05, q.y - q.vy * 0.05, 120 * S, 'fire', q.src);
              boom = true;
              break;
            }
          }
        if (boom) {
          q.t = 0;
          hitC(q.x, q.y, q.R, q.dmg * C.fa.boomK, 200 * S, null, 0, 'fire', q.src);
          g.fx.push({ k: 'boom', x: q.x, y: q.y, t: 0.45, d: 0.45, s: q.R * C.fa.drawB });
          (s.booms || (s.booms = [])).push({ x: q.x, y: q.y, R: q.R, t: 0, d: 0.32 });
          /* 그림 = 판정 크기: 불 폭발 + 판정 반지름까지 퍼지는 불 테 */ A.sfx('boom');
          if (q.ember)
            for (let i = 0; i < 3; i++) {
              const a = Math.atan2(q.vy, q.vx) + (i - 1) * 0.9;
              g.shots.push({
                k: 'sk2',
                kind: 'em',
                el: 'fire',
                x: q.x,
                y: q.y,
                vx: Math.cos(a) * C.fa.emSpd * S,
                vy: Math.sin(a) * C.fa.emSpd * S,
                r: C.fa.emR * S,
                dmg: q.dmg * C.fa.emK,
                t: C.fa.emLife,
                src: q.src
              });
            }
        }
      } else if (q.kind === 'em' || q.kind === 'drop') {
        for (const e of g.enemies) {
          if (e.dead) continue;
          const rr = q.r + e.r;
          if ((e.x - q.x) * (e.x - q.x) + (e.y - q.y) * (e.y - q.y) < rr * rr) {
            hit(e, q.dmg, q.x, q.y, 60 * S, q.el, q.src);
            q.t = 0;
            g.fx.push({ k: q.el === 'water' ? 'splash' : 'boom', x: q.x, y: q.y, t: 0.2, d: 0.2, s: 46 * S });
            break;
          }
        }
      }
    }
  }

  // ================= 비기 (hidden.js 의 비기 효과 자리에서 부름). cnt = 발동 셈. 맡지 않는 용이면 false =================
  function bigi(id, dt, cnt) {
    const g = A.G,
      s = st(),
      p = g.p,
      S = g.S;
    if (id === 'fire') {
      // 화룡의 숨: every 초마다 dur 초 동안 바라보는 쪽 부채꼴로 불을 뿜음
      const B = C.bf;
      if (!s.br) {
        s.brT = (s.brT ?? B.first) - dt;
        if (s.brT <= 0) {
          s.brT = B.every * hs();
          s.br = { t: 0, tick: 0 };
          cnt();
          A.sfx('boom');
        }
      }
      if (s.br) {
        const b = s.br,
          len0 = Math.min(A.VW(), A.VH()) * B.len,
          len = len0 * (JET ? JET.len : 1),
          [mx, my] = A.mouth();
        b.t += dt;
        b.len = len;
        if (JET) b.w = len0 * JET.w1;
        b.a = p.aim;
        b.x = mx;
        b.y = my;
        if ((b.tick -= dt) <= 0) {
          b.tick = B.tick;
          const dmg = B.dmg * P('bigi', 'fire'),
            NL = new Set(A.near()),
            jc = Math.cos(p.aim),
            js = Math.sin(p.aim);
          for (const e of g.enemies) {
            if (e.dead) continue;
            const dx = e.x - mx,
              dy = e.y - my,
              d = Math.hypot(dx, dy);
            if (JET) {
              const u = dx * jc + dy * js,
                v = Math.abs(dy * jc - dx * js);
              if ((u > 0 && u < len + e.r && v < len0 * (JET.w0 + (JET.w1 - JET.w0) * Math.min(1, u / len)) + e.r) || d < e.r * 1.5 || NL.has(e)) hit(e, dmg, mx, my, 60 * S, 'fire', 'bigi');
              continue;
            }
            if (
              d < len + e.r &&
              (d < e.r * 1.5 || NL.has(e) || Math.abs(angDiff(Math.atan2(dy, dx), p.aim)) < B.half + (e.r / Math.max(d, 1)) * 0.5)
            )
              hit(e, dmg, mx, my, 60 * S, 'fire', 'bigi');
          }
          if (A.HIDfire) A.HIDfire(mx, my, len, p.aim, JET ? Math.atan2(b.w, len) + 0.12 : B.half);
        }
        if (b.t >= B.dur) s.br = null;
      }
      return true;
    }
    if (id === 'water') {
      // 되돌이 물결: 물 방벽이 막은 탄이 물방울이 되어 가까운 적에게 되날아감
      const B = C.bw;
      s.bigiW = s.bigiW || [];
      let n = 0;
      for (const [x, y] of s.bigiW) {
        const e = A.nearestEnemy(x, y, B.range * S);
        if (!e) continue;
        const a = Math.atan2(e.y - y, e.x - x);
        n++;
        g.shots.push({
          k: 'sk2',
          kind: 'drop',
          el: 'water',
          x,
          y,
          vx: Math.cos(a) * B.spd * S,
          vy: Math.sin(a) * B.spd * S,
          r: B.r * S,
          dmg: B.dmg * P('bigi', 'water'),
          t: B.life,
          src: 'bigi'
        });
      }
      s.bigiW.length = 0;
      if (n) {
        cnt();
        s.drops += n;
      }
      return true;
    }
    if (id === 'elec') {
      // 뇌운 공명: 뇌창이 전기장 안의 적을 지나면 전기장 둘레에서 번개가 여섯 갈래로 뻗음
      const B = C.be,
        R = g.fieldR;
      if (s.lanceHit && R) {
        const inF = s.lanceHit.some((e) => Math.hypot(e.x - p.x, e.y - p.y) < R * B.fieldK);
        s.lanceHit = null;
        if (inF) {
          cnt();
          const dmg = B.dmg * P('bigi', 'elec'),
            hitE = new Set(),
            ph = (g.t * 1.7) % TAU;
          for (let i = 0; i < B.n; i++) {
            const a = ph + (i / B.n) * TAU,
              x0 = p.x + Math.cos(a) * R,
              y0 = p.y + Math.sin(a) * R,
              l = B.len * S;
            lineHit(x0, y0, a, l, C.ea.w * S, (e) => {
              if (hitE.has(e)) return;
              hitE.add(e);
              hit(e, dmg, e.x, e.y, 0, 'elec', 'bigi');
            });
            s.lances.push({ x: x0, y: y0, a, l, t: C.ea.show, d: C.ea.show, seed: i * 7 + 3, gold: 1 });
          }
        }
      }
      s.lanceHit = null;
      return true;
    }
    if (id === 'wind') {
      // 회오리 합류: 돌풍 벽이 소환 회오리에 닿으면 회오리가 windT 초 동안 커짐
      const B = D.HIDDEN.sky.bigiK;
      for (const w of s.walls) {
        if (w.t > w.d || w.cx === undefined) continue;
        const c = Math.cos(w.a),
          sn = Math.sin(w.a);
        for (const f of g.fx) {
          if (f.k !== 'cyclone' || f.hW) continue;
          const dx = f.x - w.cx,
            dy = f.y - w.cy;
          if (Math.abs(dx * c + dy * sn) < w.th + f.r && Math.abs(-dx * sn + dy * c) < w.hw + f.r) {
            cnt();
            f.r0 = f.r;
            f.r *= B.windR;
            f.hW = g.t + B.windT;
          }
        }
      }
      for (const f of g.fx)
        if (f.k === 'cyclone' && f.hW && g.t > f.hW) {
          f.r = f.r0;
          f.hW = 0;
        }
      return true;
    }
    return false;
  }

  // ================= 그리기 (세계 좌표, ctx 는 이미 옮겨 둠) =================
  // layer: 'under' = 적 아래(해일·방벽 물결·불 뿜기), 'fx' = 적 위(불꽃·불덩이·물방울)
  function draw(layer) {
    const g = A.G;
    if (!g || !g.sky || !g.sky.sk2 || !A.SKYV()) return;
    const s = g.sky.sk2,
      ctx = A.ctx,
      S = g.S,
      p = g.p,
      U = window.UltFX,
      uf = U && U.ready && U.ready(g.sky.id),
      E = A.EFA();
    if (layer === 'under') {
      for (const w of s.waves) {
        if (w.wait > 0) continue;
        drawWave(ctx, w, S, uf, E);
      }
      if (s.gw.max) drawWall(ctx, s, p, S, uf, E);
      if (s.surges)
        for (const q of s.surges) {
          const k = Math.min(1, q.t / q.d),
            r = q.R0 + (q.R1 - q.R0) * k,
            al = (1 - k) * E,
            band = C.wb.band * S;
          if (N7('water')) {
            N7('water').surge(ctx, p.x, p.y, r, q.a, q.half, k, E);
            continue;
          }
          IK.surge(ctx, p.x, p.y, r, q.a, q.half, band, al);
          const n = Math.max(4, Math.round((q.half * 2 * r) / (band * 4)));
          for (let i = 0; i < n; i++) {
            const an = q.a - q.half + ((i + 0.5) / n) * q.half * 2;
            A.fxd(
              'f1',
              1,
              1 + (i & 1),
              p.x + Math.cos(an) * r,
              p.y + Math.sin(an) * r,
              band * C.wb.drawK * 1.1,
              an + Math.PI / 2,
              0.8 * al,
              0.5,
              0.72
            );
          }
        } // 물살
      if (s.br) drawBreath(ctx, s.br, S, uf, E);
      for (const w of s.walls) drawGale(ctx, w, S, E);
      if (g.fieldR && A.lvOf('se_b')) drawCloud(ctx, p, g.fieldR, S, uf, E, g.t);
      return;
    }
    // fx
    for (const q of g.shots) {
      if (q.k !== 'sk2') continue;
      const a = Math.atan2(q.vy, q.vx),
        M = N8(q.kind === 'drop' ? 'water' : 'fire');
      if (M) {
        if (q.kind === 'fb') M.meteor(ctx, q.x, q.y, q.r * C.fa.drawK * (g.VS || 1), a - C.fa.artA, E, g.t + q.x * 0.001);
        else if (q.kind === 'em') M.breath(ctx, 'fire', q.x, q.y, q.r * 6 * (g.VS || 1), a, E, 0, g.t);
        else if (q.kind === 'drop') M.breath(ctx, 'water', q.x, q.y, q.r * 5.5 * (g.VS || 1), a, E, 0, g.t);
        continue;
      }
      if (q.kind === 'fb') {
        for (let j = 2; j >= 1; j--)
          A.fxd(
            'f4',
            0,
            A.anim(14, q.x * 0.01),
            q.x - q.vx * 0.03 * j,
            q.y - q.vy * 0.03 * j,
            q.r * C.fa.drawK * (1 - 0.18 * j),
            a - C.fa.artA,
            0.35 / j,
            0.84,
            0.76
          );
        A.fxd('f4', 0, 2 + (A.anim(14, q.x * 0.01) & 1), q.x, q.y, q.r * C.fa.drawK, a - C.fa.artA, 0.95, 0.84, 0.76);
      } else if (q.kind === 'em') A.fxd('f2', 0, A.anim(14, q.x * 0.01), q.x, q.y, q.r * 6, a, 0.9, 0.78, 0.5);
      else if (q.kind === 'drop') A.fxd('f2', 1, A.anim(14, q.x * 0.01), q.x, q.y, q.r * 5.5, a, 0.95, 0.78, 0.5);
    }
    if (s.ring.length) drawRing(ctx, s, p, S, uf, E);
    if (s.pulses)
      for (const q of s.pulses) {
        const k = Math.min(1, q.t / q.d),
          r = q.R0 + (q.R1 - q.R0) * k,
          al = (1 - k) * 0.8 * E;
        if (N7('fire')) {
          N7('fire').firePulse(ctx, p.x, p.y, r, k, E, q.R0 % 6, A.low());
          continue;
        }
        IK.firePulse(ctx, p.x, p.y, r, (14 * (1 - k) + 8) * S, al, q.R0 % 6);
        if (uf)
          for (let i = 0; i < 10; i++) {
            const an = (i / 10) * TAU + q.R0,
              x = p.x + Math.cos(an) * r,
              y = p.y + Math.sin(an) * r;
            sart(ctx, 'F1_' + (1 + (i & 1)), 'fire', x, y - 60 * S, 130 * S, 194 * S, al * 0.85, 0, i & 1);
          }
      }
    for (const q of s.lances) drawLance(ctx, q, S, uf, E);
    if (s.booms && !N8('fire'))
      for (const b of s.booms) {
        const k = b.t / b.d,
          r = b.R * (0.35 + 0.65 * Math.sqrt(k)),
          al = (1 - k) * E;
        IK.boom(ctx, b.x, b.y, r, al, S, (b.x * 0.01) % 6);
      }
    for (const k in s.bt)
      for (const q of s.bt[k]) A.fxd('f1', k === 'wb' ? 1 : 0, Math.min(3, ((0.3 - q.t) / 0.075) | 0), q.x, q.y, 70 * S, 0, 0.9 * E);
    if (s.splash) {
      const k = 1 - s.splash.t / s.splash.d;
      if (N8('water') && N7('water')) N7('water').splash(ctx, s.splash.x, s.splash.y, s.splash.r * 1.9, (1 - k * k) * E, 1);
      else
      A.fxd('f1', 1, Math.min(3, (k * 4) | 0), s.splash.x, s.splash.y, s.splash.r * 1.6, 0, (1 - k * k * 0.5) * E);
    }
  }
  // 화염 고리: 불꽃(필살 불 시트의 큰 불길, 없으면 f3) + 지나온 자리 불꼬리. 식는 동안 흐리고 작게
  function drawRing(ctx, s, p, S, uf, E) {
    const U = window.UltFX,
      R = s.fbR,
      fr = s.fbr,
      n = s.ring.length,
      g = A.G;
    if (N7('fire')) return s.ring.forEach((f, i) => N7('fire').flame(ctx, p.x, p.y, R, f.a, fr, (f.c > 0 ? 0.35 : 1) * E, i, g.t));
    s.ring.forEach((f, i) => IK.emberTail(ctx, p.x, p.y, R, f.a, fr * 0.9, (f.c > 0 ? 0.45 : 1) * E, i));
    for (let i = 0; i < n; i++) {
      const f = s.ring[i],
        cool = f.c > 0,
        ck = cool ? 0.45 : 1;
      for (let j = 3; j >= 1; j--) {
        const b = f.a - 0.11 * j,
          x = p.x + Math.cos(b) * R,
          y = p.y + Math.sin(b) * R;
        if (uf)
          sart(ctx, 'F1_3', 'fire', x, y, fr * 1.1 * (1 - 0.15 * j), fr * 1.9 * (1 - 0.15 * j), (0.45 / j) * ck * E, b + Math.PI, false);
        else A.fxd('f3', 2, A.anim(10, i + j), x, y, fr * 2 * (1 - 0.2 * j), 0, (0.4 / j) * ck);
      }
      if (uf) {
        const w = fr * C.fb.drawK * (cool ? 0.75 : 1),
          h = w * 1.49;
        sart(
          ctx,
          'F1_' + (1 + (i & 1)),
          'fire',
          f.x,
          f.y - h * 0.22,
          w,
          h,
          (cool ? 0.38 : 0.95) * E,
          Math.sin(g.t * 9 + i) * 0.06,
          (i & 2) > 0
        );
      } else A.fxd('f3', 2, A.anim(10, i), f.x, f.y, fr * 2.4 * (cool ? 0.75 : 1), 0, cool ? 0.35 : 1);
    }
  }
  // 화룡의 숨: 1부 화염 숨결 그림(f9)을 길게 + 필살 불 시트의 불길 띠
  function drawBreath(ctx, b, S, uf, E) {
    const N = N7('fire');
    if (N && JET && A.jetIm()) return N.jet(ctx, A.jetIm(), b.x, b.y, b.a, b.len * 1.04, b.w * 1.3, b.t, C.bf.dur, E, A.low());
    if (N) return N.breath(ctx, b.x, b.y, b.a, b.len * 1.08, b.t, C.bf.dur, E, A.low());
    const B = C.bf,
      on = b.t,
      row = on < 0.15 ? 0 : B.dur - on < 0.14 ? 2 : 1,
      fr = row === 0 ? Math.min(3, (on / 0.0375) | 0) : row === 2 ? Math.min(3, ((0.14 - (B.dur - on)) / 0.035) | 0) : A.anim(10),
      L = b.len * 1.08;
    A.fxd('f9', row, fr, b.x, b.y, L, b.a, 0.92, 0.06, 0.53, 1.15);
    A.fxd('f9', row, (fr + 1) & 3, b.x, b.y, L * 0.85, b.a + 0.1, 0.4, 0.06, 0.53, 1);
    A.fxd('f9', row, (fr + 2) & 3, b.x, b.y, L * 0.85, b.a - 0.1, 0.4, 0.06, 0.53, 1);
  }
  // 해일: 물마루(f4 넷째 줄)를 띠 폭만큼 이어 세움. 나아가는 쪽으로 돌림(왼쪽으로 가면 뒤집어 물마루가 위로)
  function drawWave(ctx, w, S, uf, E) {
    const g0 = A.G,
      c = Math.cos(w.a),
      sn = Math.sin(w.a),
      fwd = C.wa.r0 * S + w.v * w.t,
      cx = w.x + c * fwd,
      cy = w.y + sn * fwd,
      k = w.t / w.d,
      al = Math.min(1, w.t * 8) * (k > 0.75 ? (1 - k) / 0.25 : 1) * E,
      sz = w.th * C.wa.drawK,
      n = Math.max(3, Math.round((w.hw * 2) / (sz * 0.55)));
    if (al <= 0.01) return;
    const M = N8('water');
    const flip = c < 0; // 물마루는 늘 세워 그림(돌리지 않음). 1부 파도처럼 오른쪽으로 가면 그대로, 왼쪽이면 뒤집음
    ctx.save();
    ctx.translate(cx - c * w.th * 0.6, cy - sn * w.th * 0.6);
    ctx.rotate(w.a);
    A.blob(0, 0, w.th * 1.5, w.hw * 1.08, M ? '#3a3c44' : '#5d86b8', 0.14 * al);
    if (!M) A.blob(-w.th * 1.2, 0, w.th * 1.1, w.hw * 0.95, '#f4f7fa', 0.4 * al);
    ctx.restore(); // 물마루 뒤 물빛 + 흰 거품
    for (let i = 0; i < n; i++) {
      const o = -w.hw + (i + 0.5) * ((w.hw * 2) / n),
        j = Math.sin(i * 2.3 + w.x) * w.th * 0.3,
        x = cx - sn * o + c * j,
        y = cy + c * o + sn * j;
      if (M) {
        M.crest(ctx, x, y, sz * (g0.VS || 1) * (0.9 + (0.2 * ((i * 7) % 3)) / 2), 0.95 * al, (A.anim(8, i) + i) & 3, flip ^ (i & 1 && Math.abs(c) < 0.4));
        continue;
      } // v58: 먹 물마루(쪽빛 심)
      A.fxd(
        'f4',
        3,
        (A.anim(8, i) + i) & 3,
        x,
        y,
        sz * (0.9 + (0.2 * ((i * 7) % 3)) / 2),
        0,
        0.95 * al,
        0.5,
        0.6,
        1,
        flip ^ (i & 1 && Math.abs(c) < 0.4)
      );
    }
  }
  // 물 방벽: 반원 물막이 — 물보라(f1 둘째 줄)를 둘레에 세우고, 얇은 물빛 띠. 내구가 줄면 옅어짐. 부서진 동안은 점선으로 다시 차오름
  function drawWall(ctx, s, p, S, uf, E) {
    const N = N7('water');
    const W = s.gw,
      R = W.R,
      a0 = W.a - W.half,
      a1 = W.a + W.half,
      band = C.wb.band * S;
    if (W.hp <= 0) {
      const q = 1 - Math.max(0, W.re) / ((A.lvOf('sw_b') >= 4 ? C.wb.re4 : C.wb.re) * hs());
      ctx.save();
      if (N) N.wallWait(ctx, p.x, p.y, R, W.a, W.half, q, E);
      else IK.wallWait(ctx, p.x, p.y, R, W.a, W.half, q, band, E);
      ctx.restore();
      if (W.brk > 0)
        A.fxd(
          'f1',
          1,
          Math.min(3, ((0.5 - W.brk) / 0.125) | 0),
          p.x + Math.cos(W.a) * R,
          p.y + Math.sin(W.a) * R,
          R * 0.9,
          0,
          W.brk * 2 * E
        );
      return;
    }
    const hk = 0.45 + (0.55 * W.hp) / W.max,
      up = 1 - (W.up || 0) / 0.35;
    if (N) return N.wall(ctx, p.x, p.y, R, a0, a1, hk * E, W.flash / 0.18, up, A.G.t, false, A.low());
    IK.wall(ctx, p.x, p.y, R, a0, a1, band, hk * E, W.flash / 0.18, up, A.G.t);
    const n = Math.max(5, Math.round((W.half * 2 * R) / (band * 2.6)));
    for (let i = 0; i < n; i++) {
      const an = a0 + ((i + 0.5) / n) * (a1 - a0),
        x = p.x + Math.cos(an) * (R - band * 0.4),
        y = p.y + Math.sin(an) * (R - band * 0.4);
      A.fxd('f1', 1, (A.anim(7, i * 1.7) + i) & 1 ? 1 : 2, x, y, band * C.wb.drawK * up, an + Math.PI / 2, 0.9 * hk * E, 0.5, 0.72);
    }
  }

  // 뇌창: 필살 번개 시트(E1·E2)를 줄기 길이로 늘여 그림(없으면 먹선 + 금선 지그재그)
  function drawLance(ctx, q, S, uf, E) {
    const k = 1 - q.t / q.d,
      al = (1 - k * k) * E,
      x1 = q.x + Math.cos(q.a) * q.l,
      y1 = q.y + Math.sin(q.a) * q.l,
      U = window.UltFX;
    IK.lance(ctx, q, S, E);
    A.fxd('f1', 2, Math.min(3, (k * 4) | 0), x1, y1, 220 * S, q.a, al);
  }
  // 돌풍 벽: 바람결(f6 첫 줄)을 벽 폭만큼 이어 세워 나아가는 쪽으로. 지나간 자리(6단계 바람길)는 옅은 풀빛 띠
  function drawGale(ctx, w, S, E) {
    const N = N7('wind');
    const c = Math.cos(w.a),
      sn = Math.sin(w.a),
      k = Math.min(1, w.t / w.d),
      al = Math.min(1, w.t * 8) * (k > 0.7 ? Math.max(0, (1 - k) / 0.3) : 1) * E,
      sz = w.th * C.na.drawK,
      n = Math.max(3, Math.round((w.hw * 2) / (sz * 0.45)));
    if (w.trail) {
      const fwd = C.na.r0 * S + w.v * Math.min(w.t, w.d),
        ta = w.t > w.d ? 1 - (w.t - w.d) / C.na.trailT : 1;
      ctx.save();
      if (N) N.trail(ctx, w.x, w.y, w.a, w.hw, fwd, ta * E);
      else IK.windTrail(ctx, w.x, w.y, w.a, w.hw, fwd, ta * E, A.G.t, S);
      ctx.restore();
    } // 바람길: 가장자리를 흐리게
    if (al <= 0.01 || w.t > w.d) return;
    if (N) {
      N.gale(ctx, w.cx, w.cy, w.a, w.hw, al, w.t, A.low());
      const W4 = window.WIND74 && window.WIND74.on ? window.WIND74 : null; // v74b: 벽에 맞은 적에 0.22초 베인 자국
      if (W4)
        for (const e of A.G.enemies) {
          const h = e.hitCd && e.hitCd[w.tag],
            k = h ? (A.G.t - h + 9) / 0.22 : -1;
          if (k >= 0 && k < 1) W4.cut(ctx, e.x, e.y - e.size * 0.5, w.a + 1.25, e.size * 0.95, E, k);
        }
      return;
    }
    for (let i = 0; i < n; i++) {
      const o = -w.hw + (i + 0.5) * ((w.hw * 2) / n),
        j = Math.sin(i * 1.9 + w.x) * w.th * 0.5,
        x = w.cx - sn * o + c * j,
        y = w.cy + c * o + sn * j;
      A.fxd('f6', 0, (A.anim(12, i) + i) & 3, x, y, sz, w.a, 0.9 * al, 0.62, 0.5);
    }
  }
  // 뇌운 전기장: 둘레에 먹구름 띠(먹 번짐 덩이) + 필살 번개 시트의 먹구름 조각이 천천히 돎
  function drawCloud(ctx, p, R, S, uf, E, t) {
    const N = window.STAR54;
    if (N && N.fieldOn && N.fieldOn()) {
      N.field(ctx, p.x, p.y, R, E, t, A.low());
      return;
    } // v56 (?elec54 = 전)
    const n = 14,
      U = window.UltFX;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + t * 0.25,
        r = R * (1.02 + 0.05 * Math.sin(i * 2.7 + t * 1.3)),
        x = p.x + Math.cos(a) * r,
        y = p.y + Math.sin(a) * r,
        sz = R * 0.36 * (0.85 + (0.3 * ((i * 5) % 3)) / 2);
      A.blob(x, y, sz, sz * 0.7, '#3a3638', 0.2 * E);
    }
    if (uf && U.art)
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * TAU + t * 0.25 + 0.4;
        ctx.save();
        ctx.translate(p.x + Math.cos(a) * R, p.y + Math.sin(a) * R);
        ctx.rotate(a + Math.PI / 2);
        const sc = softCell('E4_1', 'elec');
        if (sc) {
          ctx.globalAlpha = 0.5 * E;
          ctx.drawImage(sc, -R * 0.6, -R * 0.28, R * 1.2, R * 0.56);
        }
        ctx.restore();
      }
  }
  // 먹물 번짐(흑룡 B · 비기 먹물 칼날): 종이에 먹이 번지는 웅덩이. 웅덩이 가장자리 작은 번짐이 시간에 따라 퍼짐(모양 난수는 tag 로, 게임 난수 안 씀)
  function inkPool(f) {
    const g = A.G;
    if (!g || !g.sky) return false;
    const U = window.UltFX,
      uf = U && U.ready && U.ready('dark'),
      E = A.EFA(),
      fa = Math.min(1, f.t * 2) * (f.t < 0.5 ? f.t / 0.5 : 1),
      age = Math.min(1, (f.d - f.t) / 0.6),
      r = f.r * (0.75 + 0.35 * age),
      h = [...String(f.tag)].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) % 9973, 7);
    if (N8('dark')) {
      N8('dark').pool(A.ctx, f.x, f.y, f.r * 1.12, 0.95 * fa * E, age, h);
      return true;
    } // v58: 속은 묽고 가장자리에 먹이 고인 웅덩이
    A.blob(f.x, f.y, r * 1.45, r * 1.15, '#1e1a24', 0.42 * fa * E);
    A.blob(f.x, f.y, r * 0.95, r * 0.8, '#0e0b12', 0.4 * fa * E);
    for (let i = 0; i < 7; i++) {
      const a = (h * 0.7 + i * 0.9) % TAU,
        d = r * (1.0 + (0.35 * ((h + i * 37) % 10)) / 10) * (0.7 + 0.3 * age),
        sz = r * (0.28 + (0.2 * ((h + i * 13) % 7)) / 7);
      A.blob(f.x + Math.cos(a) * d, f.y + Math.sin(a) * d * 0.85, sz, sz * 0.8, '#26202c', 0.35 * fa * E);
    }
    if (uf) U.art(A.ctx, 'D2_2', f.x, f.y, r * 3.0, r * 2.6, 0.32 * fa * E, h + (f.d - f.t) * 0.3, false);
    return true;
  }
  // 별무리 포효(ink53.js, v56 = star54.js)
  function roar(f, k) {
    const g = A.G;
    return g && g.sky ? IK.roar(A.ctx, f, k, g.S, A.EFA(), g.t) : false;
  }
  // ================= 보스전 탄 막기 (shoot.js). 하늘 판에서 화염 고리·물 방벽을 가졌으면 보스전에서도 작게 나와 막기만 한다(피해는 안 줌) =================
  // 좌표 = 2부 화면 단위. 굵은 탄(big)은 못 막음. 그림은 판정·rnd·효과 풀과 무관. 막은 수 = n.fb·n.wb, 보스·졸개가 쏜 탄 = fired
  function guardOf() {
    const g = A && A.G;
    if (!g || !g.sky || !A.SKYV()) return null;
    const fb = lv('sf_b'),
      wb = lv('sw_b');
    return fb || wb ? { fb, wb } : null;
  }
  function bossGuard(o) {
    if (OLD || !C || !o || !(o.fb || o.wb)) return null;
    const Bc = C.boss,
      ring = o.fb ? { n: 2 + (o.fb >= 2) + (o.fb >= 4), a: 0, cool: [0, 0, 0, 0] } : null,
      wall = o.wb
        ? {
            max: Bc.wbHp + Bc.wbHp2 * (o.wb >= 2),
            hp: Bc.wbHp + Bc.wbHp2 * (o.wb >= 2),
            re: 0,
            half: o.wb >= 3 ? C.wb.half3 : C.wb.half,
            flash: 0
          }
        : null;
    const G2 = {
      o,
      n: { fb: 0, wb: 0 },
      fired: 0,
      ring,
      wall,
      cx: 0,
      cy: 0,
      t: 0,
      sp: [], // sp = 막은 자리 불티(그림만)
      step(dt, x, y) {
        G2.cx = x;
        G2.cy = y;
        G2.t += dt;
        if (G2.sp.length) {
          for (const q of G2.sp) q.t -= dt;
          G2.sp = G2.sp.filter((q) => q.t > 0);
        }
        if (ring) {
          ring.a += dt * (o.fb >= 5 ? C.fb.spin5 : C.fb.spin);
          for (let i = 0; i < ring.n; i++) ring.cool[i] = Math.max(0, ring.cool[i] - dt);
        }
        if (wall) {
          wall.flash = Math.max(0, wall.flash - dt);
          if (wall.hp <= 0 && (wall.re -= dt) <= 0) wall.hp = wall.max;
        }
      },
      test(t) {
        if (t.k === 'big') return false;
        if (ring)
          for (let i = 0; i < ring.n; i++) {
            if (ring.cool[i] > 0) continue;
            const a = ring.a + (i / ring.n) * TAU,
              fx = G2.cx + Math.cos(a) * Bc.ringR,
              fy = G2.cy + Math.sin(a) * Bc.ringR,
              rr = Bc.fbR + t.hit;
            if ((t.x - fx) * (t.x - fx) + (t.y - fy) * (t.y - fy) < rr * rr) {
              ring.cool[i] = Bc.fbCool || C.fb.cool;
              G2.n.fb++;
              if (window.__BAL) window.__BAL.block('sf_b');
              if (G2.sp.length < 12) G2.sp.push({ x: t.x, y: t.y, t: 0.28, a: a });
              return true;
            }
          }
        if (wall && wall.hp > 0) {
          const dx = t.x - G2.cx,
            dy = t.y - G2.cy,
            d = Math.hypot(dx, dy);
          if (Math.abs(d - Bc.wallR) < Bc.band + t.hit && Math.abs(angDiff(Math.atan2(dy, dx), -Math.PI / 2)) < wall.half) {
            wall.hp--;
            wall.flash = 0.15;
            G2.n.wb++;
            if (window.__BAL) window.__BAL.block('sw_b');
            if (wall.hp <= 0) wall.re = o.wb >= 4 ? Bc.wbRe4 || C.wb.re4 : Bc.wbRe || C.wb.re;
            return true;
          }
        }
        return false;
      },
      draw(ctx) {
        const U = window.UltFX,
          x = G2.cx,
          y = G2.cy;
        if (wall) {
          const a0 = -Math.PI / 2 - wall.half,
            a1 = -Math.PI / 2 + wall.half;
          ctx.save();
          if (wall.hp > 0) {
            const k = 0.4 + (0.6 * wall.hp) / wall.max;
            if (N7('water')) N7('water').wall(ctx, x, y, Bc.wallR, a0, a1, k, wall.flash / 0.15, 1, G2.t, true, true);
            else IK.wall(ctx, x, y, Bc.wallR, a0, a1, Bc.band, k, wall.flash / 0.15, 1, G2.t);
          } else if (N7('water'))
            N7('water').wallWait(ctx, x, y, Bc.wallR, -Math.PI / 2, wall.half, cl01(1 - Math.max(0, wall.re) / (o.wb >= 4 ? Bc.wbRe4 || C.wb.re4 : Bc.wbRe || C.wb.re)), 1);
          else IK.wallWait(
              ctx,
              x,
              y,
              Bc.wallR,
              -Math.PI / 2,
              wall.half,
              1 - Math.max(0, wall.re) / (o.wb >= 4 ? C.wb.re4 : C.wb.re),
              Bc.band,
              1
            );
          ctx.restore();
        }
        if (ring) {
          const N = N7('fire');
          if (N) for (let i = 0; i < ring.n; i++) N.flame(ctx, x, y, Bc.ringR, ring.a + (i / ring.n) * TAU, Bc.fbR, ring.cool[i] > 0 ? 0.3 : 0.9, i, G2.t, true);
          else {
            for (let i = 0; i < ring.n; i++)
              IK.emberTail(ctx, x, y, Bc.ringR, ring.a + (i / ring.n) * TAU, Bc.fbR * 0.9, ring.cool[i] > 0 ? 0.35 : 0.8, i);
          }
          for (let i = 0; i < (N ? 0 : ring.n); i++) {
            const a = ring.a + (i / ring.n) * TAU,
              fx = x + Math.cos(a) * Bc.ringR,
              fy = y + Math.sin(a) * Bc.ringR,
              cool = ring.cool[i] > 0,
              w = Bc.fbR * Bc.fbDraw * (cool ? 0.65 : 1),
              h = w * 1.49;
            if (U && U.ready && U.ready('fire'))
              sart(ctx, 'F1_' + (1 + (i & 1)), 'fire', fx, fy - h * 0.2, w, h, cool ? 0.22 : 0.62, 0, false);
            else {
              ctx.fillStyle = `rgba(214,80,30,${cool ? 0.2 : 0.55})`;
              ctx.beginPath();
              ctx.arc(fx, fy, Bc.fbR, 0, TAU);
              ctx.fill();
            }
          }
          for (const q of G2.sp) {
            const k = 1 - q.t / 0.28;
            ctx.save();
            ctx.globalAlpha = 1 - k;
            ctx.strokeStyle = '#f08a2c';
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.arc(q.x, q.y, 4 + 13 * k, 0, TAU);
            ctx.stroke();
            ctx.fillStyle = '#ffc04a';
            for (let j = 0; j < 6; j++) {
              const b = q.a + j * 1.047,
                d = 5 + 16 * k;
              ctx.beginPath();
              ctx.arc(q.x + Math.cos(b) * d, q.y + Math.sin(b) * d, 2.2 * (1 - k * 0.5), 0, TAU);
              ctx.fill();
            }
            ctx.restore();
          }
        }
      }
    }; // 막은 순간 작은 불티
    return G2;
  }
  const pub = {
    roarR: () => C.roarR || 1,
    rbR: () => C.rbR || 1,
    roarAim: (x, y, a, R) => (C.roarAim ? aimCone(x, y, a, C.roarAim.cone, R) : a),
    owns: (k) => !!OWN[k],
    update,
    bigi,
    draw,
    guardOf,
    inkPool,
    roar,
    cyc: () => C.cyc,
    get on() {
      return true;
    },
    st: () => (A && A.G && A.G.sky ? A.G.sky.sk2 : null)
  };
  const OLDU = /[?&]oldult2(=|&|$)/.test(location.search);
  function ultB(id, sp) {
    const o = !OLDU && C && C.ultB && C.ultB[id];
    return o ? Object.assign({}, sp, o) : sp;
  } // 하늘 길 보스전 필살 조정
  return {
    init,
    OLD,
    get on() {
      return !OLD && !!C;
    },
    pub,
    bossGuard,
    ultB,
    pwK
  };
})();
