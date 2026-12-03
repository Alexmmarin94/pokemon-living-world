"""Build the English pose gallery and GIF clips from the browser captures."""
import argparse
import json
from pathlib import Path
import shutil
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'docs/captures/cozy'
SCENERY = ('day', 'dusk', 'night', 'rain', 'spring', 'autumn', 'winter')
POSE_KEYS = {'shore':'swim', 'pond':'swim', 'sky':'fly', 'special':'fly'}

def poses():
    pack = json.loads((ROOT / 'public/local-assets/residents/pack.json').read_text())
    roster = json.loads((ROOT / 'public/art/species.json').read_text())
    for category in ('meadow', 'grove', 'shore', 'pond', 'sky', 'special'):
        entries = [s for s in roster if s.get('primary') == category and s.get('source') == 'collab-cozy']
        rows = (len(entries) + 4) // 5
        grid = Image.new('RGB', (1000, rows * 264), '#d9dfcf')
        draw = ImageDraw.Draw(grid)
        for i, s in enumerate(entries):
            column, row = i % 5, i // 5
            x, y = 200 * column, 264 * row
            draw.rectangle((x+3, y+3, x+196, y+261), fill='#e9e9d8')
            draw.text((x+10, y+7), f"{s['id']:04d} {s['name']}", fill='#334b45')
            key = POSE_KEYS.get(category, 'idle')
            for variant, name in enumerate((key, 'shiny' + key.capitalize())):
                info = pack[s['art']][name]
                w, h = info['w'], info['h']
                sheet = Image.open(ROOT / 'public' / info['file']).convert('RGBA')
                profile = 2 if key in ('swim', 'fly') and info['dirs'] == 8 else 0
                tile = sheet.crop((0, h * profile, w, h * (profile+1)))
                pixels = tile.resize((2*w, 2*h), Image.Resampling.NEAREST)
                base_y = y + 22 + variant * 116
                grid.paste(pixels, (x + (200 - 2*w)//2, base_y + (106 - 2*h)//2), pixels)
                draw.text((x + 10, base_y + 101), 'Normal' if variant == 0 else 'Shiny', fill='#405b55')
        grid.save(OUT / ('poses-' + category + '.png'), optimize=True)

def clip(files, target):
    frames = []
    for file in files:
        img = Image.open(file).convert('RGB').resize((512, 300), Image.Resampling.NEAREST)
        frames.append(img.quantize(colors=256, dither=Image.Dither.NONE))
    frames[0].save(target, save_all=True, append_images=frames[1:], duration=500,
                   loop=0, optimize=True)

def install(before, after):
    OUT.mkdir(parents=True, exist_ok=True)
    for name in SCENERY:
        shutil.copyfile(before / f'{name}.png', OUT / f'before-{name}.png')
        shutil.copyfile(after / f'{name}.png', OUT / f'{name}.png')
    for file in after.glob('C-*.png'):
        shutil.copyfile(file, OUT / file.name)
    for id in (144, 145, 146):
        for direction in ('east', 'west'):
            name = f'bird-{id}-{direction}'
            clip(sorted(after.glob(name + '-0-*.png'))[2:25], OUT / (name + '.gif'))
            shutil.copyfile(after / f'{name}-1-00.png', OUT / f'{name}-shiny.png')
    for name in ('C-P01','C-P02','C-P06','C-E02','C-E06','lotad','altaria','gift','entei-trail'):
        files = sorted(after.glob(f'clip-{name}-*.png'))
        clip(files, OUT / (name + '.gif'))
        shutil.copyfile(files[len(files)//2], OUT / (name + '.png'))
    before_rows = json.loads((before/'measurements.json').read_text())
    after_rows = json.loads((after/'measurements.json').read_text())
    assert [(r['name'], r['residents']) for r in before_rows] == [(r['name'], r['residents']) for r in after_rows]
    (OUT / 'measurements.json').write_text(json.dumps({'v1.3.0':before_rows, 'v1.4.0':after_rows}, indent=2)+'\n')
    poses()

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('before', type=Path)
    parser.add_argument('after', type=Path)
    args = parser.parse_args()
    install(args.before, args.after)
