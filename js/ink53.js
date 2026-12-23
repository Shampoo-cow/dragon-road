'use strict';
// v54 B: 2부 기술 그림을 붓 획으로(B1) · 청룡을 별자리로(B2). 그리기만 한다 — 판정·수치·게임 난수(Math.random)·효과 풀은 쓰지 않음 → 같은 씨앗 결과 그대로.
// 부르는 쪽: skycard.js(카드·비기) · ultfx.js(필살) · hidden.js(포효 낙성) · game.js(숨결·천뢰·색·아이콘) · shoot.js(보스전 탄) · hero53.js(화신)
// ?blue54 = 청룡 v54 별자리(v56 은 star54.js 가 바꿔 끼움)
window.INK53 = (() => {
  const Q = new URLSearchParams(location.search),
    U = window.UltFX,
    X = U && U.kit,
    TAU = Math.PI * 2;
  if (!X) return { text() {} };
  const { cl, ease, hs, wash, brush } = X,
    NAVY = '30,62,118',
    DEEP = '20,38,78',
    GOLD = '226,176,66',
    PALE = '255,243,200',
    INK = '30,25,22';
  let LOW = false;
  const low = (v) => {
    LOW = !!v;
    X.low(LOW);
  };

  // ── 붓 획: 필살 공통 그림의 붓 획(C2_1~3)을 곡선 따라 잘게 나눠 휘어 입힘 → 갈필·끝 갈라짐이 진짜 붓 자국. 색마다 작은 그림으로 한 번만 만들어 둠
  // w = 획 굵기(세계 단위) · col = rgba · o = { k 획 그림 1~3, head 머리가 뾰족해지는 길이 0~1, end 끝 굵기 }
  const CUT = { C2_1: [0.31, 0.4], C2_2: [0.2, 0.6], C2_3: [0.14, 0.72] };
  function warp(c, im, sx, sy, sw, sh, pts, w, a, o) {
    const n = pts.length - 1;
    if (n < 2 || a <= 0.004 || w <= 0) return;
    const head = o.head == null ? 0.16 : o.head,
      end = o.end == null ? 0.9 : o.end,
      g = c.globalAlpha,
      A = [];
    for (let i = 0; i <= n; i++) {
      const u = Math.max(0, i - 1),
        z = Math.min(n, i + 1);
      A.push(Math.atan2(pts[z][1] - pts[u][1], pts[z][0] - pts[u][0]));
    }
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n,
        x = pts[i][0],
        y = pts[i][1],
        dx = pts[i + 1][0] - x,
        dy = pts[i + 1][1] - y,
        l = Math.hypot(dx, dy);
      if (l < 0.01) continue;
      const t = Math.abs(Math.atan2(Math.sin(A[i + 1] - A[i]), Math.cos(A[i + 1] - A[i]))),
        h = w * (u < head ? 0.35 + 0.65 * Math.sqrt(u / head) : 1 - (1 - end) * u),
        k = (l + t * h * 0.5 + l * 0.02) / l;
      c.save();
      c.globalAlpha = g * Math.min(1, a) * (u < head * 0.6 ? 0.35 + (0.65 * u) / (head * 0.6) : 1);
      c.transform(dx / l, dy / l, -dy / l, dx / l, x, y);
      c.drawImage(im, sx + (sw * i) / n, sy, sw / n, sh, 0, -h / 2, l * k, h);
      c.restore();
    }
  }
  // 반투명하게 얹을 획: 조각이 겹친 자리가 진해지지 않게 빈 판에 다 그린 뒤 한 번에 얹음. pts·w = 차지하는 자리를 재는 데 씀
  const PAD = [[], []];
  let padN = 0,
    INP = 0;
  function grp(c, pts, w, a, fn) {
    if (a <= 0.004) return;
    if (INP || a > 0.95) {
      fn(c);
      return;
    }
    const T = c.getTransform(),
      m = Math.hypot(T.a, T.b),
      W = c.canvas.width,
      H = c.canvas.height;
    let x0 = 1e9,
      y0 = 1e9,
      x1 = -1e9,
      y1 = -1e9;
    for (const p of pts) {
      const x = T.a * p[0] + T.c * p[1] + T.e,
        y = T.b * p[0] + T.d * p[1] + T.f;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
    const q = w * m * 0.75 + 2;
    x0 = Math.max(0, x0 - q);
    y0 = Math.max(0, y0 - q);
    x1 = Math.min(W, x1 + q);
    y1 = Math.min(H, y1 + q);
    const bw = x1 - x0,
      bh = y1 - y0;
    if (bw < 2 || bh < 2) return;
    const big = Math.max(bw, bh) > 620 ? 1 : 0,
      N = big ? 1024 : 512,
      k = Math.min(1, N / Math.max(bw, bh)),
      L = PAD[big],
      i = padN++ % 4;
    let cv = L[i];
    if (!cv) {
      cv = L[i] = document.createElement('canvas');
      cv.width = cv.height = N;
      cv._x = cv.getContext('2d');
    }
    const x = cv._x;
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.clearRect(0, 0, N, N);
    x.setTransform(T.a * k, T.b * k, T.c * k, T.d * k, (T.e - x0) * k, (T.f - y0) * k);
    INP = 1;
    try {
      fn(x);
    } finally {
      INP = 0;
    }
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalAlpha *= Math.min(1, a);
    c.drawImage(cv, 0, 0, bw * k, bh * k, x0, y0, bw, bh);
    c.restore();
  }
  function bristle(c, pts, w, col, seed, o) {
    o = o || {};
    const m = /rgba?\((\d+),(\d+),(\d+)(?:,([\d.]+))?/.exec(col),
      a = m[4] == null ? 1 : +m[4];
    if (pts.length < 3 || a <= 0.004) return;
    const im = U.tintOf && U.tintOf('C2_' + (o.k || 1 + (Math.abs(seed | 0) % 3)), `${m[1]},${m[2]},${m[3]}`);
    if (!im) {
      brush(c, pts, w, col, seed, { head: 0.1, tail: 0.4, dry: true });
      return;
    }
    const q = CUT['C2_' + (o.k || 1 + (Math.abs(seed | 0) % 3))];
    grp(c, pts, w, a, (x) => warp(x, im, im.width * 0.03, im.height * q[0], im.width * 0.96, im.height * q[1], pts, w, 1, o));
  }
  const arcW = (x, y, r, a0, a1, n, amp, fq, ph) => {
    const p = [];
    for (let i = 0; i <= n; i++) {
      const a = a0 + ((a1 - a0) * i) / n,
        q = r + amp * (Math.sin(a * fq + ph) + 0.5 * Math.sin(a * fq * 2.3 - ph * 1.6));
      p.push([x + Math.cos(a) * q, y + Math.sin(a) * q]);
    }
    return p;
  }; // 굽이치는 호
  const curve = (x0, y0, x1, y1, bow, n, wob, seed) => {
    const p = [],
      dx = x1 - x0,
      dy = y1 - y0;
    for (let i = 0; i <= n; i++) {
      const u = i / n,
        b = 4 * u * (1 - u) * bow + (wob ? (hs(seed, i) - 0.5) * wob * Math.min(1, u * 6, (1 - u) * 6) : 0);
      p.push([x0 + dx * u - dy * b, y0 + dy * u + dx * b]);
    }
    return p;
  }; // bow = 길이에 견준 휨
  const cut = (p, q) => (q >= 1 ? p : p.slice(0, Math.max(3, Math.ceil(p.length * q))));

  // ── 미리 구운 그림: 금빛 별점 · 쪽빛 번짐 · 별빛 탄
  const SPR = {};
  function bake(k, w, h, fn) {
    if (SPR[k]) return SPR[k];
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    fn(c.getContext('2d'));
    return (SPR[k] = c);
  }
  function starDot(x, cx, cy, r, sd, halo) {
    if (halo) {
      wash(x, cx, cy, r * 2.5, r * 2.3, DEEP, 0.75);
      wash(x, cx + r * 0.3, cy - r * 0.2, r * 1.5, r * 1.6, NAVY, 0.7);
    }
    for (const [rgb, m] of [
      [DEEP, 1.3],
      [GOLD, 1],
      [PALE, 0.5]
    ]) {
      x.fillStyle = `rgb(${rgb})`;
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2 + 0.16 * (hs(sd, i) - 0.5),
          L = r * (1.75 + 0.6 * hs(sd, i + 5)) * (m > 1 ? 1.08 : m),
          b = r * 0.34 * m,
          ca = Math.cos(a),
          sa = Math.sin(a);
        x.beginPath();
        x.moveTo(cx + ca * L, cy + sa * L);
        x.quadraticCurveTo(cx + ca * r * 0.4 - sa * b, cy + sa * r * 0.4 + ca * b, cx - sa * b * 1.5, cy + ca * b * 1.5);
        x.lineTo(cx + sa * b * 1.5, cy - ca * b * 1.5);
        x.quadraticCurveTo(cx + ca * r * 0.4 + sa * b, cy + sa * r * 0.4 - ca * b, cx + ca * L, cy + sa * L);
        x.fill();
      }
      x.beginPath();
      for (let i = 0; i <= 11; i++) {
        const a = (i / 11) * TAU,
          q = r * 0.6 * m * (0.88 + 0.24 * hs(sd + 3, i % 11));
        x.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q);
      }
      x.fill();
    }
  }
  const starS = (i) => bake('st' + i, 128, 128, (x) => starDot(x, 64, 64, 25, 5 + i * 7, true));
  const nebS = (i) =>
    bake('nb' + i, 256, 256, (x) => {
      for (let j = 0; j < 15; j++) {
        const a = hs(i + 3, j) * TAU,
          d = 62 * Math.sqrt(hs(i + 4, j)),
          r = 34 + 30 * hs(i + 5, j);
        wash(x, 128 + Math.cos(a) * d, 128 + Math.sin(a) * d, r, r * 0.9, j % 3 ? NAVY : DEEP, 0.34);
      }
      for (let j = 0; j < 22; j++) {
        const a = hs(i + 6, j) * TAU,
          d = 70 + 46 * hs(i + 7, j),
          r = 1.5 + 4.5 * Math.pow(hs(i + 8, j), 2);
        x.fillStyle = `rgba(${NAVY},${0.3 + 0.4 * hs(i + 9, j)})`;
        x.beginPath();
        x.ellipse(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, r, r * 0.8, a, 0, TAU);
        x.fill();
      }
      for (let j = 0; j < 12; j++) {
        const a = hs(i + 10, j) * TAU,
          d = 82 * Math.sqrt(hs(i + 12, j));
        x.fillStyle = `rgba(${GOLD},0.9)`;
        x.beginPath();
        x.arc(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, 1 + 1.3 * hs(i + 13, j), 0, TAU);
        x.fill();
      }
    });
  const RDY = () => (U.tintOf && U.tintOf('C2_1', NAVY) ? (window.PH67.wait.size ? 'p' : 'r') : '');
  const shotS = (i) =>
    bake('sh' + i + RDY(), 192, 192, (x) => {
      const p = curve(146, 96, 18, 96 + (i ? 9 : -9), i ? 0.07 : -0.07, 16, 0.03, i + 2);
      wash(x, 140, 96, 40, 32, NAVY, 0.6);
      bristle(x, p, 64, `rgba(${NAVY},1)`, 21 + i, { k: 3, end: 0.6 });
      bristle(x, p.slice(0, 13), 34, `rgba(${DEEP},1)`, 24 + i, { k: 1 });
      for (let j = 0; j < 4; j++) {
        x.fillStyle = `rgb(${GOLD})`;
        x.beginPath();
        x.arc(112 - j * 23, 96 + (hs(i, j + 4) - 0.5) * 26, 3.4 - j * 0.5, 0, TAU);
        x.fill();
      }
      starDot(x, 148, 96, 19, 9 + i, false);
    });
  function spr(c, im, x, y, w, h, a, rot) {
    if (a <= 0.004 || w <= 0) return;
    const o = c.globalAlpha;
    c.globalAlpha = Math.min(1, a);
    if (rot) {
      c.save();
      c.translate(x, y);
      c.rotate(rot);
      c.drawImage(im, -w / 2, -h / 2, w, h);
      c.restore();
    } else c.drawImage(im, x - w / 2, y - h / 2, w, h);
    c.globalAlpha = o;
  }
  const star = (c, x, y, sz, a, i) => spr(c, starS((i || 0) % 3), x, y, sz, sz, a);
  const neb = (c, x, y, w, h, a, i, rot) => spr(c, nebS((i || 0) % 3), x, y, w, h, a, rot);
  const bolt = (c, a, b, i, wd, al, glow) =>
    U.ready('elec') && U.tool.zap(c, ['E2_2', 'E2_3', 'E2_1'][i % 3], a[0], a[1], b[0], b[1], al, wd, i % 2 > 0, glow);
  const thread = (c, x0, y0, x1, y1, w, a, sd, q) => {
    if (a <= 0.01) return;
    const p = cut(curve(x0, y0, x1, y1, (hs(sd, 1) - 0.5) * 0.26, 12), q == null ? 1 : q),
      o = { head: 0.1, tail: 0.15 };
    brush(c, p, w * 2.5, `rgba(${DEEP},${(0.62 * a).toFixed(3)})`, sd, o);
    brush(c, p, w, `rgba(${GOLD},${a.toFixed(3)})`, sd + 2, o);
  }; // 별을 잇는 가는 금선(살짝 휨)

  // ================= B2 청룡 =================
  // 별빛 탄: x,y = 별 머리. sz 는 옛 탄 그림 크기 그대로
  function shot(c, x, y, sz, a, al, i) {
    const o = c.globalAlpha;
    c.save();
    c.globalAlpha = o * al;
    c.translate(x, y);
    c.rotate(a);
    c.drawImage(shotS(i & 1), -sz * 0.77, -sz / 2, sz, sz);
    c.restore();
  }
  // 별똥: 굽은 쪽빛 꼬리를 그으며 (x, y) 에 떨어짐. k = 0~1
  const TAIL = (i) =>
    bake('tail' + i + RDY(), 320, 512, (x) => {
      const p = curve(160, 500, 40 + 60 * hs(i, 3), 12, 0.1 + 0.1 * hs(i, 4), 30);
      bristle(x, p, 74, `rgb(${NAVY})`, i, { k: i & 1 ? 3 : 1, head: 0.03, end: 0.4 });
      brush(x, p, 9, `rgb(${GOLD})`, i + 3, { head: 0.03, tail: 0.85 });
    });
  function fall(c, x, y, h, w, k, al, sd) {
    const a = al * (1 - k * k),
      z = w * (1 + 0.35 * ease(k)),
      n = Math.abs((sd * 7) | 0),
      sx = (w / 46) * (hs(sd, 2) < 0.5 ? -1 : 1),
      sy = h / 488;
    neb(c, x, y, z * 2.3, z * 1.9, 0.75 * a, n, hs(sd, 4) * 6);
    if (a > 0.004) {
      c.save();
      c.globalAlpha *= Math.min(1, 0.92 * a);
      c.translate(x, y);
      c.scale(Math.sign(sx) * Math.max(Math.abs(sx), sy * 0.7), sy);
      c.drawImage(TAIL(n % 4), -160, -500);
      c.restore();
    }
    star(c, x, y, z * 1.5, al * Math.min(1, (1 - k) * 2.2), n);
    if (!LOW)
      for (let j = 0; j < 4; j++) {
        const an = hs(sd, 10 + j) * TAU,
          d = w * (0.5 + 1.1 * ease(k));
        star(c, x + Math.cos(an) * d, y + Math.sin(an) * d * 0.8, w * 0.42, a, j);
      }
  }
  // 별무리 포효: 쪽빛 번짐이 부채꼴로 퍼지고 바깥 고리(= 판정 반지름)에 별이 흩어져 이어짐
  function roar(c, f, k, S, E, t) {
    const r = f.R * k,
      al = Math.min(1, (1 - k * k * k) * 1.3) * Math.max(0.75, E),
      a0 = f.a - f.cone,
      w = f.cone * 2;
    if (r < 20 || al < 0.02) return true;
    const sd = (((f.x * 0.13 + f.a * 7) | 0) % 50) + 50;
    c.save();
    for (let i = 0, n = LOW ? 4 : 7; i < n; i++) {
      const a = a0 + ((i + 0.5) / n) * w,
        z = r * Math.min(1.1, (w / n) * 1.6 + 0.16);
      neb(c, f.x + Math.cos(a) * r * 0.78, f.y + Math.sin(a) * r * 0.78, z, z, 0.55 * al, i, a + i);
    }
    for (const [rk, wk, ak] of LOW
      ? [[1, 1, 1]]
      : [
          [1, 1, 0.9],
          [0.8, 0.6, 0.55],
          [0.6, 0.4, 0.35]
        ])
      bristle(
        c,
        arcW(f.x, f.y, r * (rk - 0.05), a0 + 0.02, a0 + w - 0.02, 38, r * 0.018, 5, sd + rk * 9),
        Math.max(16 * S, r * 0.1) * wk,
        `rgba(${rk === 1 ? NAVY : DEEP},${(ak * al).toFixed(3)})`,
        sd + rk * 10,
        { nb: 7, split: 0.2, dry: 0.5, flat: 0.7 }
      );
    const n = LOW ? 6 : 11,
      P = [];
    for (let i = 0; i < n; i++) {
      const a = a0 + ((i + 0.25 + 0.5 * hs(sd, i)) / n) * w,
        q = r * (0.97 - 0.2 * hs(sd, i + 20) * (i & 1));
      P.push([f.x + Math.cos(a) * q, f.y + Math.sin(a) * q]);
    }
    for (let i = 1; i < n; i++)
      if (hs(sd, i + 40) < 0.72) thread(c, P[i - 1][0], P[i - 1][1], P[i][0], P[i][1], Math.max(3 * S, r * 0.007), 0.9 * al, sd + i);
    P.forEach((p, i) =>
      star(c, p[0], p[1], Math.max(40 * S, r * 0.14) * (0.7 + 0.6 * hs(sd, i + 60)) * (1 + 0.1 * Math.sin(t * 9 + i)), al, i)
    );
    c.restore();
    return true;
  }
  // 필살 동방칠수: 광선 자리에 쪽빛 밤하늘이 번지고, 일곱 별이 차례로 찍히며 금선이 잇는다
  const LV = {},
    MATE = [
      [[-1, 0.4]],
      [
        [0.8, -0.7],
        [1.2, 0.3]
      ],
      [
        [-0.8, -0.6],
        [-0.9, 0.5]
      ],
      [
        [0.9, -0.5],
        [1, 0.4]
      ],
      [
        [-0.9, -0.3],
        [0.8, 0.5]
      ],
      [
        [0.7, 0.7],
        [1.2, 0.1],
        [1.5, -0.6]
      ],
      [
        [-0.8, 0.6],
        [0.8, 0.7]
      ]
    ]; // 각·항·저·방·심·미·기: 큰 별 하나와 딸린 작은 별
  const reach = (v, x, y, a, L) => {
    const ca = Math.cos(a),
      sa = Math.sin(a),
      tx = ca > 0.001 ? (v.x0 + v.w - x) / ca : ca < -0.001 ? (v.x0 - x) / ca : 1e9,
      ty = sa > 0.001 ? (v.y0 + v.h - y) / sa : sa < -0.001 ? (v.y0 - y) / sa : 1e9;
    return Math.min(L, Math.max(120 * v.u, Math.min(tx, ty)));
  };
  function starsAt(v, s, Wd) {
    const R = reach(v, s.bx, s.by, s.a, s.len || v.h),
      L = (LV[v.mode] = s.t < 0.05 || !LV[v.mode] ? R : LV[v.mode] + (R - LV[v.mode]) * 0.1),
      ca = Math.cos(s.a),
      sa = Math.sin(s.a),
      P = [];
    for (let i = 0; i < 7; i++) {
      const d = L * (0.17 + 0.122 * i),
        o = Wd * 0.36 * Math.sin(i * 1.35 + 0.5);
      P.push([s.bx + ca * d - sa * o, s.by + sa * d + ca * o]);
    }
    return P;
  }
  function beam(c, v, s, UU, f, layer) {
    const k = s.t,
      L = s.len || v.h,
      Wd = Math.max((s.w || 0) * 1.5, 46 * UU),
      far = Math.min(L, (v.w + v.h) * 1.1),
      front = far * ease(k / 0.22),
      t = v.now;
    low(v.low);
    if (layer === 'main') {
      c.save();
      c.translate(s.bx, s.by);
      c.rotate(s.a);
      const H = Wd * 1.75,
        st = H * 0.4,
        dk = 0.72 + 0.28 * cl((k - 0.9) / 0.3, 0, 1); // 일곱 별이 다 이어지면 밤이 한 번 더 짙어짐
      for (let i = 0; i * st < front; i++) {
        const x = (i + 0.35) * st,
          g = cl((front - x) / st, 0, 1),
          m = Math.min(1, 0.45 + i * 0.28);
        neb(
          c,
          x,
          Math.sin(i * 0.9 - t * 1.3) * Wd * 0.16 * Math.min(1, i * 0.4),
          H * m,
          H * m * (0.95 + 0.1 * Math.sin(i + t)),
          0.8 * f * g * dk,
          i,
          i * 1.9 + t * 0.12
        );
      }
      const n = LOW ? 16 : 34;
      for (let j = 0, m = LOW ? 1 : 3; j < m; j++) {
        const p = [],
          ph = j * 2.2 - t * (1.3 + 0.3 * j);
        for (let i = 0; i <= n; i++) {
          const u = i / n,
            x = front * (0.03 + 0.95 * u);
          p.push([x, Wd * Math.min(1, u * 5) * (0.34 * Math.sin(x / (Wd * 0.95) + ph) + 0.13 * Math.sin(x / (Wd * 0.42) - ph * 1.7))]);
        }
        bristle(c, p, Wd * (0.3 - 0.06 * j), `rgba(${j === 1 ? NAVY : DEEP},${(0.5 * f).toFixed(3)})`, j, {
          k: j === 1 ? 2 : 3,
          head: 0.2
        });
      }
      c.restore();
      if (s.D && k > 0.08 && k < 1.5) {
        const q = (k - 0.08) / 1.42,
          sil = X.silOf(s.D),
          Hs = Math.max(v.w, v.h) * 0.9,
          Ws = (Hs * sil.width) / sil.height,
          d = -Hs * 0.35 + q * (L + Hs * 0.5);
        c.save();
        c.globalAlpha = 0.3 * Math.sin(Math.PI * q) * f;
        c.translate(s.bx + Math.cos(s.a) * d, s.by + Math.sin(s.a) * d);
        c.rotate(s.a + Math.PI / 2);
        c.drawImage(sil, -Ws / 2, -Hs * 0.4, Ws, Hs);
        c.restore();
      }
      return;
    }
    const P = starsAt(v, s, Wd),
      z = Math.max(58 * UU, Wd * 0.62);
    KEEP[v.mode] = P;
    const T = (i) => 0.1 + i * 0.12;
    for (let i = 1; i < 7; i++)
      thread(
        c,
        P[i - 1][0],
        P[i - 1][1],
        P[i][0],
        P[i][1],
        3.4 * UU,
        f * cl((k - T(i)) / 0.04, 0, 1),
        i + 61,
        cl((k - T(i) + 0.02) / 0.1, 0, 1)
      );
    const fl = k > 0.86 && k < 1.2 ? Math.sin((Math.PI * (k - 0.86)) / 0.34) : 0; // 다 이어진 순간 한 번 밝아짐
    for (let i = 0; i < 7; i++) {
      const q = cl((k - T(i)) / 0.12, 0, 1);
      if (q <= 0) continue;
      const m = z * (1 + 0.8 * (1 - ease(q)) + 0.35 * fl + 0.05 * Math.sin(t * 5 + i)),
        a = s.a;
      if (!LOW)
        for (const [mx, my] of MATE[i]) {
          const dx = (Math.cos(a) * mx - Math.sin(a) * my) * z * 0.55,
            dy = (Math.sin(a) * mx + Math.cos(a) * my) * z * 0.55;
          thread(c, P[i][0], P[i][1], P[i][0] + dx, P[i][1] + dy, 1.6 * UU, 0.75 * f * q, i + 81);
          star(c, P[i][0] + dx, P[i][1] + dy, z * 0.42, f * q, i + 1);
        }
      star(c, P[i][0], P[i][1], m, f * q, i);
    }
    star(c, s.bx, s.by, 62 * UU, 0.9 * f, 1);
  }
  const KEEP = {};
  function beamAfter(c, v, S, ta, g, UU) {
    const P = KEEP[v.mode];
    if (!P) return;
    for (let i = 1; i < 7; i++) thread(c, P[i - 1][0], P[i - 1][1], P[i][0], P[i][1], 2.6 * UU, 0.8 * g * g, i + 61);
    P.forEach((p, i) => {
      neb(c, p[0], p[1], 110 * UU, 100 * UU, 0.5 * g, i);
      star(c, p[0], p[1] + ta * ta * 60 * UU * (0.5 + hs(i, 3)), 46 * UU * (0.6 + 0.4 * g), g, i);
    });
  } // 별자리가 남았다가 스러짐

  // ================= B1 일직선 → 붓 획 =================
  // 물결 띠: 부드럽게 굽이치는 획 여러 겹. hk = 남은 내구
  const WALL = (hf, th) =>
    bake('wall' + hf.toFixed(2) + th.toFixed(2) + RDY(), 768, 768, (x) => {
      const R = 250,
        w = R * th;
      for (const [dr, wd, rgb, k, m, i] of [
        [0, 1.9, '96,152,210', 3, 0, 0],
        [0.62, 0.8, '34,74,134', 1, 0.03, 1],
        [0.2, 0.5, '246,248,250', 1, 0.06, 2],
        [-0.6, 0.5, '34,74,134', 1, 0.12, 3]
      ]) {
        const a0 = -hf + m,
          a1 = hf - m,
          f = i & 1;
        x.globalAlpha = i ? 0.95 : 0.6;
        grp(
          x,
          [
            [0, 0],
            [768, 768]
          ],
          0,
          x.globalAlpha,
          (y) =>
            bristle(y, arcW(384, 384, R + w * dr, f ? a1 : a0, f ? a0 : a1, 44, w * 0.16, 5, i * 2), w * wd, `rgb(${rgb})`, i, {
              k,
              head: 0.1
            })
        );
        x.globalAlpha = 1;
      }
    });
  function wall(c, x, y, R, a0, a1, band, hk, flash, up, t) {
    const im = WALL((a1 - a0) / 2, cl(Math.round((band / R) * 20) / 20, 0.05, 0.4)),
      z = R / 250;
    for (const [o, a] of [
      [Math.sin(t * 1.7) * 0.035, 0.85],
      [Math.sin(t * 1.7 + 2.4) * 0.05, 0.4 + 0.4 * flash]
    ]) {
      c.save();
      c.globalAlpha *= cl(a * hk * up, 0, 1);
      c.translate(x, y);
      c.rotate((a0 + a1) / 2 + o);
      c.scale(z * (1 + o * 0.3), z * (1 + o * 0.3));
      c.drawImage(im, -384, -384);
      c.restore();
    }
  }
  function wallWait(c, x, y, R, a, half, q, band, E) {
    if (q > 0.04)
      bristle(
        c,
        arcW(x, y, R, a - half * q, a + half * q, 16, band * 0.2, 5, q * 6),
        band * (0.3 + 0.4 * q),
        `rgba(60,110,170,${(0.34 * E).toFixed(3)})`,
        43,
        { nb: 5, split: 0.3, dry: 0.8, flat: 0.3 }
      );
  } // 다시 차오르는 동안: 가운데부터 번져 나가는 옅은 획
  function surge(c, x, y, r, a, half, band, al) {
    bristle(
      c,
      arcW(x, y, r, a - half, a + half, 18, band * 0.3, 5, r * 0.01),
      band * 2.1,
      `rgba(70,128,200,${(0.42 * al).toFixed(3)})`,
      47,
      { nb: 8, split: 0.2, dry: 0.5, flat: 0.5 }
    );
    bristle(
      c,
      arcW(x, y, r + band * 0.9, a + half, a - half, 18, band * 0.3, 6, 2 + r * 0.01),
      band * 0.5,
      `rgba(30,66,124,${(0.7 * al).toFixed(3)})`,
      48,
      { nb: 5, split: 0.3, dry: 0.5 }
    );
  }
  // 불 고리: 불덩이마다 끌고 가는 짧은 붓 꼬리 / 파동: 세 토막으로 끊긴 거친 호
  const EMB = () =>
    bake('emb' + RDY(), 512, 512, (x) =>
      bristle(x, arcW(256, 256, 200, 0, -1.0, 24, 5, 6, 1), 58, 'rgb(176,52,24)', 0, { k: 3, head: 0.05 })
    );
  const emberTail = (c, x, y, R, a, w, al) => {
    const z = R / 200;
    c.save();
    c.globalAlpha *= cl(0.42 * al, 0, 1);
    c.translate(x, y);
    c.rotate(a);
    c.scale(z, z);
    c.drawImage(EMB(), -256, -256);
    c.restore();
  };
  function firePulse(c, x, y, r, w, al, sd) {
    const m = r + w * 2;
    grp(
      c,
      [
        [x - m, y - m],
        [x + m, y + m]
      ],
      0,
      0.6 * al,
      (q) => {
        for (let i = 0; i < 3; i++) {
          const a = sd + (i * TAU) / 3 + 0.5 * hs(i, 4);
          bristle(q, arcW(x, y, r, a, a + 1.5 + 0.4 * hs(i, 5), 18, r * 0.02, 7, sd + i), w * (1.5 + 0.8 * hs(i, 6)), 'rgb(190,58,26)', i, {
            head: 0.3
          });
        }
      }
    );
  }
  const BOOM = (i) =>
    bake('boom' + i + RDY(), 256, 256, (x) => {
      for (let j = 0; j < 4; j++) {
        const a = i * 2 + (j * TAU) / 4 + 0.6 * hs(j, 8 + i);
        bristle(
          x,
          arcW(128, 128, 100, a, a + 0.9 + 0.5 * hs(j, 9 + i), 14, 6, 5, i + j),
          24 * (0.8 + 0.6 * hs(j, 7)),
          j & 1 ? 'rgb(60,30,20)' : 'rgb(204,62,24)',
          i + j,
          { k: j & 1 ? 1 : 3, head: 0.3 }
        );
      }
    });
  function boom(c, x, y, r, al, S, sd) {
    wash(c, x, y, r * 1.12, r * 1.05, '236,120,44', 0.5 * al);
    wash(c, x, y, r * 0.6, r * 0.6, '255,204,110', 0.45 * al);
    spr(c, BOOM(Math.abs((sd * 3) | 0) % 2), x, y, r * 2.32, r * 2.32, 0.85 * al, sd);
  } // 터짐: 불빛 번짐 + 흩어진 붓 토막(바깥이 판정 반지름)
  // 뇌창: 가운데 길은 곧게(판정), 줄기는 흔들리고 끝이 번짐. gold = 공명의 가는 가지
  function lance(c, q, S, E) {
    const k = 1 - q.t / q.d,
      al = (1 - k * k) * E,
      sd = (q.seed | 0) + 70,
      g = q.gold,
      wd = (g ? 84 : 170) * S,
      m = Math.max(2, Math.round(q.l / ((g ? 300 : 400) * S))),
      ca = Math.cos(q.a),
      sa = Math.sin(q.a),
      P = [],
      K = g ? ['E2_2', 'E2_3'] : ['E1_1', 'E1_2'];
    if (!U.ready('elec')) return;
    for (let i = 0; i <= m; i++) {
      const u = i / m,
        o = i && i < m ? (i & 1 ? 1 : -1) * (g ? 16 : 22) * S * (0.5 + 0.8 * hs(sd, i)) : 0;
      P.push([q.x + ca * q.l * u - sa * o, q.y + sa * q.l * u + ca * o]);
    }
    for (let i = 0; i < m; i++) {
      const a = P[i],
        b = P[i + 1],
        w = wd * (1 - (0.16 * i) / m);
      if (!g) wash(c, b[0], b[1], 110 * S, 84 * S, '226,176,60', 0.3 * al);
      if (!LOW) wash(c, a[0], a[1], w * 0.4, w * 0.34, INK, 0.4 * al);
      U.tool.zap(c, K[(i + sd) % 2], a[0], a[1], b[0] + ca * 14 * S, b[1] + sa * 14 * S, al, w, (i + sd) % 3 === 0, !g);
    }
    const e = P[m];
    wash(c, e[0], e[1], wd * 0.7, wd * 0.6, INK, 0.45 * al);
    if (!g) U.art(c, 'E3_2', e[0], e[1], wd * 1.5, wd * 1.5, 0.9 * al, sd);
  }
  // 바람길: 벽이 지나간 폭 안에 나란히 흐르는 바람결
  const TRAIL = () =>
    bake('trail' + RDY(), 512, 512, (x) => {
      for (let i = 0; i < 8; i++) {
        const o = 256 + (((i + 0.5) / 8) * 2 - 1) * 226,
          L = 512 * (0.5 + 0.4 * hs(i, 3)),
          x0 = (505 - L) * hs(i, 4) + 4,
          p = [];
        for (let j = 0; j <= 22; j++) {
          const u = j / 22;
          p.push([x0 + L * u, o + Math.sin(u * 5 + i * 1.9) * 16]);
        }
        bristle(x, p, 22 + 22 * hs(i, 5), i % 3 ? 'rgb(112,178,150)' : 'rgb(58,112,90)', i, { k: 1 + (i % 2), head: 0.25 });
      }
    });
  function windTrail(c, x, y, a, hw, len, al, t, S) {
    if (len < 30 * S) return;
    c.save();
    c.translate(x, y);
    c.rotate(a);
    c.globalAlpha *= cl(0.4 * al, 0, 1);
    c.drawImage(TRAIL(), 0, -hw, len, hw * 2);
    c.restore();
  }
  // 풍룡 필살: 화면을 흐르다 끝이 말리는 바람결
  const WL = (i) =>
    bake('wl' + i + RDY(), 640, 256, (x) => {
      const p = [],
        dn = i ? 1 : -1,
        y0 = i ? 90 : 166;
      for (let j = 0; j <= 46; j++) {
        const u = j / 46;
        if (u < 0.6) p.push([14 + (480 * u) / 0.6, y0 + Math.sin(u * 7 + i) * 26]);
        else {
          const q = (u - 0.6) / 0.4,
            r = 64 - 38 * q,
            a = (-dn * Math.PI) / 2 + dn * q * 4.8,
            e = p[27];
          p.push([e[0] + 22 + Math.cos(a) * r, e[1] + dn * 64 + Math.sin(a) * r]);
        }
      }
      bristle(x, p, 46, 'rgb(40,92,70)', i, { k: 3, head: 0.35, end: 0.45 });
    });
  function windLines(c, v, UU, f, t) {
    for (let i = 0, n = v.low ? 3 : 6; i < n; i++) {
      const L = (230 + 100 * hs(i, 70)) * UU,
        x = v.x0 - 0.5 * v.w + ((t * 620 * UU + hs(i, 72) * v.w * 1.9) % (v.w * 1.9)),
        y = v.y0 + ((i + hs(i, 71)) / n) * v.h,
        N = window.INK58;
      if (N && N.ready('wind')) {
        N.windLine(c, i, x + L / 2, y, L, L * 0.4, 0.85 * f, -0.1);
        continue;
      } // v58: 먹 획 + 풀빛 심
      spr(c, WL(i & 1), x + L / 2, y, L, L * 0.4, 0.55 * f, -0.1);
    }
  }

  // ================= 글 · 아이콘 (청룡) =================
  function text() {
    const D = window.DATA,
      SD = window.SHOOT_DATA,
      rep = (s) =>
        s
          .replace('오색 음파 고리', '별무리 고리')
          .replace('오색 충격파', '별무리')
          .replace('포효 충격파', '포효')
          .replace('포효 음파', '포효')
          .replace(/오색 벼락이 한 줄기/, '큰 별 하나가')
          .replace('오색 벼락이 내리친다', '별똥이 떨어진다')
          .replace(/오색 벼락/g, '별똥')
          .replace(/벼락/g, '별똥')
          .replace('오색 숨', '별빛 숨');
    if (D) {
      const K = D.SKILLS,
        N = { br_blue: '별빛 숨', sb_a: '별무리 포효', sb_b: '별똥 강림' };
      for (const k in N)
        if (K[k]) {
          K[k].name = N[k];
          K[k].desc = K[k].desc.map(rep);
        }
      const Y = D.SKY;
      if (Y) {
        for (const o of [Y.breath, Y.BREATH, Y.br]) if (o && o.blue && o.blue.rainbow) o.blue.name = '별빛 숨';
        if (Y.ULT && Y.ULT.blue) Y.ULT.blue.name = '동방칠수';
      }
      const G = D.HIDDEN && D.HIDDEN.sky && D.HIDDEN.sky.bigi.blue;
      if (G) {
        G.name = '포효 낙성';
        G.desc = rep(G.desc);
      }
    }
    if (SD && SD.DRAGONS && SD.DRAGONS.blue) {
      SD.DRAGONS.blue.cardDesc = '번갈아 바뀌는 별빛 · 무난함';
      SD.DRAGONS.blue.desc =
        '별빛 탄이 2.5초마다 나는 모습을 바꿈 · 무엇이든 무난'; /* v54-C: 용 고르기 글(전: 다섯 기운 번갈아). 2.5초마다 탄이 바뀌는 동작은 그대로 */
      SD.DRAGONS.blue.sp = '동방칠수';
      SD.DRAGONS.blue.spDesc = '3초 동안 용 앞에 밤하늘이 번지고 일곱 별이 이어짐: 그 안의 적탄을 지우고 적을 크게 깎음. 용을 따라 움직임';
    }
  }
  // 아이콘 한 장 — ?blue54 는 구워 둔 assets/ink/icons9_v54.webp 를 씀(v56 아이콘은 tools/t340_star54_bake.py). 이 그리기는 다시 구울 때만(파일로 열면 내보내기가 막힘) (4×4칸 시트 모양, 앞 세 칸만 씀): 0 별빛 숨 · 1 별무리 포효 · 2 별똥 강림
  const iconSheet = () =>
    bake('icons' + RDY(), 384, 384, (x) => {
      for (let i = 0; i < 3; i++) {
        x.save();
        x.translate(i * 96, 0);
        x.beginPath();
        x.rect(0, 0, 96, 96);
        x.clip();
        x.drawImage(nebS(i), 2, 2, 92, 92);
        if (i === 0)
          for (const [a, o, z] of [
            [-0.6, 0, 56],
            [-0.6, 20, 40],
            [-0.6, -20, 40]
          ])
            shot(x, 62 - o * 0.5 + 6, 36 - o * 0.9 + 2, z, a, 1, o > 0 ? 1 : 0);
        else if (i === 1) {
          for (const [r, w] of [
            [60, 13],
            [42, 9]
          ])
            bristle(x, arcW(14, 82, r, -1.62, 0.05, 18, 1.5, 5, r), w, `rgba(${DEEP},0.95)`, r, { nb: 5, split: 0.2, dry: 0.4, flat: 0.6 });
          const P = [
            [18, 21],
            [42, 30],
            [62, 46],
            [73, 72]
          ];
          P.forEach((p, j) => {
            if (j) thread(x, P[j - 1][0], P[j - 1][1], p[0], p[1], 2.2, 1, j);
          });
          P.forEach((p, j) => star(x, p[0], p[1], 34 - j * 2, 1, j));
          star(x, 15, 81, 30, 1, 1);
        } else {
          fall(x, 38, 66, 58, 25, 0, 1, 6);
          star(x, 73, 76, 24, 1, 2);
        }
        x.restore();
      }
    });
  if (Q.has('blue54'))
    setTimeout(() => {
      for (let i = 0; i < 3; i++) {
        starS(i);
        nebS(i);
      }
      shotS(0);
      shotS(1);
    }, 0); // 첫 순간에 안 끊기게 미리 구움
  if (window.SHOOT_DATA) text();
  const PRE = {
      fire: () => {
        EMB();
        BOOM(0);
        BOOM(1);
      },
      wind: () => {
        TRAIL();
        WL(0);
        WL(1);
      },
      blue: () => {
        if (!Q.has('blue54')) return; // v56 부터는 구워 둔 그림(star54.js)
        for (let i = 0; i < 4; i++) TAIL(i);
        shotS(0);
        shotS(1);
      }
    },
    pre = (id) => {
      if (PRE[id]) setTimeout(PRE[id], 120);
    };
  return {
    pre,
    low,
    bristle,
    warp,
    grp,
    bake,
    spr,
    bolt,
    arcW,
    curve,
    cut,
    TAIL,
    star,
    neb,
    thread,
    shot,
    fall,
    roar,
    beam,
    beamAfter,
    wall,
    wallWait,
    surge,
    emberTail,
    firePulse,
    boom,
    lance,
    windTrail,
    windLines,
    text,
    iconSheet,
    NAVY,
    DEEP,
    GOLD,
    PALE,
    INK
  };
})();
