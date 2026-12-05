"""Summarize two ordinary meadow audits. Usage details are in the generated report."""
from collections import Counter
import hashlib
import io
import subprocess
import tarfile
from decimal import Decimal, ROUND_HALF_UP
import json
from pathlib import Path
import sys

if len(sys.argv) != 4:
    raise SystemExit("Pass before directory, after directory and documentation directory.")
before, after, out = map(Path, sys.argv[1:])
repo = Path(__file__).resolve().parents[1]
out.mkdir(exist_ok=True, parents=True)
destination = out / "validation"
destination.mkdir(exist_ok=True)
catalog = {str(s["id"]): s for s in json.loads((Path(__file__).resolve().parents[1] / "public/art/species.json").read_text())}
profiles = ["ultra-chill", "natural", "lively"]
names = dict(zip(profiles, ["Ultra Chill", "Natural", "Lively"]))
goals = dict(zip(profiles, [(40, 10, 15), (70, 30, 25), (80, 40, 35)]))
sets = {}
for stage, source in [("before", before), ("after", after)]:
    rows = []
    for path in sorted(source.glob("*.json")):
        if path.name.endswith(".episodes.json"):
            continue
        row = json.loads(path.read_text())
        if row.get("source") != "ordinary":
            raise ValueError(f"{path} is not an ordinary run")
        rows.append(row)
    if len(rows) != 18 or len({r["moduleSHA256"] for r in rows}) != 1:
        raise ValueError(f"Expected 18 seeds from a single build in {source}")
    sets[stage] = rows
    summary = {"fields": "Time values are active seconds unless specified. IDs in species tables are Pokédex numbers.",
               "rows": rows}
    (destination / f"living-meadow-{stage}.json").write_text(json.dumps(summary, separators=(",", ":"), ensure_ascii=False) + "\n")

def subset(stage, preset):
    return [r for r in sets[stage] if r["preset"] == preset]

def total(rows, field):
    return sum(r["metrics"].get(field, 0) for r in rows)

def series(rows, field):
    c = Counter()
    for r in rows:
        c.update(r["metrics"][field])
    return c

def pct(num, den):
    return f"{(100*Decimal(str(num))/Decimal(str(den))).quantize(Decimal('0.1'), rounding=ROUND_HALF_UP)}%" if den else "—"

def value(v):
    if v is None:
        return "—"
    return f"{v:.1f}".removesuffix(".0")

def field(r, key):
    return r["metrics"].get(key, 0)

def name(id):
    return catalog.get(str(id), {}).get("name", str(id))

lines = []
def para(s):
    lines.extend([s, ""])
def table(header, rows):
    lines.extend(["| " + " | ".join(header) + " |", "| " + " | ".join(["---"]*len(header)) + " |"])
    for row in rows:
        lines.append("| " + " | ".join(map(str, row)) + " |")
    lines.append("")

para("# How often does the meadow answer?")
para("These are uninterrupted runs of the ordinary selector in the compiled browser engine. Each build contributes 144 active hours, 18 profile/seed combinations and 1,728 fixed five-minute windows. No Pokémon were invited. No visit clock, encounter cast, season or rarity was overridden in these runs.")
para("The six original Natural seeds on v1.5.0 reproduce 1,163 ordinary conversations, 785 shared scenes that reached performance, 76 P performances across 15 of 31 P families, and 85/576 windows containing any part of a P (14.8%). That historical marker counts scene time. The tables below require a changed participant and two seconds with both bodies visible. [Original probe](../tests/signature-frequency.mjs) · [Baseline commit](https://github.com/Alexmmarin94/pokemon-living-world/tree/3298aea75f790982f968437c2b1eab73689dad78)")
baseline_sha=sets["before"][0]["moduleSHA256"]
after_sha=sets["after"][0]["moduleSHA256"]
def identify_commit(digest):
    # The audit may begin immediately before a build-only commit. Consult the
    # recorded module bytes so the link always points at the tested engine.
    revisions=subprocess.check_output(
        ["git","log","-12","--format=%H","--","dist/modules"],cwd=repo,text=True).splitlines()
    for commit in revisions:
        archive=subprocess.check_output(["git","archive",commit,"dist/modules"],cwd=repo)
        with tarfile.open(fileobj=io.BytesIO(archive)) as files:
            witness=hashlib.sha256()
            modules=sorted((f for f in files if f.name.endswith(".js")),key=lambda f:f.name)
            for module in modules:
                witness.update(Path(module.name).name.encode())
                witness.update(files.extractfile(module).read())
        if witness.hexdigest()==digest:
            return commit
    raise ValueError("Commit the tested dist/modules tree before generating the evidence link.")
verified_revision=identify_commit(after_sha)
para(f"The compiled module SHA-256 is `{baseline_sha}` before and `{after_sha}` after. The tested engine commit contains the shipped simulation and the three builds. [Tested build]("+"https://github.com/Alexmmarin94/pokemon-living-world/tree/"+verified_revision+") · [Full-map glance review and natural footage](MEADOW_GALLERY.md) · [Glance timestamps and answer keys](validation/living-meadow-glances.json) · [Display checks](DISPLAY.md) · [Regression and performance checks](VALIDATION.md)")
para("## Five-minute coverage")
tab = []
for p in profiles:
    for stage in ["before", "after"]:
        r = subset(stage,p); n=total(r,"totalWindows")
        d=total(r,"distinctiveWindows"); x=total(r,"exactWindows")
        attention=total(r,"foregroundSeconds")
        tab.append([names[p],stage,n,f"{d} ({pct(d,n)})",f"{x} ({pct(x,n)})",pct(attention,n*300),total(r,"continuationOnly")])
table(["Profile","Build","Windows","Distinctive episode","Exact shared P","Foreground duty","Continuation only"],tab)
para("Proposed bands for distinctive/exact/foreground are ≥40/≥10/≤15% in Ultra Chill, ≥70/≥30/≤25% in Natural and ≥80/≥40/≤35% in Lively. A quiet interval is allowed. These thresholds evaluate a distribution of sessions.")
for p in profiles:
    r=subset("after",p); n=total(r,"totalWindows")
    d,x,f=goals[p]
    misses = [label for label,failed in [("distinctive coverage",100*total(r,"distinctiveWindows")/n<d),("exact P coverage",100*total(r,"exactWindows")/n<x),("foreground duty",100*total(r,"foregroundSeconds")/(n*300)>f)] if failed]
    para(f"**{names[p]}** " + ("meets all three pooled bands." if not misses else "falls outside the pooled band for " + ", ".join(misses) + "."))
chill=subset("after","ultra-chill")
quietest=min(chill,key=lambda r:field(r,"distinctiveWindows"));busiest=max(chill,key=lambda r:field(r,"distinctiveWindows"))
small_n=sum(quietest["metrics"]["partnerOpportunities"].values());large_n=sum(busiest["metrics"]["partnerOpportunities"].values())
para(f"Ultra Chill varied most relative to its target. Seed {quietest['seed']} produced {field(quietest,'distinctiveWindows')}/96 distinctive windows and offered {small_n:,} original-cast opportunity-seconds across P families. Seed {busiest['seed']} produced {field(busiest,'distinctiveWindows')}/96 and offered {large_n:,}. Distinctive episodes include nearby witnesses as well as exact casts. An available specialist can fail to reach the partner or leave without a two-second reply.")
if after_sha != "866407f18ec9945b316188d97d852ab28b9c904ae9f5cd9bfee41f759769f43f":
    para("## What the first blind pass missed")
    para("The first integrated build reached the numerical bands, but its full-map review missed the target of 9/12 recognizable causes and replies. Eight of its 12 selected replies were orientation changes. In nine cases the source signal occurred 1.8–2.9 seconds into the first nine-second glance. Knowing the time or species from a counter was insufficient to identify what the viewer saw. The repeat uses the same sampling rule, seeds, clock, camera, unlabelled controls, glance lengths and interval. [First engine revision](https://github.com/Alexmmarin94/pokemon-living-world/tree/3bce3dc7ef16b72290e31ef7167f132e3c82b888) · [Blind observation evidence](MEADOW_GALLERY.md)")
    table(["Profile","First pass distinctive","First pass exact","First pass foreground"],[["Ultra Chill","42.1%","11.5%","3.9%"],["Natural","90.5%","43.9%","9.9%"],["Lively","98.5%","56.3%","14.4%"]])
para("## Reading the counters")
para("An exact P uses the lead and partner lists pinned to v1.5.0, an initiating cue and a measured physical reply. A species witness reacts to a P performance, an individual S action, or a performed native pose or species-directed move within a group routine through a changed route, visible native pose, held orientation, stop, food interaction or bodily response. An additional cast such as Eevee responding to Piplup receives witness credit. A generic neighbor answering an exact P can also witness that episode. A shared routine requires a physical reply from a participant in a G, I, C or ordinary company scene. The union deduplicates common episode IDs and excludes the independent conversation counter. A solo program counts only after its first performed beat. Opportunistic ambient effects without an initiating Pokémon earn no species credit.")
para("The observer runs after each 125 ms production step. It measures the response beat and short readable interval after it (up to four seconds per verified change, or the duration of a supported pose). A projected body must have at least five of nine sample points on screen and in front of opaque scenery. Deeply submerged, hidden or sheltered bodies are excluded. The renderer’s pixel silhouette, animation contrast, overlaps between moving residents and a viewer’s recognition can differ from this proxy. The blind full-map review is a separate check. Foreground duty is a union of one-second bins with visible conversation, dance, salient native gesture or social effect, excluding extraordinary scenes. The one-second bins round briefly occupied seconds up.")
para("The reference used Auto/full clearing at 1024 × 600, starting at virtual 10:00, summer, timestamp zero, 36-minute day and automatic weather. Seeds 67081 and 90703 were reserved in every profile before tuning. The original profiles use 4100/5200/321, 4101/5200/6954/321/42/777 and 4102/5200/321, respectively. All settings and starting conditions are in the JSON. The raw revision field records the parent commit at measurement start. The module hash resolves the exact compiled simulation.")
original_seeds=[4101,5200,6954,321,42,777]
old_nat=[r for r in subset("before","natural") if r["seed"] in original_seeds]
new_nat=[r for r in subset("after","natural") if r["seed"] in original_seeds]
para(f"On the original six Natural seeds alone, the identical strict test rose from {total(old_nat,'distinctiveWindows')}/576 distinctive windows to {total(new_nat,'distinctiveWindows')}/576. Strict exact windows changed from {total(old_nat,'exactWindows')}/576 to {total(new_nat,'exactWindows')}/576.")
para("## Episode inventory")
tab=[]
for p in profiles:
    for stage in ["before","after"]:
        r=subset(stage,p); solo=sum(series(r,"soloPrograms").values())
        tab.append([names[p],stage,total(r,"conversations"),total(r,"strictExact"),total(r,"witnessed"),total(r,"routines"),total(r,"union"),solo,total(r,"regularEpisodes")])
table(["Profile","Build","Ordinary conversations","Exact P","Species witnesses","Shared routines","Episode union","Solo jobs","Union involving a regular"],tab)
para("## Paired seed results")
para("Each row covers 96 windows. Column pairs read before → after. Visible time is distinctive episode-seconds, deduplicated across roles of the same episode. The gap is between successive responses. Duration quantiles refer to the distinct active response episode. Visit quantiles exclude the unresolved tail of a visit still present at shutdown. Fill loss is distinctive episode time in the final build when either participant failed the same visibility test inside the central 390 × 844 crop.")
tab=[]
for p in profiles:
    prior={r["seed"]:r for r in subset("before",p)}
    for r in subset("after",p):
        b=prior[r["seed"]]; m=r["metrics"]
        def pair(k):
            return f"{value(field(b,k))} → {value(field(r,k))}"
        tab.append([names[p],r["seed"],pair("distinctiveWindows"),pair("exactWindows"),pair("recognizableSeconds"),f'{value(m["gapMedian"])} / {value(m["gapP90"])}',f'{value(m["durationP50"])} / {value(m["durationP90"])}',f'{value(m["visitP50"])} / {value(m["visitP90"])}',pct(m["croppedSeconds"],m["recognizableSeconds"])])
table(["Profile","Seed","Distinct /96","Exact /96","Visible s","Gap p50/p90 s","Episode p50/p90 s","Visit p50/p90 s","Fill loss"],tab)
para("## Repetition, space and return visits")
for p in profiles:
    r=subset("after",p); before_rows=subset("before",p)
    top_before=series(before_rows,"distinctiveFamilies").most_common(3); top=series(r,"distinctiveFamilies").most_common(3)
    fs=lambda c:", ".join(f"{k} ({v})" for k,v in c)
    visits=series(r,"visitsBySpecies"); zones={z:[row["metrics"]["zones"].get(z,0) for row in r] for z in ["meadow","grove","bank","water","air"]}
    para(f'**{names[p]}**. Leading distinctive families changed from {fs(top_before)} to {fs(top)}. Distinct starters represented {len(series(r,"perSpecies"))} species across the episode union. Back-to-back matching distinctive families occurred {total(r,"repeatNeighbors")} times. Unique visible species per seed ranged from ' + ", ".join(f"{min(v)}–{max(v)} in {z}" for z,v in zones.items())+f'. The most frequent visiting species was {name(visits.most_common(1)[0][0])} ({pct(visits.most_common(1)[0][1],sum(visits.values()))} of visit UIDs). Regulars participated in {pct(total(r,"regularEpisodes"),total(r,"union"))} of the episode union.')
natural_rows=subset("after","natural")
new_exact=series(natural_rows,"exactFamilies")
old_exact=series(subset("before","natural"),"exactFamilies")
common=new_exact.most_common(1)[0][0]
partners=Counter()
for row in natural_rows:
    seed=row["seed"]
    with (after / f"natural-{seed}.episodes.json").open() as source:
        episodes=json.load(source)
    seen=set()
    for e in episodes:
        if e["id"]==common and e.get("exact") and e["group"] not in seen:
            partners[(e["lead"],e["peer"])]+=1
            seen.add(e["group"])
if partners:
    (lead,peer),span=partners.most_common(1)[0]
    para(f"Across 64 hours of Natural, {len(new_exact)}/31 families produced an original-cast exact reply, up from {len(old_exact)}/31 under the same test. The most frequent was {common} at {new_exact[common]}/{sum(new_exact.values())} exact episodes. The {name(lead)}–{name(peer)} cast supplied {span} of those. Across the entire 144-hour current sample, {len(series(sets['after'],'exactFamilies'))}/31 exact families appeared. Lower-density sessions can still have long quiet stretches. An individual seed's ranges are shown above.")
if after_sha != "866407f18ec9945b316188d97d852ab28b9c904ae9f5cd9bfee41f759769f43f":
    para("In the first integrated pass, the Lotad–Wooper pair accounted for 178/370 exact Natural scenes (48.1%) and 18 distinct original P families appeared. The corrective pass still concentrates roughly half the exact performances in that pair, even while the cast of ordinary conversations, witnessed actions and generic routines is broader.")
para("Eight Natural seeds were observed for their first two complete cycles (72 active minutes). Recognition requires persistent individual IDs, a previously recorded bond on another physical visit and a changed route or wait when the original individuals meet. Opportunity and recognition columns count unordered physical-visit pairs once in this interval. Home returns require another physical visit in a different cycle and a landing within 18 logical pixels of the prior place.")
tab=[]
for r in subset("after","natural"):
    f=r["metrics"]["friendReport"]
    tab.append([r["seed"],f.get("twoCycle_visit",0),f.get("twoCycle_returnVisits",0),f.get("twoCycle_homeRevisits",0),f.get("twoCycle_opportunityPairs",0),f.get("twoCycle_recognition",0)])
table(["Natural seed","Incoming physical visits","Returning identity","Same corner on return","Prior-friend opportunities","Changed decisions"],tab)
friends=[r["metrics"]["friendReport"] for r in subset("after","natural")]
para(f"Prior-friend opportunities and changed decisions both occurred in {sum(bool(r.get('twoCycle_recognition')) for r in friends)}/8 seeds. A qualifying same-corner return occurred in {sum(bool(r.get('twoCycle_homeRevisits')) for r in friends)}/8. An individual visiting another corner, or returning to the same corner in the same cycle, does not satisfy this last check.")
examples=[]
for r in subset("after","natural"):
    m=r["metrics"]
    if m["reunionExamples"]:
        e=m["reunionExamples"][0]; bond=e.get("priorBond") or {}
        examples.append(f'Seed {r["seed"]} at {e["time"]:.1f} s: {name(e["species"])} identity {e["identity"]} (visit {e["actor"]}) recognized {name(e["peerSpecies"])} identity {e["peerIdentity"]} (visit {e["peerActor"]}). Their earlier bond recorded visits {bond.get("ownVisit","?")}/{bond.get("peerVisit","?")}. The new state was **{e["state"]}** at ({round(e["point"][0])}, {round(e["point"][1])})' + (f', heading to ({round(e["goal"]["x"])}, {round(e["goal"]["y"])}).' if e.get("goal") else '.'))
for e in examples[:2]:
    para(e)
para("The matched familiar/stranger control and a first-time friendship use prepared cast tests. [Individual-memory tests](../tests/neighborhood.test.mjs)")
para("## Rare residents and exact opportunities")
para("The following ten ordinary species had the fewest observed visits across the baseline Natural runs. Ties use Pokédex order. Availability counts one second per eligible body, and neighbor-seconds require another visible, available actor within 81 logical pixels (115 for a flight). Several eligible neighbors in the same second count once per lead.")
old=subset("before","natural");new=subset("after","natural")
v0=series(old,"visitsBySpecies");v1=series(new,"visitsBySpecies");s0=series(old,"socialSeconds");s1=series(new,"socialSeconds");acts=series(new,"perSpecies")
rare=sorted((id for id,s in catalog.items() if s.get("appearance")!="extraordinary" and s.get("special")!="mythic"),key=lambda id:(v0[id],int(id)))[:10]
table(["ID","Species","Before visits","After visits","Before neighbor-s","After neighbor-s","After initiating roles"],[[id,name(id),v0[id],v1[id],s0[id],s1[id],acts[id]] for id in rare])
para("For each authored P, co-availability is sampled at whole seconds with the proper lead passing its clock, weather and habitat gates and an eligible designated partner nearby. It is an opportunity to attempt a path. Selected attempts include real failures at the route or performance stage. Conversion uses confirmed two-second episodes divided by attempts. The selector can act between whole-second samples.")
tab=[]
for i in range(1,32):
    key=f"P-{i:02}";possible=[r for r in new if r["metrics"]["partnerOpportunities"].get(key,0)]
    att=series(new,"matchingAttempts")[key]; exact=series(new,"exactFamilies")[key]
    gates=Counter()
    for r in new:
        gates.update(r["metrics"]["ecologicalGates"].get(key,{}))
    reasons=", ".join(f"{cause} ({seconds:,})" for cause,seconds in gates.most_common(2)) or "no eligible original lead"
    tab.append([key,len(possible),series(new,"partnerOpportunities")[key],att,exact,pct(exact,att),series(new,"soloPrograms")[key],series(new,"opportunities")[key],reasons])
table(["Family","Natural seeds with opportunity /8","Available s","Cast attempts","Exact replies","Conversion","Solo jobs","Lead-ready s","Largest pre-cast obstacles (lead-seconds)"],tab)
no_cast=[f"P-{i:02}" for i in range(1,32) if not series(new,"partnerOpportunities")[f"P-{i:02}"]]
para("In 64 active Natural hours, original-cast opportunities were absent in " + ", ".join(no_cast) + ". P-02 adds a recent local effort, P-04 needs a short Noibat visit to overlap Applin at the orchard, P-16 needs rain or an imminent transition, P-22 needs a perched owl just after an hour change, P-23 requires a recently startled neighbor in range, and P-28 requires a clear full moon. P-29 requires Altaria and Swablu to overlap during their own brief unguided flights. Their deterministic cases use a prepared cast and do not enter these rates. [Moment definitions and demonstrations](SPECIES_ROUTINES.md) · [Deterministic P/G checks](../tests/signatures.test.mjs)")
para("Full machine-readable results include every species’ visits, available body-seconds, neighbor-seconds, lead roles, solo jobs, each P’s available lead/partner seconds, rejected candidates, stage counts, per-seed duration and diversity, and individual examples. [v1.5.0 data](validation/living-meadow-before.json) · [Current data](validation/living-meadow-after.json)")
para("An independent one-hour replay used Natural seed 4101 to export every attempted path, body response, abandonment and recorded consequence as newline-delimited JSON. The first completed qualifying episode with both arrivals, path, reply and consequence can be followed by its episode ID. The opportunity and path-acceptance entries share a probe ID. [One-hour episode trace](validation/living-meadow-trace.jsonl)")
para("## Fixed-context diagnostics")
diagnostics=[]
for label in ["winter-night","spring-dawn","autumn-dusk"]:
    files=[d.parent/(d.name+"-"+label)/"natural-4101.json" for d in [before,after]]
    if any(not f.is_file() for f in files):
        continue
    for stage,f in zip(["before","after"],files):
        r=json.loads(f.read_text());m=r["metrics"]
        diagnostics.append([label,stage,r["settings"]["hour"],r["startWeather"],r["startSeason"],m["distinctiveWindows"],m["exactWindows"],len(m["partnerOpportunities"])])
if diagnostics:
    para("Separate one-hour Natural runs use seed 4101 and fixed clock/weather/season. The ordinary visitors and pathfinder remain active. Habitat availability and pair overlap can change with the setting. None of these 12-window diagnostic runs enter the acceptance totals.")
    table(["Context","Build","Fixed hour","Weather","Season","Distinct /12","Exact /12","Families with eligible partner"],diagnostics)
para("## Reproduce the comparison")
para("Use Node 24, Python 3 and Pillow. Build the working tree and check out the reference in a separate directory. Keep both distributions in place while the audit reads their assets. For optional per-stage event logs, set `MEADOW_AUDIT_TRACE=1` for one seed. The argument after hours selects a seed and the next selects a profile. Omit those arguments for the full cohort.")
para("""```sh
git worktree add --detach ../meadow-reference 3298aea75f790982f968437c2b1eab73689dad78
npm ci
npm run build
node tests/meadow-audit.mjs ../meadow-reference /tmp/meadow-before 8
node tests/meadow-audit.mjs . /tmp/meadow-after 8
node tests/meadow-glances.mjs /tmp/meadow-after /tmp/meadow-current
MEADOW_AUDIT_TRACE=1 node tests/meadow-audit.mjs . /tmp/meadow-trace 1 4101 natural
for climate in winter-night spring-dawn autumn-dusk
do
  MEADOW_CLIMATE="$climate" node tests/meadow-audit.mjs ../meadow-reference "/tmp/meadow-before-$climate" 1 4101 natural
  MEADOW_CLIMATE="$climate" node tests/meadow-audit.mjs . "/tmp/meadow-after-$climate" 1 4101 natural
done
python3 tests/meadow-report.py /tmp/meadow-before /tmp/meadow-after docs
cp /tmp/meadow-trace/natural-4101.trace.jsonl docs/validation/living-meadow-trace.jsonl
```""")
(out / "LIVING_MEADOW_VALIDATION.md").write_text("\n".join(lines))
