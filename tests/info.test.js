// @ts-check
/*
Tab "Information" (app/info.js, app/index.html).
*/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { damageTableRows } from '../app/info.js';

const HTML = readFileSync(new URL('../app/index.html', import.meta.url), 'utf8');

test('damage table from DAMAGE_LIMITS', () => {
    assert.deepEqual(damageTableRows(), [
        ['0', 'Negligible', '0 – 0.05 %', '< 0.1 mm'],
        ['1', 'Very slight', '0.05 – 0.075 %', '< 1 mm'],
        ['2', 'Slight', '0.075 – 0.15 %', '1–5 mm'],
        ['3', 'Moderate', '0.15 – 0.3 %', '5–15 mm'],
        ['4–5', 'Severe to very severe', '≥ 0.3 %', '> 15 mm'],
    ]);
});

test('guide values after Fillibeck (2012): K ranges and volume loss formulas', () => {
    const table = (/** @type {string} */ id) => HTML.split(`id="${id}"`)[1].split('</table>')[0];
    assert.deepEqual([...table('k-fillibeck').matchAll(/<td>(0\.[0-9]+–0\.[0-9]+)<\/td>/g)].map((m) => m[1]),
                     ['0.25–0.5', '0.4–0.6', '0.3–0.6', '0.5–0.9']);
    const tex = [...table('vl-fillibeck').split('<tbody>')[1].matchAll(/data-tex="([^"]*)"/g)].map((m) => m[1]);
    assert.equal(tex.length, 8);
    /** value of a formula in the table @param {string} f @param {number} H @param {number} A @param {number} E */
    const value = (f, H, A, E) => {
        const js = f.replace(/\\dfrac\{(\d+)\}\{E\}/, '($1/E)').replace(/(\))\\,(\()/g, '$1*$2').replace(/\\,/g, '*')
            .replace(/\^\{(-[\d.]+)\}/, '**($1)');
        return Function('H', 'A', 'E', `return ${js};`)(H, A, E);
    };
    // worked example of the source: H = 16 m, E = 120 MN/m²: 0.49 % and 0.68 %
    assert.equal(value(tex[2], 16, 43, 120).toFixed(2), '0.49');
    assert.equal(value(tex[3], 16, 43, 120).toFixed(2), '0.68');
    // read from the diagrams of the source (Fig. 9 and 5)
    assert.ok(Math.abs(value(tex[0], 1, 3.5, 1) - 0.11) < 0.02 && Math.abs(value(tex[1], 1, 3.5, 1) - 0.37) < 0.03);
    assert.ok(Math.abs(value(tex[4], 20, 1, 100) - 0.63) < 0.02 && Math.abs(value(tex[5], 20, 1, 100) - 0.93) < 0.03);
    assert.ok(Math.abs(value(tex[6], 20, 1, 100) - 0.36) < 0.02);
});

// links a visitor can follow and the canonical address, not resources
const LINKS = [
    'https://cv.onurkoc.net',
    'https://apps.onurkoc.net',
    'https://apps.onurkoc.net/privacy',
    'https://www.linkedin.com/in/onur-koc-2ba17020/',
    'https://github.com/onurkoc/settlement-analysis/issues',
    'https://settlement.onurkoc.net/',
];

test('index.html: scripts, styles and images only from the own site', () => {
    for (const m of HTML.matchAll(/\b(src|href)="([^"]*)"/g)) {
        const [, attr, url] = m;
        if (attr === 'href' && LINKS.includes(url)) continue;   // link, not a resource
        assert.ok(!/^(https?:)?\/\//.test(url), `${attr}="${url}"`);
    }
});

test('index.html: all sources of the information tab, no e-mail address', () => {
    for (const name of ['Peck', "O'Reilly", 'Rankin', 'Boscardin', 'Burland', 'Mair', 'Franzius', 'Cording', 'Fillibeck']) {
        assert.ok(HTML.includes(name), name);
    }
    assert.ok(!/mailto:/i.test(HTML), 'no e-mail address');
    assert.match(HTML, /does not replace a project-specific assessment/);
});
