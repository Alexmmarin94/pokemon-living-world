"""Import the reviewed expansion from an already downloaded SpriteCollab revision.

Usage: python3 scripts/import_expansion_sprites.py /path/to/SpriteCollab
This tool never downloads assets. Inspect docs/third-party/expansion-sprites.json and credits before publishing.
"""
import argparse
import hashlib
import json
from pathlib import Path
import xml.etree.ElementTree as ET
from import_sprites import read_png, trim
ROOT=Path(__file__).resolve().parents[1]
REVISION='ab98894edd19bd1a818308467807445d8554a5bf'
NAMES={130:'Gyarados',243:'Raikou',244:'Entei',245:'Suicune',509:'Purrloin',590:'Foongus',692:'Clauncher',714:'Noibat',151:'Mew'}

def install(source):
    target=ROOT/'public/local-assets/residents'
    pack=json.loads((target/'pack.json').read_text())
    authors={row.split('\t')[1]:row.split('\t')[0] for row in (source/'credit_names.txt').read_text().splitlines()[1:] if len(row.split('\t'))>=2}
    records=[]
    for number,name in NAMES.items():
        entry=pack.setdefault(str(number),{})
        for shiny in ([False,True] if number in (130,243,244,245) else [True]):
            rel=f'sprite/{number:04d}'+('/0000/0001' if shiny else '')
            folder=source/rel
            nodes={a.findtext('Name'):a for a in ET.parse(folder/'AnimData.xml').findall('.//Anim')}
            actions={'Walk':'shiny' if shiny else 'walk','Idle':'shinyIdle' if shiny else 'idle','Sleep':'shinySleep' if shiny else 'sleep'}
            if number==130:actions['RearUp']='shinyRearUp' if shiny else 'rearUp'
            if number in (151,714):actions['Float' if 'Float' in nodes else 'Hover']='shinyFly' if shiny else 'fly'
            for action,key in actions.items():
                node=nodes.get(action)
                if node is None:continue
                resolved=node.findtext('CopyOf') or action
                node=nodes[resolved]
                file=folder/(resolved+'-Anim.png')
                if not file.exists():continue
                bitmap,detail=trim(read_png(file),int(node.findtext('FrameWidth')),int(node.findtext('FrameHeight')))
                detail['durations']=[int(d.text) for d in node.findall('Durations/Duration')]
                assert len(detail['durations'])==detail['frames']
                output=f'{number}-{key}.png';bitmap.save(target/output)
                entry[key]={**detail,'file':'local-assets/residents/'+output}
                credits=[]
                for line in (folder/'credits.txt').read_text().splitlines():
                    parts=line.split('\t')
                    if len(parts)<5:continue
                    if resolved in parts[4].split(',') or not parts[4]:
                        credits.append({'author':authors.get(parts[1],parts[1]),'record':parts[3],'actions':parts[4]})
                records.append({'species':number,'name':name,'key':key,'source':f'https://github.com/PMDCollab/SpriteCollab/blob/{REVISION}/{rel}/{resolved}-Anim.png','sha256':hashlib.sha256(file.read_bytes()).hexdigest(),'credits':credits,'modification':'Transparent margins trimmed; pixels and colors preserved.'})
    (target/'pack.json').write_text(json.dumps(pack,indent=2)+'\n')
    provenance=ROOT/'docs/third-party/expansion-sprites.json'
    provenance.write_text(json.dumps({'revision':REVISION,'sheets':records},indent=2)+'\n')
    text='\n## Additional poses, complete shiny coverage, and special visitors\n\nThese sheets use the same pinned SpriteCollab revision and submission/use policy.\nOnly transparent margins were trimmed. Original pixels and palettes are preserved.\nOriginal author records, including `Unspecified`, are retained; they are not MIT\nlicenses. Contributor permissions do not relicense Pokémon or Chunsoft artwork.\n\n| Species | Pose | Authors and source record | Source |\n| --- | --- | --- | --- |\n'
    for rec in records:
        credit='; '.join(c['author']+' ('+c['record']+')' for c in rec['credits']) or 'See source credits.txt'
        text+=f"| {rec['name']} | {rec['key']} | {credit} | [Sheet]({rec['source']}) |\n"
    for p in [target/'CREDITS.md',ROOT/'docs/third-party/CREDITS-SpriteCollab.md']:
        old=p.read_text().split('\n## Additional poses, complete shiny coverage, and special visitors')[0]
        old=old.replace('Mew appears only in pink.','Mew now includes its genuine blue shiny variant.')
        p.write_text(old+text)
if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('source',type=Path)
    install(parser.parse_args().source)
