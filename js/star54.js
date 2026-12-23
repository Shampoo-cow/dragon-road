'use strict';
// v56: 청룡 = 먹으로 그린 별자리(천문도) · 뇌운 전기장 = 먹구름 고리와 먹선 번개. 그리기만 한다(판정은 game.js starRain · shoot.js updateSpecial, 수치는 data.js SKY.sk2).
//  먹이 먼저, 쪽빛·금은 그 안의 심. 그림은 미리 구운 파일(tools/t340_star54_bake.py) → 첫 장면에서 굽지 않음. 파일을 아직 못 받았으면 v54 그림으로 그림.
//  ink53.js 의 청룡 그리기(star·neb·thread·shot·fall·roar·beam·beamAfter)를 바꿔 끼움.  ?blue54 = 청룡 그림·필살 판정 모두 v54 · ?elec54 = 전기장 그림만 v54
window.STAR54 = (() => {
  const I = window.INK53,
    U = window.UltFX,
    Q = new URLSearchParams(location.search),
    X = U && U.kit;
  if (!X || !I || !I.star) return { on: false, elec: false, load: () => Promise.resolve() };
  const on = !Q.has('blue54'),
    elec = !Q.has('elec54'),
    jade = on && !/[?&]ink(5[6789]|6[012])(=|&|$)/.test(location.search), // v63: 별과 획의 별 쪽 끝을 청자 비색으로(tools/t347_star63_bake.py, 칸 자리는 같음). ?ink62 = v62 모습
    { cl, ease, hs } = X,
    TAU = Math.PI * 2,
    OLD = {};
  let LOW = false;
  // star54.webp 칸: x, y, 너비, 높이
  const CELL = {
    big0: [0, 0, 224, 224],
    big1: [224, 0, 224, 224],
    big2: [448, 0, 224, 224],
    spl0: [672, 0, 192, 192],
    spl1: [864, 0, 192, 192],
    spl2: [1056, 0, 192, 192],
    dot0: [1248, 0, 128, 128],
    dot1: [1376, 0, 128, 128],
    dot2: [1248, 128, 128, 128],
    bshot0: [1376, 128, 128, 64],
    bshot1: [1376, 192, 128, 64],
    tail0: [0, 256, 240, 512],
    tail1: [240, 256, 240, 512],
    tail2: [480, 256, 240, 512],
    tail3: [720, 256, 240, 512],
    drop0: [960, 256, 96, 256],
    drop1: [1056, 256, 96, 256],
    shot0: [960, 512, 192, 128],
    shot1: [960, 640, 192, 128],
    neb0: [1152, 256, 256, 256],
    neb1: [1152, 512, 256, 256],
    ln0: [0, 768, 512, 64],
    ln1: [512, 768, 512, 64],
    ln2: [1024, 768, 512, 64],
    ln3: [0, 832, 512, 64],
    ls0: [512, 832, 192, 64],
    ls1: [704, 832, 192, 64],
    ls2: [896, 832, 192, 64],
    lg0: [0, 896, 512, 128],
    lg1: [512, 896, 512, 128],
    lg2: [1024, 896, 512, 128],
    lg3: [0, 1024, 512, 128],
    arc0: [512, 1024, 512, 176],
    arc1: [1024, 1024, 512, 176],
    arc2: [0, 1152, 512, 176]
  };
  // ── 그림 받기: 풀어서 캔버스에 올려 둠(필살 첫 장면에서 끊기지 않게)
  const IMG = {},
    WAIT = {};
  function get(n) {
    return (
      WAIT[n] ||
      (WAIT[n] = new Promise((ok) => {
        const nm = 'ink/' + (jade ? n.replace('star54', 'star63') : n),
          ph = window.PH67.sheet(nm);
        if (ph) IMG[n] = ph; // v67: 받는 동안 같은 그림의 예비 시트
        let t = 0;
        const go = () => {
          const im = new Image();
          im.onload = () =>
            U.unpack(im).then((b) => {
              IMG[n] = b;
              window.PH67.done(nm);
              U.warmUp(b);
              ok();
            });
          im.onerror = () => {
            ok();
            if (++t < 3) setTimeout(go, t * 800);
          };
          im.src = `assets/ink/${jade ? n.replace('star54', 'star63') : n}.webp` + (t ? '?r=' + t : '');
        };
        go();
      }))
    );
  }
  const load = (id) =>
    Promise.all(id === 'blue' && on ? [get('star54'), get('star54_n'), window.STAR69.load()] : id === 'elec' && elec ? [get('elec54')] : []);
  const ready = () => !!IMG.star54;
  const cellOf = (k) => (window.STAR69 && window.STAR69.cell(k)) || [IMG.star54, CELL[k]]; // v69: 일부 칸은 청자색 속에 금빛 심

  // k 칸을 가운데 (x, y) 에
  function put(c, k, x, y, w, h, a, rot) {
    if (a <= 0.004 || w <= 0) return;
    const [im, q] = cellOf(k),
      o = c.globalAlpha;
    c.globalAlpha = o * Math.min(1, a);
    if (rot) {
      c.save();
      c.translate(x, y);
      c.rotate(rot);
      c.drawImage(im, q[0], q[1], q[2], q[3], -w / 2, -h / 2, w, h);
      c.restore();
    } else c.drawImage(im, q[0], q[1], q[2], q[3], x - w / 2, y - h / 2, w, h);
    c.globalAlpha = o;
  }
  // (x0,y0) → (x1,y1) 로 눕혀 그림. w = 그림 칸 높이가 차지하는 굵기, q = 어디까지 그었나
  function lay(c, k, x0, y0, x1, y1, w, a, q) {
    const l = Math.hypot(x1 - x0, y1 - y0);
    if (l < 1 || a <= 0.004 || q <= 0) return;
    const ux = (x1 - x0) / l,
      uy = (y1 - y0) / l,
      [im, m] = cellOf(k);
    q = Math.min(1, q);
    c.save();
    c.globalAlpha *= Math.min(1, a);
    c.transform(ux, uy, -uy, ux, x0, y0);
    c.drawImage(im, m[0], m[1], m[2] * q, m[3], 0, -w / 2, l * q, w);
    c.restore();
  }
  const n3 = (i) => Math.abs((i || 0) | 0) % 3,
    big = (c, x, y, z, a, i) => put(c, 'big' + n3(i), x, y, z, z, a),
    dot = (c, x, y, z, a, i) => put(c, 'dot' + n3(i), x, y, z, z, a),
    splat = (c, x, y, z, a, i) => put(c, 'spl' + n3(i), x, y, z, z * 0.9, a, i * 1.7);
  // 별을 잇는 먹선. gap = 별 테에서 떨어지는 길이. 짧으면 짧은 그림(눌려서 톱니가 되지 않게)
  function link(c, x0, y0, x1, y1, w, a, i, q, gap) {
    const l = Math.hypot(x1 - x0, y1 - y0),
      g = Math.min(gap || 0, l * 0.28) / (l || 1),
      dx = (x1 - x0) * g,
      dy = (y1 - y0) * g,
      k = l < w * 4.6 ? 'ls' + n3(i) : 'ln' + (Math.abs(i | 0) % 4);
    lay(c, k, x0 + dx, y0 + dy, x1 - dx, y1 - dy, w, a, q == null ? 1 : q);
  }

  // ── ink53.js 와 같은 모양으로 부르는 것들
  const star = (c, x, y, sz, a, i) => big(c, x, y, sz, a, i);
  const neb = (c, x, y, w, h, a, i, rot) => put(c, 'neb' + (Math.abs((i || 0) | 0) % 2), x, y, w, h, a, rot);
  const thread = (c, x0, y0, x1, y1, w, a, sd, q) => link(c, x0, y0, x1, y1, w * 8, a, sd | 0, q, w * 7);
  function shot(c, x, y, sz, a, al, i) {
    const [im, q] = cellOf((sz < 40 ? 'bshot' : 'shot') + (i & 1)), // 보스전의 작은 탄은 종이빛 테가 없는 그림
      h = (sz * q[3]) / q[2];
    c.save();
    c.globalAlpha *= al;
    c.translate(x, y);
    c.rotate(a);
    c.drawImage(im, q[0], q[1], q[2], q[3], -sz * 0.77, -h / 2, sz, h);
    c.restore();
  }
  // 별똥: 먹 꼬리를 그으며 떨어져 먹이 튐. 사라질 때는 꼬리가 마르듯 가늘어짐
  function fall(c, x, y, h, w, k, al, sd) {
    const n = Math.abs((sd * 7) | 0),
      a = al * (1 - k * k * k),
      dry = 1 - 0.8 * ease((k - 0.25) / 0.75), // 마르듯 가늘어짐
      z = w * (1 + 0.35 * ease(k)),
      [im, q] = cellOf('tail' + (n % 4)),
      sy = h / 488,
      sx = Math.max((w / 46) * 0.85, sy * 0.65) * dry * (hs(sd, 2) < 0.5 ? -1 : 1);
    if (a <= 0.004) return;
    neb(c, x, y, z * 2.5, z * 2, 0.6 * a, n, hs(sd, 4) * 6);
    c.save();
    c.globalAlpha *= Math.min(1, a);
    c.translate(x, y);
    c.scale(sx, sy);
    c.drawImage(im, q[0], q[1], q[2], q[3], -120, -500, 240, 512);
    c.restore();
    splat(c, x, y, z * (2.1 + 0.5 * ease(k)), a, n);
    big(c, x, y, z * 1.35, al * Math.min(1, (1 - k) * 2.2), n);
  }
  // 별무리 포효: 굵은 먹 호 몇 획이 바깥 고리(= 판정 반지름)를 이루고, 옅은 호 하나가 뒤따름. 호 위에 먹 별
  function roar(c, f, k, S, E) {
    const r = f.R * k,
      al = Math.min(1, (1 - k * k * k) * 1.5) * Math.max(0.75, E),
      a0 = f.a - f.cone,
      w = f.cone * 2;
    if (r < 20 || al < 0.02) return true;
    const sd = (((f.x * 0.13 + f.a * 7) | 0) % 50) + 50,
      n = Math.max(1, Math.round(w / 1.05));
    for (let i = 0, m = LOW ? 2 : 5; i < m; i++) {
      const a = a0 + ((i + 0.5) / m) * w,
        z = r * Math.min(0.9, (w / m) * 1.3 + 0.1);
      neb(c, f.x + Math.cos(a) * r * 0.82, f.y + Math.sin(a) * r * 0.82, z, z, 0.4 * al, i, a + i);
    }
    const rings = [
      [0.74, 0.4],
      [1, 1]
    ];
    for (const [rk, ak] of LOW ? rings.slice(1) : rings)
      for (let i = 0; i < n; i++) {
        const [im, q] = cellOf('arc' + ((i + (rk < 1 ? 1 : 0)) % 3)),
          s = ((r * rk) / 440) * (1 - 0.035 * ((i + sd) & 1));
        c.save();
        c.globalAlpha *= ak * al;
        c.translate(f.x, f.y);
        c.rotate(a0 + ((i + 0.5) / n) * w + Math.PI / 2);
        c.scale(((s * w) / n / 1.12) * (i & 1 ? -1 : 1), s);
        c.drawImage(im, q[0], q[1], q[2], q[3], -256, -484, q[2], q[3]);
        c.restore();
      }
    for (let i = 0, m = LOW ? 3 : 6; i < m; i++) {
      const a = a0 + ((i + 0.25 + 0.5 * hs(sd, i)) / m) * w,
        q = r * (1.03 - 0.22 * (i & 1)),
        z = Math.max(44 * S, r * 0.13),
        B = i % 3 === 1;
      (B ? big : dot)(c, f.x + Math.cos(a) * q, f.y + Math.sin(a) * q, B ? z * 1.25 : z, al, i);
    }
    return true;
  }

  // ── 필살 동방칠수. 각2 항4 저4 방4 심3 미9 기4 = 실제 별 수 30. 뿔(위)에서 꼬리(아래)까지 화면 전체에 청룡 한 마리(값 = 화면 안 자리 %, x y 차례)
  const MAN = [
    '74,19 60,24',
    '44,17 31,21 23,28 34,33',
    '56,33 74,30 84,38 64,43',
    '47,43 42,49 38.5,55 37,61',
    '21,46 12,53 16,62',
    '28,69 42,72 55,69 67,65 79,61 89,66 90,74 81,79 70,77',
    '52,81 36,83 28,91 58,90'
  ].map((s) => s.split(' ').map((p) => p.split(',').map((n) => n / 100)));
  const BOX = { 2: 1, 6: 1 }, // 네모로 닫히는 별자리(저·기)
    BIG = [0, 1, 0, 1, 1, 4, 0]; // 별자리마다 큰 별 하나(몇 번째)
  // 판정(game.js·shoot.js)도 이 표를 씀. T = 별자리가 찍히는 때, FALL = 떨어지는 데 걸리는 초, FIN = 큰 별이 함께 떨어지는 때(모두 3초 기준)
  const ST = { T: (i) => 0.45 + 0.27 * i, FALL: 0.16, FIN: 2.5, MAN, BIG };
  function night(c, v, x, y, k, a) {
    const im = IMG.star54_n;
    if (!im || a <= 0.004) return;
    const e = ease(k),
      z = 0.25 + 0.95 * e,
      w = v.w * 1.22 * z,
      h = v.h * 1.14 * z,
      o = c.globalAlpha;
    c.globalAlpha = o * Math.min(1, a);
    c.drawImage(im, 0, 0, 512, 1024, x + (v.x0 + v.w / 2 - x) * e - w / 2, y + (v.y0 + v.h / 2 - y) * e - h / 2, w, h);
    c.globalAlpha = o;
  }
  function drop(c, sx, sy, x, y, z, k, a, i, soft) {
    if (k < 0 || a <= 0) return;
    if (k >= 1) {
      splat(c, x, y, z * (1.9 + 0.7 * ease(k - 1)), a * (1 - (k - 1) * (k - 1)) * soft, i);
      return;
    }
    const q = k * k,
      px = sx + (x - sx) * q,
      py = sy + (y - sy) * q,
      an = Math.atan2(y - sy, x - sx);
    put(c, 'drop' + (i & 1), px - Math.cos(an) * z * 1.1, py - Math.sin(an) * z * 1.1, z, z * 2.6, a, an - Math.PI / 2);
  }
  function shadow(c, v, UU, k) {
    const im = IMG.star54_n,
      q = cl(k / 0.55, 0, 1),
      h = v.h * 1.04,
      w = Math.min(h / 2, v.w * 1.2),
      x = v.x0 + (v.w - w) / 2 + Math.sin(v.now * 0.9) * 8 * UU,
      y = v.y0 + v.h * (0.53 + 0.45 * (1 - ease(q))) - h / 2,
      o = c.globalAlpha;
    if (!im || k >= 2.75) return;
    c.globalAlpha = o * 0.66 * ease(q) * cl((2.75 - k) / 0.5, 0, 1);
    c.drawImage(im, 512, 0, 512, 1024, x, y, w, h);
    c.globalAlpha = o;
  }
  function rain(c, v, s, UU, f, layer) {
    const k = s.t / (s.dur / 3);
    if (layer === 'main') {
      night(c, v, s.bx, s.by, k / 0.5, 0.62 * cl((3 - k) / 0.45, 0, 1));
      if (!(window.STAR69 && window.STAR69.on && window.STAR69.ultDragon(c, v, UU, k))) shadow(c, v, UU, k);
      return;
    }
    const foe = s.foe, // 보스 얼굴 위의 별은 옅게
      veil = (p) => (foe && Math.hypot(p[0] - foe.x, p[1] - foe.y) < foe.r * 1.5 ? 0.22 : 1);
    const al = 1 - 0.85 * cl((k - ST.FIN + 0.22) / 0.2, 0, 1);
    for (let i = 0; i < 7; i++) {
      const a0 = k - ST.T(i),
        L = MAN[i],
        n = L.length;
      if (a0 < -0.12) continue;
      const P = L.map((m) => [v.x0 + m[0] * v.w, v.y0 + m[1] * v.h]);
      for (let j = 1; j < n + (BOX[i] ? 1 : 0); j++) {
        const p = P[j - 1],
          q = P[j % n];
        link(c, p[0], p[1], q[0], q[1], 19 * UU, al * Math.min(veil(p), veil(q)), i * 3 + j, (a0 - j * 0.018 + 0.06) / 0.1, 8 * UU);
      }
      for (let j = 0; j < n; j++) {
        const q = cl((a0 + 0.12 - j * 0.018) / 0.12, 0, 1),
          B = j === BIG[i];
        if (q > 0) (B ? big : dot)(c, P[j][0], P[j][1], (B ? 74 : 42) * UU * (1 + 0.6 * (1 - ease(q))), q * al * veil(P[j]), i + j);
      }
    }
    const boss = v.mode === 'boss'; // 보스전은 먹 튐이 보스 얼굴을 덮지 않게 작고 옅게
    (s.falls || []).forEach((d, i) => {
      const age = s.t - d.t,
        z = (d.big ? 54 : 30) * UU * (boss ? 0.75 : 1);
      if (age > -ST.FALL && age < 0.4)
        drop(c, v.x0 + d.u * v.w, v.y0 + d.w * v.h, d.x, d.y, z, age < 0 ? 1 + age / ST.FALL : 1 + age / 0.4, f, i, boss ? 0.6 : 1);
    });
  }
  // 화신의 긴 먹 획(별 → 적)
  const longS = (c, x0, y0, x1, y1, w, a, i, q) => lay(c, 'lg' + (Math.abs(i | 0) % 4), x0, y0, x1, y1, w, a, q);

  // ── 뇌운 전기장: 먹구름 다섯 덩이가 고리(가운데 선 = 판정 반지름)로 돌고, 짙은 먹선 번개(금 심)가 자리를 바꿔 가며 침
  const fieldOn = () => elec && !!IMG.elec54 && U.ready('elec');
  const RING = [
    [-0.1, 0.4, 1.07],
    [0.16, 0.9, 1]
  ]; // 도는 빠르기 · 짙기 · 크기
  function field(c, x, y, R, E, t, low) {
    if (!fieldOn()) return false;
    for (const [sp, a, m] of low ? RING.slice(1) : RING) {
      const z = (R / 250) * m * 384;
      c.save();
      c.globalAlpha *= a * E;
      c.translate(x, y);
      c.rotate(t * sp);
      c.drawImage(IMG.elec54, 0, 0, 768, 768, -z, -z, z * 2, z * 2);
      c.restore();
    }
    for (let i = 0, n = low ? 2 : 3; i < n; i++) {
      const T = t / 0.42 + i / n,
        N = Math.floor(T),
        k = T - N,
        a = (k < 0.55 ? 1 : 1 - ((k - 0.55) / 0.45) ** 2) * Math.max(0.85, E),
        sd = N * 7 + i * 31,
        inn = i === 0, // 하나는 안쪽으로 굵게
        a0 = hs(sd, 1) * TAU,
        a1 = a0 + (0.75 + 0.4 * hs(sd, 2)) * (hs(sd, 3) < 0.5 ? -1 : 1),
        r1 = R * (inn ? 0.45 : 0.95),
        bx = x + Math.cos(a1) * r1,
        by = y + Math.sin(a1) * r1,
        z = R * (inn ? 0.42 : 0.3),
        ax = x + Math.cos(a0) * R * 0.97,
        ay = y + Math.sin(a0) * R * 0.97,
        h = R * (inn ? 0.5 : 0.4);
      c.save();
      c.globalAlpha *= a;
      c.translate(ax, ay);
      c.rotate(Math.atan2(by - ay, bx - ax));
      if (sd % 2) c.scale(1, -1);
      c.drawImage(IMG.elec54, 0, 768 + 112 * (sd % 3), 768, 112, 0, -h / 2, Math.hypot(bx - ax, by - ay), h);
      c.restore();
      U.art(c, 'E3_' + ((sd % 2) + 1), bx, by, z, z, a, sd);
    }
    return true;
  }

  // ── 바꿔 끼우기
  if (on) {
    for (const [k, fn] of Object.entries({ star, neb, thread, shot, fall, roar, beam: rain })) {
      OLD[k] = I[k];
      I[k] = (...a) => (ready() ? fn(...a) : OLD[k](...a));
    }
    const after = I.beamAfter,
      text = I.text,
      low = I.low;
    I.beamAfter = (...a) => ready() || after(...a); // 새 필살은 별이 다 떨어지고 끝나 여운이 없음
    I.low = (v) => {
      LOW = !!v;
      low(v);
    };
    I.text = () => {
      text();
      const D = window.SHOOT_DATA;
      if (D && D.DRAGONS && D.DRAGONS.blue)
        D.DRAGONS.blue.spDesc = '밤하늘이 온 화면에 번지고 일곱 별자리가 차례로 이어짐: 별 서른 개가 적에게 떨어지고 그 자리의 적탄을 지움';
    };
    if (window.SHOOT_DATA) I.text();
  }
  return { on, elec, jade, ready, load, sheet: () => IMG.star54, ST, night, splat, longS, field, fieldOn, low: (v) => (LOW = !!v) };
})();
