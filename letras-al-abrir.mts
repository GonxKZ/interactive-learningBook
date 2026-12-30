// Temporal: qué piezas quedan sucias entre una colocación del libro y la siguiente, y quién las ensucia.
import { chromium } from '@playwright/test';
import { servirCarpeta } from '#herramientas/auditoria/navegador/servidor.ts';
const servidor = await servirCarpeta(`${process.cwd()}/dist/`);
const b = await chromium.launch({ channel: 'chrome' });
for (const cap of process.argv.slice(2)) {
  const p = await b.newPage({ viewport: { width: 1350, height: 940 } }); const c = await p.context().newCDPSession(p);
  const s: any[] = []; c.on('Tracing.dataCollected', ({ value }) => s.push(...value)); const fin = new Promise((l) => c.once('Tracing.tracingComplete', l));
  await c.send('Tracing.start', { transferMode: 'ReportEvents', traceConfig: { includedCategories: ['devtools.timeline', 'disabled-by-default-devtools.timeline', 'disabled-by-default-devtools.timeline.stack', 'disabled-by-default-devtools.timeline.invalidationTracking'] } });
  await p.goto(`${servidor.origen}/libro/${cap}/`); await p.waitForSelector('[data-libro][data-abierto]'); await p.waitForTimeout(1500); await c.send('Tracing.end'); await fin; s.sort((q, r) => q.ts - r.ts);
  console.log('==', cap); let antes = 0;
  for (const x of s.filter((y) => y.name === 'Layout' && (y.args.beginData?.totalObjects ?? 0) > 5000)) {
    const st = x.args.beginData.stackTrace ?? []; const inv: Record<string, number> = {};
    for (const y of s) if (y.name === 'LayoutInvalidationTracking' && y.ts > antes && y.ts <= x.ts) { const d = y.args.data; const f = (d.stackTrace ?? [])[0]; const k = `${d.reason} ${String(d.nodeName).slice(0, 60)}${f ? ` por ${f.functionName}:${f.columnNumber}` : ''}`; inv[k] = (inv[k] ?? 0) + 1; }
    antes = x.ts + x.dur;
    console.log(`SUCIO ${Math.round(x.dur / 1000)} ms ${x.args.beginData.dirtyObjects} de ${x.args.beginData.totalObjects} · ${st.slice(0, 4).map((f: any) => `${f.functionName}@${String(f.url).split('/').pop()!.slice(0, 12)}:${f.columnNumber}`).join(' < ')}`);
    for (const [k, v] of Object.entries(inv).sort((q, r) => r[1] - q[1]).slice(0, 9)) console.log(`SUCIO      ${v}× ${k}`);
  }
  await p.close();
}
await b.close(); await servidor.cerrar();
