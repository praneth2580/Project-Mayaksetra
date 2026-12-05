// Hex math for a pointy-top grid stored in "odd-r" offset coordinates
// (odd rows are shifted half a hex to the right). Positions are { col, row }.
// Reference: https://www.redblobgames.com/grids/hexagons/

// Direction indices, clockwise from east. Axial (q, r) deltas.
export const DIRS = [
  { name: 'E', q: 1, r: 0 },
  { name: 'SE', q: 0, r: 1 },
  { name: 'SW', q: -1, r: 1 },
  { name: 'W', q: -1, r: 0 },
  { name: 'NW', q: 0, r: -1 },
  { name: 'NE', q: 1, r: -1 },
];

export const opposite = (dir) => (dir + 3) % 6;

export function toAxial({ col, row }) {
  return { q: col - (row - (row & 1)) / 2, r: row };
}

export function fromAxial({ q, r }) {
  return { col: q + (r - (r & 1)) / 2, row: r };
}

export const samePos = (a, b) => a.col === b.col && a.row === b.row;

export function step(pos, dir, n = 1) {
  const a = toAxial(pos);
  return fromAxial({ q: a.q + DIRS[dir].q * n, r: a.r + DIRS[dir].r * n });
}

export function distance(a, b) {
  const A = toAxial(a);
  const B = toAxial(b);
  const dq = A.q - B.q;
  const dr = A.r - B.r;
  return (Math.abs(dq) + Math.abs(dr) + Math.abs(dq + dr)) / 2;
}

export function neighbors(pos) {
  return DIRS.map((_, dir) => ({ ...step(pos, dir), dir }));
}

// Direction from a to b if b lies on a straight hex line from a, else -1.
export function dirTo(a, b) {
  const A = toAxial(a);
  const B = toAxial(b);
  const dq = B.q - A.q;
  const dr = B.r - A.r;
  const n = distance(a, b);
  if (n === 0) return -1;
  return DIRS.findIndex((d) => d.q * n === dq && d.r * n === dr);
}

// Tiles along a straight line from pos (exclusive), up to maxLen steps.
export function line(pos, dir, maxLen) {
  const tiles = [];
  for (let i = 1; i <= maxLen; i++) tiles.push(step(pos, dir, i));
  return tiles;
}
