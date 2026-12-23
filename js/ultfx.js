'use strict';
// v39 F: 2부 용 필살기 그림 (하늘 판 · 보스전 공용). 그리기만 한다 — 판정·게임 난수(Math.random / rnd)·효과 풀은 쓰지 않음 → 같은 씨앗 결과 그대로.
// 화풍: 수묵 병풍 안에서 화려하게 — 먹 번짐 · 갈필 · 튐 · 낙관 한 점. 용마다 주 색 하나 + 먹.
// 세 박자: ① 예고(먹이 용에게 모임, 종이가 어두워짐) ② 절정(큰 획) ③ 여운(끝난 뒤 0.9초 남는 번짐·잔상).
// 부르는 쪽: game.js skyUltFx(층) · shoot.js ultFx(층). 층: 'under'(적 아래) · 'main'(적 아래, 큰 면) · 'fx'(적 위·적 탄 아래, 작은 것) · 'top'(화면 글자 층: 낙관).
// v = 보이는 곳 { mode, x0, y0, w, h, u(화면 1px = 세계 몇 단위), now(게임 시간), low } · s = 지금 필살(없으면 null → 여운)
// v67: 예비 시트. 2부는 용을 고른 순간 바로 시작하는데 그 용의 큰 이펙트 시트는 그때부터 받아서, 다 받을 때까지 옛 그리기로 나갔음
//  → 홈이 뜨기 전에 받아 두는 작은 한 장(assets/ink/ph67.webp, 같은 그림을 1/6 로 줄임)을 원래 크기로 늘려 먼저 끼워 둠. 진짜 시트가 오면 바로 바뀜
//  지도: 시트 이름 → [x, y, 너비, 높이, 진짜 너비, 진짜 높이] (tools/t376_ph67_bake.py 가 씀).  ?sky66 = v66 처럼
window.PH67 = (() => {
  const MAP = /*PHMAP*/ {"ink/ink63_8wind":[0,0,150,322,898,1928],"ink/ink63_7water":[152,0,235,283,1408,1696],"ink/star69":[389,0,256,272,1536,1630],"shoot/fx_ult_fire":[647,0,459,263,2752,1576],"shoot/fx_ult_common":[0,324,342,256,2048,1536],"shoot/fx_ult_elec":[344,324,342,256,2048,1536],"shoot/fx_ult_dark":[688,324,384,256,2304,1536],"ink/star63":[0,582,256,224,1536,1344],"ink/ink63_8fire":[258,582,277,209,1658,1254],"shoot/fx_ult_water":[537,582,342,206,2048,1232],"ink/elec54":[881,582,128,184,768,1104],"shoot/fx_ult_blue":[0,808,235,172,1408,1028],"shoot/fx_ult_wind":[237,808,342,171,2048,1024],"ink/star63_n":[581,808,171,171,1024,1024],"ink/ink63_7wind":[754,808,224,171,1344,1024],"ink/ink63_8dark":[980,808,150,145,898,868],"ink/ink57_fire":[0,982,107,124,640,740],"ink/ink63_8water":[109,982,162,65,968,386],"shoot/ink60_e3":[273,982,128,64,768,384],"ink/ink58_elec":[403,982,162,32,970,192]} /*END*/,
    on = !/[?&](sky66|oldload|v([1-5]\d|6[0-6]))(=|&|$)/.test(location.search),
    wait = new Set(), // 지금 예비 시트를 쓰는 이름
    clr = [], // 예비 시트로 만들어 둔 색칠 사본 지우기
    got = {};
  let atlas = null;
  return {
    on,
    wait,
    clr,
    set(im) {
      atlas = im;
    },
    // 예비 시트 끼우기: 진짜가 아직 없을 때만 불림
    sheet(f) {
      const q = on && atlas && MAP[f];
      if (!q) return null;
      const c = document.createElement('canvas');
      c.width = q[4];
      c.height = q[5];
      const x = c.getContext('2d');
      x.imageSmoothingQuality = 'high';
      x.drawImage(atlas, q[0], q[1], q[2], q[3], 0, 0, q[4], q[5]);
      wait.add(f);
      return c;
    },
    done(f) {
      if (wait.delete(f)) for (const g of clr) g(f);
    },
    // 용을 고르는 동안 파일만 미리 받아 둠(풀지 않으므로 메모리·끊김 없음). 시작할 때 같은 주소를 다시 부르면 브라우저가 가진 것을 씀
    want(id) {
      if (!on || got[id] || !/^http/.test(location.protocol)) return;
      got[id] = 1;
      const L = ['shoot/d_' + id + '_top_v24', 'shoot/h_' + ((id === 'dark' && !/[?&]dark52(=|&|$)/.test(location.search)) || (id === 'water' && !/[?&]water54(=|&|$)/.test(location.search)) ? id + '72' : id), 'shoot/fx_ult_common', 'shoot/fx_ult_' + id, 'shoot/fx_spA_soft', 'shoot/fx_spB'];
      for (const f in MAP) if (f.startsWith('ink/ink') && f.endsWith(id)) L.push(f);
      if (id === 'elec') L.push('ink/elec54', 'shoot/ink60_e3');
      if (id === 'blue') L.push('ink/star63', 'ink/star63_n');
      for (const f of L) {
        if (got[f]) continue;
        got[f] = new Image();
        got[f].src = `assets/${f}.webp`;
      }
    }
  };
})();
window.UltFX = (() => {
  const TAU = Math.PI * 2,
    AFTER = 0.9;
  const COL = { firesea: '200,56,34', tide: '44,96,168', storm: '226,170,40', shield: '46,132,96', vortex: '70,46,96', beam: /[?&]blue54(=|&|$)/.test(location.search) ? '42,90,160' : '38,42,56' }; // v56 청룡도 먹이 먼저
  const SEAL = { firesea: '火', tide: '水', storm: '雷', shield: '風', vortex: '黑', beam: '靑' };
  const OBANG = ['42,90,160', '196,52,36', '228,178,46', '246,242,230', '34,28,32']; // 오방색: 청 적 황 백 흑
  let DK = (() => {
      const m = /[?&]ultk=([\d.]+)/.exec(location.search);
      return m ? Math.max(0.2, Math.min(1, +m[1])) : 1;
    })(),
    LOW = false; // v39 F2: 입자 수 손잡이(한 곳). LOW = 효과 약하게(LOWFX/FXLOW)
  const N = (n, min = 1) => Math.max(min, Math.round(n * DK * (LOW ? 0.5 : 1)));
  const cl = (v, a, b) => (v < a ? a : v > b ? b : v),
    ease = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : 1 - Math.pow(1 - k, 3));
  function hs(a, b) {
    const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453;
    return v - Math.floor(v);
  }
  const BL = {};
  function blobC(rgb) {
    if (BL[rgb]) return BL[rgb];
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const x = c.getContext('2d'),
      g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, `rgba(${rgb},1)`);
    g.addColorStop(0.45, `rgba(${rgb},0.78)`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    x.fillStyle = g;
    x.fillRect(0, 0, 64, 64);
    return (BL[rgb] = c);
  }
  function wash(c, x, y, rx, ry, rgb, a) {
    if (a <= 0.004 || rx <= 0) return;
    const o = c.globalAlpha;
    c.globalAlpha = Math.min(1, a);
    c.drawImage(blobC(rgb), x - rx, y - ry, rx * 2, ry * 2);
    c.globalAlpha = o;
  }
  // 붓 획: 굵기가 변하고 끝이 빠짐. o.dry = 끝 갈라짐, o.dots = 먹 튐
  function brush(c, pts, w, col, seed, o) {
    o = o || {};
    const n = pts.length;
    if (n < 2 || w <= 0) return;
    const head = o.head == null ? 0.15 : o.head,
      tail = o.tail == null ? 0.35 : o.tail,
      L = [],
      R = [];
    for (let i = 0; i < n; i++) {
      const p = pts[i],
        a = pts[Math.max(0, i - 1)],
        b = pts[Math.min(n - 1, i + 1)];
      let dx = b[0] - a[0],
        dy = b[1] - a[1];
      const l = Math.hypot(dx, dy) || 1;
      dx /= l;
      dy /= l;
      const t = i / (n - 1);
      let k = t < head ? Math.sqrt(t / head) : t > 1 - tail ? Math.pow((1 - t) / tail, 0.8) : 1;
      k = Math.max(0.1, k) * (0.74 + 0.42 * hs(seed, i));
      const hw = (w * k) / 2;
      L.push([p[0] - dy * hw, p[1] + dx * hw]);
      R.push([p[0] + dy * hw, p[1] - dx * hw]);
    }
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(L[0][0], L[0][1]);
    for (let i = 1; i < n; i++) c.lineTo(L[i][0], L[i][1]);
    for (let i = n - 1; i >= 0; i--) c.lineTo(R[i][0], R[i][1]);
    c.closePath();
    c.fill();
    if (o.dry && n >= 4 && !LOW) {
      const i0 = Math.floor(n * 0.55);
      for (const off of [-0.34, 0.3]) {
        const sub = [];
        for (let i = i0; i < n; i++) {
          const p = pts[i],
            a = pts[Math.max(0, i - 1)],
            b = pts[Math.min(n - 1, i + 1)];
          let dx = b[0] - a[0],
            dy = b[1] - a[1];
          const l = Math.hypot(dx, dy) || 1;
          sub.push([p[0] - (dy / l) * w * off, p[1] + (dx / l) * w * off]);
        }
        brush(c, sub, w * 0.2, col, seed + off * 10, { head: 0.1, tail: 0.7 });
      }
    }
    if (o.dots && !LOW) {
      const e = pts[n - 1];
      for (let j = 0; j < o.dots; j++) {
        const an = hs(seed, 50 + j) * TAU,
          d = w * (0.9 + 1.8 * hs(seed, 60 + j));
        c.beginPath();
        c.arc(e[0] + Math.cos(an) * d, e[1] + Math.sin(an) * d, w * (0.08 + 0.16 * hs(seed, 70 + j)), 0, TAU);
        c.fill();
      }
    }
  }
  const seg = (x1, y1, x2, y2, n, wob, seed) => {
    const out = [],
      l = Math.hypot(x2 - x1, y2 - y1) || 1,
      nx = -(y2 - y1) / l,
      ny = (x2 - x1) / l;
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        j = i && i < n ? (hs(seed, i + 20) - 0.5) * wob : 0;
      out.push([x1 + (x2 - x1) * t + nx * j, y1 + (y2 - y1) * t + ny * j]);
    }
    return out;
  };
  function arcPts(cx, cy, r0, r1, a0, a1, n) {
    const p = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        a = a0 + (a1 - a0) * t,
        r = r0 + (r1 - r0) * t;
      p.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
    }
    return p;
  }
  // 그림 시트(256칸 4×4)에서 한 칸
  function cell(c, im, col, row, x, y, w, h, a, rot) {
    if (!im || a <= 0.004) return;
    const o = c.globalAlpha;
    c.globalAlpha = Math.min(1, a);
    if (rot) {
      c.save();
      c.translate(x, y);
      c.rotate(rot);
      c.drawImage(im, col * 256, row * 256, 256, 256, -w / 2, -h / 2, w, h);
      c.restore();
    } else c.drawImage(im, col * 256, row * 256, 256, 256, x - w / 2, y - h / 2, w, h);
    c.globalAlpha = o;
  }
  // ── v52 붓 그림: 공통(fx_ult_common) + 고른 용(fx_ult_<용>). 묶기 = pack_ult.py
  const READY = { vortex: 'dark', firesea: 'fire', tide: 'water', storm: 'elec', shield: 'wind', beam: 'blue' },
    ART = {},
    WAIT = {},
    TN = {},
    USE = {};
  const CELL = {
    C1_1: ['common', 0, 0, 512, 512],
    C1_2: ['common', 512, 0, 512, 512],
    C1_3: ['common', 1024, 0, 512, 512],
    C1_4: ['common', 1536, 0, 512, 512],
    C2_1: ['common', 0, 512, 1024, 256],
    C2_2: ['common', 1024, 512, 1024, 256],
    C2_3: ['common', 0, 768, 1024, 256],
    C3_1: ['common', 0, 1024, 512, 512],
    C3_2: ['common', 512, 1024, 512, 512],
    C4_1: ['common', 1024, 1024, 512, 512],
    D1_1: ['dark', 0, 0, 768, 768],
    D1_2: ['dark', 768, 0, 768, 768],
    D3_1: ['dark', 1536, 0, 768, 768],
    D2_1: ['dark', 0, 768, 768, 768],
    D2_2: ['dark', 768, 768, 768, 768],
    D4_1: ['dark', 1536, 768, 384, 384],
    D4_2: ['dark', 1920, 768, 384, 384],
    F1_1: ['fire', 0, 0, 688, 1024],
    F1_2: ['fire', 688, 0, 688, 1024],
    F1_3: ['fire', 1376, 0, 688, 1024],
    F1_4: ['fire', 2064, 0, 688, 1024],
    F3_1: ['fire', 0, 1024, 512, 512],
    F3_2: ['fire', 512, 1024, 512, 512],
    F2_1: ['fire', 1024, 1024, 1024, 184],
    F2_2: ['fire', 1024, 1208, 1024, 368],
    F4_1: ['fire', 2048, 1024, 352, 352],
    F4_2: ['fire', 2400, 1024, 352, 352],
    W1_1: ['water', 0, 0, 1024, 432],
    W1_2: ['water', 0, 432, 1024, 496],
    W1_3: ['water', 0, 928, 1024, 304],
    W2_1: ['water', 1024, 0, 512, 512],
    W2_2: ['water', 1536, 0, 512, 512],
    W3_1: ['water', 1024, 512, 512, 512],
    W4_1: ['water', 1536, 512, 360, 360],
    W4_2: ['water', 1536, 872, 360, 360],
    E1_1: ['elec', 0, 0, 480, 1024],
    E1_2: ['elec', 480, 0, 480, 1024],
    E2_1: ['elec', 960, 0, 176, 1024],
    E2_2: ['elec', 1136, 0, 320, 1024],
    E2_3: ['elec', 1456, 0, 296, 1024],
    E5_1: ['elec', 1752, 0, 296, 296],
    E4_1: ['elec', 0, 1024, 1024, 456],
    E3_1: ['elec', 1024, 1024, 512, 512],
    E3_2: ['elec', 1536, 1024, 512, 512],
    N2_1: ['wind', 0, 0, 1024, 1024],
    N1_1: ['wind', 1024, 0, 512, 512],
    N1_2: ['wind', 1536, 0, 512, 512],
    N4_1: ['wind', 1024, 512, 512, 512],
    N5_1: ['wind', 1536, 512, 512, 234],
    N5_2: ['wind', 1536, 746, 352, 262],
    B1_1: ['blue', 0, 0, 1024, 276],
    B1_2: ['blue', 0, 276, 1024, 240],
    B2_1: ['blue', 0, 516, 512, 512],
    B3_1: ['blue', 512, 516, 512, 512],
    B4_1: ['blue', 1024, 0, 384, 384]
  };
  const TURN = { C1_1: 0.35, C1_2: 0, C1_3: 0.52, C1_4: 0.3 }; // 그림 속 획이 기운 만큼 되돌려 오른쪽을 보게 함
  // 큰 그림은 처음 그리는 순간 압축을 푸느라 화면이 0.1초 넘게 멈춤 → 받자마자 뒤에서 풀고(unpack), 한가할 때 한 장씩 그래픽 메모리에 올려 둠(warmUp)
  const unpack0 = (im) =>
    !window.createImageBitmap
      ? Promise.resolve(im)
      : (/^http/.test(location.protocol)
          ? fetch(im.src, { cache: 'force-cache' })
              .then((r) => (r.ok ? r.blob() : Promise.reject()))
              .then((b) => createImageBitmap(b))
          : Promise.reject()
        )
          .catch(() => createImageBitmap(im))
          .catch(() => im); // 파일 내용(blob)으로 풀어야 화면과 따로 풀림. 파일로 연 판은 그림에서 바로
  // v54-C: 푼 그림도 화면에 처음 그리는 순간 한꺼번에 그래픽 메모리로 올라가 멈췄음(미리 그려 두는 캔버스는 아무도 안 써서 실제로는 안 올라갔음) → 가로 띠로 잘라 한 장면에 하나씩 같은 크기 캔버스에 옮겨 둠. 쓰는 쪽은 그림 대신 이 캔버스를 그대로 그림
  const OLDLOAD = /[?&]oldload(=|&|$)/.test(location.search),
    BAND = 256;
  function unpack(im) {
    const t0 = OLDLOAD || !window.createImageBitmap ? null : im.decode ? im.decode().catch(() => {}) : Promise.resolve();
    if (!t0) return unpack0(im);
    return t0
      .then(() => unpack0(im))
      .then(
        (b) =>
          new Promise((ok) => {
            const w = b.width,
              h = b.height,
              c = document.createElement('canvas');
            c.width = w;
            c.height = h;
            const x = c.getContext('2d'),
              pr = document.createElement('canvas');
            pr.width = pr.height = 8;
            const px = pr.getContext('2d');
            let y = 0,
              lost = false;
            c.addEventListener('contextlost', () => {
              lost = true;
            });
            c.addEventListener('contextrestored', () => {
              unpack0(im)
                .then((q) => {
                  x.drawImage(q, 0, 0);
                  if (q.close) q.close();
                })
                .catch(() => {});
            }); // 그래픽 메모리를 빼앗겼다 돌아오면(휴대폰에서 앱을 내렸다 올릴 때 등) 다시 채움

            const go = () => {
              if (lost || !x) {
                ok(b);
                return;
              }
              if (y >= h) {
                if (b.close) b.close();
                ok(c);
                return;
              }
              const n = Math.min(BAND, h - y);
              createImageBitmap(b, 0, y, w, n)
                .then((s) => {
                  x.drawImage(s, 0, y);
                  px.drawImage(c, 0, y, 8, 8, 0, 0, 8, 8);
                  if (s.close) s.close();
                  y += n;
                  setTimeout(go, 24);
                })
                .catch(() => ok(b));
            };
            go();
          })
      )
      .catch(() => im);
  }
  let WC = null,
    WQ = Promise.resolve();
  function warmUp(im) {
    WQ = WQ.then(() => new Promise((r) => setTimeout(r, 60)))
      .then(() => {
        if (!im) return;
        if (!WC) {
          WC = document.createElement('canvas');
          WC.width = WC.height = 512;
        }
        const x = WC.getContext('2d');
        x.drawImage(im, 0, 0, im.width * 0.5, im.height * 0.5);
      })
      .catch(() => {});
  }
  const PH67 = window.PH67;
  PH67.clr.push((f) => {
    for (const k in TN) if ('shoot/fx_ult_' + CELL[/^[A-Z]\d_\d/.exec(k)[0]][0] === f) delete TN[k];
  });
  function fetchArt(n) {
    return (
      WAIT[n] ||
      (WAIT[n] = new Promise((ok) => {
        const ph = PH67.sheet('shoot/fx_ult_' + n);
        if (ph) ART[n] = ph;
        let t = 0;
        const go = () => {
          const im = new Image();
          im.onload = () => {
            unpack(im).then((b) => {
              ART[n] = b;
              PH67.done('shoot/fx_ult_' + n);
              ok();
            });
          };
          im.onerror = () => {
            ok();
            if (++t < 3) setTimeout(go, t * 800);
          };
          im.src = `assets/shoot/fx_ult_${n}.webp` + (t ? '?r=' + t : '');
        };
        go();
      }))
    );
  } // 못 받아도 판은 시작(그동안 v51 그림), 뒤에서 두 번 더
  function load(id) {
    const k = Object.keys(READY).find((q) => READY[q] === id);
    if (!k) return Promise.resolve();
    return Promise.all([fetchArt('common'), fetchArt(id), window.STAR54 && window.STAR54.load(id), window.INK57 && window.INK57.load(id), window.INK58 && window.INK58.load(id), id === 'elec' && loadE3()]).then(() => {
      if (has(k)) for (let i = 1; i < 5; i++) (tint('C1_' + i, COL[k]), tint('C4_1', RED), k === 'vortex' || tint('C3_1', COL[k]));
      if (has(k)) warm(k, id);
    });
  }
  function warm(k, id) {
    if (window.INK53 && window.INK53.pre) window.INK53.pre(id);
    if (k === 'storm') {
      if (ON59) tint('E5_1', '30,27,24');
      else for (let i = 1; i < 4; i++) tint('E2_' + i, GOLD);
    }
    if (k === 'shield') (tint('C2_1', WIND), tint('C2_2', WIND));
    warmUp(ART.common);
    warmUp(ART[id]);
  } // 필살 첫 순간에 끊기지 않게 미리 풀어 둠
  let F58 = null; // v58 불바다: 그리는 동안만 F1·F2 낱장을 먹으로 옮긴 그림으로 바꿔 씀(화신·1부는 원래 그림)
  const src = (key) => {
    const q = CELL[key];
    if (E3I && key[0] === 'E' && key[1] === '3') return [E3I, key === 'E3_1' ? 0 : 384, 0, 384, 384];
    return (F58 && F58.fireArt(key)) || [ART[q[0]], q[1], q[2], q[3], q[4]];
  };
  const has = (kind) => !!READY[kind] && !!ART.common && !!ART[READY[kind]],
    RED = '168,40,32',
    GOLD = '238,190,66',
    WIND = '40,92,70';
  function tint(key, rgb) {
    const id = key + rgb;
    if (TN[id]) return TN[id];
    const [f, sx, sy, sw, sh] = CELL[key],
      c = document.createElement('canvas');
    c.width = sw / 2;
    c.height = sh / 2;
    const x = c.getContext('2d'),
      p = () => x.drawImage(ART[f], sx, sy, sw, sh, 0, 0, c.width, c.height);
    p();
    x.globalCompositeOperation = 'source-in';
    x.fillStyle = `rgb(${rgb})`;
    x.fillRect(0, 0, c.width, c.height);
    return (TN[id] = c);
  } // 먹 그림에 색 입히기(한 번만 만들어 둠)
  function art(c, key, x, y, w, h, a, rot, flip, rgb) {
    if (a <= 0.004 || w <= 0) return;
    const q = src(key),
      im = rgb ? tint(key, rgb) : q[0];
    c.save();
    c.globalAlpha = Math.min(1, a);
    c.translate(x, y);
    if (rot) c.rotate(rot);
    if (flip) c.scale(-1, 1);
    if (rgb) c.drawImage(im, -w / 2, -h / 2, w, h);
    else c.drawImage(im, q[1], q[2], q[3], q[4], -w / 2, -h / 2, w, h);
    c.restore();
  } // 낱장(가운데 기준)
  function strip(c, key, x0, x1, y, w, h, off, a) {
    off = ((off % w) + w) % w;
    for (let x = x0 - off; x < x1; x += w) art(c, key, x + w / 2, y, w + 0.5, h, a);
  } // 좌우로 이어 붙이기(off = 흐른 거리) — 불길·파도·구름·오색 다발용
  // v54 B1: 굽이치며 이어 붙이기 — 물마루가 자로 그은 듯 수평이던 것. 조각마다 기울여 이음매가 맞음. am = 출렁임 높이
  function stripW(c, key, x0, x1, y, w, h, off, a, am, len, ph) {
    if (a <= 0.004) return;
    off = ((off % w) + w) % w;
    const q = CELL[key],
      im = ART[q[0]],
      n = 8,
      sw = w / n,
      fy = (x) => am * (Math.sin(x / len + ph) + 0.45 * Math.sin((x / len) * 2.3 - ph * 1.4));
    c.save();
    c.globalAlpha = Math.min(1, a);
    for (let x = x0 - off; x < x1; x += w)
      for (let i = 0; i < n; i++) {
        const X0 = x + i * sw;
        if (X0 > x1 || X0 + sw < x0) continue;
        const y0 = fy(X0),
          k = (fy(X0 + sw) - y0) / sw;
        c.save();
        c.transform(1, k, 0, 1, X0, y + y0);
        c.drawImage(im, q[1] + (i * q[3]) / n, q[2], q[3] / n, q[4], 0, -h / 2, sw + 0.6, h);
        c.restore();
      }
    c.restore();
  }
  function under2(c, v, s, U, f) {
    const k = s.t,
      pre = 0.28,
      rgb = s.kind === 'firesea' && N58f() ? '74,40,32' : s.kind === 'storm' && ON59 ? '58,50,36' : COL[s.kind],
      dk = (k < pre ? 0.24 * ease(k / pre) : 0.24 - 0.12 * cl((k - pre) / 0.5, 0, 1)) * f; // 시작: 먹 획이 용에게 모이고, 용 밑에 번짐
    if (!LOW && s.kind !== 'firesea') {
      c.fillStyle = `rgba(26,20,16,${dk.toFixed(3)})`;
      c.fillRect(v.x0, v.y0, v.w, v.h);
    }
    const b = f * (k < pre ? ease(k / pre) : 1 - 0.6 * cl((k - pre) / 0.5, 0, 1)),
      z = 230 * U * (0.6 + 0.4 * ease(k / 0.4));
    const m74 = s.kind === 'shield' && W74() ? 0.3 : 1; // v74b: 풍룡 필살은 옥빛 번짐을 옅게
    wash(c, s.ox, s.oy, 130 * U, 130 * U, rgb, 0.25 * b * m74);
    art(c, 'C3_1', s.ox, s.oy, z, z, (s.kind === 'vortex' ? 0.5 : 0.24) * b * m74, 0.6, false, s.kind === 'vortex' ? null : rgb);
    if (k < pre + 0.14) {
      const q = ease(k / (pre + 0.12)),
        M = Math.max(v.w, v.h) * 0.62,
        g = 1 - cl((k - pre) / 0.14, 0, 1);
      for (let i = 0, nn = N(10, 5); i < nn; i++) {
        const an = (i / nn) * TAU + hs(i, 3) * 0.5,
          r = (0.5 + 0.3 * hs(i, 4)) * M * (1 - q) + 78 * U,
          L = (130 + 60 * hs(i, 5)) * U * (1 - q * 0.35),
          key = 'C1_' + ((i % 4) + 1);
        art(
          c,
          key,
          s.ox + Math.cos(an) * r,
          s.oy + Math.sin(an) * r,
          L,
          L,
          0.85 * g * cl(k / 0.06, 0, 1),
          an + Math.PI + TURN[key],
          false,
          i % 5 === 2 ? rgb : null
        );
      }
    }
  }
  function seal2(c, v, s) {
    const k = s.t,
      a = cl(k / 0.12, 0, 1) * cl((Math.min(s.dur, 1.8) - k) / 0.4, 0, 1);
    if (a <= 0.01) return;
    const sz = Math.min(54, v.w * 0.13),
      sc = 1 + 0.6 * (1 - ease(cl((k - 0.03) / 0.2, 0, 1))); // 낙관: 자리·시간은 v51 그대로, 바탕만 인주 도장
    c.save();
    c.translate(v.w * (v.mode === 'boss' ? 0.8 : 0.86), v.h * (v.mode === 'sky' ? 0.47 : 0.3));
    c.rotate(-0.06);
    c.scale(sc, sc);
    c.globalAlpha = a;
    c.drawImage(tint('C4_1', RED), -sz * 0.57, -sz * 0.57, sz * 1.14, sz * 1.14);
    c.fillStyle = 'rgba(248,242,228,0.95)';
    c.font = `700 ${Math.round(sz * 0.7)}px serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(SEAL[s.kind] || '龍', 0, sz * 0.04);
    if (v.mode === 'boss' && s.name) {
      c.font = `700 ${Math.round(sz * 0.42)}px serif`;
      c.lineJoin = 'round';
      c.lineWidth = 3.5;
      c.strokeStyle = 'rgba(246,238,220,0.92)';
      c.strokeText(s.name, 0, sz * 0.95);
      c.fillStyle = 'rgba(28,22,18,0.95)';
      c.fillText(s.name, 0, sz * 0.95);
    }
    c.restore();
  } // 이름: 짙은 먹 위에서도 읽히게 종이색 테
  // ── 흑룡(새 그림): 바깥 번짐 → 본체 → 빨려드는 획, 서로 다른 빠르기로 돎. 위에 초승달·눈빛
  function dark2(c, v, s, U, f, layer) {
    const k = s.t,
      cx = s.cx,
      cy = s.cy,
      q = ease(k / 0.5),
      R = Math.max(s.r || 0, 110 * U) * (0.45 + 1.0 * q),
      w = v.now;
    if (layer === 'main') {
      if (!LOW) {
        c.fillStyle = `rgba(20,16,24,${(0.2 * f * q).toFixed(3)})`;
        c.fillRect(v.x0, v.y0, v.w, v.h);
      }
      wash(c, cx, cy, R * 1.2, R * 1.12, '20,16,24', 0.55 * f);
      art(c, 'D2_1', cx, cy, R * 2.5, R * 2.5, 0.72 * f, w * 0.5);
      if (!LOW) art(c, 'D2_2', cx, cy, R * 2.15, R * 2.15, 0.45 * f, 2 + w * 0.9);
      if (!LOW) art(c, 'D1_2', cx, cy, R * 1.95, R * 1.95, 0.6 * f, w * 1.6);
      art(c, 'D1_1', cx, cy, R * 1.7, R * 1.7, 0.95 * f, w * 2.6);
      for (let j = 0, nj = LOW ? 1 : 2; j < nj; j++) art(c, 'D3_1', cx, cy, R * 2.5, R * 2.5, 0.7 * f, j * Math.PI + w * 2, true);
    } else dark2top(c, cx, cy, R, U, f * cl((k - 0.22) / 0.25, 0, 1), 0.8 + 0.2 * Math.sin(w * 6));
  }
  function dark2top(c, cx, cy, R, U, a, blink) {
    const m = 74 * U;
    art(c, 'D4_1', cx + m * 0.1, cy - R * 0.42, m, m, 0.95 * a);
    if (blink) art(c, 'D4_2', cx, cy + 8 * U, 140 * U, 140 * U, a * blink);
  }
  function after2(c, S, layer, ta, g, U) {
    const R = Math.max(S.r || 0, 110 * U) * (1.45 - 0.5 * ta);
    if (layer === 'main') {
      wash(c, S.cx, S.cy, R, R * 0.95, '24,18,30', 0.35 * g);
      art(c, 'D2_1', S.cx, S.cy, R * 2.5, R * 2.5, 0.7 * g * g, S.end * 0.5 + ta * 0.4);
      art(c, 'C3_2', S.cx, S.cy, R * 1.6, R * 1.6, 0.6 * g * g, 1);
    } else dark2top(c, S.cx, S.cy, Math.max(S.r || 0, 110 * U) * 1.45, U, 0.9 * g, 0);
  }
  // ── 새 그림 도우미: 밑동을 축으로 세우기 · 시작점→끝점 번개 · 모음 그림(2줄×3칸)에서 한 조각
  function stand(c, key, x, y, w, h, a, skew, flip) {
    if (a <= 0.004 || h <= 0) return;
    const q = src(key);
    c.save();
    c.globalAlpha = Math.min(1, a);
    c.translate(x, y);
    c.transform(flip ? -1 : 1, 0, -skew, 1, 0, 0);
    c.drawImage(q[0], q[1], q[2], q[3], q[4], -w / 2, -h, w, h);
    c.restore();
  }
  const ENDS = {
    E1_1: [302, 10, 170, 1011],
    E1_2: [335, 9, 138, 1007],
    E2_1: [96, 23, 86, 995],
    E2_2: [187, 11, 98, 1010],
    E2_3: [148, 18, 19, 984]
  }; // 번개 그림의 시작점·끝점(칸 안 자리)
  function zap(c, key, x1, y1, x2, y2, a, wd, flip, glow) {
    if (a <= 0.01) return;
    const q = CELL[key],
      e = ENDS[key],
      ex = (e[2] - e[0]) * (flip ? -1 : 1),
      ey = e[3] - e[1],
      d = Math.hypot(x2 - x1, y2 - y1) || 1,
      sx = wd / q[3];
    const bx = ex * sx,
      by = Math.sqrt(Math.max(1, d * d - bx * bx)),
      ky = by / ey;
    c.save();
    c.translate(x1, y1);
    c.rotate(Math.atan2(y2 - y1, x2 - x1) - Math.atan2(by, bx));
    c.scale(flip ? -sx : sx, ky);
    c.globalAlpha = Math.min(1, a);
    if (glow) {
      const g = tint(key, GOLD);
      for (const o of [-5, 5]) c.drawImage(g, -e[0] + o, -e[1], q[3], q[4]);
    }
    c.drawImage(ART[q[0]], q[1], q[2], q[3], q[4], -e[0], -e[1], q[3], q[4]);
    c.restore();
  }
  function piece(c, key, i, x, y, sz, rot, a, kx, rgb) {
    if (a <= 0.004) return;
    const q = CELL[key],
      w = q[3] / 3,
      h = q[4] / 2;
    c.save();
    c.globalAlpha = Math.min(1, a);
    c.translate(x, y);
    c.rotate(rot);
    if (kx != null) c.scale(kx, 1);
    const cx = (i % 3) * w,
      cy = (((i / 3) | 0) % 2) * h,
      zh = (sz * h) / w;
    if (rgb) c.drawImage(tint(key, rgb), cx / 2, cy / 2, w / 2, h / 2, -sz / 2, -zh / 2, sz, zh);
    else c.drawImage(ART[q[0]], q[1] + cx, q[2] + cy, w, h, -sz / 2, -zh / 2, sz, zh);
    c.restore();
  }
  // ── 화룡(새 그림): 불 혀가 밑동을 축으로 흔들리며 솟고, 아래에 불길 띠 두 겹
  function soot(c, v, U, a) {
    for (let i = 0, nn = N(5, 2); i < nn; i++) {
      const r = (46 + 40 * hs(i, 43)) * U;
      art(
        c,
        'F4_' + ((i % 2) + 1),
        v.x0 + (0.1 + 0.8 * hs(i, 41)) * v.w,
        v.y0 + (0.3 + 0.65 * hs(i, 42)) * v.h,
        r,
        r,
        0.8 * a,
        hs(i, 44) * TAU
      );
    }
  }
  function sparks(c, v, U, a, n, sp) {
    for (let i = 0; i < n; i++) {
      const cyc = (v.now * sp + hs(i, 9)) % 1,
        z = (105 + 50 * hs(i, 7)) * U;
      art(
        c,
        'F3_' + ((i % 2) + 1),
        v.x0 + ((i + 0.2 + 0.6 * hs(i, 8)) / n) * v.w + Math.sin(v.now * 3 + i) * 12 * U,
        v.y0 + v.h * (1.02 - cyc * 0.95),
        z,
        z,
        a * Math.min(1, cyc * 8, (1 - cyc) * 3),
        2.3 + 0.5 * hs(i, 6)
      );
    }
  }
  const N58f = () => (window.INK58 && window.INK58.ready('fire') ? window.INK58 : null);
  const ON59 = !/[?&]ink5[678](=|&|$)/.test(location.search), // v59: 화룡 화신의 불길·번개 폭풍의 금박과 누런 번짐도 먹으로. ?ink58 = v58 모습
    ON60 = !/[?&]ink5[6789](=|&|$)/.test(location.search), // v60: 번개 맞은 자리(E3)의 흰 속과 뇌룡 화신 마무리의 누런 막도 먹으로. ?ink59 = v59 모습
    inkF = () => (ON59 ? N58f() : null);
  let E3P = 0,
    E3I = null; // 먹으로 옮긴 E3 두 장(384 칸)
  const loadE3 = () =>
    !ON60 || (E3I && !E3P)
      ? Promise.resolve()
      : new Promise((ok) => {
          if (!E3I && (E3I = PH67.sheet('shoot/ink60_e3'))) E3P = 1;
          const im = new Image();
          im.onload = () =>
            unpack(im).then((b) => {
              E3I = b;
              E3P = 0;
              PH67.done('shoot/ink60_e3');
              warmUp(b);
              ok();
            });
          im.onerror = () => ok(); // 못 받으면 원래 E3
          im.src = 'assets/shoot/ink60_e3.webp';
        });
  // 불길 낱장 하나를 먹 그림으로(화룡 화신 획)
  function standInk(...a) {
    F58 = inkF();
    stand(...a);
    F58 = null;
  }
  function fire2(c, v, s, U, f, layer) {
    const k = s.t,
      bot = v.y0 + v.h,
      rise = ease(k / 0.45),
      hh = v.h * (0.3 + 0.62 * rise);
    if (v.mode === 'boss' && layer === 'main') f *= 0.72; // 보스전은 우리 탄(주황)이 읽히게 옅게
    if (layer === 'main') {
      const N = s.kind ? N58f() : inkF(), // 화신 마무리도 이 함수를 빌려 씀(kind 없음)
        gk = N ? 0.3 : 1; // v58: 화면을 덮는 붉은 막을 옅게
      const g = c.createLinearGradient(0, bot, 0, bot - hh);
      g.addColorStop(0, `rgba(120,34,20,${0.5 * gk * f})`);
      g.addColorStop(0.55, `rgba(190,72,36,${0.22 * gk * f})`);
      g.addColorStop(1, 'rgba(210,110,50,0)');
      c.fillStyle = g;
      c.fillRect(v.x0, bot - hh, v.w, hh);
      soot(c, v, U, 0.75 * f * cl((k - 0.2) / 0.3, 0, 1)); // 그을음은 불길 밑(위에 두면 적처럼 보임)
      const row = (n, lo, hi, wk, a, seed) => {
        n = Math.max(2, Math.round(n * (LOW ? 0.5 : 1) * Math.max(0.6, DK)));
        for (let i = 0; i < n; i++) {
          const h =
              hh *
              (lo + (hi - lo) * hs(i, seed)) *
              ease(k / (0.3 + 0.25 * hs(i, seed + 1))) *
              (0.95 + 0.05 * Math.sin(v.now * 7 + i * 1.9)),
            key = 'F1_' + (((i * 3 + seed) % 4) + 1),
            w = ((hh * (lo + hi)) / 2) * wk * (key === 'F1_3' ? 0.8 : 1);
          stand(
            c,
            key,
            v.x0 + ((i + 0.5 + (hs(i, seed + 2) - 0.5) * 0.5) * v.w) / n,
            bot + 14 * U,
            w,
            h,
            a * f,
            Math.sin(v.now * 5 + i * 2.1 + seed) * 0.1,
            hs(i, seed + 3) < 0.5
          );
        }
      };
      F58 = N;
      row(4, 0.7, 1, 0.42, 0.6, 1);
      row(5, 0.3, 0.52, 0.6, 0.86, 6);
      const w = 430 * U;
      strip(c, 'F2_2', v.x0, v.x0 + v.w, bot - w * 0.17 * rise, w, w * 0.36, v.now * 36 * U, 0.95 * f);
      strip(c, 'F2_1', v.x0, v.x0 + v.w, bot - w * 0.08 * rise, w * 0.9, w * 0.17, -v.now * 60 * U, f);
      F58 = null;
      if (k < 0.1) {
        c.fillStyle = `rgba(232,96,40,${(0.3 * gk * (1 - k / 0.1)).toFixed(3)})`;
        c.fillRect(v.x0, v.y0, v.w, v.h);
      }
    } else {
      sparks(c, v, U, f, N(6, 3), 0.6);
    }
  }
  // ── 수룡(새 그림): 파도 띠 세 겹이 다른 빠르기로 흐르며 밀려감, 물마루에 물보라·물안개
  function water2(c, v, s, U, f, layer) {
    const line = s.line == null ? v.y0 + v.h : s.line,
      bot = v.y0 + v.h,
      gone = line < v.y0 - 130 * U,
      x1 = v.x0 + v.w,
      t = v.now,
      f0 = f;
    if (gone) {
      if (layer === 'fx') haze(c, v, U, f, (s.t - (s.rise || 1)) * 0.6);
      return;
    }
    f *= 0.2 + 0.8 * cl((line - v.y0) / (190 * U), 0, 1); // 화면 위 끝(보스·글자 자리)에 닿으면 옅어짐
    if (layer === 'main') {
      const g = c.createLinearGradient(0, line - 20 * U, 0, line + 280 * U);
      g.addColorStop(0, 'rgba(34,72,136,0)');
      g.addColorStop(0.2, `rgba(34,72,136,${0.46 * f0})`);
      g.addColorStop(1, `rgba(24,48,98,${0.26 * f0})`);
      c.fillStyle = g;
      c.fillRect(v.x0, line - 20 * U, v.w, Math.max(0, bot - line + 20 * U));
      const z = 150 * U;
      for (let r = 0, nr = LOW ? 1 : 2; r < nr; r++) {
        const y = line + (125 + r * 150) * U;
        if (y - z / 2 < bot && y + z / 2 > v.y0) strip(c, 'W3_1', v.x0, x1, y, z, z, t * 24 * U, (0.95 - r * 0.35) * f);
      }
      if (!LOW)
        stripW(c, 'W1_2', v.x0, x1, line - 42 * U, 440 * U, 213 * U, -t * 46 * U, 0.88 * f, 20 * U, 72 * U, t * 1.6 + 2 + v.x0 / (72 * U));
      stripW(
        c,
        'W1_1',
        v.x0,
        x1,
        line + 8 * U + 5 * U * Math.sin(t * 4),
        400 * U,
        169 * U,
        -t * 84 * U + 170 * U,
        f,
        17 * U,
        58 * U,
        -t * 2.1 + v.x0 / (58 * U)
      );
      strip(c, 'W1_3', v.x0, x1, line + 66 * U + 4 * U * Math.sin(t * 5 + 1), 330 * U, 98 * U, -t * 120 * U, 0.95 * f);
    } else {
      for (let i = 0, nn = N(4, 2); i < nn; i++) {
        const cyc = (t * 1.5 + hs(i, 21)) % 1,
          z = (100 + 60 * hs(i, 22)) * U * (0.6 + 0.4 * ease(cyc * 2)),
          x = v.x0 + ((i + 0.5 + 0.5 * (hs(i, 23 + ((t * 1.5 + hs(i, 21)) | 0)) - 0.5)) * v.w) / nn;
        art(
          c,
          'W2_' + ((i % 2) + 1),
          x,
          line - 74 * U - 26 * U * ease(cyc),
          z,
          z,
          0.95 * f * Math.min(1, cyc * 6, (1 - cyc) * 2.2),
          0,
          i % 4 > 1
        );
      }
      for (let i = 0, nn = N(4, 2); i < nn; i++)
        art(
          c,
          'W4_' + ((i % 2) + 1),
          v.x0 + ((i + 0.5) * v.w) / nn,
          line - 112 * U - 14 * U * Math.sin(t * 3 + i),
          190 * U,
          92 * U,
          0.4 * f
        );
    }
  }
  function haze(c, v, U, a, q) {
    for (let i = 0, nn = N(6, 3); i < nn; i++)
      art(
        c,
        'W4_' + ((i % 2) + 1),
        v.x0 + hs(i, 51) * v.w + q * 20 * U,
        v.y0 + ((i + 0.5 + 0.4 * (hs(i, 52) - 0.5)) / nn) * v.h + q * 70 * U,
        220 * U,
        150 * U,
        0.42 * a,
        0,
        i % 4 > 1
      );
    for (let i = 0, nn = N(4, 2); i < nn; i++) {
      const z = 110 * U;
      art(c, 'W2_2', v.x0 + (0.1 + 0.8 * hs(i, 54)) * v.w, v.y0 + ((hs(i, 55) + q * 0.6) % 1) * v.h, z, z, 0.5 * a, 2.2 + hs(i, 56));
    }
  }
  // ── 뇌룡(새 그림): 위에 먹구름 띠, 큰 줄기 하나와 맞은 자리마다 작은 줄기, 금박 조각
  function storm2(c, v, s, U, f, layer) {
    const k = s.t;
    if (layer === 'main') {
      const y = v.y0 + 46 * U;
      if (!LOW) strip(c, 'E4_1', v.x0, v.x0 + v.w, y - 14 * U, 470 * U, 209 * U, v.now * 30 * U, 0.75 * f);
      for (let i = 0; i < 3; i++) {
        const fl = Math.sin(v.now * 23 + i * 2.1);
        if (fl > 0.6)
          wash(c, v.x0 + hs(i, (v.now * 7) | 0) * v.w, v.y0 + 60 * U, 90 * U, 60 * U, '246,214,110', 0.7 * f * (fl - 0.6) * 2.5);
      }
      strip(c, 'E4_1', v.x0, v.x0 + v.w, y, 390 * U, 174 * U, -v.now * 46 * U, 0.92 * f);
    } else {
      const top = v.y0 - 10 * U;
      if (k < 0.55) {
        const a = (k < 0.08 ? 1 : 1 - (k - 0.08) / 0.47) * f,
          hx = s.ox + 4 * U,
          hy = s.oy - 66 * U;
        if (ON59) wash(c, hx, hy, 120 * U, 92 * U, '40,36,32', 0.3 * a);
        else wash(c, hx, hy, 130 * U, 100 * U, '246,214,110', 0.5 * a);
        art(c, 'E3_1', hx, hy, 150 * U, 150 * U, a, k * 0.5);
        zap(c, k < 0.2 ? 'E1_1' : 'E1_2', s.ox + 76 * U, top, hx, hy, a, 185 * U, false);
      }
      const fresh = [],
        seen = SEEN[v.mode] || (SEEN[v.mode] = new Set());
      for (const b of s.bolts || []) {
        const id = (b.x | 0) + ',' + (b.y | 0),
          a = (1 - cl(b.k, 0, 1)) * f,
          n = Math.abs(b.x * 7 + b.y) | 0;
        if (!seen.has(id)) {
          seen.add(id);
          fresh.push(b);
        }
        const z = (84 + 34 * ease(b.k * 3)) * U;
        if (ON59) wash(c, b.x, b.y, 72 * U, 54 * U, '40,36,32', 0.28 * a);
        else wash(c, b.x, b.y, 78 * U, 60 * U, '246,210,90', 0.5 * a);
        art(c, 'E3_' + ((n % 2) + 1), b.x, b.y, z, z, a, n % 6);
        const key = ['E2_2', 'E1_2', 'E2_3', 'E2_1'][n % 4];
        zap(
          c,
          key,
          b.x + (hs(b.x, 1) - 0.5) * 160 * U,
          top,
          b.x,
          b.y,
          Math.min(1, a * 1.3),
          { E1_2: 120, E2_1: 78, E2_2: 120, E2_3: 125 }[key] * U,
          n % 3 === 0,
          key !== 'E1_2' && !ON59 // 금빛 겉테는 v58 까지
        );
      }
      if (seen.size > 400) seen.clear();
      flakes(v, U, fresh);
      drawFlakes(c, v, U, 1);
      if (k < 0.08) {
        c.fillStyle = `rgba(255,244,200,${((ON59 ? 0.16 : 0.32) * (1 - k / 0.08)).toFixed(3)})`;
        c.fillRect(v.x0, v.y0, v.w, v.h);
      }
    }
  }
  // ── 풍룡(새 그림): 큰 쓸기 획 → 용 둘레 바람 고리 두 장, 댓잎·구름이 휘말림
  const W74 = () => (window.WIND74 && window.WIND74.on ? window.WIND74 : null); // v74b 풍룡 필살 칼바람
  function wind2(c, v, s, U, f, layer) {
    const k = s.t,
      cx = s.bx,
      cy = s.by,
      R = Math.max(s.r || 0, 64 * U),
      M = Math.max(v.w, v.h) * 0.62,
      t = v.now;
    if (layer === 'main') {
      if (k > 0.04 && k < 0.95) {
        const q = ease((k - 0.04) / 0.7),
          z = (R + (0.2 + 0.8 * q) * M) * 1.9;
        if (W74()) W74().sweep(c, cx, cy, z * 0.42, q, (1 - q * q) * cl((k - 0.04) / 0.08, 0, 1) * f, t, LOW);
        else art(c, 'N2_1', cx, cy, z, z, 0.85 * (1 - q) * cl((k - 0.04) / 0.08, 0, 1) * f, t * 2.4);
      }
      window.INK53.windLines(c, v, U, f, t);
    } else {
      if (W74()) W74().ring(c, cx, cy, R * 1.3, 0.95 * f, t * 6, LOW);
      else {
        art(c, 'N1_1', cx, cy, R * 2.9, R * 2.9, 0.9 * f, t * 6);
        if (!LOW) art(c, 'N1_2', cx, cy, R * 3.5, R * 3.5, 0.7 * f, 1 + t * 3.6);
      }
      for (let i = 0, nn = N(4, 2); i < nn; i++) {
        const an = ((i + 0.5 * hs(i, 77)) / nn) * TAU + t * 1.3,
          rr = R * (2.2 + 0.7 * hs(i, 78)),
          w = (i % 2 ? 74 : 92) * U;
        art(
          c,
          'N5_' + ((i % 2) + 1),
          cx + Math.cos(an) * rr,
          cy + Math.sin(an) * rr,
          w,
          w * (i % 2 ? 0.744 : 0.457),
          0.9 * f,
          0,
          Math.sin(an) > 0
        );
      }
      for (let i = 0, nn = N(12, 5); i < nn; i++) {
        const an = hs(i, 73) * TAU + t * (2.2 + hs(i, 74)),
          rr = R * (1.3 + 1.6 * hs(i, 75)) + Math.sin(t * 3 + i) * 10 * U;
        piece(
          c,
          'N4_1',
          i % 6,
          cx + Math.cos(an) * rr,
          cy + Math.sin(an) * rr * 0.9,
          (34 + 14 * hs(i, 76)) * U,
          an + Math.PI / 2 + Math.sin(t * 5 + i) * 0.4,
          0.95 * f
        );
      }
    }
  }
  // ── 청룡: 별자리(ink53.js, v56 = star54.js)
  const beam2 = (c, v, s, U, f, layer) => window.INK53.beam(c, v, s, U, f, layer);
  // ── 여운(새 그림)
  function afterNew(c, v, S, layer, ta, g, U) {
    const main = layer === 'main';
    if (S.kind === 'vortex') after2(c, S, layer, ta, g, U);
    else if (S.kind === 'storm') {
      if (main) strip(c, 'E4_1', v.x0, v.x0 + v.w, v.y0 + 46 * U - ta * 40 * U, 390 * U, 174 * U, -v.now * 46 * U, 0.8 * g);
      else drawFlakes(c, v, U, 1);
    } else if (main) {
      if (S.kind === 'firesea') soot(c, v, U, 0.75 * g);
    } else if (S.kind === 'firesea') {
      sparks(c, v, U, g, N(5, 2), 0.9);
      for (let i = 0, nn = N(3, 2); i < nn; i++)
        art(
          c,
          'C3_' + ((i % 2) + 1),
          v.x0 + ((i + 0.5) / nn) * v.w,
          v.y0 + v.h * (0.9 - ta * 0.4 - 0.2 * hs(i, 92)),
          190 * U,
          150 * U,
          0.22 * g,
          i
        );
    } else if (S.kind === 'tide') haze(c, v, U, g, 1 + ta);
    else if (S.kind === 'shield')
      for (let i = 0, nn = N(12, 4); i < nn; i++) {
        const an = hs(i, 73) * TAU,
          rr = (Math.max(S.r || 0, 64 * U) * 1.5 + ta * 420 * U) * (0.8 + 0.5 * hs(i, 75));
        piece(
          c,
          'N4_1',
          i % 6,
          S.bx + Math.cos(an) * rr,
          S.by + Math.sin(an) * rr + ta * ta * 200 * U,
          (34 + 14 * hs(i, 76)) * U,
          an + ta * 6,
          0.95 * g
        );
      }
    else if (S.kind === 'beam') window.INK53.beamAfter(c, v, S, ta, g, U);
  }

  // 번개 한 줄: 갈필 먹 + 금빛 속
  function bolt(c, x1, y1, x2, y2, w, a, seed, U) {
    if (a <= 0.01) return;
    const n = 7,
      pts = [[x1, y1]],
      l = Math.hypot(x2 - x1, y2 - y1) || 1,
      nx = -(y2 - y1) / l,
      ny = (x2 - x1) / l;
    for (let i = 1; i < n; i++) {
      const q = i / n,
        j = (hs(seed, i) - 0.5) * 2 * (30 + 50 * hs(seed, i + 9)) * U;
      pts.push([x1 + (x2 - x1) * q + nx * j, y1 + (y2 - y1) * q + ny * j]);
    }
    pts.push([x2, y2]);
    brush(c, pts, w, `rgba(24,20,16,${0.85 * a})`, seed, { head: 0.04, tail: 0.25, dry: true });
    for (const bi of [2, 4]) {
      const p = pts[bi],
        q = pts[bi + 1],
        dx = q[0] - p[0],
        dy = q[1] - p[1],
        s = hs(seed, bi + 30) < 0.5 ? -1 : 1;
      brush(
        c,
        [
          p,
          [p[0] + dx * 0.5 + s * dy * 0.6, p[1] + dy * 0.5 - s * dx * 0.6],
          [p[0] + dx * 0.8 + s * dy * 1.1, p[1] + dy * 0.8 - s * dx * 1.1]
        ],
        w * 0.4,
        `rgba(24,20,16,${0.7 * a})`,
        seed + bi,
        { head: 0.05, tail: 0.6 }
      );
    }
    brush(c, pts, w * 0.38, `rgba(246,204,72,${0.95 * a})`, seed + 3, { head: 0.06, tail: 0.3 });
  }
  // 신수 실루엣: 용 시트 첫 칸을 먹색으로
  const SIL = new Map();
  function silOf(im) {
    if (!im) return null;
    let s = SIL.get(im);
    if (s) return s;
    const cw = im.width / 3,
      ch = im.height / 2,
      c = document.createElement('canvas');
    c.width = Math.round(cw / 2);
    c.height = Math.round(ch / 2);
    const x = c.getContext('2d');
    x.drawImage(im, 0, 0, cw, ch, 0, 0, c.width, c.height);
    x.globalCompositeOperation = 'source-in';
    x.fillStyle = 'rgb(28,44,78)';
    x.fillRect(0, 0, c.width, c.height);
    SIL.set(im, c);
    return c;
  }

  // ── 상태(그리기 전용): 여운용 마지막 모습 · 금박 조각
  const LAST = {},
    FLK = {},
    SEEN = {};
  function remember(v, s) {
    LAST[v.mode] = {
      kind: s.kind,
      dur: s.dur,
      ox: s.ox,
      oy: s.oy,
      a: s.a,
      cx: s.cx,
      cy: s.cy,
      r: s.r,
      w: s.w,
      len: s.len,
      bx: s.bx,
      by: s.by,
      end: v.now,
      line: s.line
    };
  }
  function flakes(v, U, add) {
    const L = FLK[v.mode] || (FLK[v.mode] = []);
    if (add)
      for (const p of add)
        for (let j = 0; j < N(3); j++)
          if (L.length < N(30))
            L.push({
              x: p.x + (hs(p.x, j) - 0.5) * 90 * U,
              y: p.y + (hs(p.y, j) - 0.5) * 60 * U,
              t0: v.now,
              s: (5 + 6 * hs(j, p.x)) * U,
              r: hs(p.y, j + 3) * TAU,
              sp: (hs(j, p.y) - 0.5) * 6
            });
    return L;
  }

  // ── 공통 예고 (적 아래 층)
  function under(c, v, s, U) {
    const k = s.t,
      pre = 0.28,
      f = cl((s.dur - k) / 0.4, 0, 1),
      rgb = COL[s.kind];
    const dark = s.kind === 'firesea' || LOW ? 0 : (k < pre ? 0.24 * ease(k / pre) : 0.24 - 0.12 * cl((k - pre) / 0.5, 0, 1)) * f;
    if (dark > 0.004) {
      c.fillStyle = `rgba(26,20,16,${dark.toFixed(3)})`;
      c.fillRect(v.x0, v.y0, v.w, v.h);
    }
    wash(c, s.ox, s.oy, 130 * U, 130 * U, rgb, 0.4 * f * (k < pre ? ease(k / pre) : 1) * (0.85 + 0.15 * Math.sin(v.now * 10))); // 용 둘레 주 색 번짐
    if (k < pre + 0.12) {
      const q = ease(k / (pre + 0.12)),
        M = Math.max(v.w, v.h) * 0.62; // 먹이 용에게 모임
      for (let i = 0, nn = N(12, 5); i < nn; i++) {
        const an = (i / 12) * TAU + hs(i, 3) * 0.4,
          R0 = (0.55 + 0.3 * hs(i, 4)) * M,
          r1 = R0 * (1 - q) + 46 * U,
          r2 = r1 + (100 + 70 * hs(i, 5)) * U * (1 - q * 0.6),
          ca = Math.cos(an),
          sa = Math.sin(an);
        brush(
          c,
          seg(s.ox + ca * r2, s.oy + sa * r2, s.ox + ca * r1, s.oy + sa * r1, 5, 14 * U, i),
          (11 + 7 * hs(i, 6)) * U,
          i % 3 ? `rgba(28,22,18,${0.6 * (1 - q * 0.5)})` : `rgba(${rgb},${0.7 * (1 - q * 0.5)})`,
          i + 7,
          { head: 0.1, tail: 0.6, dry: true }
        );
      }
    }
  }

  // ── 화룡: 붉은 먹 불길이 붓 자국처럼 치솟고, 불티가 종이를 태우듯 번짐
  function burns(c, v, U, a) {
    for (let i = 0, nn = N(5, 2); i < nn; i++) {
      const x = v.x0 + (0.1 + 0.8 * hs(i, 41)) * v.w,
        y = v.y0 + (0.3 + 0.65 * hs(i, 42)) * v.h,
        r = (18 + 22 * hs(i, 43)) * U; // 불티에 그을린 종이
      for (let j = 0, nj = LOW ? 2 : 4; j < nj; j++) {
        const an = hs(i, j + 45) * TAU,
          d = r * 0.5 * hs(j, i + 46);
        wash(c, x + Math.cos(an) * d, y + Math.sin(an) * d * 0.7, r * (0.6 + 0.4 * hs(i, j + 47)), r * 0.5, '74,38,22', 0.38 * a);
      }
      for (let j = 0; j < 2; j++) {
        const a0 = hs(i, j + 44) * TAU;
        brush(
          c,
          arcPts(x, y, r * 0.8, r * 0.95, a0, a0 + 1.4 + hs(j, i) * 1.2, 12),
          3.2 * U,
          `rgba(236,124,44,${0.7 * a})`,
          i * 3 + j + 90,
          { head: 0.2, tail: 0.6 }
        );
      }
    }
  }
  function embers(c, v, U, a, n, sp) {
    for (let i = 0; i < n; i++) {
      const cyc = (v.now * sp + hs(i, 9)) % 1,
        x = v.x0 + hs(i, 8) * v.w + Math.sin(v.now * 3 + i) * 14 * U,
        y = v.y0 + v.h * (1.02 - cyc * 0.95),
        r = (2 + 3.5 * hs(i, 7)) * U,
        al = a * Math.min(1, (1 - cyc) * 3);
      c.fillStyle = `rgba(60,24,14,${0.7 * al})`;
      c.beginPath();
      c.arc(x, y, r * 1.5, 0, TAU);
      c.fill();
      c.fillStyle = `rgba(252,156,60,${al})`;
      c.beginPath();
      c.arc(x, y, r, 0, TAU);
      c.fill();
    }
  }
  function fire(c, v, s, U, f, layer) {
    const k = s.t,
      bot = v.y0 + v.h,
      rise = ease(k / 0.45),
      hh = v.h * (0.3 + 0.62 * rise);
    if (layer === 'main') {
      const g = c.createLinearGradient(0, bot, 0, bot - hh);
      g.addColorStop(0, `rgba(170,40,24,${0.46 * f})`);
      g.addColorStop(0.55, `rgba(206,74,36,${0.24 * f})`);
      g.addColorStop(1, 'rgba(220,110,40,0)');
      c.fillStyle = g;
      c.fillRect(v.x0, bot - hh, v.w, hh);
      const n = Math.max(3, Math.round(Math.ceil(v.w / (95 * U)) * DK * (LOW ? 0.7 : 1)));
      for (let i = 0; i < n; i++) {
        const x = v.x0 + ((i + 0.5) * v.w) / n + (hs(i, 1) - 0.5) * 50 * U,
          h = hh * (0.45 + 0.55 * hs(i, 2)) * (0.85 + 0.15 * Math.sin(v.now * 6 + i * 1.9)),
          wd = (80 + 50 * hs(i, 4)) * U,
          sw = (hs(i, 3) < 0.5 ? -1 : 1) * (30 + 30 * hs(i, 5)) * U,
          pts = [];
        for (let j = 0; j <= 10; j++) {
          const q = j / 10;
          pts.push([x + Math.sin(q * 5.2 + v.now * 6 + i * 2) * 16 * U * q + sw * Math.sin(q * Math.PI * 0.9) * q, bot + 16 * U - h * q]);
        }
        brush(c, pts, wd, `rgba(190,44,26,${0.5 * f})`, i, { head: 0.02, tail: 0.85, dry: true, dots: v.low ? 0 : 3 }); // 불 혀: 밑이 넓고 S자로 휘며 끝이 갈라짐
        if (!LOW) brush(c, pts.slice(0, 7), wd * 0.42, `rgba(70,16,10,${0.32 * f})`, i + 40, { head: 0.03, tail: 0.7 }); // 먹 심
        brush(c, pts.slice(4), wd * 0.2, `rgba(250,160,60,${0.55 * f})`, i + 80, { head: 0.15, tail: 0.75 });
      }
      if (s.A && !LOW) {
        const tw = 150 * U;
        for (let row = 0; row < (v.mode === 'sky' ? 1 : 2); row++) {
          const y = bot - hh * (0.15 + row * 0.35),
            fr = (((v.now * 10) | 0) + row) % 4;
          for (let x = v.x0 - ((v.now * 40 * U + row * 60 * U) % tw); x < v.x0 + v.w + tw; x += tw * 0.8)
            cell(c, s.A, fr, 0, x, y, tw, tw, 0.7 * f);
        }
      }
      if (k < 0.1) {
        c.fillStyle = `rgba(232,96,40,${(0.3 * (1 - k / 0.1)).toFixed(3)})`;
        c.fillRect(v.x0, v.y0, v.w, v.h);
      } // 절정 순간 붉은 번쩍(0.1초)
    } else {
      if (k > 0.2) burns(c, v, U, f * cl((k - 0.2) / 0.3, 0, 1));
      embers(c, v, U, f, N(20, 6), 0.6);
    }
  }
  // ── 수룡: 해일 — 청해파 문양의 큰 물결이 밀고 지나가며 물안개
  function water(c, v, s, U, f, layer) {
    const line = s.line == null ? v.y0 + v.h : s.line,
      bot = v.y0 + v.h,
      gone = line < v.y0 - 60 * U;
    if (layer === 'main') {
      if (!gone) {
        const top = Math.max(v.y0, line),
          g = c.createLinearGradient(0, line - 40 * U, 0, line + 260 * U);
        g.addColorStop(0, `rgba(30,70,140,0)`);
        g.addColorStop(0.2, `rgba(30,70,140,${0.42 * f})`);
        g.addColorStop(1, `rgba(20,44,96,${0.3 * f})`);
        c.fillStyle = g;
        c.fillRect(v.x0, line - 40 * U, v.w, Math.max(0, bot - line + 40 * U));
        const R = 26 * U;
        c.lineWidth = 2.2 * U; // 청해파: 겹친 반원 비늘
        for (let r = 0, nr = LOW ? 3 : 6; r < nr; r++) {
          const y = line + 40 * U + r * R * 0.9;
          if (y > bot + R || y < top - R) continue;
          const al = (0.42 - r * 0.06) * f;
          if (al <= 0) break;
          c.strokeStyle = `rgba(234,240,246,${al})`;
          for (let x = v.x0 - (r % 2 ? R : 0) - ((v.now * 30 * U) % (R * 2)); x < v.x0 + v.w + R; x += R * 2)
            for (let m = 0; m < 3; m++) {
              c.beginPath();
              c.arc(x, y, R - m * R * 0.32, Math.PI, TAU);
              c.stroke();
            }
        }
        if (s.A) {
          const tw = 170 * U,
            fr = ((v.now * 10) | 0) % 4;
          for (let x = v.x0 - ((v.now * 70 * U) % (tw * 0.75)); x < v.x0 + v.w + tw; x += tw * 0.75)
            cell(c, s.A, fr, 1, x, line - 30 * U, tw, tw, 0.88 * f);
        }
      }
    } else {
      if (!gone) {
        for (let q = 0; q < 4; q++) {
          const pts = [];
          for (let i = 0; i <= 10; i++) {
            const x = v.x0 + ((q + i / 10) * v.w) / 4 + 6 * U;
            pts.push([x, line - 70 * U + Math.sin(x / (40 * U) + v.now * 9 + q) * 12 * U]);
          }
          brush(c, pts, 12 * U, `rgba(248,246,236,${0.9 * f})`, q + 5, { head: 0.15, tail: 0.4, dry: true, dots: v.low ? 0 : 5 });
        } // 물보라 흰 획
        for (let i = 0, nn = N(8, 3); i < nn; i++)
          wash(
            c,
            v.x0 + ((i + 0.5) * v.w) / nn,
            line - 110 * U - 20 * U * Math.sin(v.now * 3 + i),
            90 * U,
            50 * U,
            '244,248,250',
            0.32 * f
          );
      } // 물안개
      else mist(c, v, U, f, (s.t - (s.rise || 1)) * 0.6);
    }
  }
  function mist(c, v, U, a, q) {
    for (let i = 0, nn = N(9, 3); i < nn; i++)
      wash(c, v.x0 + hs(i, 51) * v.w, v.y0 + (0.1 + 0.8 * hs(i, 52)) * v.h + q * 80 * U, 110 * U, 60 * U, '238,244,248', 0.36 * a);
    c.fillStyle = `rgba(60,110,170,${0.7 * a})`;
    for (let i = 0, nn = N(24, 8); i < nn; i++) {
      const y = v.y0 + ((hs(i, 55) + q * 0.8) % 1) * v.h,
        x = v.x0 + hs(i, 54) * v.w;
      c.beginPath();
      c.ellipse(x, y, 2.4 * U, 5 * U, 0, 0, TAU);
      c.fill();
    }
  }
  // ── 뇌룡: 금빛 번개가 갈필로 꺾여 내리치고 잔상이 금박처럼 남음
  function storm(c, v, s, U, f, layer) {
    const k = s.t;
    if (layer === 'main') {
      for (let i = 0, nn = N(7, 4); i < nn; i++)
        wash(c, v.x0 + ((i + 0.5) * v.w) / nn, v.y0 + 30 * U + 20 * U * hs(i, 61), 130 * U, 80 * U, '30,26,34', 0.55 * f); // 위쪽 먹구름
      for (let i = 0; i < 3; i++) {
        const fl = Math.sin(v.now * 23 + i * 2.1);
        if (fl > 0.6)
          wash(c, v.x0 + hs(i, (v.now * 7) | 0) * v.w, v.y0 + 40 * U, 70 * U, 40 * U, '246,214,110', 0.5 * f * (fl - 0.6) * 2.5);
      }
    } else {
      if (k < 0.55) {
        const a = k < 0.08 ? 1 : 1 - (k - 0.08) / 0.47;
        bolt(c, s.ox + 70 * U, v.y0 - 20 * U, s.ox + 6 * U, s.oy - 70 * U, 44 * U, a * f, 777, U);
        wash(c, s.ox, s.oy - 70 * U, 120 * U, 90 * U, '246,214,110', 0.45 * a * f);
      } // 절정: 용 앞으로 내리꽂는 큰 번개
      const fresh = [];
      const seen = SEEN[v.mode] || (SEEN[v.mode] = new Set());
      for (const b of s.bolts || []) {
        const key = (b.x | 0) + ',' + (b.y | 0),
          a = 1 - cl(b.k, 0, 1);
        if (!seen.has(key)) {
          seen.add(key);
          fresh.push(b);
        }
        bolt(c, b.x + (hs(b.x, 1) - 0.5) * 160 * U, v.y0 - 20 * U, b.x, b.y, 24 * U, a * f, (b.x * 7 + b.y) | 0, U);
        wash(c, b.x, b.y, 70 * U, 50 * U, '246,210,90', 0.5 * a * f);
      }
      if (seen.size > 400) seen.clear();
      flakes(v, U, fresh);
      drawFlakes(c, v, U, 1);
      if (k < 0.08) {
        c.fillStyle = `rgba(255,244,200,${(0.32 * (1 - k / 0.08)).toFixed(3)})`;
        c.fillRect(v.x0, v.y0, v.w, v.h);
      }
    }
  }
  function drawFlakes(c, v, U, a) {
    const L = FLK[v.mode];
    if (!L) return;
    for (let i = L.length - 1; i >= 0; i--) {
      const p = L[i],
        age = v.now - p.t0;
      if (age > 1.5 || age < 0) {
        L.splice(i, 1);
        continue;
      }
      const al = a * Math.min(1, (1.5 - age) * 1.4),
        y = p.y + age * 46 * U,
        x = p.x + Math.sin(age * 3 + p.r) * 10 * U,
        sz = p.s * (0.6 + 0.4 * Math.abs(Math.cos(age * p.sp + p.r)));
      if (USE[v.mode] && USE[v.mode].on) {
        const i6 = ((p.r * 10) | 0) % 6,
          kx = 0.35 + 0.65 * Math.abs(Math.cos(age * p.sp + p.r));
        if (ON59) {
          // 먹 조각 안에 금빛 심
          piece(c, 'E5_1', i6, x, y, p.s * 2.1, p.r + age * p.sp, al * 0.7, kx, '30,27,24');
          piece(c, 'E5_1', i6, x, y, p.s * 1, p.r + age * p.sp, al, kx);
        } else piece(c, 'E5_1', i6, x, y, p.s * 3.4, p.r + age * p.sp, al, kx);
        continue;
      }
      c.save();
      c.translate(x, y);
      c.rotate(p.r + age * p.sp);
      c.fillStyle = `rgba(70,50,20,${0.6 * al})`;
      c.fillRect(-sz / 2 - U, -p.s / 2 - U, sz + 2 * U, p.s + 2 * U);
      c.fillStyle = `rgba(238,192,64,${al})`;
      c.fillRect(-sz / 2, -p.s / 2, sz, p.s);
      c.restore();
    }
  }
  // ── 풍룡: 회오리 먹선이 화면을 쓸고 댓잎·구름 조각이 휘말림
  function leaf(c, x, y, an, L, col, U) {
    c.save();
    c.translate(x, y);
    c.rotate(an);
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(-L, 0);
    c.quadraticCurveTo(0, -L * 0.36, L, 0);
    c.quadraticCurveTo(0, L * 0.36, -L, 0);
    c.fill();
    c.strokeStyle = 'rgba(24,40,28,0.7)';
    c.lineWidth = 1.2 * U;
    c.beginPath();
    c.moveTo(-L * 0.8, 0);
    c.lineTo(L * 0.9, 0);
    c.stroke();
    c.restore();
  }
  function wind(c, v, s, U, f, layer) {
    const k = s.t,
      cx = s.bx,
      cy = s.by,
      R = Math.max(s.r || 0, 64 * U),
      M = Math.max(v.w, v.h) * 0.62;
    if (layer === 'main') {
      if (k > 0.04 && k < 0.95) {
        const q = ease((k - 0.04) / 0.7),
          a = (1 - q) * f; // 절정: 화면을 쓸고 가는 큰 회오리 세 획
        for (let j = 0; j < 3; j++) {
          const a0 = (j * TAU) / 3 + v.now * 2.4;
          brush(
            c,
            arcPts(cx, cy, R * 0.9, R + (0.25 + 0.9 * q) * M, a0, a0 + 2.6, 26),
            40 * U * (1 - q * 0.4),
            `rgba(40,116,88,${0.55 * a})`,
            j + 11,
            { head: 0.08, tail: 0.5, dry: true, dots: 4 }
          );
        }
      }
      for (let i = 0, nn = N(7, 2); i < nn; i++) {
        const y = v.y0 + hs(i, 71) * v.h,
          x = v.x0 - 0.2 * v.w + ((v.now * 700 * U + hs(i, 72) * v.w * 1.4) % (v.w * 1.4));
        brush(c, seg(x, y, x + 180 * U, y - 30 * U, 6, 10 * U, i + 70), 8 * U, `rgba(40,92,70,${0.5 * f})`, i + 70, {
          head: 0.2,
          tail: 0.6,
          dry: true
        });
      }
    } // 바람 결
    else {
      cell(c, s.A, ((v.now * 12) | 0) % 4, 3, cx, cy, R * 2.7, R * 2.7, 0.7 * f, v.now * 7);
      for (let j = 0; j < 3; j++) {
        const a0 = v.now * 6 + j * 2.1;
        brush(
          c,
          arcPts(cx, cy, R * (0.95 + j * 0.16), R * (1.05 + j * 0.16), a0, a0 + 3.4, 20),
          11 * U,
          `rgba(36,104,80,${0.62 * f})`,
          j + 21,
          { head: 0.1, tail: 0.5, dry: true }
        );
      }
      for (let i = 0, nn = N(14, 5); i < nn; i++) {
        const an = hs(i, 73) * TAU + v.now * (2.2 + hs(i, 74)),
          rr = R * (1.25 + 1.7 * hs(i, 75)) + Math.sin(v.now * 3 + i) * 10 * U;
        leaf(
          c,
          cx + Math.cos(an) * rr,
          cy + Math.sin(an) * rr * 0.9,
          an + Math.PI / 2 + Math.sin(v.now * 5 + i) * 0.4,
          (10 + 6 * hs(i, 76)) * U,
          `rgba(${i % 3 ? '74,146,84' : '150,180,90'},${0.92 * f})`,
          U
        );
      }
      for (let i = 0, nn = N(5, 2); i < nn; i++) {
        const an = hs(i, 77) * TAU - v.now * 1.6,
          rr = R * (2.2 + 0.8 * hs(i, 78)),
          x = cx + Math.cos(an) * rr,
          y = cy + Math.sin(an) * rr;
        wash(c, x, y, 44 * U, 26 * U, '250,248,240', 0.75 * f);
        brush(c, arcPts(x, y + 4 * U, 30 * U, 30 * U, Math.PI * 1.05, Math.PI * 1.95, 10), 3 * U, `rgba(40,60,56,${0.5 * f})`, i + 80, {
          head: 0.2,
          tail: 0.4
        });
      }
    }
  } // 구름 조각
  // ── 흑룡: 짙은 먹이 종이를 삼키듯 번지고 그 안에서 흰 달·눈빛
  function moon(c, x, y, r, a) {
    if (a <= 0.01) return;
    c.save();
    c.beginPath();
    c.rect(x - r * 3, y - r * 3, r * 6, r * 6);
    c.arc(x + r * 0.42, y - r * 0.16, r * 0.86, 0, TAU, true);
    c.clip('evenodd');
    c.fillStyle = `rgba(246,242,228,${a})`;
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    c.fill();
    c.restore();
  }
  function dark(c, v, s, U, f, layer) {
    const k = s.t,
      cx = s.cx,
      cy = s.cy,
      R0 = Math.max(s.r || 0, 110 * U),
      q = ease(k / 0.5),
      R = R0 * (0.45 + 1.0 * q);
    if (layer === 'main') {
      if (!LOW) {
        c.fillStyle = `rgba(20,16,24,${(0.2 * f * q).toFixed(3)})`;
        c.fillRect(v.x0, v.y0, v.w, v.h);
      }
      wash(c, cx, cy, R * 1.35, R * 1.25, '20,16,24', 0.8 * f);
      for (let i = 0, nn = LOW ? 0 : N(9, 4); i < nn; i++) {
        const an = (i / nn) * TAU + hs(i, 81),
          rr = R * (0.95 + 0.25 * hs(i, 82));
        wash(c, cx + Math.cos(an) * rr, cy + Math.sin(an) * rr, R * 0.5, R * 0.42, '24,18,30', 0.55 * f);
      } // 번지는 가장자리
      cell(c, s.B, Math.min(3, (q * 3.99) | 0), 0, cx, cy, R * 1.7, R * 1.7, 0.75 * f, -v.now * 4);
      for (let j = 0, nj = LOW ? 3 : 5; j < nj; j++) {
        const a0 = (j * TAU) / nj - v.now * 3;
        brush(c, arcPts(cx, cy, R * 1.25, R * 0.12, a0, a0 + 3.3, 22), 18 * U, `rgba(86,56,120,${0.55 * f})`, j + 31, {
          head: 0.1,
          tail: 0.6,
          dry: true
        });
      }
    } else {
      const ma = f * cl((k - 0.22) / 0.25, 0, 1);
      moon(c, cx, cy - R * 0.42, 24 * U, 0.92 * ma);
      const blink = 0.75 + 0.25 * Math.sin(v.now * 6);
      c.fillStyle = `rgba(250,246,236,${0.95 * ma * blink})`;
      for (const sd of [-1, 1]) {
        c.save();
        c.translate(cx + sd * 15 * U, cy + 6 * U);
        c.rotate(sd * 0.32);
        c.beginPath();
        c.ellipse(0, 0, 9 * U, 2.8 * U, 0, 0, TAU);
        c.fill();
        c.restore();
      }
    }
  } // 흰 눈빛 둘
  // ── 청룡: 오색(오방색) 여의주 빛 + 용 전신 실루엣이 화면을 가로지르는 신수
  function beam(c, v, s, U, f, layer) {
    const k = s.t,
      ox = s.bx,
      oy = s.by,
      L = s.len || v.h,
      Wd = Math.max((s.w || 0) * 1.5, 46 * U);
    if (layer === 'main') {
      if (s.D && k > 0.08 && k < 1.5) {
        const q = (k - 0.08) / 1.42,
          sil = silOf(s.D),
          Hs = Math.max(v.w, v.h) * 0.9,
          Ws = (Hs * sil.width) / sil.height,
          d = -Hs * 0.35 + q * (L + Hs * 0.5),
          ca = Math.cos(s.a),
          sa = Math.sin(s.a); // 신수 실루엣
        c.save();
        c.globalAlpha = 0.34 * Math.sin(Math.PI * q) * f;
        c.translate(ox + ca * d, oy + sa * d);
        c.rotate(s.a + Math.PI / 2);
        c.drawImage(sil, -Ws / 2, -Hs * 0.4, Ws, Hs);
        c.restore();
      }
      c.save();
      c.translate(ox, oy);
      c.rotate(s.a);
      const g = c.createLinearGradient(0, -Wd, 0, Wd);
      g.addColorStop(0, 'rgba(250,246,232,0)');
      g.addColorStop(0.5, `rgba(250,246,232,${0.4 * f})`);
      g.addColorStop(1, 'rgba(250,246,232,0)');
      c.fillStyle = g;
      c.fillRect(0, -Wd, L, Wd * 2);
      c.restore();
    } else {
      c.save();
      c.translate(ox, oy);
      c.rotate(s.a);
      const n = LOW ? 10 : 16;
      for (let j = 0; j < 5; j++) {
        const pts = [];
        for (let i = 0; i <= n; i++) {
          const x = (L * i) / n;
          pts.push([x, Math.sin(x / (34 * U) - v.now * 9 + j * 1.26) * Wd * 0.34]);
        }
        brush(c, pts, Wd * 0.24, `rgba(${OBANG[j]},${0.82 * f})`, j + 41, { head: 0.02, tail: 0.25, dry: true });
      }
      c.restore();
      for (let j = 0; j < 5; j++) {
        const r = (16 + j * 7) * U * (1 + 0.08 * Math.sin(v.now * 8 + j));
        brush(
          c,
          arcPts(ox, oy, r, r, v.now * 3 + j * 1.3, v.now * 3 + j * 1.3 + 4.6, 18),
          4.5 * U,
          `rgba(${OBANG[j]},${0.85 * f})`,
          j + 51,
          { head: 0.1, tail: 0.5 }
        );
      }
    }
  } // 오색 여의주 고리

  // ── 여운: 끝난 뒤 0.9초
  function after(c, v, layer) {
    const S = LAST[v.mode];
    if (!S) {
      if (layer === 'fx') drawFlakes(c, v, v.u, 1);
      return;
    }
    const ta = v.now - S.end;
    if (ta > AFTER || ta < 0) {
      if (ta > AFTER) delete LAST[v.mode];
      if (layer === 'fx') drawFlakes(c, v, v.u, 1);
      return;
    }
    const g = 1 - ta / AFTER,
      U = v.u;
    if (USE[v.mode] && USE[v.mode].on) {
      if (layer === 'main' || layer === 'fx') afterNew(c, v, S, layer, ta, g, U);
      return;
    }
    if (layer === 'main') {
      if (S.kind === 'vortex') {
        const R = Math.max(S.r || 0, 110 * U) * (1.45 - 0.6 * ta);
        wash(c, S.cx, S.cy, R * 1.3, R * 1.2, '24,18,30', 0.6 * g);
      }
      if (S.kind === 'storm')
        for (let i = 0; i < 7; i++) wash(c, v.x0 + ((i + 0.5) * v.w) / 7, v.y0 + 30 * U, 130 * U, 80 * U, '30,26,34', 0.45 * g);
      return;
    }
    if (layer !== 'fx') return;
    if (S.kind === 'firesea') {
      burns(c, v, U, g);
      embers(c, v, U, g, N(16, 5), 0.9);
      for (let i = 0, nn = N(5, 2); i < nn; i++)
        wash(c, v.x0 + hs(i, 91) * v.w, v.y0 + v.h * (0.9 - ta * 0.5 - 0.3 * hs(i, 92)), 90 * U, 70 * U, '54,40,34', 0.25 * g);
    } else if (S.kind === 'tide') mist(c, v, U, g, 1 + ta);
    else if (S.kind === 'storm') drawFlakes(c, v, U, 1);
    else if (S.kind === 'shield') {
      for (let i = 0, nn = N(12, 4); i < nn; i++) {
        const an = hs(i, 73) * TAU,
          rr = (Math.max(S.r || 0, 64 * U) * 1.5 + ta * 420 * U) * (0.8 + 0.5 * hs(i, 75));
        leaf(
          c,
          S.bx + Math.cos(an) * rr,
          S.by + Math.sin(an) * rr + ta * ta * 200 * U,
          an + ta * 6,
          (10 + 6 * hs(i, 76)) * U,
          `rgba(74,146,84,${0.9 * g})`,
          U
        );
      }
    } else if (S.kind === 'vortex') moon(c, S.cx, S.cy - Math.max(S.r || 0, 110 * U) * 0.42, 24 * U, 0.9 * g);
    else if (S.kind === 'beam') {
      const L = S.len || v.h;
      for (let i = 0, nn = N(14, 5); i < nn; i++) {
        const d = L * hs(i, 95),
          ca = Math.cos(S.a),
          sa = Math.sin(S.a),
          o = (hs(i, 96) - 0.5) * 50 * U;
        wash(c, S.bx + ca * d - sa * o, S.by + sa * d + ca * o + ta * 40 * U, 14 * U, 14 * U, OBANG[i % 5], 0.8 * g);
      }
    }
  }

  // 낙관: 화면 오른쪽에 용마다 다른 글자 도장이 찍힘(0.05~0.25초 찍히고, 끝날 무렵 흐려짐). 보스전은 필살 이름도 붓 글씨로
  function seal(c, v, s) {
    const k = s.t,
      a = cl(k / 0.12, 0, 1) * cl((Math.min(s.dur, 1.8) - k) / 0.4, 0, 1);
    if (a <= 0.01) return;
    const sz = Math.min(54, v.w * 0.13),
      sc = 1 + 0.6 * (1 - ease(cl((k - 0.03) / 0.2, 0, 1))),
      x = v.w * (v.mode === 'boss' ? 0.8 : 0.86),
      y = v.h * (v.mode === 'sky' ? 0.47 : 0.3);
    c.save();
    c.translate(x, y);
    c.rotate(-0.06);
    c.scale(sc, sc);
    c.globalAlpha = a;
    c.fillStyle = `rgb(${s.kind === 'beam' ? '170,40,34' : COL[s.kind]})`;
    c.beginPath();
    c.moveTo(-sz / 2 + 4, -sz / 2);
    for (let i = 0; i < 12; i++) {
      const t = i / 12,
        j = (hs(i, 99) - 0.5) * 3;
      c.lineTo(-sz / 2 + sz * t, -sz / 2 + j);
    }
    c.lineTo(sz / 2, sz / 2 - 3);
    c.lineTo(-sz / 2 + 2, sz / 2);
    c.closePath();
    c.fill();
    c.fillStyle = 'rgba(248,242,228,0.95)';
    c.font = `700 ${Math.round(sz * 0.72)}px serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(SEAL[s.kind] || '龍', 0, sz * 0.04);
    if (v.mode === 'boss' && s.name) {
      c.fillStyle = 'rgba(28,22,18,0.92)';
      c.font = `700 ${Math.round(sz * 0.42)}px serif`;
      c.fillText(s.name, 0, sz * 0.95);
    }
    c.restore();
  }

  setTimeout(() => {
    for (const c of [
      ...Object.values(COL),
      ...OBANG,
      '62,30,18',
      '74,38,22',
      '54,40,34',
      '244,248,250',
      '238,244,248',
      '30,26,34',
      '246,214,110',
      '246,210,90',
      '250,248,240',
      '20,16,24',
      '24,18,30'
    ])
      blobC(c);
    const t = document.createElement('canvas').getContext('2d');
    t.font = '700 30px serif';
    t.fillText(Object.values(SEAL).join('') + '불바다해일번개폭풍회오리방패먹소용돌이오색광선', 0, 30);
  }, 0); // 낙관 글자도 한 번 그려 둠
  const NEWK = { firesea: fire2, tide: water2, storm: storm2, shield: wind2, vortex: dark2, beam: beam2 };
  const KIND = { firesea: fire, tide: water, storm, shield: wind, vortex: dark, beam };
  function layer(c, name, v, s) {
    LOW = !!v.low;
    c.save();
    try {
      if (!s) {
        after(c, v, name);
        return;
      }
      let u = USE[v.mode];
      if (!u || u.kind !== s.kind || s.t < u.t) u = USE[v.mode] = { kind: s.kind, on: has(s.kind), t: 0 };
      u.t = s.t; // 새 그림을 쓸지는 필살이 시작될 때 정함(도중에 안 바뀜)
      if (name === 'top') {
        (u.on ? seal2 : seal)(c, v, s);
        return;
      }
      if (name === 'main') remember(v, s);
      const U = v.u,
        f = cl(s.t / 0.1, 0, 1) * cl((s.dur - s.t) / 0.35, 0, 1),
        fn = u.on ? NEWK[s.kind] : KIND[s.kind];
      if (name === 'under') {
        (u.on ? under2 : under)(c, v, s, U, f);
        return;
      }
      if (fn) fn(c, v, s, U, f, name);
    } finally {
      c.restore();
    }
  }
  const kit = {
    N,
    cl,
    ease,
    hs,
    wash,
    brush,
    seg,
    arcPts,
    cell,
    bolt,
    silOf,
    leaf,
    embers,
    water,
    low(v) {
      LOW = !!v;
    }
  }; // v48: 화신(js/hero.js)이 같은 붓을 씀
  return {
    kit,
    layer,
    load,
    strip,
    has,
    art,
    tintOf: (k, rgb) => (ART[CELL[k][0]] ? tint(k, rgb) : null),
    unpack,
    warmUp,
    ready: (id) => !!ART.common && !!ART[id],
    tool: { ON60, stand, standInk, inkF, zap, piece, fire2, water2, sparks, haze, GOLD, WIND },
    density(k) {
      DK = Math.max(0.2, Math.min(1, +k || 1));
      return DK;
    },
    get k() {
      return DK;
    }
  }; // UltFX.density(0.5) = 입자 절반
})();
