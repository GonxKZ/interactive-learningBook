/**
 * Cuántas veces se le pide a Chrome que coloque el capítulo mientras se abre. Colocarlo es lo que más tarda, y mientras lo
 * hace no atiende a nadie. Cada vez que un guion cambia algo y enseguida pregunta cuánto mide otra cosa, Chrome tiene que
 * volver a hacerlo. Se cuenta en el sitio ya construido, que es lo que se publica, y se cuentan veces y no milisegundos,
 * que dependen de la máquina.
 */
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { z } from 'zod';
import { servirCarpeta } from '#herramientas/auditoria/navegador/servidor.ts';
import type { Servidor } from '#herramientas/auditoria/navegador/servidor.ts';

const SITIO = fileURLToPath(new URL('../../dist/', import.meta.url));
/** Uno con ecuaciones y láminas, otro con más texto que ninguno, y dos con Rayos X. */
const CAPITULOS = ['dram', 'coherencia', 'raii', 'memoria-virtual'].filter((uno) =>
  existsSync(`${SITIO}libro/${uno}/index.html`),
);
const VENTANAS = [
  { como: 'en un ordenador', viewport: { width: 1366, height: 768 } },
  { como: 'en un teléfono', viewport: { width: 390, height: 844 } },
];
/** Una para mirar dónde ha caído cada bloque, otra para ver cómo quedan las láminas en su sitio, y otra al ir a la página. */
const COMO_MUCHO = 3;

const Colocacion = z.object({
  name: z.literal('Layout'),
  args: z.object({
    beginData: z.object({
      totalObjects: z.number(),
      stackTrace: z.array(z.object({ functionName: z.string(), url: z.string() })).default([]),
    }),
  }),
});

/** Quién ha obligado a colocar el capítulo entero desde que se empieza a cargar hasta que se puede leer. */
async function quienesLoColocan(pagina: Page, direccion: string): Promise<readonly string[]> {
  const chrome = await pagina.context().newCDPSession(pagina);
  const sucesos: unknown[] = [];
  chrome.on('Tracing.dataCollected', ({ value }) => sucesos.push(...value));
  const acabada = new Promise((listo) => chrome.once('Tracing.tracingComplete', listo));
  await chrome.send('Tracing.start', {
    transferMode: 'ReportEvents',
    traceConfig: {
      includedCategories: ['devtools.timeline', 'disabled-by-default-devtools.timeline.stack'],
    },
  });
  await pagina.goto(direccion);
  await expect(pagina.locator('[data-libro]')).toHaveAttribute('data-abierto', '');
  await pagina.evaluate(async () => {
    await document.fonts.ready;
    for (let i = 0; i < 10; i += 1) await new Promise((listo) => requestAnimationFrame(listo));
  });
  await chrome.send('Tracing.end');
  await acabada;
  return sucesos.flatMap((suceso) => {
    const colocacion = Colocacion.safeParse(suceso);
    if (!colocacion.success) return [];
    const { totalObjects, stackTrace } = colocacion.data.args.beginData;
    const [quien] = stackTrace;
    // Sin guion detrás es la que hace Chrome antes de pintar. Con pocas piezas, la de antes de que llegue el texto.
    if (quien === undefined || totalObjects < 1000) return [];
    return [`${quien.functionName || 'sin nombre'}, en ${quien.url.split('/').at(-1)?.split('.')[0] ?? ''}`];
  });
}

test.skip(CAPITULOS.length === 0, 'El sitio no está construido: `pnpm build`');
let servidor: Servidor | null = null;
test.beforeAll(async () => {
  servidor = await servirCarpeta(SITIO);
});
test.afterAll(() => servidor?.cerrar());

for (const capitulo of CAPITULOS)
  for (const { como, viewport } of VENTANAS)
    test(`al abrir «${capitulo}» ${como}, ningún guion obliga a colocarlo una y otra vez`, async ({
      page,
    }) => {
      await page.setViewportSize(viewport);
      const quienes = await quienesLoColocan(page, `${servidor?.origen ?? ''}/libro/${capitulo}/`);
      expect(quienes.length, quienes.join('\n')).toBeLessThanOrEqual(COMO_MUCHO);
    });
