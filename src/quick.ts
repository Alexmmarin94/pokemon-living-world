import { icon } from './icons.js';
import { settings, PRESETS, type Preset, type Settings } from './settings.js';
import { fits } from './spawning.js';
import type { Assets } from './assets.js';
import type { Lane, Species } from './types.js';
import type { InviteResult } from './world.js';
const hours = [['auto', 'Ciclo', 'auto'], ['6.5', 'Alba', 'dawn'], ['13', 'Día', 'clear'],
    ['18.5', 'Ocaso', 'dusk'], ['22.5', 'Noche', 'night']];
const weather = [['auto', 'Auto'], ['clear', 'Sol'], ['partly-cloudy', 'Claros'], ['overcast', 'Nubes'],
    ['breeze', 'Brisa'], ['drizzle', 'Llovizna'], ['rain', 'Lluvia'], ['mist', 'Niebla']];
const activity = [['ultra-chill', 'Tranquilo'], ['natural', 'Natural'], ['lively', 'Animado']];
const habitats = [['all', 'Todos'], ['land', 'Prado'], ['water', 'Lago'], ['air', 'Cielo']];
const likes = [25, 133, 255, 252, 258, 129];
function rank(id: number) {
    return likes.includes(id) ? likes.indexOf(id) : id === 151 ? 9 : 8;
}
export function laneFor(s: Species, filter: string): Lane {
    if (filter === 'land' || filter === 'water' || filter === 'air')
        return filter;
    return fits(s, 'air') ? 'air' : fits(s, 'land') ? 'land' : 'water';
}
export function visitors(list: Species[], filter: string, search: string) {
    const text = search.trim().toLowerCase().replace(/^#0*|^0+/, '');
    return list.filter(s => (filter === 'all' || fits(s, filter as Lane)) &&
        (!text || s.name.toLowerCase().includes(text) || String(s.id) === text))
        .sort((a, b) => rank(a.id) - rank(b.id) || a.name.localeCompare(b.name));
}
type Group = 'preset' | 'hour' | 'weather';
export function option(cfg: Settings, group: Group, value: string) {
    if (group === 'hour')
        return settings(value === 'auto' ? { time: 'cycle' } : { time: 'fixed', hour: value }, cfg);
    return settings({ [group]: value }, cfg);
}
function button(text: string, fn: () => void, cls = '') {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = cls;
    b.textContent = text;
    b.addEventListener('click', fn);
    return b;
}
function portrait(assets: Assets, s: Species) {
    const el = document.createElement('span');
    el.className = 'q-sprite';
    const p = assets.portrait(s);
    if (!p)
        return el;
    const f = p.frame;
    const row = (s.id === 129 || !fits(s, 'land') && fits(s, 'water')) && f.dirs === 8 ? 6 : 0;
    const pic = document.createElement('span');
    const img = document.createElement('img');
    img.alt = '';
    img.draggable = false;
    img.loading = 'lazy';
    function crop(x: number, y: number, w: number, h: number) {
        const fit = Math.min(52 / h, 68 / w, 3);
        const size = fit >= 1 ? Math.floor(fit) : fit;
        pic.style.width = w * size + 'px';
        pic.style.height = h * size + 'px';
        img.style.width = f.w * f.frames * size + 'px';
        img.style.height = f.h * f.dirs * size + 'px';
        img.style.left = -x * size + 'px';
        img.style.top = -(f.h * row + y) * size + 'px';
    }
    crop(0, 0, f.w, f.h);
    img.onload = () => {
        // The first pose occupies only part of a walking sheet's padded frame.
        const tile = document.createElement('canvas');
        tile.width = f.w;
        tile.height = f.h;
        const c = tile.getContext('2d', { willReadFrequently: true });
        if (!c)
            return;
        c.drawImage(img, 0, row * f.h, f.w, f.h, 0, 0, f.w, f.h);
        let data: Uint8ClampedArray;
        try {
            data = c.getImageData(0, 0, f.w, f.h).data;
        } catch {
            return; // A restricted web view can still show the full frame.
        }
        let left = f.w, top = f.h, right = -1, bottom = -1;
        for (let y = 0; y < f.h; y++)
            for (let x = 0; x < f.w; x++)
                if (data[4 * (y * f.w + x) + 3]) {
                    left = Math.min(x, left);
                    top = Math.min(y, top);
                    right = Math.max(x, right);
                    bottom = Math.max(y, bottom);
                }
        if (right >= 0)
            crop(left, top, right - left + 1, bottom - top + 1);
    };
    img.src = p.src;
    pic.append(img);
    el.append(pic);
    return el;
}
export function quickPanel(assets: Assets, get: () => Settings, change: (v: Settings) => void, invite: (s: Species, lane: Lane) => InviteResult, advanced?: () => void, peek = false) {
    const trigger = document.querySelector<HTMLButtonElement>('#quick-trigger')!;
    const toast = document.querySelector<HTMLElement>('#quick-notice')!;
    trigger.innerHTML = icon('gear');
    trigger.hidden = false;
    if (peek)
        trigger.classList.add('peek');
    let timer = 0;
    const box = document.createElement('dialog');
    box.id = 'quick';
    box.setAttribute('aria-labelledby', 'quick-title');
    box.innerHTML = `
    <header><h2 id="quick-title"></h2><button type="button" id="q-close" aria-label="Cerrar ajustes rápidos">×</button></header>
    <div id="q-page">
      <section><h3>Actividad</h3><div id="q-preset" role="group" aria-label="Actividad"></div></section>
      <section><h3>Hora<span id="q-time"></span></h3><div id="q-hour" role="group" aria-label="Momento del día"></div></section>
      <section><h3>Clima</h3><div id="q-weather" role="group" aria-label="Clima"></div></section>
      <button type="button" id="q-pick">Invitar a un Pokémon</button>
      <button type="button" id="q-more">Más ajustes <span aria-hidden="true">›</span></button>
    </div>
    <div id="q-picker" hidden>
      <input type="search" id="q-search" autocomplete="off" spellcheck="false" placeholder="Nombre o número de Pokédex" aria-label="Buscar Pokémon" />
      <div id="q-filter" role="group" aria-label="Hábitat"></div>
      <div id="q-results"></div>
      <p id="q-status" role="status"></p>
    </div>`;
    const el = <T extends HTMLElement>(s: string) => box.querySelector<T>('#' + s)!;
    const page = el('q-page'), picker = el('q-picker'), head = el('quick-title'), pick = el('q-pick');
    const search = el<HTMLInputElement>('q-search'), results = el('q-results');
    const exit = () => {
        if (box.open)
            box.close();
        trigger.setAttribute('aria-expanded', 'false');
    };
    el('q-close').onclick = exit;
    const back = button('‹', () => main(true), 'q-back');
    back.setAttribute('aria-label', 'Volver a ajustes rápidos');
    head.before(back);
    let filter = 'all';
    function mark(id: string, val: string) {
        el(id).querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(val === b.value)));
    }
    function paint() {
        const cfg = get();
        const stock = PRESETS[cfg.preset as Preset];
        mark('q-preset', stock.density === cfg.density && stock.spawns === cfg.spawns && stock.speed === cfg.speed ? cfg.preset : '');
        mark('q-weather', cfg.weather);
        mark('q-hour', cfg.time === 'cycle' ? 'auto' : cfg.time === 'fixed' ? String(cfg.hour) : '');
        const minutes = Math.round(cfg.hour * 60) % 1440;
        el('q-time').textContent = cfg.time === 'local' ? 'Hora del Mac' : cfg.time === 'cycle' ? cfg.cycleMinutes + ' min' :
            String(Math.floor(minutes / 60)).padStart(2, '0') + ':' + String(minutes % 60).padStart(2, '0');
    }
    for (const [group, choices] of [['preset', activity], ['hour', hours], ['weather', weather]] as const) {
        choices.forEach(([value, label, symbol]) => {
            const b = button(label, () => {
                change(option(get(), group, value));
                paint();
            });
            b.value = value;
            if (group !== 'preset')
                b.insertAdjacentHTML('afterbegin', icon(symbol ?? value));
            el('q-' + group).append(b);
        });
    }
    function main(focus = false) {
        back.hidden = picker.hidden = true;
        page.hidden = false;
        head.innerHTML = icon('gear') + 'Ajustes rápidos';
        results.replaceChildren();
        paint();
        box.scrollTop = 0;
        if (focus)
            pick.focus();
    }
    function choose(s: Species) {
        const lane = laneFor(s, filter);
        const result = invite(s, lane);
        if (result === 'occupied' || result === 'invalid') {
            el('q-status').textContent = result === 'occupied' ? 'Hay una visita en camino. Prueba en unos segundos.' : 'Elige otro hábitat.';
            return;
        }
        const label = result === 'waiting' ? 'En cuanto haya sitio' : result === 'here' ? 'Ya está en el claro' : habitats.find(h => h[0] === lane)![1];
        toast.textContent = s.name + ' · ' + label;
        toast.hidden = false;
        window.clearTimeout(timer);
        timer = window.setTimeout(() => {
            toast.hidden = true;
        }, result === 'waiting' ? 3800 : 2100);
        exit();
    }
    function list() {
        mark('q-filter', filter);
        const matches = visitors(assets.species, filter, search.value);
        const frag = document.createDocumentFragment();
        for (const s of matches) {
            const b = button(s.name, () => choose(s));
            b.prepend(portrait(assets, s));
            frag.append(b);
        }
        results.replaceChildren(frag);
        results.scrollTop = 0;
        el('q-status').textContent = matches.length ? '' : 'Sin resultados. Prueba otro nombre o hábitat.';
    }
    for (const [value, label] of habitats) {
        const b = button(label, () => {
            filter = value;
            list();
        });
        b.value = value;
        el('q-filter').append(b);
    }
    search.addEventListener('input', list);
    search.addEventListener('keydown', ev => {
        if (ev.key === 'Enter' && !ev.isComposing) {
            ev.preventDefault();
            results.querySelector('button')?.click();
        }
    });
    pick.insertAdjacentHTML('afterbegin', icon('ball'));
    pick.onclick = () => {
        head.textContent = 'Invitar a un Pokémon';
        back.hidden = picker.hidden = false;
        page.hidden = true;
        filter = 'all';
        search.value = '';
        list();
        box.scrollTop = 0;
        search.focus();
    };
    el('q-more').hidden = !advanced;
    el('q-more').onclick = () => {
        exit();
        advanced?.();
    };
    box.addEventListener('click', ev => {
        if (ev.target !== box)
            return;
        const b = box.getBoundingClientRect();
        if (ev.clientX < b.left || ev.clientX > b.right || ev.clientY < b.top || ev.clientY > b.bottom)
            exit();
    });
    box.addEventListener('close', () => {
        if (box.open)
            return;
        trigger.setAttribute('aria-expanded', 'false');
        results.replaceChildren();
        box.remove();
    });
    function show() {
        if (box.open || document.querySelector<HTMLDialogElement>('#settings')?.open)
            return;
        trigger.classList.remove('peek');
        toast.hidden = true;
        main();
        document.body.append(box);
        trigger.setAttribute('aria-expanded', 'true');
        box.showModal();
    }
    trigger.onclick = show;
    document.addEventListener('keydown', ev => {
        if (ev.altKey || ev.ctrlKey || ev.metaKey || ev.repeat || ev.isComposing || ev.key.toLowerCase() !== 'a')
            return;
        if (ev.target instanceof HTMLInputElement || ev.target instanceof HTMLSelectElement)
            return;
        ev.preventDefault();
        if (box.open)
            exit();
        else
            show();
    });
    return { show };
}
