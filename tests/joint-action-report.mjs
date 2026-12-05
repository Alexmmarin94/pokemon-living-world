// Build the release evidence from two completed ordinary-selector cohorts.
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const [beforeDir,afterDir,out,beforeIntake,afterIntake]=process.argv.slice(2);
if(!beforeDir||!afterDir||!out)throw Error('Provide baseline directory, current directory and docs directory.');
const read=f=>JSON.parse(fs.readFileSync(f,'utf8'));
const species=read(fileURLToPath(new URL('../public/art/species.json',import.meta.url)));
const trees=read(fileURLToPath(new URL('../public/art/map.json',import.meta.url))).berries;
const name=id=>species.find(s=>s.id===id)?.name??String(id);
const seeds=[4101,5200,6954,321,42,777,67081,90703,15683,85219];
function rows(dir){
    const data=seeds.map(seed=>read(join(dir,'natural-'+seed+'.json')));
    if(data.some(r=>r.hours!==8||r.preset!=='natural'||r.source!=='ordinary')||
        new Set(data.map(r=>r.moduleSHA256)).size!==1)throw Error('Expected 80 matched Natural hours per build.');
    return data;
}
const before=rows(beforeDir),after=rows(afterDir);
const repo=fileURLToPath(new URL('../',import.meta.url));
function testedCommit(run){
    const git=args=>execFileSync('git',['-C',repo,...args]);
    const revisions=[run.revision,...git(['log','-10','--format=%H','--','dist/modules']).toString().trim().split('\n')];
    for(const commit of new Set(revisions)){
        const files=git(['ls-tree','-r','--name-only',commit,'dist/modules']).toString().split('\n')
            .filter(name=>name.endsWith('.js')).sort();
        const digest=createHash('sha256');
        for(const file of files)digest.update(file.slice('dist/modules/'.length)).update(git(['show',commit+':'+file]));
        if(digest.digest('hex')===run.moduleSHA256)return commit;
    }
    throw Error('Commit the measured compiled engine before generating its source link.');
}
const total=(rows,f)=>rows.reduce((n,r)=>n+f(r),0);
const stat=(rows,key)=>total(rows,r=>r[key]);
const percent=(n,d)=>(100*n/d).toFixed(1)+'%';
const rate=n=>(Math.round(n*100/80)/100).toFixed(2);
const q=(xs,f)=>xs.length?xs.slice().sort((a,b)=>a-b)[Math.floor((xs.length-1)*f)]:0;
function gaps(rows){
    return rows.flatMap(r=>r.episodesList.slice(1).map((e,i)=>e.start-r.episodesList[i].start));
}
function summed(rows,field){
    const result={};
    for(const row of rows)for(const [k,v] of Object.entries(row[field]))result[k]=(result[k]??0)+v;
    return result;
}
const bucket=(rows,key)=>total(rows,r=>r[key].seconds);
const cases=after.flatMap(r=>r.episodesList.map(e=>({...e,seed:r.seed})));
const minutes=s=>(s/60).toFixed(1);
function clocks(t){
    const seconds=Math.floor(t);
    return [Math.floor(seconds/3600),Math.floor((seconds/60)%60),seconds%60].map(n=>String(n).padStart(2,'0')).join(':');
}
const line=[];
const para=s=>line.push(s,'');
function table(header,body){
    line.push('| '+header.join(' | ')+' |','| '+header.map(()=>'---').join(' | ')+' |');
    for(const row of body)line.push('| '+row.join(' | ')+' |');
    line.push('');
}
para('# Visible joint actions in an ordinary Natural session');
const summary=rows=>{
    const es=rows.flatMap(r=>r.episodesList);
    return [stat(rows,'episodes'),rate(stat(rows,'episodes')),rate(stat(rows,'conversations')),
        percent(stat(rows,'startsInFiveMinutes'),stat(rows,'windows')),percent(bucket(rows,'attention'),80*3600),
        percent(bucket(rows,'quiet'),80*3600),minutes(q(gaps(rows),.5)),minutes(q(gaps(rows),.90)),
        new Set(es.map(e=>e.family)).size,new Set(es.map(e=>e.cast.slice().sort((a,b)=>a-b).join('/'))).size];
};
para('This comparison asks how often a glance could catch two Pokémon doing something substantial together. Ten preselected seeds ran uninterrupted for eight active hours in each build. Ordinary talk is counted independently. For a joint episode the observer requires measurable work by both participants, or a real shared object changing hands or place.');
table(['Natural build (80 h)','Qualified episodes','Joint /h','Talks /h','5-min bins with an onset','Joint action time','Foreground-free time¹','Joint onset gap p50 (min)','Gap p90 (min)','Scene families','Species pairings'],[
    ['Previous v1.6.0',...summary(before)],['Current',...summary(after)]
]);
para('¹ Foreground-free time is the union of production steps with no visible conversation, solo program, witnessed response, shared scene, atmospheric scene or extraordinary visit. Ordinary walking, swimming, independent flight, water and weather can continue. A gap between joint onsets can contain conversations and solo activity. Joint-action time includes observed qualifying portions of a completed physical pattern. It omits the approach, selection delay and subsequent passive company.');
const older=testedCommit(before[0]),current=testedCommit(after[0]);
para('The compiled module bytes were matched against the source commits. [Previous build](https://github.com/Alexmmarin94/pokemon-living-world/tree/'+older+') · [Measured build](https://github.com/Alexmmarin94/pokemon-living-world/tree/'+current+')');
para('## What was counted');
para('The selector, population, weather, daylight cycle, rarity and simulation ran normally. No invitation, preview cast, forced encounter or clock change was used. The observation starts in summer at 10:00 with timestamp zero, Natural defaults, a 36-minute day and the full 512 × 300 world displayed at 2×. Seeds 15683 and 85219 were added before measuring these changes. Fixed five-minute bins contain new qualified onsets. Gaps are measured between onsets within a seed, excluding unresolved session edges.');
para('The same observer reads both distributions at the production 125 ms step. Actors must be separately visible and no farther than 75 logical pixels apart. Each body needs five of nine projected sample points on screen and in front of opaque static scenery. Separation must exceed 30% of the two sprite sizes added together. Hidden, deeply submerged, arriving and departing participants are excluded. Both bodies are observed after scene staging. For incidental witnesses the source must still be performing its own controlled action and the witness must have reacted.');
table(['Required action','Independent evidence'],[
    ['Coordinated travel','Both bodies physically move in broadly the same direction for at least 2.5 seconds and each covers at least 12 logical pixels during the overlapping steps of a 12-second window. Direction agreement requires a normalized dot product of at least 0.35. Independent flight, an approach to a staging point, or a follower walking while the lead stands still earns no travel credit.'],
    ['Gesture exchange','Two native, direction-supported major poses (or a real dance) run for at least one second each, or one such pose is paired with at least 10 pixels of controlled movement by the other participant within the same 12 seconds.'],
    ['Dive and partner movement','One actor changes visible depth by at least 0.30 and the other actually travels at least 10 pixels within the same 12 seconds.'],
    ['Shared fruit or meal','The donor carries a particular fruit, places it for at least one visible second, and the other Pokémon eats that same tree/slot fruit. Alternatively, both actors visibly eat separate real fruit for at least a second each, no more than 12 seconds apart, during a shared meal.'],
    ['Object exchange','Two different assigned participants visibly create or move the same type of shared object at close range. The second displacement must be at least five logical pixels from the preceding manipulation and occur within 12 seconds.'],
    ['Gather at a lit fire','A guest physically covers at least 10 visible pixels and joins the host in resting or sleeping within 36 pixels of a lit fire. Both hold their seats for two seconds. Only the arrival and establishment of the seats can qualify.']
]);
para('A scheduled scene name, two neighbors at the same spot, a head turn, a lone effect, a conversation icon or a single body pose earns no joint episode on its own. Multiple qualifying mechanisms in one episode share one episode ID. The observer can miss quiet but legible stories. Screen-scale causality and participant identity still require a human reading of the actual pixels. These strict results use a different acceptance rule from the v1.6.0 witnessed-action audit. [Earlier meadow measurement](LIVING_MEADOW_VALIDATION.md)');
const intake={};
if(beforeIntake&&afterIntake){
    const labels=['before','after'];
    for(const [index,dir] of [beforeIntake,afterIntake].entries()){
        const rows=Array.from({length:24},(_,n)=>read(join(dir,'natural-'+(61000+n)+'.json')));
        if(rows.some(r=>r.hours!==.25||r.preset!=='natural'||r.moduleSHA256!==(index?after:before)[0].moduleSHA256))
            throw Error('Fresh-session detector must observe the same builds for 15 minutes each.');
        intake[labels[index]]=rows;
    }
    const intakeSummary=rows=>{
        const times=rows.map(r=>Math.min(Infinity,...r.episodesList.map(e=>e.confirmed)));
        const first=times.filter(Number.isFinite).sort((a,b)=>a-b),seenBy=t=>times.filter(v=>v<=t).length;
        const mid=Math.floor(first.length/2),median=first.length%2?first[mid]:(first[mid-1]+first[mid])/2;
        return [seenBy(300)+'/24',seenBy(600)+'/24',seenBy(900)+'/24',24-first.length,
            first.length?minutes(median):'—',stat(rows,'episodes'),stat(rows,'conversations')];
    };
    para('## What happens after opening the wallpaper?');
    para('A separate sample started 24 fresh worlds with seeds 61000–61023, reserved before the release run. Each ran for its first 15 minutes with the same ordinary defaults and observer. Opening a world does not guarantee an encounter. Empty sessions are retained in the denominators. The clock stops at physical confirmation, after enough visible evidence accumulates. The first-confirmation median is conditional on seeing an action in 15 minutes. [Paired first-15-minute results by seed](validation/joint-actions-first-15.csv)');
    table(['First 15 min','Joint action by minute 5','By minute 10','By minute 15','No joint action','First confirmation p50 (min), eventful sessions','Joint episodes','Ordinary talks'],
        [['Previous v1.6.0',...intakeSummary(intake.before)],['Current',...intakeSummary(intake.after)]]);
}
para('## Family counts and quiet intervals');
const f0=summed(before,'families'),f1=summed(after,'families');
const labels={
    'G-02':'fruit delivery','G-04':'playful pursuit','G-14':'along the bank','G-15':'swimming in formation',
    'G-20':'shared timber','G-24':'orchard meal','G-28':'shared object','G-29':'walking together','C-E06':'campfire'
};
table(['Shared family','Previous episodes','Current episodes','New seeds with a qualified example /10'],
    [...new Set([...Object.keys(f0),...Object.keys(f1)])].sort().map(k=>[
        k+(labels[k]?' · '+labels[k]:''),f0[k]??0,f1[k]??0,after.filter(r=>r.families[k]>0).length
    ]));
const m0=summed(before,'mechanisms'),m1=summed(after,'mechanisms');
table(['Observed mechanism','Previous episodes','Current episodes'],[...new Set([...Object.keys(m0),...Object.keys(m1)])].sort()
    .map(k=>[k,m0[k]??0,m1[k]??0]));
para('The count of qualifying scene families and species pairings measures variety. A story may have multiple physical mechanisms. The following seed rows preserve long quiet stretches and variability between independent populations.');
table(['Seed','Joint episodes before → after','Ordinary talks before → after','Bins with a joint onset before → after /96','Longest interval without verified joint action before → after (min)','Current foreground-free time'],seeds.map((s,i)=>{
    const a=before[i],b=after[i];
    return [s,a.episodes+' → '+b.episodes,a.conversations+' → '+b.conversations,a.startsInFiveMinutes+' → '+b.startsInFiveMinutes,
        minutes(a.withoutJointAction.longest)+' → '+minutes(b.withoutJointAction.longest),percent(b.quiet.seconds,b.hours*3600)];
}));
para('## Reproducible ordinary examples');
para('The table takes the first qualifying example in the fixed seed order for each of the three featured movements and for each manipulation category represented below. The times identify a 1× replay from the beginning of that seed. Travel distances and time refer to the first qualifying overlap window, rather than the whole scene.');
const choices=[];
for(const family of ['G-04','G-29','G-15']){
    const e=cases.find(e=>e.family===family&&e.mechanisms.includes('coordinated travel'));
    if(e)choices.push([e,'coordinated travel']);
}
for(const type of ['shared fruit','shared meal','object exchange','gather at lit fire','dive and partner movement','gesture exchange']){
    const e=cases.find(e=>e.mechanisms.includes(type));
    if(e)choices.push([e,type]);
}
function evidence(e,type){
    const p=e.proof[type];
    if(type==='coordinated travel')return p.initiatorPixels+' and '+p.responderPixels+' px over '+p.overlappingSeconds+' s of overlapping motion';
    if(type==='shared fruit')return 'fruit from tree '+(p.tree+1)+', slot '+p.slot+', set down for '+p.shownSeconds+' s before the recipient ate it';
    if(type==='shared meal')return 'both diners ate fruit from trees '+(p.initiatorTree+1)+' and '+(p.responderTree+1)+' (slots '+p.initiatorSlot+' and '+p.responderSlot+')';
    if(type==='object exchange')return 'two actors handled a '+p.kind+' with '+p.objectTravel+' px between manipulations';
    if(type==='gather at lit fire')return 'guest covered '+p.guestTravel+' px and the pair held distinct seats by the lit fire';
    if(type==='dive and partner movement')return 'body depths changed by '+p.initiatorDepthChange+' / '+p.responderDepthChange+' with '+p.initiatorPixels+' / '+p.responderPixels+' px of movement';
    return 'native pose '+p.initiatorPoseSeconds+' / '+p.responderPoseSeconds+' s and '+p.initiatorPixels+' / '+p.responderPixels+' px of movement';
}
table(['Seed','Start','Family','Participants','Measured result'],choices.map(([e,k])=>[e.seed,clocks(e.start),e.family,e.cast.map(name).join(' and '),evidence(e,k)]));
para('## Orchard activity by tree');
para('Each successful call that picked a real crop slot is counted once. The two social columns count picks made while G-02 or G-24 executed its shared scene logic. An unrelated resident picking fruit at the same time is excluded from those columns. Two same-tree picks can supply two diners. These counts describe tree use and use a different denominator from shared meals or transfers in the episode totals.');
table(['Tree (logical map point)','All picks before → after','G-02 picks before → after','G-24 picks before → after'],
    trees.map(([x,y],i)=>{
        const tally=(rows,family)=>total(rows,r=>(family?r.fruit.bySharedFamily[family]:r.fruit.byTree)?.[i]??0);
        const compare=family=>tally(before,family)+' → '+tally(after,family);
        return [(i+1)+' ('+x+', '+y+')',compare(),compare('G-02'),compare('G-24')];
    }));
const mealPicks=i=>total(after,r=>r.fruit.bySharedFamily['G-24']?.[i]??0);
const allMealPicks=total(after,r=>Object.values(r.fruit.bySharedFamily['G-24']??{}).reduce((a,b)=>a+b,0));
para('Across the ten Natural runs, G-24 diners picked '+mealPicks(4)+' berries at the western new pondside tree and '+mealPicks(5)+' at its eastern neighbor. Together these two trees supplied '+(mealPicks(4)+mealPicks(5))+' of '+allMealPicks+' G-24 picks ('+percent(mealPicks(4)+mealPicks(5),allMealPicks)+'). Each count refers to fruit actually removed from a crop slot.');
para('## Repeat the audit');
para('Run the probe from the current checkout against each distribution. The release worktree includes the compiled assets. The full machine-readable output contains the seed, revision, module SHA-256, family and physical evidence for each qualified episode. [Before and after data](validation/joint-actions.json)');
para('```sh\ngit worktree add --detach ../meadow-v160 47e850f\nnpm ci\nnpm run build\nnode tests/joint-action-frequency.mjs ../meadow-v160 /tmp/joint-before 8\nnode tests/joint-action-frequency.mjs . /tmp/joint-after 8\nnode tests/joint-action-report.mjs /tmp/joint-before /tmp/joint-after docs\n```');
if(beforeIntake&&afterIntake){
    para('The optional intake directories contain the 24 fresh sessions. The fixed --fresh preset runs seeds 61000–61023 for 15 minutes each.');
    para('```sh\nnode tests/joint-action-frequency.mjs ../meadow-v160 /tmp/fresh-before --fresh\nnode tests/joint-action-frequency.mjs . /tmp/fresh-after --fresh\nnode tests/joint-action-report.mjs /tmp/joint-before /tmp/joint-after docs /tmp/fresh-before /tmp/fresh-after\n```');
}
fs.mkdirSync(join(out,'validation'),{recursive:true});
if(beforeIntake&&afterIntake){
    const first=r=>r.episodesList.length?Math.min(...r.episodesList.map(e=>e.confirmed)):'';
    const csv=['seed,previous_joint_episodes,current_joint_episodes,previous_first_confirmation_s,current_first_confirmation_s,previous_chats,current_chats'];
    for(let i=0;i<intake.after.length;i++){
        const a=intake.before[i],b=intake.after[i];
        csv.push([b.seed,a.episodes,b.episodes,first(a),first(b),a.conversations,b.conversations].join(','));
    }
    fs.writeFileSync(join(out,'validation/joint-actions-first-15.csv'),csv.join('\n')+'\n');
}
fs.writeFileSync(join(out,'JOINT_ACTIONS.md'),line.join('\n'));
fs.writeFileSync(join(out,'validation/joint-actions.json'),JSON.stringify({scope:'80 active Natural hours per build; times in seconds',beforeRevision:older,afterRevision:current,before,after,firstFifteenMinutes:intake})+'\n');
