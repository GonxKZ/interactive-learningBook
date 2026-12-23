/**
 * Todos los programas que se tocan, en las hojas del libro: cada línea se ve entera en alguna, el título va
 * siempre con las primeras, el que cabe en una hoja no se parte y las llaves siguen al otro lado del corte.
 * Salen de su carpeta, así que el que se escriba mañana se mira sin apuntarlo aquí.
 */
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';
import type { Page, ViewportSize } from '@playwright/test';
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
  test.setTimeout(600_000);
  const capitulo = PROGRAMAS.map(
    (id, cual) => `${PARRAFO.repeat(1 + ((cual * 5) % 9))}\n\n<Diseccion id="${id}" />\n`,
  ).join('\n');
  const { bien, avisos } = await construir('programas', {
    'v2/procesos.mdx': capitulo,
    // Uno solo, para lo que obliga a componer el libro muchas veces.
    'v2/hilos.mdx': `${PARRAFO.repeat(3)}\n\n<Diseccion id="dis-primer-programa" />\n\n${PARRAFO.repeat(9)}\n`,
  });
  expect(bien, avisos).toBe(true);
  servidor = await servirCarpeta(fileURLToPath(new URL('.cache/construccion/programas/dist/', RAIZ)));
});
test.afterAll(() => servidor.cerrar());

async function abrir(pagina: Page, ventana: ViewportSize, capitulo = 'procesos'): Promise<void> {
  await pagina.setViewportSize(ventana);
  await pagina.goto(`${servidor.origen}/libro/${capitulo}/`);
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
      const pegadas = lineas.filter((linea) => getComputedStyle(linea).breakAfter === 'avoid').length;
      if (pegadas !== 1) mal.push(`${id}: ${String(pegadas)} líneas no se separan de la siguiente`);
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
  // Una pieza que empieza en la página izquierda y sigue en la derecha. Con el foco en ella, el libro se abre por ahí.
  const hay = await page.evaluate(() => {
    const paginas = document.querySelector<HTMLElement>('.hojas > .paginas');
    if (paginas === null) return false;
    const ancho = paginas.clientWidth / 2;
    const origen = paginas.getBoundingClientRect().left - paginas.scrollLeft;
    const partida = [...paginas.querySelectorAll('.llave')].find((llave) => {
      const [una = 0, otra = 0] = [...llave.getClientRects()].map(({ left }) =>
        Math.floor((left - origen) / ancho),
      );
      return una % 2 === 0 && otra === una + 1;
    });
    partida?.setAttribute('data-de-prueba', '');
    partida?.closest<HTMLElement>('.trozo')?.focus({ preventScroll: true });
    return partida !== undefined;
  });
  expect(hay, 'ningún programa empieza en una página izquierda y sigue en la derecha').toBe(true);
  const llave = page.locator('[data-de-prueba]');
  await expect(llave).toBeInViewport();
  const mitad = VENTANAS[0].width / 2;
  for (const lado of [0, 1]) {
    const [x, y] = await llave.evaluate((una, lado) => {
      const { left, top, height } = [...una.getClientRects()][lado] ?? new DOMRect();
      return [left + 8, top + height / 2] as const;
    }, lado);
    await page.mouse.click(x, y);
    const nota = page.locator('.papelito:popover-open');
    await expect(nota).toBeVisible();
    const caja = await nota.boundingBox();
    const centro = (caja?.x ?? 0) + (caja?.width ?? 0) / 2;
    expect(centro > mitad, `tocada en la página ${lado === 0 ? 'izquierda' : 'derecha'}`).toBe(lado === 1);
    await page.keyboard.press('Escape');
    await expect(nota).toHaveCount(0);
  }
});

test('en la segunda hoja de una pieza, tocarla abre su nota y no devuelve el libro a la primera', async ({
  page,
}) => {
  test.slow();
  await abrir(page, { width: 390, height: 844 });
  const pagina = page.locator('[data-aviso]');
  const alAbrir = (await pagina.textContent()) ?? '';
  const donde = await page.evaluate(() => {
    const paginas = document.querySelector<HTMLElement>('.hojas > .paginas');
    if (paginas === null) return null;
    const partida = [...paginas.querySelectorAll<HTMLElement>('.llave')].find(
      (llave) => llave.getClientRects().length > 1,
    );
    if (partida === undefined) return null;
    partida.dataset['dePrueba'] = '';
    const origen = paginas.getBoundingClientRect().left - paginas.scrollLeft;
    const segunda = partida.getClientRects()[1]?.left ?? 0;
    paginas.scrollLeft = Math.floor((segunda - origen) / paginas.clientWidth) * paginas.clientWidth;
    return partida.dataset['pieza'];
  });
  expect(donde ?? '', 'ninguna pieza ocupa dos hojas').not.toBe('');
  await expect(pagina).not.toHaveText(alAbrir);
  const antes = (await pagina.textContent()) ?? '';
  const punto = await page.locator('[data-de-prueba]').evaluate((llave) => {
    const caja = [...llave.getClientRects()].find(({ left }) => left >= 0 && left < innerWidth);
    return caja === undefined ? null : { x: caja.left + 8, y: caja.top + caja.height / 2 };
  });
  if (punto === null) throw new Error('La segunda mitad de la pieza no está a la vista');
  await page.mouse.click(punto.x, punto.y);
  await expect(page.locator('.papelito:popover-open')).toHaveAttribute('data-nota', donde ?? '');
  await expect(pagina).toHaveText(antes);
});

test('tocar la llave de dentro abre la de dentro, y la de fuera, la de fuera', async ({ page }) => {
  test.slow();
  await abrir(page, VENTANAS[0]);
  const programa = page
    .locator('diseccion-viva', { has: page.locator('.llave[data-pieza="programa"]') })
    .first();
  for (const pieza of ['main', 'programa']) {
    const llave = programa.locator(`.llave[data-pieza="${pieza}"]`);
    await llave.evaluate((una) => {
      una.closest<HTMLElement>('.trozo')?.focus();
    });
    await expect(llave).toBeInViewport();
    const [x, y] = await llave.evaluate((una) => {
      const { left, top, height } = [...una.getClientRects()].find((caja) => caja.left >= 0) ?? new DOMRect();
      return [left + 8, top + height / 2] as const;
    });
    await page.mouse.click(x, y);
    await expect(page.locator('.papelito:popover-open')).toHaveAttribute('data-nota', pieza);
    await page.keyboard.press('Escape');
  }
});

test('al girar el teléfono con una nota abierta, su pieza se sigue viendo o la nota se cierra', async ({
  page,
}) => {
  test.slow();
  const vertical = { width: 390, height: 844 };
  const tumbado = { width: 844, height: 390 };
  await abrir(page, vertical, 'hilos');
  const nota = page.locator('.papelito:popover-open');
  /** Si la nota está abierta, si se ve fuera de ella un renglón de la pieza. Una función entera nunca cabe toda. */
  const estado = (): Promise<string> =>
    page.evaluate(() => {
      const abierta = document.querySelector('.papelito:popover-open');
      if (abierta === null) return 'cerrada';
      const suya = abierta.getBoundingClientRect();
      const cajas = [...document.querySelectorAll('.trozo[data-elegida]')]
        .flatMap((pieza) => [...pieza.getClientRects()])
        .filter(({ left, right, width }) => width > 0 && right > 0 && left < innerWidth);
      const libre = cajas.some(({ left, right, top, bottom }) => {
        const renglon = Math.min(12, bottom - top);
        return (
          right <= suya.left ||
          left >= suya.right ||
          suya.top - Math.max(top, 0) >= renglon ||
          Math.min(bottom, innerHeight) - suya.bottom >= renglon
        );
      });
      return libre ? 'con su pieza' : 'sin su pieza';
    });
  // Se toca, y no se abre con el teclado: lo que se queda viejo al girar es dónde cayó el dedo.
  const lineas = page.locator('diseccion-viva').first().locator('.renglon:has(.trozo)');
  const cuantas = await lineas.count();
  for (const [antes, despues] of [
    [vertical, tumbado],
    [tumbado, vertical],
  ] as const)
    for (let cual = 0; cual < cuantas; cual += 3) {
      await page.setViewportSize(antes);
      // Al cambiar de tamaño el libro se recoloca, y eso puede cerrar una nota recién abierta: se vuelve a tocar.
      await expect(async () => {
        await lineas.nth(cual).locator('.trozo').first().click();
        await expect(nota).toBeVisible({ timeout: 1000 });
      }).toPass();
      await page.setViewportSize(despues);
      // El libro se recompone en el fotograma siguiente, y la nota detrás.
      await expect(page.locator('[data-libro]')).not.toHaveAttribute('data-pasando');
      await expect.poll(estado, `línea ${String(cual + 1)}`).not.toBe('sin su pieza');
      await page.keyboard.press('Escape');
    }
});

test('un enlace a una pieza abre el libro por ella, con su nota', async ({ page }) => {
  test.slow();
  await abrir(page, VENTANAS[0]);
  const pieza = await page.evaluate(() => {
    const notas = [...document.querySelectorAll<HTMLElement>('diseccion-viva .papelito[id]')];
    const nota = notas.at(-1);
    return nota === undefined ? null : { id: nota.id, nota: nota.dataset['nota'] ?? '' };
  });
  if (pieza === null) throw new Error('Ninguna nota tiene dirección');
  await page.goto('about:blank');
  await page.goto(`${servidor.origen}/libro/procesos/#${pieza.id}`);
  await expect(page.locator('.papelito:popover-open')).toHaveAttribute('data-nota', pieza.nota);
  const programa = page.locator('diseccion-viva', { has: page.locator(`[id="${pieza.id}"]`) });
  await expect(programa.locator(`.trozo[data-pieza="${pieza.nota}"]`).first()).toBeInViewport();
});
