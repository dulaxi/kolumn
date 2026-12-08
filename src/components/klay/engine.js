// Bible Klay engine: palette, eye/facing transforms, and frame composition.
// Transforms are ported verbatim from docs/klay/reference/sprite-animations.js.

export const PALETTE = {
  // Klay (bible)
  o: '#8BA32E', l: '#C2D64A', O: '#617023', m: '#A8969E', M: '#8F8088',
  k: '#1B1B18', w: '#EDEFE2', r: '#C2566E', d: '#33303B', b: '#5B8FD1', B: '#2E4F7A',
  // App props
  C: '#FDFBF7', h: '#D4A843', c: '#C27A4A', s: '#E0DBD5', S: '#C4BFB8',
  K: '#5C5C57', u: '#1A5DBA', U: '#DCEBF9',
};

export const KLAY_W = 24;
export const KLAY_H = 28;

export const blink = p => p.map(r => r.split('k').join('m'));

// half-lidded: keeps the bottom half of each eye. Tired, straining, wilting.
export const droop = p => {
  const g = p.map(r => r.split(''));
  for (let x = 0; x < g[0].length; x++) {
    let y = 0;
    while (y < g.length) {
      if (g[y][x] !== 'k') { y++; continue; }
      let e = y; while (e < g.length && g[e][x] === 'k') e++;
      for (let i = y; i < y + ((e - y) >> 1); i++) g[i][x] = 'm';
      y = e;
    }
  }
  return g.map(r => r.join(''));
};

// wide: doubles each eye's width. Shock, damage, death — never cuteness.
// Each eye grows outward, away from the middle of the face, so the spacing
// between the eyes and their placement on it both stay put.
export const shock = p => {
  const out = p.map(r => r.split(''));
  for (let y = 0; y < p.length; y++) {
    const row = p[y].split(''), W = row.length;
    const face = [];
    for (let i = 0; i < W; i++) if ('mMk'.includes(row[i])) face.push(i);
    if (!face.length) continue;
    const mid = (face[0] + face[face.length - 1]) / 2;
    let x = 0;
    while (x < W) {
      if (row[x] !== 'k') { x++; continue; }
      let e = x; while (e < W && row[e] === 'k') e++;
      if ((x + e - 1) / 2 < mid) {
        for (const dx of [1, 2])
          if (x - dx >= 0 && row[x - dx] === 'm') out[y][x - dx] = 'k';
      } else {
        for (const dx of [0, 1])
          if (e + dx < W && row[e + dx] === 'm') out[y][e + dx] = 'k';
      }
      x = e;
    }
  }
  return out.map(r => r.join(''));
};

// closed lids: wide + bottom-half, i.e. a flat line. For held states like sleep.
// Not for blinking — blink() is the one you want there.
export const shut = p => droop(shock(p));

// ---- facing ---------------------------------------------------------------
// Turn a three-quarter pose to face the camera: drop the shading, square the
// body off (no side plane) and recentre the eyes. Anything sitting on the
// silhouette — glasses, headphones — is drawn separately below.

export const front = p => {
  const W = p[0].length;
  const g = p.map(r => r.split(''));
  for (const row of g) {
    const at = [];
    for (let i = 0; i < W; i++) if (row[i] !== '.') at.push(i);
    if (!at.length) continue;
    if (at[at.length - 1] - at[0] + 1 !== at.length || at.length < 16) continue;
    if (!row.every(c => c === '.' || c === 'm' || c === 'M' || c === 'k')) continue;
    const eyes = [];
    for (let i = 0; i < W; i++) if (row[i] === 'k') eyes.push(i);
    const shift = -(2 + at[0]);
    for (let i = 0; i < W; i++) row[i] = 'm';
    for (const e of eyes) row[e + shift] = 'k';
  }
  return g.map(r => r.join(''));
};

// Left-facing. Only his own pixels flip: body, side plane, eyes, and the gear
// worn on him. The sprout keeps its position and its shading, and so does
// anything floating around him - heart, Z, notes, sparks, the watering can.
const isHim = row => {
  if (/[dbB]/.test(row)) return true;              // glasses / headphones
  let run = 0, best = 0;                           // a wide stretch of body
  for (const c of row) { run = 'mMkw'.includes(c) ? run + 1 : 0;
                        if (run > best) best = run; }
  return best >= 16;
};
export const mirror = p => p.map(r => isHim(r) ? r.split('').reverse().join('') : r);

export const face = (pose, facing) =>
  facing === 'left' ? mirror(pose) : facing === 'front' ? front(pose) : pose;

// Blit src rows onto grid g at (x, y), '.' transparent, clipped to the canvas.
const blit = (g, src, x, y, w, h) => {
  for (let j = 0; j < src.length; j++) {
    const gy = y + j;
    if (gy < 0 || gy >= h) continue;
    const row = src[j];
    for (let i = 0; i < row.length; i++) {
      const gx = x + i;
      if (gx < 0 || gx >= w || row[i] === '.') continue;
      g[gy][gx] = row[i];
    }
  }
};

export function composeFrame(anim, frame) {
  const { w, h } = anim;
  const g = Array.from({ length: h }, () => Array(w).fill('.'));
  if (frame.klay) {
    const { pose, x, lift, facing } = frame.klay;
    blit(g, face(pose, facing), x, h - KLAY_H - (lift ?? 0), w, h);
  }
  for (const layer of frame.layers ?? []) blit(g, layer.art, layer.x, layer.y, w, h);
  return g.map(r => r.join(''));
}
