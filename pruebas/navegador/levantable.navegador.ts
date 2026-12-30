/**
 * Una lámina dentro de su capítulo, abierto en Chrome, y lo que le cuesta al libro tenerla. Una lámina ocupa siempre
 * su página entera, así que ni pasar hojas la cambia a ella ni tocarla cambia de sitio el texto.
 */
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';
import { servirCarpeta } from '#herramientas/auditoria/navegador/servidor.ts';
import type { Servidor } from '#herramientas/auditoria/navegador/servidor.ts';
import { construir } from '../construccion/construir.ts';
import { cambiar, conElProcesador } from './modulos.ts';

const RAIZ = new URL('../../', import.meta.url);
const PARRAFO =
  'El condensador guarda la carga, la puerta deja pasar la corriente y la línea de bit la lleva hasta el amplificador. ';
const TEXTO = Array.from({ length: 14 }, () => PARRAFO.repeat(6)).join('\n\n');
/** Un título, el párrafo que presenta un listado y el listado, que se parte entre dos páginas. */
const LISTADO = `## El listado

${PARRAFO}

\`\`\`c
${Array.from({ length: 34 }, (_, i) => `int linea_${String(i)} = ${String(i)};`).join('\n')}
\`\`\``;
const LAMINA = '<Lamina id="lam-celda-dram" />';

const enMedio = (unos: readonly number[]): number => unos.toSorted((a, b) => a - b)[Math.floor(unos.length / 2)] ?? 0;

let servidor: Servidor;
test.beforeAll(async () => {
  // Con el equipo ocupado, construir el libro lleva varios minutos.
  test.setTimeout(600_000);
  const { bien, avisos } = await construir('levantable', {
    // La que cuenta con los números de quien lee.
    'v1/que-es-calcular.mdx': `${PARRAFO}\n\n<Lamina id="lam-tres-caras-de-euclides" recorrido="la-cuenta" />\n`,
  });
  expect(bien, avisos).toBe(true);
  servidor = await servirCarpeta(fileURLToPath(new URL('.cache/construccion/levantable/dist/', RAIZ)));
});
test.afterAll(() => servidor.cerrar());

/** Lo que pasa entre Intro y la respuesta pintada, hilo a hilo. */
async function contarTraza(browser: import('@playwright/test').Browser, _page: unknown, que: string): Promise<string> {
  const { traceEvents } = JSON.parse((await browser.stopTracing()).toString()) as { traceEvents: any[] };
  const hilos = new Map<string, string>();
  for (const e of traceEvents) if (e.name === 'thread_name') hilos.set(`${e.pid} ${e.tid}`, e.args.name);
  const marcas = traceEvents.filter((e) => e.cat.includes('user_timing'));
  const p = marcas.find((e) => e.name === 'pulsada').ts;
  const f = marcas.find((e) => e.name === 'pintada H3').ts;
  const ms = (ts: number): string => ((ts - p) / 1000).toFixed(0);
  const deInteres = marcas.filter((e) => e.ts >= p - 700_000 && e.ts <= f);
  const lineas: string[] = [];
  let [de, veces, desde, hasta] = ['', 0, 0, 0];
  const echar = (): void => { if (veces > 0) lineas.push(`${ms(desde)}${veces > 1 ? `…${ms(hasta)} (${String(veces)})` : ''} ${de}`); };
  for (const { name, ts } of deInteres) {
    if (name === de) { veces += 1; hasta = ts; continue; }
    echar(); [de, veces, desde, hasta] = [name, 1, ts, ts];
  }
  echar();
  const abiertos = new Map<string, any[]>();
  const largos: any[] = [];
  for (const e of traceEvents.toSorted((a, b) => a.ts - b.ts)) {
    const hilo = `${e.pid} ${e.tid}`;
    if (e.ph === 'X') largos.push({ ...e, hilo });
    if (e.ph === 'B') abiertos.set(hilo, [...(abiertos.get(hilo) ?? []), e]);
    if (e.ph === 'E') { const uno = abiertos.get(hilo)?.pop(); if (uno !== undefined) largos.push({ ...uno, dur: e.ts - uno.ts, hilo }); }
  }
  const QUE = /^(FireAnimationFrame|TimerFire|UpdateLayoutTree|Layout|PrePaint|Paint|Layerize|Commit|ActivateLayerTree|DrawFrame|RasterTask|ScheduledTask|SwapBuffers|Display::DrawAndSwap|SkiaRenderer::SwapBuffers|LayerTreeHostImpl::DrawLayers|ProxyImpl::ScheduledActionDraw|ProxyImpl::ScheduledActionActivateSyncTree|ProxyImpl::ScheduledActionCommit|FunctionCall|RunTask|GLES2::ReadPixels|WebGL)$/u;
  const deAhora = largos.filter((e) => QUE.test(e.name) && (e.dur > 1500 || /Swap|Draw|Activate/u.test(e.name)) && e.ts + e.dur > p && e.ts < Math.min(f, p + 230_000)).toSorted((a, b) => a.ts - b.ts);
  const sueltos = traceEvents.filter((e) => /^(DrawFrame|ActivateLayerTree|SwapBuffers|FramePresented|PipelineReporter)$/u.test(e.name) && e.ts > p && e.ts < p + 260_000).toSorted((a, b) => a.ts - b.ts);
  return [
    `TRAZA ${que}`,
    ...lineas.map((una) => `    ${una}`),
    '  PINTAR',
    ...deAhora.map((e) => `    ${ms(e.ts)} dura ${(e.dur / 1000).toFixed(1)} [${hilos.get(e.hilo) ?? e.hilo}] ${e.name} ${JSON.stringify(e.args ?? {}).slice(0, 90)}`),
    '  SUELTOS',
    ...sueltos.slice(0, 40).map((e) => `    ${ms(e.ts)} ${e.ph} [${hilos.get(`${e.pid} ${e.tid}`) ?? ''}] ${e.name} ${JSON.stringify(e.args ?? {}).slice(0, 220)}`),
  ].join('\n');
}

/** Se cumple cuando el dibujo deja de moverse. Aquí lo pinta el procesador, y cada imagen suya tarda cientos de milisegundos. */
const quieto = (): Promise<void> =>
  new Promise((listo) => {
    let [seguidas, antes] = [0, performance.now()];
    const otra = (ahora: number): void => {
      seguidas = ahora - antes < 40 ? seguidas + 1 : 0;
      antes = ahora;
      if (seguidas < 20) requestAnimationFrame(otra);
      else listo();
    };
    requestAnimationFrame(otra);
  });

/**
 * Con el procesador cuatro veces más lento, y pintando con él: es el peor caso, porque la primera imagen del dibujo
 * compite con lo que se lee. Lo primero que cambia es «Contar», que se ve pulsado, y después el título, con la respuesta.
 */
test('desde Intro hasta el primer cambio pasan menos de 50 milisegundos, y la respuesta llega enseguida', async ({
  page,
  browser,
}) => {
  test.setTimeout(240_000);
  await page.addInitScript(() => {
    for (const cual of ['drawElementsInstanced', 'drawArrays', 'drawElements', 'drawArraysInstanced', 'readPixels', 'clientWaitSync', 'finish'] as const) {
      const suyo = (WebGL2RenderingContext.prototype as any)[cual];
      (WebGL2RenderingContext.prototype as any)[cual] = function (...con: unknown[]) {
        performance.mark('gl ' + cual);
        return suyo.apply(this, con);
      };
    }
    const cuadro = (): void => { performance.mark('cuadro'); requestAnimationFrame(cuadro); };
    requestAnimationFrame(cuadro);
  });
  await conElProcesador(page);
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto(`${servidor.origen}/libro/que-es-calcular/#lam-tres-caras-de-euclides`);
  const lamina = page.locator('.levantable');
  const caso = page.locator('[data-caso-de="la-cuenta"]');
  const huecoDe = (cual: 'a' | 'b') => caso.locator(`[data-entrada="${cual}"]`);
  await expect(lamina).toHaveAttribute('data-viva', '');
  await page.getByRole('button', { name: 'Prueba con otros números' }).click();
  await expect(lamina).toHaveAttribute('data-en-el-aire', '', { timeout: 60_000 });
  const cliente = await page.context().newCDPSession(page);
  await cliente.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const tardan: { readonly primero: number; readonly respuesta: number }[] = [];
  for (const [a, b] of [
    [6765, 4181],
    [4181, 6765],
    [9999, 1],
    [-6765, -4181],
    [1071, 462],
  ] as const) {
    await browser.startTracing(page, { categories: ['devtools.timeline', 'disabled-by-default-devtools.timeline', 'blink.user_timing', 'toplevel', 'viz', 'cc', 'gpu', 'gpu.service', 'benchmark'] });
    await huecoDe('a').fill(String(a));
    await huecoDe('b').fill(String(b));
    // Nadie escribe otros dos números antes de que se vea la cuenta anterior.
    await expect(caso.locator('form')).not.toHaveAttribute('data-pulsado');
    // Al escribir se ha dejado de contar. Quien lee tarda en acabar más que el dibujo en llegar adonde iba.
    await page.evaluate(quieto);
    const cuenta = await page.evaluateHandle(() => {
      const [form, h3] = ['form', 'h3'].map((cual) =>
        document.querySelector(`[data-caso-de="la-cuenta"] ${cual}`),
      );
      if (form === null || form === undefined || h3 === null || h3 === undefined)
        throw new Error('No hay huecos');
      let pulsada = 0;
      addEventListener(
        'keydown',
        ({ timeStamp }) => {
          pulsada = timeStamp;
          performance.mark('pulsada');
        },
        { capture: true, once: true },
      );
      const alCambiar = (donde: Element, que: MutationObserverInit): Promise<number> =>
        new Promise((listo) => {
          new MutationObserver((_vistos, observador) => {
            observador.disconnect();
            performance.mark(`cambia ${donde.tagName}`);
            // Lo que se manda desde un fotograma llega cuando ya se ha pintado.
            requestAnimationFrame(() => {
              performance.mark(`en cuadro ${donde.tagName}`);
              void (globalThis as any).scheduler.postTask(() => { performance.mark(`con prisa ${donde.tagName}`); }, { priority: 'user-blocking' });
              const { port1, port2 } = new MessageChannel();
              port1.onmessage = () => {
                performance.mark(`pintada ${donde.tagName}`);
                listo(performance.now() - pulsada);
              };
              port2.postMessage(null);
            });
          }).observe(donde, que);
        });
      return {
        primero: alCambiar(form, { attributeFilter: ['data-pulsado'] }),
        respuesta: alCambiar(h3, { childList: true, subtree: true, characterData: true }),
      };
    });
    await huecoDe('b').press('Enter');
    tardan.push(
      await cuenta.evaluate(async ({ primero, respuesta }) => ({
        primero: await primero,
        respuesta: await respuesta,
      })),
    );
    console.log(await contarTraza(browser, page, `${String(a)} ${String(b)}`));
  }
  await cliente.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  const todas = tardan.map(({ primero, respuesta }) => `${primero.toFixed(0)} y ${respuesta.toFixed(0)}`);
  expect(enMedio(tardan.map(({ primero }) => primero)), todas.join(' · ')).toBeLessThan(50);
  expect(enMedio(tardan.map(({ respuesta }) => respuesta)), todas.join(' · ')).toBeLessThan(200);
});
