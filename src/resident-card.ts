import type { Resident } from './behaviour.js';
import { fieldNote } from './field-notes.js';
import type { BodyDrawing, Footprint } from './resident-picking.js';
import { noteLandscape, shinyBadge, type Habitat } from './note-art.js';
import type { Settings } from './settings.js';
import { clamp, type Point } from './types.js';

type Box = { left: number; top: number; right: number; bottom: number };

function overlap(a: Box, b: Box) {
    return Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) *
        Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
}

export function residentCard(canvas: HTMLCanvasElement) {
    let section: HTMLElement | undefined, title: HTMLElement, note: HTMLElement, shiny: HTMLButtonElement;
    let sceneArt: HTMLCanvasElement, portrait: HTMLCanvasElement;
    let selection: { at: Point; bodies: Footprint[]; species: number; habitat: Habitat } | undefined;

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
        // The card lives in screen coordinates, even under a native browser pinch.
        const cardScale = Math.min(1, 1 / pageScale);
        const scene = canvas.parentElement?.getBoundingClientRect() ?? map;
        const visible = Math.min(1, scene.width / Math.max(1, map.width), scene.height / Math.max(1, map.height));
        const preferredWidth = Math.min(222, width * .62 / cardScale);
        const compact = preferredWidth * (.85 + .15 * visible);
        section.style.width = compact + 'px';
        section.style.transform = cardScale === 1 ? '' : 'scale(' + cardScale + ')';
        // Give a long name room next to the magnifier without shrinking either hit target.
        title.style.fontSize = '';
        if (title.scrollWidth > title.clientWidth) {
            section.style.width = Math.min(preferredWidth, compact + title.scrollWidth - title.clientWidth + 1) + 'px';
            if (title.scrollWidth > title.clientWidth)
                title.style.fontSize = 1.1 * (title.clientWidth - 1) / title.scrollWidth + 'rem';
        }
        noteLandscape(sceneArt, selection.habitat);
        const xScale = map.width / canvas.width, yScale = map.height / canvas.height;
        const x = map.left + selection.at.x * xScale, y = map.top + selection.at.y * yScale;
        const bodies = selection.bodies.map(b => ({
            left: map.left + b.x * xScale, right: map.left + (b.x + b.width) * xScale,
            top: map.top + b.y * yScale, bottom: map.top + (b.y + b.height) * yScale,
            subject: b.subject
        }));
        const controls = Array.from(document.querySelectorAll<HTMLElement>('.corner:not([hidden])'),
            button => button.getBoundingClientRect());
        const own = bodies.filter(b => b.subject);
        const west = Math.min(x, ...own.map(b => b.left)) - gap;
        const east = Math.max(x, ...own.map(b => b.right)) + gap;
        const north = Math.min(y, ...own.map(b => b.top)) - gap;
        const south = Math.max(y, ...own.map(b => b.bottom)) + gap;
        const across = Math.max(west - left, left + width - east);
        const vertical = Math.max(north - top, top + height - south);
        // On narrow phones a shorter, scrollable note can leave both replies visible.
        let limit = Math.max(108 * cardScale, height * .48);
        if (across < section.getBoundingClientRect().width && vertical >= 128 * cardScale)
            limit = Math.min(limit, vertical);
        section.style.maxHeight = Math.min(height, limit) / cardScale + 'px';
        const card = section.getBoundingClientRect();
        if (note.scrollHeight > note.clientHeight) note.tabIndex = 0;
        else note.removeAttribute('tabindex');
        const beside = [
            [east, y - card.height / 2], [west - card.width, y - card.height / 2],
            [x - card.width / 2, north - card.height], [x - card.width / 2, south]
        ];
        let chosen: Box | undefined, best = Infinity;
        for (const [cx, cy] of beside) {
            const bx = clamp(cx, left, left + width - card.width), by = clamp(cy, top, top + height - card.height);
            const box = { left: bx, top: by, right: bx + card.width, bottom: by + card.height };
            // Favor keeping the subject and its neighbors exposed, including in cropped Fill views.
            const corners = controls.reduce((sum, b) => sum + overlap(box, b), 0);
            const cost = bodies.reduce((sum, b) => sum + overlap(box, b) * (b.subject ? 8 : 1), corners);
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

    function magnify(on: boolean) {
        shiny.setAttribute('aria-pressed', String(on));
        portrait.hidden = !on;
        note.style.visibility = on ? 'hidden' : '';
    }

    function open(resident: Resident, at: Point, bodies: Footprint[], lang: Settings['noteLanguage'],
        habitat: Habitat, drawing?: BodyDrawing) {
        if (!section) {
            section = document.createElement('section');
            section.id = 'resident-card';
            section.setAttribute('role', 'region');
            section.setAttribute('aria-labelledby', 'resident-name');
            section.setAttribute('aria-live', 'polite');
            section.setAttribute('aria-atomic', 'true');
            title = document.createElement('h2');
            title.id = 'resident-name';
            sceneArt = document.createElement('canvas');
            sceneArt.className = 'note-landscape';
            sceneArt.setAttribute('aria-hidden', 'true');
            shiny = document.createElement('button');
            shiny.type = 'button';
            shiny.className = 'resident-shiny';
            shiny.setAttribute('aria-label', 'Shiny · Magnify Pokémon');
            shiny.title = 'Shiny · Magnify Pokémon';
            const badge = document.createElement('canvas');
            shinyBadge(badge);
            shiny.append('Shiny', badge);
            shiny.addEventListener('click', () => magnify(!!portrait.hidden));
            const dismiss = document.createElement('button');
            dismiss.type = 'button';
            dismiss.className = 'note-close';
            dismiss.setAttribute('aria-label', 'Close field note');
            dismiss.textContent = '×';
            dismiss.addEventListener('click', close);
            const heading = document.createElement('header');
            const identity = document.createElement('div');
            identity.append(title, shiny);
            heading.append(sceneArt, identity, dismiss);
            note = document.createElement('p');
            note.className = 'resident-note';
            const body = document.createElement('div');
            body.className = 'note-body';
            portrait = document.createElement('canvas');
            portrait.className = 'note-portrait';
            portrait.setAttribute('role', 'img');
            body.append(note, portrait);
            section.append(heading, body);
            document.body.append(section);
        }
        title.textContent = resident.species.name;
        shiny.hidden = !resident.shiny;
        magnify(false);
        if (resident.shiny && drawing) {
            const { image, sx, sy, width, height } = drawing;
            portrait.width = width;
            portrait.height = height;
            portrait.getContext('2d')!.drawImage(image, sx, sy, width, height, 0, 0, width, height);
            portrait.setAttribute('aria-label', 'Shiny ' + resident.species.name);
        }
        section.dataset.habitat = habitat;
        section.dataset.species = String(resident.species.id);
        section.dataset.shiny = String(!!resident.shiny);
        section.hidden = false;
        selection = { at, bodies, species: resident.species.id, habitat };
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
