import type { MomentId } from './signatures.js';

// Keep the v1.5 comparison fixed when adding a new witness or habitat variant.
export const originalCasts: Readonly<Record<MomentId, { leads: readonly number[]; partners: readonly number[] }>> = {
    'P-01': { leads: [25], partners: [172, 25] },
    'P-02': { leads: [311], partners: [312] },
    'P-03': { leads: [314], partners: [313] },
    'P-04': { leads: [840], partners: [714] },
    'P-05': { leads: [590], partners: [43, 280, 273, 152, 133, 285, 540] },
    'P-06': { leads: [161], partners: [161, 287, 831] },
    'P-07': { leads: [79], partners: [90] },
    'P-08': { leads: [270], partners: [595, 10, 194, 271, 272] },
    'P-09': { leads: [39, 517, 755], partners: [517, 446, 133, 25, 831, 152] },
    'P-10': { leads: [186], partners: [60, 186] },
    'P-11': { leads: [272], partners: [271, 270, 186] },
    'P-12': { leads: [393], partners: [311, 312, 7, 158] },
    'P-13': { leads: [751], partners: [751] },
    'P-14': { leads: [831, 363], partners: [179, 363, 831, 86] },
    'P-15': { leads: [226, 458, 131], partners: [223, 458, 147, 194] },
    'P-16': { leads: [196], partners: [133, 152, 252, 197] },
    'P-17': { leads: [333], partners: [334] },
    'P-18': { leads: [399], partners: [400] },
    'P-19': { leads: [767, 509, 827, 198], partners: [198, 509, 827, 767] },
    'P-20': { leads: [134], partners: [133, 183] },
    'P-21': { leads: [595, 736], partners: [179, 403, 25] },
    'P-22': { leads: [163], partners: [722] },
    'P-23': { leads: [280, 700], partners: [700, 280, 133, 152] },
    'P-24': { leads: [273], partners: [16, 43] },
    'P-25': { leads: [197], partners: [170, 171, 456, 120, 196, 133] },
    'P-26': { leads: [7, 656, 692], partners: [393, 656, 7, 692, 258] },
    'P-27': { leads: [501], partners: [341, 258] },
    'P-28': { leads: [35], partners: [35, 197, 133] },
    'P-29': { leads: [334], partners: [333] },
    'P-30': { leads: [746], partners: [746, 118, 456] },
    'P-31': { leads: [129], partners: [129, 194, 118] },
};

export function isExactCast(scene: string, lead: number, respondent: number) {
    const original = originalCasts[scene as MomentId];
    return !!original && original.leads.includes(lead) && original.partners.includes(respondent);
}
