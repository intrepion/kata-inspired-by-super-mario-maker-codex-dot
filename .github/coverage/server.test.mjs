import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {fileURLToPath} from 'node:url';
import test from 'node:test';
import assert from 'node:assert/strict';

test('serves the landing page and script, and handles missing or malformed paths', {timeout:8000}, async t=>{
 const worker = spawn(process.execPath, ['--input-type=module', '-e',
   "await import(process.argv[1]);process.on('message',()=>process.exit(0));", new URL('../server.mjs',import.meta.url).href],
   {cwd:fileURLToPath(new URL('..',import.meta.url)), stdio:['ignore','pipe','pipe','ipc']});
 const done = once(worker,'exit');
 t.after(async()=>{if(worker.exitCode===null && worker.connected)worker.send('stop');await done;});
 const [msg] = await Promise.race([once(worker.stdout,'data'), done.then(([code])=>{throw new Error('Loopback worker exited '+code+": "+worker.stderr.read());})]);
 assert.match(msg.toString(),/http:\/\/127\.0\.0\.1:4173/);
 const get = async (path,status,type,body)=>{
  const r=await fetch('http://127.0.0.1:4173'+path,{signal:AbortSignal.timeout(1200)});
  assert.equal(r.status,status);
  if(type)assert.equal(r.headers.get('content-type'),type);
  assert.match(await r.text(),body);
 };
 await get('/',200,'text/html',/Course Foundry/);
 await get('/game.js',200,'text/javascript',/requestAnimationFrame/);
 await get('/package.json',200,'application/json',/sproutworks-course-foundry/);
 await get('/not-a-real-file',404,null,/^Not found$/);
 await get('/%FF',404,null,/^Not found$/);
});
