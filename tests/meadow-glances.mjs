import fs from 'node:fs';
import { join } from 'node:path';
// Pick these cases before decoding images. Keep the labels in the answer key.
const [input, output] = process.argv.slice(2);
if (!input || !output) throw Error('Provide an audit directory and output prefix.');
const seeds=[4101,5200,6954,321,42,777,67081,90703];
const sample=[];
for (const seed of seeds) {
    const file=join(input,'natural-'+seed+'.episodes.json');
    if (!fs.existsSync(file)) continue;
    for (const e of JSON.parse(fs.readFileSync(file))) {
        const habitat = ['water','air'].includes(e.zone) ? e.zone : 'land';
        sample.push({ ...e, seed, habitat });
    }
}
const selected=[], used=new Set();
function take(choices,limit) {
    for(const e of choices) {
        const key=e.seed+'/'+(e.group??(e.init+'/'+e.uid));
        if(!limit || used.has(key))continue;
        if(selected.some(p=>p.id===e.id&&p.lead===e.lead&&p.peer===e.peer))continue;
        selected.push(e);used.add(key);limit--;
    }
}
for(const h of ['land','water','air'])take(sample.filter(e=>e.habitat===h),4);
take(sample,12-selected.length);
const answer = selected.map(e=>({...e,category:'episode',firstGlance:Math.max(0,Math.floor(e.first)-3)}));
const ref = JSON.parse(fs.readFileSync(join(input,'natural-4101.json')));
for(const firstGlance of ref.controls) answer.push({seed:4101,firstGlance,category:'control'});
// Stable permutation independent of weather, actor, or outcome.
let state = 0x2545abcd;
for(let i=answer.length-1;i>0;i--) {
    state=(Math.imul(state,1664525)+1013904223)>>>0;
    const j=state%(i+1);
    [answer[i],answer[j]]=[answer[j],answer[i]];
}
const cases=answer.map((e,i)=>({case:i+1,seed:e.seed,preset:'natural',stamp:0,first:e.firstGlance,second:e.firstGlance+45,duration:9}));
fs.writeFileSync(output+'-blind.json',JSON.stringify(cases,null,2)+'\n');
fs.writeFileSync(output+'-key.json',JSON.stringify(answer,null,2)+'\n');
// Long-form subjects by design, selected before either glance is inspected.
const lasting=sample.filter(e=>['G-23','G-24','G-25','G-27','G-29','G-30'].includes(e.id) ||
    e.label==='witness' && e.cues.some(c=>c[1]==='candidate'&&['fruit','rest','weather','petal'].includes(c[2])));
const longCases=[];
for(const e of lasting){
    if(longCases.some(prior=>prior.seed===e.seed && prior.group===e.group))continue;
    longCases.push({...e,first:Math.floor(e.first)-3,second:Math.floor(e.first)+42});
    if(longCases.length===6)break;
}
fs.writeFileSync(output+'-lasting.json',JSON.stringify(longCases,null,2)+'\n');
fs.writeFileSync(output+'-lasting-blind.json',JSON.stringify(longCases.map((e,i)=>({
    case:i+1,seed:e.seed,preset:'natural',stamp:0,first:e.first,second:e.second,duration:9
})),null,2)+'\n');
