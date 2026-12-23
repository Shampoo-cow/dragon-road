'use strict';
// v74b: 풍룡 2부 기술을 "베는 칼바람"으로(그리기만 — 판정·난수·효과 목록은 안 건드림). 그림 파일 없이 붓 칼날을 코드로 그림.
//  칼날 한 획 = 굵은 먹 몸(끝 둘이 뾰족) + 먹 안쪽 앞날을 따라 가는 흰 날 + 가운데 옥빛 심. 잔상은 짧게 두 겹, 뒤에 가는 바람 줄.
//  부르는 쪽: ink57.js(숨결·보스 숨결·돌풍 벽·회오리) · ink58.js(화신 부채·바람 줄·베인 자국) · ultfx.js(필살) · hero53.js(화신 마무리·먹 안개) · skycard.js(벽에 베인 자국) · game.js(숨결에 베인 자국)
//  ?v73w = 풍룡 옛 그림 전부
window.WIND74 = (() => {
  const on = !/[?&]v73w(=|&|$)/.test(location.search);
  if (!on) return { on: false };
  const TAU = Math.PI * 2,
    INK = '20,26,24',
    JADE = '44,150,106',
    EDGE = '252,252,244',
    cl = (x, a, b) => (x < a ? a : x > b ? b : x),
    hs = (a, b) => {
      const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
      return s - Math.floor(s);
    };
  const N = 14; // 호 한 개를 나누는 수
  const PX = new Float32Array(64),
    PY = new Float32Array(64);
  // 호 칼날: 가운데 (cx, cy), 반지름 r, a0(꼬리) → a1(머리). w = 가장 굵은 곳. 몸은 r 안쪽으로(앞날 = 바깥), lo = 먹 몸 안쪽 끝, hi = 바깥 끝(굵기 배수)
  function band(c, cx, cy, r, a0, a1, w, lo, hi, u0, u1, head) {
    c.beginPath();
    let n = 0;
    for (let i = 0; i <= N; i++) {
      const u = u0 + ((u1 - u0) * i) / N,
        f = w * Math.pow(Math.sin(Math.PI * u), 0.75) * (head ? 0.3 + 0.7 * u : 1),
        an = a0 + (a1 - a0) * u,
        rr = r + f * hi;
      PX[n] = cx + Math.cos(an) * rr;
      PY[n++] = cy + Math.sin(an) * rr;
    }
    for (let i = N; i >= 0; i--) {
      const u = u0 + ((u1 - u0) * i) / N,
        f = w * Math.pow(Math.sin(Math.PI * u), 0.75) * (head ? 0.3 + 0.7 * u : 1),
        an = a0 + (a1 - a0) * u,
        rr = r - f * lo;
      PX[n] = cx + Math.cos(an) * rr;
      PY[n++] = cy + Math.sin(an) * rr;
    }
    c.moveTo(PX[0], PY[0]);
    for (let i = 1; i < n; i++) c.lineTo(PX[i], PY[i]);
    c.closePath();
  }
  // 칼날 한 획(호). head = 머리 쪽이 굵음(휘두르는 획), 아니면 가운데가 굵은 초승달. edge = 흰 날·옥빛 심도 그림
  function arcBlade(c, cx, cy, r, a0, a1, w, al, head, edge = 1) {
    if (al <= 0.004 || w < 0.3 || r < 1) return;
    const o = c.globalAlpha;
    c.globalAlpha = o * Math.min(1, al);
    c.fillStyle = `rgb(${INK})`;
    band(c, cx, cy, r, a0, a1, w, 0.85, 0.15, 0, 1, head);
    c.fill();
    if (edge && w > 2.2) {
      c.fillStyle = `rgb(${JADE})`;
      band(c, cx, cy, r - w * 0.46, a0, a1, w * 0.26, 0.5, 0.5, 0.14, 0.88, head);
      c.fill();
      c.fillStyle = `rgb(${EDGE})`;
      band(c, cx, cy, r - w * 0.06 * edge, a0, a1, w * 0.2 * edge, 0.5, 0.5, 0.06, 0.97, head);
      c.fill();
    }
    c.globalAlpha = o;
  }
  // 날아가는 초승달: (x, y) = 앞날 가운데, a = 나는 쪽, L = 두 끝 사이, w = 굵기. 잔상 두 겹 + 가는 바람 줄
  function crescent(c, x, y, a, L, w, al, trail = 1, sd = 0) {
    if (al <= 0.004) return;
    const s = 0.8, // 반쪽 벌어짐(라디안)
      R = L / (2 * Math.sin(s)),
      ca = Math.cos(a),
      sa = Math.sin(a);
    if (trail) {
      const d = L * 0.3;
      arcBlade(c, x - ca * (d + R), y - sa * (d + R), R * 0.96, a - s * 0.9, a + s * 0.9, w * 0.65, al * 0.3, 0, 0);
      const o = c.globalAlpha;
      c.globalAlpha = o * Math.min(1, al * 0.7);
      c.fillStyle = `rgb(${INK})`;
      for (let i = -1; i <= 1; i += 2) {
        const q = i * s * 0.78,
          px = x - ca * R * (1 - Math.cos(q)) - sa * R * Math.sin(q),
          py = y - sa * R * (1 - Math.cos(q)) + ca * R * Math.sin(q);
        sliver(c, px - ca * L * 0.08, py - sa * L * 0.08, a + Math.PI, L * (0.38 + 0.14 * hs(sd, i + 5)), Math.max(0.7, w * 0.12));
      }
      c.globalAlpha = o;
    }
    arcBlade(c, x - ca * R, y - sa * R, R, a - s, a + s, w, al, 0);
  }
  // 가늘고 뾰족한 획(뒤로 끌림·베인 자국 바탕): (x, y) 에서 a 쪽으로 길이 L, 가운데 굵기 w
  function sliver(c, x, y, a, L, w) {
    const ca = Math.cos(a),
      sa = Math.sin(a),
      mx = x + ca * L * 0.42,
      my = y + sa * L * 0.42;
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(mx - sa * w, my + ca * w, x + ca * L, y + sa * L);
    c.quadraticCurveTo(mx + sa * w * 0.35, my - ca * w * 0.35, x, y);
    c.fill();
  }
  // 베인 자국: 가운데 (x, y), 기울기 a, 길이 L. 먹 획 + 가운데 흰 선. k = 0(막 벰) → 1(사라짐)
  function cut(c, x, y, a, L, al, k = 0) {
    if (al <= 0.004) return;
    const o = c.globalAlpha,
      q = Math.min(1, k * 3 + 0.35),
      l = L * q,
      ca = Math.cos(a),
      sa = Math.sin(a),
      x0 = x - ca * L * 0.5,
      y0 = y - sa * L * 0.5;
    c.globalAlpha = o * Math.min(1, al) * (1 - cl((k - 0.55) / 0.45, 0, 1));
    c.fillStyle = `rgb(${INK})`;
    sliver(c, x0, y0, a, l, Math.max(1, L * 0.045));
    c.fillStyle = `rgb(${EDGE})`;
    sliver(c, x0 + ca * l * 0.1, y0 + sa * l * 0.1, a, l * 0.8, Math.max(0.4, L * 0.014));
    c.globalAlpha = o;
  }
  // ── 쓰는 곳별
  // 하늘 판 숨결(옛 gu 칸 크기 sz 기준): 비스듬히 벤 칼날 한 획(머리 쪽이 굵고 앞으로 휨) + 짧은 잔상 한 겹. i 홀짝으로 좌우 바꿈
  function swish(c, x, y, a, L, w, al, i) {
    if (al <= 0.004) return;
    const d = i & 1 ? -1 : 1,
      R = L * 0.62,
      ca = Math.cos(a),
      sa = Math.sin(a),
      cx = x - ca * R,
      cy = y - sa * R;
    arcBlade(c, cx - ca * L * 0.26, cy - sa * L * 0.26, R * 0.95, a - d * 1.15, a + d * 0.5, w * 0.6, al * 0.28, 1, 0);
    arcBlade(c, cx, cy, R, a - d * 1.25, a + d * 0.55, w, al, 1);
  }
  const gust = (c, x, y, sz, a, al, i) => swish(c, x, y, a, sz * 0.8, sz * 0.156, al, i);
  const bossGust = (c, x, y, a, i) => swish(c, x + Math.cos(a) * 6, y + Math.sin(a) * 6, a, 44, 7.8, 1, i);
  // 돌풍 벽: 세로로 선 칼날 다발. (x, y) = 벽 앞, a = 나아가는 쪽, hw = 판정 반폭. 안쪽은 비침
  function gale(c, x, y, a, hw, al, t, low) {
    const ca = Math.cos(a),
      sa = Math.sin(a),
      H = hw * 1.12,
      R = H * 2.4,
      s = Math.asin(Math.min(0.95, H / R)),
      n = low ? 3 : 5,
      w0 = Math.max(4, hw * 0.1),
      wob = Math.sin(t * 30) * 0.02;
    for (let i = n - 1; i >= 0; i--) {
      const back = i * hw * 0.16,
        cx = x - ca * (R + back),
        cy = y - sa * (R + back),
        sp = s * (1 - 0.12 * i) * (1 + wob),
        off = (i % 2 ? 1 : -1) * 0.06 * i;
      arcBlade(c, cx, cy, R * (1 - 0.03 * i), a - sp + off, a + sp + off, w0 * (1 - 0.13 * i), al * (i ? 0.85 - 0.12 * i : 1), 0, i < 3 ? 1.35 : 0);
    }
    const o = c.globalAlpha;
    c.globalAlpha = o * al * 0.35;
    c.fillStyle = `rgb(${INK})`;
    for (let i = 0; i < 3; i++) {
      const v = ((i + 0.5) / 3 - 0.5) * 1.5 * H;
      sliver(c, x - ca * hw * 0.3 - sa * v, y - sa * hw * 0.3 + ca * v, a + Math.PI, hw * (0.35 + 0.2 * hs(i, 3)), Math.max(0.7, w0 * 0.12));
    }
    c.globalAlpha = o;
  }
  // 회오리: 칼날 셋이 돌고 안쪽에 작은 칼날 셋. r = 판정 반지름, big = 합쳐진 정도, near = 용 가까이(옅게)
  function cyclone(c, x, y, r, al, t, big, low, N57, near) {
    const a = al * (1 - 0.3 * (near || 0)),
      w = r * 0.24;
    for (let i = 0; i < 3; i++) {
      const b = t * 5 + (i * TAU) / 3;
      arcBlade(c, x, y, r * 0.98, b, b + 1.75, w, a, 1);
      if (!low) arcBlade(c, x, y, r * 0.55, b * 1.3 + 1, b * 1.3 + 2.4, w * 0.55, 0.8 * a, 1);
    }
    if (big > 0)
      for (let i = 0; i < 4; i++) {
        const b = t * 2.6 + (i * TAU) / 4;
        arcBlade(c, x, y, r * 1.35, b, b + 1.2, w * 0.8, a * big, 1);
      }
  }
  // 화신 부채: (x, y) 에서 an 쪽으로 반지름 r 까지 칼날 세 겹(머리 쪽 굵음). i = 휘두르는 쪽
  function fan(c, x, y, r, a, an, i, flip) {
    const d = flip ? -1 : 1,
      sp = 0.62;
    for (let k = 0; k < 3; k++) {
      const rr = r * (0.58 + 0.21 * k),
        s = sp * (1 - 0.15 * k);
      arcBlade(c, x, y, rr, an - d * s, an + d * s, Math.max(2.5, r * (0.075 - 0.012 * k)), a * (1 - 0.18 * k), 1);
    }
  }
  // 화신 바람 줄: 긴 칼날 획(가운데 x, y, 길이 w, 쪽 rot)
  function windLine(c, i, x, y, w, h, a, rot) {
    const R = w * 1.6,
      s = Math.asin(Math.min(0.9, w / 2 / R)),
      d = i & 1 ? 1 : -1,
      mid = rot + (d * Math.PI) / 2;
    arcBlade(c, x - Math.cos(mid) * R, y - Math.sin(mid) * R, R, mid + d * s, mid - d * s, Math.max(2, h * 0.14), a, 1);
  }
  const mark = (c, i, x, y, w, h, a, rot) => cut(c, x, y, rot, w * 0.62, a, 0.2);
  // 필살: 큰 칼바람이 밖으로 쓸고 나감(q 0→1), 용 둘레 칼날 고리
  function sweep(c, x, y, R, q, al, t, low) {
    for (let i = 0, n = low ? 3 : 6; i < n; i++) {
      const b = t * 2.4 + (i * TAU) / n + q * 2.2,
        rr = R * (0.45 + 0.55 * q) * (0.85 + 0.25 * hs(i, 9));
      arcBlade(c, x, y, rr, b, b + 1.1 + 0.4 * hs(i, 8), Math.max(4, R * 0.05), al, 1);
    }
  }
  function ring(c, x, y, R, al, t, low) {
    for (let i = 0, n = low ? 3 : 4; i < n; i++) {
      const b = t + (i * TAU) / n;
      arcBlade(c, x, y, R, b, b + 1.15, Math.max(4, R * 0.13), al, 1);
      if (!low) arcBlade(c, x, y, R * 1.28, -b * 0.8 + 0.6, -b * 0.8 + 1.4, Math.max(3, R * 0.07), 0.75 * al, 1);
    }
  }
  return { on, arcBlade, crescent, cut, gust, bossGust, gale, cyclone, fan, windLine, mark, sweep, ring };
})();
