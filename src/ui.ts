import { DEFAULTS, PRESETS, WEATHERS, isRain, restWeatherNotice, settings, plashURL, type Settings, type Preset } from './settings.js';
const weatherNames = ['Clear', 'Partly cloudy', 'Overcast', 'Breeze', 'Drizzle', 'Rain', 'Light mist'];
export function panel(initial: Settings, onChange: (v: Settings) => void, onReset: () => void, onBreeze: () => void) {
    const dialog = document.querySelector<HTMLDialogElement>('#settings')!;
    const form = document.querySelector<HTMLFormElement>('#options')!;
    const get = (name: string) => form.elements.namedItem(name) as HTMLInputElement | HTMLSelectElement;
    const credits = document.querySelector<HTMLAnchorElement>('#credits');
    const embedded = document.querySelector<HTMLTemplateElement>('#asset-credits')?.content.textContent;
    if (credits && embedded)
        credits.href = 'data:text/markdown;charset=utf-8,' + encodeURIComponent(embedded);
    const weather = get('weather') as HTMLSelectElement;
    const notice = document.querySelector<HTMLElement>('#rest-weather-notice')!;
    WEATHERS.forEach((v, i) => weather.add(new Option(weatherNames[i], v)));
    let cfg = initial;
    let previousFocus: HTMLElement | null = null;
    const link = document.querySelector<HTMLInputElement>('#wallpaper-link')!;
    const copy = document.querySelector<HTMLButtonElement>('#copy')!;
    const standalone = Boolean(window.__WORLD_FILES__);
    document.querySelector<HTMLElement>('#local-note')!.hidden = !standalone;
    link.addEventListener('click', () => link.select());
    copy.addEventListener('click', async () => {
        link.select();
        try {
            await navigator.clipboard.writeText(link.value);
            copy.textContent = 'Copied';
        }
        catch {
            link.focus();
            link.select();
            copy.textContent = 'Press ⌘C';
        }
    });
    function paint() {
        link.value = plashURL(cfg);
        copy.textContent = 'Copy';
        for (const key of Object.keys(DEFAULTS)) {
            const el = get(key);
            if (!el)
                continue;
            const val = cfg[key as keyof Settings];
            if (el instanceof HTMLInputElement && el.type === 'checkbox')
                el.checked = Boolean(val);
            else
                el.value = String(val);
            const output = form.querySelector<HTMLOutputElement>('output[data-for="' + key + '"]');
            if (output)
                output.value = key === 'hour' ? String(Math.floor(cfg.hour)).padStart(2, '0') + ':' + String(Math.round((cfg.hour % 1) * 60)).padStart(2, '0') : Number(val).toFixed(2) + '×';
        }
        for (const name of ['preset', 'density', 'speed', 'spawns', 'events', 'time']) get(name).disabled = cfg.rest;
        notice.hidden = true;
        if (cfg.rest && isRain(cfg.weather)) weather.value = 'clear';
        get('hour').disabled = cfg.rest || cfg.time === 'local';
        get('cycleMinutes').disabled = cfg.rest || cfg.time !== 'cycle';
        get('seasonDays').disabled = cfg.season !== 'auto';
    }
    let onReturn: (() => void) | undefined;
    function show(returnFocus?: () => void) {
        if (dialog.open)
            return;
        onReturn = returnFocus;
        previousFocus = document.activeElement as HTMLElement;
        paint();
        dialog.showModal();
        document.querySelector<HTMLButtonElement>('#close')?.focus();
    }
    function hide() {
        if (dialog.open)
            dialog.close();
    }
    dialog.addEventListener('close', () => {
        if (onReturn) onReturn();
        else {
            const target = previousFocus?.isConnected && previousFocus !== document.body
                ? previousFocus : document.querySelector<HTMLElement>('#quick-trigger');
            target?.focus({ preventScroll: true });
        }
        onReturn = undefined;
    });
    function update(event: Event) {
        const el = event.target as HTMLInputElement;
        if (!el.name || (el.type === 'number') !== (event.type === 'change'))
            return;
        if (cfg.rest && el.name === 'weather' && isRain(el.value)) {
            paint();
            notice.hidden = false;
            notice.textContent = restWeatherNotice;
            return;
        }
        if (el.name === 'preset')
            cfg = { ...cfg, preset: el.value as Preset, ...PRESETS[el.value as Preset] };
        else
            cfg = settings({ ...cfg, [el.name]: el.type === 'checkbox' ? el.checked : el.value });
        paint();
        onChange(cfg);
    }
    form.addEventListener('input', update);
    form.addEventListener('change', update);
    document.querySelector('#close')!.addEventListener('click', hide);
    document.querySelector('#restart')!.addEventListener('click', () => {
        onReset();
        hide();
    });
    document.querySelector('#breeze')!.addEventListener('click', () => {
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
        if (document.querySelector<HTMLDialogElement>('#quick')?.open) return;
        if (!cfg.shortcuts || ev.metaKey || ev.altKey || ev.ctrlKey || ev.repeat)
            return;
        if (ev.target instanceof HTMLElement && (ev.target.isContentEditable || ev.target.closest('input, select, textarea, [role=textbox]')))
            return;
        if (ev.key.toLowerCase() === 's' || ev.key === ',') {
            ev.preventDefault();
            if (dialog.open)
                hide();
            else
                show();
        }
    });
    return { show, hide, sync(v:Settings){cfg=v;} };
}
