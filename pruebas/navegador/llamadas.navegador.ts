/** Los números de las llamadas de un listado, en la página y en su copia. De usar y tirar. */
import { readFile } from 'node:fs/promises';
import { stripTypeScriptTypes } from 'node:module';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';
import { servirCarpeta } from '#herramientas/auditoria/navegador/servidor.ts';
import { construir, SIN_BIBLIOTECA } from '../construccion/construir.ts';
import { conReloj, enLaPagina } from './hoja-de-verdad.ts';

const RAIZ = new URL('../../', import.meta.url);
const LISTADOS = `import { evidencia } from '#ui/composicion/libro.ts';
import { entregarEvidencia } from '#ui/evidencia/almacen.ts';
export const entregada = entregarEvidencia(evidencia);

`;

for (const [nombre, pagina] of [
  ['generar-codigo', 18],
  ['analisis-de-flujo-de-datos', 20],
] as const)
  test(`las llamadas de ${nombre}`, async ({ page }, info) => {
    test.setTimeout(900_000);
    const { bien, avisos } = await construir(
      `llamadas-${nombre}`,
      { [`v3/${nombre}.mdx`]: LISTADOS + (await readFile(new URL(`contenido/v3/${nombre}.mdx`, RAIZ), 'utf8')) },
      { ...SIN_BIBLIOTECA, ESTRATOS_BORRADOR: '1' },
    );
    expect(bien, avisos).toBe(true);
    const servidor = await servirCarpeta(fileURLToPath(new URL(`.cache/construccion/llamadas-${nombre}/dist/`, RAIZ)));
    const fuente = stripTypeScriptTypes(await readFile(new URL('src/ui/armazon/calco.ts', RAIZ), 'utf8'));
    await page.addInitScript(conReloj);
    await page.setViewportSize({ width: 390, height: 844 });
    try {
      await page.goto(`${servidor.origen}/libro/${nombre}/`);
      await page.evaluate(() => document.fonts.ready);
      await page.evaluate(enLaPagina);
      await page.addScriptTag({ type: 'module', content: `${fuente}\nwindow.calcos = { arreglo: { calcar, medirBloques } };` });
      await page.waitForFunction(() => Object.keys(window.calcos ?? {}).length === 1);
      for (const p of [pagina - 1, pagina, pagina + 1]) {
        await page.evaluate((p) => {
          const paginas = document.querySelector<HTMLElement>('.hojas > .paginas')!;
          paginas.scrollTo({ left: (p - 1) * paginas.clientWidth, behavior: 'instant' });
        }, p);
        await page.waitForTimeout(400);
        await page.screenshot({ path: info.outputPath(`${nombre}-${p}-pagina.png`) });
        const dicho = await page.evaluate((p) => {
          const paginas = document.querySelector<HTMLElement>('.hojas > .paginas')!;
          const ancho = paginas.clientWidth;
          const marco = paginas.getBoundingClientRect();
          document.querySelector('.vuelo')?.remove();
          const donde = document.createElement('div');
          donde.className = 'vuelo';
          donde.style.cssText = 'position: absolute; inset: 0; z-index: 99; transform: none; clip-path: none';
          document.querySelector('.hojas')!.append(donde);
          const { calcar, medirBloques } = window.calcos['arreglo']!;
          const bloques = medirBloques(paginas, ancho);
          const cara = calcar(paginas, bloques, p, ancho, donde);
          cara.style.cssText = 'opacity: 1; background: #fff';
          const copia = cara.querySelector<HTMLElement>('.paginas')!;
          const mira = (raiz: Element, x0: number): string[] =>
            [...raiz.querySelectorAll('.linea-llamada')].flatMap((uno) => {
              const linea = uno.closest('.linea')!;
              const [r] = uno.getClientRects();
              const [l] = linea.getClientRects();
              if (r === undefined || l === undefined) return [];
              const q = Math.floor((l.left - x0) / ancho) + 1;
              return q >= p - 1 && q <= p + 1
                ? [`    pág ${q} «${(uno.textContent ?? '').trim()}» llamada ${(r.left - marco.left).toFixed(1)}, línea ${(l.left - marco.left).toFixed(1)}+${l.width.toFixed(1)}, arriba ${(l.top - marco.top).toFixed(1)}`]
                : [];
            });
          const suyos = bloques.filter(({ desde, hasta }) => desde <= p && hasta >= p);
          const e = getComputedStyle(copia);
          return [
            `== página ${p}: ancho ${ancho}, scroll ${paginas.scrollLeft}`,
            ...suyos.map(({ desde, hasta, elemento }) => `  ${desde}-${hasta} ${elemento.localName}.${elemento.className.toString().split(' ')[0]} «${(elemento.textContent ?? '').trim().slice(0, 30).replace(/\s+/gu, ' ')}»`),
            '  EN LA PÁGINA',
            ...mira(paginas, marco.left - paginas.scrollLeft),
            `  EN LA COPIA: scroll ${copia.scrollLeft} de ${copia.scrollWidth}, ${copia.style.transform}, overflow ${e.overflowX}, ancho ${copia.clientWidth}, cara ${cara.scrollLeft}, vuelo ${donde.scrollLeft}`,
            ...mira(copia, marco.left - (p - 1) * ancho),
          ];
        }, p);
        for (const uno of dicho) console.log(uno);
        await page.waitForTimeout(300);
        await page.screenshot({ path: info.outputPath(`${nombre}-${p}-copia.png`) });
      }
    } finally {
      await servidor.cerrar();
    }
    expect('las fotos se suben si falla').toBe('');
  });
