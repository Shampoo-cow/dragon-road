'use strict';
// v69: 청룡을 여섯 용 가운데 가장 화려하게. 그리기만 한다(판정·수치·게임 난수·효과 풀은 안 씀 → 같은 씨앗 결과 그대로).
//  (1) 별·획 가운데 일부는 청자색 속에 금빛 심(star54.js 가 SWAP 으로 바꿔 씀)  (2) 숨결: 큰 별똥 + 한 벌의 별을 잇는 선  (3) 용 꼬리를 따라오는 별자리
//  (4) 포효·별똥: 별끼리 이어짐  (5) 필살·화신: 큰 수묵 청룡.  그림 = tools/t380_star69_bake.py.  ?v68 = 전 모습
//  v70b(사용자 피드백): (5) 는 색을 뺀 '먹선 두른 용 그림자'로, (3) 꼬리 별과 화신 때 등 뒤를 도는 청룡은 뺌. ?long69 = v69·v70 모습. ?sh70=a|b = 그림자 안(윤곽만 / 윤곽+몇 가닥)
window.STAR69 = (() => {
  const U = window.UltFX,
    I = window.INK53,
    S = window.STAR54,
    on = !!(U && I && S && S.on && S.jade) && !/[?&]v([1-5]\d|6[0-8])(=|&|$)/.test(location.search);
  if (!on) return { on: false, ready: () => false, load: () => Promise.resolve(), cell: () => null };
  const LONG = /[?&]long69(=|&|$)/.test(location.search),
    SHV = (location.search.match(/[?&]sh70=([ab])/) || [])[1] || 'b'; // 그림자 안: a 윤곽만, b 윤곽+몇 가닥
  const { cl, ease, hs } = U.kit,
    TAU = Math.PI * 2,
    CELL = /*CELL69*/ {"drg0":[0,0,311,900],"drg1":[313,0,306,900],"gtail0":[621,0,240,512],"gtail1":[863,0,240,512],"gdrop0":[1105,0,96,256],"gdrop1":[1203,0,96,256],"gbig0":[1301,0,224,224],"gbig1":[0,902,224,224],"gbig2":[226,902,224,224],"gspl0":[452,902,192,192],"gspl1":[646,902,192,192],"garc0":[840,902,512,176],"garc1":[0,1128,512,176],"gdot0":[514,1128,128,128],"gdot1":[644,1128,128,128],"gshot0":[774,1128,192,128],"gshot1":[968,1128,192,128],"glg0":[0,1306,512,128],"glg1":[514,1306,512,128],"glg2":[0,1436,512,128],"gbshot0":[514,1436,128,64],"gbshot1":[644,1436,128,64],"gln0":[774,1436,512,64],"gln1":[0,1566,512,64],"gls0":[514,1566,192,64],"gls1":[708,1566,192,64]} /*END*/;
  // star54 의 어느 칸을 금빛 심으로 바꾸나
  const SWAP = { big1: 'gbig1', dot1: 'gdot1', spl1: 'gspl1', shot1: 'gshot1', bshot1: 'gbshot1', drop1: 'gdrop1', tail1: 'gtail1', tail3: 'gtail0', ln1: 'gln1', ln2: 'gln0', ls1: 'gls1', lg1: 'glg1', lg2: 'glg2', arc1: 'garc1' };
  let IM = null,
    W = null;
  const load = () =>
    W ||
    (W = new Promise((ok) => {
      const nm = 'ink/star69',
        ph = window.PH67.sheet(nm);
      if (ph) IM = ph;
      let t = 0;
      const go = () => {
        const im = new Image();
        im.onload = () =>
          U.unpack(im).then((b) => {
            IM = b;
            window.PH67.done(nm);
            U.warmUp(b);
            ok();
          });
        im.onerror = () => {
          ok();
          if (++t < 3) setTimeout(go, t * 800);
        };
        im.src = 'assets/ink/star69.webp' + (t ? '?r=' + t : '');
      };
      go();
    }).then(() => shLoad()));
  // v70b 그림자 그림: 받아서 디코드까지(받는 동안·실패하면 그림자만 안 그림)
  const shLoad = () =>
    LONG
      ? 0
      : new Promise((ok) => {
          let t = 0;
          const go = () => {
            const sh = new Image();
            sh.onload = () =>
              (sh.decode ? sh.decode().catch(() => 0) : Promise.resolve()).then(() => {
                SHI = sh;
                ok();
              });
            sh.onerror = () => (++t < 3 ? setTimeout(go, t * 800) : ok());
            sh.src = 'assets/ink/shd70b.webp' + (t ? '?r=' + t : '');
          };
          go();
        });
  const ready = () => !!IM,
    cell = (k) => (IM && SWAP[k] ? [IM, CELL[SWAP[k]]] : null);

  function put(c, k, x, y, w, h, a, rot, fx) {
    if (a <= 0.004 || !IM) return;
    const q = CELL[k];
    c.save();
    c.globalAlpha *= Math.min(1, a);
    c.translate(x, y);
    if (rot) c.rotate(rot);
    if (fx) c.scale(-1, 1);
    c.drawImage(IM, q[0], q[1], q[2], q[3], -w / 2, -h / 2, w, h);
    c.restore();
  }
  // 큰 수묵 청룡: (x, y) = 몸 가운데, L = 길이, dir = 머리가 향하는 쪽. 두 컷이 번갈아 굽이침
  function dragon(c, x, y, L, dir, a, t) {
    const k = 'drg' + ((Math.floor(t * 3.4) % 2) + 0),
      q = CELL[k];
    if (!LONG) return shade(c, k, x, y, L, a, dir + Math.PI / 2 + 0.05 * Math.sin(t * 5));
    put(c, k, x, y, (L * q[2]) / q[3], L, a, dir + Math.PI / 2 + 0.05 * Math.sin(t * 5));
  }
  // v70b 용 그림자(2차): 원화 알파를 그대로 딴 먹 번짐(가장자리 옅게·얼룩) + 붓 굵기가 변하고 끊기는 먹선. 미리 구운 assets/ink/shd70b.webp(tools/shd70b_bake.py)
  //  칸 = 큰 청룡 drg0·drg1 과 같은 크기. A = 윤곽만, B = 윤곽 + 원화의 어두운 선에서 뽑은 안쪽 몇 가닥
  const SHC = { drg0: [0, 0, 311, 900], drg1: [313, 0, 306, 900], b: { drg0: [621, 0, 311, 900], drg1: [934, 0, 306, 900] } },
    SHB = SHV === 'b';
  let SHI = null;
  function shade(c, k, x, y, L, a, rot) {
    if (a <= 0.004 || !SHI) return;
    const q = (SHB ? SHC.b : SHC)[k],
      w = (L * q[2]) / q[3];
    c.save();
    c.globalAlpha *= Math.min(1, a);
    c.translate(x, y);
    c.rotate(rot);
    c.drawImage(SHI, q[0], q[1], q[2], q[3], -w / 2, -L / 2, w, L);
    c.restore();
  }

  // ── 숨결: 한 벌로 나간 별을 선으로 이음. 그리는 차례가 쏜 차례라 바로 앞에 그린 탄과 견주면 됨
  const LS = { t: -1, x: 0, y: 0, i: -9 };
  function breath(c, s, a, t, low) {
    const z = s.r * 9.8,
      i = s.bi || 0,
      l = Math.hypot(s.x - LS.x, s.y - LS.y);
    if (!low && LS.t === t && i === LS.i + 1 && l > s.r * 1.2 && l < s.r * 30) I.thread(c, LS.x, LS.y, s.x, s.y, s.r * 0.26, 0.95, i + 1);
    LS.t = t;
    LS.x = s.x;
    LS.y = s.y;
    LS.i = i;
    const im = meteor(i & 1);
    c.save();
    c.translate(s.x, s.y);
    c.rotate(a);
    c.drawImage(im, -0.95 * z, -0.31 * z, 1.25 * z, 0.62 * z);
    c.restore();
  }
  // 별똥 한 알(뒤따르는 먹 잔상 + 획 + 먹 테 두른 별)을 한 장으로 구워 둠 → 탄마다 한 번만 그림. 진짜 그림이 오면 다시 구움
  const MT = [];
  function meteor(i) {
    if (MT[i] && MT[i]._of === IM && MT[i]._s === S.sheet()) return MT[i];
    const m = document.createElement('canvas'),
      z = 224;
    m.width = 1.25 * z;
    m.height = Math.ceil(0.62 * z);
    const x = m.getContext('2d');
    x.translate(0.95 * z, 0.31 * z);
    I.shot(x, -0.34 * z, 0, z * 0.74, 0, 0.22, i + 1);
    I.shot(x, 0, 0, z, 0, 1, i);
    I.star(x, 0, 0, z * 0.57, 1, i);
    m._of = IM;
    m._s = S.sheet(); // 별 절반은 star63 칸 → 그쪽이 늦게 와도 다시 구움
    return (MT[i] = m);
  }

  // ── 용 꼬리를 따라오는 별자리: 별 여섯이 줄로 매인 듯 뒤따름
  const TL = { t: -9, P: [] },
    N = 6;
  // rest = 필살 중: 큰 용이 화면을 채우므로 스르르 숨어 쉼(그리는 값을 큰 용에 양보)
  function tail(c, x, y, dir, L, t, a, low, rest) {
    if (!LONG) return; // v70b: 꼬리 별 뺌
    const dt = t - TL.t,
      bx = x - Math.cos(dir) * L * 0.56,
      by = y - Math.sin(dir) * L * 0.56,
      gap = L * 0.21;
    if (dt < 0 || dt > 0.5 || TL.P.length !== N || Math.hypot(TL.P[0][0] - bx, TL.P[0][1] - by) > L) TL.P = Array.from({ length: N }, (_, i) => [bx - Math.cos(dir) * gap * (i + 0.6), by - Math.sin(dir) * gap * (i + 0.6)]);
    TL.t = t;
    TL.v = cl((TL.v == null ? 1 : TL.v) + cl(dt, 0, 0.1) * (rest ? -5 : 3), 0, 1);
    a *= TL.v;
    let px = bx,
      py = by;
    TL.P.forEach((q, i) => {
      const d = Math.hypot(q[0] - px, q[1] - py) || 1,
        g = i ? gap : gap * 0.6;
      if (d > g) {
        q[0] = px + ((q[0] - px) / d) * g;
        q[1] = py + ((q[1] - py) / d) * g;
      }
      px = q[0];
      py = q[1];
    });
    if (a < 0.02) return;
    const D = TL.P.map((q, i) => {
      const w = Math.sin(t * 2.6 - i * 1.1) * L * 0.035 * (i + 1) * 0.6; // 물결치듯
      return [q[0] - Math.sin(dir) * w, q[1] + Math.cos(dir) * w];
    });
    for (let i = low ? 9 : 0; i < N; i++) {
      const p = i ? D[i - 1] : [bx, by];
      I.thread(c, p[0], p[1], D[i][0], D[i][1], L * 0.015 * (1 - i * 0.09), a * (1 - i * 0.08), i + 1);
    }
    D.forEach((q, i) => I.star(c, q[0], q[1], L * (0.33 - i * 0.032) * (1 + 0.06 * Math.sin(t * 4 + i)), a * (1 - i * 0.1), i));
  }

  // ── 별똥·포효 덧그림: 별끼리 이어짐
  const FL = { t: -1, x: 0, y: 0, k: 0 },
    fall0 = I.fall,
    roar0 = I.roar;
  let NOW = 0;
  I.fall = (c, x, y, h, w, k, al, sd) => {
    if (IM && FL.t === NOW && Math.abs(FL.k - k) < 0.35) {
      const l = Math.hypot(FL.x - x, FL.y - y);
      if (l > w * 2 && l < w * 30) I.thread(c, FL.x, FL.y, x, y, w * 0.07, al * Math.min(1, (1 - k) * 1.6), (sd * 5) | 0, ease(k * 5));
    }
    FL.t = NOW;
    FL.x = x;
    FL.y = y;
    FL.k = k;
    fall0(c, x, y, h * 1.08, w * 1.12, k, al, sd);
  };
  I.roar = (c, f, k, Z, E, t) => {
    if (!IM) return roar0(c, f, k, Z, E, t);
    const r = f.R * k,
      al = Math.min(1, (1 - k * k * k) * 1.5) * Math.max(0.75, E);
    if (r > 20 && al > 0.02) {
      const a0 = f.a - f.cone,
        w = f.cone * 2,
        n = Math.max(3, Math.min(9, Math.round(w / 0.42))),
        P = [];
      // 안쪽에 금 심 획 한 겹 + 고리의 별을 잇는 선
      const m = Math.max(1, Math.round(w / 1.05)),
        q = CELL.garc0,
        s = (r * 0.88) / 440;
      for (let i = 0; i < m; i++) {
        c.save();
        c.globalAlpha *= 0.8 * al;
        c.translate(f.x, f.y);
        c.rotate(a0 + ((i + 0.5) / m) * w + Math.PI / 2);
        c.scale(((s * w) / m / 1.12) * (i & 1 ? 1 : -1), s);
        c.drawImage(IM, q[0], q[1], q[2], q[3], -256, -484, q[2], q[3]);
        c.restore();
      }
      for (let i = 0; i <= n; i++) {
        const a = a0 + (i / n) * w,
          d = r * (i & 1 ? 0.62 : 0.8);
        P.push([f.x + Math.cos(a) * d, f.y + Math.sin(a) * d]);
      }
      const z = Math.max(34 * Z, r * 0.1);
      for (let i = 1; i <= n; i++) I.thread(c, P[i - 1][0], P[i - 1][1], P[i][0], P[i][1], Math.max(2.4 * Z, r * 0.006), 0.9 * al, i);
      P.forEach((p, i) => I.star(c, p[0], p[1], z, al, i));
    }
    return roar0(c, f, k, Z, E, t);
  };

  // ── 필살: 별자리 아래로 큰 수묵 청룡이 헤엄쳐 올라와 머물다, 큰 별이 떨어질 때 하늘로 빠져나감. k = 3초 기준
  function ultDragon(c, v, UU, k) {
    if (!IM || k < 0.2 || k > 3) return false;
    const inn = ease((k - 0.2) / 0.75),
      out = Math.pow(cl((k - 2.45) / 0.5, 0, 1), 2),
      L = Math.min(v.h * 0.98, v.w * 2.3),
      y = v.y0 + v.h * (0.52 + 1.05 * (1 - inn) - 1.25 * out),
      x = v.x0 + v.w * 0.5 + Math.sin(k * 2.4) * v.w * 0.07,
      dir = -Math.PI / 2 + 0.14 * Math.sin(k * 2.4 + 0.9),
      a = (v.mode === 'boss' ? 0.55 : 0.62) * cl((k - 0.2) / 0.25, 0, 1) * cl((3 - k) / 0.15, 0, 1);
    dragon(c, x, y, L, dir, a, k);
    return true;
  }
  return { on, long: LONG, shReady: () => LONG || !!SHI, ready, load, cell, CELL, put, dragon, breath, tail, ultDragon, tick: (t) => (NOW = t) };
})();
