// Temporal: ¿renuevan las letras los enlaces que añade el cargador al pedir un módulo?
import { chromium } from '@playwright/test';
import { servirCarpeta } from '#herramientas/auditoria/navegador/servidor.ts';
const servidor = await servirCarpeta(`${process.cwd()}/dist/`);
const b = await chromium.launch({ channel: 'chrome' }); console.log(`   Chrome ${b.version()}`);
for (const cap of process.argv.slice(2)) for (const modo of ['normal', 'sin-enlaces', 'enlace-antes', 'enlace-al-final']) {
  const salen: string[] = [];
  for (let i = 0; i < 5; i += 1) {
    const p = await b.newPage({ viewport: { width: 1350, height: 940 } });
    await p.addInitScript((cual) => {
      const L: string[] = []; Object.assign(globalThis, { L }); let caras = new Set<FontFace>();
      const mira = (): void => { const s = new Set<FontFace>(); let n = 0; for (const f of document.fonts) { s.add(f); if (!caras.has(f)) n += 1; } if (n && document.querySelector('[data-libro][data-abierto]')) L.push(`${n}/${s.size}@${Math.round(performance.now())}`); caras = s; };
      const paso = (): void => { mira(); requestAnimationFrame(paso); }; paso();
      const suyo = Node.prototype.appendChild;
      if (cual === 'sin-enlaces' || cual === 'enlace-al-final') Node.prototype.appendChild = function (n) { if (n instanceof HTMLLinkElement && n.rel === 'modulepreload' && this === document.head) return cual === 'sin-enlaces' ? n : suyo.call(document.body, n) as typeof n; return suyo.call(this, n) as typeof n; };
      if (cual === 'enlace-antes') document.addEventListener('DOMContentLoaded', () => { const l = document.createElement('link'); l.rel = 'modulepreload'; l.href = '/_astro/x.js'; document.head.append(l); }, { capture: true });
    }, modo);
    await p.goto(`${servidor.origen}/libro/${cap}/`); await p.waitForSelector('[data-libro][data-abierto]'); await p.waitForTimeout(1500);
    salen.push((await p.evaluate(() => (globalThis as any).L as string[])).join(' ') || '—'); await p.close();
  }
  console.log(`   ${cap} · ${modo}: ${salen.join(' | ')}`);
}
await b.close(); await servidor.cerrar();
