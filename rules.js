export const W = 80, H = 18, T = 32;
export const TYPES = ['empty', 'ground', 'brick', 'coin', 'spike', 'spring', 'beetle', 'bloom', 'platform', 'switch', 'gateRed', 'gateBlue', 'key', 'lock', 'seedblock', 'usedblock', 'checkpoint', 'start', 'goal'];
export function blank() { let tiles = Array.from({ length: H }, (_, y) => Array(W).fill(y >= 16 ? 'ground' : 'empty')); tiles[15][2] = 'start'; tiles[15][76] = 'goal'; return { version: 1, name: 'Untitled meadow', tiles }; }
export function example() { let c = blank(); c.name = 'Meadow Relay'; c.tiles[15][4] = 'bloom'; c.tiles[13][5] = 'seedblock'; for (let x = 8; x < 13; x++)
    c.tiles[12][x] = 'brick'; for (let x = 8; x < 13; x++)
    c.tiles[10][x] = 'coin'; [18, 19, 35, 36, 55].forEach(x => c.tiles[15][x] = 'spike'); [16, 32, 52].forEach(x => c.tiles[15][x] = 'spring'); [25, 44, 64].forEach(x => c.tiles[15][x] = 'beetle'); c.tiles[15][39] = 'checkpoint'; for (let x = 23; x < 28; x++)
    c.tiles[11][x] = 'brick'; for (let x = 43; x < 48; x++)
    c.tiles[12][x] = 'brick'; for (let x = 59; x < 65; x++)
    c.tiles[11][x] = 'brick'; [5, 6, 14, 22, 29, 30, 40, 49, 50, 58, 66, 70, 73].forEach(x => c.tiles[14][x] = 'coin'); return c; }
export function validate(input) { const c = input; if (!c || c.version !== 1 || typeof c.name !== 'string' || c.name.length > 80 || !Array.isArray(c.tiles) || c.tiles.length !== H || c.tiles.some(r => !Array.isArray(r) || r.length !== W || r.some(t => !TYPES.includes(t))))
    throw Error('Invalid course: expected a version 1, 80 × 18 tile course.'); for (const t of ['start', 'goal'])
    if (c.tiles.flat().filter(v => v === t).length !== 1)
        throw Error('Course needs exactly one start and one goal.'); return structuredClone(c); }
export function place(c, x, y, t) { if (x < 0 || x >= W || y < 0 || y >= H || !TYPES.includes(t))
    return false; if (['start', 'goal'].includes(c.tiles[y][x]) && !['start', 'goal'].includes(t))
    return false; if (t === 'start' || t === 'goal') {
    if (['start', 'goal'].includes(c.tiles[y][x]) && c.tiles[y][x] !== t)
        return false;
    c.tiles.forEach(r => r.forEach((v, i) => { if (v === t)
        r[i] = 'empty'; }));
} c.tiles[y][x] = t; return true; }
export function solid(t) { return t === 'ground' || t === 'brick' || t === 'switch' || t === 'seedblock' || t === 'usedblock'; }
export function overlap(a, b) { return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y; }
export function find(c, t) { for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++)
        if (c.tiles[y][x] === t)
            return { x: x * T + 5, y: y * T + 3 }; }
