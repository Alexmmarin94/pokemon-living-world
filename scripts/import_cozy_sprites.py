"""Repack the pinned Cozy Clearing sheets from a local SpriteCollab checkout.

Run with Python 3 and Pillow. No network access is used by this importer.
"""
import argparse
import hashlib
import json
from pathlib import Path
import xml.etree.ElementTree as ET
from PIL import Image
from import_expansion_sprites import REVISION, ROOT

SOURCE = json.loads((ROOT / 'scripts/cozy-sources.json').read_text())
TARGET = ROOT / 'public/local-assets/residents'
DOCS = ROOT / 'docs/third-party'
BASE = f'https://github.com/PMDCollab/SpriteCollab/blob/{REVISION}/'
FLIPPED = {7, 158, 393, 363}
SHALLOW = {79, 134, 271, 272, 341, 400, 186}
LARGE = {131, 226}

def read_action(folder, action):
    nodes = {a.findtext('Name'): a for a in ET.parse(folder / 'AnimData.xml').findall('.//Anim')}
    while nodes[action].findtext('CopyOf'):
        action = nodes[action].findtext('CopyOf')
    node = nodes[action]
    w, h = (int(node.findtext(tag)) for tag in ('FrameWidth', 'FrameHeight'))
    durations = [int(n.text) for n in node.findall('Durations/Duration')]
    return folder / f'{action}-Anim.png', w, h, durations

def selected_frames(number, key, count):
    if key == 'swim':
        if number == 270:
            return [0, 2]
        if number == 86:
            return [0]
        if number == 186:
            return [1, 2, 3]
        if number == 118:
            return [0, 1, 2, 3]
    if key == 'fly':
        if number == 16:
            return [0, 1]
        if number == 314:
            return list(range(2, 12))
        if number == 334:
            return [0, 1, 2, 3]
    return list(range(count))

def repack(path, w, h, durations, number, key):
    sheet = Image.open(path).convert('RGBA')
    assert sheet.width % w == sheet.height % h == 0
    assert sheet.width // w == len(durations) and sheet.height // h in (1, 8), path
    dirs = sheet.height // h
    frames = selected_frames(number, key, len(durations))
    cells, bounds = [], []
    for row in range(dirs):
        source = row
        if key == 'swim' and dirs == 8:
            if number in FLIPPED:
                source = {2: 6, 6: 2}.get(row, row)
            if number == 120:
                source = {2: 1, 6: 7}.get(row, row)
        for i in frames:
            cell = sheet.crop((i*w, source*h, (i+1)*w, (source+1)*h))
            cells.append(cell)
            bounds.append(cell.getbbox())
    visible = [b for b in bounds if b]
    x0 = min(w // 2, *(b[0] for b in visible))
    x1 = max(w // 2 + 1, *(b[2] for b in visible))
    y0 = min(b[1] for b in visible)
    y1 = max(b[3] for b in visible)
    cw, ch = x1 - x0, y1 - y0
    out = Image.new('RGBA', (cw * len(frames), ch * dirs))
    feet = []
    for i, (cell, box) in enumerate(zip(cells, bounds)):
        out.paste(cell.crop((x0, y0, x1, y1)), (i % len(frames)*cw, i // len(frames)*ch))
        feet.append(box[3] - y0 - 1 if box else ch - 1)
    if key in ('swim', 'fly'):
        # Shared anchor prevents bobbing from transparent bounds changing per frame.
        feet = [ch - 1] * len(feet)
    info = dict(w=cw, h=ch, frames=len(frames), dirs=dirs, anchorX=w//2-x0,
                anchorY=ch-1, feet=feet, durations=[durations[i] for i in frames])
    if key == 'swim':
        ratio = {270: .31, 79: .31, 134: .31, 271: .34, 272: .31, 341: .28, 186: .32, 226: .30}
        cut = round(ch * ratio.get(number, .35 if number in SHALLOW | LARGE else .24))
        info['surfaceCut'] = min(ch - 1, max(2, cut))
    return out, info, frames

def install(source):
    pack = json.loads((TARGET / 'pack.json').read_text())
    path = ROOT / 'public/art/species.json'
    roster = [s for s in json.loads(path.read_text()) if str(s['id']) not in SOURCE]
    names = {}
    for line in (source / 'credit_names.txt').read_text().splitlines()[1:]:
        parts = line.split('\t')
        if len(parts) >= 2:
            names[parts[1]] = parts[0]
    provenance = []
    for key, spec in SOURCE.items():
        number, group = int(key), spec['group']
        poses = {'walk': 'Walk', 'idle': 'Idle', 'sleep': 'Sleep'}
        if group in (3, 4):
            poses['swim'] = spec['pose']
        if group >= 5:
            poses['fly'] = spec['pose']
        if number == 35:
            poses['dance'] = spec['pose']
        entry = {}
        for shiny in (False, True):
            rel = f'sprite/{number:04d}' + ('/0000/0001' if shiny else '')
            folder = source / rel
            for key, action in poses.items():
                source_png, w, h, durations = read_action(folder, action)
                filename = ('shiny' if key == 'walk' else 'shiny' + key.capitalize()) if shiny else key
                file = f'{number}-{filename}.png'
                out, info, frames = repack(source_png, w, h, durations, number, key)
                out.save(TARGET / file, optimize=True)
                entry[filename] = dict(info, file='local-assets/residents/' + file)
                resolved = source_png.stem.removesuffix('-Anim')
                credits = []
                for line in (folder / 'credits.txt').read_text().splitlines():
                    parts = line.split('\t')
                    if len(parts) >= 5 and (resolved in parts[4].split(',') or not parts[4]):
                        credits.append(dict(author=names.get(parts[1], parts[1]), record=parts[3], actions=parts[4]))
                if not credits:
                    raise ValueError(f'No action credit for {rel}/{resolved}')
                provenance.append(dict(species=number, name=spec['name'], key=filename,
                    source=BASE+rel+'/'+source_png.name, sha256=hashlib.sha256(source_png.read_bytes()).hexdigest(),
                    credits=credits, sourceFrames=frames, sourceCredits=BASE+rel+'/credits.txt',
                    modification='Transparent margins trimmed, selected frames and profile rows repacked without resizing or recoloring.'))
        art = str(number)
        pack[art] = entry
        walking = group in (1, 2, 3)
        abilities = (['walk'] if walking else []) + (['swim', 'surface'] if group in (3, 4) else [])
        if group >= 5:
            abilities.append('fly')
        if number in (16, 333, 396, 198):
            abilities.append('perch')
        if number in SHALLOW:
            abilities.append('wade')
        primary = ['meadow', 'grove', 'shore', 'pond', 'sky', 'special'][group-1]
        habitats = {1:['meadow', 'grove'], 2:['grove'], 3:['pond', 'shore'], 4:['pond'], 5:['sky'], 6:['sky']}[group]
        visual = entry.get('swim', entry.get('fly', entry['walk']))
        size = min(80, visual['h'])
        speed = 5.3 if group == 4 else 6.3
        if number in (79, 86, 270, 287, 131, 226):
            speed *= .72
        special = 'linger' if group in (3, 4) else 'forage' if number in (263, 417, 446, 650, 827) else 'greet'
        roster.append(dict(id=number, name=spec['name'], heightDm=spec['dm'], habitats=habitats,
            rarity=spec['tier'], size=size, speed=speed, period=spec['period'], weather=spec['weather'],
            social=.45, special=special, abilities=abilities, visit=[8, 12] if group == 6 else [105, 240], cooldown=150, art=art,
            primary=primary, source='collab-cozy',
            **({'flightMargin':max(max(f['anchorX'], f['w']-f['anchorX']) for f in (entry['fly'], entry['shinyFly']))+3} if group >= 5 else {}), **({'appearance':'extraordinary'} if group == 6 else {})))
    assert len({s['id'] for s in roster}) == len(roster) == 150
    path.write_text(json.dumps(roster, indent=2, ensure_ascii=False)+'\n')
    (TARGET/'pack.json').write_text(json.dumps(pack, indent=2)+'\n')
    (DOCS/'cozy-sprites.json').write_text(json.dumps({'revision':REVISION, 'sheets':provenance}, indent=2, ensure_ascii=False)+'\n')
    title = '\n## Cozy Clearing expansion\n'
    section = title + '\nPinned SpriteCollab sheets. Original author records and license labels are preserved.\n\n| Species | Sheet | Authors and records |\n| --- | --- | --- |\n'
    for row in provenance:
        credit = ', '.join(f"{r['author']} ({r['record']})" for r in row['credits'])
        section += f"| {row['name']} | [{row['key']}]({row['source']}) | {credit} |\n"
    for file in [TARGET/'CREDITS.md', DOCS/'CREDITS-SpriteCollab.md']:
        file.write_text(file.read_text().split(title)[0].rstrip()+'\n'+section)
    print(f'Imported {len(provenance)} sheets. Roster: {len(roster)}.')

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source', type=Path)
    install(parser.parse_args().source)
