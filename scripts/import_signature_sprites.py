"""Repack the selected identity clips from a local pinned SpriteCollab checkout."""
import argparse
import hashlib
import json
from pathlib import Path
from PIL import Image
from import_cozy_sprites import read_action, TARGET, DOCS, BASE

CLIPS = {
    7: {'Withdraw': None}, 25: {'Eat': None}, 37: {'RearUp': None},
    39: {'DeepBreath': None}, 54: {'Pose': None}, 133: {'TailWhip': None},
    161: {'RearUp': None}, 172: {'Appeal': None}, 186: {'RearUp': None},
    197: {'Emit': None}, 255: {'Shake': None}, 272: {'Emit': None},
    273: {'Withdraw': None}, 311: {'Pose': None}, 312: {'Pose': None},
    333: {'DeepBreath': None}, 363: {'RearUp': None},
    393: {'Trip': None, 'Wake': None, 'Pose': None}, 406: {'Pose': None},
    501: {'Pose': None}, 590: {'Shake': [0, 3, 5, 6]},
    653: {'Eat': None}, 722: {'Shake': None},
    831: {'Tumble': None}, 840: {'Special0': [0], 'RearUp': None},
}
for number in [4, 25, 37, 133, 155, 179, 255, 390, 393, 403, 427, 653, 744]:
    CLIPS.setdefault(number, {})['Sit'] = None
LATERAL = {(133, 'TailWhip'), (831, 'Tumble')}

def sheet_info(source_png, w, h, durations, indices):
    sheet = Image.open(source_png).convert('RGBA')
    assert sheet.width == w * len(durations) and sheet.height in (h, h * 8), source_png
    frames = list(range(len(durations))) if indices is None else indices
    dirs = sheet.height // h
    cells = [sheet.crop((i*w, d*h, (i+1)*w, (d+1)*h)) for d in range(dirs) for i in frames]
    boxes = [cell.getbbox() for cell in cells]
    assert all(boxes), source_png
    l = min(w//2, *(b[0] for b in boxes)); r = max(w//2+1, *(b[2] for b in boxes))
    t = min(b[1] for b in boxes); b = max(box[3] for box in boxes)
    width, height = r-l, b-t
    output = Image.new('RGBA', (width * len(frames), height * dirs))
    for j, cell in enumerate(cells):
        output.paste(cell.crop((l,t,r,b)), (width * (j % len(frames)), height * (j // len(frames))))
    return output, dict(w=width, h=height, dirs=dirs, frames=len(frames),
        anchorX=w//2-l, anchorY=height-1, durations=[durations[i] for i in frames]), frames

def install(source):
    names = {}
    for line in (source / 'credit_names.txt').read_text().splitlines()[1:]:
        parts = line.split('\t')
        if len(parts) >= 2: names[parts[1]] = parts[0]
    ledger, manifest = [], {}
    for number, actions in CLIPS.items():
        clips = manifest.setdefault(str(number), {})
        for key, chosen in actions.items():
            variants = []
            for palette in ('normal', 'shiny'):
                rel = f'sprite/{number:04d}' + ('/0000/0001' if palette == 'shiny' else '')
                folder = source / rel
                file, w, h, durations = read_action(folder, key)
                image, info, frames = sheet_info(file, w, h, durations, chosen)
                target = f'{number}-signature-{key.lower()}-{palette}.png'
                image.save(TARGET / target, optimize=True)
                variants.append(dict(info, file='local-assets/residents/'+target))
                resolved = file.stem.removesuffix('-Anim')
                credits = []
                for line in (folder / 'credits.txt').read_text().splitlines():
                    parts = line.split('\t')
                    if len(parts) >= 5 and (resolved in parts[4].split(',') or not parts[4]):
                        credits.append(dict(author=names.get(parts[1],parts[1]), record=parts[3], actions=parts[4]))
                assert credits, f'Missing credits for {rel}/{resolved}'
                ledger.append(dict(id=number, clip=key, palette=palette,
                    source=BASE+rel+'/'+file.name, creditsSource=BASE+rel+'/credits.txt',
                    sha256=hashlib.sha256(file.read_bytes()).hexdigest(), frames=frames,
                    credits=credits, changes='Transparent margins trimmed. Pixels and original frame offsets preserved.'))
            dirs = [4] if key == 'Sit' else [2,6] if (number,key) in LATERAL else list(range(8))
            clips[key] = dict(normal=variants[0], shiny=variants[1], directions=dirs)
    (TARGET/'gestures.json').write_text(json.dumps(manifest, separators=(',',':'))+'\n')
    (DOCS/'signature-sprites.json').write_text(json.dumps(ledger, indent=2, ensure_ascii=False)+'\n')
    title = '\n## Signature gesture sheets\n'
    section = title + '\nPinned SpriteCollab sources. See the per-variant credits below.\n\n| Pokédex ID | Sheet | Authors and records |\n| --- | --- | --- |\n'
    for row in ledger:
        credit = ', '.join(f"{r['author']} ({r['record']})" for r in row['credits'])
        section += f"| {row['id']:04d} | [{row['clip']} ({row['palette']})]({row['source']}) | {credit} |\n"
    for file in [TARGET/'CREDITS.md', DOCS/'CREDITS-SpriteCollab.md']:
        file.write_text(file.read_text().split(title)[0].rstrip()+'\n'+section)
    print(f'Imported {len(ledger)} optional sheets.')

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source', type=Path)
    install(parser.parse_args().source)
