'use strict';
// v58: 먹선 3차 "조금 손봄" 열세 칸(하늘 길만). 그리기만 한다(판정·난수·효과 목록은 안 건드림).
//  숨결(화·수·뇌·흑, 보스전 탄 포함) · 화염탄과 터짐 · 불바다 · 해일·되돌이 물결 · 폭풍의 바람결 · 풍룡 화신 부채 · 먹 칼날·먹물 칼날 · 먹물 번짐 + 회오리 합류의 가운데를 옅게
//  그림은 미리 구운 파일(tools/t342_ink58_bake.py, CELL 도 그 도구가 씀). 못 받았으면 v57 그림.  ?ink57 = 모두 v57 모습
window.INK58 = (() => {
  const U = window.UltFX,
    X = U && U.kit,
    on = !!X && !/[?&]ink5[67](=|&|$)/.test(location.search),
    ON63 = !/[?&]ink(5[6789]|6[012])(=|&|$)/.test(location.search); // v63: 획을 가늘게, 색 심을 넓게(칸 자리는 같음, 뇌룡은 안 바꿈). ?ink62 = v62 모습
  if (!on) return { on: false, ready: () => false, load: () => Promise.resolve() };
  const { ease, wash } = X,
    SOOT = '22,23,30';
  // 칸: x, y, 너비, 높이
  const CELL = /*CELL*/ {
    fire: {
      F1_1: [0, 0, 413, 614],
      F1_2: [415, 0, 413, 614],
      F1_3: [830, 0, 413, 614],
      F1_4: [1245, 0, 413, 614],
      F2_2: [0, 616, 820, 295],
      br0: [822, 616, 192, 192],
      br1: [1016, 616, 192, 192],
      br2: [1210, 616, 192, 192],
      br3: [1404, 616, 192, 192],
      me0: [0, 913, 192, 192],
      me1: [194, 913, 192, 192],
      bo0: [388, 913, 192, 192],
      bo1: [582, 913, 192, 192],
      bo2: [776, 913, 192, 192],
      bo3: [970, 913, 192, 192],
      F2_1: [0, 1107, 820, 147],
      bb0: [822, 1107, 96, 64],
      bb1: [920, 1107, 96, 64]
    },
    water: {
      br0: [0, 0, 192, 192],
      br1: [194, 0, 192, 192],
      br2: [388, 0, 192, 192],
      br3: [582, 0, 192, 192],
      wv0: [776, 0, 192, 192],
      wv1: [0, 194, 192, 192],
      wv2: [194, 194, 192, 192],
      wv3: [388, 194, 192, 192],
      bb0: [582, 194, 96, 64],
      bb1: [680, 194, 96, 64]
    },
    elec: {
      br0: [0, 0, 192, 192],
      br1: [194, 0, 192, 192],
      br2: [388, 0, 192, 192],
      br3: [582, 0, 192, 192],
      bb0: [776, 0, 96, 64],
      bb1: [874, 0, 96, 64]
    },
    wind: {
      fan0: [0, 0, 384, 768],
      fan1: [386, 0, 384, 768],
      cyh: [0, 770, 512, 512],
      wl0: [0, 1284, 640, 256],
      wl1: [0, 1542, 640, 256],
      mk0: [642, 1542, 256, 128],
      mk1: [0, 1800, 256, 128]
    },
    dark: {
      po0: [0, 0, 448, 448],
      po1: [450, 0, 448, 448],
      bl0: [0, 450, 224, 224],
      bl1: [226, 450, 224, 224],
      br0: [452, 450, 192, 192],
      br1: [646, 450, 192, 192],
      br2: [0, 676, 192, 192],
      br3: [194, 676, 192, 192],
      bb0: [388, 676, 96, 64],
      bb1: [486, 676, 96, 64]
    }
  }; /*END*/
  const IMG = {},
    WAIT = {};
  const load = (id) =>
    !CELL[id]
      ? Promise.resolve()
      : WAIT[id] ||
        (WAIT[id] = new Promise((ok) => {
          const nm = (ON63 && id !== 'elec' ? `ink/ink63_8${id}` : `ink/ink58_${id}`),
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
            im.src = (ON63 && id !== 'elec' ? `assets/ink/ink63_8${id}.webp` : `assets/ink/ink58_${id}.webp`) + (t ? '?r=' + t : '');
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
    c.drawImage(IMG[id], q[0], q[1], q[2], q[3], -w * (ox == null ? 0.5 : ox), -h * (oy == null ? 0.5 : oy), w, h);
    c.restore();
  }
  // 숨결 한 발(되돌이 물결의 물방울·화염탄 불씨도): 먹 덩이 + 안쪽 심. 뒤에 옅은 잔상 하나
  const HEAD = { fire: 0.78, water: 0.78, elec: 0.72, dark: 0.72 };
  function breath(c, id, x, y, sz, a, al, i, t) {
    const f = Math.floor(t * 14) + i,
      o = HEAD[id],
      g = sz * 0.2;
    put(c, id, 'br' + ((f + 2) & 3), x - Math.cos(a) * g, y - Math.sin(a) * g, sz * 0.86, sz * 0.86, 0.3 * al, a, o, 0.5);
    put(c, id, 'br' + (f & 3), x, y, sz, sz, al, a, o, 0.5, 1, i & 1 ? -1 : 1);
  }
  const bossShot = (c, id, x, y, a, w, i) => put(c, id, 'bb' + (i & 1), x, y, w, w * (id === 'dark' ? 0.667 : 0.5), 1, a, 0.7, 0.5, 1, i & 2 ? -1 : 1); // 홀쭉하게: 나란한 탄이 한 덩이로 안 뭉치게
  const meteor = (c, x, y, sz, a, al, t) => put(c, 'fire', 'me' + (Math.floor(t * 14) & 1), x, y, sz, sz, al, a, 0.84, 0.76);
  // 터짐: 먹 가시 → 먹 연기. 불빛 번짐은 첫 순간에만 작게. R = 그림 반지름
  function boom(c, x, y, R, k, al, sd) {
    if (k < 0.35) wash(c, x, y, R * 0.6, R * 0.55, '232,110,40', 0.35 * al * (1 - k / 0.35));
    put(c, 'fire', 'bo' + Math.min(3, (k * 4) | 0), x, y, R * 2, R * 2, al * (k < 0.25 ? 1 : 0.78) * (1 - k * k * 0.75), 0, 0.5, 0.5, sd & 1 ? -1 : 1);
  }
  // 해일의 물마루 하나
  const crest = (c, x, y, sz, al, f, flip) => put(c, 'water', 'wv' + (f & 3), x, y, sz, sz, al, 0, 0.5, 0.6, flip ? -1 : 1);
  // 흑룡 칼날·웅덩이
  function blade(c, x, y, sz, a, al, i) {
    put(c, 'dark', 'bl' + (i & 1), x - Math.cos(a) * sz * 0.16, y - Math.sin(a) * sz * 0.16, sz * 0.9, sz * 0.9, 0.25 * al, a, 0.72, 0.5);
    put(c, 'dark', 'bl' + (i & 1), x, y, sz, sz, al, a, 0.72, 0.5);
  }
  function pool(c, x, y, r, al, age, sd) {
    const z = (r / 0.36) * (0.72 + 0.28 * ease(age));
    put(c, 'dark', 'po' + (sd & 1), x, y, z, z * 0.9, al, 0, 0.5, 0.5, sd & 2 ? -1 : 1, sd & 4 ? -1 : 1);
  }
  // 풍룡
  const windLine = (c, i, x, y, w, h, a, rot) => put(c, 'wind', 'wl' + (i & 1), x, y, w, h, a, rot);
  const fan = (c, x, y, r, a, rot, i, flip) => put(c, 'wind', 'fan' + (i & 1), x, y, (r / 330) * 384, (r / 330) * 768, a, rot, 0, 0.5, 1, flip ? -1 : 1);
  const mark = (c, i, x, y, w, h, a, rot) => put(c, 'wind', 'mk' + (i & 1), x, y, w, h, a, rot);
  // 회오리 합류: 합쳐지는 만큼 가운데가 빈 소용돌이로 바뀜(용·적·적탄이 보이게)
  const hollow = (c, x, y, z, a, rot) => put(c, 'wind', 'cyh', x, y, z, z, a, rot);
  // 불바다: ultfx 의 낱장 이름(F1_1 …)에 맞는 먹 그림 [그림, x, y, 너비, 높이]
  const fireArt = (k) => (IMG.fire && CELL.fire[k] ? [IMG.fire, ...CELL.fire[k]] : null);
  // 효과 알갱이: 먹 방울(속의 심은 부르는 쪽이 예전 색으로)
  const DOTS = { fire: '#3b1a14', water: '#1b2a46', elec: '#3d3116', wind: '#1b3229', dark: '#1d1822', ink: '#1d1822' },
    DOTD = Object.assign({ none: '#1d1822' }, DOTS); // 흑룡 알갱이는 속성이 없어 흰 점이던 것
  const dot = (id) => (id === 'dark' ? DOTD : DOTS);
  const W74 = window.WIND74 && window.WIND74.on ? window.WIND74 : null; // v74b: 풍룡 화신 부채·바람 줄·베인 자국은 붓 칼날(wind74.js). ?v73w = 옛 그림
  return { on, CELL, SOOT, load, ready, breath, bossShot, meteor, boom, crest, blade, pool, windLine: W74 ? W74.windLine : windLine, fan: W74 ? W74.fan : fan, mark: W74 ? W74.mark : mark, hollow, fireArt, dot };
})();
