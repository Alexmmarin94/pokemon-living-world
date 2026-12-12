import { clamp } from './types.js';
export const SEASONS = ['spring', 'summer', 'autumn', 'winter'];
export function cleanSeason(raw) {
    if (!raw || typeof raw !== 'object')
        return;
    const s = raw;
    if (!Number.isFinite(s.phase) || !Number.isFinite(s.stamp) || s.stamp < 0 || s.stamp > 4102444800000)
        return;
    return { phase: ((s.phase % 4) + 4) % 4, stamp: s.stamp };
}
export function seasonBlend(phase) {
    const whole = Math.floor(phase), fraction = phase - whole;
    const t = clamp((fraction - .8) / .2, 0, 1);
    return { from: SEASONS[whole % 4], to: SEASONS[(whole + 1) % 4], mix: t * t * (3 - 2 * t) };
}
export class Seasons {
    phase = 1;
    displayed = 1;
    stamp;
    preview;
    selection = 'auto';
    constructor(stamp, days, saved) {
        this.stamp = stamp;
        if (saved) {
            this.phase = this.displayed = saved.phase;
            // A corrupted future anchor must not freeze seasons indefinitely.
            this.stamp = saved.stamp > stamp + 86400000 ? stamp : saved.stamp;
            this.advance(stamp, days);
        }
    }
    advance(stamp, days) {
        if (!Number.isFinite(stamp) || stamp <= this.stamp)
            return;
        this.phase = (this.phase + (stamp - this.stamp) / (clamp(days, 1, 90) * 86400000)) % 4;
        this.stamp = stamp;
    }
    step(dt, stamp, days) {
        this.advance(stamp, days);
        const distance = ((this.phase - this.displayed + 6) % 4) - 2;
        this.displayed = (this.displayed + distance * Math.min(1, dt / 30) + 4) % 4;
    }
    get blend() {
        const fixed = this.preview ?? this.selection;
        return seasonBlend(fixed === 'auto' ? this.displayed : SEASONS.indexOf(fixed));
    }
    snapshot() { return { phase: this.phase, stamp: this.stamp }; }
}
export function surfaceWetness(value, seconds, rain, wind, sunshine) {
    const soak = rain / 50;
    const dry = (1 - rain) * (1 + sunshine * 1.1 + wind * .55) / 650;
    return clamp(value + seconds * (rain > .05 ? soak : -dry), 0, 1);
}
