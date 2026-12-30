// Temporal: las cuatro notas de Lighthouse y sus medidas, en un teléfono y en un ordenador.
import { chromium } from '@playwright/test';
import lighthouse from 'lighthouse';
import deOrdenador from 'lighthouse/core/config/desktop-config.js';
import { servir } from './servidor/servidor.ts';
const servidor = await servir({ sitio: process.env['SITIO'] ?? 'dist', puerto: 0, documentos: null }); await servidor.calentar();
const PUERTO = 9334; const b = await chromium.launch({ channel: 'chrome', args: [`--remote-debugging-port=${PUERTO}`] });
for (const cual of process.argv.slice(2)) for (const [modo, config] of [['teléfono', undefined], ['ordenador', deOrdenador]] as const) {
  let maquina = 0; const de: Record<string, number[]> = {}; const notas: Record<string, number[]> = {}; const mal = new Set<string>();
  for (let i = 0; i < 3; i += 1) {
    const s = await lighthouse(`${servidor.origen}/libro/${cual}/`, { port: PUERTO, logLevel: 'error', output: 'json' }, config);
    for (const k of ['total-blocking-time', 'largest-contentful-paint', 'first-contentful-paint', 'speed-index', 'cumulative-layout-shift']) (de[k] ??= []).push(s!.lhr.audits[k]!.numericValue ?? -1);
    maquina = s!.lhr.environment.benchmarkIndex;
    for (const [k, c] of Object.entries(s!.lhr.categories)) { (notas[k] ??= []).push(Math.round((c.score ?? 0) * 100)); if (k !== 'performance') for (const { id, weight } of c.auditRefs) { const a = s!.lhr.audits[id]!; if (weight > 0 && a.score !== null && a.score < 1) mal.add(`${id}: ${((a.details as any)?.items ?? []).slice(0, 3).map((x: any) => x.node?.selector ?? x.url ?? '').join(' | ').slice(0, 240)}`); } }
  }
  console.log(`   NOTAS ${cual} · ${modo} · ${Object.entries(notas).map(([k, v]) => `${k} ${v.join('/')}`).join(' · ')}`);
  console.log(`   MEDIDAS ${cual} · ${modo} · máquina ${Math.round(maquina)} · ${Object.entries(de).map(([k, v]) => `${k} ${v.map((x) => (x < 1 ? x.toFixed(3) : Math.round(x))).join('/')}`).join(' · ')}`);
  for (const m of mal) console.log(`   FALLA ${cual} · ${modo} · ${m}`);
}
await b.close(); await servidor.cerrar();
