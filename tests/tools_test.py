"""Integration checks for static HTTP responses, private imports and the login template."""
import io
import json
from pathlib import Path
import plistlib
import subprocess
import sys
import tempfile
import unittest

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'scripts'))
import serve
import import_sprites
from pixels import Bitmap


class Request:
    def __init__(self,path):
        self.body=io.BytesIO(f"GET {path} HTTP/1.0\r\nHost: 127.0.0.1\r\n\r\n".encode())
        self.response=bytearray()
    def makefile(self,*args):return self.body
    def sendall(self,part):self.response+=part


class ToolTests(unittest.TestCase):
    def test_upright_swim_sheet(self):
        base = ROOT / "dist"
        pack = json.loads((base / "local-assets/residents/pack.json").read_text())["129"]
        for key in ["swim", "shinySwim"]:
            f = pack[key]
            image = import_sprites.read_png(base / f["file"])
            w, h = f["w"], f["h"]
            def pixels(row, frame, y):
                start = ((row*h+y)*image.w + frame*w)*4
                return [tuple(image.data[k:k+4]) for k in range(start,start+w*4,4)]
            tails = set()
            for frame in range(f["frames"]):
                for y in range(h):
                    left = pixels(6, frame, y)
                    self.assertEqual(left, pixels(2, frame, y)[::-1])
                    self.assertEqual(left[:18],pixels(6, 0, y)[:18])
                self.assertGreater(pixels(6,frame,3)[14][3],0)
                tails.add(tuple(tuple(pixels(6, frame, y)[20:]) for y in range(h)))
            self.assertGreaterEqual(len(tails), 3)

    def test_static_http(self):
        for path,ctype in [('/?wallpaper=1','text/html'),('/modules/main.js','javascript'),('/art/ground.png','image/png'),('/local-assets/residents/pack.json','application/json')]:
            req=Request(path)
            serve.Handler(req,('127.0.0.1',1),object(),directory=str(ROOT/'dist'))
            header,body=bytes(req.response).split(b'\r\n\r\n',1)
            self.assertIn(b'200 OK',header);self.assertIn(ctype.encode(),header);self.assertIn(b'no-cache',header);self.assertTrue(body)

    def test_import_private_sheet_and_shiny(self):
        with tempfile.TemporaryDirectory() as tmp:
            root=Path(tmp);(root/'public/art').mkdir(parents=True);(root/'public/local-assets').mkdir();(root/'dist').mkdir()
            (root/'dist/index.html').write_text('test');(root/'public/art/species.json').write_text('[{"id":25}]')
            src=root/'raw';src.mkdir()
            (src/'AnimData.xml').write_text('<AnimData><Anims><Anim><Name>Walk</Name><FrameWidth>8</FrameWidth><FrameHeight>8</FrameHeight><Durations><Duration>5</Duration><Duration>5</Duration></Durations></Anim></Anims></AnimData>')
            (src/'credits.txt').write_text('Test artist')
            im=Bitmap(16,64)
            for x in (0,8):
                for y in range(0,64,8):im.rect(x+1,y+2,4,5,'abcdef')
            im.save(src/'Walk-Anim.png')
            manifest=import_sprites.install(root,25,src,src)
            self.assertEqual({'walk','shiny'},set(manifest))
            f=manifest['walk'];self.assertEqual((f['frames'],f['dirs'],f['w'],f['h']),(2,8,4,5))
            for parent in ['dist','public']:
                self.assertEqual(json.loads((root/parent/'local-assets/overrides.json').read_text())['25'],manifest)
                self.assertTrue((root/parent/f['file']).exists())
                self.assertIn('Test artist',(root/parent/'local-assets/custom/25/CREDITS.txt').read_text())
            before=(root/'public/local-assets/overrides.json').read_text()
            (src/'Walk-Anim.png').write_bytes(b'bad')
            with self.assertRaises(ValueError):import_sprites.install(root,25,src)
            self.assertEqual(before,(root/'public/local-assets/overrides.json').read_text())

    def test_launch_agent_generator_only_prints(self):
        data=plistlib.loads(subprocess.check_output([sys.executable,str(ROOT/'scripts/login_plist.py')]))
        self.assertEqual(data['ProgramArguments'],[sys.executable,str(ROOT/'scripts/serve.py')]);self.assertTrue(data['RunAtLoad'])
        self.assertEqual(data['WorkingDirectory'],str(ROOT))


if __name__=='__main__':unittest.main()
