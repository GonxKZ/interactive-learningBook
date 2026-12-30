/**
 * El libro entero: la copia de cada página de cada capítulo, con el calco del PR y con el arreglado, línea a línea. Primero como
 * viene, y después con todo tocado y abierto. De usar y tirar.
 */
import { readdir, readFile } from 'node:fs/promises';
import { stripTypeScriptTypes } from 'node:module';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';
import { servirCarpeta } from '#herramientas/auditoria/navegador/servidor.ts';
import { construir, SIN_BIBLIOTECA } from '../construccion/construir.ts';
import { conReloj, enLaPagina } from './hoja-de-verdad.ts';

const RAIZ = new URL('../../', import.meta.url);
const VENTANAS = [
  { width: 1440, height: 900 },
  { width: 1366, height: 768 },
  { width: 390, height: 844 },
];
const CALCOS = { arreglo: 'src/ui/armazon/calco.ts' };
/** Un libro de unos pocos capítulos sale sin los listados, y hay que dárselos a cada uno. */
const LISTADOS = `import { evidencia } from '#ui/composicion/libro.ts';
import { entregarEvidencia } from '#ui/evidencia/almacen.ts';
export const entregada = entregarEvidencia(evidencia);

`;

for (const volumen of ['v1', 'v2', 'v3', 'v4', 'v5', 'v6', 'v7', 'v8'])
  for (const ventana of VENTANAS)
    test(`todo el libro: ${volumen} a ${ventana.width}`, async ({ page }) => {
      test.setTimeout(1_380_000);
      const carpeta = new URL(`contenido/${volumen}/`, RAIZ);
      const solo = process.env['SOLO'];
      const nombres = (await readdir(carpeta))
        .filter((uno) => uno.endsWith('.mdx') && (solo === undefined || uno === `${solo}.mdx`))
        .toSorted()
        .slice(volumen === 'v4' ? 36 : 0);
      test.skip(nombres.length === 0);
      const capitulos = Object.fromEntries(
        await Promise.all(
          nombres.map(async (uno) => [
            `${volumen}/${uno}`,
            LISTADOS + (await readFile(new URL(uno, carpeta), 'utf8')),
          ]),
        ),
      );
      const { bien, avisos } = await construir(`todo-${volumen}${solo ?? ''}`, capitulos, {
        ...SIN_BIBLIOTECA,
        ESTRATOS_BORRADOR: '1',
      });
      expect(bien, avisos).toBe(true);
      const servidor = await servirCarpeta(
        fileURLToPath(new URL(`.cache/construccion/todo-${volumen}${solo ?? ''}/dist/`, RAIZ)),
      );
      const calcos = await Promise.all(
        Object.entries(CALCOS).map(async ([cual, ruta]) => {
          const fuente = stripTypeScriptTypes(await readFile(new URL(ruta, RAIZ), 'utf8'));
          return `${fuente}\nwindow.calcos = { ...window.calcos, ${cual}: { calcar, medirBloques } };`;
        }),
      );
      await page.addInitScript(conReloj);
      await page.setViewportSize(ventana);
      const suman = { capitulos: 0, paginas: 0, listados: 0, arreglo: 0 };
      try {
        for (const uno of nombres) {
          const nombre = uno.replace('.mdx', '');
          await page.goto(`${servidor.origen}/libro/${nombre}/`);
          await page.evaluate(() => document.fonts.ready);
          await page.evaluate(enLaPagina);
          for (const content of calcos) await page.addScriptTag({ type: 'module', content });
          await page.waitForFunction(() => Object.keys(window.calcos ?? {}).length === 1);
          suman.capitulos += 1;
          suman.listados += await page.locator('.hojas > .paginas :is(.codigo, .salida)').count();
          for (const como of ['como viene', 'con todo tocado']) {
            if (como === 'con todo tocado') await page.evaluate(() => window.tocarTodo());
            for (const cual of ['arreglo'] as const) {
              const { paginas, malas, distintas } = await page.evaluate((c) => window.mirarTodas(c), cual);
              suman.paginas += paginas;
              suman[cual] += malas;
              if (malas === 0) continue;
              console.log(
                `   DISTINTA ${volumen}/${nombre} ${ventana.width}, ${como}, ${cual}: ${malas} de ${paginas} páginas`,
              );
              for (const una of distintas.slice(0, 6)) console.log(`      ${una}`);
            }
          }
        }
      } finally {
        console.log(`== TODO ${volumen} ${ventana.width}: ${JSON.stringify(suman)}`);
        await servidor.cerrar();
      }
      expect(suman.arreglo).toBe(0);
    });
