export type Point = {
    x: number;
    y: number;
};
export type Lane = 'land' | 'water' | 'air';
export type Travel = Lane | 'amphibious';
export type Rarity = 'common' | 'uncommon' | 'rare' | 'very-rare' | 'exceptional';
export type Weather = 'clear' | 'partly-cloudy' | 'overcast' | 'breeze' | 'drizzle' | 'rain' | 'mist';
export type Species = {
    id: number;
    name: string;
    heightDm: number;
    habitats: string[];
    rarity: Rarity;
    size: number;
    speed: number;
    period: string;
    weather: string;
    social: number;
    special: string;
    primary?: string;
    flightMargin?: number;
    appearance?: 'extraordinary';
    abilities: string[];
    visit: [
        number,
        number
    ];
    cooldown: number;
    art: string;
};
export type Frame = {
    file: string;
    w: number;
    h: number;
    frames: number;
    dirs: number;
    anchorX: number;
    anchorY: number;
    feet?: number[];
    surfaceCut?: number;
    durations: number[];
};
export type SheetSet = {
    walk: Frame;
    idle?: Frame;
    sleep?: Frame;
    shiny?: Frame;
    fly?: Frame;
    shinyFly?: Frame;
    shinyIdle?: Frame;
    shinySleep?: Frame;
    rearUp?: Frame;
    shinyRearUp?: Frame;
    swim?: Frame;
    shinySwim?: Frame;
    dance?: Frame;
    shinyDance?: Frame;
};
export type Sheets = Record<string, SheetSet>;
export type Rect = [
    number,
    number,
    number,
    number
];
export type Prop = Point & {
    k: string;
    visual?: string;
};
export type MapData = {
    width: number;
    height: number;
    cell: number;
    grid: string[];
    water: [
        number,
        number
    ][][];
    props: Prop[];
    flowers: [
        number,
        number,
        number
    ][];
    atlas: Record<string, {
        base: Rect;
        crown?: Rect;
    }>;
    deck: Rect;
    berries: [
        number,
        number
    ][];
    grass: Rect[];
    perches: [
        number,
        number
    ][];
    waterfall: Rect;
    rockRows?: ([number, number] | null)[];
};
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
export const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x));
export const asPoint = (v: [
    number,
    number
]): Point => ({ x: v[0], y: v[1] });
