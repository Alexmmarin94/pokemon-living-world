import { DEFAULTS, PRESETS, WEATHERS, settings, wallpaperLink } from './settings.js';
const weatherNames = ['Despejado', 'Parcialmente nublado', 'Nublado', 'Brisa', 'Lluvia suave', 'Lluvia moderada', 'Niebla ligera'];
export function panel(initial, onChange, onReset, onBreeze) {
    const dialog = document.querySelector('#settings');
    const form = document.querySelector('#options');
    const get = (name) => form.elements.namedItem(name);
    const credits = document.querySelector('#credits');
    const embedded = document.querySelector('#asset-credits')?.content.textContent;
    if (credits && embedded)
        credits.href = 'data:text/markdown;charset=utf-8,' + encodeURIComponent(embedded);
    const weather = get('weather');
    WEATHERS.forEach((v, i) => weather.add(new Option(weatherNames[i], v)));
    let cfg = initial;
    let previousFocus = null;
    const link = document.querySelector('#wallpaper-link');
    const copy = document.querySelector('#copy');
    const standalone = Boolean(window.__WORLD_FILES__);
    const base = standalone ? 'http://127.0.0.1:4173/' : new URL('./', location.href).href;
    document.querySelector('#local-note').hidden = !standalone;
    link.addEventListener('click', () => link.select());
    copy.addEventListener('click', async () => {
        link.select();
        try {
            await navigator.clipboard.writeText(link.value);
            copy.textContent = 'Copiado';
        }
        catch {
            link.focus();
            link.select();
            copy.textContent = 'Pulsa ⌘C';
        }
    });
    function paint() {
        link.value = wallpaperLink(cfg, base);
        copy.textContent = 'Copiar';
        for (const key of Object.keys(DEFAULTS)) {
            const el = get(key);
            if (!el)
                continue;
            const val = cfg[key];
            if (el instanceof HTMLInputElement && el.type === 'checkbox')
                el.checked = Boolean(val);
            else
                el.value = String(val);
            const output = form.querySelector('output[data-for="' + key + '"]');
            if (output)
                output.value = key === 'hour' ? String(Math.floor(cfg.hour)).padStart(2, '0') + ':' + String(Math.round((cfg.hour % 1) * 60)).padStart(2, '0') : Number(val).toFixed(2) + '×';
        }
        get('hour').disabled = cfg.time === 'local';
        get('cycleMinutes').disabled = cfg.time !== 'cycle';
    }
    function show() {
        if (dialog.open)
            return;
        previousFocus = document.activeElement;
        paint();
        dialog.showModal();
        document.querySelector('#close')?.focus();
    }
    function hide() {
        if (dialog.open)
            dialog.close();
        previousFocus?.focus();
    }
    function update(event) {
        const el = event.target;
        if (!el.name || (el.type === 'number') !== (event.type === 'change'))
            return;
        if (el.name === 'preset')
            cfg = { ...cfg, preset: el.value, ...PRESETS[el.value] };
        else
            cfg = settings({ ...cfg, [el.name]: el.type === 'checkbox' ? el.checked : el.value });
        paint();
        onChange(cfg);
    }
    form.addEventListener('input', update);
    form.addEventListener('change', update);
    document.querySelector('#close').addEventListener('click', hide);
    document.querySelector('#restart').addEventListener('click', () => {
        onReset();
        hide();
    });
    document.querySelector('#breeze').addEventListener('click', () => {
        onBreeze();
        hide();
    });
    dialog.addEventListener('click', ev => {
        if (ev.target === dialog) {
            const b = dialog.getBoundingClientRect();
            if (ev.clientX < b.left || ev.clientX > b.right || ev.clientY < b.top || ev.clientY > b.bottom)
                hide();
        }
    });
    document.addEventListener('keydown', ev => {
        if (document.querySelector('#quick')?.open)
            return;
        if (ev.metaKey || ev.altKey || ev.ctrlKey || ev.repeat)
            return;
        if (dialog.open && (ev.target instanceof HTMLInputElement || ev.target instanceof HTMLSelectElement))
            return;
        if (ev.key.toLowerCase() === 's' || ev.key === ',') {
            ev.preventDefault();
            if (dialog.open)
                hide();
            else
                show();
        }
    });
    return { show, hide, sync(v) { cfg = v; } };
}
