"""Author a small GBA-style route. All coordinates and tiles are in logical pixels."""
import json
import math
from pathlib import Path
from pixels import Bitmap

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public/art"
W, H, CELL = 512, 300, 8
GRASS, MINT, LIGHT, SHADOW = "8bb997","74a785","aec6a2","58906e"
SAND, WARM, PALE = "d9c99a","c5b581","e9dcb6"
CLAY = ["523948","69455a","895b55","a37168","c29281","deb4a4","f0cfb8"]
LEAF = dict(K="304c43",d="405d4b",b="557c57",g="78985d",l="a2b579",h="bdc390",
            o="413931",s="705557",a="a4625a")
ground = Bitmap(W,H,GRASS)
mask = [bytearray(b"g"*W) for _ in range(H)]
props, flowers, frames, berries = [], [], {}, []

def chart(rows, colors, mirror=False):
    width = max(map(len, rows))
    bmp = Bitmap((2 if mirror else 1)*width, len(rows))
    for y,row in enumerate(rows):
        for x,symbol in enumerate(row.rjust(width,'.') if mirror else row):
            if symbol!='.':
                bmp.pixel(x,y,colors[symbol])
                if mirror: bmp.pixel(bmp.w-1-x,y,colors[symbol])
    return bmp

def frame(k,b,crown=None):
    frames[k]=(b,crown)

def block(x,y,w,h,letter="#"):
    for j in range(max(0,y),min(H,y+h)):
        for i in range(max(0,x),min(W,x+w)):
            mask[j][i]=ord(letter)

def place(k,x,y):
    props.append(dict(x=x,y=y,k=k))

# A 16-pixel repeat, with open negative space around the small motifs.
g=Bitmap(16,16,GRASS)
for x,y in [(4,2),(6,4),(13,9),(10,13),(3,11),(0,15)]:g.pixel(x,y,MINT)
g.rect(11,3,2,2,LIGHT);g.rect(3,10,1,2,LIGHT);g.pixel(7,15,LIGHT)
for y in range(0,H,16):
    for x in range(0,W,16):
        ground.blit(g,x,y)

# A compact path with orthogonal bends and gently dithered borders.
way=[(208,-16,240,96),(160,64,224,96),(160,80,192,208),(112,176,176,208),
     (112,192,144,320),(184,136,295,158)]
def sand(x,y):
    return any(x1<=x<x2 and y1<=y<y2 for x1,y1,x2,y2 in way)

def shore(x,y):
    parts=[(352,-16,384,91),(320,80,448,208),(288,96,464,192),
           (448,112,480,176),(384,199,416,320)]
    return any(x1<=x<x2 and y1<=y<y2 for x1,y1,x2,y2 in parts)

def beveled(x,y,contains,radius):
    if not contains(x,y):return False
    return (contains(x-radius,y) and contains(x+radius,y) or
            contains(x,y-radius) and contains(x,y+radius) or
            contains(x-2,y) and contains(x+2,y) and contains(x,y-2) and contains(x,y+2))

pool={(x,y) for x in range(280,488) for y in range(-10,H+10) if beveled(x,y,shore,4)}
trail={(x,y) for x in range(103,300) for y in range(-3,H+4) if beveled(x,y,sand,5)}
for x,y in trail:
    if not 0<=y<H:continue
    d=next((k for k in range(1,5) if (x+k,y) not in trail or (x-k,y) not in trail or
            (x,y-k) not in trail or (x,y+k) not in trail),6)
    a,b=x%16,y%16
    col=SAND
    if (a,b) in [(1,12),(10,3),(12,4),(5,15)]:col=WARM
    if (a,b) in [(10,2),(11,3),(3,11),(4,10)]:col=PALE
    if d<4 and (x+y)%2==0:col=GRASS if d==1 else WARM
    if d==1 and (x+y)%2:col="b8b894"
    if d<3 and math.sin(x*.29)+math.sin(y*.30)>1.4:col=MINT if d==1 else WARM
    ground.pixel(x,y,col)
    mask[y][x]=ord("p")

# Shallow rims, earthen north-facing banks and a calmer blue center.
for y in range(H):
    for x in range(283,487):
        wet=(x,y) in pool
        if wet:
            mask[y][x]=ord("w")
            north=next((n for n in range(1,9) if (x,y-n) not in pool),20)
            edge=next((n for n in range(1,6) if (x-n,y) not in pool or (x+n,y) not in pool or (x,y+n) not in pool),20)
            if north<5:
                col=CLAY[1 if north==4 else 3+int((x+2*y)%5==2)]
            elif edge<=1:col="837176"
            elif edge==2 or north==5:col="9fbabb"
            elif edge<5 or north<=8:col="39529c" if north<9 else "527e9d"
            else:
                stripe=(x-y+round(1.3*math.sin(y*0.39)))%24
                crest=(x+2*y)%48<30
                col="709aa9" if crest and stripe==0 else "608caa" if stripe<2 else "547e9e"
            ground.pixel(x,y,col)
        elif any((x+dx,y+dy) in pool for dx,dy in [(1,0),(-1,0),(0,1),(0,-1)]):
            ground.pixel(x,y,"59734f" if (x+y)%4 else SHADOW)

# Rock shelves use small repeated segments with faceted faces.
def shelf(x,y,width):
    block(x,y,width,12)
    for dx in range(0,width,16):
        a=x+dx
        ground.rect(a,y+1,16,13,CLAY[1])
        for pts,col in [
            ([(0,1),(16,1),(15,8),(10,12),(2,10)],4),
            ([(1,3),(6,2),(7,5),(2,11),(0,10)],5),
            ([(4,11),(9,3),(10,9),(14,7),(10,13)],2),
            ([(11,3),(15,1),(16,5),(13,8)],5)]:
            ground.poly([(a+u,y+v) for u,v in pts],CLAY[col])
        ground.line(a,y,a+15,y,SHADOW)
        for i in [2,3,6,11,15]:ground.pixel(a+i,y+1,GRASS)
        ground.rect(a,y+14,16,2,MINT)
shelf(256,43,96)
shelf(384,43,128)
shelf(0,78,80)
shelf(80,54,64)
block(78,54,6,34)
ground.rect(78,55,5,32,CLAY[2]);ground.rect(78,56,2,30,CLAY[4])
ground.rect(352,43,32,19,"7699e6")
block(352,41,32,21)

# Conifers are split at the trunk so only the crown moves in the wind.
small=chart([
 "......dd","....ddgg","...dglll","..dglhlg",".dgglgbb",".dgllbdg",
 "dgllggdl","dbgdbdll","dbdddglh",".ddbgllg",".dbglggb","dbgbgdbd",
 "dgldddgg","dbggdbgl","dbdgdbgg",".dbbdgbd",".ddbdgdd","..ddddbd","....KKdd"
],LEAF,True)
large=chart([
 ".......bdd....dd","......dglbd.ddlg",".....dglhlddgllg",".....dglggbdllgg",
 "...dddggbdgbggbb","..dgllddbllgddbg",".dglllgglhlggdgg",
 ".dglggbbllggbdll","dbgbdgbbdggbdglh","dgddglggdddbgllg",
 "bdgglhlgdbggbgll","ddgllggbdglhggbg","dbgllgddglhlggbd",
 ".dbgdggbdgggbddb","dbddglggdbdddbgl","dggdglggddbbdgll",
 "dgldgbbdbgllgggb","dbgddbddgllgggbd","dgbdbgbdbgggbddg",
 ".dbdgldbdbbbdbgg",".ddggbbdddbddbgb","..ddgbdbggbddgbd",
 "...dbdbgbgbdbbbd","....ddbbdbddbbdb","......dddddgbddb",".........ddddddd"
],LEAF,True)
for key,leaves,ht in [("cedar",small,25),("tree",large,32)]:
    w=leaves.w
    base=Bitmap(w,ht);crown=Bitmap(w,ht)
    cx=w//2-1
    base.ellipse(cx,ht-5,w//2-1,4,SHADOW)
    base.ellipse(cx,ht-5,w//2-3,4,LEAF["d"])
    base.ellipse(cx,ht-5,4,3,LEAF["o"])
    base.rect(cx-2,ht-9,6,6,LEAF["s"])
    base.rect(cx-1,ht-8,2,4,LEAF["a"])
    crown.blit(leaves,0,0)
    frame(key,base,crown)
def tree(x,y,k="tree"):
    place(k,x,y)
    r=13 if k=="tree" else 7
    block(x-r,y-12,r*2,13)
for y,xs in [(11,[0,32,64,96,128,160,192,256,288,320,400,432,464,496]),
             (34,[0,32,64,96,128,160,272,304,336,400,432,464,496]),
             (58,[0,32,64,96]),(75,[16,48]),(108,[0,16,496]),
             (132,[0]),(156,[0]),(180,[0]),(204,[0]),
             (236,[0,32,496]),(260,[0,32,64,464,496]),
             (284,[0,32,64,272,304,336,464,496]),
             (308,[0,32,64,96,176,208,240,272,304,336,368,432,464,496]),
             (329,[160,192,224,256,288,320,352]),(126,[100]),(222,[245])]:
    for x in xs:tree(x,y)
for x,ys in [(16,[128,144,160,207]),(504,[129,145,161,177,193,209]),(88,[269,284]),(248,[68,84]),
             (280,[236]),(480,[83]),(40,[193]),(336,[247,264])]:
    for y in ys:tree(x,y,"cedar")

tuft=chart([".d....dd....d..","..b..dbg...db.d","..dbdbgd..bgdb.","dd.dbgg..bgdb..",
            ".ghdgggd.bbbdd.","..gldbbdgbggbgd","d..gd.d.dgbd..b","bd..dbgebdd.dbd",
            "gbd.dleb..dbgdl",".dbgbdblddgdbgg","..bdgggd.bggbd.","ddgebddddbddd..",
            "dggbd.dgbdggegd","bd....bbddgbd..","......dd..dd..."],
            dict(d="315e4b",b="3c7353",g="508a5f",l="89ab72",e="6fa27c",h="a5bb81"))
frame("grass",tuft);frame("reeds",tuft)
grass_zones=[]
def patch(x,y,n,m,cut=(),edge=False):
    keys=[]
    for j in range(m):
        for i in range(n):
            if (i,j) in cut:continue
            xx,yy=x+i*16+8,y+j*16+15
            keys.append((xx,yy-4))
            place("reeds" if edge and i==0 else "grass",xx,yy)
    xx,yy=keys[len(keys)//2]
    grass_zones.append([xx,yy,n*8,m*8])
patch(32,128,6,3,[(0,0),(5,2),(4,2)])
patch(144,20,3,2,[(0,0)])
patch(192,96,4,2,[(3,0)])
patch(160,224,5,3,[(0,0),(4,2),(3,2)])
patch(288,211,4,1,[],True)
patch(416,216,3,2,[(2,1)],True)
for x,y in [(274,128),(454,94),(470,101),(481,194),(361,234)]:place("reeds",x,y)

blossom=["......kk......","....kywwyk....","...gwppppwg...",
         ".kgwkpyypkwgk.","kgdkppyyppkdgk","bbgkwprrpwkgbb",".kgbkyppykbgk.",
         "dddkbbrrbbkddd","glgdbbbbbbdglg","dgbgddkkddgbgd",".ddkgbddbgkdd.","....dk..kd...."]
for i,(c,r) in enumerate([("ee7964","ca424f"),("fff3d6","ded29c"),("e899c9","bc66ac")]):
    frame("flower"+str(i),chart(blossom,dict(k="37602a",b="377635",g="76bc52",d="318b43",l="b4ff83",
                                                y="ffe985",w="ffc388",p=c,r=r)))
for x,y,n,m,c in [(128,92,2,2,0),(44,110,3,1,0),(56,210,3,2,0),(148,254,1,2,1),
                  (203,178,2,2,0),(264,253,3,1,0),(287,86,2,1,1),(421,70,3,1,0),
                  (431,268,1,2,0),(184,55,1,1,0),(336,253,3,1,2)]:
    for j in range(m):
        for i in range(n):flowers.append([x+i*14,y+j*14,c])

# Berry plots use a looser, ochre soil pattern on top of the grass tile.
# Append new trees after the original groves to preserve the saved crop indices.
for x,y in [(58,196),(86,196),(216,268),(244,272),(244,105),(272,105)]:
    ground.rect(x-12,y-7,24,12,"825854")
    ground.rect(x-12,y-8,24,11,"aa7763")
    ground.rect(x-11,y-8,22,1,"ba8973")
    for a in range(6):
        ground.rect(x-10+4*a,y-6,2,8,"925e4c")
        ground.pixel(x-10+4*a,y-5,"bf9676")
    ground.ellipse(x,y-2,9,4,"775243")
    place("berry",x,y)
    block(x-7,y-6,14,9)
    berries.append([x,y])
    if len(berries)>2:
        # Keep the new plots readable without removing their surrounding grass.
        props[:] = [p for p in props if not (p["k"] == "grass" and abs(p["x"]-x)<13 and y-13<p["y"]<y+5)]

leaves=chart([
".......dd...", "......dggddd", "....ddglhlgl", "...dgllglggb",
"..dglhldgbdb", "..dgllggbggl", ".ddbgdddgllh", "dgldbggbglgl",
"dhlgdglgbgbd", "dglbdglbddgg", "dbbdbbgdglhl", ".ddbdddbgglg",
"dbgdggldgbbd", "dggdgllgdgdb", ".dbdbggbbdbd", "..dddbddgbbd",
"....ddbddddd", ".......dd..."],LEAF,True)
base=Bitmap(24,24)
stem=chart(["oasooso","oassaso",".osaso.","..oao..","..oao..",".oaso..",".oasoo.","ooo.soo"],LEAF)
base.blit(stem,9,15)
crown=Bitmap(24,24)
crown.blit(leaves,0,1)
frame("berry",base,crown)

# The blue, pink, yellow and red varieties also differ in outline and markings.
frame("bud",chart([".s.","shs",".g."],dict(s="417a48",h="f4edc9",g="75b259")))
frame("blossom",chart([".wk.","wcyw","kwck",".wk."],dict(w="fffbe5",k="f4b4b3",c="ffe375",y="b56f4c")))
frame("fruitlet",chart([".o.","oho","ogo",".o."],dict(o="407044",g="83bf54",h="e1ed8b")))
frame("green",chart([".ko.","khlo","klbo",".oo."],dict(k="45823c",o="36583a",h="e4f6a0",l="aacc55",b="709b3f")))
fruit_colors=[
("364874","5477c0","739fea","b8e9ff"),
("954467","df778a","ffacb3","ffe4c6"),
("98603a","eba433","f4cf54","fff69d"),
("8e3652","ca3f4b","f96158","ffc074")]
ripe_shapes=[
[".kkkk.","khhllk","khlllk","kllblk","kbblbk",".kkkk."],
[".gg.g.","klkklk","khhblk","khllbk",".klbk.","..kk.."],
["..kk..",".kllk.","khhllk","khlllk","klblbk",".kbbk.","..kk.."],
["..g.g.",".kgkk.","khhllk","khlllk","kllbbk",".kbbk.","..kk.."]]
for i,colors in enumerate(fruit_colors):
    pal=dict(zip("kblh",colors))
    pal.update(g="82c94e")
    frame("tint"+str(i),chart([".kk.","khgk","kgbk",".kk."],pal))
    frame("young"+str(i),chart([".kkk.","khllk","kllbk",".kbk.","..k.."],pal))
    frame("ripe"+str(i),chart(ripe_shapes[i],pal))

rock=chart(["....kkkkk....","..kkhllbbk...","..khlhhllbk..",".khllhlllbsk.","klhlllbbsssk.",
            "kbllbbsssbsk.","kdbbsssbbddk.",".kddsssdddk..","..kkdddddkk..","....kkkkk...."],
            dict(k="414a6a",d="62627b",s="76839a",b="9cb4de",l="bdcde6",h="dee6ee"))
frame("rock",rock)
rock_rows = []
for y in range(rock.h):
    opaque = [x for x in range(rock.w) if rock.data[(y * rock.w + x) * 4 + 3]]
    rock_rows.append([min(opaque), max(opaque)] if opaque else None)
for x,y in [(150,68),(25,219),(482,204),(300,69),(310,68),(457,203),(268,181),(274,196),(346,262),(429,279)]:
    ground.ellipse(x,y,7,3,MINT);place("rock",x,y);block(x-5,y-4,10,6)
for x,y in [(455,117),(467,130),(315,183),(314,108),(398,254)]:
    place("rock",x,y);block(x-5,y-5,10,7)
# Fence and route marker.
frame("pole",chart([".kkkk.","kwlllk","klmmmk","kbbbsk","klbbsk","klbbsk","klbbsk","klbbsk","kbbbsk",".ssss."],
                   dict(k="62627b",w="ffffff",l="f4f7eb",m="c1d9db",b="a2aec0",s="697690")))
perches=[]
def fence(x,y,n):
    width=(n-1)*12
    ground.rect(x-3,y,6+width,3,SHADOW)
    ground.rect(x,y-6,width,5,"60687c");ground.rect(x,y-5,width,1,"fcf7de");ground.rect(x,y-4,width,2,"a4b9c6")
    for dx in range(0,width+1,12):place("pole",x+dx,y)
    block(x-3,y-3,width+6,6)
    perches.append([x+12,y-10])
fence(154,55,4);fence(157,220,5);fence(264,68,3);fence(91,86,5)
sign=chart([".KKKKKKKKKKKKKK.","KhhhhhhhhhhhhhhK","KhaaaaaaaaaaaahK","KhcssccsscsccchK",
            "KhaaaaaaaaaaaahK","KhcscsssccscschK","KhaaaaaaaaaaaahK","KbbbbbbbbbbbbbbK",
            ".KKKKKsssKKKKKK.","......KbK.......","......KaK.......","......KsK......."],
            dict(K="624152",h="f0cfbb",a="deb4a4",c="e5c6b2",s="97685b",b="b98573"))
frame("sign",sign);place("sign",206,135);block(202,130,8,6)
deck=[276,138,52,17]
for d in reversed(range(3)):
    ground.rect(288,155+d,40,1,["343f82","384995","425bb7"][d])
block(*deck,"b")
ground.rect(*deck,"5b4549")
for x in range(278,325,4):
    shade = ["c49a69","bd946c","c9a175","c9a06a"][(x//4)%4]
    ground.rect(x,139,3,14,shade);ground.rect(x,139,1,13,"e3bf8a")
    ground.rect(x+1,144+(x//4)%4,1,3,"b18d65")
    for y in [141,150]:ground.pixel(x+1,y,"976343")
for x in [278,326]:
    ground.rect(x-2,137,4,4,"694a48");ground.rect(x-1,137,3,2,"ffdc9b")
    ground.rect(x-2,152,4,5,"694a48");ground.rect(x-1,152,3,2,"edbd88")
lantern=Bitmap(9,17)
lantern.rect(3,7,3,10,"625641")
lantern.rect(3,8,1,8,"ac8659")
lantern.rect(1,4,7,6,"4f5042")
lantern.rect(2,5,5,4,"dec98e")
lantern.rect(3,5,2,3,"f1d698")
lantern.rect(0,3,9,2,"6a6350")
lantern.rect(2,2,5,1,"96805c")
lantern.rect(4,0,1,2,"544f43")
frame("lantern",lantern)
place("lantern",325,139)
# Original crown variants retain the same trunk, support, and collision identity.
for key, count in [("tree", 3), ("cedar", 2)]:
    base, original = frames[key]
    for variant in range(1, count+1):
        crown = Bitmap(original.w, original.h)
        crown.data[:] = original.data
        for y in range(original.h):
            for x in range(original.w):
                index = (y*original.w+x)*4
                shade = bytes(original.data[index:index+4]).hex()[:6]
                if not original.data[index+3]: continue
                group = ((x//3)*13+(y//3)*7+variant*19)%11
                replacements = {LEAF["g"]: LEAF["b"] if group<3 else LEAF["l"],
                                LEAF["l"]: LEAF["g"], LEAF["b"]: LEAF["d"] if group<3 else LEAF["g"]}
                if group<4 and shade in replacements: crown.pixel(x,y,replacements[shade])
                # Shift a few leaf-tip pixels without changing the root or footprint.
                if variant==2 and y<5 and x%7==3 and shade==LEAF["l"]: crown.pixel(x,y,LEAF["g"])
        frame(key+str(variant),base,crown)
for p in props:
    if p["k"] in ("tree","cedar"):
        count=4 if p["k"]=="tree" else 3
        variant=(p["x"]*7+p["y"]*11)//9%count
        if variant:p["visual"]=p["k"]+str(variant)
# Sparse moss and grass clusters use the existing material palette.
for y in range(12,H-8,19):
    for x in range(9,W-8,23):
        if chr(mask[y][x])!="g" or (x*7+y*13)%5>1:continue
        ground.pixel(x,y,MINT);ground.pixel(x+1,y-1,LIGHT)
        ground.pixel(x+3,y+1,MINT)
# Irregular moss and shade follow the banks and the existing tree masses.
for y in range(H):
    for x in range(W):
        if mask[y][x] != ord("g"):continue
        side = min(x, W-x, (y+15)*1.3, (H-y+11)*1.5)
        drift = math.sin(x*.057)+math.sin(y*.101)+math.sin((y+x)*.113)*.5
        if side < (22 + drift*6) and (x*7+y*13+(x//4)*(y//7)*3)%29 < 11:
            ground.pixel(x,y,"739e85")
        elif drift > 1.65 and (x*11+y*7)%29<3:
            ground.pixel(x,y,"91b38c")
# Pack scenery pieces with their roots aligned to the bottom center of each frame.
atlas=Bitmap(512,256); entries={}; ax=ay=line_h=0
for key,(base,crown) in frames.items():
    record={}
    for role,img in [("base",base),("crown",crown)]:
        if img is None:continue
        if ax+img.w>atlas.w:ax=0;ay+=line_h+1;line_h=0
        assert ay+img.h<=atlas.h
        atlas.blit(img,ax,ay);record[role]=[ax,ay,img.w,img.h];ax+=img.w+1;line_h=max(line_h,img.h)
    entries[key]=record
atlas.save(OUT/"scenery.png");ground.save(OUT/"ground.png")
rows=[]
for j in range((H+CELL-1)//CELL):
    row=""
    for i in range(W//CELL):
        cx,cy=i*CELL+CELL//2,min(H-1,j*CELL+CELL//2)
        samples=[chr(mask[min(H-1,max(0,cy+dy))][min(W-1,max(0,cx+dx))]) for dx,dy in [(0,0),(-2,-2),(2,-2),(-2,2),(2,2)]]
        c=samples[0]
        if "#" in samples: c="#"
        elif c!="b" and any(v=="w" for v in samples) and any(v not in ("w","b") for v in samples):c="s"
        # Dry shoulder between the northeastern trunk and the bend in the lake.
        if (cx,cy)==(484,108) and (cx,cy) not in pool: c="g"
        row+=c
    rows.append(row)
# Run-length spans allow fast, exact water lookups without sampling the rendered image.
spans=[]
for y in range(H):
    xs=[x for x in range(W) if (x,y) in pool]
    line=[]
    for x in xs:
        if line and x==line[-1][1]+1:line[-1][1]=x
        else:line.append([x,x])
    spans.append(line)
data=dict(width=W,height=H,cell=CELL,grid=rows,water=spans,props=sorted(props,key=lambda p:p["y"]),flowers=flowers,atlas=entries,
    berries=berries,grass=grass_zones,perches=perches+[[280,137],[325,124],[206,124],[245,195],[100,99]],
    deck=deck,waterfall=[368,42,31,20],rockRows=rock_rows)
(OUT/"map.json").write_text(json.dumps(data,separators=(",",":")))
