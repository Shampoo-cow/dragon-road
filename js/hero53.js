'use strict';
// v54 B3: 화신 여섯을 서로 다르게 — 박자감 · 움직임 · 획 · 맞은 자리 · 마무리를 용마다 따로. 그리기만 한다(피해가 들어가는 순간·양·무적·10초는 hero.js 의 C 그대로).
//  화룡 검: 두 박에 한 번 돌진해 굵은 사선 / 수룡 보주: 제자리에서 물결 고리 / 뇌룡 창: 한 박에 세 번, 적에서 적으로 / 풍룡 부채: 돌면서 부채꼴 바람 / 흑룡 낫: 사라졌다 뒤에서 초승달 / 청룡 여의주: 별자리와 떨어지는 별
// 부르는 쪽: hero.js layer · body.
window.HERO53 = (K) => {
  const { X, C, HC, HI, HT, ID, ink, blot, hTint, scroll, FH, BODY, SHIFT, OUT } = K,
    I = window.INK53,
    UX = window.UltFX,
    TAU = Math.PI * 2,
    W57 = () => (window.INK57 && window.INK57.ready('water') ? window.INK57 : null), // v57 수룡 먹 물결
    N54 = () => (window.STAR54 && window.STAR54.on && window.STAR54.ready() ? window.STAR54 : null), // v56 청룡 먹 별자리
    { N, cl, ease, hs, wash, brush } = X,
    { bristle, arcW, curve, cut, star, neb, thread } = I,
    art = (...a) => UX.art(...a),
    tool = UX.tool,
    ON63 = !/[?&]ink(5[6789]|6[012])(=|&|$)/.test(location.search); // v63: 화룡 사선·풍룡 마무리의 먹을 줄이고 청룡 별은 청자색. ?ink62 = v62 모습
  const INK = '30,25,22',
    PAPER = '246,240,224',
    OB = ['42,90,160', '196,52,36', '228,178,46', '246,242,230', '34,28,32'],
    BT = (i) => C.t0 + i * C.every,
    ra = (rgb, a) => `rgba(${rgb},${cl(a, 0, 1).toFixed(3)})`;
  const lerp = (a, b, q) => [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q],
    pick = (L, r) => {
      let k = L[0][1];
      for (const [s, f] of L) if (r >= s) k = f;
      return k;
    };
  const FILL = { fire: '214,74,34', water: '30,70,140', elec: '246,206,90', wind: '120,180,140', dark: '18,14,22', blue: '30,62,118' };

  // ── 노릴 적: 박마다 가까운 적 셋(없으면 정해 둔 자리). 실제 자리에서 벗어난 거리로 적어 둠
  function aim(s, v, i, pos, near) {
    const L = s.aim,
      U = v.u;
    while (L.length <= i) {
      const n = L.length,
        T = [];
      for (let j = 0; j < 3; j++) {
        const e = near && near(j);
        if (e && !T.some((q) => q[2] === e)) T.push([e.x - pos.x, e.y - pos.y, e]);
      }
      if (!T.length)
        for (let j = 0; j < 3; j++) {
          const a = n * 2.4 + j * 2.1;
          T.push([Math.cos(a) * 150 * U, Math.sin(a) * 120 * U]);
        }
      const many = near ? new Set([0, 1, 2, 3, 4, 5].map((j) => near(j))).size : 0, // v69: 기 고르기용(적이 몇이나 있나 · 강적이 있나)
        elite = T.some((q) => q[2] && q[2].elite);
      T.forEach((q) => (q.length = 2));
      T.many = many;
      T.elite = elite;
      L.push(T);
    }
    return L[i];
  }
  const T_ = (s, i, j) => {
    const T = s.aim[cl(i, 0, s.aim.length - 1)] || [[60, 0]];
    return T[(j || 0) % T.length];
  };
  // v64: 화신 몸이 화면 밖으로 안 나가게. 여백 = 화신 그림의 실제 반쪽 크기(옆 108 · 위 70 · 아래 118, 하늘 판은 버튼 자리까지 150).  ?hero63 = v63 여백(62 · 96 · 77/150)
  const HOLD = !/[?&](hero63|v63)(=|&|$)/.test(location.search);
  function keep(v, pos, p) {
    const U = v.u,
      mx = (HOLD ? 108 : 62) * U,
      my = (HOLD ? 80 : 96) * U,
      mb = (v.mode === 'boss' ? (HOLD ? 118 : 77) : 150) * U;
    return [cl(pos.x + p[0], v.x0 + mx, v.x0 + v.w - mx) - pos.x, cl(pos.y + p[1], v.y0 + my, v.y0 + v.h - mb) - pos.y];
  } // 화면 밖으로 안 나가게
  const away = (g, d, cap) => {
    const l = Math.hypot(g[0], g[1]) || 1,
      m = cl(l - d, 0, cap);
    return [(g[0] / l) * m, (g[1] / l) * m];
  };
  const fAt = (f) => (f ? f : 1);

  // ── 움직임: { k 컷, p 벗어난 거리, fc 보는 쪽, al 짙기, tl 기울기, gh 잔상 자리들 }. t = 0.74~8.6초
  const MOVE = {
    fire(s, v, pos, t) {
      const U = v.u,
        j = cl(Math.floor((t - C.t0 + 0.26) / 1), 0, 7),
        r = t - BT(j * 2),
        st = (n) => (n < 0 ? [0, 0] : keep(v, pos, away(T_(s, n * 2, n % 3), 66 * U, 190 * U))),
        g = T_(s, j * 2, j % 3),
        p1 = st(j),
        p0 = lerp([0, 0], st(j - 1), 0.4),
        d = Math.hypot(g[0], g[1]) || 1,
        b = j % 2;
      let p;
      if (r < -0.09) p = lerp(p0, [p0[0] - (g[0] / d) * 16 * U, p0[1] - (g[1] / d) * 16 * U], ease((r + 0.26) / 0.14));
      else if (r < 0) p = lerp([p0[0] - (g[0] / d) * 16 * U, p0[1] - (g[1] / d) * 16 * U], p1, Math.pow((r + 0.09) / 0.09, 1.5));
      else p = lerp(p1, lerp([0, 0], p1, 0.4), ease((r - 0.56) / 0.2));
      const A = b ? 'B' : 'A',
        D = b ? 'A' : 'B',
        fc = g[0] - p0[0] < 0 ? -1 : 1;
      return {
        k: pick(
          [
            [-9, 'I1'],
            [-0.26, A + 1],
            [-0.09, A + 2],
            [0, A + 3],
            [0.12, A + 4],
            [0.3, A + 5],
            [0.42, D + 2],
            [0.5, D + 3],
            [0.58, D + 4],
            [0.66, D + 6]
          ],
          r
        ),
        p,
        fc,
        tl: r > -0.09 && r < 0.28 ? cl(g[1] / d, -0.7, 0.7) * 0.45 : 0,
        al: 1,
        gh: r > -0.09 && r < 0.12 ? [0.75, 0.5, 0.25].map((q) => lerp(p0, p, q)) : [],
        hit: r >= 0 && r < 0.2 ? 1 - r / 0.2 : 0
      };
    },
    water(s, v, pos, t) {
      const U = v.u,
        u = t - C.t0 + 0.25,
        n = cl(Math.floor(u), 0, 7),
        r = u - n - 0.25,
        g = T_(s, Math.floor(n / 2) * 4, 0),
        M = ['A', 'B', 'C'][n % 3];
      return {
        k:
          M === 'C'
            ? pick(
                [
                  [-9, 'C1'],
                  [-0.06, 'C2'],
                  [0.2, 'C3'],
                  [0.46, 'C4']
                ],
                r
              )
            : pick(
                [
                  [-9, M + 1],
                  [-0.12, M + 2],
                  [0, M + 3],
                  [0.26, M + 4],
                  [0.5, M + 5],
                  [0.64, M + 6]
                ],
                r
              ),
        p: [Math.sin(t * 0.9) * 8 * U, (-10 + Math.sin(t * 1.7) * 5) * U],
        fc: g[0] < 0 ? -1 : 1,
        tl: Math.sin(t * 1.1) * 0.03,
        al: 1,
        gh: [],
        hit: 0
      };
    },
    elec(s, v, pos, t) {
      const n = stab(t),
        r = t - stabT(n),
        a = spot(s, v, pos, n),
        g = T_(s, Math.floor(n / 3), n),
        dx = g[0] - a[0],
        dy = g[1] - a[1],
        an = Math.atan2(dy, Math.abs(dx) + 0.01),
        th = an < -0.35 ? 'B3' : an > 0.35 ? 'C3' : n % 2 ? 'A3' : 'C2',
        nx = stabT(n + 1) - t;
      return {
        k: r < 0.03 ? (th === 'B3' ? 'B2' : 'A2') : th,
        p: r < 0.03 ? lerp(a, [a[0] - dx * 0.12, a[1] - dy * 0.12], 1) : a,
        fc: dx < 0 ? -1 : 1,
        tl: 0,
        al: r < 0.02 ? 0.5 : nx < 0.025 ? 0.35 : 1,
        gh: r < 0.1 && n > 0 ? [spot(s, v, pos, n - 1)] : [],
        ga: 1 - r / 0.1,
        hit: r < 0.08 ? 1 - r / 0.08 : 0
      };
    },
    wind(s, v, pos, t) {
      const U = v.u,
        w = (t - C.t0) * 2.5,
        R = 62 * U * cl((t - 0.8) / 0.4, 0, 1) * cl((8.6 - t) / 0.3, 0, 1),
        P = (q) => keep(v, pos, [Math.cos(q) * R, Math.sin(q) * R * 0.75]),
        i = Math.round((t - C.t0) / C.every),
        r = t - BT(i),
        f = ((t * 9) | 0) % 8;
      return {
        k: r > -0.05 && r < 0.13 ? 'A3' : 'C' + (1 + (f % 4)),
        p: P(w),
        fc: f < 4 ? 1 : -1,
        tl: Math.sin(w * 1.7) * 0.12,
        al: 1,
        gh: [P(w - 0.22), P(w - 0.44)],
        ga: 0.5,
        hit: 0
      };
    },
    dark(s, v, pos, t) {
      const U = v.u,
        j = cl(Math.floor((t - C.t0 + 0.36) / 1), 0, 7),
        r = t - BT(j * 2),
        st = (n) => (n < 0 ? [0, 0] : keep(v, pos, behind(T_(s, n * 2, (n * 2) % 3), U))),
        a = st(j),
        b = st(j - 1),
        on = r >= -0.22,
        g = T_(s, j * 2, (j * 2) % 3),
        M = j % 3 === 2 ? 'B' : 'A',
        fc = on ? (g[0] - a[0] < 0 ? -1 : 1) : s.dkF || 1;
      if (on) s.dkF = fc;
      return {
        k: on
          ? pick(
              [
                [-9, M + 1],
                [-0.1, M + 2],
                [0, M + 3],
                [0.16, M + 4],
                [0.36, M + 5],
                [0.5, M + 6]
              ],
              r
            )
          : 'I1',
        p: on ? a : b,
        fc,
        tl: 0,
        al: on ? cl((r + 0.22) / 0.1, 0, 1) : cl((-0.24 - r) / 0.1, 0, 1),
        gh: [],
        hit: r >= 0 && r < 0.25 ? 1 - r / 0.25 : 0,
        pf: on ? a : b
      };
    },
    blue(s, v, pos, t) {
      const U = v.u,
        u = t - C.t0 + 0.3,
        n = Math.max(0, Math.floor(u / 2)),
        r = u - n * 2 - 0.3,
        g = T_(s, n * 4, 0);
      return {
        k: pick(
          [
            [-9, 'B1'],
            [-0.15, 'B2'],
            [0, 'B3'],
            [0.3, 'B4'],
            [0.62, 'B5'],
            [0.82, 'A2'],
            [1, 'A3'],
            [1.2, 'A4'],
            [1.42, 'I1']
          ],
          r
        ),
        p: [Math.sin(t * 0.6) * 9 * U, (-24 + Math.sin(t * 1.3) * 6) * U],
        fc: g[0] < 0 ? -1 : 1,
        tl: 0,
        al: 1,
        gh: [],
        hit: 0
      };
    }
  };
  const stab = (t) => {
      const u = t - C.t0 + 0.03,
        i = cl(Math.floor(u / C.every), 0, C.hits - 1);
      return i * 3 + cl(Math.floor((u - i * C.every) / 0.165), 0, 2);
    },
    stabT = (n) => BT(Math.floor(n / 3)) - 0.03 + (n % 3) * 0.165; // 뇌룡: 한 박에 세 번
  const spot = (s, v, pos, n) => {
    if (n < 0) return [0, 0];
    const U = v.u,
      g = T_(s, Math.floor(n / 3), n),
      one = (s.aim[Math.floor(n / 3)] || []).length < 2,
      a = (one ? n * 2.1 : Math.atan2(-g[1], -g[0])) + (hs(n, 7) - 0.5) * 1.7,
      p = [g[0] + Math.cos(a) * 96 * U, g[1] + Math.sin(a) * 70 * U],
      l = Math.hypot(p[0], p[1]) || 1,
      m = Math.min(1, ((v.mode === 'boss' ? 420 : 230) * U) / l);
    return keep(v, pos, [p[0] * m, p[1] * m]);
  };
  const behind = (g, U) => {
    const l = Math.hypot(g[0], g[1]) || 1,
      m = Math.min(l + 70 * U, 260 * U);
    return [(g[0] / l) * m, (g[1] / l) * m - 6 * U];
  }; // 흑룡: 적 너머

  // 변신·마무리·제자리 자세까지 모든 자리를 마지막에 한 번 더 묶음(커지는 마무리는 커진 만큼 여백도 큼)
  function pose(s, v, h, pos) {
    const q = pose0(s, v, h, pos);
    if (!HOLD) return q;
    const b = bigAt(h.t),
      U = v.u,
      mx = Math.min(108 * U * b, v.w * 0.46),
      up = s.up || 0,
      t0 = v.y0 + 72 * U * b,
      b0 = v.y0 + v.h - (v.mode === 'boss' ? 118 : 130) * U * b,
      f = (p) => [cl(pos.x + p[0], v.x0 + mx, v.x0 + v.w - mx) - pos.x, cl(pos.y + p[1] - up, t0, Math.max(t0, b0)) + up - pos.y];
    q.p = f(q.p);
    q.gh = q.gh.map(f);
    q.top = pos.y + q.p[1] - up - t0; // 뛰어오를 수 있는 높이
    return q;
  }
  function pose0(s, v, h, pos) {
    const t = h.t,
      mv = MOVE[h.id],
      Z = { p: [0, 0], fc: s.fc || 1, tl: 0, al: 1, gh: [], hit: 0 };
    if (t < 0.74) {
      for (const [e, k] of SHIFT) if (t < e) return Object.assign(Z, { k });
    }
    if (t < 8.6) {
      const q = mv(s, v, pos, Math.max(t, 0.74));
      s.fc = q.fc;
      if (t < C.t0 - 0.26 && !/^[IT]/.test(q.k)) q.k = 'I1';
      s.end = q.p;
      return q;
    }
    let k = '';
    for (const [e, f] of OUT)
      if (t < e) {
        k = f;
        break;
      }
    const a = ease((t - 8.6) / 0.14);
    Z.k = k;
    Z.p = lerp(s.end || [0, 0], [0, 0], a);
    return Z;
  }

  // ── 획 ──
  const part = (pts, q) => cut(pts, cl(q, 0, 1));
  // 굵은 마무리 붓 그림(S2_1: 뾰족하게 들어가 끝이 터짐)을 곡선에 입힘. rgb 없으면 먹 그대로
  function thick(c, P, w, a, rgb) {
    const q = HC.common.S2_1,
      im = rgb ? hTint('common', 'S2_1', rgb) : HI.common,
      h = rgb ? im.height : q[3];
    I.warp(c, im, rgb ? 0 : q[0], rgb ? 0 : q[1], rgb ? im.width : q[2], h, P, w * 2.5, a, { head: 0, end: 1 });
  }
  function slash(c, P, w, rgb, a, sd, q, low) {
    const L = part(P, q);
    if (L.length < 4) return;
    I.grp(c, L, w * 2.6, a, (x) => {
      if (ON63) {
        // v63: 검은 덩이 대신 가는 먹 테 + 속이 트인 용의 색
        if (!low) thick(x, L, w * 1.04, 1, PAPER);
        thick(x, L, w * 0.84, 1);
        thick(x, part(L, 0.94), w * 0.38, 1, rgb);
        return;
      }
      if (!low) thick(x, L, w * 1.16, 1, PAPER);
      const o = w * 0.13;
      thick(
        x,
        L.map((p) => [p[0] + o, p[1] + o * 0.6]),
        w * 1.06,
        1,
        rgb
      );
      thick(x, L, w * 0.92, 1);
    });
  }
  // 초승달 낫 자국: 먹 호(S1_1)를 크게. 볼록한 쪽이 dir 을 향함, q = 그어진 정도
  function moon(c, x, y, w, dir, a, q, rev, core) {
    if (a <= 0.004) return;
    const an = dir - Math.PI / 2,
      ux = Math.cos(dir),
      uy = Math.sin(dir),
      u = w / 100;
    c.save();
    if (q < 1) {
      const cx = x - ux * w * 0.5,
        cy = y - uy * w * 0.5,
        s = rev ? -1 : 1,
        b0 = dir + s * 1.5,
        b1 = b0 - s * 3 * Math.max(0.08, q);
      c.beginPath();
      c.moveTo(cx, cy);
      c.arc(cx, cy, w * 1.7, b0, b1, s > 0);
      c.closePath();
      c.clip();
    } // 부챗살처럼 펼쳐 긋기
    const I1 = (px, py, ww, rgb, fat) => ink(c, 'S1_1', px, py, ww, an, a, 1, false, rev, rgb, fat);
    if (core) {
      I1(x, y, w * 1.03, ID.dark.rgb, 1.03);
      I1(x, y, w, PAPER);
      I1(x - ux * 7 * u, y - uy * 7 * u, w * 0.8);
    } else {
      I1(x, y, w, PAPER, 1.04);
      I1(x - ux * 3 * u, y - uy * 3 * u, w * 1.01, ID.dark.rgb);
      I1(x, y, w);
    }
    c.restore();
  }
  // 물결 고리·부채 바람은 미리 구운 그림(굵은 것·가는 것)을 키우고 돌려 씀
  const RING = (th) =>
    I.bake('ring' + th, 768, 768, (x) => {
      const R = 300,
        w = R * th;
      for (let i = 0; i < 2; i++) {
        const a0 = i * Math.PI;
        bristle(x, arcW(384, 384, R, a0, a0 + 3.3, 64, R * 0.022, 5, i * 2), w, ra('44,100,178', 1), 2, { k: 3, head: 0.1 });
      }
      for (let i = 0; i < 3; i++) {
        const a0 = 0.7 + i * 2.1;
        bristle(x, arcW(384, 384, R - w * 0.42, a0 + 0.9, a0 + 2.6, 34, R * 0.02, 5, i), w * 0.5, ra('20,48,104', 1), i, { k: 1 });
        bristle(x, arcW(384, 384, R + w * 0.36, a0, a0 + 1.9, 38, R * 0.022, 5, i), w * 0.62, ra('248,250,252', 1), i, {
          k: i === 1 ? 3 : 1
        });
        for (let j = 0; j < 9; j++) {
          const a = a0 + 1.9 * hs(i, j),
            d = R + w * (0.75 + 0.5 * hs(i + 5, j));
          x.fillStyle = ra('248,250,252', 1);
          x.beginPath();
          x.arc(384 + Math.cos(a) * d, 384 + Math.sin(a) * d, 2 + 4 * hs(i + 9, j), 0, TAU);
          x.fill();
        }
      }
    });
  const FAN = (i) =>
    I.bake('fan' + i, 768, 768, (x) => {
      for (let j = 0; j < 7; j++) {
        const r = 150 + 33 * j,
          h = 1.15 * (0.75 + 0.35 * hs(i + 3, j)),
          o = (hs(i + 3, j + 9) - 0.5) * 0.3,
          g = j % 3 === 1;
        bristle(
          x,
          arcW(384, 384, r, -h + o, h + o, 48, r * 0.014, 4, i + j),
          g ? 50 : 27,
          ra(g ? '38,112,82' : j % 3 ? '18,58,44' : '236,248,240', 1),
          j + i,
          { k: g ? 3 : 1 + (j & 1), head: 0.25 }
        );
      }
    });
  const MARK = (i) =>
    I.bake('mark' + i, 256, 128, (x) =>
      bristle(x, curve(8, 86, 248, 86, -0.2, 22), i ? 20 : 34, ra(i ? '240,250,244' : '24,72,54', 1), i, { k: 1 + 2 * (1 - i), head: 0.3 })
    );
  const put = (c, im, x, y, r, r0, a, rot, flip) => {
    if (a <= 0.004) return;
    const z = r / r0;
    c.save();
    c.globalAlpha *= Math.min(1, a);
    c.translate(x, y);
    c.rotate(rot);
    c.scale(z, flip ? -z : z);
    c.drawImage(im, -384, -384);
    c.restore();
  };
  function wave(c, x, y, r, w, a, sd) {
    const N = W57();
    if (N) return N.wave(c, x, y, r, w, a, sd);
    const th = w / r,
      k = cl((th - 0.1) / 0.2, 0, 1);
    put(c, RING(0.3), x, y, r, 300, a * Math.min(1, k * 2), sd);
    put(c, RING(0.12), x, y, r, 300, a * Math.min(1, (1 - k) * 2), sd);
  }
  const N58 = () => (window.INK58 && window.INK58.ready('wind') ? window.INK58 : null); // v58 풍룡 부채 바람: 먹이 먼저
  const gust = (c, x, y, an, r, half, U, a, sd) => (N58() ? N58().fan(c, x, y, r, a, an, sd, (sd >> 1) & 1) : put(c, FAN(sd & 1), x, y, r, 330, a, an, (sd >> 1) & 1));
  const warmB = {
    water: () => {
      if (W57()) return;
      RING(0.3);
      RING(0.12);
    },
    wind: () => {
      if (N58()) return;
      FAN(0);
      FAN(1);
      MARK(0);
      MARK(1);
    }
  }; // 변신하는 동안 미리 구움
  const NODE = [
    [-128, -118],
    [-84, -176],
    [-22, -150],
    [34, -196],
    [100, -168],
    [136, -104],
    [104, -44]
  ]; // 청룡이 하늘에 그리는 별자리(용 자리에서, 화면 화소)
  const node = (v, pos, m) => keepN(v, pos.x + NODE[m][0] * v.u, pos.y + NODE[m][1] * v.u),
    keepN = (v, x, y) => [cl(x, v.x0 + 24 * v.u, v.x0 + v.w - 24 * v.u), cl(y, v.y0 + 70 * v.u, v.y0 + v.h)];

  // ── 박마다(피해 순간부터 r 초). at = 몸 자리(세계), T = 맞은 적들
  const HIT = {
    fire(c, e) {
      const { U, r, p, s, v, pos, low, T, at } = e,
        big = p.i % 2 === 0;
      if (e.layer === 'main') {
        for (let j = 0, n = Math.min(low ? 2 : 5, T.length); j < n; j++) {
          const k = r - j * 0.02,
            h = (big ? 190 : 120) * U * ease(k / 0.14);
          if (k > 0) {
            wash(c, T[j].x, T[j].y, 60 * U, 46 * U, '70,24,12', 0.45 * e.g);
            tool.standInk(
              c,
              'F1_' + (((p.i + j) % 4) + 1),
              T[j].x,
              T[j].y + 46 * U,
              h * 0.62,
              h,
              0.9 * e.g,
              Math.sin(v.now * 8 + j * 2) * 0.1,
              (p.i + j) % 2 > 0
            );
          }
        }
        return;
      }
      const g = T_(s, p.i - (p.i % 2), (p.i >> 1) % 3),
        tx = pos.x + g[0],
        ty = pos.y + g[1];
      const sd = p.i * 3 + 5,
        f = g[0] < 0 ? -1 : 1;
      if (big) {
        const a = (f > 0 ? 0.95 : Math.PI - 0.95) + ((p.i >> 1) % 2 ? -1.9 * f : 0),
          L = 176 * U,
          al = 1 - cl((r - 0.22) / 0.3, 0, 1),
          ca = Math.cos(a),
          sa = Math.sin(a),
          P = curve(tx - ca * L, ty - sa * L, tx + ca * L, ty + sa * L, 0.07 * f, 22, 0.03, sd);
        slash(c, P, 78 * U * (1 + 0.15 * r), ID.fire.rgb, al, sd, ease((r + 0.03) / 0.07), low);
      } // 굵은 사선 한 획
      const n = low ? 6 : big ? 18 : 12,
        o = big ? [tx, ty] : at;
      for (let j = 0; j < n; j++) {
        const q = cl(r / (0.35 + 0.25 * hs(sd, j)), 0, 1),
          an = hs(sd, j + 20) * TAU,
          d = (40 + (big ? 170 : 130) * hs(sd, j + 40)) * U * (0.3 + 0.7 * ease(q)),
          z = (2.5 + 4.5 * hs(sd, j + 60)) * U * (1 - q);
        if (z > 0.3 * U) {
          const x = o[0] + Math.cos(an) * d,
            y = o[1] + Math.sin(an) * d - 40 * U * q * q,
            zi = tool.inkF() ? z * 0.6 : z;
          c.fillStyle = ra(tool.inkF() ? (j % 4 ? '40,28,26' : '228,88,34') : j % 3 ? '236,96,30' : '255,206,96', 1); // v59: 먹 방울 사이에 주홍 하나
          c.beginPath();
          c.ellipse(x, y, zi * 1.9, zi * 0.7, an, 0, TAU);
          c.fill();
        }
      }
    }, // 불티
    water(c, e) {
      const { U, r, p, v, pos, low, T, at, g } = e,
        o = [at[0] + (e.fc || 1) * 40 * U, at[1] - 24 * U],
        R = (46 + 520 * Math.pow(cl((r + 0.06) / 0.92, 0, 1), 0.85)) * U;
      if (e.layer === 'main') {
        const a = 1 - cl((r - 0.3) / 0.6, 0, 1);
        wave(c, o[0], o[1], R, (30 + 10 * (p.i % 2)) * U, a, p.i * 1.3, v.now);
        if (!low) wave(c, o[0], o[1], R * 0.72, 16 * U, 0.6 * a, p.i * 1.3 + 2, v.now);
        return;
      }
      for (let j = 0, n = Math.min(low ? 3 : 7, T.length); j < n; j++) {
        const q = ease((r - 0.02 * j) / 0.2),
          z = (84 + 46 * hs(p.i, j)) * U * (0.5 + 0.5 * q);
        if (q > 0 && W57()) {
          const B = v.mode === 'boss'; // 보스 얼굴을 가리지 않게 작고 옅게, 가슴께에
          W57().splash(c, T[j].x, T[j].y + (B ? 46 * U : 0), z * (B ? 0.95 : 1.5), (B ? 0.55 : 1) * g, p.i + j);
        }
        else if (q > 0) art(c, 'W2_' + (((p.i + j) % 2) + 1), T[j].x, T[j].y - 30 * U * q, z, z, 0.95 * g, 0, j % 2 > 0);
      }
    },
    elec(c, e) {
      const { U, r, p, s, v, pos, low, T, g } = e;
      if (e.layer === 'main') return;
      for (let m = 0; m < 3; m++) {
        const n = p.i * 3 + m,
          k = r - m * 0.165 + 0.03;
        if (k < 0 || k > 0.26) continue;
        const a = 1 - k / 0.26,
          A = spot(s, v, pos, n - 1),
          B = spot(s, v, pos, n),
          q = T_(s, p.i, n),
          P0 = [pos.x + A[0], pos.y + A[1]],
          P1 = [pos.x + B[0], pos.y + B[1]],
          G = [pos.x + q[0], pos.y + q[1]];
        I.bolt(c, P0, P1, n % 2, (44 + 26 * hs(n, 3)) * U, a, true);
        const dx = G[0] - P1[0],
          dy = G[1] - P1[1],
          l = Math.hypot(dx, dy) || 1,
          z = 1 + (46 * U) / l; // 지나온 번개 길
        const E = [P1[0] + dx * z, P1[1] + dy * z],
          S0 = [P1[0] + dx * 0.2, P1[1] + dy * 0.2],
          L = curve(S0[0], S0[1], E[0], E[1], 0.02, 8),
          o = { head: 0.75, tail: 0.2 };
        brush(c, L, 25 * U * a, ra(INK, a), n, o);
        brush(c, L, 15 * U * a, ra('244,190,52', a), n + 1, o);
        brush(c, L, 6 * U * a, ra('255,252,236', a), n + 2, o); // 짧은 찌르기
        art(c, 'E3_' + ((n % 2) + 1), G[0], G[1], 92 * U, 92 * U, a, n);
      }
      for (let j = 0, n = Math.min(low ? 3 : 8, T.length); j < n; j++)
        art(c, 'E3_' + (((p.i + j) % 2) + 1), T[j].x, T[j].y, 64 * U, 64 * U, 1 - cl(r / 0.24, 0, 1), j + p.i);
    },
    wind(c, e) {
      const { U, r, p, at, low, T, g, v } = e,
        an = p.i * 2.2 - 0.6,
        R = (120 + 170 * ease(r / 0.4)) * U,
        a = cl((0.55 - r) / 0.35, 0, 1) * cl((r + 0.04) / 0.08, 0, 1);
      if (e.layer === 'main') {
        gust(c, at[0], at[1], an, R, 1.15, U, a, p.i * 5 + 3, low);
        if (!low) gust(c, at[0], at[1], an + Math.PI, R * 0.75, 0.8, U, 0.7 * a, p.i * 5 + 4, true);
        return;
      }
      for (let j = 0, n = Math.min(low ? 3 : 7, T.length); j < n; j++) {
        const q = ease(r / 0.3),
          x = T[j].x,
          y = T[j].y;
        for (let i = 0; i < 2; i++) {
          const h = an + 1.5 + (i - 0.5) * 0.5 + (hs(p.i, j) - 0.5) * 0.6,
            o = (i - 0.5) * 20 * U,
            L = (80 + 46 * q) * U;
          if (N58()) {
            N58().mark(c, i, x - Math.sin(h) * o + Math.cos(h) * 18 * U * q, y + Math.cos(h) * o + Math.sin(h) * 18 * U * q, L, L * 0.5, 0.9 * g, h);
            continue;
          }
          I.spr(
            c,
            MARK(i),
            x - Math.sin(h) * o + Math.cos(h) * 18 * U * q,
            y + Math.cos(h) * o + Math.sin(h) * 18 * U * q,
            L,
            L * 0.5,
            0.9 * g,
            h
          );
        }
      }
      for (let j = 0, n = low ? 4 : 10; j < n; j++) {
        const a1 = an + (hs(p.i, j) - 0.5) * 2 + r * 2.4,
          d = R * (0.5 + 0.6 * hs(j, p.i));
        tool.piece(c, 'N4_1', j % 6, at[0] + Math.cos(a1) * d, at[1] + Math.sin(a1) * d, (24 + 14 * hs(j, 76)) * U, a1 + 1.6, 0.95 * g);
      }
    },
    dark(c, e) {
      const { U, r, p, s, v, pos, low, T, g } = e,
        big = p.i % 2 === 0;
      if (e.layer === 'main') {
        for (let j = 0, n = Math.min(low ? 3 : 7, T.length); j < n; j++) {
          const q = ease(r / 0.55),
            z = (38 + 58 * q) * U * (0.8 + 0.5 * hs(p.i, j));
          wash(c, T[j].x, T[j].y, z * 1.25, z, '22,16,28', 0.75 * g);
          if (!low) art(c, 'C3_2', T[j].x, T[j].y, z * 2.5, z * 2.2, 0.75 * g, hs(p.i, j) * 6);
        }
        return;
      }
      if (!big) return;
      const b = keep(v, pos, behind(T_(s, p.i, p.i % 3), U)),
        gx = T_(s, p.i, p.i % 3),
        x = pos.x + b[0],
        y = pos.y + b[1],
        d = Math.atan2(gx[1] - b[1], gx[0] - b[0]),
        f = gx[0] - b[0] < 0 ? -1 : 1,
        q = ease((r + 0.05) / 0.2),
        al = 1 - cl((r - 0.42) / 0.42, 0, 1);
      moon(c, x + Math.cos(d) * 104 * U, y + Math.sin(d) * 104 * U, 372 * U * (1 + 0.08 * r), d, al, q, f < 0);
    }, // 초승달 낫 자국(화면 절반)
    blue(c, e) {
      const { U, r, p, v, pos, low, T, g } = e;
      if (e.layer === 'main') {
        for (let j = 0, n = Math.min(low ? 3 : 6, T.length); j < n; j++)
          neb(c, T[j].x, T[j].y, (100 + 60 * ease(r / 0.4)) * U, (90 + 50 * ease(r / 0.4)) * U, 0.8 * g, j + p.i, j);
        return;
      }
      const m = Math.min(6, p.i >> 1);
      for (let j = 0, n = Math.min(low ? 2 : 6, T.length); j < n; j++) {
        const k = r - j * 0.05;
        if (k < 0) continue;
        const S0 = node(v, pos, (m + j * 2) % (m + 1)),
          N = N54();
        if (N) {
          const { x } = T[j],
            bs = v.mode === 'boss', // 보스전: 얼굴을 가리지 않게 몸통 쪽을 치고 작게 튐
            y = T[j].y + (bs ? 46 * U : 0);
          N.longS(c, S0[0], S0[1], x, y, 62 * U * (0.6 + 0.4 * cl(1 - k / 0.45, 0, 1)), cl(1 - (k - 0.1) / 0.3, 0, 1), j + p.i, (k + 0.05) / 0.12);
          N.splat(c, x, y, (92 + 34 * ease(k / 0.2)) * U * (bs ? 0.72 : 1), cl((0.6 - k) / 0.25, 0, 1), j + p.i);
          continue;
        } // v56: 별에서 굵게 나와 적에게서 빠지는 먹 획 + 먹 튐
        const a = cl(1 - k / 0.45, 0, 1),
          P = curve(T[j].x, T[j].y, S0[0], S0[1], (hs(p.i, j) - 0.5) * 0.3, 16),
          o = { head: 0.03, tail: 0.85 };
        brush(c, P, 15 * U * a, ra(I.NAVY, 0.7 * a), j + p.i, o);
        brush(c, P, 4.5 * U * a, ra(I.GOLD, a), j + p.i + 1, o);
        star(c, T[j].x, T[j].y, (74 + 34 * ease(k / 0.15)) * U, cl((0.6 - k) / 0.25, 0, 1), j + p.i);
      }
    }
  };

  // v69: 실제로 맞은 적마다 작게 튀는 자국(기의 큰 그림은 hero69.js)
  const HIT69 = {
    water(c, e) {
      const { U, r, p, v, low, T, g } = e,
        B = v.mode === 'boss';
      if (e.layer === 'main' || !W57()) return;
      for (let j = 0, n = Math.min(low ? 3 : 6, T.length); j < n; j++) {
        const q = ease((r - 0.02 * j) / 0.2);
        if (q > 0) W57().splash(c, T[j].x, T[j].y + (B ? 46 * U : 0), (84 + 46 * hs(p.i, j)) * U * (0.5 + 0.5 * q) * (B ? 0.95 : 1.25), (B ? 0.55 : 1) * g, p.i + j);
      }
    },
    wind(c, e) {
      const { U, r, p, low, T, g } = e;
      if (e.layer === 'main' || !N58()) return;
      for (let j = 0, n = Math.min(low ? 3 : 6, T.length); j < n; j++)
        for (let i = 0; i < 2; i++) {
          const L = (84 + 46 * ease(r / 0.3)) * U;
          N58().mark(c, i, T[j].x, T[j].y, L, L * 0.5, 0.9 * g, p.i * 2.2 + (i ? 1.1 : -0.4) + hs(p.i, j));
        }
    },
    blue(c, e) {
      const { U, r, p, v, low, T, g } = e,
        N = N54(),
        dy = v.mode === 'boss' ? 46 * U : 0;
      if (!N) return HIT.blue(c, e);
      for (let j = 0, n = Math.min(low ? 2 : 6, T.length); j < n; j++) {
        const x = T[j].x,
          y = T[j].y + dy,
          k = r - j * 0.03;
        if (k < 0) continue;
        if (e.layer === 'main') neb(c, x, y, (90 + 50 * ease(k / 0.4)) * U, (80 + 44 * ease(k / 0.4)) * U, 0.7 * g, j + p.i, j);
        else {
          if (j && !low && Math.hypot(T[j].x - T[j - 1].x, T[j].y - T[j - 1].y) < 380 * U) thread(c, T[j - 1].x, T[j - 1].y + dy, x, y, 2.6 * U, 0.85 * g, j + p.i, ease(k / 0.16)); // 맞은 적끼리 별자리로 이어짐
          N.splat(c, x, y, (92 + 34 * ease(k / 0.2)) * U * (dy ? 0.72 : 1), cl((0.6 - k) / 0.25, 0, 1), j + p.i);
        }
      }
    }
  };
  // v69: 수룡·풍룡·청룡은 새 안무(hero69.js)
  const H69 = window.HERO69 ? window.HERO69({ X, C, keep, lerp, pick, T_, BT, away, node, art, wave, gust, bristle, curve, cut }) : null;
  if (H69) Object.assign(MOVE, H69.MOVE);

  // ── 청룡 별자리: 두 박마다 별 하나. 앞 다섯 별은 여의주가 날아가 앉은 자리(오색은 이 작은 알에만)
  function sky7(c, s, v, pos, t, at) {
    const U = v.u,
      fin = t - 8.9,
      fade = cl((9.45 - t) / 0.3, 0, 1),
      P = NODE.map((_, m) => {
        const q = node(v, pos, m),
          d = fin > 0 ? fin * fin * 900 * U * (0.7 + 0.6 * hs(m, 3)) : 0;
        return [q[0], q[1] + d];
      }),
      on = (m) => cl((t - BT(m * 2) + 0.05) / 0.22, 0, 1),
      B = fin > 0 ? 0 : 1 + 0.8 * cl((t - 8.62) / 0.2, 0, 1);
    for (let m = 1; m < 7; m++)
      if (on(m) > 0) thread(c, P[m - 1][0], P[m - 1][1], P[m][0], P[m][1], 2.6 * U * Math.max(1, B), cl(B, 0, 1) * fade, m + 60, on(m));
    for (let m = 0; m < 7; m++) {
      const q = on(m);
      if (q <= 0) continue;
      const x = at[0] + (P[m][0] - at[0]) * ease(q),
        y = at[1] + (P[m][1] - at[1]) * ease(q) - Math.sin(Math.PI * q) * 30 * U;
      if (q >= 1 || m > 4) star(c, x, y, (N54() ? 66 + 23 * Math.max(0, B - 1) : (50 + 5 * Math.sin(v.now * 4 + m)) * Math.max(1, B)) * U, fade, m);
      if (N54() && N54().jade) continue; // v63: 별은 모두 청자색(오색은 손에 든 여의주에만)
      if (m < 5 && N54()) wash(c, x, y, 15 * U, 14 * U, OB[m], 0.95 * fade); // 붓 동그라미 안에 오색이 번짐
      else if (m < 5) {
        const r = 5.5 * U;
        c.globalAlpha = fade;
        c.fillStyle = ra(INK, 1);
        c.beginPath();
        c.arc(x, y, r * 1.3, 0, TAU);
        c.fill();
        c.fillStyle = ra(OB[m], 1);
        c.beginPath();
        c.arc(x, y, r, 0, TAU);
        c.fill();
        c.globalAlpha = 1;
      }
    }
  }

  // ── 마무리(a = 8.65초부터, 0.25초에 피해). L = 'main' | 'fx'
  const FIN = {
    fire(c, e) {
      const { U, v, pos, a, low, g } = e;
      if (e.layer === 'main') {
        tool.fire2(c, v, { t: Math.min(a * 1.6, 2) }, U, 0.9 * g, 'main');
        return;
      }
      if (a < 0.16) return;
      const k = a - 0.16,
        B = e.boss,
        f = e.fc,
        x = B ? B.x : pos.x + f * 46 * U,
        y = B ? B.y : pos.y - 30 * U,
        h = B ? 250 * U : v.h * 0.56,
        P = curve(x + f * h * 0.42, y - h, x - f * h * 0.2, y + h * 0.72, -0.1 * f, 26, 0.02, 9),
        al = 1 - cl((a - 0.5) / 0.5, 0, 1);
      slash(c, P, 128 * U, ID.fire.rgb, al, 13, ease(k / 0.09), low);
      tool.sparks(c, v, U, g, low ? 3 : 6, 0.9);
    },
    water(c, e) {
      const { U, v, a, low, g, at } = e;
      if (e.layer === 'main') {
        const line = v.y0 + v.h * (1.12 - 1.5 * cl((a - 0.12) / 0.95, 0, 1));
        if (W57()) W57().sea(c, v, U, line, 0.95 * g, low);
        else tool.water2(c, v, { t: 1, rise: 1, dur: 2, line }, U, 0.9 * g, 'main');
        return;
      }
      for (let i = 0, n = low ? 1 : 3; i < n; i++) {
        const q = a - 0.14 - i * 0.11;
        if (q > 0)
          wave(
            c,
            at[0],
            at[1] + 30 * U,
            (40 + 760 * Math.pow(q, 0.8)) * U,
            (54 - 10 * i) * U,
            cl(1 - (q - 0.3) / 0.45, 0, 1),
            i * 1.7,
            v.now
          );
      }
    },
    elec(c, e) {
      const { U, v, pos, a, low, g } = e,
        B = e.boss,
        x = B ? B.x : pos.x + e.fc * 30 * U,
        y = B ? B.y : pos.y + 92 * U,
        k = a - 0.2;
      if (e.layer === 'main') {
        art(c, 'E4_1', v.x0 + v.w / 2, v.y0 + 60 * U, v.w * 1.25, v.w * 0.556, 0.85 * g);
        return;
      }
      if (k < 0) return;
      const al = 1 - cl((k - 0.3) / 0.45, 0, 1); // 창을 내리꽂은 자리에서 번개가 사방으로 갈라짐
      tool.zap(c, 'E1_2', x + 40 * U, v.y0 - 10 * U, x, y, al, 250 * U, false, true);
      for (let i = 0, n = low ? 5 : 9; i < n; i++) {
        const an = (i / n) * TAU + 0.4 * hs(i, 4),
          L = (190 + 170 * hs(i, 5)) * U * ease(k / 0.12);
        I.bolt(c, [x, y], [x + Math.cos(an) * L, y + Math.sin(an) * L * 0.85], i % 2, (86 + 40 * hs(i, 6)) * U, al, true);
      }
      art(c, 'E3_1', x, y, 280 * U, 280 * U, al, 1);
    },
    wind(c, e) {
      const { U, v, pos, a, low, g } = e,
        q = ease(a / 0.5),
        R = (180 + 420 * q) * U,
        w = v.now * 4;
      if (e.layer === 'main') {
        const W4 = window.WIND74 && window.WIND74.on ? window.WIND74 : null; // v74b: 소용돌이 안개 대신 밖으로 쓰는 칼바람
        if (W4) {
          W4.sweep(c, pos.x, pos.y, R * 0.8, q, g, w * 0.7, low);
          W4.ring(c, pos.x, pos.y, R * 0.35, 0.9 * g, w * 1.1, low);
          return;
        }
        art(c, 'N2_1', pos.x, pos.y, R * 1.5, R * 1.5, (ON63 ? 0.5 : 0.95) * g, w * 0.7);
        if (!low) art(c, 'N2_1', pos.x, pos.y, R * 0.95, R * 0.95, (ON63 ? 0.4 : 0.8) * g, w * 1.1 + 2);
        return;
      }
      for (let i = 0, n = low ? 2 : 4; i < n; i++)
        gust(c, pos.x, pos.y, w * 0.9 + (i * TAU) / n, R * (0.75 + 0.1 * i), 0.75, U * 1.5, 0.95 * g, i * 7 + 2, true);
      for (let j = 0, n = low ? 6 : 24; j < n; j++) {
        const an = hs(j, 7) * TAU + a * 5,
          d = R * (0.25 + 0.5 * hs(j, 75));
        tool.piece(c, 'N4_1', j % 6, pos.x + Math.cos(an) * d, pos.y + Math.sin(an) * d, (30 + 18 * hs(j, 76)) * U, an + 1.6, 0.95 * g);
      }
    },
    dark(c, e) {
      const { U, v, pos, a, low, g } = e,
        w = v.now,
        B = e.boss,
        x = B ? B.x : v.x0 + v.w / 2,
        y = B ? B.y : pos.y;
      if (e.layer === 'main') {
        c.fillStyle = ra('18,14,22', 0.5 * g * cl(a / 0.12, 0, 1));
        c.fillRect(v.x0, v.y0, v.w, v.h);
        art(c, 'D2_1', x, y, 560 * U, 560 * U, 0.8 * g, w * 0.5);
        return;
      }
      if (a < 0.1) return;
      const q = ease((a - 0.1) / 0.17),
        al = 1 - cl((a - 0.6) / 0.5, 0, 1),
        W = B ? 400 * U : Math.max(v.w * 1.25, 460 * U);
      moon(c, x, y + (B ? 70 : 60) * U, W, Math.PI / 2 - 0.22 * e.fc, al, q, e.fc < 0, true);
    }, // 화면을 덮는 흰 초승달 + 먹
    blue(c, e) {
      const { U, v, pos, a, low, g } = e;
      if (e.layer === 'main' && N54()) {
        N54().night(c, v, pos.x, pos.y, a / 0.3, g);
        return;
      }
      if (e.layer === 'main') {
        c.fillStyle = ra(I.DEEP, 0.45 * g * cl(a / 0.15, 0, 1));
        c.fillRect(v.x0, v.y0, v.w, v.h);
        for (let i = 0, n = low ? 3 : 7; i < n; i++)
          neb(c, v.x0 + (0.1 + 0.8 * hs(i, 5)) * v.w, v.y0 + (0.1 + 0.8 * hs(i, 6)) * v.h, 330 * U, 300 * U, 0.6 * g * ease(a / 0.3), i, i);
        return;
      }
      const D9 = H69 && window.STAR69 && window.STAR69.ready() ? window.STAR69 : null;
      if (D9) {
        // v69: 큰 수묵 청룡이 화신 뒤에서 솟아 하늘로
        const q = cl((a - 0.05) / 1, 0, 1),
          B = e.boss;
        D9.tick(v.now);
        D9.dragon(
          c,
          pos.x + ((B ? B.x : v.x0 + v.w / 2) - pos.x) * ease(q) + Math.sin(a * 7) * 26 * U,
          pos.y + 260 * U - (v.h * 1.05 + 200 * U) * Math.pow(q, 1.25),
          470 * U,
          -Math.PI / 2 + 0.24 * Math.cos(a * 7),
          0.95 * g * cl(a / 0.12, 0, 1),
          v.now
        );
      }
      const k = a - 0.2,
        L = e.h.F && e.h.F.length ? e.h.F : [{ x: pos.x, y: pos.y }];
      if (k < 0) return;
      for (let i = 0, n = low ? 7 : 16; i < n; i++) {
        const F = i < 7 ? L[i % L.length] : { x: v.x0 + (0.06 + 0.88 * hs(i, 31)) * v.w, y: v.y0 + (0.2 + 0.7 * hs(i, 32)) * v.h },
          q = k - i * 0.022,
          s = i < 7 ? 1 : 0.6,
          side = N54() && v.mode === 'boss' && i < 7 ? (i & 1 ? 1 : -1) * (92 + 60 * hs(i, 9)) * U : 0; // 보스전: 얼굴 양옆으로
        if (q > 0)
          I.fall(
            c,
            F.x + side + (!side && i < 7 && i >= L.length ? (hs(i, 8) - 0.5) * 120 * U : 0),
            F.y,
            330 * U * s,
            46 * U * s,
            cl(q / 0.7, 0, 1),
            g,
            i + 3
          );
      }
    }
  };

  function layer(c, name, v, h, pos, S, s) {
    const U = v.u,
      t = h.t,
      d = ID[h.id],
      f = cl((C.dur - t) / 0.4, 0, 1),
      low = v.low;
    I.low(low);
    if (name === 'under') {
      if (t < 0.7 && t > 0.2 && warmB[h.id]) warmB[h.id]();
      const lead = h.id === 'dark' ? 0.36 : 0.26,
        i = Math.floor((t - C.t0 + lead) / C.every);
      if (i >= 0 && t < 8.6) aim(s, v, cl(i, 0, C.hits - 1), pos, S.near);
      s.up = v.mode === 'boss' ? cl(pos.y + 122 * U - (v.y0 + v.h), 0, 80 * U) : 0;
      s.now = pose(s, v, h, pos);
      const a = low ? 0 : (t < 0.9 ? 0.35 * ease(t / 0.4) : 0.1 + 0.2 * Math.exp(-(t - 0.9) * 3)) * f;
      if (a > 0.004) {
        c.fillStyle = ra(INK, a);
        c.fillRect(v.x0, v.y0, v.w, v.h);
      }
      const b = f * cl(t / 0.3, 0, 1),
        z = 250 * U,
        p = s.now.p;
      const m74 = h.id === 'wind' && window.WIND74 && window.WIND74.on ? 0.15 : 1; // v74b: 풍룡은 발밑 먹 안개를 옅게
      wash(c, pos.x, pos.y, 120 * U, 120 * U, d.rgb, 0.26 * b * m74);
      art(c, 'C3_1', pos.x + p[0] * 0.3, pos.y + 20 * U, z, z * 0.86, (t < 1.2 ? 0.75 : 0.3 * m74) * b, 0.4);
      return;
    }
    if (name === 'top') {
      if (s.left == null) s.left = pos.x > v.x0 + v.w / 2 + (d.side < 0 ? -12 : 12) * U;
      scroll(c, v, h, d, s.left);
      return;
    }
    const P = s.now || (s.now = pose(s, v, h, pos)),
      at = [pos.x + P.p[0], pos.y + P.p[1] - (s.up || 0)];
    if (name === 'fx' && t < 0.5) {
      const q = ease(t / 0.42),
        g = 1 - cl((t - 0.36) / 0.14, 0, 1),
        M = Math.max(v.w, v.h);
      for (let i = 0, n = N(12, 5); i < n; i++) {
        const an = (i / n) * TAU + hs(i, 3) * 0.5 + q * 0.9,
          r = (0.5 + 0.35 * hs(i, 4)) * M * 0.8 * (1 - q) + 40 * U,
          L = (150 + 70 * hs(i, 5)) * U * (1 - q * 0.3);
        art(
          c,
          'C1_' + ((i % 4) + 1),
          pos.x + Math.cos(an) * r,
          pos.y + Math.sin(an) * r,
          L,
          L,
          0.9 * g * cl(t / 0.06, 0, 1),
          an + Math.PI + 0.3,
          false,
          i % 4 === 2 ? d.rgb : null
        );
      }
    }
    const N69 = H69 && H69.has(h.id);
    if (N69 && t > 0.6) H69.fx(c, name, v, h.id, pos, s, t, at);
    const life = h.id === 'dark' || h.id === 'water' ? 0.9 : 0.6;
    for (const p of h.P) {
      const r = t - p.t;
      if (r < 0 || r > life) continue;
      if (!low && name === 'main') {
        const a = 0.07 * (1 - r / 0.4);
        if (a > 0.004) {
          c.fillStyle = h.id === 'fire' && tool.inkF() ? ra('60,36,30', a * 0.6) : ra(FILL[h.id], a * (h.id === 'wind' && window.WIND74 && window.WIND74.on ? 0.3 : 1)); // v74b: 풍룡은 칠 때 화면 옥빛 막을 옅게
          c.fillRect(v.x0, v.y0, v.w, v.h);
        }
      }
      const o = s.hitAt || (s.hitAt = {}),
        k = o[p.i] || (o[p.i] = [P.p[0], P.p[1] - (s.up || 0)]);
      (N69 ? HIT69 : HIT)[h.id](c, {
        layer: name,
        U,
        r,
        p,
        s,
        v,
        pos,
        low,
        T: p.tg,
        at: [pos.x + k[0], pos.y + k[1]],
        fc: s.fc,
        g: cl(1 - (r - life * 0.3) / (life * 0.7), 0, 1)
      });
    }
    if (name === 'fx' && h.id === 'blue' && t > 0.8) sky7(c, s, v, pos, t, at);
    if (name === 'fx' && h.id === 'dark' && P.al < 1 && t > C.t0 - 0.4 && t < 8.6) {
      const z = (70 + 40 * (1 - P.al)) * U;
      wash(c, at[0], at[1], z, z * 1.15, '20,14,24', 0.85 * (1 - P.al));
      art(c, 'C3_2', at[0], at[1], z * 2.6, z * 2.6, 0.9 * (1 - P.al), t);
    } // 먹으로 흩어짐
    const a = t - 8.65;
    if (a > 0 && a < 1.15) {
      if (v.mode === 'boss' && !s.cut) {
        const e = S.near && S.near(0);
        s.cut = e ? { x: e.x, y: e.y } : {};
      }
      const g = 1 - Math.pow(cl((a - 0.35) / 0.8, 0, 1), 1.5);
      if (name === 'main' && !low && h.id !== 'dark' && h.id !== 'blue') {
        const ik = (h.id === 'fire' && tool.inkF()) || (h.id === 'elec' && tool.ON60); // v59: 화면을 덮던 붉은 막 → 옅은 그을음. v60: 뇌룡의 누런 막도
        c.fillStyle = ra(ik ? (h.id === 'elec' ? '40,36,32' : '60,36,30') : FILL[h.id], (ik ? 0.12 : h.id === 'wind' && window.WIND74 && window.WIND74.on ? 0.08 : 0.26) * cl(a / 0.12, 0, 1) * g); // v74b: 풍룡 마무리 옥빛 막 옅게
        c.fillRect(v.x0, v.y0, v.w, v.h);
      }
      FIN[h.id](c, {
        layer: name,
        U,
        v,
        pos,
        a,
        low,
        g: g * cl(a / 0.1, 0, 1),
        at,
        fc: s.fc || 1,
        h,
        boss: s.cut && s.cut.y != null ? s.cut : null
      });
    }
  }

  const bigAt = (t) => (t < 8.6 ? 1 : 1 + 0.42 * ease((t - 8.6) / 0.26) * (1 - ease(cl((t - 9.28) / 0.22, 0, 1)))),
    hopAt = (id, t) =>
      t > 8.7 && t < 9.0 ? Math.sin((Math.PI * (t - 8.7)) / 0.3) * (id === 'elec' ? 64 : id === 'fire' ? 40 : id === 'wind' ? 24 : 8) : 0;
  function body(c, v, h, pos, s) {
    const t = h.t,
      P = pose(s, v, h, pos);
    if (!P.k) return false;
    const U = v.u,
      A = HC[h.id],
      im = HI[h.id],
      z = A.z,
      big = bigAt(t) * (1 + 0.08 * P.hit),
      k = ((FH * U) / BODY / z) * big,
      UP = s.up || 0,
      x = pos.x + P.p[0],
      y = pos.y + P.p[1] - (HOLD ? Math.min(hopAt(h.id, t) * U, Math.max(0, P.top)) : hopAt(h.id, t) * U) - UP,
      al = (t < 0.74 ? cl((t - 0.07) / 0.06, 0, 1) : t > 9.8 ? cl((9.93 - t) / 0.13, 0, 1) : 1) * P.al,
      halo = HT[h.id + 'halo'],
      ghost = HT[h.id + 'ghost'];
    if (al <= 0.01) return true;
    const put = (key, px, py, a, tn, ex) => {
      const q = A[key],
        sc = tn ? 3 * z : 1;
      c.save();
      c.globalAlpha = a;
      c.translate(px, py);
      c.scale(P.fc * k * (ex || 1), k * (ex || 1));
      c.rotate(P.tl);
      c.drawImage(tn || im, q[0] / sc, q[1] / sc, q[2] / sc, q[3] / sc, -q[4], -q[5] + 232 * z, q[2], q[3]);
      c.restore();
    };
    wash(c, x, y, 80 * U * big, 94 * U * big, '244,236,214', (P.k[0] === 'T' ? 0.35 : 0.5) * al);
    if (!v.low) {
      P.gh.forEach((g, j) => put(P.k, pos.x + g[0], pos.y + g[1] - UP, (P.ga == null ? 1 : P.ga) * (0.34 - 0.08 * j), ghost));
      if (t > 8.84 && t < 9.2) {
        const e = (t - 8.84) / 0.36;
        put(P.k, x, y, 0.3 * (1 - e), ghost, 1 + 0.35 * e);
      }
      for (const [dx, dy] of [
        [2.6, 0],
        [-2.6, 0],
        [0, 2.6],
        [0, -2.6]
      ])
        put(P.k, x + dx * U, y + dy * U, 0.6 * al, halo);
    }
    put(P.k, x, y, al);
    s.at = [x, y, big]; // 시험용: 그린 자리
    return true;
  }
  return { layer, body };
};
// 새 그림 자리표(v54 수룡 보주·뇌룡 창): tools_B/pack_hero54.py 가 만든 값 [x, y, 폭, 높이, 골반 x, 발 y]
window.HERO53.cells = {
  'water': {
    'z': 1.5,
    'T1': [710, 2160, 403, 370, 242.4, 366.7],
    'T2': [1115, 2160, 412, 327, 250.9, 323.7],
    'T3': [378, 2160, 330, 424, 208.8, 422.0],
    'T4': [0, 714, 360, 491, 220.5, 488.9],
    'T5': [1947, 0, 346, 493, 221.4, 491.1],
    'A1': [1261, 1687, 291, 469, 200.6, 466.5],
    'A2': [514, 1687, 418, 470, 274.8, 468.0],
    'A3': [0, 1687, 512, 471, 233.7, 468.8],
    'A4': [1796, 714, 504, 478, 239.6, 475.5],
    'A5': [0, 1207, 374, 478, 227.9, 475.5],
    'A6': [376, 1207, 346, 478, 226.4, 476.2],
    'B1': [1044, 1207, 316, 475, 208.0, 473.8],
    'B2': [724, 1207, 318, 477, 205.1, 475.5],
    'B3': [1160, 0, 334, 505, 207.0, 503.8],
    'B4': [834, 0, 324, 506, 205.8, 503.8],
    'B5': [1362, 1207, 322, 475, 214.5, 473.0],
    'B6': [1686, 1207, 313, 475, 207.3, 473.8],
    'C1': [1938, 1687, 350, 462, 260.7, 459.8],
    'C2': [0, 2160, 376, 460, 217.5, 458.2],
    'C3': [2001, 1207, 381, 474, 212.4, 471.8],
    'C4': [714, 714, 381, 479, 221.9, 477.8],
    'I1': [1097, 714, 348, 479, 215.2, 477.8],
    'I2': [1447, 714, 347, 479, 211.0, 477.0],
    'F1': [934, 1687, 325, 470, 226.9, 467.4],
    'F2': [362, 714, 350, 487, 245.4, 482.8],
    'F3': [1554, 1687, 382, 469, 209.0, 465.8],
    'F4': [1496, 0, 449, 501, 268.9, 497.3],
    'F5': [482, 0, 350, 512, 220.8, 510.3],
    'K': [0, 0, 480, 712, 0, 0]
  },
  'elec': {
    'z': 1.5,
    'T1': [1480, 1205, 350, 435, 187.6, 410.1],
    'T2': [1900, 2072, 376, 336, 212.0, 333.7],
    'T3': [1148, 1205, 330, 442, 189.0, 439.5],
    'T4': [1109, 712, 383, 482, 227.5, 480.0],
    'T5': [757, 712, 350, 484, 201.8, 481.4],
    'A1': [609, 2072, 408, 354, 197.4, 351.1],
    'A2': [1914, 1681, 467, 372, 252.6, 369.6],
    'A3': [0, 2072, 607, 372, 280.4, 369.6],
    'A4': [1332, 1681, 580, 375, 267.0, 373.0],
    'A5': [871, 1681, 459, 380, 231.2, 377.2],
    'A6': [1019, 2072, 417, 354, 206.9, 352.8],
    'B1': [1438, 2072, 460, 341, 191.8, 338.2],
    'B2': [0, 1681, 423, 389, 213.5, 386.1],
    'B3': [479, 1205, 397, 472, 186.8, 470.3],
    'B4': [848, 0, 392, 517, 173.6, 514.8],
    'B5': [1832, 1205, 419, 427, 211.1, 424.0],
    'B6': [425, 1681, 444, 385, 207.2, 382.8],
    'C1': [1494, 712, 360, 478, 206.2, 476.2],
    'C2': [1856, 712, 499, 475, 211.7, 473.0],
    'C3': [0, 1205, 477, 474, 200.8, 472.2],
    'C4': [0, 712, 438, 491, 225.5, 488.9],
    'I1': [1499, 0, 360, 495, 209.7, 492.9],
    'I2': [1861, 0, 377, 495, 223.2, 492.9],
    'F1': [482, 0, 364, 535, 195.1, 532.7],
    'F2': [1242, 0, 255, 496, 172.7, 471.1],
    'F3': [878, 1205, 268, 449, 162.5, 424.9],
    'F4': [2253, 1205, 295, 399, 213.7, 377.1],
    'F5': [440, 712, 315, 491, 190.1, 488.2],
    'K': [0, 0, 480, 710, 0, 0]
  }
};
