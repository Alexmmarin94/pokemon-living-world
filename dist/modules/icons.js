const ink = '#304558', gold = '#f7b743', lemon = '#ffe183', white = '#fffced', blue = '#63b4d4', rose = '#fb7963';
function path(d, fill = ink) { return '<path fill="' + fill + '" d="' + d + '"/>'; }
function shift(mark, x, y) { return '<g transform="translate(' + x + ' ' + y + ')">' + mark + '</g>'; }
const four = path('M2 0h1v2h2v1h-2v2h-1v-2H0V2h2z', gold);
const sky = path('M2 7h1V5h3V3h2V2h5v1h2v2h3v1h2v2h1v4h-2v1H3v-1H1V8h1z')
    + path('M3 8h1V6h3V4h2V3h3v1h2v2h3v1h2v2h1v2h-2v1H3v-1H2V9h1z', '#9fc4d6')
    + path('M4 8h1V6h2V5h2V4h3v1h2v2h3v1h2v2H3V9h1z', white);
const rays = path('M11 0h2v3h-2zM11 17h2v3h-2zM2 9h3v2H2zM19 9h3v2h-3zM4 2h2v2H4zM18 2h2v2h-2zM4 16h2v2H4zM18 16h2v2h-2z', gold);
const sun = path('M9 4h6v1h2v2h1v6h-1v2h-2v1H9v-1H7v-2H6V7h1V5h2z', '#935135')
    + path('M9 5h6v1h1v2h1v4h-1v2h-1v1H9v-1H8v-2H7V8h1V6h1z', gold)
    + path('M10 6h4v1h2v4h-1v1H8V8h2z', lemon) + path('M10 7h3v1h-2v2H9V8h1z', white);
const horizon = (dusk) => path('M11 1h2v3h-2zM4 5h2v2H4zM18 5h2v2h-2z', gold)
    + path('M5 12V9h1V7h2V6h2V5h4v1h2v1h2v2h1v3z', '#905139')
    + path('M6 12V9h2V7h2V6h4v1h2v2h2v3z', dusk ? rose : gold)
    + path('M9 8h1V7h3v2h-3v1H8V9h1z', dusk ? gold : lemon)
    + path('M2 12h20v2H2zM5 15h14v1H5zM9 17h6v1H9z', dusk ? '#a85773' : '#428693');
const drops = path('M7 14h2v2H8v2H6v-2h1zM16 14h2v2h-1v2h-2v-2h1z', '#3b94bf');
const shapes = {
    spring: path('M11 11h2v8h-2zM6 13h3v1h2v3H8v-1H6zM15 13h3v2h-2v1h-3v-2h2z', '#49845c')
        + path('M10 1h4v3h4v5h-3v3H9V9H6V4h4z', '#984864')
        + path('M11 2h2v3h4v3h-3v3h-4V8H7V5h4z', '#ff99ad') + path('M10 5h4v3h-4z', lemon) + path('M8 5h2v1H8z', white),
    autumn: path('M4 13h2V8h2V5h4V3h8v8h-2v3h-4v2H8v-1H6v3H4z', '#984935')
        + path('M7 12V8h2V6h4V4h6v6h-2v3h-4v2H8v-3z', '#f18441')
        + path('M6 14h2v-2h2v-2h2V8h2V6h2v2h-2v2h-2v2h-2v2H8v1H6z', lemon),
    winter: path('M11 1h2v18h-2zM4 5h3v2H4zM7 7h3v2H7zM9 9h6v2H9zM14 7h3v2h-3zM17 5h3v2h-3zM4 13h3v2H4zM7 11h3v2H7zM14 11h3v2h-3zM17 13h3v2h-3zM9 3h6v2H9zM9 15h6v2H9z', '#449dc4')
        + path('M11 9h2v2h-2zM4 7h2v2H4zM18 7h2v2h-2zM4 11h2v2H4zM18 11h2v2h-2z', '#abdfec'),
    gear: path('M9 0h6v3h2V2h2v1h1v1h1v2h-1v2h2v4h-2v2h1v2h-1v1h-1v1h-2v-1h-2v3H9v-3H7v1H5v-1H4v-1H3v-2h1v-2H2V8h2V6H3V4h1V3h1V2h2v1h2z')
        + path('M10 5h4v1h2v2h1v4h-1v2h-2v1h-4v-1H8v-2H7V8h1V6h2z', lemon) + path('M10 8h4v4h-4z'),
    auto: path('M17 2v3h-2V4H8v1H6v2H4v3h2V8h2V6h6v1h2v1h-2v2h6V3h-1V2zM7 18v-3h2v1h7v-1h2v-2h2v-3h-2v2h-2v2h-6v-1H8v-1h2v-2H4v7h1v1z', 'currentColor'),
    clear: rays + sun, dawn: horizon(false), dusk: horizon(true),
    night: path('M11 2h3V4h-2v6h2v2h5v-1h1v3h-2v2h-2v2H9v-1H7v-1H5v-2H4V7h1V5h2V4h2V3h2z')
        + path('M10 4h1v7h2v2h5v1h-2v2H9v-1H7v-2H6V7h1V6h2V5h1z', lemon) + shift(four, 16, 2),
    'partly-cloudy': shift(sun, 4, -3) + shift(sky, 0, 5),
    overcast: shift(sky, 3, 0) + shift(sky, -1, 4),
    drizzle: shift(sky, 1, 0) + drops, rain: shift(sky, 1, -1) + drops + path('M11 13h2v3h-1v3h-2v-3h1zM2 14h2v2H2zM20 15h2v2h-2z', blue),
    breeze: path('M4 6h10V4h-3V2h4v1h1v4h-1v1H4zM2 10h18V8h-2V6h3v1h1v4h-1v1H2zM5 14h12v4h-4v-2H5z', '#489cb4'),
    mist: shift(sky, 1, -2) + path('M3 12h7v2H3zM12 12h9v2h-9zM6 16h12v2H6z', '#799bad'),
    ball: path('M8 1h8v1h2v2h2v2h1v8h-1v2h-2v2h-2v1H8v-1H6v-2H4v-2H3V6h1V4h2V2h2z')
        + path('M8 3h8v1h2v2h1v3h-4V7H9v2H5V6h1V4h2z', rose)
        + path('M5 11h4v2h6v-2h4v3h-2v2h-2v1H9v-1H7v-2H5zM11 9h2v2h-2zM8 4h3v1H9v1H8z', white)
};
export function icon(name) {
    return '<svg class="q-icon" width="24" height="20" viewBox="0 0 24 20" shape-rendering="crispEdges" aria-hidden="true">' + shapes[name] + '</svg>';
}
