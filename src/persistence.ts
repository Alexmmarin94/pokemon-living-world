import { cleanHabitat, type HabitatState } from './environment.js';
import { DAY_MINUTES, type Settings } from './settings.js';
type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
const PREF = 'living-world.settings.v2', WORLD = 'living-world.habitat.v1';
export function read(storage: Store | undefined, key: string): unknown {
    try {
        const item = storage?.getItem(key);
        return item ? JSON.parse(item) : undefined;
    }
    catch {
        return undefined;
    }
}
export function readPrefs(storage?: Store) {
    const latest = read(storage, PREF);
    if (latest && typeof latest === 'object' && 'cycleMinutes' in latest && latest.cycleMinutes === 36 && !('clock' in latest))
        return { ...latest, cycleMinutes: DAY_MINUTES };
    if (latest)
        return latest;
    const old = read(storage, 'living-world.settings.v1');
    return old && typeof old === 'object' ? { ...old, time: 'cycle', hour: 10, cycleMinutes: DAY_MINUTES } : undefined;
}
export function readHabitat(storage: Store | undefined, seed: number, stamp: number) {
    const value = read(storage, WORLD) as {
        seed?: number;
        stamp?: number;
        habitat?: unknown;
        version?: number;
    } | undefined;
    if (!value || value.version !== 1 || value.seed !== seed || !Number.isFinite(value.stamp))
        return;
    const habitat = cleanHabitat(value.habitat);
    if (!habitat)
        return;
    return { habitat, offline: Math.max(0, Math.min(14400, (stamp - value.stamp!) / 1000)) };
}
export function savePrefs(storage: Store | undefined, cfg: Partial<Settings>) {
    try {
        storage?.setItem(PREF, JSON.stringify(cfg.cycleMinutes === 36 ? { ...cfg, clock: 'custom' } : cfg));
    }
    catch { /* Storage may be disabled in an embedded web view. */
    }
}
export function saveHabitat(storage: Store | undefined, seed: number, stamp: number, habitat: HabitatState) {
    try {
        storage?.setItem(WORLD, JSON.stringify({ version: 1, seed, stamp, habitat }));
    }
    catch { /* The habitat can still run in memory. */
    }
}
