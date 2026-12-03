import {readFileSync,writeFileSync} from 'node:fs';
import {registerHooks,stripTypeScriptTypes} from 'node:module';
import {createInstrumenter} from 'istanbul-lib-instrument';
const names=['courses.ts','rules.ts','game.ts','server.mjs'];
const entries = new Map(names.map(name=>[new URL("../"+name,import.meta.url).href,name]));
export function instrument(name){
 const raw=readFileSync(new URL("../"+name,import.meta.url),'utf8');
 const instr=createInstrumenter({esModules:true,parserPlugins:['typescript'],compact:false,coverageGlobalScope:'globalThis',coverageGlobalScopeFunc:false,produceSourceMap:false});
 const js=instr.instrumentSync(raw,name);
 return name.endsWith('.ts') ? stripTypeScriptTypes(js,{mode:'strip'}) : js;
}
registerHooks({resolve(spec,ctx,next){
 if(spec.startsWith('.')&&spec.endsWith('.js')&&ctx.parentURL){
  const ts=new URL(spec.slice(0,-3)+'.ts',ctx.parentURL).href;
  if(entries.has(ts))return next(ts,ctx);
 }
 return next(spec,ctx);
},load(url,ctx,next){
 if(entries.has(url))return {format:'module',shortCircuit:true,source:instrument(entries.get(url))};
 return next(url,ctx);
}});
globalThis.__coverage__ ??= {};
process.on('exit',()=>writeFileSync(process.env.ISTANBUL_PRIVATE_OUT+'/'+process.pid+'.json',JSON.stringify(globalThis.__coverage__)));
