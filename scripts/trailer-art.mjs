// Executed inside the capture page. All lettering, borders and ornaments are drawn
// on a 512 x 288 grid, then composited at 3x with nearest-neighbor sampling.
export function titles() {
    const sheet = document.createElement('canvas');
    sheet.width = 512;
    sheet.height = 288;
    const c = sheet.getContext('2d');
    const film = document.createElement('canvas');
    film.width = 1536;
    film.height = 864;
    const out = film.getContext('2d', {alpha:false});
    out.imageSmoothingEnabled = false;
    const alphabet = {
        A:[14,17,17,31,17,17,17], B:[30,17,17,30,17,17,30], C:[15,16,16,16,16,16,15],
        D:[30,17,17,17,17,17,30], E:[31,16,16,30,16,16,31], F:[31,16,16,30,16,16,16],
        G:[15,16,16,23,17,17,14], H:[17,17,17,31,17,17,17], I:[14,4,4,4,4,4,14],
        J:[7,2,2,2,2,18,12], K:[17,18,20,24,20,18,17], L:[16,16,16,16,16,16,31],
        M:[17,27,21,21,17,17,17], N:[17,25,25,21,19,19,17], O:[14,17,17,17,17,17,14],
        P:[30,17,17,30,16,16,16], Q:[14,17,17,17,21,18,13], R:[30,17,17,30,20,18,17],
        S:[15,16,16,14,1,1,30], T:[31,4,4,4,4,4,4], U:[17,17,17,17,17,17,14],
        V:[17,17,17,17,17,10,4], W:[17,17,17,21,21,27,17], X:[17,17,10,4,10,17,17],
        Y:[17,17,10,4,4,4,4], Z:[31,1,2,4,8,16,31], '·':[0,0,0,4,0,0,0],
        0:[14,17,17,17,17,17,14], 2:[14,17,1,2,4,8,31], 9:[14,17,17,15,1,1,14], ':':[0,4,4,0,4,4,0]
    };
    const pine = '#142f37', cream = '#fff9dc', gold = '#ffcb67';
    function rect(x,y,w,h,tint) {
        c.fillStyle = tint;
        c.fillRect(Math.round(x),Math.round(y),w,h);
    }
    function word(text,y,size,color,space=1,center=256) {
        const pitch = 5 * size + space;
        const start = center - (text.length * pitch - space) / 2;
        for (const layer of [2,1,0]) {
            for (const [i,ch] of [...text].entries()) {
                if (ch === ' ') continue;
                const glyph = ch === 'É' ? [2,4,0,...alphabet.E] : alphabet[ch];
                const shift = layer === 2 ? Math.ceil(size*.6) : 0;
                for (const [row,mask] of glyph.entries()) for (let col=0; col<5; col++) {
                    if (!(mask & (16>>col))) continue;
                    const x = start + pitch*i + size*col;
                    const top = y + size*(row+7-glyph.length) + shift;
                    const edge = layer ? Math.ceil(size*.34) : 0;
                    const ink = layer === 2 ? '#0e2733' : layer === 1 ? pine : color;
                    rect(x-edge, top-edge, size+2*edge, size+2*edge, ink);
                    if (!layer && size>3 && row === glyph.length-1) rect(x,top+size-2,size,2,'#efb85e');
                }
            }
        }
        return start;
    }
    function star(x,y,r) {
        for (let i=-r; i<=r; i++) {
            const w = Math.round(r*Math.pow(1-Math.abs(i)/r,3));
            rect(x-w,y+i,2*w+1,1,gold);
        }
        rect(x-1,y-1,3,3,cream);
    }
    function ribbon(y,w,h,color) {
        const x = 256-w/2;
        rect(x+4,y-2,w-8,h+5,pine);
        rect(x,y+2,w,h-3,pine);
        rect(x+2,y,w-4,h+1,pine);
        rect(x+5,y,w-10,1,color);
        rect(x+5,y+h-1,w-10,1,color);
        for (const side of [-1,1]) {
            const mid = 256 + side*(w/2-9);
            rect(mid-2,y+h/2-1,5,3,color);
            rect(mid-1,y+h/2-2,3,5,color);
        }
    }
    const unit = a => Math.min(1,Math.max(0,a));
    function shade(top,alpha) {
        const gradient = c.createLinearGradient(0,top ? 0 : 288,0,top ? 164 : 192);
        gradient.addColorStop(0,'rgba(9,27,41,'+alpha+')');
        gradient.addColorStop(1,'rgba(9,27,41,0)');
        rect(0,0,512,288,gradient);
    }
    window.frame = (shot,u,cover=false) => {
        const {name, camera:[x,y,width,dx,dy,dw], start, end, caption, ink, beats} = shot;
        const t = u*beats*.8;
        const raw = window.at(start + u*(end-start));
        const k = .5-.5*Math.cos(Math.PI*u);
        const scale = 1536/(width+dw*k);
        const left = Math.max(1536-512*scale, Math.min(0,768-(x+dx*k)*scale));
        const top = Math.max(864-300*scale, Math.min(0,432-(y+dy*k)*scale));
        out.drawImage(raw,Math.round(left),Math.round(top),Math.ceil(512*scale),Math.ceil(300*scale));
        c.clearRect(0,0,512,288);
        if (name==='intro' || cover) {
            shade(true,.8);
            const f = cover ? 1 : Math.min(unit(t/.32),unit((3.2-t)/.4));
            c.globalAlpha = f;
            const y = Math.round(29+6*(1-f)**2);
            word('POKÉMON',y,6,cream,6);
            ribbon(y+56,264,36,'#98c7a2');
            word('LIVING WORLD',y+7+56,3,gold,4);
            for (const d of [-1,1]) {
                star(256+d*151,y+23,Math.round(7+Math.sin(d+t*3)));
                star(256+d*167,y+10,3);
            }
            if (cover) {
                shade(false,.52);
                ribbon(239,272,32,gold);
                word('WATCH TRAILER  0:29',248,2,cream,1,266);
                for (let i=0; i<10; i++) rect(144+i,248+Math.floor(i*.75),1,15-2*Math.floor(i*.75),gold);
            }
        } else if (caption) {
            shade(false,.62);
            c.globalAlpha = Math.min(unit(t/.15),unit((beats*.8-t)/.15));
            if (ink) {
                const [a,b] = caption.split(' · ');
                word(a,225,3,cream,4);
                const x = word(b,257,2,ink,3);
                star(x-14,263,4);
                star(526-x,263,4);
            } else {
                const p = word(caption,248,2,cream,2);
                star(p-15,254,4);
                star(527-p,254,4);
            }
        }
        c.globalAlpha = 1;
        if (!cover && (name === 'intro' || name === 'rest')) {
            c.globalAlpha = name==='intro' ? 1-unit(t/.38) : unit((t-beats*.8+.85)/.85);
            rect(0,0,512,288,'#112632');
            c.globalAlpha = 1;
        }
        out.drawImage(sheet,0,0,1536,864);
        return (cover ? film.toDataURL('image/jpeg',.965) : film.toDataURL()).split(',')[1];
    };
}
