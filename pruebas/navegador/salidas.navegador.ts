/**
 * Las salidas en columnas, en las hojas del libro: ninguna fila se parte, cada número queda debajo de su cabecera, la
 * hoja no se mueve de lado, la letra se lee y lo que se copia es lo que escribió el programa. La que no cabe se dobla,
 * y al tocar el doblez se abre entera.
 */
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { z } from 'zod';
import { servirCarpeta } from '#herramientas/auditoria/navegador/servidor.ts';
import type { Servidor } from '#herramientas/auditoria/navegador/servidor.ts';
import { construir } from '../construccion/construir.ts';

/** Lo que hace falta de lo que guardó cada ejemplo. */
const GUARDADO = z.object({ pasos: z.array(z.object({ id: z.string(), salida: z.string().optional() })) });

const RAIZ = new URL('../../', import.meta.url);
/** De todas las formas: con pestañas, con un párrafo encima, con renglones vacíos, larga, de tres letras y de doscientas. */
const SALIDAS = [
  ['swisstables/ataque', 'cpp'],
  ['del-archivo-al-proceso/mapa', 'ejecutar'],
  ['arboles-equilibrados/saltos', 'contar'],
  ['coma-flotante/el-decimo', 'ejecutar'],
  ['representacion-intermedia/ssa', 'flujo'],
  ['trabajos-del-fotograma/linea', 'solapar'],
  ['clausuras/en-python', 'instrucciones'],
  ['llamadas-y-pila/llamada-final', 'salto'],
  ['fisica-de-cuerpos-rigidos/libro', 'ejecutar'],
  ['paginas-enormes/la-primera-escritura', 'ejecutar'],
  ['protocolos-de-la-web/http2', 'servidor'],
  ['hilos/pilas', 'traza'],
  ['sistemas-de-archivos/disco-de-64-bloques', 'huella'],
] as const;
const VENTANAS = [
  { width: 320, height: 640 },
  { width: 390, height: 844 },
  { width: 1366, height: 768 },
] as const;
const PARRAFO = 'Un párrafo del capítulo, para que cada salida empiece a una altura distinta de la hoja. ';

test.describe.configure({ mode: 'serial', timeout: 180_000 });
let servidor: Servidor;
test.beforeAll(async () => {
  test.setTimeout(600_000);
  const capitulo = [
    "import { evidencia } from '#ui/composicion/libro.ts';",
    "import { entregarEvidencia } from '#ui/evidencia/almacen.ts';",
    '',
    'export const entregada = entregarEvidencia(evidencia);',
    '',
    ...SALIDAS.map(
      ([ejemplo, paso], cual) =>
        `${PARRAFO.repeat(1 + ((cual * 5) % 9))}\n\n<Salida ejemplo="${ejemplo}" paso="${paso}" />\n`,
    ),
  ].join('\n');
  const { bien, avisos } = await construir('salidas', { 'v2/procesos.mdx': capitulo });
  expect(bien, avisos).toBe(true);
  servidor = await servirCarpeta(fileURLToPath(new URL('.cache/construccion/salidas/dist/', RAIZ)));
});
test.afterAll(() => servidor.cerrar());

async function abrir(pagina: Page, ventana: { width: number; height: number }): Promise<void> {
  await pagina.setViewportSize(ventana);
  await pagina.goto(`${servidor.origen}/libro/procesos/`);
  await pagina.evaluate(() => document.fonts.ready);
  await expect(pagina.locator('[data-aviso]')).toHaveText(/^Página/u);
}

/** Lo que está mal en cada tabla, tal y como se ve en la página. */
const defectos = (pagina: Page): Promise<readonly string[]> =>
  pagina.evaluate(() => {
    const BLANCOS = /\s/u;
    /** Dónde se ve cada letra de una fila, contada en columnas de un terminal. */
    const letrasDe = (fila: Element): ReadonlyMap<number, DOMRect> => {
      const sitios = new Map<number, DOMRect>();
      const textos = document.createTreeWalker(fila, NodeFilter.SHOW_TEXT);
      const rango = document.createRange();
      let columna = 0;
      for (let nodo = textos.nextNode(); nodo !== null; nodo = textos.nextNode()) {
        const texto = nodo.nodeValue ?? '';
        for (let i = 0; i < texto.length;) {
          const letra = String.fromCodePoint(texto.codePointAt(i) ?? 0);
          rango.setStart(nodo, i);
          rango.setEnd(nodo, i + letra.length);
          if (!BLANCOS.test(letra)) sitios.set(columna, rango.getBoundingClientRect());
          columna += letra === '\t' ? 8 - (columna % 8) : 1;
          i += letra.length;
        }
      }
      return sitios;
    };
    return [...document.querySelectorAll<HTMLElement>('.hojas > .paginas .salida')].flatMap((figura) => {
      const quien = figura.dataset['ejemplo'] ?? '';
      const mal: string[] = [];
      for (const texto of figura.querySelectorAll<HTMLElement>('.salida-texto')) {
        const letra = Number.parseFloat(getComputedStyle(texto).fontSize);
        if (letra < 10.99) mal.push(`${quien}: la letra mide ${letra} px`);
        const filas = [...texto.querySelectorAll<HTMLElement>('.sl[data-fila]')];
        const renglon = Number.parseFloat(getComputedStyle(texto).lineHeight);
        const porColumna = new Map<number, number>();
        for (const fila of filas) {
          const caja = fila.getBoundingClientRect();
          if (fila.getClientRects().length > 1 || caja.height > renglon * 1.2)
            mal.push(`${quien}: se parte «${fila.textContent.trim()}»`);
          for (const [columna, { left }] of letrasDe(fila)) {
            const desde = left - caja.left;
            const antes = porColumna.get(columna) ?? desde;
            if (Math.abs(antes - desde) > 0.75)
              mal.push(`${quien}: la columna ${columna} baila en «${fila.textContent.trim()}»`);
            porColumna.set(columna, antes);
          }
        }
        // Lo que se sale sin doblez se pierde.
        const doblez = texto.querySelector<HTMLElement>('.sl-doblez');
        const [fila] = filas;
        const ancha = Math.max(0, ...porColumna.values()) + letra / 2;
        if (fila !== undefined && ancha > fila.clientWidth + 1 && (doblez === null || doblez.inert))
          mal.push(`${quien}: no cabe y no está doblada`);
      }
      return mal;
    });
  });

for (const ventana of VENTANAS) {
  test(`ninguna fila se parte ni se descoloca a ${ventana.width} de ancho`, async ({ page }) => {
    await abrir(page, ventana);
    expect(await defectos(page)).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      ventana.width,
    );
  });
}

/** Cuántos pliegos dice el libro que tiene y en cuál está lo último que se lee. */
const pliegos = (pagina: Page): Promise<{ readonly dice: number; readonly tiene: number }> =>
  pagina.locator('.hojas > .paginas').evaluate((hoja) => {
    const principio = hoja.getBoundingClientRect().left - hoja.scrollLeft;
    const bordes = [...hoja.children].flatMap((pieza) => [...pieza.getClientRects()]);
    const ultimo = Math.max(...bordes.map(({ right }) => right - principio));
    const enPliegos = (hasta: number): number => Math.ceil((hasta - 1) / hoja.clientWidth);
    return { dice: enPliegos(hoja.scrollWidth), tiene: enPliegos(ultimo) };
  });

for (const ventana of VENTANAS) {
  test(`el libro no cuenta páginas de más por una tabla, a ${ventana.width} de ancho`, async ({ page }) => {
    await abrir(page, ventana);
    const { dice, tiene } = await pliegos(page);
    expect(dice).toBe(tiene);
    // El doblez de una tabla que cabe tampoco asoma: se queda en el borde de su renglón.
    const fuera = await page.locator('.hojas > .paginas .sl-doblez').evaluateAll(
      (dobleces) =>
        dobleces.filter((doblez) => {
          const renglon = doblez.parentElement?.getBoundingClientRect();
          return renglon !== undefined && doblez.getBoundingClientRect().right > renglon.right + 0.5;
        }).length,
    );
    expect(fuera).toBe(0);
  });
}

test('lo que no cabe se abre entero en su hoja, y al cerrarla se vuelve al doblez', async ({ page }) => {
  await abrir(page, { width: 390, height: 844 });
  const figura = page.locator('.hojas > .paginas .salida[data-ejemplo="swisstables/ataque"]');
  await figura.evaluate((una) => {
    una.id = 'la-del-ataque';
    location.hash = una.id;
  });
  const boton = figura.locator('.sl-doblez').first();
  await expect(boton).toBeInViewport();
  // Se toca el doblez dos filas más abajo que el botón.
  const fila = figura.locator('.sl[data-fila]').nth(3);
  const { width = 0 } = (await fila.boundingBox()) ?? {};
  await fila.click({ position: { x: width - 10, y: 8 } });
  const hoja = figura.locator('.hoja-suelta');
  await expect(hoja).toBeVisible();
  await expect(hoja).not.toHaveAttribute('data-abriendose');
  const caja = await hoja.boundingBox();
  expect(caja?.x).toBeGreaterThanOrEqual(0);
  expect((caja?.x ?? 0) + (caja?.width ?? 0)).toBeLessThanOrEqual(390);
  expect((caja?.y ?? 0) + (caja?.height ?? 0)).toBeLessThanOrEqual(844);
  const marco = hoja.locator('.hoja-suelta-marco');
  expect(await marco.evaluate((uno) => uno.scrollWidth - uno.clientWidth)).toBeLessThanOrEqual(1);
  await page.keyboard.press('Escape');
  await expect(hoja).toBeHidden();
  await expect(boton).toBeFocused();
});

test('al copiar una tabla sale lo que escribió el programa, con todos sus blancos', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await abrir(page, { width: 390, height: 844 });
  for (const [ejemplo, paso] of SALIDAS) {
    const guardado = GUARDADO.parse(
      JSON.parse(await readFile(new URL(`ejemplos/${ejemplo}/resultados.json`, RAIZ), 'utf8')),
    );
    const { salida = '' } = guardado.pasos.find(({ id }) => id === paso) ?? {};
    const texto = page.locator(`.hojas > .paginas .salida[data-ejemplo="${ejemplo}"] .salida-texto`).first();
    const lineas = await texto.locator('.sl').count();
    await texto.evaluate((uno) => {
      getSelection()?.selectAllChildren(uno);
    });
    await page.keyboard.press('ControlOrMeta+C');
    const copiado = await page.evaluate(() => navigator.clipboard.readText());
    expect(copiado.trimEnd(), ejemplo).toBe(salida.split('\n').slice(0, lineas).join('\n').trimEnd());
  }
});
