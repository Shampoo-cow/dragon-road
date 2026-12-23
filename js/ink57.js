'use strict';
// v57: 화룡·수룡·풍룡의 하늘 길 카드 아홉 칸을 먹선으로 다시 그림. 그리기만 한다(판정·난수·효과 목록은 안 건드림).
//  화룡 = 화염 고리 · 화룡의 숨 / 수룡 = 물 방벽 · 화신 물결 고리 · 마무리 바다 / 풍룡 = 숨결 · 돌풍 벽 · 회오리 · 회오리 합류
//  먹이 가장 넓고 그 용의 색은 먹 안의 끊기는 심. 그림은 미리 구운 파일(tools/t341_ink57_bake.py). 파일을 아직 못 받았으면 v56 그림.
//  1부는 같은 카드라도 예전 시트(f1·f6 …) 그대로: 부르는 쪽이 하늘 판·2부일 때만 부른다.  ?ink56 = 아홉 칸 모두 v56 모습
window.INK57 = (() => {
  const U = window.UltFX,
    X = U && U.kit,
    on = !!X && !/[?&]ink56(=|&|$)/.test(location.search),
    ON63 = !/[?&]ink(5[6789]|6[012])(=|&|$)/.test(location.search), // v63: 물·바람 그림의 획을 가늘게, 색 심을 넓게(칸 자리는 같음). ?ink62 = v62 모습
    TAU = Math.PI * 2;
  if (!on) return { on: false, ready: () => false, load: () => Promise.resolve() };
  const { cl, ease, hs } = X;
  // 칸: x, y, 너비, 높이
  const CELL = {
    fire: {
      fl0: [0, 0, 224, 320],
      fl1: [224, 0, 224, 320],
      fl2: [448, 0, 224, 320],
      emb: [672, 0, 224, 320],
      bfl: [896, 0, 96, 128],
      bem: [896, 128, 96, 128],
      pa0: [0, 320, 512, 192],
      pa1: [512, 320, 512, 192],
      br0: [0, 512, 1024, 224],
      br1: [0, 736, 1024, 224],
      br2: [0, 960, 1024, 224]
    },
    water: {
      ring: [0, 0, 704, 704],
      thin: [704, 0, 704, 704],
      wl0: [0, 704, 560, 336],
      wl1: [560, 704, 560, 336],
      wt0: [0, 1040, 560, 224],
      wt1: [560, 1040, 560, 224],
      sp0: [1120, 704, 256, 256],
      sp1: [1120, 960, 256, 256],
      sea: [0, 1264, 1024, 432]
    },
    wind: {
      cyc: [0, 0, 512, 512],
      arm: [512, 0, 512, 512],
      ga0: [1024, 0, 320, 512],
      ga1: [0, 512, 320, 512],
      gu0: [320, 512, 256, 176],
      gu1: [576, 512, 256, 176],
      gu2: [832, 512, 256, 176],
      bs0: [1088, 512, 96, 64],
      bs1: [1184, 512, 96, 64],
      pf0: [320, 688, 224, 224],
      pf1: [544, 688, 224, 224],
      tr: [768, 688, 512, 256]
    }
  };
  // 저장한 그림의 배율: 불은 화면에 보이는 크기에 맞춰 5/8 로 줄여 구움(칸 값은 원래 크기 기준) → 매 장면 큰 그림을 줄여 그리지 않음
  const ZOOM = { fire: 0.625, water: 1, wind: 1 };
  const IMG = {},
    WAIT = {};
  const load = (id) =>
    !CELL[id]
      ? Promise.resolve()
      : WAIT[id] ||
        (WAIT[id] = new Promise((ok) => {
          const nm = (ON63 && id !== 'fire' ? `ink/ink63_7${id}` : `ink/ink57_${id}`),
            ph = window.PH67.sheet(nm);
          if (ph) IMG[id] = ph; // v67: 받는 동안 같은 그림의 예비 시트
          let t = 0;
          const go = () => {
            const im = new Image();
            im.onload = () =>
              U.unpack(im).then((b) => {
                IMG[id] = b;
                window.PH67.done(nm);
                U.warmUp(b);
                ok();
              });
            im.onerror = () => {
              ok();
              if (++t < 3) setTimeout(go, t * 800);
            };
            im.src = (ON63 && id !== 'fire' ? `assets/ink/ink63_7${id}.webp` : `assets/ink/ink57_${id}.webp`) + (t ? '?r=' + t : '');
          };
          go();
        }));
  const ready = (id) => !!IMG[id];
  // k 칸을 (x, y) 에. (ox, oy) = 칸 안에서 (x, y) 에 맞출 자리(0~1), 뒤집기는 sx·sy 부호
  function put(c, id, k, x, y, w, h, a, rot, ox, oy, sx, sy) {
    if (a <= 0.004 || !w) return;
    const q = CELL[id][k];
    c.save();
    c.globalAlpha *= Math.min(1, a);
    c.translate(x, y);
    if (rot) c.rotate(rot);
    if (sx < 0 || sy < 0) c.scale(sx < 0 ? -1 : 1, sy < 0 ? -1 : 1);
    c.drawImage(IMG[id], q[0] * ZOOM[id], q[1] * ZOOM[id], q[2] * ZOOM[id], q[3] * ZOOM[id], -w * (ox == null ? 0.5 : ox), -h * (oy == null ? 0.5 : oy), w, h);
    c.restore();
  }
  // 반지름 440 으로 구운 호 토막(가운데 = 위쪽, 벌어짐 1.12)을 이어 반지름 r 의 호로
  const oyOf = { pa: 520, wl: 608, wt: 540 };
  function arcs(c, id, k, n, x, y, r, a0, a1, al, sd, fl) {
    if (al <= 0.004 || r <= 0) return;
    const w = a1 - a0,
      m = id === 'water' ? 2 : Math.max(1, Math.round(w / 1.05)), // 물은 왼·오른 두 토막이 한 벌
      s = r / 440;
    for (let i = 0; i < m; i++) {
      const q = CELL[id][k + ((i + sd) % n)];
      c.save();
      c.globalAlpha *= Math.min(1, al);
      c.translate(x, y);
      c.rotate(a0 + ((i + 0.5) / m) * w + Math.PI / 2);
      c.scale(((s * w) / m / 1.12) * (id !== 'water' && (i + (fl || 0)) & 1 ? -1 : 1), s);
      c.drawImage(IMG[id], q[0] * ZOOM[id], q[1] * ZOOM[id], q[2] * ZOOM[id], q[3] * ZOOM[id], -q[2] / 2, -oyOf[k], q[2], q[3]);
      c.restore();
    }
  }
  const dry = (k) => 1 - k * k; // 마르듯 사라짐

  // ── 화룡
  // 화염 고리의 불꽃 하나: 도는 자리에 남는 먹 획 꼬리 + 먹 불꽃(주홍 심)
  function flame(c, x, y, R, a, r, al, i, t, boss) {
    const fx = x + Math.cos(a) * R,
      fy = y + Math.sin(a) * R,
      z = boss ? R / 80 : R / 200,
      q = CELL.fire[boss ? 'bem' : 'emb'];
    c.save();
    c.globalAlpha *= Math.min(1, al);
    c.translate(x, y);
    c.rotate(a);
    c.scale(z, z);
    c.drawImage(IMG.fire, q[0] * ZOOM.fire, q[1] * ZOOM.fire, q[2] * ZOOM.fire, q[3] * ZOOM.fire, boss ? 47 : 42, boss ? -92 : -262, q[2], q[3]);
    c.restore();
    const h = r * 4.6 * (1 + 0.06 * Math.sin(t * 9 + i * 2)),
      k = boss ? 'bfl' : 'fl' + ((Math.floor(t * 8) + i) % 3);
    put(c, 'fire', k, fx, fy, h * (boss ? 0.75 : 0.7), h, al, Math.sin(t * 5 + i) * 0.08, 0.5, 0.68, i & 1 ? -1 : 1);
  }
  // 파동: 끊긴 먹 호 + 바깥으로 튀는 불꽃 혀
  function firePulse(c, x, y, r, k, al, sd, low) {
    const n = low ? 3 : 4;
    for (let i = 0; i < n; i++) {
      const a = sd + (i / n) * TAU + 0.3 * hs(i, 4);
      arcs(c, 'fire', 'pa', 2, x, y, r * (1 - 0.05 * (i & 1)), a, a + TAU / n - 0.28, al * dry(k), i, i);
    }
  }
  // 화룡의 숨: 부채꼴로 벌어지는 갈필 세 줄기. on = 지난 초, d = 전체
  const FAN3 = [
      [-0.25, 0.86, 0.3, 1],
      [0.25, 0.88, 0.3, 2],
      [0, 1.02, 0.36, 0]
    ],
    FAN1 = [[0, 1, 0.4, 0]];
  function breath(c, x, y, a, len, on, d, E, low) {
    const gr = Math.max(0.06, ease(on / 0.14)),
      out = cl((d - on) / 0.2, 0, 1),
      al = E * dry(1 - out),
      f = Math.floor(on * 12),
      cut = 0.55 * (1 - out); // 끝날 때는 입 쪽부터 비며 바깥으로 빠짐
    for (const [da, l, w, o] of low ? FAN1 : FAN3) {
      const q = CELL.fire['br' + ((f + o) % 3)],
        L = len * l * (0.97 + 0.05 * hs(f, o)),
        W = L * w * (0.5 + 0.5 * out),
        u = (1 - cut) * gr;
      c.save();
      c.globalAlpha *= Math.min(1, al);
      c.translate(x, y);
      c.rotate(a + da + 0.02 * Math.sin(on * 31 + o));
      if ((f + o) & 1) c.scale(1, -1);
      c.drawImage(IMG.fire, (q[0] + q[2] * cut) * ZOOM.fire, q[1] * ZOOM.fire, q[2] * u * ZOOM.fire, q[3] * ZOOM.fire, L * cut, -W / 2, L * u, W);
      c.restore();
    }
    for (let i = 0, n = low ? 3 : 5; i < n; i++) {
      const u = (on * 2.3 + hs(i, 3)) % 1,
        b = a + (hs(i, 5) - 0.5) * 0.75,
        D = len * (0.35 + 0.75 * u) * gr,
        z = len * 0.17 * (1 - 0.5 * u);
      put(c, 'fire', 'fl' + (i % 3), x + Math.cos(b) * D, y + Math.sin(b) * D, z * 0.7, z, al * dry(u), b + Math.PI / 2, 0.5, 0.6, i & 1 ? -1 : 1);
    }
  }

  // v67 화룡의 숨 한 줄기: 1부 화염 숨결과 같은 시트(288×128 칸, 켜짐·이어짐·꺼짐). w = 끝의 반폭
  function jet(c, im, x, y, a, len, w, on, d, E, low) {
    const left = d - on,
      row = on < 0.16 ? 0 : left < 0.16 ? 2 : 1,
      fr = row === 0 ? Math.min(3, (on / 0.04) | 0) : row === 2 ? cl(((0.16 - left) / 0.04) | 0, 0, 3) : ((on * 12) | 0) & 3,
      kx = len / 268,
      ky = w / 40;
    c.save();
    c.globalAlpha *= Math.min(1, E);
    c.translate(x, y);
    c.rotate(a + 0.018 * Math.sin(on * 23));
    c.drawImage(im, fr * 288, row * 128, 288, 128, -10 * kx, -64 * ky, 288 * kx, 128 * ky);
    c.restore();
    for (let i = 0, n = low ? 2 : 4; i < n; i++) {
      const u = (on * 2.3 + hs(i, 3)) % 1,
        b = a + (hs(i, 5) - 0.5) * 0.3,
        D = len * (0.5 + 0.6 * u) * Math.min(1, on / 0.14),
        z = len * 0.13 * (1 - 0.5 * u);
      put(c, 'fire', 'fl' + (i % 3), x + Math.cos(b) * D, y + Math.sin(b) * D, z * 0.7, z, 0.85 * E * dry(u), b + Math.PI / 2, 0.5, 0.6, i & 1 ? -1 : 1);
    }
  }

  // ── 수룡
  // 물 방벽: 굽이치는 먹 물결 두 겹 사이의 쪽빛. thin = 보스전의 얇은 막이
  function wall(c, x, y, R, a0, a1, hk, flash, up, t, thin, low) {
    const k = thin ? 'wt' : 'wl',
      s = Math.sin(t * 1.7) * 0.035;
    hk = 0.45 + 0.6 * hk; // 내구가 줄면 옅어지되 먹은 남음
    if (!low) arcs(c, 'water', k, 2, x, y, R * 0.9, a0 - s + 0.1, a1 - s - 0.1, 0.22 * hk * up, 0, 0);
    arcs(c, 'water', k, 2, x, y, R * (1 + 0.012 * Math.sin(t * 3.1) + 0.05 * flash), a0 + s, a1 + s, (1 + 0.2 * flash) * hk * up, 0, 0);
  }
  const wallWait = (c, x, y, R, a, half, q, E) => {
    if (q > 0.04) arcs(c, 'water', 'wt', 2, x, y, R, a - half * q, a + half * q, 0.3 * E, 0, 0);
  }; // 다시 차오르는 동안: 가운데부터 번져 나가는 옅은 먹 물결
  const surge = (c, x, y, r, a, half, k, E) => arcs(c, 'water', 'wt', 2, x, y, r, a - half, a + half, 1.25 * dry(k) * E, 0, 0);
  // 화신 물결 고리: 먹 물결이 먼저, 쪽빛 심은 안쪽
  function wave(c, x, y, r, w, a, sd) {
    const k = cl((w / r - 0.1) / 0.2, 0, 1),
      z = (r / 290) * 704;
    put(c, 'water', 'ring', x, y, z, z, a * Math.min(1, k * 2), sd);
    put(c, 'water', 'thin', x, y, z, z, a * Math.min(1, (1 - k) * 2), sd);
  }
  const splash = (c, x, y, z, a, i) => put(c, 'water', 'sp' + (i & 1), x, y, z, z, a, 0, 0.5, 0.62, i & 2 ? -1 : 1);
  // 마무리 바다: 먹 물마루가 엇갈려 흐름
  const SEA3 = [
      [-58, -26, 0.55, 0.86],
      [0, 34, 1, 1],
      [104, -44, 1, 1.1]
    ],
    SEA1 = [[0, 34, 1, 1]];
  function sea(c, v, UU, line, a, low) {
    const q = CELL.water.sea,
      H = 250 * UU,
      W = (H * q[2]) / q[3],
      o = c.globalAlpha;
    for (const [dy, sp, al, m] of low ? SEA1 : SEA3) {
      const w = W * m,
        y = line + dy * UU + 6 * UU * Math.sin(v.now * 2.2 + dy),
        s = (((v.now * sp * UU) % w) + w) % w;
      c.globalAlpha = o * Math.min(1, a * al);
      for (let x = v.x0 - s; x < v.x0 + v.w; x += w) c.drawImage(IMG.water, q[0] + 1, q[1], q[2] - 2, q[3], x, y - H * m * 0.45, w + 1, H * m);
    }
    c.globalAlpha = o;
  }

  // ── 풍룡
  const gust = (c, x, y, sz, a, al, i, t) =>
    put(c, 'wind', 'gu' + ((Math.floor(t * 9) + i) % 3), x, y, sz, (sz * 176) / 256, al, a, 0.64, 0.5, 1, i & 1 ? -1 : 1);
  const bossGust = (c, x, y, a, i) => put(c, 'wind', 'bs' + (i & 1), x, y, 35, 23.3, 1, a, 0.66, 0.5, 1, i & 1 ? -1 : 1);
  // 돌풍 벽: 나아가는 쪽으로 휜 먹 바람결 한 벌. hw = 반폭
  function gale(c, x, y, a, hw, al, t, low) {
    const h = hw * 2.35,
      w = (h * 320) / 512,
      f = Math.floor(t * 8) & 1;
    if (!low) put(c, 'wind', 'ga' + (1 - f), x - Math.cos(a) * w * 0.42, y - Math.sin(a) * w * 0.42, w * 0.8, h * 0.72, 0.4 * al, a, 0.72, 0.5, 1, 1);
    put(c, 'wind', 'ga' + f, x, y, w, h, al, a, 0.72, 0.5, 1, 1);
  }
  const trail = (c, x, y, a, hw, len, al) => len > 20 && put(c, 'wind', 'tr', x, y, len, hw * 2, 0.5 * al, a, 0, 0.5); // 바람길: 벽이 지나간 폭의 옅은 바람결
  // 회오리: 위에서 본 먹 소용돌이. r = 판정 반지름, big = 돌풍 벽과 합쳐진 정도(0~1)
  function cyclone(c, x, y, r, al, t, big, low, N, near) {
    const z = r * 2.35;
    const m = Math.max(big, near || 0);
    if (N && m > 0) {
      // v58: 합쳐지거나 용에게 가까운 만큼(near 0~1) 옅고 가운데가 빈 소용돌이로 바꿔 용·적·적탄이 보이게
      put(c, 'wind', 'arm', x, y, z * 1.42, z * 1.42, 0.7 * al * big, t * 2.6);
      put(c, 'wind', 'cyc', x, y, z, z, al * (1 - m), t * 5);
      N.hollow(c, x, y, z, 0.62 * al * m, t * 5);
      return;
    }
    if (big > 0) {
      put(c, 'wind', 'arm', x, y, z * 1.42, z * 1.42, al * big, t * 2.6);
      if (!low) put(c, 'wind', 'arm', x, y, z * 1.12, z * 1.12, 0.7 * al * big, t * 3.6 + 2);
    }
    put(c, 'wind', 'cyc', x, y, z, z, al, t * 5);
  }
  const puff = (c, x, y, sz, k, al, i) => {
    const z = sz * (0.75 + 0.35 * ease(k));
    put(c, 'wind', 'pf' + (i & 1), x, y, z, z, al * dry(k), i * 1.9);
  };
  // v74b: 풍룡 숨결·돌풍 벽·회오리는 붓 칼날(wind74.js). ?v73w = 옛 그림
  const W74 = window.WIND74 && window.WIND74.on ? window.WIND74 : null,
    cyc74 = (c, x, y, r, al, t, big, low, N, near) => W74.cyclone(c, x, y, r, al, t, big, low, (cc, xx, yy, z, a, rot) => put(cc, 'wind', 'cyc', xx, yy, z, z, a, rot), near);
  return { on, CELL, ZOOM, load, ready, flame, firePulse, breath, jet, wall, wallWait, surge, wave, splash, sea, gust: W74 ? W74.gust : gust, bossGust: W74 ? W74.bossGust : bossGust, gale: W74 ? W74.gale : gale, trail, cyclone: W74 ? cyc74 : cyclone, puff };
})();
