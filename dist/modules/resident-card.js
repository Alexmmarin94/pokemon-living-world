import { fieldNote } from './field-notes.js';
import { clamp } from './types.js';
function overlap(a, b) {
    return Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) *
        Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
}
export function residentCard(canvas) {
    let section, title, note, shiny;
    let selection;
    function close() {
        selection = undefined;
        if (section)
            section.hidden = true;
    }
    function position() {
        if (!selection || !section)
            return;
        const view = window.visualViewport, map = canvas.getBoundingClientRect();
        const left = (view?.offsetLeft ?? 0) + 8, top = (view?.offsetTop ?? 0) + 8;
        const width = Math.max(1, (view?.width ?? window.innerWidth) - 16);
        const height = Math.max(1, (view?.height ?? window.innerHeight) - 16);
        section.style.maxWidth = width + 'px';
        section.style.maxHeight = height + 'px';
        const card = section.getBoundingClientRect(), xScale = map.width / canvas.width, yScale = map.height / canvas.height;
        const x = map.left + selection.at.x * xScale, y = map.top + selection.at.y * yScale;
        const bodies = selection.bodies.map(b => ({
            left: map.left + b.x * xScale, right: map.left + (b.x + b.width) * xScale,
            top: map.top + b.y * yScale, bottom: map.top + (b.y + b.height) * yScale,
            subject: b.subject
        }));
        const gear = document.querySelector('#quick-trigger');
        const control = gear && !gear.hidden ? gear.getBoundingClientRect() : undefined;
        const own = bodies.filter(b => b.subject), gap = 8;
        const beside = [
            [Math.max(x, ...own.map(b => b.right)) + gap, y - card.height / 2],
            [Math.min(x, ...own.map(b => b.left)) - gap - card.width, y - card.height / 2],
            [x - card.width / 2, Math.min(y, ...own.map(b => b.top)) - gap - card.height],
            [x - card.width / 2, Math.max(y, ...own.map(b => b.bottom)) + gap]
        ];
        let chosen, best = Infinity;
        for (const [cx, cy] of beside) {
            const bx = clamp(cx, left, left + width - card.width), by = clamp(cy, top, top + height - card.height);
            const box = { left: bx, top: by, right: bx + card.width, bottom: by + card.height };
            // Favor keeping the subject and its neighbors exposed, including in cropped Fill views.
            const cost = bodies.reduce((sum, b) => sum + overlap(box, b) * (b.subject ? 8 : 1), control ? overlap(box, control) : 0);
            if (cost < best) {
                best = cost;
                chosen = box;
            }
        }
        if (chosen) {
            section.style.left = chosen.left + 'px';
            section.style.top = chosen.top + 'px';
        }
    }
    function language(value) {
        if (!selection)
            return;
        const text = fieldNote(selection.species, value);
        if (!text) {
            close();
            return;
        }
        note.lang = value;
        note.textContent = text;
        position();
    }
    function open(resident, at, bodies, lang) {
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
            note = document.createElement('p');
            note.className = 'resident-note';
            section.append(title, shiny, dismiss, note);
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
    const dismissOutside = (event) => {
        if (selection && event.target !== canvas && !section.contains(event.target))
            close();
    };
    document.addEventListener('pointerdown', dismissOutside, true);
    document.addEventListener('click', dismissOutside, true);
    document.addEventListener('focusin', event => {
        if (selection && event.target.closest('dialog[open]'))
            close();
    });
    document.addEventListener('keydown', event => {
        if (selection && event.key === 'Escape')
            close();
    });
    window.visualViewport?.addEventListener('resize', position);
    window.visualViewport?.addEventListener('scroll', position);
    return { open, close, position, language };
}
