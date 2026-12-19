import { clamp } from './types.js';

export function contactPanel(closeNote: () => void) {
    const trigger = document.querySelector<HTMLButtonElement>('#contact-trigger');
    const dialog = document.querySelector<HTMLDialogElement>('#contact');
    if (!trigger || !dialog) return;
    trigger.hidden = false;

    // The map and the browser can be zoomed independently. Anchor the panel
    // to the envelope, then keep every link inside the visible screen.
    const position = () => {
        if (!dialog.open) return;
        const view = window.visualViewport, scale = view?.scale || 1;
        const gap = 6 / scale;
        const left = (view?.offsetLeft ?? 0) + gap, top = (view?.offsetTop ?? 0) + gap;
        const width = (view?.width ?? innerWidth) - gap * 2;
        const height = (view?.height ?? innerHeight) - gap * 2;
        dialog.style.width = Math.min(290, width * scale) + 'px';
        dialog.style.maxHeight = height * scale + 'px';
        dialog.style.transform = 'scale(' + 1 / scale + ')';
        const anchor = trigger.getBoundingClientRect(), box = dialog.getBoundingClientRect();
        dialog.style.left = clamp(anchor.right - box.width, left, left + width - box.width) + 'px';
        dialog.style.top = clamp(anchor.bottom + gap, top, top + height - box.height) + 'px';
    };
    trigger.onclick = () => {
        closeNote();
        trigger.setAttribute('aria-expanded', 'true');
        dialog.showModal();
        position();
    };
    dialog.querySelector('button')!.onclick = () => dialog.close();
    dialog.addEventListener('keydown', ev => ev.stopPropagation());
    dialog.addEventListener('click', ev => {
        if (ev.target !== dialog) return;
        const b = dialog.getBoundingClientRect();
        if (ev.clientX < b.left || ev.clientX > b.right || ev.clientY < b.top || ev.clientY > b.bottom)
            dialog.close();
    });
    dialog.addEventListener('close', () => {
        if (dialog.open) return;
        trigger.setAttribute('aria-expanded', 'false');
        trigger.focus({ preventScroll: true });
    });
    const update = () => { if (dialog.open) requestAnimationFrame(position); };
    window.visualViewport?.addEventListener('resize', update);
    window.visualViewport?.addEventListener('scroll', update);
    return position;
}
