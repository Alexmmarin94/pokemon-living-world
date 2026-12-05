// Click through real grass blades while keeping solid scenery and sprite transparency intact.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import { chromium, webkit } from 'playwright';

async function clearing(page, base, view) {
    await page.goto(base + '/?preview=encounter&seed=5200&time=13&weather=clear&ambient=0&notes=1&' + view);
    await page.locator('#clearing[data-ready=true]').waitFor();
    await page.evaluate(async () => {
        const { Renderer } = await import('/modules/renderer.js');
        const draw = Renderer.prototype.draw;
        Renderer.prototype.draw = function(world, f) {
            window.grassFixture = { renderer:this, world };
            return draw.call(this,world,f);
        };
    });
    await page.waitForFunction(() => window.grassFixture);
    await page.locator('#quick-trigger').click();
    await page.locator('#q-pause').click();
    await page.locator('#q-close').click();
}

// Compare real canvas frames with each actor and the specific foreground prop painted in
// isolation. These masks use the game's art, pose, crop, lighting and draw order. The
// oracle never calls residentAt, reads its hit layers, or supplies a hit rectangle.
async function sample(page, kind, x, y, overlap) {
    const points = await page.evaluate(({ kind, x, y, overlap }) => {
        const { renderer, world } = window.grassFixture;
        // Freeze both the idle animation and the blades at the same instant on every host.
        world.time = world.env.animationTime = 20;
        const foreground = world.residents.find(a => a.species.id === 133);
        const rear = world.residents.find(a => a.species.id === 255);
        const position = (a, px, py) => Object.assign(a,{ x:px, y:py, prev:{ x:px,y:py },
            dir:0, state:'idle', phase:0, age:20, path:[], gesture:undefined, interaction:undefined, shelterAlpha:1 });
        position(foreground,x,y-2);
        position(rear,overlap ? x-4 : x-52,overlap ? y-4 : y-50);
        const plant = renderer.plant, resident = renderer.resident;
        const left = x-22, top = y-32, width = 44, height = 40;
        function pixels(prop, front, back) {
            renderer.plant = function(p, ...args) {
                if (prop || p.k !== kind || p.x !== x || p.y !== y) return plant.call(this,p,...args);
            };
            renderer.resident = function(a, ...args) {
                if (a === foreground && !front || a === rear && !back) return;
                return resident.call(this,a,...args);
            };
            renderer.draw(world,0);
            return renderer.ctx.getImageData(left,top,width,height).data;
        }
        let empty, front, back, cover, full;
        try {
            empty = pixels(false,false,false);
            front = pixels(false,true,false);
            back = pixels(false,false,true);
            cover = pixels(true,false,false);
            full = pixels(true,true,true);
        } finally {
            renderer.resident = resident;
            renderer.plant = plant;
            renderer.draw(world,0);
        }
        const difference = (a,b,i) => Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2]);
        const opaqueFront = i => difference(front,empty,i) > 40;
        const framedByBody = (row,col) => {
            // A gap between opaque parts of the silhouette, inside a row or column.
            const occupied = (xx,yy) => opaqueFront(4*(yy*width+xx));
            let left=false, right=false, above=false, below=false;
            for (let xx=0;xx<width;xx++) {
                if (occupied(xx,row)) { if (xx<col) left=true; if (xx>col) right=true; }
            }
            for (let yy=0;yy<height;yy++) {
                if (occupied(col,yy)) { if (yy<row) above=true; if (yy>row) below=true; }
            }
            return left && right || above && below;
        };
        const found = {};
        for (let row=0;row<height;row++) for (let col=0;col<width;col++) {
            const i = 4*(row*width+col), p={ x:left+col,y:top+row };
            const frontBody=opaqueFront(i), backBody=difference(back,empty,i)>40;
            const onProp=difference(cover,empty,i)>40;
            const foregroundWins=difference(full,cover,i)===0;
            if (onProp && foregroundWins && frontBody && (!overlap || backBody)) found.covered ??= p;
            if (onProp && foregroundWins && !frontBody && !backBody) found.empty ??= p;
            if (!frontBody && !backBody && difference(full,cover,i)===0 && framedByBody(row,col)) found.hole ??= p;
            if (overlap && onProp && foregroundWins && !frontBody && backBody) found.second ??= p;
        }
        return found;
    },{ kind,x,y,overlap });
    assert.ok(points.covered, kind+' paints an opaque foreground pixel on the resident'+(overlap?' silhouettes':''));
    return points;
}

async function expectNote(page,point,name,touch=false) {
    assert.ok(point,'The renderer supplied the requested sample');
    const map=await page.locator('#clearing').boundingBox();
    const x=Math.round(map.x+(point.x+.5)*map.width/512), y=Math.round(map.y+(point.y+.5)*map.height/300);
    assert.ok(await page.evaluate(([x,y])=>document.elementFromPoint(x,y)?.id==='clearing',[x,y]),'The input reaches the map');
    if(touch) await page.touchscreen.tap(x,y);
    else await page.mouse.click(x,y);
    const card=page.locator('#resident-card');
    if (name) {
        await card.getByRole('heading',{name,exact:true}).waitFor({timeout:3000});
        await card.getByRole('button',{name:'Close field note'}).click();
    } else {
        assert.equal(await card.isVisible(),false,'Tapping this pixel should leave the field note closed');
    }
}

export async function grassPickingBrowser(browser,base) {
    const page=await browser.newPage({viewport:{width:1024,height:600}});
    try {
        await clearing(page,base,'view=fit');
        const grass=await sample(page,'grass',216,127,false);
        await expectNote(page,grass.covered,'Eevee');
        await expectNote(page,grass.empty,null);
        await expectNote(page,grass.hole,null);

        const pair=await sample(page,'grass',216,127,true);
        await expectNote(page,pair.covered,'Eevee');
        await expectNote(page,pair.second,'Torchic');

        // The large, solid crown above the same kind of resident still blocks its note.
        const tree=await sample(page,'berry',244,105,false);
        await expectNote(page,tree.covered,null);
    } finally { await page.close(); }

    const mobile=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2});
    try {
        await clearing(mobile,base,'view=zoom&zoom=2');
        const grass=await sample(mobile,'grass',216,127,false);
        await expectNote(mobile,grass.covered,'Eevee',true);
        await expectNote(mobile,grass.empty,null,true);
        const reeds=await sample(mobile,'reeds',296,226,false);
        await expectNote(mobile,reeds.covered,'Eevee',true);
    } finally { await mobile.close(); }
}

if(import.meta.main) {
    const engine=process.argv[2]??'chromium';
    if (!['chromium','webkit'].includes(engine)) throw Error('Choose chromium or webkit.');
    const root=fileURLToPath(new URL('../',import.meta.url));
    const server=spawn('python3',['scripts/serve.py','--port','0'],{cwd:root,stdio:['ignore','pipe','inherit']});
    let browser;
    try {
        const [chunk]=await once(server.stdout,'data');
        const base=chunk.toString().match(/http:\/\/127\.0\.0\.1:\d+/)[0];
        browser=await ({chromium,webkit}[engine]).launch();
        await grassPickingBrowser(browser,base);
        console.log('Grass and solid-scenery field-note picking passed in '+engine);
    } finally { await browser?.close(); server.kill(); }
}
