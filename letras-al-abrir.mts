// Temporal: qué regla obliga a repasar los estilos de medio libro, y si después de abrir se renuevan las letras.
import { chromium } from '@playwright/test';
import { servirCarpeta } from '#herramientas/auditoria/navegador/servidor.ts';
const servidor = await servirCarpeta(`${process.cwd()}/dist/`);
const b = await chromium.launch({ channel: 'chrome' });
for (const cap of process.argv.slice(2)) {
  const p = await b.newPage({ viewport: { width: 1350, height: 940 } }); const c = await p.context().newCDPSession(p);
  await p.addInitScript(() => { const L: string[] = []; Object.assign(globalThis, { L }); let caras = new Set<FontFace>(); const paso = (): void => { const s = new Set<FontFace>(); let n = 0; for (const f of document.fonts) { s.add(f); if (!caras.has(f)) n += 1; } if (n && document.querySelector('[data-libro][data-abierto]')) L.push(`${n}/${s.size}@${Math.round(performance.now())}`); caras = s; requestAnimationFrame(paso); }; paso(); });
  const s: any[] = []; c.on('Tracing.dataCollected', ({ value }) => s.push(...value)); const fin = new Promise((l) => c.once('Tracing.tracingComplete', l));
  await c.send('Tracing.start', { transferMode: 'ReportEvents', traceConfig: { includedCategories: ['devtools.timeline', 'disabled-by-default-devtools.timeline', 'disabled-by-default-devtools.timeline.stack', 'disabled-by-default-devtools.timeline.invalidationTracking'] } });
  await p.goto(`${servidor.origen}/libro/${cap}/`); await p.waitForSelector('[data-libro][data-abierto]'); await p.waitForTimeout(1500); await c.send('Tracing.end'); await fin; s.sort((q, r) => q.ts - r.ts);
  console.log('==', cap); console.log(`   letras renovadas: ${(await p.evaluate(() => (globalThis as any).L as string[])).join(' ') || 'ninguna'}`); let antes = 0;
  for (const x of s.filter((y) => y.name === 'UpdateLayoutTree' && (y.args.elementCount ?? 0) > 2500)) {
    const st = x.args.beginData?.stackTrace ?? []; const inv: Record<string, number> = {};
    for (const y of s) if (/(StyleInvalidator|ScheduleStyle|StyleRecalc)InvalidationTracking|StyleInvalidatorInvalidationTracking/u.test(y.name) && y.ts > antes && y.ts <= x.ts + x.dur) { const d = y.args.data; if (/subtree|Subtree|whole/u.test(JSON.stringify(d)) || /StyleRecalc/.test(y.name)) { const f = (d.stackTrace ?? [])[0]; const k = `${y.name.slice(0, 18)} ${d.reason} ${String(d.nodeName).slice(0, 50)} ${JSON.stringify(d.selectors ?? d.invalidationList ?? d.selectorPart ?? '').slice(0, 330)}${f ? ` por ${f.functionName}:${f.columnNumber}` : ''}`; inv[k] = (inv[k] ?? 0) + 1; } }
    antes = x.ts + x.dur;
    console.log(`   ESTILOS ${Math.round(x.dur / 1000)} ms ${x.args.elementCount} · ${st.slice(0, 3).map((f: any) => `${f.functionName}@${String(f.url).split('/').pop()!.slice(0, 12)}:${f.columnNumber}`).join(' < ')}`);
    for (const [k, v] of Object.entries(inv).sort((q, r) => Number(/hojas|paginas|libro/.test(r[0])) - Number(/hojas|paginas|libro/.test(q[0])) || r[1] - q[1]).slice(0, 7)) console.log(`   ESTILOS      ${v}× ${k}`);
  }
  await p.close();
}
await b.close(); await servidor.cerrar();
