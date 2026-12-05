"""Write the foremost opaque scenery depth at each logical pixel for the audit."""
from pathlib import Path
import json
import struct
import sys
from PIL import Image

root = Path(sys.argv[1]) / 'dist' / 'art'
data = json.loads((root / 'map.json').read_text())
atlas = Image.open(root / 'scenery.png').convert('RGBA')
width, height = data['width'], data['height']
depth = [0] * (width * height)
for prop in data['props']:
    tile = data['atlas'].get(prop.get('visual', prop['k']), {})
    for key in ('base', 'crown'):
        if key not in tile:
            continue
        sx, sy, w, h = tile[key]
        left, top = int(prop['x'] - w / 2 + .5), prop['y'] - h + 1
        alpha = atlas.crop((sx, sy, sx + w, sy + h)).getchannel('A')
        for y in range(max(0, -top), min(h, height - top)):
            for x in range(max(0, -left), min(w, width - left)):
                if alpha.getpixel((x, y)) >= 160:
                    i = (top + y) * width + left + x
                    depth[i] = max(depth[i], prop['y'])
sys.stdout.buffer.write(struct.pack('<' + str(len(depth)) + 'H', *depth))
