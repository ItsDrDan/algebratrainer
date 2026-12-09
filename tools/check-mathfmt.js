#!/usr/bin/env node
/* OpenStax-style variable check (shared games/brand/mathfmt.v1.js, display only).
   Loads index.html in jsdom (borrowed from labpractical/tools/check/node_modules, as run-checks.js does) and renders every variable
   name and both sides of every equation with and without ddMath. Fails if the text a student reads changes (ddMath.verify), if a
   concentration [ … ], pH/pOH, a word name (% yield, rate) or a subscript label is set in italic, or if a variable's letter is not italic.
   Usage: node tools/check-mathfmt.js */
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), SIB = path.join(ROOT, '..');
let jsdom; try { jsdom = require('jsdom'); } catch (e) { jsdom = require(path.join(SIB, 'labpractical', 'tools', 'check', 'node_modules', 'jsdom')); }
const M = require('../../games/brand/mathfmt.v1.js');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
let checks = 0, fails = 0, its = 0;
const ok = (c, m) => { checks++; if (!c) { fails++; if (fails < 30) console.log('FAIL  ' + m); } };
ok(html.includes('games/brand/mathfmt.v1.js'), 'index.html does not load mathfmt.v1.js');
const vc = new jsdom.VirtualConsole(); const errs = []; vc.on('jsdomError', e => errs.push(e.message));
const dom = new jsdom.JSDOM(html, { runScripts: 'dangerously', url: 'https://itsdrdan.github.io/algebratrainer/', virtualConsole: vc, pretendToBeVisual: true,
  beforeParse(w) { w.ddMath = M; w.eval(fs.readFileSync(path.join(SIB, 'games', 'brand', 'chemparse.v1.js'), 'utf8')); w.scrollTo = () => {}; w.HTMLElement.prototype.scrollIntoView = function () {}; } });
const w = dom.window, G = n => w.eval(n);
const both = f => { w.ddMath = undefined; const b = f(); w.ddMath = M; return [b, f()]; };
const names = new Set();
for (const q of G('EQ')) { for (const k in q.v) names.add(k); for (const k in q.c || {}) names.add(k); }
for (const n of names) {
  const [b, a] = both(() => G('disp')(n));
  const v = M.verify(b, a); ok(!v.length, `${n}: ${v.join('; ')}`);
  const word = n[0] === '[' || /^(pH|pOH|rate)$/.test(n) || /[ %]/.test(b);
  const it = [...a.matchAll(/<i class="dd-v">([^<]*)<\/i>/g)].map(m => m[1]); its += it.length;
  if (word) ok(!it.length, `${n}: a concentration, pH or word name is italic: ${a}`);
  else ok(it.length === 1 && !/<sub>[^<]*<i/.test(a) && /^(?:Δ|p)?<i class="dd-v">/.test(a), `${n}: expected one italic letter before any upright subscript: ${a}`);
}
for (const q of G('EQ')) for (const side of q.f.split(' = ')) {
  const [b, a] = both(() => G('rE')(G('parse')(side)));
  const v = M.verify(b, a); ok(!v.length, `${q.id}: ${v.join('; ')} :: ${side}`);
}
ok(!errs.length, 'page errors in jsdom: ' + errs.slice(0, 3).join(' | '));
console.log(`mathfmt: ${checks} checks on ${names.size} variables and ${G('EQ').length} equations, ${its} italic letters, ${fails} failing`);
process.exit(fails ? 1 : 0);
