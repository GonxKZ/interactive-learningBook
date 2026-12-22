/**
 * Todos los programas que se tocan, en las hojas del libro: cada línea se ve entera en alguna, el título va
 * siempre con las primeras, el que cabe en una hoja no se parte y las llaves siguen al otro lado del corte.
 * Salen de su carpeta, así que el que se escriba mañana se mira sin apuntarlo aquí.
 */
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { servirCarpeta } from '#herramientas/auditoria/navegador/servidor.ts';
import type { Servidor } from '#herramientas/auditoria/navegador/servidor.ts';
import { construir } from '../construccion/construir.ts';

const RAIZ = new URL('../../', import.meta.url);
const PROGRAMAS = readdirSync(fileURLToPath(new URL('contenido/disecciones', RAIZ)))
  .filter((archivo) => archivo.endsWith('.ts'))
  .map((archivo) => archivo.replace(/\.ts$/u, ''));
const VENTANAS = [
  { width: 1366, height: 768 },
  { width: 1440, height: 900 },
  { width: 390, height: 844 },
] as const;
const PARRAFO = 'Un párrafo del capítulo, para que cada programa empiece a una altura distinta de la hoja. ';

test.describe.configure({ mode: 'serial' });
let servidor: Servidor;
test.beforeAll(async () => {
  test.setTimeout(240_000);
  const capitulo = PROGRAMAS.map(
    (id, cual) => `${PARRAFO.repeat(1 + ((cual * 5) % 9))}\n\n<Diseccion id="${id}" />\n`,
  ).join('\n');
  const { bien, avisos } = await construir('programas', { 'v2/procesos.mdx': capitulo });
  expect(bien, avisos).toBe(true);
  servidor = await servirCarpeta(fileURLToPath(new URL('.cache/construccion/programas/dist/', RAIZ)));
});
test.afterAll(() => servidor.cerrar());

async function abrir(pagina: Page, ventana: (typeof VENTANAS)[number]): Promise<void> {
  await pagina.setViewportSize(ventana);
  await pagina.goto(`${servidor.origen}/libro/procesos/`);
  await pagina.evaluate(() => document.fonts.ready);
  await expect(pagina.locator('[data-aviso]')).toHaveText(/^Página/u);
}

/** Lo que está mal en cada programa. */
const defectos = (pagina: Page): Promise<readonly string[]> =>
  pagina.evaluate(() => {
    const paginas = document.querySelector<HTMLElement>('.hojas > .paginas');
    const libro = document.querySelector('[data-libro]');
    if (paginas === null || libro === null) throw new Error('No hay libro');
    const ancho = paginas.clientWidth / Number(getComputedStyle(libro).getPropertyValue('--hojas'));
    const estilo = getComputedStyle(paginas);
    const marco = paginas.getBoundingClientRect();
    const techo = marco.top + Number.parseFloat(estilo.paddingTop);
    const suelo = marco.bottom - Number.parseFloat(estilo.paddingBottom);
    const cajasDe = (cosa: Element): readonly DOMRect[] =>
      [...cosa.getClientRects()].filter(({ height }) => height > 1);
    const hojaDe = ({ left, width }: DOMRect): number =>
      Math.floor((left + width / 2 - marco.left + paginas.scrollLeft) / ancho);
    const altoDe = (cajas: readonly DOMRect[]): number =>
      cajas.reduce((suma, { height }) => suma + height, 0);

    return [...paginas.querySelectorAll<HTMLElement>('.diseccion')].flatMap((figura) => {
      const id = figura.dataset['diseccion'] ?? '';
      const titulo = figura.querySelector('.diseccion__cabecera');
      const programa = figura.querySelector('.diseccion__marco');
      const lineas = [...figura.querySelectorAll('.renglon')];
      if (titulo === null || programa === null || lineas.length === 0) return [`${id}: no hay programa`];
      const mal: string[] = [];

      const hojas = lineas.map((linea) => cajasDe(linea).map(hojaDe));
      for (const [cual, linea] of lineas.entries()) {
        const letras = document.createRange();
        letras.selectNodeContents(linea);
        const suya = `${id}, línea ${String(cual + 1)}`;
        if (hojas[cual]?.length !== 1) mal.push(`${suya}: está en ${String(hojas[cual]?.length)} hojas`);
        const caja = cajasDe(linea)[0];
        for (const { top, bottom, right } of letras.getClientRects()) {
          if (top < techo - 1 || bottom > suelo + 1) mal.push(`${suya}: cortada por arriba o por abajo`);
          if (caja !== undefined && right > caja.right + 1) mal.push(`${suya}: se sale por la derecha`);
        }
      }

      const suyas = hojas.map((hoja) => hoja[0]);
      const delTitulo = hojaDe(cajasDe(titulo).at(-1) ?? new DOMRect());
      const conElTitulo = suyas.filter((hoja) => hoja === delTitulo).length;
      if (conElTitulo < Math.min(2, lineas.length))
        mal.push(`${id}: el título va con ${String(conElTitulo)} líneas`);
      const enLaUltima = suyas.filter((hoja) => hoja === suyas.at(-1)).length;
      if (enLaUltima < Math.min(2, lineas.length)) mal.push(`${id}: una línea sola en la última hoja`);
      const alto = altoDe(cajasDe(titulo)) + altoDe(cajasDe(programa));
      if (new Set(suyas).size > 1 && alto < 0.9 * (suelo - techo))
        mal.push(`${id}: cabe en una hoja y está partido`);

      for (const llave of figura.querySelectorAll('.llave')) {
        const pieza = llave.parentElement;
        const [mide, debe] = [llave, pieza ?? llave].map((cosa) =>
          cajasDe(cosa).map((caja) => `${String(hojaDe(caja))}:${String(Math.round(caja.height / 3))}`),
        );
        if (mide?.join(' ') !== debe?.join(' ')) mal.push(`${id}: una llave no abraza su pieza`);
      }
      return [...new Set(mal)];
    });
  });

for (const ventana of VENTANAS) {
  test(`a ${ventana.width} × ${ventana.height} cada programa se lee entero, con su título`, async ({
    page,
  }) => {
    test.slow();
    await abrir(page, ventana);
    await expect(page.locator('.diseccion')).toHaveCount(PROGRAMAS.length);
    expect(await defectos(page)).toEqual([]);
  });
}

test('la nota de una pieza repartida en dos hojas se abre en la que se ha tocado', async ({ page }) => {
  test.slow();
  await abrir(page, VENTANAS[0]);
  // Un programa que empieza en la página izquierda y sigue en la derecha: se ven las dos partes a la vez.
  const pliego = await page.evaluate(() => {
    const paginas = document.querySelector<HTMLElement>('.hojas > .paginas');
    if (paginas === null) return null;
    const ancho = paginas.clientWidth / 2;
    const origen = paginas.getBoundingClientRect().left - paginas.scrollLeft;
    for (const llave of paginas.querySelectorAll('.llave')) {
      const hojas = [...llave.getClientRects()].map(({ left }) => Math.floor((left - origen) / ancho));
      const izquierda = hojas.findIndex((hoja, i) => hoja % 2 === 0 && hojas[i + 1] === hoja + 1);
      if (izquierda !== -1) {
        llave.setAttribute('data-de-prueba', String(izquierda));
        return (hojas[izquierda] ?? 0) / 2;
      }
    }
    return null;
  });
  test.skip(pliego === null, 'Ningún programa se reparte así en esta ventana');
  for (let pasadas = 0; pasadas < (pliego ?? 0); pasadas += 1) {
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('[data-aviso]')).toHaveText(
      new RegExp(`^Página ${String(2 * pasadas + 4)} de`, 'u'),
    );
  }
  await expect(page.locator('.vuelo')).toHaveCount(0);
  const llave = page.locator('[data-de-prueba]');
  for (const lado of [0, 1]) {
    const caja = await llave.evaluate((una, lado) => {
      const { left, top, height } =
        [...una.getClientRects()][Number(una.getAttribute('data-de-prueba')) + lado] ?? new DOMRect();
      return { x: left + 8, y: top + height / 2 };
    }, lado);
    await page.mouse.click(caja.x, caja.y);
    const nota = page.locator('.papelito:popover-open');
    await expect(nota).toBeVisible();
    const suya = await nota.boundingBox();
    const mitad = (page.viewportSize()?.width ?? 0) / 2;
    expect((suya?.x ?? 0) + (suya?.width ?? 0) / 2 > mitad).toBe(lado === 1);
    await page.keyboard.press('Escape');
    await expect(nota).toHaveCount(0);
  }
});
