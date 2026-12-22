// @ts-check
/*
Plot "Building position": the building as a facade with windows (a
symbol only), standing on the x axis; in the field mode the field edges
as thin ticks instead of the windows. A label with the width stands
beside it. Shares the x range with the trough plot.
*/
import { applyFrame, setGlyph, TOOLS } from './theme.js';
import { BUILDING_Y_RANGE, X_RANGE } from './ranges.js';

/** @typedef {import('./theme.js').Theme} Theme */
/** @typedef {import('../model.js').Result} Result */

/** Width of a window and target distance between window axes [m]. */
const WINDOW = 1.5;
const BAY = 3;
/** Bottom and top of the two rows of windows, top of the wall and of the roof [-]. */
const ROWS = [[0.14, 0.34], [0.48, 0.68]];
const WALL_TOP = 0.8;
const ROOF_TOP = 0.88;

/**
 * Window axes between xL and xR: the windows always have the same size,
 * the number follows the width (one axis about every 3 m, at least one).
 * @param {number} xL  [m]
 * @param {number} xR  [m]
 * @returns {{x: number[], w: number}}  axes and width of a window [m]
 */
export function windowAxes(xL, xR) {
    const L = xR - xL;
    const n = Math.min(200, Math.max(1, Math.round(L / BAY)));
    return { x: Array.from({ length: n }, (_, k) => xL + (k + 0.5) * L / n), w: Math.min(WINDOW, L / 2) };
}

/**
 * Label beside the building, on the side with more room; shorter or
 * empty if it does not fit there.
 * @param {number} xL  [m]
 * @param {number} xR  [m]
 * @param {number} pxPerM  scale of the x axis [px/m]
 * @returns {{text: string, side: 'left' | 'right'}}
 */
export function buildingLabel(xL, xR, pxPerM) {
    const left = xL - X_RANGE[0];
    const right = X_RANGE[1] - xR;
    const side = right >= left ? 'right' : 'left';
    const room = Math.max(left, right) * pxPerM - 12;
    const texts = [`Building, L = ${Number((xR - xL).toFixed(2))} m`, 'Building'];
    // about 6.6 px per character at 12 px
    return { text: texts.find((t) => t.length * 6.6 <= room) ?? '', side };
}

/**
 * @param {any} B  window.Bokeh
 * @param {any} xRange  shared x range
 * @param {Theme} th
 */
export function createBuildingPlot(B, xRange, th) {
    const p = B.Plotting.figure({
        title: 'Building position',
        // height as in the earlier app
        height: 100,
        sizing_mode: 'stretch_width',
        x_range: xRange,
        y_range: new B.Range1d({ start: BUILDING_Y_RANGE[0], end: BUILDING_Y_RANGE[1] }),
        tools: TOOLS,
        toolbar_location: 'above',
    });
    p.toolbar.logo = null;
    p.yaxis.visible = false;
    p.ygrid.visible = false;

    const bar = new B.ColumnDataSource({ data: { left: [0], right: [1] } });
    const ticks = new B.ColumnDataSource({ data: { x: [] } });
    const rBar = p.quad({ left: { field: 'left' }, right: { field: 'right' }, bottom: 0, top: WALL_TOP,
                          source: bar, line_width: 1 });
    const rTicks = p.segment({ x0: { field: 'x' }, x1: { field: 'x' }, y0: 0, y1: WALL_TOP,
                               source: ticks, line_width: 1 });
    // same width as the wall: the edges are those of the calculation
    const rRoof = p.quad({ left: { field: 'left' }, right: { field: 'right' }, bottom: WALL_TOP, top: ROOF_TOP,
                           source: bar, line_width: 1 });
    const windows = new B.ColumnDataSource({ data: { left: [], right: [], bottom: [], top: [] } });
    const rWindows = p.quad({ left: { field: 'left' }, right: { field: 'right' }, bottom: { field: 'bottom' },
                              top: { field: 'top' }, source: windows, line_alpha: 0 });
    const label = new B.Label({ x: 0, y: 0.42, text: '', text_baseline: 'middle', text_font_size: '12px' });
    p.add_layout(label);
    /** @type {{xL: number, xR: number} | null} */
    let edges = null;
    function placeLabel() {
        if (!edges) return;
        const { text, side } = buildingLabel(edges.xL, edges.xR, (p.inner_width ?? 0) / (X_RANGE[1] - X_RANGE[0]));
        label.setv({
            text, x: side === 'right' ? edges.xR : edges.xL,
            x_offset: side === 'right' ? 8 : -8, text_align: side === 'right' ? 'left' : 'right',
        });
    }
    p.properties.inner_width.change.connect(placeLabel);

    /** @param {Theme} t */
    function setTheme(t) {
        applyFrame(B, p, t);
        setGlyph(rBar, { fill_color: t.building, line_color: t.building });
        rBar.glyph.fill_alpha = 0.6;
        setGlyph(rTicks, { line_color: t.bg });
        setGlyph(rRoof, { fill_color: t.building, line_color: t.building });
        setGlyph(rWindows, { fill_color: t.bg });
        label.setv({ text_color: t.text, text_font: t.font });
    }
    setTheme(th);

    /** @param {Result} r */
    function update(r) {
        const e = r.building.edges;
        const f = r.building.fields;
        bar.data = { left: [e.xL], right: [e.xR] };
        // interior field edges, only in the field mode
        ticks.data = { x: f.mode === 'fields' ? f.xa.slice(1) : [] };
        // no windows there: they could be taken for the fields
        const win = windowAxes(e.xL, e.xR);
        const quads = f.mode === 'fields' ? [] : ROWS.flatMap(([b, t]) => win.x.map((x) => ({ x, b, t })));
        windows.data = {
            left: quads.map((q) => q.x - win.w / 2), right: quads.map((q) => q.x + win.w / 2),
            bottom: quads.map((q) => q.b), top: quads.map((q) => q.t),
        };
        edges = { xL: e.xL, xR: e.xR };
        placeLabel();
    }

    return { plot: p, update, setTheme, windows, label };
}
