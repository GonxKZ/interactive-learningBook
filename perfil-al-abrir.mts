/** Temporal: qué ocupa el hilo principal al abrir un capítulo, desde que se pinta algo. */
import { chromium } from '@playwright/test';
import lighthouse from 'lighthouse';
import deOrdenador from 'lighthouse/core/config/desktop-config.js';
import { servir } from './servidor/servidor.ts';

const servidor = await servir({ sitio: process.env['SITIO'] ?? 'dist', puerto: 0, documentos: null }); await servidor.calentar(); const { origen } = servidor;
const PUERTO = 9333;
const b = await chromium.launch({ channel: 'chrome', args: [`--remote-debugging-port=${PUERTO}`] });
for (const cual of process.argv.slice(2)) {
  const url = `${origen}/libro/${cual}/`;
  const de: Record<string, number[]> = {};
  for (let i = 0; i < 3; i += 1) {
    const s = await lighthouse(url, { port: PUERTO, logLevel: 'error', output: 'json' }, deOrdenador);
    for (const k of ['total-blocking-time', 'largest-contentful-paint', 'first-contentful-paint', 'cumulative-layout-shift', 'interactive']) (de[k] ??= []).push(s!.lhr.audits[k]!.numericValue ?? -1);
    if (i === 2) console.log(`   largas: ${((s!.lhr.audits['long-tasks']?.details as any)?.items ?? []).map((x: any) => `${Math.round(x.duration)}@${Math.round(x.startTime)}`).join(' ')}`);
  }
  console.log(`== ${cual} · ${Object.entries(de).map(([k, v]) => `${k} ${v.map((x) => (x < 1 ? x.toFixed(3) : Math.round(x))).join('/')}`).join(' · ')}`);
  const p = await b.newPage({ viewport: { width: 1350, height: 940 } });
  const c = await p.context().newCDPSession(p); const s: any[] = [];
  c.on('Tracing.dataCollected', ({ value }) => s.push(...value));
  await c.send('Tracing.start', { transferMode: 'ReportEvents', categories: 'toplevel,devtools.timeline,disabled-by-default-devtools.timeline,disabled-by-default-devtools.timeline.stack,blink.user_timing,loading,v8.execute' } as never);
  await p.goto(url, { waitUntil: 'load' }); await p.waitForSelector('[data-libro][data-abierto]'); await p.waitForTimeout(2500);
  const fin = new Promise<void>((r) => c.once('Tracing.tracingComplete', () => r())); await c.send('Tracing.end'); await fin;
  s.sort((x, y) => x.ts - y.ts);
  const fcp = s.find((e) => e.name === 'firstContentfulPaint' && e.args?.frame); const hilo = `${fcp?.pid} ${fcp?.tid}`;
  const suyos = s.filter((e) => `${e.pid} ${e.tid}` === hilo); const t0 = s.find((e) => e.name === 'navigationStart' && e.pid === fcp?.pid && e.args?.data?.documentLoaderURL?.includes(cual))?.ts ?? suyos[0].ts;
  const ms = (x: number): string => ((x - t0) / 1000).toFixed(0);
  for (const e of s) if (['firstContentfulPaint', 'largestContentfulPaint::Candidate', 'MarkDOMContent', 'MarkLoad'].includes(e.name) && e.pid === fcp?.pid) console.log(`   ${ms(e.ts)} ${e.name}`);
  for (const t of suyos.filter((e) => /RunTask$/.test(e.name) && e.dur > 20_000)) {
    const dentro = suyos.filter((e) => e.ph === 'X' && e !== t && e.ts >= t.ts && e.ts + e.dur <= t.ts + t.dur);
    const suma = new Map<string, number>(); const lay: string[] = [];
    for (const e of dentro) { if (['Layout', 'UpdateLayoutTree', 'ParseHTML', 'EvaluateScript', 'FunctionCall', 'Paint', 'PrePaint', 'v8.compile', 'Layerize', 'Commit', 'ParseAuthorStyleSheet', 'MinorGC', 'MajorGC', 'v8.evaluateModule'].includes(e.name)) suma.set(e.name, (suma.get(e.name) ?? 0) + e.dur);
      if (e.name === 'Layout' && e.dur > 4000) { const d = e.args.beginData ?? {}; const x = d.stackTrace?.[0]; lay.push(`${(e.dur / 1000).toFixed(0)}(${d.dirtyObjects}/${d.totalObjects}${x ? ` ${x.functionName}@${String(x.url).split('/').pop()!.slice(0, 14)}` : ''})`); } }
    console.log(`   ${ms(t.ts)} tarea ${(t.dur / 1000).toFixed(0)}: ${[...suma].filter(([, v]) => v > 2000).sort((x, y) => y[1] - x[1]).map(([k, v]) => `${k} ${(v / 1000).toFixed(0)}`).join(', ')}${lay.length ? ` · ${lay.join(' ')}` : ''}`);
  }
  await p.close();
}
await b.close(); await servidor.cerrar();
