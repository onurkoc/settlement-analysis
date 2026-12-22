// @ts-check
/*
Axis ranges of the plots. No DOM, no Bokeh.
*/

/*
Ranges of the building and trough plots: as in the earlier app
(Plot 13299 / 1017 and 13646 / 1175). The plots have no pan or zoom, so
the y axes of the trough plot grow if a tunnel or a curve would leave
the frame (troughRanges); otherwise no input changes them. The two y axes of the trough plot are fixed
so that y = 0 lies at (nearly) the same height on both: 149/179 =
0.8324 and 40/48 = 0.8333 of the height below zero, the values of the
earlier app.
*/

/** x range of the building and trough plots [m]. */
export const X_RANGE = Object.freeze(/** @type {[number, number]} */ ([-50, 50]));

/** y range of the building plot (the building stands on the x axis, y = 0) [-]. */
export const BUILDING_Y_RANGE = Object.freeze(/** @type {[number, number]} */ ([0, 1]));

/** Left axis of the trough plot, settlement and Sh [mm] (−0.149 … 0.03 m in the earlier app). */
export const TROUGH_Y_RANGE = Object.freeze(/** @type {[number, number]} */ ([-149, 30]));

/** Right axis of the trough plot, depth [m]. */
export const DEPTH_RANGE = Object.freeze(/** @type {[number, number]} */ ([-40, 8]));

/**
 * Largest width / height of the frame of the trough plot on the screen
 * (828 px / 461 px at the full plot width), rounded up.
 */
const FRAME_ASPECT = 1.85;

/**
 * Ranges of the two y axes of the trough plot: TROUGH_Y_RANGE and
 * DEPTH_RANGE as long as everything fits, otherwise the axis concerned is
 * extended in steps of 50 mm or 10 m. Both ends grow by the same factor,
 * so y = 0 keeps its height on both axes.
 *
 * The tunnel is a circle with the radius D/2 in x units. On the depth
 * axis it reaches D/2 · aspect · (depth span / x span) below −H, which
 * grows with the span: the lower end z must fulfil H + z·q <= z.
 * @param {{H: number, D: number}[]} tunnels  [m]
 * @param {number} sMax  largest settlement [mm]
 * @param {number} shMax  largest horizontal displacement, absolute [mm]
 * @returns {{y: [number, number], depth: [number, number]}}
 */
export function troughRanges(tunnels, sMax, shMax) {
    const [y0, y1] = TROUGH_Y_RANGE;
    const [z0, z1] = DEPTH_RANGE;
    const spanPerDepth = (z1 - z0) / -z0;
    const needZ = Math.max(...tunnels.map(({ H, D }) => {
        const q = D / 2 * FRAME_ASPECT * spanPerDepth / (X_RANGE[1] - X_RANGE[0]);
        return H / (1 - Math.min(q, 0.8));
    }));
    // Sh is drawn upwards too, where the axis is shorter
    const needY = Math.max(sMax, shMax * -y0 / y1);
    const z = needZ <= -z0 ? -z0 : 10 * Math.ceil(needZ / 10);
    const y = needY <= -y0 ? -y0 : 50 * Math.ceil(1.02 * needY / 50);
    return { y: [-y, y1 * (y / -y0)], depth: [-z, z1 * (z / -z0)] };
}

/**
 * Fraction of the height below zero, for checks.
 * @param {number} lo
 * @param {number} hi
 */
export function zeroFraction(lo, hi) {
    return -lo / (hi - lo);
}

/**
 * Ranges of the damage plot [×10⁻³]: 0 ... 7 and 0 ... 4 as in Cording
 * et al. (2010), Fig. 2, extended if a field lies outside. Both start
 * a little below 0, so a marker at β = 0 or ε_L,eff = 0 is not cut.
 * @param {number[]} beta  [-]
 * @param {number[]} epsLEff  [-]
 * @returns {{x: [number, number], y: [number, number]}}
 */
export function damageRanges(beta, epsLEff) {
    const bx = Math.max(0, ...beta) * 1000;
    const ey = Math.max(0, ...epsLEff) * 1000;
    const xe = Math.max(7, 1.1 * bx);
    const ye = Math.max(4, 1.1 * ey);
    return { x: [-0.02 * xe, xe], y: [-0.04 * ye, ye] };
}
