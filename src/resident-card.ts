import type { Resident } from './behaviour.js';
import { fieldNote } from './field-notes.js';
import type { Footprint } from './resident-picking.js';
import type { Settings } from './settings.js';
import { clamp, type Point } from './types.js';

type Box = { left: number; top: number; right: number; bottom: number };

function overlap(a: Box, b: Box) {
    return Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) *
        Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
}

export function residentCard(canvas: HTMLCanvasElement) {
    let section: HTMLElement | undefined, title: HTMLElement, note: HTMLElement, shiny: HTMLElement;
    let selection: { at: Point; bodies: Footprint[]; species: number } | undefined;

    function close() {
        selection = undefined;
        if (section) section.hidden = true;
    }

    function position() {
        if (!selection || !section) return;
        const view = window.visualViewport, map = canvas.getBoundingClientRect();
        const pageScale = view?.scale || 1, gap = 8 / pageScale;
        const left = (view?.offsetLeft ?? 0) + gap, top = (view?.offsetTop ?? 0) + gap;
        const width = Math.max(1, (view?.width ?? window.innerWidth) - 2 * gap);
        const height = Math.max(1, (view?.height ?? window.innerHeight) - 2 * gap);
        // Let text grow a little when the browser pinches in, while keeping room for the scene.
        const cardScale = Math.min(1, 1.15 / pageScale);
        const scene = canvas.parentElement?.getBoundingClientRect() ?? map;
        const visible = Math.min(1, scene.width / Math.max(1, map.width), scene.height / Math.max(1, map.height));
        const preferredWidth = Math.min(222, width * .62 / cardScale);
        section.style.width = preferredWidth * (.85 + .15 * visible) + 'px';
        section.style.maxHeight = Math.min(height / cardScale, Math.max(108, height * .48 / cardScale)) + 'px';
        section.style.transform = cardScale === 1 ? '' : 'scale(' + cardScale + ')';
        const card = section.getBoundingClientRect(), xScale = map.width / canvas.width, yScale = map.height / canvas.height;
        if (note.scrollHeight > note.clientHeight) note.tabIndex = 0;
        else note.removeAttribute('tabindex');
        const x = map.left + selection.at.x * xScale, y = map.top + selection.at.y * yScale;
        const bodies = selection.bodies.map(b => ({
            left: map.left + b.x * xScale, right: map.left + (b.x + b.width) * xScale,
            top: map.top + b.y * yScale, bottom: map.top + (b.y + b.height) * yScale,
            subject: b.subject
        }));
        const gear = document.querySelector<HTMLElement>('#quick-trigger');
        const control = gear && !gear.hidden ? gear.getBoundingClientRect() : undefined;
        const own = bodies.filter(b => b.subject);
        const beside = [
            [Math.max(x, ...own.map(b => b.right)) + gap, y - card.height / 2],
            [Math.min(x, ...own.map(b => b.left)) - gap - card.width, y - card.height / 2],
            [x - card.width / 2, Math.min(y, ...own.map(b => b.top)) - gap - card.height],
            [x - card.width / 2, Math.max(y, ...own.map(b => b.bottom)) + gap]
        ];
        let chosen: Box | undefined, best = Infinity;
        for (const [cx, cy] of beside) {
            const bx = clamp(cx, left, left + width - card.width), by = clamp(cy, top, top + height - card.height);
            const box = { left: bx, top: by, right: bx + card.width, bottom: by + card.height };
            // Favor keeping the subject and its neighbors exposed, including in cropped Fill views.
            const cost = bodies.reduce((sum, b) => sum + overlap(box, b) * (b.subject ? 8 : 1), control ? overlap(box, control) : 0);
            if (cost < best) { best = cost; chosen = box; }
        }
        if (chosen) {
            section.style.left = chosen.left + 'px';
            section.style.top = chosen.top + 'px';
        }
    }

    function language(value: Settings['noteLanguage']) {
        if (!selection) return;
        const text = fieldNote(selection.species, value);
        if (!text) { close(); return; }
        note.lang = value;
        note.textContent = text;
        note.scrollTop = 0;
        position();
    }

    function open(resident: Resident, at: Point, bodies: Footprint[], lang: Settings['noteLanguage']) {
        if (!section) {
            section = document.createElement('section');
            section.id = 'resident-card';
            section.setAttribute('role', 'region');
            section.setAttribute('aria-labelledby', 'resident-name');
            section.setAttribute('aria-live', 'polite');
            section.setAttribute('aria-atomic', 'true');
            title = document.createElement('h2');
            title.id = 'resident-name';
            shiny = document.createElement('span');
            shiny.className = 'resident-shiny';
            shiny.textContent = 'Shiny';
            const dismiss = document.createElement('button');
            dismiss.type = 'button';
            dismiss.setAttribute('aria-label', 'Close field note');
            dismiss.textContent = '×';
            dismiss.addEventListener('click', close);
            const heading = document.createElement('header');
            const identity = document.createElement('div');
            identity.append(title, shiny);
            heading.append(identity, dismiss);
            note = document.createElement('p');
            note.className = 'resident-note';
            section.append(heading, note);
            document.body.append(section);
        }
        title.textContent = resident.species.name;
        shiny.hidden = !resident.shiny;
        section.dataset.species = String(resident.species.id);
        section.dataset.shiny = String(!!resident.shiny);
        section.hidden = false;
        selection = { at, bodies, species: resident.species.id };
        language(lang);
    }

    const dismissOutside = (event: Event) => {
        if (selection && event.target !== canvas && !section!.contains(event.target as Node)) close();
    };
    document.addEventListener('pointerdown', dismissOutside, true);
    document.addEventListener('click', dismissOutside, true);
    document.addEventListener('focusin', event => {
        if (selection && (event.target as Element).closest('dialog[open]')) close();
    });
    document.addEventListener('keydown', event => {
        if (selection && event.key === 'Escape') close();
    });
    window.visualViewport?.addEventListener('resize', position);
    window.visualViewport?.addEventListener('scroll', position);
    return { open, close, position, language };
}
