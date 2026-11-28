import { W, H, T, blank, validate, place, solid, overlap, find } from './rules.js';
import { lessons, FINAL_OBJECTIVES, OBJECTIVE_LABELS } from './courses.js';
const $ = (s) => document.querySelector(s), canvas = $('#game'), ctx = canvas.getContext('2d');
const builtins = lessons();
let course = structuredClone(builtins[0]), lessonIndex = 0, isBuiltin = true, challenge = false, achieved = new Set(), runtime, mode = 'edit', selected = 'ground', cam = 0, keys = new Set(), player, coins = 0, keyCount = 0, switchRed = true, won = false, checkpoint = null, history = [], future = [], painting = false, prevJump = false, time = 0;
const kit = [['ground', '▰', 'Meadow'], ['brick', '▦', 'Block'], ['platform', '▬', 'Platform'], ['switch', '⇄', 'Switch'], ['gateRed', '▣', 'Coral gate'], ['gateBlue', '▣', 'Blue gate'], ['key', '⚿', 'Key'], ['lock', '▧', 'Lock block'], ['seedblock', '?', 'Seed block'], ['coin', '✦', 'Sunseed'], ['bloom', '✿', 'Bloom power'], ['spike', '▲', 'Thorns'], ['spring', '♧', 'Spring'], ['beetle', '●', 'Beetle'], ['checkpoint', '⚑', 'Checkpoint'], ['start', '☀', 'Start'], ['goal', '⚐', 'Finish'], ['empty', '⌫', 'Eraser']];
const status = (s) => $('#status').textContent = s;
for (const [type, icon, label] of kit) {
    let b = document.createElement('button');
    b.innerHTML = `<span class="icon">${icon}</span>${label}`;
    b.dataset.type = type;
    b.onclick = () => { selected = type; document.querySelectorAll('#palette button').forEach(b => b.classList.toggle('selected', b.dataset.type === type)); };
    $('#palette').append(b);
}
$('#palette button').click();
function remember() { isBuiltin = false; challenge = false; $('#next-lesson').disabled = true; history.push(JSON.stringify(course)); if (history.length > 60)
    history.shift(); future = []; $('#redo').disabled = true; }
function restore() { if (!history.length || mode !== 'edit')
    return; isBuiltin = false; challenge = false; $('#next-lesson').disabled = true; future.push(JSON.stringify(course)); course = JSON.parse(history.pop()); $('#redo').disabled = false; $('#name').value = course.name; status('Last edit undone.'); }
function redo() { if (!future.length || mode !== 'edit')
    return; isBuiltin = false; challenge = false; $('#next-lesson').disabled = true; history.push(JSON.stringify(course)); course = JSON.parse(future.pop()); $('#redo').disabled = !future.length; $('#name').value = course.name; status('Edit restored.'); }
function reset() { achieved.clear(); $('#next-lesson').disabled = true; runtime = structuredClone(course); coins = 0; keyCount = 0; switchRed = true; won = false; checkpoint = null; spawn(); }
function spawn() { player = { ...(checkpoint || find(course, 'start')), w: 22, h: 29, vx: 0, vy: 0, grounded: false, powered: false, invulnerable: 0 }; cam = Math.max(0, Math.min(W * T - canvas.width, player.x - 200)); prevJump = true; }
function hurt() { if (player.invulnerable > 0)
    return false; if (player.powered) {
    player.powered = false;
    player.invulnerable = 1.5;
    player.vy = -250;
    status('Bloom shield lost!');
    return false;
} spawn(); status('Back to your checkpoint.'); return true; }
function toggle() { mode = mode === 'edit' ? 'play' : 'edit'; keys.clear(); if (mode === 'play') {
    reset();
    status('Find the finish flag. Enjoy the journey!');
}
else
    status('Back at the workbench. Make it yours.'); $('#mode').innerHTML = mode === 'edit' ? '▶ Play course <kbd>Tab</kbd>' : '✎ Back to editor <kbd>Tab</kbd>'; $('#mode-label').textContent = mode === 'edit' ? 'EDITOR · 80 × 18 tiles' : 'PLAYTEST · ' + course.name.toUpperCase(); $('#help').textContent = mode === 'edit' ? 'DRAG TO PAINT · SCROLL TO EXPLORE' : 'MOVE ← → · JUMP SPACE · RUN SHIFT · RETRY R'; $('#camera').disabled = mode === 'play'; canvas.focus(); }
$('#mode').onclick = toggle;
$('#undo').onclick = restore;
$('#redo').onclick = redo;
$('#name').value = course.name;
$('#name').onchange = e => { if (mode !== 'edit') {
    e.target.value = course.name;
    return;
} const name = e.target.value.trim().slice(0, 80) || 'Untitled meadow'; if (name !== course.name) {
    remember();
    course.name = name;
    status('Course renamed.');
} e.target.value = course.name; };
$('#camera').oninput = e => cam = +e.target.value * T;
function edit(e) { if (mode !== 'edit')
    return; let r = canvas.getBoundingClientRect(), x = Math.floor(((e.clientX - r.left) / r.width * canvas.width + cam) / T), y = Math.floor((e.clientY - r.top) / r.height * canvas.height / T); place(course, x, y, e.buttons === 2 ? 'empty' : selected); }
canvas.oncontextmenu = e => e.preventDefault();
canvas.onpointerdown = e => { if (mode !== 'edit')
    return; remember(); painting = true; canvas.setPointerCapture(e.pointerId); edit(e); };
canvas.onpointermove = e => { if (painting)
    edit(e); };
canvas.onpointerup = canvas.onpointercancel = () => painting = false;
canvas.onwheel = e => { if (mode === 'edit') {
    e.preventDefault();
    cam = Math.max(0, Math.min(W * T - canvas.width, cam + e.deltaY + e.deltaX));
    $('#camera').value = String(cam / T);
} };
window.addEventListener('keydown', e => { if (['INPUT', 'TEXTAREA'].includes(e.target.tagName))
    return; if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'Space', 'Tab'].includes(e.code))
    e.preventDefault(); if (e.repeat)
    return; if (e.code === 'Tab')
    toggle();
else if (e.code === 'KeyR' && mode === 'play') {
    reset();
    status('Fresh start. You’ve got this.');
}
else if (e.code === 'KeyZ' && (e.ctrlKey || e.metaKey)) {
    e.preventDefault();
    if (e.shiftKey)
        redo();
    else
        restore();
}
else
    keys.add(e.code); });
window.addEventListener('keyup', e => keys.delete(e.code));
window.addEventListener('blur', () => keys.clear());
document.querySelectorAll('[data-key]').forEach(b => { b.onpointerdown = e => { e.preventDefault(); keys.add(b.dataset.key); b.setPointerCapture(e.pointerId); }; b.onpointerup = b.onpointercancel = () => keys.delete(b.dataset.key); });
$('#save').onclick = () => { try {
    localStorage.setItem('sproutworks-course-v1', JSON.stringify(course));
    status('Saved on this browser.');
}
catch {
    status('Storage unavailable. Export a JSON backup instead.');
} };
$('#load').onclick = () => { try {
    const c = validate(JSON.parse(localStorage.getItem('sproutworks-course-v1')));
    remember();
    course = c;
    if (mode === 'play')
        reset();
    $('#name').value = course.name;
    status('Local course loaded.');
}
catch {
    status('No valid local save found.');
} };
$('#export').onclick = () => { const url = URL.createObjectURL(new Blob([JSON.stringify(course, null, 2)], { type: 'application/json' })); const a = document.createElement('a'); a.href = url; a.download = 'sproutworks-course.json'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); status('Course exported. Share the JSON with a friend.'); };
$('#import').onchange = async (e) => { const f = e.target.files?.[0]; if (!f)
    return; try {
    if (f.size > 100000)
        throw Error('Course file too large (100 KB maximum).');
    const c = validate(JSON.parse(await f.text()));
    remember();
    course = c;
    cam = 0;
    $('#name').value = course.name;
    $('#camera').value = '0';
    if (mode === 'play')
        reset();
    status('Imported ' + c.name + '.');
}
catch (err) {
    status(err.message);
} e.target.value = ''; };
function replace(c) { if (!confirm('Replace this course? Save or export first to keep it.'))
    return; remember(); course = c; cam = 0; $('#name').value = course.name; $('#camera').value = '0'; if (mode === 'play')
    reset(); status('A fresh canvas for your ideas.'); }
const lessonSelect = $('#lesson');
builtins.forEach((c, i) => { let o = document.createElement('option'); o.value = String(i); o.textContent = c.name; lessonSelect.append(o); });
function loadLesson(i) { if (!Number.isInteger(i) || i < 0 || i >= builtins.length)
    return; if (!confirm('Replace this course? Save or export first to keep it.'))
    return; remember(); lessonIndex = i; isBuiltin = true; lessonSelect.value = String(i); course = structuredClone(builtins[i]); achieved.clear(); challenge = i === builtins.length - 1; cam = 0; $('#camera').value = '0'; $('#name').value = course.name; if (mode === 'play') {
    reset();
    $('#mode-label').textContent = 'PLAYTEST · ' + course.name.toUpperCase();
} status(challenge ? 'Finale: use every item; the finish lists what remains.' : 'Course loaded. Play or make it your own.'); }
$('#load-lesson').onclick = () => loadLesson(Number(lessonSelect.value));
$('#next-lesson').onclick = () => loadLesson(lessonIndex + 1);
$('#demo').onclick = () => loadLesson(Number(lessonSelect.value));
$('#clear').onclick = () => replace(blank());
function tile(x, y) { return runtime.tiles[y]?.[x] || 'empty'; }
function activeSolid(t) { return solid(t) || t === 'lock' || (t === 'gateRed' && switchRed) || (t === 'gateBlue' && !switchRed); }
function collide(axis, delta) { const previousBottom = player.y + player.h; player[axis] += delta; for (let y = Math.max(0, Math.floor(player.y / T)); y <= Math.min(H - 1, Math.floor((player.y + player.h) / T)); y++)
    for (let x = Math.max(0, Math.floor(player.x / T)); x <= Math.min(W - 1, Math.floor((player.x + player.w) / T)); x++) {
        const t = tile(x, y);
        const oneWay = t === 'platform' && axis === 'y' && delta > 0 && previousBottom <= y * T;
        if ((activeSolid(t) || oneWay) && overlap(player, { x: x * T, y: y * T, w: T, h: T })) {
            if (t === 'lock' && keyCount > 0) {
                achieved.add('lock');
                keyCount--;
                runtime.tiles[y][x] = 'empty';
                status('Key used. Lock opened!');
                continue;
            }
            if (axis === 'x') {
                player.x = delta > 0 ? x * T - player.w : x * T + T;
                player.vx = 0;
            }
            else {
                player.y = delta > 0 ? y * T - player.h : y * T + T;
                if (delta > 0) {
                    player.grounded = true;
                    if (t === 'platform')
                        achieved.add('platform');
                }
                else if (delta < 0 && t === 'switch') {
                    switchRed = !switchRed;
                    achieved.add('switch');
                    status(switchRed ? 'Coral gates solid; blue gates open.' : 'Blue gates solid; coral gates open.');
                }
                else if (delta < 0 && t === 'brick' && player.powered) {
                    runtime.tiles[y][x] = 'empty';
                    achieved.add('brick');
                    status('Block broken!');
                }
                else if (delta < 0 && t === 'seedblock') {
                    runtime.tiles[y][x] = 'usedblock';
                    achieved.add('seedblock');
                    coins++;
                    status('A seed popped out!');
                }
                player.vy = 0;
            }
        }
    } }
function step(dt) {
    if (mode !== 'play' || won)
        return;
    player.invulnerable = Math.max(0, player.invulnerable - dt);
    const jump = keys.has('Space') || keys.has('ArrowUp') || keys.has('KeyW');
    let dir = (keys.has('ArrowRight') || keys.has('KeyD') ? 1 : 0) - (keys.has('ArrowLeft') || keys.has('KeyA') ? 1 : 0);
    player.vx = dir * (keys.has('ShiftLeft') || keys.has('ShiftRight') ? 260 : 185);
    if (jump && !prevJump && player.grounded) {
        player.vy = -440;
        player.grounded = false;
    }
    prevJump = jump;
    player.vy = Math.min(player.vy + 1100 * dt, 620);
    collide('x', player.vx * dt);
    player.x = Math.max(0, Math.min(W * T - player.w, player.x));
    player.grounded = false;
    collide('y', player.vy * dt);
    for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++) {
            let t = tile(x, y), box = { x: x * T + 3, y: y * T + 3, w: 26, h: 29 };
            if (t === 'beetle')
                box.x += Math.sin(time * 1.7 + x) * 22;
            if (!overlap(player, box))
                continue;
            if ((t === 'gateRed' && !switchRed) || (t === 'gateBlue' && switchRed))
                achieved.add(t);
            if (t === 'coin') {
                achieved.add('coin');
                runtime.tiles[y][x] = 'empty';
                coins++;
                status('A little sunshine collected.');
            }
            if (t === 'key') {
                achieved.add('key');
                runtime.tiles[y][x] = 'empty';
                keyCount++;
                status('Key collected!');
            }
            if (t === 'bloom') {
                achieved.add('bloom');
                runtime.tiles[y][x] = 'empty';
                player.powered = true;
                status('Bloom power! Break blocks and survive one hit.');
            }
            if (t === 'spike') {
                if (player.powered)
                    achieved.add('spike');
                if (hurt())
                    return;
            }
            if (t === 'beetle') {
                if (player.vy > 0 && player.y + player.h < y * T + 18) {
                    runtime.tiles[y][x] = 'empty';
                    achieved.add('beetle');
                    player.vy = -300;
                    status('Nice bounce!');
                }
                else if (hurt())
                    return;
            }
            if (t === 'spring' && player.vy >= 0) {
                achieved.add('spring');
                player.vy = -650;
                status('A spring in your step!');
            }
            if (t === 'checkpoint') {
                achieved.add('checkpoint');
                checkpoint = { x: x * T + 5, y: y * T - 2 };
                status('Checkpoint planted.');
            }
            if (t === 'goal') {
                const missing = challenge ? FINAL_OBJECTIVES.filter(o => !achieved.has(o)) : [];
                if (missing.length) {
                    status('Still to do: ' + missing.map(o => OBJECTIVE_LABELS[o]).join(', ') + '.');
                }
                else {
                    won = true;
                    $('#next-lesson').disabled = !isBuiltin || lessonIndex >= builtins.length - 1;
                    status('Course clear! ' + coins + ' sunseeds collected. ' + (isBuiltin && lessonIndex < builtins.length - 1 ? 'Choose Next course or keep creating.' : 'Tab to keep creating.'));
                }
            }
        }
    if (player.y > H * T + 90) {
        spawn();
        status('Let’s try that leap again.');
    }
    cam = Math.max(0, Math.min(W * T - canvas.width, player.x - canvas.width * .35));
}
function rounded(x, y, w, h, r, color) { ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); }
function drawTile(t, x, y) { const px = x * T - cam, py = y * T; if (px < -64 || px > canvas.width + 64)
    return; ctx.save(); ctx.translate(px, py); if (t === 'ground') {
    ctx.fillStyle = '#b59c68';
    ctx.fillRect(0, 0, 32, 32);
    ctx.fillStyle = '#7caa58';
    ctx.fillRect(0, 0, 32, 7);
    ctx.fillStyle = '#d2bc8c';
    ctx.fillRect(6, 15, 5, 3);
    ctx.fillRect(23, 24, 4, 3);
} if (t === 'brick') {
    rounded(1, 1, 30, 30, 5, '#dfaa6f');
    ctx.strokeStyle = '#ad7549';
    ctx.strokeRect(3, 3, 26, 26);
    ctx.beginPath();
    ctx.moveTo(3, 16);
    ctx.lineTo(29, 16);
    ctx.moveTo(16, 3);
    ctx.lineTo(16, 16);
    ctx.stroke();
} if (t === 'key') {
    ctx.strokeStyle = '#b48735';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(12, 12, 6, 0, 7);
    ctx.moveTo(16, 16);
    ctx.lineTo(26, 26);
    ctx.lineTo(23, 29);
    ctx.moveTo(21, 21);
    ctx.lineTo(18, 24);
    ctx.stroke();
} if (t === 'lock') {
    rounded(1, 1, 30, 30, 4, '#9b7950');
    ctx.strokeStyle = '#e6c581';
    ctx.lineWidth = 2;
    ctx.strokeRect(4, 4, 24, 24);
    ctx.fillStyle = '#3e372e';
    ctx.beginPath();
    ctx.arc(16, 14, 4, 0, 7);
    ctx.fill();
    ctx.fillRect(14, 15, 4, 7);
} if (t === 'switch') {
    rounded(1, 1, 30, 30, 5, '#745f81');
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 18px system-ui';
    ctx.fillText('⇄', 6, 22);
} if (t === 'gateRed' || t === 'gateBlue') {
    const active = mode === 'edit' || (t === 'gateRed' ? switchRed : !switchRed);
    ctx.globalAlpha = active ? 1 : .28;
    rounded(1, 1, 30, 30, 3, t === 'gateRed' ? '#d97470' : '#6593bc');
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.strokeRect(5, 5, 22, 22);
    ctx.globalAlpha = 1;
} if (t === 'platform') {
    rounded(0, 0, 32, 8, 3, '#8d6d49');
    ctx.fillStyle = '#d9bd82';
    ctx.fillRect(3, 1, 26, 2);
} if (t === 'seedblock' || t === 'usedblock') {
    rounded(1, 1, 30, 30, 5, t === 'seedblock' ? '#e8b44f' : '#ab9d81');
    ctx.fillStyle = '#fff4c7';
    ctx.font = 'bold 22px system-ui';
    ctx.fillText(t === 'seedblock' ? '?' : '·', 9, 24);
} if (t === 'bloom') {
    ctx.fillStyle = '#ec8c9c';
    for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.ellipse(16 + Math.cos(i * 6.283 / 5) * 7, 14 + Math.sin(i * 6.283 / 5) * 7, 5, 5, 0, 0, 7);
        ctx.fill();
    }
    ctx.fillStyle = '#f9d76b';
    ctx.beginPath();
    ctx.ellipse(16, 14, 5, 5, 0, 0, 7);
    ctx.fill();
    ctx.fillStyle = '#5c925b';
    ctx.fillRect(14, 20, 4, 10);
} if (t === 'coin') {
    ctx.fillStyle = '#f4c85e';
    ctx.beginPath();
    ctx.ellipse(16, 16, 8, 11, 0, 0, 7);
    ctx.fill();
    ctx.fillStyle = '#fff3b9';
    ctx.fillRect(14, 9, 3, 12);
} if (t === 'spike') {
    ctx.fillStyle = '#776a85';
    for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 10 + 1, 30);
        ctx.lineTo(i * 10 + 6, 9);
        ctx.lineTo(i * 10 + 11, 30);
        ctx.fill();
    }
} if (t === 'spring') {
    rounded(4, 23, 24, 7, 3, '#547e78');
    ctx.strokeStyle = '#658783';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(8, 24);
    ctx.lineTo(23, 19);
    ctx.lineTo(9, 14);
    ctx.lineTo(23, 10);
    ctx.stroke();
    rounded(2, 5, 28, 8, 4, '#e892a2');
} if (t === 'beetle') {
    ctx.translate(mode === 'play' ? Math.sin(time * 1.7 + x) * 22 : 0, 0);
    rounded(3, 14, 26, 15, 7, '#94596a');
    ctx.fillStyle = '#523e57';
    ctx.fillRect(7, 27, 4, 4);
    ctx.fillRect(22, 27, 4, 4);
    ctx.fillStyle = '#fff1d6';
    ctx.fillRect(7, 17, 5, 4);
    ctx.fillRect(20, 17, 5, 4);
} if (t === 'goal' || t === 'checkpoint') {
    ctx.fillStyle = '#547165';
    ctx.fillRect(7, -24, 3, 55);
    ctx.fillStyle = t === 'goal' ? '#dc966a' : '#769bba';
    ctx.beginPath();
    ctx.moveTo(10, -24);
    ctx.lineTo(34, -16);
    ctx.lineTo(10, -7);
    ctx.fill();
    rounded(1, 27, 22, 5, 2, '#547165');
} if (t === 'start' && mode === 'edit') {
    drawHero(5, 3);
    ctx.fillStyle = '#426549';
    ctx.font = 'bold 9px system-ui';
    ctx.fillText('START', 0, -5);
} ctx.restore(); }
function drawHero(x, y) { rounded(x, y + 6, 22, 23, 6, '#e78257'); rounded(x + 3, y, 16, 13, 5, '#ffe1ac'); ctx.fillStyle = '#294e3c'; ctx.fillRect(x + 12, y + 4, 3, 4); ctx.fillStyle = '#4d8d59'; ctx.beginPath(); ctx.ellipse(x + 9, y, 8, 4, -.5, 0, 7); ctx.fill(); ctx.fillStyle = '#3f6553'; ctx.fillRect(x + 2, y + 26, 6, 4); ctx.fillRect(x + 14, y + 26, 6, 4); }
function render() { ctx.fillStyle = '#d9eae4'; ctx.fillRect(0, 0, 1152, 576); for (let i = 0; i < 9; i++) {
    let x = i * 230 - (cam * .18) % 230;
    ctx.fillStyle = '#c5dcd0';
    ctx.beginPath();
    ctx.ellipse(x, 490, 230, 190, 0, Math.PI, Math.PI * 2);
    ctx.fill();
} for (let i = 0; i < 7; i++) {
    let x = i * 220 + 50 - (cam * .3) % 220;
    rounded(x, 65 + (i % 3) * 40, 100, 17, 15, '#f5f5df');
    rounded(x + 27, 52 + (i % 3) * 40, 45, 25, 15, '#f5f5df');
} const c = mode === 'play' ? runtime : course; if (mode === 'edit') {
    ctx.strokeStyle = '#819d8820';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = -(cam % T); x < 1152; x += T) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, 576);
    }
    for (let y = 0; y < 576; y += T) {
        ctx.moveTo(0, y);
        ctx.lineTo(1152, y);
    }
    ctx.stroke();
} for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++)
        drawTile(c.tiles[y][x], x, y); if (mode === 'play') {
    ctx.save();
    if (player.invulnerable > 0 && Math.floor(time * 12) % 2 === 0)
        ctx.globalAlpha = .35;
    drawHero(player.x - cam, player.y);
    if (player.powered) {
        ctx.fillStyle = '#ef9dad';
        ctx.font = 'bold 14px system-ui';
        ctx.fillText('✿', player.x - cam + 15, player.y - 2);
    }
    ctx.restore();
} if (won && mode === 'play') {
    rounded(365, 170, 420, 150, 18, '#fffcf0ee');
    ctx.textAlign = 'center';
    ctx.fillStyle = '#35513d';
    ctx.font = 'bold 30px system-ui';
    ctx.fillText('Beautifully done.', 575, 225);
    ctx.font = '14px system-ui';
    ctx.fillText(coins + ' sunseeds · One lovely adventure', 575, 258);
    ctx.fillText('R to play again · Tab to keep creating', 575, 290);
    ctx.textAlign = 'left';
} $('#score').textContent = '✦ ' + (mode === 'play' ? coins + ' · ⚿ ' + keyCount + (player.powered ? ' · ✿ shield' : '') + ' · ' + (switchRed ? 'coral' : 'blue') + ' gates' : course.tiles.flat().filter(t => t === 'coin').length); $('#course-name').textContent = course.name; const checklist = challenge ? 'Finale checklist: ' + FINAL_OBJECTIVES.map(o => (achieved.has(o) ? '✓ ' : '○ ') + OBJECTIVE_LABELS[o]).join(' · ') : ''; if ($('#objectives').textContent !== checklist)
    $('#objectives').textContent = checklist; }
let last = performance.now(), acc = 0;
function frame(now) { acc += Math.min((now - last) / 1000, .1); last = now; while (acc >= 1 / 120) {
    time += 1 / 120;
    step(1 / 120);
    acc -= 1 / 120;
} render(); requestAnimationFrame(frame); }
requestAnimationFrame(frame);
