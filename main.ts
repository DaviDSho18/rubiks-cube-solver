

import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const NODES = 30000000;

const BASIC = [
  { cp: [3, 0, 1, 2, 4, 5, 6, 7], co: [0, 0, 0, 0, 0, 0, 0, 0], ep: [3, 0, 1, 2, 4, 5, 6, 7, 8, 9, 10, 11], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { cp: [4, 1, 2, 0, 7, 5, 6, 3], co: [2, 0, 0, 1, 1, 0, 0, 2], ep: [8, 1, 2, 3, 11, 5, 6, 7, 4, 9, 10, 0], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { cp: [1, 5, 2, 3, 0, 4, 6, 7], co: [1, 2, 0, 0, 2, 1, 0, 0], ep: [0, 9, 2, 3, 4, 8, 6, 7, 1, 5, 10, 11], eo: [0, 1, 0, 0, 0, 1, 0, 0, 1, 1, 0, 0] },
  { cp: [0, 1, 2, 3, 5, 6, 7, 4], co: [0, 0, 0, 0, 0, 0, 0, 0], ep: [0, 1, 2, 3, 5, 6, 7, 4, 8, 9, 10, 11], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { cp: [0, 2, 6, 3, 4, 1, 5, 7], co: [0, 1, 2, 0, 0, 2, 1, 0], ep: [0, 1, 10, 3, 4, 5, 9, 7, 8, 2, 6, 11], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { cp: [0, 1, 3, 7, 4, 5, 2, 6], co: [0, 0, 1, 2, 0, 0, 2, 1], ep: [0, 1, 2, 11, 4, 5, 6, 10, 8, 9, 3, 7], eo: [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 1] },
];
const CF = [
  [8, 9, 20], [6, 18, 38], [0, 36, 47], [2, 45, 11],
  [29, 26, 15], [27, 44, 24], [33, 53, 42], [35, 17, 51],
];
const EF = [
  [5, 10], [7, 19], [3, 37], [1, 46],
  [32, 16], [28, 25], [30, 43], [34, 52],
  [23, 12], [21, 41], [50, 39], [48, 14],
];
const CC = ['URF', 'UFL', 'ULB', 'UBR', 'DFR', 'DLF', 'DBL', 'DRB'];
const EC = ['UR', 'UF', 'UL', 'UB', 'DR', 'DF', 'DL', 'DB', 'FR', 'FL', 'BL', 'BR'];
const FACES = 'URFDLB';
function newCube() {
  return { cp: [0, 1, 2, 3, 4, 5, 6, 7], co: [0, 0, 0, 0, 0, 0, 0, 0], ep: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] };
}
function faceTurn(c, f) {
  const m = BASIC[f];
  const cp = new Array(8), co = new Array(8), ep = new Array(12), eo = new Array(12);
  for (let i = 0; i < 8; i++) { cp[i] = c.cp[m.cp[i]]; co[i] = (c.co[m.cp[i]] + m.co[i]) % 3; }
  for (let i = 0; i < 12; i++) { ep[i] = c.ep[m.ep[i]]; eo[i] = (c.eo[m.ep[i]] + m.eo[i]) % 2; }
  c.cp = cp; c.co = co; c.ep = ep; c.eo = eo;
}
function fromFacelets(s) {
  if (typeof s !== 'string' || !/^[URFDLB]{54}$/.test(s)) return null;
  for (let i = 0; i < 6; i++) if (s[9 * i + 4] !== FACES[i]) return null;
  const c = newCube();
  const seenC = new Set(), seenE = new Set();
  for (let i = 0; i < 8; i++) {
    let o = 0;
    while (o < 3 && s[CF[i][o]] !== 'U' && s[CF[i][o]] !== 'D') o++;
    if (o === 3) return null;
    const j = CC.findIndex((cc) => cc[0] === s[CF[i][o]] && cc[1] === s[CF[i][(o + 1) % 3]] && cc[2] === s[CF[i][(o + 2) % 3]]);
    if (j < 0 || seenC.has(j)) return null;
    seenC.add(j);
    c.cp[i] = j; c.co[i] = o;
  }
  for (let i = 0; i < 12; i++) {
    const a = s[EF[i][0]], b = s[EF[i][1]];
    let j = EC.findIndex((ec) => ec[0] === a && ec[1] === b);
    let o = 0;
    if (j < 0) { j = EC.findIndex((ec) => ec[0] === b && ec[1] === a); o = 1; }
    if (j < 0 || seenE.has(j)) return null;
    seenE.add(j);
    c.ep[i] = j; c.eo[i] = o;
  }
  return c;
}
const Cnk = (n, k) => {
  if (n < k || k < 0) return 0;
  if (k > n / 2) k = n - k;
  let s = 1;
  for (let i = n, j = 1; j <= k; i--, j++) { s *= i; s /= j; }
  return s;
};
const fact = (n) => { let r = 1; for (let i = 2; i <= n; i++) r *= i; return r; };
const rotL = (a, l, r) => { const t = a[l]; for (let i = l; i < r; i++) a[i] = a[i + 1]; a[r] = t; };
const rotR = (a, l, r) => { const t = a[r]; for (let i = r; i > l; i--) a[i] = a[i - 1]; a[l] = t; };

function permCoord(corners, lo, hi, fromEnd) {
  const N = corners ? 8 : 12;
  const m = hi - lo + 1;
  const maxB = fact(m);
  const key = corners ? 'cp' : 'ep';
  return {
    get(c) {
      const p = c[key];
      const our = [];
      let a = 0, x = 0;
      if (fromEnd) {
        for (let j = N - 1; j >= 0; j--) if (lo <= p[j] && p[j] <= hi) { a += Cnk(N - 1 - j, x + 1); our[m - 1 - x] = p[j]; x++; }
      } else {
        for (let j = 0; j < N; j++) if (lo <= p[j] && p[j] <= hi) { a += Cnk(j, x + 1); our[x] = p[j]; x++; }
      }
      let b = 0;
      for (let j = m - 1; j >= 0; j--) {
        let k = 0;
        while (our[j] !== lo + j) { rotL(our, 0, j); k++; }
        b = (j + 1) * b + k;
      }
      return a * maxB + b;
    },
    set(c, idx) {
      let b = idx % maxB;
      let a = (idx / maxB) | 0;
      const our = [];
      for (let i = 0; i < m; i++) our[i] = lo + i;
      for (let j = 1; j < m; j++) {
        let k = b % (j + 1);
        b = (b / (j + 1)) | 0;
        while (k-- > 0) rotR(our, 0, j);
      }
      const p = c[key];
      for (let i = 0; i < N; i++) p[i] = -1;
      let x = m - 1;
      if (fromEnd) {
        for (let j = 0; j < N; j++) {
          const cc = Cnk(N - 1 - j, x + 1);
          if (a >= cc) { p[j] = our[m - 1 - x]; a -= cc; x--; }
        }
      } else {
        for (let j = N - 1; j >= 0; j--) {
          const cc = Cnk(j, x + 1);
          if (a >= cc) { p[j] = our[x]; a -= cc; x--; }
        }
      }
      return c;
    },
  };
}
const twistCoord = {
  get(c) { let v = 0; for (let i = 0; i < 7; i++) v = 3 * v + c.co[i]; return v; },
  set(c, v) {
    let s = 0;
    for (let i = 6; i >= 0; i--) { c.co[i] = v % 3; s += c.co[i]; v = (v / 3) | 0; }
    c.co[7] = (3 - (s % 3)) % 3;
    return c;
  },
};
const flipCoord = {
  get(c) { let v = 0; for (let i = 0; i < 11; i++) v = 2 * v + c.eo[i]; return v; },
  set(c, v) {
    let s = 0;
    for (let i = 10; i >= 0; i--) { c.eo[i] = v % 2; s += c.eo[i]; v = (v / 2) | 0; }
    c.eo[11] = (2 - (s % 2)) % 2;
    return c;
  },
};

const coordFRtoBR = permCoord(false, 8, 11, true);
const coordURFtoDLF = permCoord(true, 0, 5, false);
const coordURtoUL = permCoord(false, 0, 2, false);
const coordUBtoDF = permCoord(false, 3, 5, false);
const coordURtoDF = permCoord(false, 0, 5, false);
function cornerParity(c) {
  let s = 0;
  for (let i = 7; i >= 1; i--) for (let j = i - 1; j >= 0; j--) if (c.cp[j] > c.cp[i]) s++;
  return s % 2;
}
const N_TWIST = 2187, N_FLIP = 2048, N_FR = 11880, N_U2D = 20160, N_SLICE = 495, N_S2 = 24;
const N_URTOUL = 1320, N_UBTODF = 1320, N_MERGE = 336;
const MOVES2 = [0, 1, 2, 4, 7, 9, 10, 11, 13, 16];
const IN_MOVES2 = new Uint8Array(18);
for (const m of MOVES2) IN_MOVES2[m] = 1;
function moveTable(coord, size, wide) {
  const T = wide ? new Int32Array(size * 18) : new Int16Array(size * 18);
  const c = newCube();
  for (let i = 0; i < size; i++) {
    coord.set(c, i);
    for (let f = 0; f < 6; f++) {
      for (let k = 0; k < 3; k++) { faceTurn(c, f); T[i * 18 + f * 3 + k] = coord.get(c); }
      faceTurn(c, f);
    }
  }
  return T;
}
function pruneTable(size, moves, next) {
  const T = new Uint8Array(size).fill(255);
  T[0] = 0;
  const q = new Int32Array(size);
  let head = 0, tail = 1;
  q[0] = 0;
  while (head < tail) {
    const i = q[head++];
    const d = T[i] + 1;
    for (let k = 0; k < moves.length; k++) {
      const j = next(i, moves[k]);
      if (T[j] === 255) { T[j] = d; q[tail++] = j; }
    }
  }
  return T;
}
let TW, FL, FR, U2L, U2D, U2UL, U2DF, SL, MERGE, P_SF, P_ST, P_2A, P_2B;
function initTables() {
  TW = moveTable(twistCoord, N_TWIST);
  FL = moveTable(flipCoord, N_FLIP);
  FR = moveTable(coordFRtoBR, N_FR);
  U2L = moveTable(coordURFtoDLF, N_U2D);
  U2D = moveTable(coordURtoDF, N_U2D, true);
  U2UL = moveTable(coordURtoUL, N_URTOUL);
  U2DF = moveTable(coordUBtoDF, N_UBTODF);
  MERGE = new Int16Array(N_MERGE * N_MERGE);
  const a = newCube(), b = newCube();
  for (let x = 0; x < N_MERGE; x++) {
    for (let y = 0; y < N_MERGE; y++) {
      coordURtoUL.set(a, x);
      coordUBtoDF.set(b, y);
      let v = 0;
      for (let i = 0; i < 8; i++) {
        if (a.ep[i] !== -1) {
          if (b.ep[i] !== -1) { v = -1; break; }
          b.ep[i] = a.ep[i];
        }
      }
      MERGE[x * N_MERGE + y] = v === -1 ? -1 : coordURtoDF.get(b);
    }
  }
  SL = new Int16Array(N_SLICE * 18);
  for (let s = 0; s < N_SLICE; s++) for (let m = 0; m < 18; m++) SL[s * 18 + m] = (FR[s * 24 * 18 + m] / 24) | 0;
  const ALL = Array.from({ length: 18 }, (_, m) => m);
  P_SF = pruneTable(N_SLICE * N_FLIP, ALL, (i, m) => FL[(i / N_SLICE | 0) * 18 + m] * N_SLICE + SL[(i % N_SLICE) * 18 + m]);
  P_ST = pruneTable(N_SLICE * N_TWIST, ALL, (i, m) => TW[(i / N_SLICE | 0) * 18 + m] * N_SLICE + SL[(i % N_SLICE) * 18 + m]);
  const par2 = (p, m) => p ^ (m % 3 === 1 ? 0 : 1);
  P_2A = pruneTable(N_S2 * N_U2D * 2, MOVES2, (i, m) => {
    const p = i % 2, s = ((i / 2) | 0) % N_S2, c = (i / 2 / N_S2) | 0;
    return (U2D[c * 18 + m] * N_S2 + FR[s * 18 + m]) * 2 + par2(p, m);
  });
  P_2B = pruneTable(N_S2 * N_U2D * 2, MOVES2, (i, m) => {
    const p = i % 2, s = ((i / 2) | 0) % N_S2, c = (i / 2 / N_S2) | 0;
    return (U2L[c * 18 + m] * N_S2 + FR[s * 18 + m]) * 2 + par2(p, m);
  });
}
function nextMoves(last, moves2) {
  const out = [];
  const src = moves2 ? MOVES2 : Array.from({ length: 18 }, (_, m) => m);
  for (const m of src) {
    const f = (m / 3) | 0;
    if (last === 6 || (f !== last && f !== last - 3)) out.push(m);
  }
  return out;
}
const NEXT1 = Array.from({ length: 7 }, (_, l) => nextMoves(l, false));
const NEXT2 = Array.from({ length: 7 }, (_, l) => nextMoves(l, true));
function solve(cube, nodes) {
  const flip0 = flipCoord.get(cube);
  const twist0 = twistCoord.get(cube);
  const fr0 = coordFRtoBR.get(cube);
  const u2l0 = coordURFtoDLF.get(cube);
  const u2ul0 = coordURtoUL.get(cube);
  const u2df0 = coordUBtoDF.get(cube);
  const par0 = cornerParity(cube);
  const path = new Int8Array(40);
  let best = null, bestLen = 23, spent = 0, stop = false;
  const d1 = (fl, tw, sl) => Math.max(P_SF[fl * N_SLICE + sl], P_ST[tw * N_SLICE + sl]);
  const d2 = (ud, ul, fr, pa) => Math.max(P_2A[(ud * N_S2 + fr) * 2 + pa], P_2B[(ul * N_S2 + fr) * 2 + pa]);
  const par2 = (p, m) => p ^ (m % 3 === 1 ? 0 : 1);
  function phase2(depth, togo, ud, ul, fr, pa, last) {
    if (++spent > nodes) { stop = true; return false; }
    if (togo === 0) return d2(ud, ul, fr, pa) === 0;
    if (d2(ud, ul, fr, pa) > togo) return false;
    for (const m of NEXT2[last]) {
      path[depth] = m;
      if (phase2(depth + 1, togo - 1, U2D[ud * 18 + m], U2L[ul * 18 + m], FR[fr * 18 + m], par2(pa, m), (m / 3) | 0)) return true;
      if (stop) return false;
    }
    return false;
  }
  function startPhase2(len1) {
    let ul = u2l0, fr = fr0, pa = par0, uul = u2ul0, udf = u2df0;
    for (let i = 0; i < len1; i++) {
      const m = path[i];
      ul = U2L[ul * 18 + m]; fr = FR[fr * 18 + m]; pa = par2(pa, m);
      uul = U2UL[uul * 18 + m]; udf = U2DF[udf * 18 + m];
    }
    const ud = MERGE[uul * N_MERGE + udf];
    if (ud < 0) return;
    const last = len1 === 0 ? 6 : (path[len1 - 1] / 3) | 0;
    for (let d = d2(ud, ul, fr, pa); len1 + d < bestLen; d++) {
      if (phase2(len1, d, ud, ul, fr, pa, last)) {
        best = Array.from(path.subarray(0, len1 + d));
        bestLen = len1 + d;
        return;
      }
      if (stop) return;
    }
  }
  function phase1(depth, togo, fl, tw, sl, last) {
    if (++spent > nodes) { stop = true; return; }
    if (togo === 0) {
      if (d1(fl, tw, sl) === 0 && (depth === 0 || !IN_MOVES2[path[depth - 1]])) startPhase2(depth);
      return;
    }
    if (d1(fl, tw, sl) > togo) return;
    for (const m of NEXT1[last]) {
      path[depth] = m;
      phase1(depth + 1, togo - 1, FL[fl * 18 + m], TW[tw * 18 + m], SL[sl * 18 + m], (m / 3) | 0);
      if (stop) return;
    }
  }
  for (let d = 0; d < bestLen && !stop; d++) phase1(0, d, flip0, twist0, (fr0 / 24) | 0, 6);
  return best;
}
const moveName = (m) => FACES[(m / 3) | 0] + ['', '2', "'"][m % 3];
initTables();
for (const id of readdirSync(I).sort()) {
  const cube = fromFacelets(readFileSync(join(I, id, 'cube.txt'), 'utf8').trim());
  if (cube === null) throw new Error(`${id}/cube.txt names no cube`);
  const moves = solve(cube, NODES);
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), (moves ?? []).map(moveName).join(' ') + '\n');
}
