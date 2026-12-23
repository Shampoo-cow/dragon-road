'use strict';
// v69: 화신 수룡·풍룡·청룡의 새 안무. 1초(두 박)마다 기(技)를 하나씩 고르고 마지막 1초는 마무리로 이어지는 '모으기'. 그리기만 한다(피해 순간·양·무적·10초는 hero.js 의 C 그대로).
//  고르기: 적이 둘러쌌나 / 한쪽에 몰렸나 / 멀리 있나 / 강적·보스가 있나 + 아직 안 쓴 기 먼저. 바로 앞에 쓴 기는 절대 다시 안 고름.  s.plan 에 고른 차례가 남음(시험용)
//  부르는 쪽: hero53.js. 화룡·뇌룡·흑룡은 안 바뀜.  ?v68 = 전 안무
window.HERO69 = (K) => {
  if (/[?&]v([1-5]\d|6[0-8])(=|&|$)/.test(location.search)) return null;
  const { X, C, keep, lerp, pick, T_, BT, away, node, art } = K,
    I = window.INK53,
    { cl, ease, hs, wash } = X,
    TAU = Math.PI * 2,
    W57 = () => (window.INK57 && window.INK57.ready('water') ? window.INK57 : null),
    V57 = () => (window.INK57 && window.INK57.ready('wind') ? window.INK57 : null),
    N58 = (id) => (window.INK58 && window.INK58.ready(id) ? window.INK58 : null),
    N54 = () => (window.STAR54 && window.STAR54.on && window.STAR54.ready() ? window.STAR54 : null),
    S69 = () => (window.STAR69 && window.STAR69.ready() ? window.STAR69 : null),
    LAST = 7,
    LEAD = 0.26,
    seg = (t) => cl(Math.floor((t - C.t0 + LEAD) / 1), 0, LAST),
    up = (q) => Math.sin(Math.PI * cl(q, 0, 1)),
    dir = (g) => Math.atan2(g[1], g[0]);

  // ── 고르기
  function look(s, v, j) {
    const T = s.aim[cl(j * 2, 0, s.aim.length - 1)] || [[60, 0]],
      n = T.length,
      d = T.reduce((a, q) => a + Math.hypot(q[0], q[1]), 0) / n / v.u,
      L = T.filter((q) => q[0] < 0).length;
    return { n: T.many == null ? n : T.many, far: d > 150, near: d < 95, one: L === 0 || L === n, boss: v.mode === 'boss' || !!T.elite };
  }
  function choose(s, v, id, j) {
    const P = s.plan || (s.plan = []);
    while (P.length <= j) {
      const n = P.length,
        M = SET[id],
        E = look(s, v, n);
      if (n === LAST) {
        P.push('모으기');
        continue;
      }
      let b = null,
        bs = -1e9,
        i = 0;
      for (const k in M) {
        i++;
        if (k === '모으기' || k === P[n - 1]) continue;
        const used = P.filter((q) => q === k).length,
          sc = M[k].fit(E) - used * 2.2 - (k === P[n - 2] ? 0.8 : 0) + 0.7 * hs(n * 7 + i, s.sd || 0);
        if (sc > bs) {
          bs = sc;
          b = k;
        }
      }
      P.push(b);
    }
    return P[j];
  }

  // ── 움직임: e = { U, v, pos, t, r(첫 박부터 초), s, j, p0(앞 기가 끝난 자리), a·b(두 박이 겨누는 곳) }
  const home = (e, x, y) => [Math.sin(e.t * 0.9) * 8 * e.U + (x || 0) * e.U, Math.sin(e.t * 1.7) * 5 * e.U + (y || 0) * e.U],
    go = (e, p1, r0, r1) => lerp(e.p0, p1, ease((e.r - r0) / (r1 - r0))),
    boss = (e) => e.v.mode === 'boss',
    stand = (e, g, d, cap) => keep(e.v, e.pos, away(g, d * e.U, (boss(e) ? cap * 1.7 : cap) * e.U)),
    over = (e, g, k) => {
      if (boss(e)) return keep(e.v, e.pos, [g[0] * 0.6 + (k > 80 ? 90 : -90) * e.U, away(g, 190 * e.U, 300 * e.U)[1]]); // 보스는 얼굴 아래를 스쳐 지나감
      const l = Math.hypot(g[0], g[1]) || 1,
        m = Math.min(l + k * e.U, 250 * e.U);
      return keep(e.v, e.pos, [(g[0] / l) * m, (g[1] / l) * m]);
    },
    f = (x) => (x < 0 ? -1 : 1),
    gh = (e, from, to, r0, r1) => (e.r > r0 && e.r < r1 ? [0.75, 0.5, 0.25].map((q) => lerp(from, to, q)) : []),
    at = (e, p) => [e.pos.x + p[0], e.pos.y + p[1]],
    fade = (r, a, b) => cl((b - r) / (b - a), 0, 1);

  // ── 물 그림
  const ring = (c, x, y, r, w, a, sd) => {
    if (r > 2 && a > 0.004) (W57() ? W57().wave : K.wave)(c, x, y, r, w, a, sd);
  };
  function column(c, x, y, h, a, i, U) {
    if (a <= 0.004 || h <= 2) return;
    c.save();
    c.translate(x, y);
    c.scale(1, 0.42);
    ring(c, 0, 0, h * 0.42, 12 * U, 0.8 * a, i);
    c.restore();
    c.save();
    c.translate(x, y);
    c.scale(0.72, 1.55);
    if (W57()) W57().splash(c, 0, -h * 0.06, h, a, i);
    else art(c, 'W2_' + ((i % 2) + 1), 0, -h * 0.3, h, h, a);
    c.restore();
  } // 발밑 물결 + 위로 솟는 물
  const ink = (c, x0, y0, x1, y1, bow, w, rgb, a, sd, q) => {
    const P = K.cut(K.curve(x0, y0, x1, y1, bow, 18), cl(q == null ? 1 : q, 0, 1));
    if (P.length < 4 || a <= 0.004) return;
    K.bristle(c, P, w, `rgba(24,26,34,${a.toFixed(3)})`, sd, { k: 1, head: 0.25, end: 0.4 });
    K.bristle(c, P, w * 0.42, `rgba(${rgb},${a.toFixed(3)})`, sd + 1, { k: 3, head: 0.25, end: 0.4 });
  };
  const BLUE = '44,100,178',
    GREEN = '56,150,112';

  // ── 바람 그림
  const fan = (c, x, y, an, r, a, i) => {
      if (a > 0.004) N58('wind') ? N58('wind').fan(c, x, y, r, a, an, i, (i >> 1) & 1) : K.gust(c, x, y, an, r, 1.15, 1, a, i);
    },
    whirl = (c, x, y, r, a, t, low) => {
      if (a <= 0.004) return;
      if (!V57()) {
        art(c, 'N2_1', x, y, r * 2.3, r * 2.3, a, t * 4);
        return;
      }
      c.save();
      c.globalAlpha *= Math.min(1, a);
      V57().cyclone(c, x, y, r, 1, t, 0, low);
      c.restore();
    },
    cut3 = (c, x, y, an, L, a, i) => N58('wind') && N58('wind').mark(c, i, x, y, L, L * 0.5, a, an);

  // ── 별 그림
  const longS = (c, x0, y0, x1, y1, w, a, i, q) => N54() && N54().longS(c, x0, y0, x1, y1, w, a, i, q);

  const SET = {
    water: {
      // 제자리에서 물결 고리: 둘러싸였을 때
      물결고리: {
        fit: (E) => (E.n > 3 ? 2.2 : 0.4) + (E.near ? 1 : 0),
        pose: (e) => ({
          k: pick([[-9, 'A1'], [-0.12, 'A2'], [0, 'A3'], [0.22, 'A4'], [0.42, 'A2'], [0.5, 'A3'], [0.66, 'A5']], e.r),
          p: go(e, home(e, 0, -10), -0.26, 0.05),
          fc: f(e.a[0])
        }),
        fx(c, e) {
          if (e.layer !== 'main') return;
          for (let i = 0; i < 2; i++) {
            const q = e.r - i * 0.5;
            if (q > -0.05) ring(c, e.at[0], e.at[1], (40 + 520 * Math.pow(cl((q + 0.06) / 0.92, 0, 1), 0.85)) * e.U, (i ? 24 : 38) * e.U, fade(q, 0.3, 0.9), i * 1.3 + e.j);
          }
        }
      },
      // 보주를 들어 올리면 적 발밑에서 물기둥이 차례로
      물기둥: {
        fit: (E) => (E.far ? 1.8 : 0.6) + (E.boss ? 1.4 : 0) + (E.n > 1 ? 0.5 : 0),
        pose: (e) => ({
          k: pick([[-9, 'B1'], [-0.12, 'B2'], [0, 'B3'], [0.24, 'B4'], [0.42, 'B2'], [0.5, 'B3'], [0.62, 'B4']], e.r),
          p: go(e, home(e, 0, -26 - 10 * up((e.r + 0.1) / 0.8)), -0.26, 0.1),
          fc: f(e.a[0])
        }),
        fx(c, e) {
          if (e.layer === 'main') return;
          const L = [e.a, e.b, [e.a[0] * 0.55 + 70 * e.U, e.a[1] * 0.55 - 50 * e.U], [e.b[0] * 0.6 - 90 * e.U, e.b[1] * 0.6 + 60 * e.U]],
            B = boss(e);
          L.slice(0, e.low ? 2 : 4).forEach((g, i) => {
            const q = e.r - [0, 0.5, 0.2, 0.68][i],
              dx = B ? [-74, 74, -130, 130][i] * e.U : 0;
            if (q > 0)
              column(
                c,
                e.pos.x + (B ? e.a[0] : g[0]) + dx,
                e.pos.y + (B ? e.a[1] + 70 * e.U : g[1] + 20 * e.U),
                (i < 2 ? 190 : 130) * e.U * ease(q / 0.16) * (B ? 0.75 : 1),
                fade(q, 0.3, 0.62),
                i + e.j,
                e.U
              );
          });
        }
      },
      // 물결을 타고 적 무리를 가로지름
      물길타기: {
        fit: (E) => (E.one ? 2 : 0.6) + (E.far ? 0.8 : 0),
        pose(e) {
          const p1 = over(e, e.a, 90),
            p2 = over(e, e.b, 40),
            p = e.r < 0.34 ? go(e, p1, -0.2, 0.2) : lerp(p1, p2, ease((e.r - 0.34) / 0.3));
          return {
            k: pick([[-9, 'C1'], [-0.1, 'C2'], [0.1, 'C3'], [0.3, 'C4'], [0.42, 'C2'], [0.58, 'C3']], e.r),
            p: [p[0], p[1] - 16 * e.U * up((e.r + 0.2) / 0.9)],
            fc: f(e.r < 0.34 ? p1[0] - e.p0[0] : p2[0] - p1[0]),
            tl: 0.12 * up((e.r + 0.2) / 0.5),
            gh: gh(e, e.p0, p1, -0.18, 0.2)
          };
        },
        fx(c, e) {
          if (e.layer !== 'main') return;
          const p1 = over(e, e.a, 90),
            p2 = over(e, e.b, 40),
            N = N58('water');
          [
            [e.p0, p1, -0.2, 0.2],
            [p1, p2, 0.34, 0.64]
          ].forEach(([a, b, r0, r1], m) => {
            const A = at(e, a),
              B = at(e, b),
              q = ease((e.r - r0) / (r1 - r0)),
              al = fade(e.r, r1 + 0.05, r1 + 0.5);
            if (e.r < r0 || al <= 0 || Math.hypot(B[0] - A[0], B[1] - A[1]) < 24 * e.U) return;
            ink(c, A[0], A[1] + 40 * e.U, B[0], B[1] + 40 * e.U, m ? -0.16 : 0.16, 52 * e.U, BLUE, 0.9 * al, e.j + m, q);
            for (let i = 0, n = e.low ? 2 : 5; N && i < n; i++) {
              const u = (i + 0.5) / n;
              if (u < q)
                N.crest(
                  c,
                  A[0] + (B[0] - A[0]) * u,
                  A[1] + (B[1] - A[1]) * u + 26 * e.U,
                  (78 + 30 * hs(i, e.j)) * e.U,
                  al,
                  (e.v.now * 8 + i) | 0,
                  B[0] < A[0]
                );
            }
          });
        }
      },
      // 물덩이를 던져 두 적을 돌고 돌아옴
      물덩이: {
        fit: (E) => (E.boss ? 1.8 : 0.8) + (E.n < 3 ? 1 : 0) + (E.far ? 0.6 : 0),
        pose: (e) => ({
          k: pick([[-9, 'A2'], [0, 'A3'], [0.16, 'A4'], [0.5, 'C4'], [0.62, 'C2']], e.r),
          p: go(e, stand(e, e.a, 150, 90), -0.26, 0),
          fc: f(e.a[0]),
          tl: e.r > -0.03 && e.r < 0.2 ? 0.1 : -0.06
        }),
        fx(c, e) {
          if (e.layer === 'main' || e.r < -0.1) return;
          const h = stand(e, e.a, 150, 90),
            H = [h[0], h[1] - 20 * e.U],
            b0 = boss(e) ? [e.b[0] + 90 * e.U, e.b[1] + 90 * e.U] : e.b,
            P = [H, e.a, b0, H],
            u = cl((e.r + 0.1) / 0.28, 0, 1) + cl((e.r - 0.18) / 0.32, 0, 1) + cl((e.r - 0.5) / 0.3, 0, 1),
            w = (x) => {
              const i = Math.min(2, Math.floor(x)),
                q = x - i,
                a = P[i],
                b = P[i + 1],
                m = lerp(a, b, q),
                o = up(q) * 0.2;
              return at(e, [m[0] - (b[1] - a[1]) * o, m[1] + (b[0] - a[0]) * o]);
            },
            al = fade(e.r, 0.75, 0.95),
            tail = [];
          for (let i = 14; i >= 0; i--) tail.push(w(cl(u - 0.75 + (0.75 * i) / 14, 0, 3 - 1e-4)));
          const q = tail[0],
            z = 34 * e.U * (1 + 0.25 * up(u % 1));
          if (al > 0.01 && Math.hypot(q[0] - tail[14][0], q[1] - tail[14][1]) > 20 * e.U) {
            K.bristle(c, tail, 46 * e.U, `rgba(24,26,34,${al.toFixed(3)})`, 4, { k: 1, head: 0.05, end: 0.15 });
            K.bristle(c, tail, 22 * e.U, `rgba(${BLUE},${al.toFixed(3)})`, 5, { k: 3, head: 0.05, end: 0.15 });
          }
          wash(c, q[0], q[1], z, z, '34,70,130', 0.9 * al);
          ring(c, q[0], q[1], z, 9 * e.U, al, e.v.now * 7);
          ring(c, q[0], q[1], z * 0.62, 9 * e.U, al, -e.v.now * 9);
        }
      },
      // 무리 가운데에 소용돌이를 세우고 그 위에 떠서 돎
      소용돌이: {
        fit: (E) => (E.n > 2 ? 1.6 : 0.5) + (E.near ? 0 : 0.7),
        pose(e) {
          const p = stand(e, e.a, 0, 150),
            q = go(e, p, -0.24, 0.16);
          return {
            k: 'C' + (1 + (((e.t * 8) | 0) % 4)),
            p: [q[0], q[1] - 34 * e.U * up((e.r + 0.24) / 1)],
            fc: ((e.t * 4) | 0) % 2 ? 1 : -1,
            gh: gh(e, e.p0, p, -0.2, 0.08)
          };
        },
        fx(c, e) {
          if (e.layer !== 'main' || e.r < -0.05) return;
          const [x, y] = at(e, stand(e, e.a, 0, 150)),
            al = cl((e.r + 0.05) / 0.12, 0, 1) * fade(e.r, 0.7, 0.98);
          for (let i = 0, n = e.low ? 2 : 4; i < n; i++) {
            const q = (e.r * 1.1 + i / n) % 1;
            ring(c, x, y + 26 * e.U, (270 - 225 * q) * e.U, (14 + 20 * (1 - q)) * e.U, al * Math.min(1, q * 5) * (1 - 0.4 * q), -e.v.now * (2 + 3 * q) + i * 2);
          }
        }
      },
      모으기: {
        pose: (e) => ({ k: pick([[-9, 'C4'], [-0.05, 'F1'], [0.5, 'B1']], e.r), p: go(e, home(e, 0, -6 - 14 * cl(e.r / 0.7, 0, 1)), -0.26, 0.1), fc: f(e.a[0]) }),
        fx(c, e) {
          if (e.layer !== 'main') return;
          for (let i = 0; i < 3; i++) {
            const q = cl((e.r + 0.1 - i * 0.2) / 0.45, 0, 1);
            if (q > 0 && q < 1) ring(c, e.at[0], e.at[1], (330 * (1 - ease(q)) + 34) * e.U, 26 * e.U, Math.min(1, q * 4) * (1 - 0.3 * q), i * 2 - e.v.now * 3);
          }
        }
      }
    },
    wind: {
      // 자리를 잡고 적 쪽으로 부채를 두 번
      부채바람: {
        fit: (E) => (E.one ? 2 : 0.5) + (E.far ? 0.6 : 0),
        pose: (e) => ({
          k: pick([[-9, 'A1'], [-0.1, 'A2'], [0, 'A3'], [0.14, 'A4'], [0.4, 'B2'], [0.5, 'B3'], [0.6, 'B4']], e.r),
          p: go(e, stand(e, e.a, 130, 100), -0.26, -0.02),
          fc: f(e.a[0]),
          tl: e.r > 0 && e.r < 0.16 ? 0.09 : 0
        }),
        fx(c, e) {
          if (e.layer !== 'main') return;
          const p = stand(e, e.a, 130, 100),
            [x, y] = at(e, p);
          for (let i = 0; i < 2; i++) {
            const q = e.r - i * 0.5,
              g = i ? e.b : e.a,
              an = dir([g[0] - p[0], g[1] - p[1]]),
              al = cl((q + 0.03) / 0.07, 0, 1) * fade(q, 0.2, 0.55),
              m = 90 * e.U * ease(q / 0.5);
            if (q < -0.03) continue;
            fan(c, x + Math.cos(an) * m, y + Math.sin(an) * m, an, (150 + 200 * ease(q / 0.4)) * e.U, al, i + e.j);
            if (!e.low) fan(c, x + Math.cos(an) * m * 0.2, y + Math.sin(an) * m * 0.2, an + (i ? 0.2 : -0.2), (90 + 130 * ease(q / 0.4)) * e.U, 0.7 * al, i + e.j + 1);
          }
        }
      },
      // 제자리를 돌며 사방으로
      회전베기: {
        fit: (E) => (E.n > 3 ? 1.8 : 0.3) + (E.near ? 1.2 : 0),
        pose(e) {
          const w = e.r * TAU * 1.05,
            R = 58 * e.U * up((e.r + 0.26) / 1);
          return {
            k: 'C' + (1 + (((e.t * 11) | 0) % 4)),
            p: go(e, [Math.cos(w) * R, Math.sin(w) * R * 0.75], -0.26, 0.05),
            fc: ((e.t * 5.5) | 0) % 2 ? 1 : -1,
            tl: Math.sin(w) * 0.12,
            gh: [0.2, 0.4].map((o) => [Math.cos(w - o) * R, Math.sin(w - o) * R * 0.75]),
            ga: 0.5
          };
        },
        fx(c, e) {
          if (e.layer !== 'main') return;
          for (let i = 0; i < 2; i++) {
            const q = e.r - i * 0.5,
              al = cl((q + 0.04) / 0.08, 0, 1) * fade(q, 0.2, 0.55);
            for (let m = 0; m < (e.low ? 1 : 3); m++)
              fan(c, e.pos.x, e.pos.y, e.r * 5 + (m * TAU) / 3 + i, (120 + 170 * ease(q / 0.4)) * e.U, al * (m ? 0.8 : 1), m + i);
          }
        }
      },
      // 칼을 앞세워 적을 꿰뚫고 지나감, 되돌아 한 번 더
      바람가르기: {
        fit: (E) => (E.far ? 1.7 : 0.8) + (E.n < 4 ? 0.7 : 0) + (E.boss ? 0.5 : 0),
        way: (e) => [over(e, e.a, 95), over(e, e.b, boss(e) ? 40 : 95)],
        pose(e) {
          const [p1, p2] = this.way(e),
            m = e.r < 0.36,
            b0 = [e.p0[0] - f(p1[0] - e.p0[0]) * 18 * e.U, e.p0[1]],
            p = !m
              ? lerp(p1, p2, Math.pow(cl((e.r - 0.42) / 0.13, 0, 1), 1.4))
              : e.r < -0.1
                ? lerp(e.p0, b0, ease((e.r + 0.26) / 0.16))
                : lerp(b0, p1, Math.pow(cl((e.r + 0.1) / 0.14, 0, 1), 1.4));
          return {
            k: pick([[-9, 'A1'], [-0.1, 'A3'], [0.12, 'A4'], [0.3, 'C1'], [0.42, 'A3'], [0.6, 'A5']], e.r),
            p,
            fc: m ? f(p1[0] - e.p0[0]) : f(p2[0] - p1[0]),
            gh: m ? gh(e, e.p0, p1, -0.08, 0.14) : gh(e, p1, p2, 0.44, 0.64)
          };
        },
        fx(c, e) {
          const [p1, p2] = this.way(e),
            N = N58('wind');
          [
            [e.p0, p1, -0.1],
            [p1, p2, 0.42]
          ].forEach(([a, b, r0], m) => {
            const q = cl((e.r - r0) / 0.14, 0, 1),
              al = fade(e.r, r0 + 0.2, r0 + 0.55),
              A = at(e, a),
              B = at(e, b),
              an = dir([B[0] - A[0], B[1] - A[1]]),
              l = Math.hypot(B[0] - A[0], B[1] - A[1]);
            if (q <= 0 || al <= 0 || l < 20 * e.U) return;
            if (e.layer === 'main') {
              for (let i = -1; N && i < 2; i++) {
                const o = i * 30 * e.U,
                  z = 1.25 - 0.2 * Math.abs(i);
                N.windLine(c, i + 1, A[0] + (B[0] - A[0]) * 0.5 * q - Math.sin(an) * o, A[1] + (B[1] - A[1]) * 0.5 * q + Math.cos(an) * o, l * q * z, 90 * e.U * z, al, an);
              }
              return;
            }
            ink(c, A[0], A[1], B[0], B[1], 0.03, 34 * e.U, GREEN, al, e.j + m, q);
            const G = at(e, m ? e.b : e.a);
            if (e.r > r0 + 0.1) for (let i = 0; i < 3; i++) cut3(c, G[0], G[1] + (boss(e) ? 50 * e.U : 0), an + (i - 1) * 0.55, (150 + 60 * q) * e.U, al, i);
          });
        }
      },
      // 솟구쳤다가 적 위로 내리찍음
      내려찍기: {
        fit: (E) => (E.boss ? 1.6 : 0.9) + (E.n > 2 ? 0.6 : 0),
        pose(e) {
          const p1 = stand(e, e.a, 60, 170),
            h = 120 * e.U * (e.r < 0.42 ? ease((e.r + 0.05) / 0.36) : 1 - Math.pow(cl((e.r - 0.42) / 0.08, 0, 1), 2)),
            q = lerp(e.p0, p1, ease((e.r + 0.02) / 0.42));
          return {
            k: pick([[-9, 'B1'], [-0.06, 'B3'], [0.08, 'B4'], [0.2, 'F2'], [0.4, 'F3'], [0.5, 'F4'], [0.68, 'B2']], e.r),
            p: [q[0], q[1] - h],
            fc: f(e.a[0]),
            tl: e.r > 0.4 && e.r < 0.5 ? 0.3 : 0,
            gh:
              e.r > 0.42 && e.r < 0.62
                ? [
                    [p1[0], p1[1] - 50 * e.U],
                    [p1[0], p1[1] - 90 * e.U]
                  ]
                : []
          };
        },
        fx(c, e) {
          if (e.layer !== 'main') return;
          const A = at(e, e.p0),
            B = at(e, stand(e, e.a, 60, 170)),
            q = e.r - 0.5;
          if (e.r > -0.05 && e.r < 0.5) whirl(c, A[0], A[1] + 40 * e.U, (50 + 60 * ease(e.r / 0.3)) * e.U, fade(e.r, 0.1, 0.45), e.v.now, e.low);
          if (q > -0.02)
            for (let i = 0, n = e.low ? 3 : 5; i < n; i++) fan(c, B[0], B[1] + 40 * e.U, (i / n) * TAU + 0.3, (70 + 210 * ease(q / 0.35)) * e.U, fade(q, 0.12, 0.48), i);
        }
      },
      // 칼을 세워 적 자리마다 회오리
      회오리세우기: {
        fit: (E) => (E.far ? 1.2 : 0.5) + (E.n > 2 ? 1 : 0) + (E.boss ? 0.8 : 0),
        pose: (e) => ({ k: pick([[-9, 'C1'], [-0.12, 'I1'], [0, 'F1'], [0.4, 'B4'], [0.62, 'B5']], e.r), p: go(e, home(e, 0, -18), -0.26, 0.05), fc: f(e.a[0]) }),
        fx(c, e) {
          if (e.layer !== 'main') return;
          const L = boss(e)
            ? [
                [e.a[0] - 96 * e.U, e.a[1] + 50 * e.U],
                [e.a[0] + 96 * e.U, e.a[1] + 50 * e.U]
              ]
            : [e.a, e.b, [-(e.a[0] + e.b[0]) * 0.4, -(e.a[1] + e.b[1]) * 0.4 + 60 * e.U]];
          L.slice(0, e.low ? 2 : 3).forEach((g, i) => {
            const q = e.r - [0, 0.5, 0.25][i];
            if (q > 0) whirl(c, e.pos.x + g[0], e.pos.y + g[1], (30 + 66 * ease(q / 0.25)) * e.U, fade(q, 0.36, 0.7), e.v.now + i, e.low);
          });
        }
      },
      모으기: {
        pose: (e) => ({
          k: e.r > 0.45 ? 'B1' : 'C' + (1 + (((e.t * 14) | 0) % 4)),
          p: go(e, home(e, 0, -4), -0.26, 0),
          fc: e.r > 0.45 ? f(e.a[0]) : ((e.t * 7) | 0) % 2 ? 1 : -1
        }),
        fx(c, e) {
          if (e.layer !== 'main') return;
          const q = cl((e.r + 0.2) / 0.9, 0, 1);
          for (let i = 0, n = e.low ? 2 : 4; i < n; i++)
            fan(c, e.pos.x, e.pos.y, (i / n) * TAU - e.r * 9, (330 - 220 * ease(q)) * e.U, Math.min(1, q * 5) * 0.9 * fade(e.r, 0.7, 0.9), i);
        }
      }
    },
    blue: {
      // 별자리에서 별마다 획이 내려와 적을 이음
      별자리잇기: {
        fit: (E) => (E.n > 2 ? 1.4 : 0.5),
        pose: (e) => ({ k: pick([[-9, 'B1'], [-0.12, 'B2'], [0, 'B3'], [0.24, 'B4'], [0.5, 'B3'], [0.62, 'B5']], e.r), p: go(e, home(e, 0, -20), -0.26, 0), fc: f(e.a[0]) }),
        fx(c, e) {
          if (e.layer === 'main') return;
          const m = Math.min(6, e.j);
          for (let i = 0; i < 2; i++) {
            const q = e.r - i * 0.5;
            if (q < -0.03 || q > 0.6) continue;
            [e.a, e.b, [-e.a[0] * 0.7, e.a[1] * 0.8 + 40 * e.U]].slice(0, e.low ? 2 : 3).forEach((g, n) => {
              const S0 = node(e.v, e.pos, (m + n + i) % (m + 1)),
                x = e.pos.x + (boss(e) ? e.a[0] + (n - 1) * 70 * e.U : g[0]),
                y = e.pos.y + (boss(e) ? e.a[1] + 46 * e.U : g[1]);
              longS(c, S0[0], S0[1], x, y, 74 * e.U, fade(q, 0.22, 0.5), i + n + e.j, (q + 0.04 - n * 0.03) / 0.12);
            });
          }
        }
      },
      // 오색 구슬이 별이 되어 몸 둘레를 돌며 퍼짐
      구슬돌리기: {
        fit: (E) => (E.near ? 1.8 : 0.6) + (E.n > 3 ? 1 : 0),
        pose: (e) => ({
          k: pick([[-9, 'C1'], [0, 'C2'], [0.2, 'C3'], [0.36, 'C4'], [0.5, 'C2'], [0.64, 'C3']], e.r),
          p: go(e, home(e, 0, -10), -0.26, 0.05),
          fc: (((e.r + 0.26) / 0.5) | 0) % 2 ? -f(e.a[0]) : f(e.a[0])
        }),
        fx(c, e) {
          if (e.r < -0.05) return;
          const n = 5,
            al = cl((e.r + 0.05) / 0.1, 0, 1) * fade(e.r, 0.7, 0.95),
            R = (56 + 150 * ease(cl(e.r / 0.8, 0, 1))) * e.U,
            P = [];
          for (let i = 0; i < n; i++) {
            const a = e.r * 6.5 + (i / n) * TAU,
              b = a - 0.62; // 별이 끌고 가는 획
            P.push([e.at[0] + Math.cos(a) * R, e.at[1] + Math.sin(a) * R * 0.82]);
            if (e.layer === 'main') longS(c, P[i][0], P[i][1], e.at[0] + Math.cos(b) * R * 1.02, e.at[1] + Math.sin(b) * R * 0.84, 62 * e.U, al, i, 1);
          }
          if (e.layer === 'main') return;
          for (let i = 0; i < n && !e.low; i++) I.thread(c, P[i][0], P[i][1], P[(i + 2) % n][0], P[(i + 2) % n][1], 2.4 * e.U, 0.8 * al, i);
          P.forEach((q, i) => I.star(c, q[0], q[1], 74 * e.U, al, i));
        }
      },
      // 별을 밟고 적에서 적으로: 디딘 자리에 별이 남아 이어짐
      별길걷기: {
        fit: (E) => (E.far ? 1.7 : 0.7) + (E.n < 4 ? 0.6 : 0),
        way: (e) => (boss(e) ? [e.p0, over(e, e.a, 90), over(e, e.b, 40)] : [e.p0, stand(e, e.a, 74, 180), stand(e, e.b, 74, 180)]),
        pose(e) {
          const [a, b, d] = this.way(e),
            m = e.r < 0.3,
            p = m ? lerp(a, b, ease((e.r + 0.2) / 0.2)) : lerp(b, d, ease((e.r - 0.3) / 0.2)),
            h = up(m ? (e.r + 0.2) / 0.2 : (e.r - 0.3) / 0.2);
          return {
            k: pick([[-9, 'A1'], [-0.1, 'F2'], [0, 'A3'], [0.16, 'A4'], [0.3, 'F2'], [0.5, 'A3'], [0.62, 'A5']], e.r),
            p: [p[0], p[1] - 34 * e.U * h],
            fc: f(m ? e.a[0] - a[0] : e.b[0] - b[0]),
            gh: m ? gh(e, a, b, -0.18, 0.1) : gh(e, b, d, 0.32, 0.6)
          };
        },
        fx(c, e) {
          if (e.layer === 'main') return;
          const W = this.way(e).map((p) => at(e, p)),
            al = fade(e.r, 0.72, 1.05),
            dy = 40 * e.U;
          for (const [i, r0] of [
            [0, -0.2],
            [1, 0.3]
          ]) {
            const q = cl((e.r - r0) / 0.2, 0, 1),
              k = e.r - (i ? 0.5 : 0),
              g = at(e, i ? e.b : e.a),
              [x, y] = W[i + 1];
            if (q <= 0) continue;
            I.thread(c, W[i][0], W[i][1] + dy, x, y + dy, 5 * e.U, al, i + e.j, q);
            I.star(c, W[i][0], W[i][1] + dy, 70 * e.U, al, i);
            if (q >= 1) I.star(c, x, y + dy, 82 * e.U, al, i + 1);
            if (k > -0.02) longS(c, x, y - 10 * e.U, g[0] + (g[0] - x) * 0.5, g[1] + (g[1] - y) * 0.5, 104 * e.U, fade(k, 0.16, 0.42), i, (k + 0.03) / 0.09);
          }
        }
      },
      // 손을 들어 별똥을 부름
      별똥부르기: {
        fit: (E) => (E.n > 2 ? 1 : 0.6) + (E.far ? 0.9 : 0) + (E.boss ? 0.9 : 0),
        pose: (e) => ({ k: pick([[-9, 'I1'], [-0.12, 'F1'], [0.3, 'B4'], [0.42, 'F1'], [0.62, 'B5']], e.r), p: go(e, home(e, 0, -30), -0.26, 0), fc: f(e.a[0]) }),
        fx(c, e) {
          if (e.layer === 'main') return;
          const B = boss(e),
            L = [e.a, e.b, [e.a[0] * 0.5 - 90 * e.U, e.a[1] * 0.5 + 70 * e.U], [e.b[0] * 0.5 + 100 * e.U, e.b[1] * 0.5 - 40 * e.U]];
          L.slice(0, e.low ? 2 : 4).forEach((g, i) => {
            const q = e.r - [0, 0.5, 0.14, 0.62][i],
              bx = B ? [-88, 88, -140, 140][i] * e.U : 0;
            if (q > 0) I.fall(c, e.pos.x + (B ? e.a[0] : g[0]) + bx, e.pos.y + (B ? e.a[1] : g[1]), 260 * e.U, (i < 2 ? 42 : 30) * e.U, cl(q / 0.55, 0, 1), 1, i + e.j * 3 + 2);
          });
        }
      },
      // 손을 뻗으면 등 뒤에서 수묵 청룡이 달려 나가 적을 꿰고 지나감
      청룡부르기: {
        fit: (E) => (E.one ? 1.6 : 0.8) + (E.boss ? 1.6 : 0),
        pose: (e) => ({
          k: pick([[-9, 'A1'], [-0.1, 'A2'], [0, 'A3'], [0.2, 'A4'], [0.56, 'A5']], e.r),
          p: go(e, stand(e, e.a, 190, 40), -0.26, -0.04),
          fc: f(e.a[0]),
          tl: e.r > -0.02 && e.r < 0.3 ? 0.08 : 0
        }),
        fx(c, e) {
          const D = S69();
          if (!D || e.r < -0.16 || e.r > 0.95) return;
          const g = e.a,
            h = e.b,
            U = e.U,
            l = Math.hypot(g[0], g[1]) || 1,
            n = [g[0] / l, g[1] / l],
            P = [
              [-n[0] * 190 * U, -n[1] * 190 * U],
              g,
              boss(e) ? [g[0] + 170 * U * n[1] - 60 * n[0] * U, g[1] - 150 * U] : [h[0] * 0.8 + n[0] * 120 * U, h[1] * 0.8 + n[1] * 120 * U],
              [g[0] + n[0] * 620 * U, g[1] + n[1] * 620 * U]
            ],
            w = (x) => {
              const q = cl(x, 0, 1),
                m = 1 - q;
              return [0, 1].map((i) => m * m * m * P[0][i] + 3 * m * m * q * P[1][i] + 3 * m * q * q * P[2][i] + q * q * q * P[3][i]);
            },
            u = (e.r + 0.16) / 1.1,
            A = w(u - 0.02),
            B = w(u + 0.02),
            an = dir([B[0] - A[0], B[1] - A[1]]),
            al = cl((e.r + 0.16) / 0.12, 0, 1) * fade(e.r, 0.7, 0.95),
            L = 390 * U;
          if (e.layer === 'main') {
            for (let i = 1; i < (e.low ? 1 : 3); i++) {
              const o = at(e, w(u - 0.09 * i));
              D.dragon(c, o[0], o[1], L * (1 - 0.06 * i), an, 0.26 * al, e.t - 0.1 * i);
            }
            return;
          }
          const p = at(e, w(u));
          D.dragon(c, p[0], p[1], L, an, al, e.t);
        }
      },
      모으기: {
        pose: (e) => ({ k: pick([[-9, 'C4'], [-0.05, 'I2'], [0.1, 'C1'], [0.5, 'B1']], e.r), p: go(e, home(e, 0, -8), -0.26, 0.05), fc: f(e.a[0]) }),
        fx(c, e) {
          if (e.layer === 'main' || !N54()) return;
          for (let i = 0; i < 6; i++) {
            const S0 = node(e.v, e.pos, i),
              q = cl((e.r + 0.1 - i * 0.07) / 0.4, 0, 1),
              m = (x) => [S0[0] + (e.at[0] - S0[0]) * x, S0[1] + (e.at[1] - S0[1]) * x],
              A = m(ease(q)),
              B = m(ease(q) * 0.45);
            if (q > 0 && q < 1) longS(c, A[0], A[1], B[0], B[1], 48 * e.U, up(q), i, 1);
          }
        }
      }
    }
  };

  const env = (s, v, pos, t, id, j) => ({ U: v.u, v, pos, t, r: t - BT(j * 2), s, j, id, p0: s.st[j] || [0, 0], a: T_(s, j * 2, 0), b: T_(s, j * 2 + 1, 1), low: v.low });
  const MOVE = {};
  for (const id in SET)
    MOVE[id] = (s, v, pos, t) => {
      const j = seg(t),
        S = s.st || (s.st = {});
      if (s.sd == null) s.sd = Math.abs((pos.x * 0.37 + pos.y * 0.61) | 0) % 97;
      if (!S[j]) S[j] = s.end69 || [0, 0]; // 앞 기가 끝난 자리에서 이어서
      const q = Object.assign({ tl: 0, al: 1, gh: [], hit: 0 }, SET[id][choose(s, v, id, j)].pose(env(s, v, pos, t, id, j)));
      s.end69 = q.p;
      return q;
    };
  // 청룡 화신: 변신 내내 먹 청룡 한 마리가 등 뒤에서 둘레를 돎(적 탄보다 아래, 보스전은 옅게). '청룡 부르기' 때는 그 용이 달려 나가므로 숨음
  function guard(c, v, t, now, s, j) {
    const D = S69();
    if (!D || !D.long) return; // v70b: 등 뒤를 도는 청룡 뺌(?long69 이면 그대로)
    const U = v.u,
      b = v.mode === 'boss',
      w = (m) => (s.plan[m] === '청룡부르기' ? 1 - cl((t - BT(m * 2) + 0.4) / 0.24, 0, 1) * (1 - cl((t - BT(m * 2) - 0.75) / 0.25, 0, 1)) : 1),
      al = cl((t - 0.7) / 0.5, 0, 1) * (1 - cl((t - 8.7) / 0.3, 0, 1)) * w(j) * (s.plan[j + 1] ? w(j + 1) : 1) * (j ? w(j - 1) : 1) * (b ? 0.42 : 0.72),
      p = (q) => [now[0] + Math.cos(q) * (b ? 150 : 200) * U, now[1] - 20 * U + Math.sin(q) * (b ? 110 : 165) * U],
      L = (b ? 250 : 370) * U;
    if (al < 0.02) return;
    for (let i = v.low ? 0 : 1; i >= 0; i--) {
      const q = t * 1.9 - i * 0.34,
        A = p(q);
      D.dragon(c, A[0], A[1], L, q + Math.PI / 2 + 0.12, al * (i ? 0.25 : 1), t - i * 0.1);
    }
  }
  // 기의 그림: 지금 기와 바로 앞 기(여운)
  function fx(c, name, v, id, pos, s, t, now) {
    if (!s.plan || t > 9.4) return;
    const j = seg(t),
      H = s.fxAt || (s.fxAt = {});
    if (t < 8.6) H[j] = now;
    if (window.STAR69 && window.STAR69.tick) window.STAR69.tick(v.now);
    if (id === 'blue' && name === 'main') guard(c, v, t, now, s, j);
    for (let m = Math.max(0, j - 1); m <= j; m++) {
      if (!s.plan[m]) continue;
      const e = env(s, v, pos, t, id, m);
      if (e.r > 1.3) continue;
      e.layer = name;
      e.at = m === j ? now : H[m] || now;
      SET[id][s.plan[m]].fx(c, e);
    }
  }
  return { MOVE, SET, fx, has: (id) => !!SET[id] };
};
