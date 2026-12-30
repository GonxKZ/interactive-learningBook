// Temporal: quién obliga a colocar el capítulo, con el trozo de código, y qué hojas o estilos entran con el libro abierto.
import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { servirCarpeta } from '#herramientas/auditoria/navegador/servidor.ts';
const servidor = await servirCarpeta(`${process.cwd()}/dist/`);
const b = await chromium.launch({ channel: 'chrome' });
const texto = new Map<string, string[]>();
const trozo = (url: string, linea: number, col: number): string => { const r = new URL(url).pathname; if (!/\.js$/u.test(r)) return r; const l = texto.get(r) ?? readFileSync(`dist${r}`, 'utf8').split('\n'); texto.set(r, l); return `${r.split('/').pop()!.slice(0, 18)}: …${(l[linea - 1] ?? '').slice(Math.max(0, col - 110), col + 50)}…`; };
for (const cap of process.argv.slice(2)) {
  const p = await b.newPage({ viewport: { width: 1350, height: 940 } });
  const c = await p.context().newCDPSession(p);
  await p.addInitScript(() => {
    const L: string[] = []; Object.assign(globalThis, { L });
    const di = (que: string): void => { L.push(`${String(Math.round(performance.now()))} ${que}`); };
    let caras = new Set<FontFace>(); let hojas = 0;
    const mira = (): void => { const s = new Set<FontFace>(); let n = 0; for (const f of document.fonts) { s.add(f); if (!caras.has(f)) n += 1; } if (n) di(`caras nuevas ${n} de ${s.size}`); caras = s; if (document.styleSheets.length !== hojas) { hojas = document.styleSheets.length; di(`hojas ${hojas}`); } };
    const paso = (): void => { mira(); requestAnimationFrame(paso); }; paso();
    const sombra = Element.prototype.attachShadow; Element.prototype.attachShadow = function (o) { di(`sombra en ${this.nodeName}`); return sombra.call(this, o); };
    new MutationObserver((v) => { for (const m of v) { const abierto = document.querySelector('[data-libro][data-abierto]') !== null; if (m.type === 'childList' && abierto) for (const [k, l] of [['+', m.addedNodes], ['-', m.removedNodes]] as const) for (const n of l) if (n instanceof Element) { const e = n.matches('style,link') ? n : n.querySelector('style,link'); if (e) di(`${k} ${e.localName} en ${n.nodeName}.${n.getAttribute('class') ?? ''} ← ${(m.target as Element).nodeName}: ${(e.outerHTML).slice(0, 150)}`); } if (m.type === 'attributes' && m.target instanceof HTMLElement && (m.target.matches('html,body,[data-libro],.paginas') || m.target.matches('style,link'))) di(`atributo ${m.attributeName} en ${m.target.nodeName}.${m.target.className.slice(0, 20)}`); } }).observe(document, { subtree: true, attributes: true, childList: true });
  });
  const s: any[] = []; c.on('Tracing.dataCollected', ({ value }) => s.push(...value));
  const fin = new Promise((l) => c.once('Tracing.tracingComplete', l));
  await c.send('Tracing.start', { transferMode: 'ReportEvents', traceConfig: { includedCategories: ['devtools.timeline', 'disabled-by-default-devtools.timeline', 'disabled-by-default-devtools.timeline.stack', 'disabled-by-default-devtools.timeline.invalidationTracking', 'blink.user_timing'] } });
  await p.goto(`${servidor.origen}/libro/${cap}/`); await p.waitForTimeout(3000);
  await c.send('Tracing.end'); await fin; s.sort((q, r) => q.ts - r.ts);
  const nav = Math.min(...s.filter((x) => x.name === 'navigationStart' && x.args.data?.documentLoaderURL?.includes(cap)).map((x) => x.ts));
  console.log('==', cap); let antes = 0;
  for (const x of s.filter((y) => (y.name === 'Layout' || y.name === 'UpdateLayoutTree') && y.dur > 9000)) {
    const bd = x.args.beginData ?? {}; const m: Record<string, number> = {};
    for (const y of s) if (/InvalidationTracking/u.test(y.name) && y.ts < x.ts + x.dur && y.ts > antes) { const d = y.args.data; const k = `${y.name.replace('InvalidationTracking', '')}:${d.reason ?? ''}${d.extraData ? `(${String(d.extraData).slice(0, 30)})` : ''}${/Layout/.test(y.name) || m[`${d.reason}`] ? '' : ` ${String(d.nodeName ?? '').slice(0, 60)}`}`; m[k] = (m[k] ?? 0) + 1; }
    antes = x.ts + x.dur;
    console.log(`   ${x.name === 'Layout' ? 'COLOCAR ' : 'estilos'} en ${Math.round((x.ts - nav) / 1000)}, ${Math.round(x.dur / 1000)} ms, ${bd.dirtyObjects ?? x.args.elementCount} de ${bd.totalObjects ?? ''} · ${JSON.stringify(Object.entries(m).sort((q, r) => r[1] - q[1]).slice(0, 5)).slice(0, 420)}`);
    for (const f of (bd.stackTrace ?? []).slice(0, 2)) console.log(`        ${trozo(f.url, f.lineNumber, f.columnNumber)}`);
  }
  for (const x of (await p.evaluate(() => (globalThis as any).L as string[]))) console.log(`   ${x}`);
  await p.close();
}
await b.close(); await servidor.cerrar();
