import {fileURLToPath} from 'node:url';
const instrument=process.env.SPROUTWORKS_COVERAGE_SOURCE==='1'?(await import('../coverage-pilot/authored.mjs')).instrument:null;
import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync} from 'node:fs';import * as rules from '../rules.js';import * as courses from '../courses.js';
function harness({localStorage={setItem(){},getItem(){}}}={}){const elements=new Map(),draw=[],frames=[],downloads=[],revoked=[];const methods=new Set("save restore translate fillRect strokeRect beginPath arc ellipse moveTo lineTo stroke fill fillText roundRect".split(" "));const canvasContext=new Proxy({}, {get(obj,key){if(methods.has(key))return (...args)=>draw.push([key,...args]);return obj[key]},set(obj,key,v){draw.push([key,v]);obj[key]=v;return true}});const el=(tag='div')=>({textContent:'',dataset:{},children:[],classList:{toggle(){}},append(node){this.children.push(node)},focus(){},click(){if(tag==='a')downloads.push(this.download);this.onclick?.()},setPointerCapture(id){this.captured=id},getBoundingClientRect(){return {left:10,top:20,width:576,height:288}},getContext:()=>canvasContext,width:1152,height:576});const document={querySelector(s){if(!elements.has(s))elements.set(s,el());return elements.get(s)},querySelectorAll:s=>s==='#palette button'?elements.get('#palette').children:s==='[data-key]'?[elements.get('#touch')??(elements.set('#touch',el('button')),elements.get('#touch'))]:[],createElement:el};const context=vm.createContext({...instrument?{__coverage__:globalThis.__coverage__}:{},...rules,...courses,document,window:{events:{},addEventListener(k,cb){this.events[k]=cb}},draw,structuredClone,performance:{now:()=>0},requestAnimationFrame:f=>frames.push(f),frames,downloads,revoked,URL:{createObjectURL:b=>{downloads.push(b);return 'blob:test-course';},revokeObjectURL:u=>revoked.push(u)},Blob,setTimeout:f=>f(),console,Set,Math,JSON,localStorage,confirm:()=>true});const url=new URL(instrument?'../game.ts':'../game.js',import.meta.url);const src=(instrument?instrument('game.ts'):readFileSync(url,'utf8')).replace(/^import[^\n]+/gm,line=>' '.repeat(line.length));vm.runInContext(src,context,{filename:fileURLToPath(url)});vm.runInContext('course=example()',context);return s=>vm.runInContext(s,context);}
test('gravity lands player on floor and jump rises',()=>{let run=harness();run('toggle(); for(let i=0;i<60;i++) step(1/120)');assert.equal(run('player.grounded'),true);let y=run('player.y');run("keys.add('Space'); step(1/120)");assert.ok(run('player.y')<y);assert.ok(run('player.vy')<0);});
test('coins are collected once; checkpoint respawns; goal wins',()=>{let run=harness();run("toggle();player.x=5*T;player.y=14*T;player.vy=0;step(0)");assert.equal(run('coins'),1);run('step(0)');assert.equal(run('coins'),1);run('player.x=39*T;player.y=15*T;step(0)');assert.ok(run('checkpoint'));run('player.y=1000;step(0)');assert.equal(run('player.x'),39*32+5);run('player.x=76*T;player.y=15*T;step(0)');assert.equal(run('won'),true);});
test('playtest does not mutate editable course and retry resets run',()=>{let run=harness();run("toggle();player.x=5*T;player.y=14*T;step(0)");assert.equal(run('runtime.tiles[14][5]'),'empty');assert.equal(run('course.tiles[14][5]'),'coin');run('reset()');assert.equal(run('coins'),0);assert.equal(run('runtime.tiles[14][5]'),'coin');});
test('spring launches and thorn resets to start',()=>{let run=harness();run('toggle();player.x=16*T;player.y=15*T;player.vy=0;step(0)');assert.equal(run('player.vy'),-650);run('player.x=18*T;player.y=15*T;step(0)');assert.equal(run('player.x'),69);});

test('one-way platforms support landing but allow jumping through',()=>{let run=harness();run("course=blank();course.tiles[10][5]='platform';toggle();player.x=5*T;player.y=10*T-30;player.vy=120;step(1/120)");assert.equal(run('player.grounded'),true);assert.equal(run('player.y'),10*32-29);run('player.y=11*T;player.vy=-200;step(1/120)');assert.ok(run('player.y')<11*32);assert.ok(run('player.vy')<0);});
test('seed blocks reward a head bump once and reset on retry',()=>{let run=harness();run("course=blank();course.tiles[10][5]='seedblock';toggle();player.x=5*T;player.y=11*T+1;player.vy=-200;step(1/120)");assert.equal(run('coins'),1);assert.equal(run('runtime.tiles[10][5]'),'usedblock');run('player.y=11*T+1;player.vy=-200;step(1/120)');assert.equal(run('coins'),1);assert.equal(run('course.tiles[10][5]'),'seedblock');run('reset()');assert.equal(run('runtime.tiles[10][5]'),'seedblock');});
test('undo and redo restore edits and new edits clear redo',()=>{let run=harness();run("remember();place(course,5,5,'platform');restore()");assert.equal(run('course.tiles[5][5]'),'empty');run('redo()');assert.equal(run('course.tiles[5][5]'),'platform');run("restore();remember();place(course,6,5,'seedblock');redo()");assert.equal(run('course.tiles[5][5]'),'empty');assert.equal(run('course.tiles[5][6]'),'seedblock');});
test('bloom protects from one hit, grants temporary immunity, and resets on retry',()=>{let run=harness();run("course=blank();course.tiles[15][3]='bloom';course.tiles[15][4]='spike';toggle();player.x=3*T;player.y=15*T;step(0)");assert.equal(run('player.powered'),true);assert.equal(run('runtime.tiles[15][3]'),'empty');run('player.x=4*T;step(0)');assert.equal(run('player.powered'),false);assert.ok(run('player.invulnerable')>0);assert.equal(run('player.x'),4*32);run('step(0)');assert.equal(run('player.x'),4*32);run('player.invulnerable=0;step(0)');assert.equal(run('player.x'),69);run('reset()');assert.equal(run('runtime.tiles[15][3]'),'bloom');assert.equal(run('player.powered'),false);});
test('only powered players break bricks from below without changing the editor',()=>{let run=harness();run("course=blank();course.tiles[10][5]='brick';toggle();player.x=5*T;player.y=11*T+1;player.vy=-200;step(1/120)");assert.equal(run('runtime.tiles[10][5]'),'brick');run('player.powered=true;player.y=11*T+1;player.vy=-200;step(1/120)');assert.equal(run('runtime.tiles[10][5]'),'empty');assert.equal(run('course.tiles[10][5]'),'brick');run('reset()');assert.equal(run('runtime.tiles[10][5]'),'brick');});
test('switch alternates solid gate colors and resets on retry',()=>{let run=harness();run("course=blank();course.tiles[10][5]='switch';course.tiles[10][6]='gateRed';course.tiles[10][7]='gateBlue';toggle()");assert.equal(run("activeSolid('gateRed')"),true);assert.equal(run("activeSolid('gateBlue')"),false);run('player.x=5*T;player.y=11*T+1;player.vy=-200;step(1/120)');assert.equal(run('switchRed'),false);assert.equal(run("activeSolid('gateRed')"),false);assert.equal(run("activeSolid('gateBlue')"),true);run('player.y=11*T+1;player.vy=-200;step(1/120)');assert.equal(run('switchRed'),true);run('switchRed=false;reset()');assert.equal(run('switchRed'),true);assert.equal(run('course.tiles[10][5]'),'switch');});
test('gate collision follows switch state',()=>{let run=harness();run("course=blank();course.tiles[15][5]='gateRed';toggle();player.x=5*T-23;player.y=15*T;collide('x',3)");assert.equal(run('player.x'),5*32-22);run('switchRed=false;player.x=5*T-23;collide("x",3)');assert.equal(run('player.x'),5*32-20);});
test('keys are collected once, unlock one block each, and reset on retry',()=>{let run=harness();run("course=blank();course.tiles[15][3]='key';course.tiles[15][5]='lock';course.tiles[15][6]='lock';toggle();player.x=3*T;player.y=15*T;step(0);step(0)");assert.equal(run('keyCount'),1);assert.equal(run('runtime.tiles[15][3]'),'empty');run("player.x=5*T-23;collide('x',3)");assert.equal(run('keyCount'),0);assert.equal(run('runtime.tiles[15][5]'),'empty');run("player.x=6*T-23;collide('x',3)");assert.equal(run('player.x'),6*32-22);assert.equal(run('runtime.tiles[15][6]'),'lock');assert.equal(run('course.tiles[15][5]'),'lock');run('reset()');assert.equal(run('keyCount'),0);assert.equal(run('runtime.tiles[15][3]'),'key');assert.equal(run('runtime.tiles[15][5]'),'lock');});
test('collected keys and opened locks persist through checkpoint respawn',()=>{let run=harness();run("course=blank();course.tiles[15][3]='key';course.tiles[15][4]='key';course.tiles[15][5]='lock';toggle();player.x=3*T;player.y=15*T;step(0);player.x=4*T;step(0);player.x=5*T-23;collide('x',3);checkpoint={x:200,y:478};spawn()");assert.equal(run('keyCount'),1);assert.equal(run('runtime.tiles[15][5]'),'empty');assert.equal(run('player.x'),200);});
test('finale finish rejects missing objectives and accepts all completed objectives',()=>{let run=harness();run('loadLesson(5);toggle();player.x=38*T;player.y=15*T;step(0)');assert.equal(run('won'),false);assert.match(run("document.querySelector('#status').textContent"),/Still to do/);run('FINAL_OBJECTIVES.forEach(x=>achieved.add(x));step(0)');assert.equal(run('won'),true);});
test('editing detaches the finale requirements and preserves the saved course data',()=>{let run=harness();run('loadLesson(5)');assert.equal(run('challenge'),true);run('remember();place(course,1,1,"brick")');assert.equal(run('challenge'),false);assert.equal(run('isBuiltin'),false);});
test('finale records actual pickups, switch and open gate traversal',()=>{let run=harness();run("loadLesson(5);toggle();player.x=4*T;player.y=15*T;step(0);player.x=6*T;step(0);player.x=33*T;player.y=13*T;step(0)");for(const name of ['coin','bloom','gateBlue'])assert.equal(run(`achieved.has('${name}')`),true);run('player.x=29*T;player.y=14*T+1;player.vy=-200;step(1/120);player.x=31*T;player.y=15*T;step(0)');assert.equal(run("achieved.has('switch')"),true);assert.equal(run("achieved.has('gateRed')"),true);});

test('undoing or redoing a loaded finale detaches its checklist',()=>{let run=harness();run('loadLesson(5);restore()');assert.equal(run('challenge'),false);assert.equal(run('isBuiltin'),false);run('redo()');assert.equal(run('challenge'),false);assert.equal(run('isBuiltin'),false);});

test('old local course can be restored; a corrupt save leaves the live course untouched',()=>{
  const saved=new Map();
  const run=harness({localStorage:{setItem:(k,v)=>saved.set(k,v),getItem:k=>saved.get(k)??null}});
  run("course.name='Saved meadow'; course.tiles[10][4]='coin'; $('#save').onclick()");
  assert.equal(run("$('#status').textContent"),'Saved on this browser.');
  const slot='sproutworks-course-v1';
  assert.equal(JSON.parse(saved.get(slot)).tiles[10][4],'coin');

  run("course.name='Unsaved draft'; course.tiles[10][4]='empty'; $('#load').onclick()");
  assert.equal(run("$('#status').textContent"),'Local course loaded.');
  assert.equal(run("$('#name').value"),'Saved meadow');
  assert.equal(run('course.tiles[10][4]'),'coin');

  saved.set(slot,'not-json');
  const original=run('course'), before=run('JSON.stringify(course)');
  run("$('#load').onclick()");
  assert.equal(run("$('#status').textContent"),'No valid local save found.');
  assert.equal(run("$('#name').value"),'Saved meadow');
  assert.equal(run('course'),original);
  assert.equal(run('JSON.stringify(course)'),before);
});

test('import replaces the course and resets the editor view, but rejects oversized files',async()=>{
  const run=harness();
  await run(`cam=160; $('#camera').value='5'; const upload=$('#import');
    upload.value='good.json';
    const replacement=blank(); replacement.name='Imported marsh'; replacement.tiles[8][3]='coin';
    upload.files=[{size:4096,text:async()=>JSON.stringify(replacement)}];
    upload.onchange({target:upload})`);
  assert.equal(run("$('#status').textContent"),'Imported Imported marsh.');
  assert.equal(run("$('#name').value"),'Imported marsh');
  assert.equal(run('course.tiles[8][3]'),'coin');
  assert.equal(run('cam'),0);
  assert.equal(run("$('#camera').value"),'0');
  assert.equal(run('upload.value'),'');

  const original=run('course'), before=run('JSON.stringify(course)');
  await run(`upload.value='heavy.json'; let readOversize=false;
    upload.files=[{size:100001,text:async()=>{readOversize=true;return JSON.stringify(replacement)}}];
    upload.onchange({target:upload})`);
  assert.equal(run("$('#status').textContent"),'Course file too large (100 KB maximum).');
  assert.equal(run('readOversize'),false);
  assert.equal(run('course'),original);
  assert.equal(run('JSON.stringify(course)'),before);
  assert.equal(run('upload.value'),'');
});

test('scaled pointer paints, erases, cancels a drag, and ignores edits in play mode',()=>{
 const run=harness();
 run("course=blank();selected='brick';cam=32; canvas.onpointerdown({clientX:75,clientY:101,buttons:1,pointerId:8})");
 assert.equal(run("canvas.captured"),8);
 assert.equal(run("course.tiles[5][5]"),'brick');
 run("canvas.onpointermove({clientX:75,clientY:101,buttons:2});canvas.onpointercancel()");
 assert.equal(run("course.tiles[5][5]"),'empty');
 run("canvas.onpointermove({clientX:75,clientY:101,buttons:1})");
 assert.equal(run("course.tiles[5][5]"),'empty');
 run("toggle();canvas.onpointerdown({clientX:75,clientY:101,buttons:1,pointerId:9})");
 assert.equal(run("canvas.captured"),8);
 assert.equal(run("course.tiles[5][5]"),'empty');
});

test('renderer distinguishes editor markers from play HUD and fades inactive gates',()=>{
 const run=harness();
 run("course=blank(); ['ground','brick','key','lock','switch','gateRed','gateBlue','platform','seedblock','usedblock','bloom','coin','spike','spring','beetle','goal','checkpoint','start'].forEach((t,i)=>{course.tiles[4][i]=t}); render()");
 assert.equal(run("draw[0][0]"),'fillStyle');
 assert.ok(run("draw.some(e=>e[0]==='fillText'&&e[1]==='START')"));
 assert.ok(run("draw.some(e=>e[0]==='fillRect'&&e[3]===1152&&e[4]===576)"));
 run("draw.length=0; cam=0; drawTile('ground',70,4)");
 assert.equal(run('draw.length'),0);
 run("toggle();cam=0;player.powered=true;player.invulnerable=1;time=0;won=true;coins=3;keyCount=2;render()");
 assert.ok(run("draw.some(e=>e[0]==='globalAlpha'&&e[1]===.28)"));
 assert.ok(run("draw.some(e=>e[0]==='globalAlpha'&&e[1]===.35)"));
 assert.ok(run("draw.some(e=>e[0]==='fillText'&&e[1]==='Beautifully done.')"));
 assert.match(run("document.querySelector('#score').textContent"),/3.*2.*shield.*coral gates/);
 assert.ok(!run("draw.some(e=>e[0]==='fillText'&&e[1]==='START')"));
});

test('keyboard ignores text fields, clears movement on blur, and lets Tab and R control a playtest',()=>{
 const run=harness();
 run("let blocked=0;const kd=(code,tagName='BODY',repeat=false)=>window.events.keydown({code,target:{tagName},repeat,preventDefault(){blocked++}});kd('Tab','INPUT');");
 assert.equal(run('mode'),'edit');
 assert.equal(run('blocked'),0);
 run("kd('Tab','BODY',true)");
 assert.equal(run('mode'),'edit');
 run("kd('Tab')");
 assert.equal(run('mode'),'play');
 run("kd('ArrowLeft');kd('Space')");
 assert.equal(run('keys.has("ArrowLeft") && keys.has("Space")'),true);
 run("window.events.keyup({code:'ArrowLeft'})");
 assert.equal(run('keys.has("ArrowLeft")'),false);
 run("window.events.blur()");
 assert.equal(run('keys.size'),0);
 run("coins=3;kd('KeyR')");
 assert.equal(run('coins'),0);
 run("kd('Tab')");
 assert.equal(run('mode'),'edit');
});

test('naming, bounded undo history, camera, touch controls and export work through the editor', async ()=>{
 const run=harness();
 run("$('#name').onchange({target:{value:'  '}})");
 assert.equal(run('course.name'),'Untitled meadow');
 run("$('#name').onchange({target:{value:'Untitled meadow'}})");
 assert.equal(run('history.length'),1);
 run("for(let i=0;i<65;i++)$('#name').onchange({target:{value:'Trail '+i}})");
 assert.equal(run('history.length'),60);
 run("window.events.keydown({code:'KeyZ',ctrlKey:true,target:{tagName:'BODY'},preventDefault(){}})");
 assert.equal(run('course.name'),'Trail 63');
 run("window.events.keydown({code:'KeyZ',metaKey:true,shiftKey:true,target:{tagName:'BODY'},preventDefault(){}})");
 assert.equal(run('course.name'),'Trail 64');
 run("let blocked=0;canvas.oncontextmenu({preventDefault(){blocked++}});$('#camera').oninput({target:{value:'3'}});canvas.onwheel({deltaX:0,deltaY:32,preventDefault(){blocked++}})");
 assert.equal(run('blocked'),2);
 assert.equal(run('cam'),128);
 run("$('#palette').children.find(b=>b.dataset.type==='coin').click()");
 assert.equal(run('selected'),'coin');
 run("$('#export').onclick()");
 assert.equal(run('downloads[1]'),'sproutworks-course.json');
 assert.equal(JSON.parse(await run('downloads[0].text()')).name,'Trail 64');
 assert.equal(run('revoked[0]'),'blob:test-course');
 run("toggle();$('#name').onchange({target:{value:'not during play'}});restore();canvas.onwheel({deltaX:0,deltaY:32,preventDefault(){blocked++}})");
 assert.equal(run('course.name'),'Trail 64');
 assert.equal(run('blocked'),2);
 run("$('#touch').dataset.key='ArrowRight';$('#touch').onpointerdown({pointerId:3,preventDefault(){blocked++}});keys.add('ShiftRight');frames.shift()(17)");
 assert.equal(run("$('#touch').captured"),3);
 assert.equal(run('player.vx'),260);
 run("$('#touch').onpointercancel();frames.shift()(34)");
 assert.equal(run("keys.has('ArrowRight')"),false);
 assert.equal(run('player.vx'),0);
});

test('loading, importing and replacing a playtest reset the real run only after confirmation',async()=>{
 const fixed=rules.blank();fixed.name='Greenbank';
 const run=harness({localStorage:{getItem:()=>JSON.stringify(fixed),setItem(){}}});
 run("toggle();coins=12;$('#load').onclick()");
 assert.equal(run('coins'),0);
 assert.equal(run('runtime.name'),'Greenbank');
 run("const file=$('#import');file.files=[];file.onchange({target:file})");
 assert.equal(run('runtime.name'),'Greenbank');
 await run("file.files=[{size:1,text:async()=>JSON.stringify({...blank(),name:'Brook path'})}];coins=3;file.onchange({target:file})");
 assert.equal(run('runtime.name'),'Brook path');
 assert.equal(run('coins'),0);
 run("confirm=()=>false;const old=course;$('#lesson').value='3';$('#clear').onclick();$('#load-lesson').onclick()");
 assert.equal(run('course===old'),true);
 run("confirm=()=>true;$('#lesson').value='3';$('#load-lesson').onclick()");
 assert.match(run("$('#mode-label').textContent"),/PLAYTEST/);
 assert.equal(run('lessonIndex'),3);
 assert.equal(run('runtime.name'),run('course.name'));
 run("$('#next-lesson').onclick();$('#demo').onclick();$('#clear').onclick()");
 assert.equal(run('runtime.name'),run('blank().name'));
 run("loadLesson(99)");
 assert.equal(run('runtime.name'),run('blank().name'));
});

test('beetle stomps and side contact stay distinct and update the finale overlay',()=>{
 const run=harness();
 run("loadLesson(5);toggle();time=0;runtime.tiles[10][5]='beetle';player.x=5*T-8;player.y=10*T-20;player.vy=50;step(0)");
 assert.equal(run("runtime.tiles[10][5]"),'empty');
 assert.equal(run('player.vy'),-300);
 assert.equal(run("achieved.has('beetle')"),true);
 run("render()");
 assert.match(run("$('#objectives').textContent"),/✓ [Bb]eetle|✓ [Ss]tomp/);
 run("runtime.tiles[10][5]='beetle';player.x=5*T-8;player.y=10*T;player.vy=0;player.powered=true;step(0)");
 assert.equal(run('player.powered'),false);
 assert.equal(run('player.invulnerable'),1.5);
 run("player.invulnerable=0;step(0)");
 assert.equal(run('player.x'),run("find(course,'start').x"));
 run("player.x=200;player.y=300;keys.add('KeyA');step(1/120);switchRed=false;render()");
 assert.equal(run('player.vx'),-185);
 assert.match(run("$('#score').textContent"),/blue gates/);
 run("player.x=5*T+T+.5;player.y=10*T;runtime.tiles[10][5]='brick';collide('x',-3)");
 assert.equal(run('player.x'),6*32);
});
