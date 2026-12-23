'use strict';
// v48: 2부 용 의인화 「화신(化身)」 — 하늘 판(game.js) · 보스전(shoot.js) 공용. 수치 · 10초 박자 · 그림 · 버튼 여의주.
// 필살을 쓸 때마다 여의주 1개(보스전은 국면이 바뀔 때도 1개), need 개가 모이면 같은 필살 버튼이 「화신」.
// 박자: 0~0.9 변신(먹 모임 · 컷인) → 0.9~8.5 연타 3번(0.5초마다 한 박, 모두 16박) → 8.65~9.5 마무리(피해 8.9) → 9.5~10 돌아옴 → 여운 0.9초.
// 판정은 여섯 용이 같고 그림만 다르다. 그리기는 게임 난수(Math.random / rnd)·효과 풀을 쓰지 않음.
// v49: 그림을 반실사 풀렌더로 바꿈 — 기본 자세 h_<용>.webp(용을 고르면 받음). v52 부터는 동작 컷(아래)이 대신 서고, 동작 컷을 다 받기 전이거나 못 받으면 이 기본 자세로 싸움(공격 자세 ha_·hb_·hf_ 는 v55 에서 뺌).
// 주소: ?nohero = 전부 끔 · 시험용 ?herok=피해 배율 · ?heropip=필요한 여의주 수
window.HeroFX = (() => {
  const Q = new URLSearchParams(location.search),
    num = (k, d) => {
      const v = parseFloat(Q.get(k));
      return isFinite(v) && v > 0 ? v : d;
    },
    HK = num('herok', 1);
  const X = window.UltFX && window.UltFX.kit,
    TAU = Math.PI * 2,
    AFTER = 0.9;
  const C = {
    on: !Q.has('nohero') && !!X,
    need: Math.round(num('heropip', 3)),
    dur: 10,
    t0: 0.9,
    every: 0.5,
    hits: 16,
    finAt: 8.9,
    sky: 0.5 * HK,
    skyFin: 1 * HK,
    elite: 0.15, // 하늘 판: 적 최대 체력의 비율(강적은 × elite)
    bossHit: (0.14 * HK) / 16,
    bossFin: 0.1 * HK, // 보스전: 보스 최대 체력의 비율(연타 합 14% + 마무리 10%)
    inv: 0.6,
    clrSky: 700,
    clrBoss: 70,
    refund: 5,
    hold: 0.5
  }; // 무적 여유 · 적 탄 지우는 거리 · 이만큼 남기고 보스를 만나면 여의주를 돌려줌 · 끝난 뒤 카드 화면까지
  const ID = {
    // 그림 속 자리(0~1): 가슴 · 무기 든 손 · 얼굴. side = 컷인이 들어오는 쪽
    fire: { n: '화룡', rgb: '200,56,34', ch: [0.6, 0.275], hd: [0.31, 0.3], fc: [0.58, 0.158], side: -1 },
    water: !/[?&]water54(=|&|$)/.test(location.search) ? { n: '수룡', rgb: '44,96,168', ch: [0.58, 0.3], hd: [0.78, 0.17], fc: [0.6, 0.14], side: 1 } : { n: '수룡', rgb: '44,96,168', ch: [0.54, 0.283], hd: [0.81, 0.12], fc: [0.56, 0.2], side: 1 }, // v72c 새 옷 대체 그림 h_water72 의 가슴·보주·얼굴 자리
    elec: { n: '뇌룡', rgb: '214,156,30', ch: [0.575, 0.36], hd: [0.33, 0.1], fc: [0.53, 0.25], side: -1 },
    wind: { n: '풍룡', rgb: '46,132,96', ch: [0.59, 0.25], hd: [0.8, 0.2], fc: [0.57, 0.117], side: -1 },
    dark: !/[?&]dark52(=|&|$)/.test(location.search) ? { n: '흑룡', rgb: '84,52,116', ch: [0.59, 0.3], hd: [0.18, 0.42], fc: [0.54, 0.18], side: 1 } : { n: '흑룡', rgb: '84,52,116', ch: [0.51, 0.31], hd: [0.225, 0.26], fc: [0.54, 0.225], side: 1 }, // v72b 새 옷 대체 그림 h_dark72 의 가슴·손·얼굴 자리
    blue: { n: '청룡', rgb: '42,90,160', ch: [0.52, 0.3], hd: [0.82, 0.125], fc: [0.5, 0.18], side: -1 }
  };
  const OB = ['42,90,160', '196,52,36', '228,178,46', '246,242,230', '34,28,32'],
    INK = '26,20,16',
    PAPER = '#efe4cc';

  // ── 진행 (부르는 쪽이 걸음마다 step)
  const start = (id, g0) => ({ id, t: 0, n: 0, fin: false, g0, P: [], F: null });
  function step(h, dt, hit, fin) {
    h.t += dt;
    while (h.n < C.hits && h.t >= C.t0 + h.n * C.every - 1e-6) {
      h.P.push({ t: C.t0 + h.n * C.every, i: h.n, tg: hit(h.n) || [] });
      if (h.P.length > 2) h.P.shift();
      h.n++;
    }
    if (!h.fin && h.t >= C.finAt) {
      const r = fin();
      if (r) {
        h.fin = true;
        h.F = r;
      }
    } // 보스가 쉬는 중이면 끝나기 전까지 기다렸다 넣음
    return h.t >= C.dur;
  }
  function pick(list, n, i) {
    const out = [],
      L = list.length;
    for (let j = 0; j < Math.min(n, L); j++) {
      const e = list[(i * 7 + Math.floor((j * L) / n)) % L];
      out.push({ x: e.x, y: e.y });
    }
    return out;
  }

  // ── 그림: 고른 용 것만 받음. 못 받으면 용 그림 그대로 싸움
  const IM = {},
    SP = {};
  function get(o, id, f, key, must) {
    let n = 0;
    const go = () => {
      const im = new Image();
      im.onload = () => {
        o[key] = im;
      };
      im.onerror = () => {
        if (++n < 3) setTimeout(go, n * 800);
        else if (must && IM[id] === o) delete IM[id];
      };
      im.src = `assets/shoot/${f}_${f === 'h' && ((id === 'dark' && !/[?&]dark52(=|&|$)/.test(location.search)) || (id === 'water' && !/[?&]water54(=|&|$)/.test(location.search))) ? id + '72' : id}.webp` + (n ? '?r=' + n : ''); // v72b 흑룡 · v72c 수룡 새 옷 대체 그림
    };
    go();
  }
  function load(id) {
    if (!C.on || !ID[id] || IM[id]) return;
    get((IM[id] = { im: null }), id, 'h', 'im', true);
  }
  function more(id) {
    // 동작 컷 시트: 그 용이 화신을 쓸 때가 다 됐을 때만
    const o = IM[id];
    if (!o || o.more) return;
    o.more = 1;
    if (NEWH && READY[id]) wantNew(id); // 못 받으면 기본 자세로 싸움
  }
  const pic = (id) => (IM[id] && IM[id].im) || null;
  function sprite(id) {
    if (SP[id]) return SP[id];
    const im = pic(id);
    if (!im) return null;
    const h = 520,
      w = Math.round((h * im.width) / im.height),
      m = 6,
      mk = () => {
        const c = document.createElement('canvas');
        c.width = w + m * 2;
        c.height = h + m * 2;
        return c;
      };
    const tint = (col) => {
      const c = mk(),
        x = c.getContext('2d');
      x.drawImage(im, m, m, w, h);
      x.globalCompositeOperation = 'source-in';
      x.fillStyle = col;
      x.fillRect(0, 0, c.width, c.height);
      return c;
    };
    const p = tint('#f4ead2'),
      c = mk(),
      x = c.getContext('2d');
    for (let k = 0; k < 12; k++) x.drawImage(p, Math.cos((k * TAU) / 12) * 4, Math.sin((k * TAU) / 12) * 4); // 종이색 테: 어두운 배경·적 떼 속에서도 보이게
    x.drawImage(im, m, m, w, h);
    return (SP[id] = { c, ghost: tint(`rgb(${INK})`), w, h, m });
  }

  // ── 그리기 도구
  const ease = X && X.ease,
    cl = X && X.cl,
    hs = X && X.hs,
    N = X && X.N;
  const FH = 150,
    AR = 720 / 1080,
    SHOW = 0.8; // 화신 키(화면 1배 기준 px) · 그림 비율 · 전신이 나타나는 때(컷인이 걷힐 무렵)
  const at = (id, pos, U, key) => {
    const d = ID[id],
      H = FH * U;
    return [pos.x + (d[key][0] - d.ch[0]) * H * AR, pos.y + (d[key][1] - d.ch[1]) * H];
  };
  function cres(c, x, y, an, R, w, rgb, a, seed, o) {
    // 초승달 칼날
    const cx = x - Math.cos(an) * R,
      cy = y - Math.sin(an) * R;
    X.brush(c, X.arcPts(cx, cy, R, R, an - 1.05, an + 1.05, 14), w, `rgba(${rgb},${a})`, seed, Object.assign({ head: 0.5, tail: 0.5 }, o));
  }
  function streak(c, x1, y1, x2, y2, w, rgb, a, seed, U) {
    X.brush(c, X.seg(x1, y1, x2, y2, 7, 10 * U, seed), w, `rgba(${rgb},${a})`, seed, { head: 0.6, tail: 0.1 });
  }
  function splat(c, x, y, r, rgb, a, seed) {
    for (let j = 0; j < 6; j++) {
      const an = hs(seed, j) * TAU,
        l = r * (0.6 + 0.7 * hs(seed, j + 9)),
        ca = Math.cos(an),
        sa = Math.sin(an);
      X.brush(
        c,
        [
          [x + ca * r * 0.1, y + sa * r * 0.1],
          [x + ca * l * 0.55, y + sa * l * 0.55],
          [x + ca * l, y + sa * l]
        ],
        r * 0.3,
        `rgba(${rgb},${a})`,
        seed + j,
        { head: 0.1, tail: 0.7 }
      );
    }
  }
  function wave(x1, y1, an, L, amp, ph, n) {
    const p = [],
      ca = Math.cos(an),
      sa = Math.sin(an);
    for (let i = 0; i <= n; i++) {
      const d = (L * i) / n,
        o = Math.sin((i / n) * 7 + ph) * amp * (0.3 + i / n);
      p.push([x1 + ca * d - sa * o, y1 + sa * d + ca * o]);
    }
    return p;
  }
  const cut = (x1, y1, x2, y2, bow) => {
    const p = [],
      l = Math.hypot(x2 - x1, y2 - y1) || 1;
    for (let i = 0; i <= 22; i++) {
      const t = i / 22,
        o = Math.sin(Math.PI * t) * bow;
      p.push([x1 + (x2 - x1) * t - ((y2 - y1) / l) * o, y1 + (y2 - y1) * t + ((x2 - x1) / l) * o]);
    }
    return p;
  }; // 살짝 휜 칼자국
  const part = (pts, q) => pts.slice(0, Math.max(2, Math.ceil(pts.length * q)));

  // ── 용별 공격: 한 박(p)마다 한 벌. b = 몇 번째 연타(0·1·2), k = 박이 친 뒤 0~1, g = 옅어짐, T = 친 자리, o = 손끝
  const ATK = {
    fire(c, e) {
      const { v, U, b, k, g, T, o, p, M, dir } = e;
      if (b === 0) {
        // 불비
        for (let j = 0; j < T.length; j++) {
          const t = T[j],
            s = p.i * 9 + j,
            q = cl(k * 5, 0.25, 1),
            x1 = t.x + 130 * U,
            y1 = t.y - 330 * U,
            x2 = t.x + 130 * U * (1 - q),
            y2 = t.y - 330 * U * (1 - q);
          streak(c, x1, y1, x2, y2, 26 * U * (1 - k), '70,16,10', 0.6 * g, s, U);
          streak(c, x1, y1, x2, y2, 17 * U * (1 - k), '222,74,32', 0.95 * g, s + 1, U);
          if (q >= 1) {
            splat(c, t.x, t.y, 44 * U * (0.7 + k), '206,60,28', 0.85 * g, s);
            X.wash(c, t.x, t.y, 50 * U, 36 * U, '250,160,60', 0.7 * g);
          }
        }
      } else if (b === 1) {
        // 불꽃 검기 부채
        for (let j = -1; j <= 1; j++) {
          const an = dir + j * 0.62,
            d = 40 * U + ease(k) * 0.5 * M,
            x = o[0] + Math.cos(an) * d,
            y = o[1] + Math.sin(an) * d,
            R = (54 + 60 * k) * U;
          cres(c, x, y, an, R, 34 * U * (1 - k * 0.5), '80,18,10', 0.6 * g, j + 3);
          cres(c, x, y, an, R, 25 * U * (1 - k * 0.5), '214,64,30', 0.95 * g, j + 5, { dry: true, dots: 3 });
          cres(c, x - Math.cos(an) * 4 * U, y - Math.sin(an) * 4 * U, an, R, 8 * U, '252,180,70', 0.95 * g, j + 8);
        }
      } else {
        // 불기둥 줄
        for (let j = 0; j < 4; j++) {
          const x = v.x0 + v.w * (((p.i % 2) * 0.5 + j + 0.25) / 4),
            bot = v.y0 + v.h + 10 * U,
            h = v.h * (0.5 + 0.35 * hs(p.i, j)) * ease(k * 4),
            pts = [];
          for (let i = 0; i <= 9; i++) {
            const t = i / 9;
            pts.push([x + Math.sin(t * 5 + v.now * 8 + j * 2) * 18 * U * t, bot - h * t]);
          }
          X.brush(c, pts, 66 * U, `rgba(120,26,16,${0.5 * g})`, j + p.i, { head: 0.04, tail: 0.7, dry: true });
          X.brush(c, pts, 44 * U, `rgba(214,66,30,${0.8 * g})`, j + 20, { head: 0.04, tail: 0.75, dots: 3 });
          X.brush(c, pts.slice(0, 8), 15 * U, `rgba(252,176,66,${0.9 * g})`, j + 40, { head: 0.05, tail: 0.8 });
        }
      }
    },
    water(c, e) {
      const { v, U, b, k, g, T, p, M, pos } = e;
      if (b === 0) {
        // 물 비단 휘감기
        for (let j = 0; j < 3; j++) {
          const a0 = p.i * 1.3 + (j * TAU) / 3 + k * 2.6,
            r0 = (30 + 40 * k) * U,
            r1 = 90 * U + 0.34 * M * ease(k),
            pts = X.arcPts(pos.x, pos.y, r0, r1, a0, a0 + 3.2, 20);
          X.brush(c, pts, 34 * U * (1 - k * 0.4), `rgba(24,52,112,${0.8 * g})`, j + p.i, { head: 0.15, tail: 0.5 });
          X.brush(
            c,
            pts.map((q) => [q[0] + 5 * U, q[1] - 6 * U]),
            12 * U,
            `rgba(236,242,246,${0.95 * g})`,
            j + 12,
            { head: 0.2, tail: 0.5, dry: true, dots: 4 }
          );
        }
      } else if (b === 1) {
        // 물기둥
        for (let j = 0; j < T.length; j++) {
          const t = T[j],
            h = 210 * U * ease(k * 4),
            pts = [];
          for (let i = 0; i <= 7; i++) pts.push([t.x + Math.sin(i * 1.1 + v.now * 9 + j) * 7 * U, t.y + 24 * U - (h * i) / 7]);
          X.brush(c, pts, 48 * U * (1 - k * 0.3), `rgba(26,60,126,${0.8 * g})`, j + p.i, { head: 0.05, tail: 0.3 });
          X.brush(c, pts, 24 * U, `rgba(96,160,214,${0.85 * g})`, j + 9, { head: 0.05, tail: 0.3 });
          X.brush(
            c,
            pts.map((q) => [q[0] - 10 * U, q[1]]),
            6 * U,
            `rgba(244,248,250,${0.95 * g})`,
            j + 19,
            { head: 0.1, tail: 0.3, dry: true }
          );
          splat(c, t.x, t.y + 24 * U - h, 34 * U, '236,242,248', 0.9 * g, j + p.i);
          X.wash(c, t.x, t.y + 22 * U, 60 * U, 22 * U, '232,242,250', 0.8 * g);
        }
      } else {
        // 물창 비
        for (let j = 0; j < T.length + 3; j++) {
          const t = T[j] || { x: v.x0 + hs(p.i, j) * v.w, y: v.y0 + (0.2 + 0.6 * hs(j, p.i)) * v.h },
            q = cl(k * 6, 0.25, 1),
            x1 = t.x + 26 * U,
            y1 = t.y - 360 * U,
            x2 = t.x + 26 * U * (1 - q),
            y2 = t.y - 360 * U * (1 - q);
          streak(c, x1, y1, x2, y2, 22 * U * (1 - k * 0.6), '20,46,104', 0.8 * g, j + p.i, U);
          streak(c, x1, y1, x2, y2, 10 * U, '190,222,244', 0.95 * g, j + 8, U);
          if (q >= 1) splat(c, t.x, t.y, 38 * U * (0.6 + k), '206,230,246', 0.9 * g, j + p.i);
        }
      }
    },
    elec(c, e) {
      // 북소리마다 벼락 2 → 4 → 6줄기
      const { v, U, b, k, g, T, p, pos } = e,
        n = 2 + b * 2,
        r = (46 + 190 * ease(k)) * U;
      for (const [w, rgb, a] of [
        [13, INK, 0.6],
        [6, '240,190,60', 0.9]
      ])
        X.brush(c, X.arcPts(pos.x, pos.y, r, r, p.i, p.i + 5.6, 26), w * U * (1 - k * 0.5), `rgba(${rgb},${a * g})`, p.i, {
          head: 0.1,
          tail: 0.4,
          dry: true
        });
      for (let j = 0; j < n; j++) {
        const t = T[j] || { x: v.x0 + (0.1 + 0.8 * hs(p.i, j)) * v.w, y: v.y0 + (0.25 + 0.5 * hs(j, p.i + 2)) * v.h },
          fl = k < 0.5 ? 1 : 0.6 + 0.4 * Math.sin(v.now * 40 + j);
        X.bolt(
          c,
          t.x + (hs(p.i, j + 4) - 0.5) * 170 * U,
          v.y0 - 20 * U,
          t.x,
          t.y,
          (28 + b * 5) * U * (1 - k * 0.4),
          g * fl,
          p.i * 13 + j,
          U
        );
        X.wash(c, t.x, t.y, 60 * U, 40 * U, '246,210,90', 0.65 * g);
        splat(c, t.x, t.y, 30 * U * (0.6 + k), INK, 0.6 * g, p.i + j);
      }
    },
    wind(c, e) {
      const { v, U, b, k, g, o, p, M, dir, pos, S } = e;
      if (b === 0) {
        // 부채 바람 칼날
        for (let j = 0; j < 4; j++) {
          const an = dir + (j - 1.5) * 0.5,
            d = 30 * U + ease(k) * 0.62 * M,
            x = o[0] + Math.cos(an) * d,
            y = o[1] + Math.sin(an) * d,
            R = (44 + 70 * k) * U;
          cres(c, x, y, an, R, 20 * U * (1 - k * 0.5), '24,84,62', 0.75 * g, j, { dry: true });
          cres(c, x - Math.cos(an) * 9 * U, y - Math.sin(an) * 9 * U, an, R * 0.9, 8 * U, '232,244,234', 0.95 * g, j + 6);
        }
      } else if (b === 1) {
        // 댓잎 폭풍
        for (let j = 0; j < 3; j++) {
          const a0 = p.i * 2 + j * 2.1 + k * 3,
            r = (0.14 + 0.34 * ease(k)) * M * (0.8 + 0.2 * j);
          X.brush(c, X.arcPts(pos.x, pos.y, r * 0.8, r, a0, a0 + 2.4, 18), 20 * U * (1 - k * 0.4), `rgba(40,116,88,${0.7 * g})`, j + p.i, {
            head: 0.15,
            tail: 0.6,
            dry: true
          });
        }
        for (let j = 0, n = N(26, 9); j < n; j++) {
          const an = hs(j, p.i) * TAU + k * 3.4,
            r = (0.06 + 0.5 * ease(k) * (0.5 + 0.5 * hs(p.i, j))) * M;
          X.leaf(
            c,
            pos.x + Math.cos(an) * r,
            pos.y + Math.sin(an) * r,
            an + 1.9 + k * 4,
            (12 + 8 * hs(j, 5)) * U,
            `rgba(${j % 3 ? '62,138,78' : '150,180,90'},${0.95 * g})`,
            U
          );
        }
      } else {
        // 쌍회오리
        for (const sd of [-1, 1]) {
          const x = pos.x + sd * (50 + 90 * k) * U,
            y = pos.y - 40 * U - ease(k) * 0.3 * M,
            R = (54 + 40 * k) * U;
          X.cell(c, S.A, ((v.now * 12) | 0) % 4, 3, x, y, R * 2.8, R * 2.8, 0.75 * g, sd * v.now * 8);
          for (let j = 0; j < 3; j++) {
            const a0 = sd * v.now * 8 + j * 2.1;
            X.brush(
              c,
              X.arcPts(x, y, R * (0.6 + j * 0.25), R * (0.75 + j * 0.25), a0, a0 + sd * 3.4, 18),
              12 * U,
              `rgba(${j === 1 ? '226,240,230' : '30,98,74'},${0.8 * g})`,
              j + p.i,
              { head: 0.1, tail: 0.5, dry: true }
            );
          }
        }
      }
    },
    dark(c, e) {
      const { v, U, b, k, g, T, o, p, M, dir } = e;
      if (b === 0) {
        // 먹 초승달 칼날
        for (let j = 0; j < 3; j++) {
          const an = dir + (j - 1) * 0.7,
            d = 30 * U + ease(k) * 0.52 * M,
            x = o[0] + Math.cos(an) * d,
            y = o[1] + Math.sin(an) * d,
            R = (58 + 50 * k) * U;
          cres(c, x, y, an, R, 40 * U * (1 - k * 0.5), '24,18,32', 0.85 * g, j, { dry: true, dots: 4 });
          cres(c, x - Math.cos(an) * 14 * U, y - Math.sin(an) * 14 * U, an, R * 0.92, 5 * U, '244,240,230', 0.95 * g, j + 4);
        }
      } else if (b === 1) {
        // 바닥의 먹 손길
        for (let j = 0; j < T.length; j++) {
          const t = T[j],
            q = ease(k * 4),
            s = p.i * 5 + j,
            by = t.y + 40 * U;
          X.wash(c, t.x, t.y + 34 * U, 62 * U, 26 * U, '20,16,24', 0.85 * g);
          for (let f = 0; f < 5; f++) {
            const dx = (f - 2) * 17 * U,
              h = (74 + 30 * (2 - Math.abs(f - 2)) + 16 * hs(s, f)) * U * q;
            X.brush(
              c,
              [
                [t.x + dx * 0.5, by],
                [t.x + dx * 1.2, by - h * 0.4],
                [t.x + dx * 1.35, by - h * 0.75],
                [t.x + dx * 0.7, by - h]
              ],
              17 * U,
              `rgba(${f % 2 ? '70,44,100' : '24,18,32'},${0.9 * g})`,
              s + f,
              { head: 0.05, tail: 0.55 }
            );
          }
        }
      } else {
        // 먹비
        for (let j = 0; j < T.length + 5; j++) {
          const t = T[j] || { x: v.x0 + hs(p.i, j) * v.w, y: v.y0 + (0.15 + 0.75 * hs(j, p.i)) * v.h },
            q = cl(k * 6, 0.25, 1);
          streak(
            c,
            t.x,
            t.y - 400 * U,
            t.x,
            t.y - 400 * U * (1 - q),
            (j % 3 ? 14 : 26) * U * (1 - k * 0.5),
            j % 4 === 3 ? '84,52,116' : '20,16,24',
            0.85 * g,
            j + p.i,
            U
          );
          if (q >= 1) {
            X.wash(c, t.x, t.y, 46 * U * (0.7 + k), 34 * U * (0.7 + k), '24,18,30', 0.75 * g);
            splat(c, t.x, t.y, 34 * U, '24,18,30', 0.8 * g, j + p.i);
          }
        }
      }
    },
    blue(c, e) {
      const { v, U, b, k, g, T, o, p, M, dir, pos } = e;
      if (b === 0) {
        // 오방색 구슬이 한 색씩
        const rgb = OB[p.i % 5];
        for (let j = 0; j < T.length; j++) {
          const t = T[j],
            q = cl(k * 6, 0.3, 1),
            x = o[0] + (t.x - o[0]) * q,
            y = o[1] + (t.y - o[1]) * q,
            L = X.seg(o[0], o[1], x, y, 8, 22 * U, p.i + j);
          X.brush(c, L, 22 * U * (1 - k * 0.6), `rgba(${INK},${0.35 * g})`, j, { head: 0.6, tail: 0.1 });
          X.brush(c, L, 14 * U * (1 - k * 0.6), `rgba(${rgb},${0.95 * g})`, j, { head: 0.6, tail: 0.1 });
          c.fillStyle = `rgba(${INK},${0.8 * g})`;
          c.beginPath();
          c.arc(x, y, 15 * U, 0, TAU);
          c.fill();
          c.fillStyle = `rgba(${rgb},${g})`;
          c.beginPath();
          c.arc(x, y, 12.5 * U, 0, TAU);
          c.fill();
          if (q >= 1) splat(c, x, y, 46 * U * (0.6 + k), rgb, 0.85 * g, p.i + j);
        }
      } else if (b === 1) {
        // 다섯 갈래
        for (let j = 0; j < 5; j++) {
          const pts = part(wave(o[0], o[1], dir + (j - 2) * 0.36, 0.85 * M, 22 * U, v.now * 9 + j * 1.3, 18), ease(k * 4));
          X.brush(c, pts, 30 * U * (1 - k * 0.4), `rgba(${INK},${0.35 * g})`, j, { head: 0.05, tail: 0.3 });
          X.brush(c, pts, 21 * U * (1 - k * 0.4), `rgba(${OB[j]},${0.92 * g})`, j + 9, { head: 0.05, tail: 0.3, dry: true, dots: 3 });
        }
      } else {
        // 오색 고리
        for (let j = 0; j < 5; j++) {
          const q = ease(cl(k * 1.3 - j * 0.07, 0, 1)),
            r = (30 * U + q * 0.56 * M) * (1 - j * 0.11),
            a0 = p.i + j * 1.26 + v.now * 2;
          if (q > 0)
            X.brush(c, X.arcPts(pos.x, pos.y, r, r, a0, a0 + 5.5, 30), 18 * U * (1 - k * 0.5), `rgba(${OB[j]},${0.9 * g})`, j + p.i, {
              head: 0.1,
              tail: 0.4,
              dry: true
            });
        }
      }
    }
  };
  // ── 마무리: a = 시작 뒤 초, q = 획이 그어진 정도, g = 옅어짐
  const FIN = {
    fire(c, e) {
      // 화면을 사선으로 가르는 불 칼자국
      const { v, U, q, g } = e,
        L = part(cut(v.x0 - 30 * U, v.y0 + v.h * 0.86, v.x0 + v.w + 30 * U, v.y0 + v.h * 0.1, -70 * U), q);
      for (const [w, rgb, a] of [
        [120, '60,14,8', 0.85],
        [86, '206,52,26', 0.95],
        [34, '250,150,50', 0.95],
        [10, '255,236,190', 0.95]
      ])
        X.brush(c, L, w * U * (0.4 + 0.6 * g), `rgba(${rgb},${a * g})`, w, {
          head: 0.12,
          tail: 0.3,
          dry: w === 86,
          dots: w === 86 ? 8 : 0
        });
      X.embers(c, v, U, g, N(26, 8), 0.8);
    },
    water(c, e) {
      // 청해파 큰 해일
      const s = { t: 1, rise: 1, dur: 2, line: e.v.y0 + e.v.h * (1.1 - 1.45 * cl(e.a / 0.95, 0, 1)), A: e.S.A };
      X.water(c, e.v, s, e.U, 1, 'main');
      X.water(c, e.v, s, e.U, 1, 'fx');
    },
    elec(c, e) {
      // 화면 가득 가지 번개
      const { v, U, q, g, pos, M } = e;
      for (let j = 0; j < 9; j++) {
        const x = v.x0 + ((j + 0.5) / 9) * v.w,
          y = v.y0 + v.h * (0.35 + 0.6 * hs(j, 3)) * q,
          m = v.x0 + v.w * 0.5;
        X.bolt(
          c,
          m + (x - m) * 0.35,
          v.y0 - 20 * U,
          x,
          y,
          (30 + 22 * hs(j, 8)) * U,
          g * (0.75 + 0.25 * Math.sin(v.now * 50 + j * 2)),
          j * 31 + 7,
          U
        );
      }
      for (let j = 0; j < 6; j++) {
        const an = (j * TAU) / 6 + 0.4,
          L = 0.4 * M * q;
        X.bolt(c, pos.x, pos.y, pos.x + Math.cos(an) * L, pos.y + Math.sin(an) * L, 20 * U, g * 0.85, j * 17 + 90, U);
      }
    },
    wind(c, e) {
      // 한 줄로 베는 바람
      const { v, U, q, g, a } = e,
        y = e.ty,
        L = part(cut(v.x0 - 30 * U, y + 26 * U, v.x0 + v.w + 30 * U, y - 26 * U, -18 * U), q);
      for (const [w, rgb, al, dy] of [
        [64, '30,98,74', 0.8, 0],
        [40, '150,200,170', 0.8, 0],
        [12, '255,255,250', 1, 0],
        [7, '24,60,46', 0.8, 44],
        [7, '24,60,46', 0.8, -44]
      ])
        X.brush(
          c,
          L.map((p) => [p[0], p[1] + dy * U]),
          w * U * (0.35 + 0.65 * g),
          `rgba(${rgb},${al * g})`,
          w + dy,
          { head: 0.15, tail: 0.35, dry: w === 64 }
        );
      for (let j = 0, n = N(30, 10); j < n; j++) {
        const sd = j % 2 ? 1 : -1;
        X.leaf(
          c,
          v.x0 + hs(j, 21) * v.w + a * 120 * U,
          y + sd * (14 + a * 260 * hs(j, 22)) * U,
          j + a * 7,
          (11 + 8 * hs(j, 23)) * U,
          `rgba(62,138,78,${0.95 * g})`,
          U
        );
      }
    },
    dark(c, e) {
      // 먹에 잠긴 화면을 흰 초승달만 벰
      const { v, U, q, g } = e,
        R = 0.47 * Math.min(v.w, v.h),
        pts = part(X.arcPts(v.x0 + v.w * 0.5, v.y0 + v.h * 0.42, R, R, -3.3, 0.5, 28), q);
      X.brush(c, pts, 92 * U * (0.4 + 0.6 * g), `rgba(84,52,116,${0.8 * g})`, 3, { head: 0.5, tail: 0.5, dry: true, dots: 6 });
      X.brush(c, pts, 62 * U * (0.4 + 0.6 * g), `rgba(248,244,232,${g})`, 4, { head: 0.5, tail: 0.5 });
    },
    blue(c, e) {
      // 오색 다섯 줄기(청룡 그림자는 main 층)
      const { v, U, q, g } = e;
      for (let j = 0; j < 5; j++) {
        const pts = part(
          wave(
            v.x0 - 20 * U,
            v.y0 + v.h * (0.95 - j * 0.035),
            -Math.atan2(v.h * 0.85, v.w),
            Math.hypot(v.w, v.h),
            34 * U,
            v.now * 8 + j * 1.26,
            22
          ),
          q
        );
        X.brush(c, pts, 34 * U * (0.4 + 0.6 * g), `rgba(${OB[j]},${0.92 * g})`, j + 41, { head: 0.05, tail: 0.25, dry: true });
      }
    }
  };
  const FILL = { fire: '214,74,34', water: '30,70,140', elec: '246,206,90', wind: '120,180,140', dark: '18,14,22', blue: '70,120,190' };

  function beats(h, v, pos, S) {
    // 지금 보이는 박들
    const U = v.u,
      M = Math.max(v.w, v.h),
      out = [];
    for (const p of h.P) {
      const a = h.t - p.t;
      if (a < 0 || a > 0.9) continue;
      const k = a / 0.9,
        T = p.tg.length
          ? p.tg
          : [0, 1, 2].map((j) => ({ x: v.x0 + (0.15 + 0.7 * hs(p.i, j + 60)) * v.w, y: v.y0 + (0.15 + 0.5 * hs(j, p.i + 60)) * v.h }));
      out.push({
        v,
        U,
        M,
        pos,
        o: at(h.id, pos, U, 'hd'),
        S,
        p,
        T,
        k,
        g: 1 - k * k,
        b: p.i < 5 ? 0 : p.i < 10 ? 1 : 2,
        dir: v.mode === 'boss' ? -Math.PI / 2 : -Math.PI / 2 + p.i * 2.4
      }); // 보스전은 위로, 하늘 판은 박마다 다른 쪽으로
    }
    return out;
  }
  function finOf(h, v, pos, S) {
    // 획이 그어지는 0.25초 끝(8.9초)에 피해가 들어감
    const a = h.t - 8.65;
    if (a < 0 || a > 1.15) return null;
    return {
      v,
      U: v.u,
      M: Math.max(v.w, v.h),
      pos,
      S,
      a,
      q: ease(a / 0.25),
      g: 1 - Math.pow(cl((a - 0.35) / 0.8, 0, 1), 1.5),
      ty: h.F && h.F[0] && v.mode === 'boss' ? h.F[0].y : v.y0 + v.h * (v.mode === 'boss' ? 0.25 : 0.4)
    };
  }

  // ── v52 먹그림 화신: 동작 컷 + 적 쪽으로 파고들며 큰 붓 획. 그리기만 — 돌진도 그림만 움직이고 실제 자리(고리)는 그대로.
  //    컷·자리표 = pack_hero.py. 그림을 다 받기 전에 시작했거나 못 받으면 기본 자세(h_ 그림)로 싸움(시작할 때 정함)
  const NEWH = !!(X && window.UltFX.art),
    READY = { dark: 1, fire: 1, water: 1, elec: 1, wind: 1, blue: 1 },
    HC = {
      common: {
        'S1_1': [450, 794, 712, 394],
        'S1_2': [514, 0, 684, 495],
        'S1_3': [435, 1575, 748, 225],
        'S2_1': [0, 1230, 1021, 343],
        'S2_2': [1023, 1230, 985, 304],
        'S3_1': [0, 794, 448, 434],
        'S3_2': [1200, 0, 447, 447],
        'S3_3': [0, 1575, 433, 229],
        'S4_1': [0, 0, 512, 792]
      },
      dark: {
        'z': 1.5,
        'T1': [1781, 2165, 392, 394, 214.5, 383.2],
        'T2': [864, 2165, 394, 413, 214.5, 395.2],
        'T3': [0, 2165, 389, 418, 210.0, 388.5],
        'T4': [1162, 732, 388, 520, 255.0, 517.5],
        'T5': [789, 732, 371, 521, 252.0, 518.2],
        'A1': [0, 1258, 455, 476, 325.2, 463.1],
        'A2': [1826, 1258, 454, 433, 344.9, 421.3],
        'A3': [1260, 2165, 519, 398, 257.5, 387.5],
        'A4': [1335, 1736, 534, 424, 238.6, 412.6],
        'A5': [532, 1736, 495, 426, 233.9, 414.2],
        'A6': [930, 0, 396, 546, 255.9, 538.7],
        'B1': [467, 2585, 424, 302, 313.5, 286.5],
        'B2': [0, 2585, 465, 338, 321.0, 327.0],
        'B3': [391, 2165, 471, 416, 234.0, 407.2],
        'B4': [482, 0, 446, 559, 219.0, 552.8],
        'B5': [0, 732, 437, 524, 208.5, 515.2],
        'B6': [1328, 0, 360, 536, 222.0, 531.0],
        'C1': [1029, 1736, 304, 425, 195.0, 420.0],
        'C2': [1871, 1736, 487, 421, 287.2, 412.5],
        'C3': [0, 1736, 530, 427, 234.0, 420.0],
        'C4': [1552, 732, 422, 508, 280.5, 501.8],
        'I1': [439, 732, 348, 524, 222.8, 517.5],
        'I2': [2063, 0, 356, 525, 233.2, 518.2],
        'F1': [1976, 732, 399, 495, 256.3, 485.8],
        'F2': [457, 1258, 353, 467, 267.0, 498.0],
        'F3': [812, 1258, 462, 458, 275.4, 476.6],
        'F4': [1276, 1258, 548, 438, 337.4, 413.1],
        'F5': [1690, 0, 371, 530, 250.9, 523.3],
        'K': [0, 0, 480, 730, 0, 0]
      },
      water72: {
        'z': 1.5,
        'T1': [763, 2156, 429, 405, 254.6, 379.9],
        'T2': [1194, 2156, 431, 357, 284.8, 339.4],
        'T3': [407, 2156, 354, 429, 245.2, 423.3],
        'T4': [2089, 0, 378, 500, 246.0, 496.7],
        'T5': [1311, 0, 396, 503, 251.3, 498.2],
        'A1': [382, 1687, 342, 465, 215.6, 462.0],
        'A2': [1114, 1687, 432, 464, 284.8, 460.5],
        'A3': [1548, 1687, 520, 463, 250.5, 459.8],
        'A4': [1576, 714, 510, 481, 235.3, 477.8],
        'A5': [1116, 714, 458, 482, 306.3, 477.8],
        'A6': [697, 1205, 375, 479, 242.5, 474.8],
        'B1': [1514, 1205, 340, 470, 223.5, 467.2],
        'B2': [1856, 1205, 339, 470, 219.2, 467.2],
        'B3': [0, 714, 358, 489, 224.0, 485.2],
        'B4': [1709, 0, 378, 503, 237.2, 500.0],
        'B5': [0, 1205, 345, 480, 222.9, 475.8],
        'B6': [347, 1205, 348, 480, 222.5, 476.6],
        'C1': [726, 1687, 386, 465, 272.3, 462.3],
        'C2': [0, 2156, 405, 452, 227.6, 447.5],
        'C3': [2070, 1687, 408, 460, 230.9, 457.1],
        'C4': [2088, 714, 392, 481, 223.1, 478.5],
        'I1': [733, 714, 381, 484, 240.6, 480.0],
        'I2': [360, 714, 371, 486, 234.2, 481.5],
        'F1': [2197, 1205, 345, 469, 233.0, 466.9],
        'F2': [0, 1687, 380, 467, 232.7, 459.8],
        'F3': [1074, 1205, 438, 471, 243.5, 467.7],
        'F4': [482, 0, 426, 516, 266.0, 512.9],
        'F5': [910, 0, 399, 509, 260.5, 505.0],
        'K': [0, 0, 480, 712, 0, 0]
      }, // v72c 수룡 새 옷 시트(tools_v72c/pack72c.py, 발 y = 치마 단 바닥)
      dark72: {
        'z': 1.5,
        'T1': [899, 2148, 378, 400, 209.8, 396.8],
        'T2': [1279, 2148, 376, 400, 228.6, 393.8],
        'T3': [503, 2148, 394, 401, 233.7, 393.8],
        'T4': [2093, 0, 366, 516, 235.8, 510.8],
        'T5': [1180, 738, 352, 513, 223.2, 508.5],
        'A1': [0, 1255, 447, 463, 306.9, 459.7],
        'A2': [1841, 1255, 464, 428, 291.6, 425.1],
        'A3': [1657, 2148, 524, 393, 258.3, 389.6],
        'A4': [1348, 1720, 527, 418, 253.8, 415.8],
        'A5': [0, 2148, 501, 414, 253.8, 410.4],
        'A6': [1313, 0, 387, 525, 252.7, 522.1],
        'B1': [487, 2564, 453, 303, 337.4, 296.9],
        'B2': [0, 2564, 485, 342, 349.6, 336.4],
        'B3': [1877, 1720, 477, 416, 243.5, 411.5],
        'B4': [482, 0, 455, 541, 238.3, 537.6],
        'B5': [722, 738, 456, 514, 226.8, 510.2],
        'B6': [939, 0, 372, 532, 232.0, 528.5],
        'C1': [0, 1720, 332, 426, 214.8, 422.8],
        'C2': [334, 1720, 482, 421, 273.5, 417.7],
        'C3': [818, 1720, 528, 420, 273.0, 415.5],
        'C4': [1534, 738, 437, 505, 269.8, 502.3],
        'I1': [0, 738, 356, 515, 225.1, 511.8],
        'I2': [358, 738, 362, 515, 231.2, 512.5],
        'F1': [1973, 738, 409, 481, 248.8, 478.1],
        'F2': [1460, 1255, 379, 433, 238.7, 491.9],
        'F3': [449, 1255, 475, 459, 237.3, 455.9],
        'F4': [926, 1255, 532, 435, 305.8, 432.2],
        'F5': [1702, 0, 389, 525, 251.0, 521.0],
        'K': [0, 0, 480, 736, 0, 0]
      }, // v72b 흑룡 새 옷 시트(tools_v72b/pack72.py, 발 y = 치마 단 바닥)
      fire: {
        'z': 1.5,
        'T1': [880, 2155, 422, 428, 214.0, 387.0],
        'T2': [448, 2155, 430, 433, 252.6, 419.2],
        'T3': [2063, 1701, 423, 440, 253.5, 427.5],
        'T4': [837, 0, 406, 520, 245.5, 517.5],
        'T5': [1245, 0, 340, 519, 232.5, 516.8],
        'A1': [1117, 1234, 433, 457, 294.7, 454.5],
        'A2': [1712, 2155, 454, 415, 328.7, 412.5],
        'A3': [0, 2155, 446, 440, 247.6, 438.0],
        'A4': [1545, 1701, 516, 442, 244.4, 439.5],
        'A5': [1041, 1701, 502, 446, 261.3, 444.0],
        'A6': [1552, 716, 332, 482, 229.6, 478.5],
        'B1': [448, 2597, 438, 332, 328.3, 329.2],
        'B2': [0, 2597, 446, 380, 326.7, 378.0],
        'B3': [1304, 2155, 406, 416, 254.4, 413.2],
        'B4': [482, 0, 353, 547, 243.1, 544.5],
        'B5': [1093, 716, 457, 486, 236.4, 483.8],
        'B6': [464, 716, 315, 502, 213.3, 499.5],
        'C1': [381, 1234, 312, 464, 218.1, 461.2],
        'C2': [695, 1234, 420, 460, 256.4, 459.0],
        'C3': [0, 1701, 571, 452, 272.3, 450.0],
        'C4': [0, 716, 462, 516, 288.9, 513.8],
        'I1': [1587, 0, 307, 518, 204.5, 515.2],
        'I2': [1896, 0, 370, 517, 224.4, 514.5],
        'F1': [1886, 716, 416, 476, 250.0, 473.2],
        'F2': [0, 1234, 379, 465, 286.7, 460.5],
        'F3': [1552, 1234, 478, 455, 256.7, 453.8],
        'F4': [573, 1701, 466, 451, 287.1, 447.0],
        'F5': [781, 716, 310, 500, 223.5, 497.2],
        'K': [0, 0, 480, 714, 0, 0]
      },
      wind: {
        'z': 1.5,
        'T1': [417, 2174, 404, 442, 289.8, 417.0],
        'T2': [1263, 2174, 415, 408, 276.6, 401.2],
        'T3': [1377, 1707, 425, 452, 248.3, 448.5],
        'T4': [0, 711, 396, 508, 252.6, 506.2],
        'T5': [1908, 0, 323, 510, 196.5, 507.8],
        'A1': [0, 1707, 408, 465, 274.2, 462.0],
        'A2': [0, 2174, 415, 446, 284.9, 442.5],
        'A3': [410, 1707, 453, 464, 236.2, 459.8],
        'A4': [522, 1221, 518, 482, 248.6, 479.2],
        'A5': [0, 1221, 520, 484, 239.6, 479.2],
        'A6': [1531, 711, 314, 501, 196.2, 495.8],
        'B1': [528, 2622, 358, 344, 247.5, 340.5],
        'B2': [1680, 2174, 410, 405, 264.7, 402.0],
        'B3': [823, 2174, 438, 426, 252.3, 423.0],
        'B4': [482, 0, 448, 558, 250.7, 555.8],
        'B5': [398, 711, 435, 508, 241.0, 505.5],
        'B6': [835, 711, 330, 505, 210.4, 502.5],
        'C1': [1492, 1221, 266, 472, 184.8, 470.2],
        'C2': [1760, 1221, 452, 468, 311.3, 465.8],
        'C3': [865, 1707, 510, 464, 301.8, 461.2],
        'C4': [1167, 711, 362, 502, 235.4, 501.0],
        'I1': [932, 0, 324, 520, 205.3, 518.2],
        'I2': [1258, 0, 330, 518, 214.0, 516.0],
        'F1': [1847, 711, 426, 486, 258.0, 483.8],
        'F2': [1042, 1221, 448, 473, 233.4, 468.0],
        'F3': [1804, 1707, 464, 448, 213.9, 444.0],
        'F4': [0, 2622, 526, 398, 300.2, 395.2],
        'F5': [1590, 0, 316, 512, 195.2, 509.2],
        'K': [0, 0, 480, 709, 0, 0]
      },
      blue: {
        'z': 1.5,
        'T1': [0, 1690, 392, 458, 174.4, 406.5],
        'T2': [1648, 1690, 410, 442, 258.7, 429.8],
        'T3': [394, 1690, 404, 458, 247.0, 440.2],
        'T4': [2030, 0, 380, 489, 219.3, 487.5],
        'T5': [0, 722, 339, 488, 217.6, 486.0],
        'A1': [800, 1690, 358, 445, 259.8, 442.5],
        'A2': [844, 2150, 419, 431, 253.0, 429.0],
        'A3': [1160, 1690, 486, 443, 223.6, 441.0],
        'A4': [343, 1212, 541, 466, 238.6, 463.5],
        'A5': [1165, 722, 441, 481, 267.0, 478.5],
        'A6': [1660, 0, 368, 500, 224.5, 498.0],
        'B1': [0, 2150, 380, 434, 252.5, 432.0],
        'B2': [1774, 2150, 381, 399, 262.1, 396.0],
        'B3': [382, 2150, 460, 434, 259.7, 431.2],
        'B4': [482, 0, 382, 542, 217.2, 540.0],
        'B5': [1270, 0, 388, 502, 227.8, 499.5],
        'B6': [866, 0, 402, 506, 248.0, 504.0],
        'C1': [1820, 1212, 277, 460, 197.8, 457.5],
        'C2': [1375, 1212, 443, 461, 272.0, 459.0],
        'C3': [886, 1212, 487, 462, 278.2, 460.5],
        'C4': [2099, 1212, 454, 460, 221.5, 457.5],
        'I1': [341, 722, 454, 484, 317.3, 482.2],
        'I2': [797, 722, 366, 484, 225.9, 481.5],
        'F1': [1608, 722, 346, 481, 231.0, 474.0],
        'F2': [1956, 722, 340, 476, 224.4, 471.0],
        'F3': [2060, 1690, 370, 439, 226.5, 432.8],
        'F4': [1265, 2150, 507, 412, 268.6, 408.0],
        'F5': [0, 1212, 341, 476, 217.1, 469.5],
        'K': [0, 0, 480, 720, 0, 0]
      }
    };
  if (!/[?&]dark52(=|&|$)/.test(location.search)) HC.dark = HC.dark72; // v72b 흑룡 새 옷(?dark52 = 옛 v52 그림)
  const F54 = { water: !/[?&]water54(=|&|$)/.test(location.search) ? 'water72' : 'water54', elec: 'elec54', ...(!/[?&]dark52(=|&|$)/.test(location.search) ? { dark: 'dark72' } : {}) }; // v54 에 새로 그린 시트 · v72b 흑룡
  Object.assign(HC, window.HERO53.cells); // 그 자리표(js/hero53.js)
  if (!/[?&]water54(=|&|$)/.test(location.search)) HC.water = HC.water72; // v72c 수룡 새 옷(?water54 = 옛 v54 그림)
  const HI = {},
    HW = {},
    HT = {},
    ST = {},
    BODY = 305; // BODY = 그림 속 뿔~발 높이(1배 시트 px) = 화면에서 FH
  function fetchH(n) {
    return (
      HW[n] ||
      (HW[n] = new Promise((ok) => {
        let t = 0;
        const go = () => {
          const im = new Image();
          im.onload = () => {
            window.UltFX.unpack(im).then((b) => {
              HI[n] = b;
              ok(true);
            });
          };
          im.onerror = () => {
            if (++t < 3) setTimeout(go, t * 800);
            else ok(false);
          };
          im.src = `assets/shoot/hero_${F54[n] || n}.webp` + (t ? '?r=' + t : '');
        };
        go();
      }))
    );
  }
  function wantNew(id) {
    Promise.all([fetchH('common'), fetchH(id)]).then((r) => {
      if (!r[0] || !r[1]) return;
      const J = [() => window.UltFX.warmUp(HI.common), () => window.UltFX.warmUp(HI[id])];
      for (const k of ['S1_1', 'S1_2', 'S1_3', 'S2_1'])
        J.push(
          () => hTint('common', k, PAPERC),
          () => hTint('common', k, ID[id].rgb)
        );
      J.push(
        () => sheetTint(id, '244,236,214', 'halo'),
        () => sheetTint(id, INK, 'ghost')
      );
      const go = () => {
        const f = J.shift();
        if (f) {
          f();
          setTimeout(go, 40);
        }
      };
      setTimeout(go, 40);
    });
  } // 한 번에 하면 플레이 중에 0.1초 끊겨 한 장씩 나눠 만듦(0.5초쯤). 다 되기 전에 화신을 쓰면 기본 자세
  const hasNew = (id) => NEWH && !!READY[id] && !!HT[id + 'ghost'] && window.UltFX.ready(id),
    PAPERC = '246,240,224';
  function hTint(n, key, rgb) {
    const id = key + rgb;
    if (HT[id]) return HT[id];
    const q = HC[n][key],
      c = document.createElement('canvas');
    c.width = q[2] >> 1;
    c.height = q[3] >> 1;
    const x = c.getContext('2d');
    x.drawImage(HI[n], q[0], q[1], q[2], q[3], 0, 0, c.width, c.height);
    x.globalCompositeOperation = 'source-in';
    x.fillStyle = `rgb(${rgb})`;
    x.fillRect(0, 0, c.width, c.height);
    return (HT[id] = c);
  }
  function sheetTint(id, rgb, nm) {
    const im = HI[id],
      c = document.createElement('canvas');
    c.width = Math.round(im.width / 3 / HC[id].z);
    c.height = Math.round(im.height / 3 / HC[id].z);
    const x = c.getContext('2d');
    x.drawImage(im, 0, 0, c.width, c.height);
    x.globalCompositeOperation = 'source-in';
    x.fillStyle = `rgb(${rgb})`;
    x.fillRect(0, 0, c.width, c.height);
    HT[id + nm] = c;
  } // 잔상·종이 테용 작은 시트(작아서 테가 부드러움)
  // 공통 획: (x, y) 가운데, 폭 w, 기울기 an. q = 그어진 정도(왼쪽에서), my = 위아래 뒤집기, rev = 오른쪽에서 긋기
  function ink(c, key, x, y, w, an, a, q, my, rev, rgb, fat) {
    if (a <= 0.004 || q <= 0) return;
    const s = HC.common[key],
      h = (w * s[3]) / s[2],
      im = rgb ? hTint('common', key, rgb) : HI.common,
      k = rgb ? 0 : 1,
      sw = rgb ? im.width : s[2],
      sh = rgb ? im.height : s[3];
    c.save();
    c.globalAlpha = Math.min(1, a);
    c.translate(x, y);
    c.rotate(an);
    c.scale(fat || 1, (my ? -1 : 1) * (fat ? 1 + (fat - 1) * 3 : 1));
    const al0 = c.globalAlpha,
      sl = (u, d, al) => {
        c.globalAlpha = al0 * al;
        c.drawImage(im, s[0] * k + u * sw, s[1] * k, d * sw, sh, -w / 2 + u * w, -h / 2, d * w, h);
      };
    if (q >= 1) sl(0, 1, 1);
    else {
      const n = 5,
        e = Math.min(0.22, q * 0.6) / n;
      sl(rev ? 1 - q + e * n : 0, q - e * n, 1);
      for (let j = 0; j < n; j++) sl(rev ? 1 - q + e * (n - 1 - j) : q - e * (n - j), e, 1 - (j + 0.5) / n);
    }
    c.restore();
  } // 긋는 도중엔 앞 끝이 옅게 풀림
  const SPO = { S3_1: [0.06, 0.64], S3_2: [0.12, 0.6], S3_3: [0.04, 0.68] }; // 먹 튐이 터져 나오는 점
  function blot(c, i, x, y, w, an, a) {
    if (a <= 0.004) return;
    const key = 'S3_' + ((i % 3) + 1),
      s = HC.common[key],
      o = SPO[key],
      h = (w * s[3]) / s[2];
    c.save();
    c.globalAlpha = Math.min(1, a);
    c.translate(x, y);
    c.rotate(an);
    c.drawImage(HI.common, s[0], s[1], s[2], s[3], -o[0] * w, -o[1] * h, w, h);
    c.restore();
  }

  const SHIFT = [
      [0.07, ''],
      [0.2, 'T1'],
      [0.36, 'T2'],
      [0.52, 'T3'],
      [0.63, 'T4'],
      [0.74, 'T5']
    ],
    OUT = [
      [8.6, ''],
      [8.72, 'F1'],
      [8.84, 'F2'],
      [8.98, 'F3'],
      [9.34, 'F4'],
      [9.5, 'F5'],
      [9.6, 'T4'],
      [9.7, 'T3'],
      [9.8, 'T2'],
      [9.93, 'T1']
    ];


  // 컷인: 옆에 세로 족자가 펼쳐지고 상반신 + 낙관 化身. 가운데의 변신 동작을 가리지 않음
  function scroll(c, v, h, d, left) {
    const t = h.t,
      g = cl((0.92 - t) / 0.08, 0, 1);
    if (t < 0.08 || g <= 0) return;
    const U = v.u,
      s = HC.common.S4_1,
      K = HC[h.id].K,
      w = Math.min(156 * U, v.w * 0.41),
      hh = (w * s[3]) / s[2],
      q = ease((t - 0.08) / 0.22) * (1 - 0.9 * Math.pow(cl((t - 0.74) / 0.16, 0, 1), 2)),
      x = v.x0 + (left ? w / 2 + 8 * U : v.w - w / 2 - 8 * U),
      y0 = v.y0 + v.h * (v.mode === 'boss' ? 0.3 : 0.15),
      e = 0.075,
      ph = hh * (1 - 2 * e),
      vis = Math.max(2 * U, ph * q),
      yb = y0 + hh * e + vis;
    c.save();
    c.globalAlpha = g;
    c.translate(x, 0);
    const im = HI.common,
      part = (a, b, y, hy) => c.drawImage(im, s[0], s[1] + a * s[3], s[2], (b - a) * s[3], -w / 2, y, w, hy);
    c.fillStyle = `rgba(${INK},0.28)`;
    c.fillRect(-w * 0.43 + 5 * U, y0 + 6 * U, w * 0.86, hh * e + vis + 4 * U);
    part(e, e + (1 - 2 * e) * q, y0 + hh * e, vis);
    c.save();
    c.beginPath();
    c.rect(-w * 0.425, y0 + hh * e, w * 0.85, vis);
    c.clip();
    X.wash(c, 0, y0 + hh * 0.45, w * 0.5, hh * 0.42, d.rgb, 0.3);
    const kw = w * 0.92,
      kh = (kw * K[3]) / K[2],
      sl = (1 - ease((t - 0.12) / 0.25)) * 40 * U - (t - 0.3) * 8 * U;
    c.scale(left ? 1 : -1, 1);
    c.globalAlpha = g * cl((t - 0.1) / 0.1, 0, 1);
    c.drawImage(HI[h.id], K[0], K[1], K[2], K[3], -kw / 2 - sl, y0 + hh * 0.11, kw, kh);
    c.restore();
    part(0, e, y0, hh * e);
    part(1 - e, 1, yb, hh * e);
    const k = cl((t - 0.32) / 0.1, 0, 1);
    if (k > 0 && q > 0.8) {
      const sz = 36 * U,
        sc = 1 + 0.7 * (1 - ease(k)),
        sx = w * (left ? 0.27 : -0.27);
      c.save();
      c.translate(sx, y0 + hh * 0.76);
      c.rotate(-0.05);
      c.scale(sc, sc);
      c.globalAlpha = g * k;
      window.UltFX.art(c, 'C4_1', 0, 0, sz * 1.15, sz * 2, g * k, 0, false, '168,40,32');
      c.fillStyle = 'rgba(248,242,228,0.97)';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = `700 ${sz * 0.76}px serif`;
      c.fillText('化', 0, -sz * 0.42);
      c.fillText('身', 0, sz * 0.44);
      c.restore();
      c.globalAlpha = g * k;
      c.textAlign = 'center';
      c.font = `${17 * U}px Jua, sans-serif`;
      c.lineWidth = 4 * U;
      c.lineJoin = 'round';
      c.strokeStyle = PAPER;
      c.strokeText(d.n + ' 화신', 0, yb + hh * e + 16 * U);
      c.fillStyle = `rgb(${INK})`;
      c.fillText(d.n + ' 화신', 0, yb + hh * e + 16 * U);
    }
    c.restore();
  }
  function afterH(c, v, L) {
    const a = v.now - L.end;
    if (a < 0 || a > AFTER) return;
    const g = 1 - a / AFTER,
      U = v.u,
      z = (190 + 90 * ease(a / AFTER)) * U;
    window.UltFX.art(c, 'C3_2', L.x, L.y, z, z * 0.9, 0.6 * g * g, 1);
    X.wash(c, L.x, L.y, 110 * U, 100 * U, ID[L.id].rgb, 0.3 * g);
  }

  const N53 = NEWH ? window.HERO53({ X, C, HC, HI, HT, ID, ink, blot, hTint, scroll, FH, BODY, SHIFT, OUT }) : null;
  // ── 층: under · main(적 아래) / fx(적 위) / top(컷인 — 적 탄 아래). 전신은 body. S = { A 필살 그림 시트, D 용 시트 }
  const LAST = {},
    TR = {};
  function layer(c, name, v, h, pos, S) {
    if (!C.on) return;
    X.low(v.low);
    c.save();
    try {
      const U = v.u;
      let s = ST[v.mode];
      if (h && (!s || s.h !== h)) s = ST[v.mode] = { h, on: hasNew(h.id), aim: [] };
      if (!h) {
        // 여운
        const L = LAST[v.mode];
        if (!L || name !== 'fx') return;
        if (s && s.on) {
          afterH(c, v, L);
          return;
        }
        const a = v.now - L.end;
        if (a < 0 || a > AFTER) return;
        const g = 1 - a / AFTER;
        for (let i = 0, n = N(8, 4); i < n; i++) {
          const an = (i / n) * TAU + hs(i, 2),
            r = (40 + 90 * ease(a / AFTER)) * U;
          X.wash(c, L.x + Math.cos(an) * r, L.y + Math.sin(an) * r, 46 * U, 38 * U, i % 2 ? INK : ID[L.id].rgb, 0.4 * g);
        }
        return;
      }
      LAST[v.mode] = { id: h.id, x: pos.x, y: pos.y, end: v.now };
      more(h.id);
      if (s.on) {
        N53.layer(c, name, v, h, pos, S, s);
        return;
      }
      pos = inView(v, pos);
      const d = ID[h.id],
        t = h.t,
        f = cl((C.dur - t) / 0.4, 0, 1);
      if (name === 'under') {
        const a = v.low ? 0 : (t < 0.9 ? 0.35 * ease(t / 0.4) : 0.16 + 0.19 * Math.exp(-(t - 0.9) * 3)) * f;
        if (a > 0.004) {
          c.fillStyle = `rgba(${INK},${a.toFixed(3)})`;
          c.fillRect(v.x0, v.y0, v.w, v.h);
        }
        X.wash(c, pos.x, pos.y, 130 * U, 130 * U, d.rgb, 0.5 * f * cl(t / 0.4, 0, 1));
      } else if (name === 'main') {
        for (const e of beats(h, v, pos, S)) {
          const a = 0.16 * (1 - e.k) * (1 + e.b * 0.35);
          c.fillStyle = `rgba(${FILL[h.id]},${a.toFixed(3)})`;
          c.fillRect(v.x0, v.y0, v.w, v.h);
        } // 박마다 화면이 물듦(0.35 안)
        const F = finOf(h, v, pos, S);
        if (F) {
          const a = (h.id === 'dark' ? 0.55 : v.low ? 0.25 : 0.42) * cl(F.a / 0.12, 0, 1) * F.g;
          c.fillStyle = `rgba(${FILL[h.id]},${a.toFixed(3)})`;
          c.fillRect(v.x0, v.y0, v.w, v.h);
          if (h.id === 'blue' && S.D) {
            // 청룡 그림자가 화면을 가로지름
            const sil = X.silOf(S.D),
              q = cl(F.a / 1.1, 0, 1),
              H = F.M * 0.85,
              W = (H * sil.width) / sil.height;
            c.globalAlpha = 0.6 * Math.sin(Math.PI * q);
            c.translate(v.x0 + v.w * (1.25 * q - 0.1), v.y0 + v.h * (1.1 - 1.25 * q));
            c.rotate(Math.PI / 2 - Math.atan2(v.h, v.w));
            c.drawImage(sil, -W / 2, -H * 0.4, W, H);
          }
        }
      } else if (name === 'fx') {
        if (t < 0.75) {
          // 먹이 용에게 모임
          const q = ease(t / 0.6),
            M = Math.max(v.w, v.h) * 0.6;
          for (let i = 0, n = N(18, 8); i < n; i++) {
            const an = (i / n) * TAU + hs(i, 3) * 0.4 + q * 1.2,
              r1 = (0.6 + 0.4 * hs(i, 4)) * M * (1 - q) + 20 * U,
              r2 = r1 + (120 + 90 * hs(i, 5)) * U * (1 - q * 0.7);
            X.brush(
              c,
              X.arcPts(pos.x, pos.y, r2, r1, an - 0.5, an, 8),
              (18 + 10 * hs(i, 6)) * U,
              `rgba(${i % 3 ? INK : d.rgb},${0.8 * (1 - q * 0.3)})`,
              i + 7,
              { head: 0.5, tail: 0.15, dry: true }
            );
          }
        }
        for (const e of beats(h, v, pos, S)) ATK[h.id](c, e);
        const F = finOf(h, v, pos, S);
        if (F) FIN[h.id](c, F);
      } else if (name === 'top') cutin(c, v, h, d);
    } finally {
      c.restore();
    }
  }
  // v64: 새 동작 그림을 아직 못 받은 때(기본 자세)도 화면 안에 묶음
  const HOLD = !/[?&](hero63|v63)(=|&|$)/.test(location.search),
    inView = (v, p) =>
      HOLD
        ? { x: cl(p.x, v.x0 + 70 * v.u, v.x0 + v.w - 70 * v.u), y: cl(p.y, v.y0 + 60 * v.u, v.y0 + v.h - (v.mode === 'boss' ? 110 : 150) * v.u) }
        : p;
  // 용 대신 서 있는 화신. false = 아직/벌써 용(부르는 쪽이 용을 그림)
  // v64: 전에는 부르는 쪽이 화면 범위(x0·y0·w·h)를 안 넘겨 몸만 화면 밖으로 나갔음(효과는 묶임). ?hero63 이면 그때처럼 범위를 뺌
  function body(c, v, h, pos) {
    if (!HOLD) v = { mode: v.mode, u: v.u, now: v.now, low: v.low };
    const s0 = ST[v.mode];
    if (s0 && s0.h === h && s0.on) {
      X.low(v.low);
      return N53.body(c, v, h, pos, s0);
    }
    pos = inView(v, pos);
    const sp = sprite(h.id),
      t = h.t;
    if (!sp || t < SHOW || t > 9.85) return false;
    X.low(v.low);
    const U = v.u,
      d = ID[h.id],
      a = cl((t - SHOW) / 0.12, 0, 1),
      k = (FH * U) / sp.h,
      p = h.P[h.P.length - 1],
      ag = p ? t - p.t : 9,
      fa = t - 8.65,
      hit = ag < 0.3 ? 1 - ag / 0.3 : 0;
    const big =
      1 + 0.5 * (1 - ease(cl((t - SHOW) / 0.35, 0, 1))) + 0.06 * hit + (fa > 0 ? 0.14 * Math.sin(Math.PI * cl(fa / 0.8, 0, 1)) : 0);
    const x0 = pos.x,
      y0 = pos.y + Math.sin(v.now * 3.2) * 3 * U - hit * 7 * U;
    const put = (s, n, sc, im, px, py, al) => {
      c.save();
      c.globalAlpha = al;
      c.translate(px, py);
      c.rotate(Math.sin(v.now * 2.1) * 0.025 + hit * 0.05);
      c.scale(sc * big, sc * big);
      c.drawImage(im, -n[0] * s.w - s.m, -n[1] * s.h - s.m);
      c.restore();
    };
    X.wash(c, x0, y0, 78 * U, 92 * U, '244,236,214', 0.55 * a); // 뒤에 종이빛: 적 떼 속에서 윤곽이 묻히지 않게
    if (!v.low) {
      // 먹 잔상
      const L = TR[v.mode] || (TR[v.mode] = []);
      if (L.length && v.now < L[L.length - 1].t) L.length = 0;
      if (!L.length || v.now - L[L.length - 1].t > 0.05) {
        L.push({ x: x0, y: y0, t: v.now });
        if (L.length > 5) L.shift();
      }
      for (const q of L) {
        const m = Math.hypot(q.x - x0, q.y - y0);
        if (m > 4 * U && m < 260 * U && v.now - q.t < 0.3) put(sp, d.ch, k, sp.ghost, q.x, q.y, 0.16 * a);
      }
    }
    put(sp, d.ch, k, sp.c, x0, y0, a);
    if (t < SHOW + 0.5 || t > 9.5) {
      // 먹이 터지며 나타나고, 먹에 싸여 돌아감
      const g = t < SHOW + 0.5 ? 1 - (t - SHOW) / 0.5 : (t - 9.5) / 0.35;
      for (let i = 0; i < 7; i++) {
        const an = i * 0.9 + 0.3,
          r = (t < SHOW + 0.5 ? 30 + 100 * (1 - g) : 60 - 30 * g) * U;
        X.wash(c, x0 + Math.cos(an) * r, y0 + Math.sin(an) * r, 60 * U, 54 * U, INK, 0.85 * cl(g, 0, 1));
      }
    }
    return true;
  }
  // 컷인: 먹 테를 두른 종이 띠 안에 상반신 + 낙관 化身
  function cutin(c, v, h, d) {
    const t = h.t,
      im = pic(h.id),
      g = cl((0.98 - t) / 0.14, 0, 1),
      q = ease((t - 0.08) / 0.2);
    if (q <= 0 || g <= 0) return;
    const U = v.u,
      bh = v.h * 0.36,
      y0 = v.y0 + v.h * 0.22,
      cy = y0 + bh / 2,
      s = d.side,
      x0 = v.x0,
      w = v.w,
      E = [],
      B = [];
    for (let i = 0; i <= 14; i++) {
      const l = ((w + 40 * U) * q * i) / 14,
        x = s < 0 ? x0 - 20 * U + l : x0 + w + 20 * U - l,
        sl = -s * (i / 14 - 0.5) * 22 * U;
      E.push([x, y0 + (hs(i, 31) - 0.5) * 12 * U + sl]);
      B.push([x, y0 + bh + (hs(i, 32) - 0.5) * 12 * U + sl]);
    }
    c.globalAlpha = g;
    c.save();
    c.beginPath();
    c.moveTo(E[0][0], E[0][1]);
    for (const p of E) c.lineTo(p[0], p[1]);
    for (let i = 14; i >= 0; i--) c.lineTo(B[i][0], B[i][1]);
    c.closePath();
    c.fillStyle = PAPER;
    c.fill();
    c.clip();
    const gr = c.createLinearGradient(x0, 0, x0 + w, 0),
      a0 = `rgba(${d.rgb},0.75)`,
      a1 = `rgba(${d.rgb},0.12)`;
    gr.addColorStop(0, s < 0 ? a1 : a0);
    gr.addColorStop(1, s < 0 ? a0 : a1);
    c.fillStyle = gr;
    c.fillRect(x0, y0 - 20 * U, w, bh + 40 * U);
    for (let i = 0; i < 9; i++) {
      const y = y0 + hs(i, 34) * bh,
        x = x0 + hs(i, 35) * w - s * t * 260 * U;
      X.brush(c, X.seg(x, y, x + 190 * U, y - 12 * U, 5, 5 * U, i), (4 + 8 * hs(i, 36)) * U, `rgba(${i % 2 ? INK : d.rgb},0.35)`, i, {
        head: 0.2,
        tail: 0.6
      });
    } // 붓 결
    if (im) {
      const iw = w * 1.02,
        ih = (iw * im.height) / im.width,
        fx = x0 + w * (s < 0 ? 0.36 : 0.64) + s * w * 0.9 * (1 - ease((t - 0.14) / 0.22)) - s * (t - 0.3) * 18 * U;
      c.drawImage(im, fx - d.fc[0] * iw, cy - bh * 0.02 - d.fc[1] * ih, iw, ih);
    }
    c.restore();
    X.brush(c, E, 13 * U, `rgba(${INK},0.95)`, 3, { head: 0.04, tail: 0.2, dry: true });
    X.brush(c, B, 13 * U, `rgba(${INK},0.95)`, 5, { head: 0.04, tail: 0.2, dry: true });
    const k = cl((t - 0.3) / 0.12, 0, 1);
    if (k <= 0) return;
    const sz = Math.min(64 * U, w * 0.16),
      sc = 1 + 0.7 * (1 - ease(k));
    c.save();
    c.translate(x0 + w * (s < 0 ? 0.85 : 0.15), cy);
    c.rotate(-0.05);
    c.scale(sc, sc);
    c.globalAlpha = g * k;
    c.fillStyle = 'rgb(170,40,34)';
    c.fillRect(-sz / 2, -sz * 0.95, sz, sz * 1.9);
    c.fillStyle = 'rgba(248,242,228,0.97)';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `700 ${sz * 0.76}px serif`;
    c.fillText('化', 0, -sz * 0.42);
    c.fillText('身', 0, sz * 0.44);
    c.font = `${sz * 0.38}px Jua, sans-serif`;
    c.lineWidth = sz * 0.09;
    c.lineJoin = 'round';
    c.strokeStyle = PAPER;
    c.strokeText(d.n + ' 화신', 0, sz * 1.28);
    c.fillStyle = `rgb(${INK})`;
    c.fillText(d.n + ' 화신', 0, sz * 1.28);
    c.restore();
  }

  // ── 필살 버튼 위 여의주 · 변신 중 남은 시간 고리 (버튼 위에 얹는 투명 캔버스, 누르기는 버튼이 받음)
  function btn(b, st) {
    if (!C.on) return;
    let cv = b._hero;
    if (!cv) {
      cv = b._hero = document.createElement('canvas');
      Object.assign(cv.style, { position: 'absolute', pointerEvents: 'none', zIndex: 6 });
      b.after(cv);
    }
    if (st.pip >= (window.PH67.on ? 1 : C.need - 1) || st.t != null) more(st.id); /* v67: 첫 여의주부터(전: 하나 모자랄 때부터) */ // 여의주가 하나 모자랄 때부터 동작 컷 시트를 받아 둠
    const on = st.show && b.style.display !== 'none';
    cv.style.display = on ? 'block' : 'none';
    if (!on) return;
    const pu = st.ready ? 1 + 0.05 * (0.5 + 0.5 * Math.sin(st.now * 3.5)) : 1,
      tr = pu === 1 ? '' : `scale(${pu.toFixed(3)})`;
    if (b.style.transform !== tr) b.style.transform = tr; // 깜빡임 대신 천천히 커졌다 작아짐
    const bs = parseFloat(b.style.width) || 70,
      S = bs * 1.6,
      L = parseFloat(b.style.left) - (S - bs) / 2,
      T = parseFloat(b.style.top) - (S - bs) / 2;
    const key = [st.id, st.pip, st.ready ? 1 : 0, st.t == null ? -1 : (st.t * 20) | 0, bs, L, T].join();
    if (cv._k === key) return;
    cv._k = key;
    const px = Math.round(S * 3);
    if (cv.width !== px) cv.width = cv.height = px;
    Object.assign(cv.style, { width: S + 'px', height: S + 'px', left: L + 'px', top: T + 'px' });
    const c = cv.getContext('2d'),
      m = S / 2,
      R = bs / 2,
      rgb = ID[st.id].rgb;
    c.setTransform(px / S, 0, 0, px / S, 0, 0);
    c.clearRect(0, 0, S, S);
    if (st.t != null) {
      // 10초 고리. 마지막 2초는 빠르게 굵어졌다 가늘어짐
      const k = Math.max(0, 1 - st.t / C.dur),
        w = st.t > C.dur - 2 && ((st.t * 8) | 0) % 2 ? 0.14 : 0.09;
      c.beginPath();
      c.arc(m, m, R + bs * 0.06, -Math.PI / 2, -Math.PI / 2 + TAU * k);
      c.lineCap = 'round';
      c.strokeStyle = `rgba(${INK},0.9)`;
      c.lineWidth = bs * (w + 0.05);
      c.stroke();
      c.strokeStyle = `rgb(${rgb})`;
      c.lineWidth = bs * w;
      c.stroke();
      return;
    }
    if (st.ready) {
      c.strokeStyle = `rgb(${rgb})`;
      c.lineWidth = bs * 0.07;
      c.beginPath();
      c.arc(m, m, R + bs * 0.04, 0, TAU);
      c.stroke();
    }
    for (let i = 0; i < C.need; i++) {
      const an = -Math.PI / 2 + (i - (C.need - 1) / 2) * 0.62,
        x = m + Math.cos(an) * (R + bs * 0.04),
        y = m + Math.sin(an) * (R + bs * 0.04),
        r = bs * 0.11;
      c.fillStyle = `rgba(${INK},0.95)`;
      c.beginPath();
      c.arc(x, y, r * 1.22, 0, TAU);
      c.fill();
      c.fillStyle = i < st.pip ? `rgb(${rgb})` : '#e6dabf';
      c.beginPath();
      c.arc(x, y, r, 0, TAU);
      c.fill();
      if (i < st.pip) {
        c.fillStyle = 'rgba(255,250,236,0.9)';
        c.beginPath();
        c.arc(x - r * 0.32, y - r * 0.35, r * 0.3, 0, TAU);
        c.fill();
      }
    }
  }

  return {
    C,
    ID,
    get on() {
      return C.on;
    },
    start,
    step,
    pick,
    load,
    pic,
    layer,
    body,
    btn,
    ST, // 시험용: 그린 자리 읽기
    ready: (id) => hasNew(id)
  };
})();
