import { icon } from './icons.js';
import { settings, PRESETS, MIN_ZOOM, MAX_ZOOM, isRain, restWeatherNotice, plashURL, type Preset, type Settings } from './settings.js';
import { fits } from './spawning.js';
import type { Assets } from './assets.js';
import type { Lane, Species } from './types.js';
import type { InviteResult } from './world.js';
const hours = [['auto', 'Cycle', 'auto'], ['6.5', 'Dawn', 'dawn'], ['13', 'Day', 'clear'],
    ['18.5', 'Dusk', 'dusk'], ['22.5', 'Night', 'night']];
const weather = [['auto', 'Auto'], ['clear', 'Sun'], ['partly-cloudy', 'Partly cloudy'], ['overcast', 'Cloudy'],
    ['breeze', 'Breeze'], ['drizzle', 'Drizzle'], ['rain', 'Rain'], ['mist', 'Mist']];
const activity = [['ultra-chill', 'Calm'], ['natural', 'Natural'], ['lively', 'Lively']];
const seasons = [['auto', 'Auto'], ['spring', 'Spring'], ['summer', 'Summer', 'clear'], ['autumn', 'Autumn'], ['winter', 'Winter']];
const habitats = [['all', 'All'], ['land', 'Meadow'], ['water', 'Lake'], ['air', 'Sky'], ['special', 'Special visits']];
const likes = [25, 133, 255, 252, 258, 129];
function rank(id: number) {
    return likes.includes(id) ? likes.indexOf(id) : id === 151 ? 9 : 8;
}
export function laneFor(s: Species, filter: string): Lane {
    if (filter === 'land' || filter === 'water' || filter === 'air')
        return filter;
    if (s.id === 270) return 'water';
    return fits(s, 'air') ? 'air' : fits(s, 'land') ? 'land' : 'water';
}
export function visitors(list: Species[], filter: string, search: string) {
    const text = search.trim().toLowerCase().replace(/^#0*|^0+/, '');
    return list.filter(s => (filter === 'all' || (filter === 'special' ? s.appearance === 'extraordinary' || s.special === 'mythic' : fits(s, filter as Lane))) &&
        (!text || s.name.toLowerCase().includes(text) || String(s.id) === text))
        .sort((a, b) => rank(a.id) - rank(b.id) || a.name.localeCompare(b.name));
}
type Group = 'preset' | 'hour' | 'season' | 'weather';
export function option(cfg: Settings, group: Group, value: string) {
    if (cfg.rest && group === 'weather' && isRain(value)) return cfg;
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
        pic.style.aspectRatio = w + ' / ' + h;
        // Keep the frame aligned if a narrow result card scales the portrait down.
        img.style.width = 100 * f.w * f.frames / w + '%';
        img.style.height = 100 * f.h * f.dirs / h + '%';
        img.style.left = -100 * x / w + '%';
        img.style.top = -100 * (f.h * row + y) / h + '%';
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
export function quickPanel(assets: Assets, get: () => Settings, change: (v: Settings, recenter?: true) => void, invite: (s: Species, lane: Lane) => InviteResult, advanced?: (returnToQuick?: () => void) => void, togglePause?: () => boolean, visibleFraction: () => number = () => 1) {
    const trigger = document.querySelector<HTMLButtonElement>('#quick-trigger')!;
    const toast = document.querySelector<HTMLElement>('#quick-notice')!;
    trigger.hidden = false;
    function shortcutHint(enabled: boolean) {
        if (enabled) trigger.setAttribute('aria-keyshortcuts', 'A');
        else trigger.removeAttribute('aria-keyshortcuts');
        trigger.title = enabled ? 'Quick settings (A)' : 'Quick settings';
    }
    shortcutHint(get().shortcuts);
    let timer = 0;
    const box = document.createElement('dialog');
    box.id = 'quick';
    box.setAttribute('aria-labelledby', 'quick-title');
    box.innerHTML = `
    <header><h2 id="quick-title"></h2><button type="button" id="q-close" aria-label="Close quick settings">×</button></header>
    <div id="q-page">
      <section><h3>Activity</h3><div id="q-preset" role="group" aria-label="Activity"></div>
        <button type="button" id="q-rest" aria-pressed="false" aria-describedby="q-rest-description">
          ${icon('night')}<span>Rest mode</span><span class="q-switch" aria-hidden="true"></span>
        </button>
        <p id="q-rest-description" hidden>Night falls and visitors settle down. Turn off Rest mode to invite a Pokémon.</p>
      </section>
      <section><h3>Time<span id="q-time"></span></h3><div id="q-hour" role="group" aria-label="Time of day"></div></section>
      <section><h3>Season</h3><div id="q-season" role="group" aria-label="Season"></div></section>
      <section><h3>Weather</h3><div id="q-weather" role="group" aria-label="Weather"></div>
        <p id="q-weather-notice" role="status" hidden></p>
      </section>
      <button type="button" id="q-pick">Invite a Pokémon</button>
      <section id="q-presentation"><h3>View</h3>
        <label for="q-view">Framing</label>
        <select id="q-view"><option value="fit">Whole scene</option><option value="adapt">Adapt to screen</option><option value="fill">Fill · Drag to explore</option><option value="zoom">Custom zoom</option><option value="integer">Integer pixels</option></select>
        <div id="q-zoom-controls" hidden>
          <label for="q-zoom">Zoom</label>
          <input type="range" id="q-zoom" min="${MIN_ZOOM * 100}" max="${MAX_ZOOM * 100}" step="1" value="100" aria-describedby="q-crop">
          <output id="q-zoom-value" for="q-zoom" aria-hidden="true">100%</output>
          <button type="button" id="q-zoom-reset" aria-label="Reset to 100% and center the map">Reset to 100%</button>
        </div>
        <label id="q-anchor-label" for="q-anchor">Focus</label><select id="q-anchor"><option value="center">Center</option><option value="meadow">Meadow</option><option value="lake">Lake</option><option value="custom" disabled hidden>Custom position</option></select>
        <p id="q-crop" hidden aria-live="polite"></p>
      </section>
      <div id="q-actions"><button type="button" id="q-pause">Pause</button><button type="button" id="q-share">Copy Plash URL</button></div>
      <input id="q-link" hidden readonly aria-label="Plash URL"><output id="q-share-status" role="status"></output>
      <label class="q-toggle"><input id="q-notes" type="checkbox">Show Pokémon notes</label>
      <label id="q-language-label" for="q-note-language">Field note language
        <select id="q-note-language"><option value="en" lang="en">English</option><option value="es" lang="es">Español</option></select>
      </label>
      <label id="q-keys" class="q-toggle"><input id="q-shortcuts" type="checkbox">Keyboard shortcuts</label>
      <button type="button" id="q-more">More settings <span aria-hidden="true">›</span></button>
    </div>
    <div id="q-picker" hidden>
      <input type="search" id="q-search" autocomplete="off" spellcheck="false" placeholder="Name or Pokédex number" aria-label="Search Pokémon" />
      <div id="q-filter" role="group" aria-label="Habitat"></div>
      <div id="q-results"></div>
      <p id="q-status" role="status"></p>
    </div>`;
    const el = <T extends HTMLElement>(s: string) => box.querySelector<T>('#' + s)!;
    const page = el('q-page'), picker = el('q-picker'), head = el('quick-title'), pick = el<HTMLButtonElement>('q-pick');
    const rest = el<HTMLButtonElement>('q-rest');
    const search = el<HTMLInputElement>('q-search'), results = el('q-results');
    let previousFocus: HTMLElement | null = null;
    const frame = el<HTMLSelectElement>('q-view'), anchor = el<HTMLSelectElement>('q-anchor');
    const zoomControls = el('q-zoom-controls'), zoom = el<HTMLInputElement>('q-zoom'), zoomValue = el<HTMLOutputElement>('q-zoom-value');
    const keys = el<HTMLInputElement>('q-shortcuts');
    const notes = el<HTMLInputElement>('q-notes');
    const language = el<HTMLSelectElement>('q-note-language');
    const share = el<HTMLButtonElement>('q-share'), copyField = el<HTMLInputElement>('q-link');
    function viewSettings() {
        const cfg = get(), fraction = visibleFraction();
        frame.value = cfg.view;
        anchor.value = cfg.pan ? 'custom' : cfg.anchor;
        keys.checked = cfg.shortcuts;
        notes.checked = cfg.notes;
        language.value = cfg.noteLanguage;
        const customZoom = cfg.view === 'zoom';
        zoomControls.hidden = !customZoom;
        if (customZoom) {
            const percent = Math.round(cfg.zoom * 100);
            zoom.value = String(percent);
            zoomValue.value = percent + '%';
            zoom.setAttribute('aria-valuetext', zoomValue.value);
        }
        anchor.hidden = el('q-anchor-label').hidden = !(customZoom || cfg.view === 'fill') || fraction > .999;
        const note = el('q-crop');
        note.hidden = !customZoom && anchor.hidden;
        if (!note.hidden) {
            let hint = 'Drag the map or focus it and use the arrow keys to explore.';
            if (customZoom) hint = 'Scroll or pinch the map to zoom. Drag to explore cropped areas, or focus the map and use the arrow keys.';
            else if (fraction < .5) hint = Math.round(fraction * 100) + '% of the scene fits. ' + hint + ' Choose Whole scene to see the entire map.';
            if (note.textContent !== hint) note.textContent = hint;
        }
    }
    box.addEventListener('viewchange', viewSettings);
    frame.onchange = () => { change(settings({ view: frame.value }, get())); viewSettings(); };
    anchor.onchange = () => { change(settings({ anchor: anchor.value }, get())); viewSettings(); };
    zoom.oninput = () => { change(settings({ zoom: zoom.valueAsNumber / 100 }, get())); viewSettings(); };
    el('q-zoom-reset').onclick = () => {
        change(settings({ zoom: MIN_ZOOM, anchor: 'center', pan: null }, get()), true);
        viewSettings();
    };
    notes.onchange = () => change(settings({ notes: notes.checked }, get()));
    language.onchange = () => change(settings({ noteLanguage: language.value }, get()));
    keys.onchange = () => {
        change(settings({ shortcuts: keys.checked }, get()));
        shortcutHint(keys.checked);
    };
    let paused = false;
    el('q-pause').onclick = () => {
        paused = togglePause?.() ?? false;
        el('q-pause').textContent = paused ? 'Resume' : 'Pause';
    };
    share.onclick = async () => {
        const url = plashURL(get());
        try {
            await navigator.clipboard.writeText(url);
            el('q-share-status').textContent = 'Plash URL copied.';
        } catch {
            copyField.value = url;
            copyField.hidden = false;
            copyField.focus();
            copyField.select();
        }
    };
    const exit = () => {
        if (box.open)
            box.close();
        trigger.setAttribute('aria-expanded', 'false');
    };
    el('q-close').onclick = exit;
    const back = button('‹', () => main(true), 'q-back');
    back.setAttribute('aria-label', 'Back to quick settings');
    head.before(back);
    let filter = 'all';
    function mark(id: string, val: string) {
        el(id).querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(val === b.value)));
    }
    function paint() {
        const cfg = get();
        viewSettings();
        copyField.hidden = true;
        el('q-share-status').textContent = '';
        const stock = PRESETS[cfg.preset as Preset];
        rest.setAttribute('aria-pressed', String(cfg.rest));
        el('q-rest-description').hidden = !cfg.rest;
        pick.disabled = cfg.rest;
        box.querySelectorAll<HTMLButtonElement>('#q-preset button, #q-hour button').forEach(b => b.disabled = cfg.rest);
        mark('q-season', cfg.season);
        mark('q-preset', stock.density === cfg.density && stock.spawns === cfg.spawns && stock.speed === cfg.speed ? cfg.preset : '');
        mark('q-weather', cfg.rest && isRain(cfg.weather) ? 'clear' : cfg.weather);
        el('q-weather-notice').hidden = true;
        el('q-weather').querySelectorAll('button').forEach(b =>
            b.setAttribute('aria-disabled', String(cfg.rest && isRain(b.value))));
        mark('q-hour', cfg.rest ? '22.5' : cfg.time === 'cycle' ? 'auto' : cfg.time === 'fixed' ? String(cfg.hour) : '');
        const minutes = Math.round(cfg.hour * 60) % 1440;
        el('q-time').textContent = cfg.rest ? 'Rest mode' : cfg.time === 'local' ? 'Local time' : cfg.time === 'cycle' ? cfg.cycleMinutes + ' min' :
            String(Math.floor(minutes / 60)).padStart(2, '0') + ':' + String(minutes % 60).padStart(2, '0');
    }
    rest.onclick = () => {
        const cfg = get();
        change(settings({ rest: !cfg.rest }, cfg));
        paint();
        // Reveal the whole clearing for the goodnight sequence.
        if (!cfg.rest && !paused) exit();
    };
    for (const [group, choices] of [['preset', activity], ['hour', hours], ['season', seasons], ['weather', weather]] as const) {
        choices.forEach(([value, label, symbol]) => {
            const b = button(label, () => {
                if (group === 'weather' && get().rest && isRain(value)) {
                    const notice = el('q-weather-notice');
                    notice.hidden = false;
                    notice.textContent = restWeatherNotice;
                    notice.scrollIntoView({ block: 'nearest' });
                    return;
                }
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
        head.innerHTML = icon('gear') + 'Quick settings';
        results.replaceChildren();
        paint();
        page.scrollTop = 0;
        if (focus)
            pick.focus();
    }
    function choose(s: Species) {
        const lane = laneFor(s, filter);
        const result = invite(s, lane);
        if (result === 'occupied' || result === 'invalid') {
            el('q-status').textContent = result === 'invalid' ? 'Choose another habitat.' :
                s.appearance === 'extraordinary' ? (get().events <= 0 || get().density <= 0 ?
                    'Enable Pokémon and events before inviting a special visitor.' :
                    'Another special visit is already waiting. Try again after it arrives.') :
                'A visitor is on the way. Try again in a few seconds.';
            return;
        }
        const label = result === 'preparing' ? (s.id === 130 ? 'Making room in the lake' : s.abilities.includes('fly') ? 'Getting ready to fly over' : 'Preparing the path') : result === 'waiting' ? 'As soon as there is room' : result === 'here' ? 'Already in the clearing' : habitats.find(h => h[0] === lane)![1];
        toast.textContent = s.name + ' · ' + label;
        toast.hidden = false;
        window.clearTimeout(timer);
        timer = window.setTimeout(() => {
            toast.hidden = true;
        }, result === 'waiting' || result === 'preparing' ? 3800 : 2100);
        exit();
    }
    function list() {
        mark('q-filter', filter);
        const matches = visitors(assets.species, filter, search.value);
        const frag = document.createDocumentFragment();
        for (const s of matches) {
            const b = button('', () => choose(s));
            const label = document.createElement('span');
            label.className = 'q-visitor-name';
            label.textContent = s.name;
            b.append(portrait(assets, s), label);
            frag.append(b);
        }
        results.replaceChildren(frag);
        picker.scrollTop = 0;
        el('q-status').textContent = matches.length ? '' : 'No matches. Try another name or habitat.';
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
    pick.onclick = event => {
        head.textContent = 'Invite a Pokémon';
        back.hidden = picker.hidden = false;
        page.hidden = true;
        filter = 'all';
        search.value = '';
        list();
        const touch = event.detail > 0 && window.matchMedia('(pointer: coarse)').matches;
        (touch ? back : search).focus({ preventScroll: true });
    };
    el('q-more').hidden = !advanced;
    el('q-more').onclick = () => {
        exit();
        advanced?.(() => {
            show();
            el('q-more').focus();
        });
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
        // The close event can arrive after the next key press has moved focus.
        if (document.activeElement === document.body && !document.querySelector<HTMLDialogElement>('#settings')?.open)
            (previousFocus?.isConnected && previousFocus !== document.body ? previousFocus : trigger).focus({ preventScroll: true });
    });
    function show() {
        if (box.open || document.querySelector<HTMLDialogElement>('#settings')?.open)
            return;
        previousFocus = document.activeElement as HTMLElement;
        toast.hidden = true;
        main();
        document.body.append(box);
        trigger.setAttribute('aria-expanded', 'true');
        box.showModal();
    }
    trigger.onclick = show;
    document.addEventListener('keydown', ev => {
        if (!get().shortcuts || ev.altKey || ev.ctrlKey || ev.metaKey || ev.repeat || ev.isComposing || ev.key.toLowerCase() !== 'a')
            return;
        if (ev.target instanceof HTMLElement && (ev.target.isContentEditable || ev.target.closest('input, select, textarea, [role=textbox]')))
            return;
        ev.preventDefault();
        if (box.open)
            exit();
        else
            show();
    });
    return { show };
}
