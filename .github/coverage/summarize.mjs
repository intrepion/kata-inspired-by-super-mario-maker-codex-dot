import fs from 'node:fs';
import lib from 'istanbul-lib-coverage';
const map=lib.createCoverageMap({});
const [raw, output]=process.argv.slice(2);
for(const f of fs.readdirSync(raw)) map.merge(JSON.parse(fs.readFileSync(raw+'/'+f)));
const expected=['courses.ts','game.ts','rules.ts','server.mjs'];
if(JSON.stringify(map.files().sort())!==JSON.stringify(expected))throw Error('unexpected scope '+map.files());
for(const f of expected){
 const c=map.fileCoverageFor(f); const summary=c.toSummary().toJSON();
 console.log(f,JSON.stringify({lines:summary.lines,branches:summary.branches}));
}
console.log('total',JSON.stringify(map.getCoverageSummary().toJSON()));
fs.writeFileSync(output, JSON.stringify(map.toJSON()));
