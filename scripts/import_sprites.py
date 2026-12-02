"""Import local PMD animation folders into both source and installed static assets."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import struct
import tempfile
import xml.etree.ElementTree as ET
import zlib
import fcntl

from pixels import Bitmap
ROOT = Path(__file__).resolve().parents[1]
ACTIONS = {"walk": "Walk", "idle": "Idle", "sleep": "Sleep"}


def read_png(path):
    raw = path.read_bytes()
    if raw[:8] != b"\x89PNG\r\n\x1a\n":
        raise ValueError(f"{path.name}: invalid PNG signature")
    chunks, offset = {}, 8
    while offset + 12 <= len(raw):
        n = struct.unpack_from(">I", raw, offset)[0]
        key = raw[offset+4:offset+8]
        body = raw[offset+8:offset+8+n]
        chunks.setdefault(key, bytearray()).extend(body)
        offset += n+12
    w,h,bits,kind,_,_,interlace = struct.unpack(">IIBBBBB", chunks[b'IHDR'])
    channels = {0:1,2:3,3:1,4:2,6:4}.get(kind)
    if interlace or not channels or not (bits==8 or kind==3 and bits in (1,2,4)) or w*h>16000000:
        raise ValueError(f"{path.name}: use an 8-bit noninterlaced PNG or an indexed PNG")
    stride = (w*channels*bits+7)//8
    bpp = max(1,(channels*bits+7)//8)
    data = zlib.decompress(chunks[b'IDAT'])
    if len(data)!=(stride+1)*h:
        raise ValueError(f"{path.name}: unexpected pixel data size")
    palette = chunks.get(b'PLTE',bytearray())
    alpha = chunks.get(b'tRNS',bytearray())
    transparent = tuple(struct.unpack(">" + "H"*(len(alpha)//2), alpha)) if kind in (0,2) and alpha else None
    image = Bitmap(w,h)
    old = bytearray(stride)
    for y in range(h):
        start = y*(stride+1)
        mode = data[start]
        row = bytearray(data[start+1:start+1+stride])
        for i in range(stride):
            a = row[i-bpp] if i>=bpp else 0
            b = old[i]
            c = old[i-bpp] if i>=bpp else 0
            if mode==1: pred=a
            elif mode==2: pred=b
            elif mode==3: pred=(a+b)//2
            elif mode==4:
                p=a+b-c
                diffs=[abs(p-a),abs(p-b),abs(p-c)]
                pred=(a,b,c)[diffs.index(min(diffs))]
            elif mode==0: pred=0
            else: raise ValueError("Invalid PNG filter")
            row[i]=(row[i]+pred)&255
        for x in range(w):
            if kind==3:
                bit=x*bits
                idx=(row[bit//8]>>(8-bits-bit%8))&((1<<bits)-1)
                rgba=bytes(palette[idx*3:idx*3+3])+bytes([alpha[idx] if idx<len(alpha) else 255])
            else:
                vals=list(row[x*channels:(x+1)*channels])
                if kind==6: rgba=bytes(vals)
                elif kind==4: rgba=bytes([vals[0]]*3+[vals[1]])
                elif kind==2: rgba=bytes(vals+[0 if tuple(vals)==transparent else 255])
                else: rgba=bytes([vals[0]]*3+[0 if tuple(vals)==transparent else 255])
            loc=(y*w+x)*4
            image.data[loc:loc+4]=rgba
        old=row
    return image


def foot_rows(sheet,w,h):
    anchors=[]
    for row in range(sheet.h//h):
        for frame in range(sheet.w//w):
            for y in reversed(range(h)):
                start=((row*h+y)*sheet.w+frame*w)*4+3
                if any(a>16 for a in sheet.data[start:start+w*4:4]):
                    anchors.append(y)
                    break
            else:
                anchors.append(h-1)
    return anchors


def trim(sheet,w,h):
    if w<1 or h<1 or sheet.w%w or sheet.h%h:
        raise ValueError("Animation grid dimensions do not match the PNG")
    frames,dirs=sheet.w//w,sheet.h//h
    if dirs not in (1,8) or frames>64: raise ValueError("Expected one or eight direction rows")
    xs,ys=set(),set()
    for y in range(sheet.h):
        for x in range(sheet.w):
            if sheet.data[(y*sheet.w+x)*4+3]>16:
                xs.add(x%w);ys.add(y%h)
    if not xs: raise ValueError("The sheet is transparent")
    left,top=min(xs),min(ys)
    cw,ch=max(xs)-left+1,max(ys)-top+1
    if max(cw,ch)>256: raise ValueError("A frame exceeds the 256-pixel limit")
    out=Bitmap(cw*frames,ch*dirs)
    for j in range(dirs):
        for f in range(frames):
            for y in range(ch):
                a=((j*h+top+y)*sheet.w+f*w+left)*4
                b=((j*ch+y)*out.w+f*cw)*4
                out.data[b:b+cw*4]=sheet.data[a:a+cw*4]
    return out,dict(w=cw,h=ch,frames=frames,dirs=dirs,anchorX=w//2-left,anchorY=ch-1,feet=foot_rows(out,cw,ch))


def collect(folder,shiny=False):
    tree=ET.parse(folder/'AnimData.xml')
    anims={a.findtext('Name'):a for a in tree.findall('.//Anim')}
    result={}
    for key,name in ({'shiny':'Walk'} if shiny else ACTIONS).items():
        node=anims.get(name)
        if node is None:continue
        if node.find('CopyOf') is not None:
            name=node.findtext('CopyOf')
            node=anims.get(name)
        if node is None or node.find('FrameWidth') is None:continue
        file=folder/(name+'-Anim.png')
        if not file.exists():continue
        img=read_png(file)
        out,detail=trim(img,int(node.findtext('FrameWidth')),int(node.findtext('FrameHeight')))
        durations=[int(d.text) for d in node.findall('Durations/Duration')]
        if len(durations)!=detail['frames'] or any(d<=0 for d in durations):
            raise ValueError(f"{file.name}: invalid frame durations")
        detail['durations']=durations
        result[key]=(out,detail)
    if ('shiny' if shiny else 'walk') not in result:raise ValueError("A Walk animation is required")
    return result


def write(folder,content):
    folder.parent.mkdir(parents=True,exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=folder.parent,delete=False) as tmp:
        tmp.write(content)
        filename=tmp.name
    os.replace(filename,folder)


def install(root,species_id,source,shiny=None,credit=""):
    species=json.loads((root/'public/art/species.json').read_text())
    if not any(s['id']==species_id for s in species):raise ValueError("Unknown ID in art/species.json")
    sheets=collect(source)
    if shiny:sheets.update(collect(shiny,True))
    dests=[root/'public/local-assets']
    if (root/'dist/index.html').is_file():dests.append(root/'dist/local-assets')
    sources=[source]+([shiny] if shiny else [])
    notice=credit.strip()
    for src in sources:
        if (src/'credits.txt').is_file():notice+='\n'+(src/'credits.txt').read_text()
    with tempfile.TemporaryDirectory() as temp:
        manifest={}
        for key,(img,detail) in sheets.items():
            png=Path(temp)/(key+'.png');img.save(png);body=png.read_bytes()
            digest=hashlib.sha256(body).hexdigest()[:12]
            rel=Path('custom')/str(species_id)/(key+'-'+digest+'.png')
            for dest in dests:write(dest/rel,body)
            manifest[key]={**detail,'file':'local-assets/'+rel.as_posix()}
    with (dests[0]/'.import.lock').open('a') as lock:
        fcntl.flock(lock,fcntl.LOCK_EX)
        for dest in dests:
            dest.mkdir(exist_ok=True,parents=True)
            file=dest/'overrides.json'
            data=json.loads(file.read_text()) if file.exists() else {}
            data[str(species_id)]=manifest
            if notice.strip():write(dest/'custom'/str(species_id)/'CREDITS.txt',(notice.strip()+'\n').encode())
            write(file,(json.dumps(data,indent=2)+'\n').encode())
    return manifest


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('id',type=int)
    parser.add_argument('folder',type=Path)
    parser.add_argument('--shiny',type=Path)
    parser.add_argument('--credit',default='')
    args=parser.parse_args()
    try:
        result=install(ROOT,args.id,args.folder,args.shiny,args.credit)
    except (OSError,ValueError,KeyError,ET.ParseError,zlib.error) as error:
        parser.exit(1,'Import failed: '+str(error)+'\n')
    print('Imported local animations: '+', '.join(result)+'. Reload the world.')
