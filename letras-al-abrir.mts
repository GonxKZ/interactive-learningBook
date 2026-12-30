// Temporal: qué letra llega cuando el libro ya está repartido, y qué obliga a colocar el capítulo entero.
import { chromium } from '@playwright/test';
import { servirCarpeta } from '#herramientas/auditoria/navegador/servidor.ts';
const servidor = await servirCarpeta(`${process.cwd()}/dist/`);
const b = await chromium.launch({ channel: 'chrome' });
for (const cap of process.argv.slice(2)) {
  const p = await b.newPage({ viewport: { width: 1350, height: 940 } });
  const c = await p.context().newCDPSession(p);
  await p.addInitScript(() => {
    const L: string[] = []; Object.assign(globalThis, { L });
    const di = (que: string): void => { L.push(`${String(Math.round(performance.now()))} ${que}`); };
    document.fonts.addEventListener('loading', () => { di('empiezan'); });
    document.fonts.addEventListener('loadingdone', (e) => { di(`hechas ${String(e.fontfaces.length)}`); });
    const s = new Map<FontFace, string>();
    const mira = (): void => { for (const f of document.fonts) if (s.get(f) !== f.status) { if (f.status !== 'unloaded') di(`${f.status} ${f.family} ${f.weight} ${f.style} ${f.unicodeRange.slice(0, 14)}`); s.set(f, f.status); } };
    const paso = (): void => { mira(); requestAnimationFrame(paso); }; paso();
    new MutationObserver((v) => { for (const { target, attributeName } of v) if (target instanceof HTMLElement && target.matches('html, body, [data-libro], .paginas')) { mira(); di(`atributo ${attributeName ?? ''} en ${target.className.slice(0, 20)}`); } }).observe(document, { subtree: true, attributes: true });
  });
  const s: any[] = []; c.on('Tracing.dataCollected', ({ value }) => s.push(...value));
  const fin = new Promise((l) => c.once('Tracing.tracingComplete', l));
  await c.send('Tracing.start', { transferMode: 'ReportEvents', traceConfig: { includedCategories: ['devtools.timeline', 'disabled-by-default-devtools.timeline.invalidationTracking', 'blink.user_timing', 'loading', 'v8.execute', 'disabled-by-default-devtools.timeline'] } });
  await p.goto(`${servidor.origen}/libro/${cap}/`); await p.waitForTimeout(3000);
  await c.send('Tracing.end'); await fin;
  const nav = Math.min(...s.filter((x) => x.name === 'navigationStart' && x.args.data?.documentLoaderURL?.includes(cap)).map((x) => x.ts));
  console.log('==', cap);
  for (const x of s.filter((y) => y.name === 'Layout' && (y.args.beginData?.dirtyObjects ?? 0) > 3000).sort((q, r) => q.ts - r.ts)) {
    const m: Record<string, number> = {};
    for (const y of s) if (/InvalidationTracking/u.test(y.name) && y.ts < x.ts && y.ts > x.ts - 4e5) { const d = y.args.data; const k = `${y.name.replace('InvalidationTracking', '')}:${d.reason ?? ''}`; m[k] = (m[k] ?? 0) + 1; }
    console.log(`   colocación en ${Math.round((x.ts - nav) / 1000)}, ${Math.round(x.dur / 1000)} ms, ${x.args.beginData.dirtyObjects} piezas:`, JSON.stringify(Object.entries(m).sort((q, r) => r[1] - q[1]).slice(0, 4)));
  }
  s.sort((q, r) => q.ts - r.ts);
  const cambios = s.filter((y) => /InvalidationTracking/u.test(y.name) && y.args.data?.reason === 'Fonts changed').map((y) => y.ts);
  const golpes = cambios.filter((t, i) => i === 0 || t - (cambios[i - 1] ?? 0) > 5000);
  for (const t of golpes) {
    console.log(`   — letras cambiadas en ${Math.round((t - nav) / 1000)}`);
    const antes = s.filter((y) => y.ts > t - 60_000 && y.ts <= t && !/InvalidationTracking|^RunTask$|ThreadControllerImpl|SimpleWatcher|^(Paint|Layerize|Commit|PrePaint|HitTest|EventDispatch|BeginFrame|DrawFrame|NeedsBeginFrameChanged|SetLayerTreeId|ActivateLayerTree|RequestMainThreadFrame|DroppedFrame|IntersectionObserverController::computeIntersections|MinorGC|Animation|GPUTask|RasterTask|DecodeImage|UpdateLayer|CompositeLayers|v8\..*)$/u.test(y.name));
    for (const y of antes.slice(-28)) console.log(`      ${((y.ts - nav) / 1000).toFixed(1)} ${y.name} ${((y.dur ?? 0) / 1000).toFixed(1)} ${JSON.stringify(y.args.data ?? y.args.beginData ?? {}).slice(0, 170)}`);
  }
  for (const x of (await p.evaluate(() => (globalThis as any).L as string[]))) console.log(`   ${x}`);
  await p.close();
}
await b.close(); await servidor.cerrar();
