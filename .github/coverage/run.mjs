import assert from 'node:assert/strict';
import {cpSync, copyFileSync, mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {basename, dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
const here=dirname(fileURLToPath(import.meta.url)), root=resolve(here,'../..');
const temp=realpathSync(tmpdir()), work=mkdtempSync(join(temp,'sproutworks-coverage-'));
try {
 const tools=join(work,'coverage-pilot'), raw=join(work,'raw');
 for (const d of [tools,raw,join(work,'tests')]) mkdirSync(d);
 for (const f of ['game.ts','game.js','courses.ts','courses.js','rules.ts','rules.js','server.mjs','package.json','index.html'])
   copyFileSync(join(root,f),join(work,f));
 for (const name of ['courses','rules']) copyFileSync(join(root,'tests',name+'.test.mjs'),join(work,'tests',name+'.test.mjs'));
 copyFileSync(join(here,'game.case.mjs'),join(work,'tests/game.test.mjs'));
 for (const f of ['authored.mjs','summarize.mjs','server.test.mjs']) copyFileSync(join(here,f),join(tools,f));
 symlinkSync(realpathSync(join(here,'node_modules')),join(tools,'node_modules'),'junction');
 const env={...process.env,ISTANBUL_PRIVATE_OUT:raw,SPROUTWORKS_COVERAGE_SOURCE:'1'};
 execFileSync(process.execPath,['--import','./coverage-pilot/authored.mjs','--test','tests/courses.test.mjs','tests/rules.test.mjs','tests/game.test.mjs','coverage-pilot/server.test.mjs'],{cwd:work,env:{...env,NODE_OPTIONS:'--import=./coverage-pilot/authored.mjs'},stdio:'inherit',timeout:30000});
 execFileSync(process.execPath,[join(tools,'summarize.mjs'),raw,join(work,'coverage.json')],{cwd:work,stdio:'inherit',timeout:10000});
} finally {
 const real=realpathSync(work);
 assert.ok(real===work&&dirname(real)===temp&&basename(real).startsWith('sproutworks-coverage-'));
 rmSync(real,{recursive:true,force:true});
}
