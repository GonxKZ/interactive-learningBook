/**
 * El taller de L dentro de un capítulo, abierto en Chrome. Ocupa su pliego y no cambia de tamaño, lo que se escribe
 * cambia todas las etapas y mueve las partículas, y se lee igual sin JavaScript y en papel.
 */
import { fileURLToPath } from 'node:url';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { servirCarpeta } from '#herramientas/auditoria/navegador/servidor.ts';
import type { Servidor } from '#herramientas/auditoria/navegador/servidor.ts';
import { construir } from '../construccion/construir.ts';

const PARRAFO =
  'Un compilador lee el programa de arriba abajo, lo parte en fichas, levanta con ellas un árbol y va dejando instrucciones para la máquina que lo ejecute. ';
const TEXTO = Array.from({ length: 9 }, () => PARRAFO.repeat(4)).join('\n\n');
const CAPITULO = `${TEXTO}

<TallerDeL programa="cuadrado" abierta="llvm" hojas={['fichas', 'arbol', 'pila', 'llvm', 'procesador', 'navegador']} />

${TEXTO}
`;

let servidor: Servidor;
test.beforeAll(async () => {
  // Con el equipo ocupado, construir el libro lleva varios minutos.
  test.setTimeout(600_000);
  const { bien, avisos } = await construir('taller-de-l', { 'v3/bajar-a-llvm.mdx': CAPITULO });
  expect(bien, avisos).toBe(true);
  const sitio = new URL('../../.cache/construccion/taller-de-l/dist/', import.meta.url);
  servidor = await servirCarpeta(fileURLToPath(sitio));
});
test.afterAll(() => servidor.cerrar());

const taller = (pagina: Page): Locator => pagina.locator('.hojas > .paginas > estratos-taller');
const programa = (pagina: Page): Locator => taller(pagina).locator('.tl-campo');
const etapa = (pagina: Page, cual: string): Locator => taller(pagina).locator(`[data-hoja="${cual}"]`);
const boton = (pagina: Page, name: string): Locator =>
  taller(pagina).getByRole('button', { name, exact: true });
const abre = (pagina: Page, cual: string): Locator => etapa(pagina, cual).locator('.tl-abre');
/** «Página 4 de 9», que es lo que oye quien no ve el libro. */
const lugar = (pagina: Page): Locator => pagina.locator('[data-aviso]');

/** Abre el capítulo por la página del taller y espera a que esté en marcha. Devuelve los fallos que vaya habiendo. */
async function abrir(pagina: Page, ventana = { width: 1366, height: 768 }): Promise<readonly string[]> {
  const fallos: string[] = [];
  pagina.on('pageerror', ({ message }) => fallos.push(message));
  pagina.on('console', (mensaje) => {
    if (mensaje.type() === 'error') fallos.push(mensaje.text());
  });
  await pagina.setViewportSize(ventana);
  await pagina.goto(`${servidor.origen}/libro/bajar-a-llvm/`);
  await llegar(pagina);
  return fallos;
}

async function llegar(pagina: Page): Promise<void> {
  await pagina.evaluate(async () => {
    await document.fonts.ready;
    document.querySelector('estratos-taller')?.setAttribute('id', 'el-taller');
    location.hash = 'el-taller';
  });
  await expect(taller(pagina)).toHaveAttribute('data-vivo', '');
  await expect(pagina.locator('.vuelo')).toHaveCount(0);
}

const dato = (pagina: Page, campo: string): Locator =>
  taller(pagina)
    .locator('.tl-datos tr', { has: pagina.getByRole('rowheader', { name: campo, exact: true }) })
    .locator('td')
    .first();

/** Dónde está cada parte del taller dentro del libro, y lo que se sale de ella. */
const sitios = (pagina: Page): Promise<{ partes: string[]; empieza: number; seSale: string[] }> =>
  taller(pagina).evaluate((nodo) => {
    const paginas = nodo.closest('.paginas');
    const libro = nodo.closest('[data-libro]');
    if (paginas === null || libro === null) throw new Error('El taller no está en el libro');
    const hojas = Number(getComputedStyle(libro).getPropertyValue('--hojas'));
    const ancho = paginas.clientWidth / hojas;
    const { left: principio } = paginas.getBoundingClientRect();
    const paginaDe = (x: number): number => Math.floor((x - principio + paginas.scrollLeft) / ancho) + 1;
    const seVe = (parte: Element): boolean => parte.getClientRects().length > 0;
    const partes = Array.from(
      nodo.querySelectorAll('.tl-media, .tl-listado, .tl-dice, .tl-caja > *, .tl-ficha > *'),
    ).filter(seVe);
    return {
      empieza: hojas === 2 ? paginaDe(nodo.getClientRects()[0]?.left ?? 0) % 2 : 1,
      partes: partes.map((parte) => {
        const { left, top, width, height } = parte.getBoundingClientRect();
        return [parte.className, left - principio + paginas.scrollLeft, top, width, height]
          .map((uno) => (typeof uno === 'number' ? Math.round(uno) : uno))
          .join(' ');
      }),
      seSale: [...partes, ...nodo.querySelectorAll('.tl-etapa')]
        .filter((parte) => {
          const { left, right, bottom } = parte.getBoundingClientRect();
          return (
            paginaDe(left) !== paginaDe(right - 1) ||
            parte.scrollWidth > parte.clientWidth + 1 ||
            bottom > paginas.getBoundingClientRect().bottom
          );
        })
        .map(({ className }) => className),
    };
  });

for (const [donde, ventana] of [
  ['en un portátil', { width: 1366, height: 768 }],
  ['en una ventana baja', { width: 1024, height: 600 }],
  ['en un teléfono', { width: 390, height: 844 }],
  ['en un teléfono pequeño', { width: 320, height: 568 }],
  ['en un teléfono tumbado', { width: 844, height: 390 }],
] as const)
  test(`${donde} empieza un pliego, cabe en sus páginas y nada de lo que se toca lo cambia de tamaño`, async ({
    page,
  }) => {
    const fallos = await abrir(page, ventana);
    const antes = await sitios(page);
    expect(antes.empieza, 'en una página izquierda').toBe(1);
    expect(antes.seSale).toEqual([]);
    for (const hacer of [
      () => boton(page, 'decimales').click(),
      () => abre(page, 'procesador').press('Enter'),
      () => boton(page, 'Viento').click(),
      () => programa(page).fill('fn cuadrado(n: Ent) -> Ent {\n    devuelve n * n\n}'),
      () => programa(page).fill('fn principal() {\n    escribe("hola");\n}'),
    ]) {
      await hacer();
      const { partes, seSale } = await sitios(page);
      expect(partes).toEqual(antes.partes);
      expect(seSale).toEqual([]);
    }
    expect(fallos).toEqual([]);
  });

test('el compilador no se descarga hasta que el lector está a una página', async ({ page }) => {
  const pedidos: string[] = [];
  page.on('request', (pedido) => pedidos.push(new URL(pedido.url()).pathname));
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto(`${servidor.origen}/libro/bajar-a-llvm/`, { waitUntil: 'networkidle' });
  expect(pedidos.filter((ruta) => ruta.includes('/montar.'))).toEqual([]);
  await expect(taller(page)).not.toHaveAttribute('data-vivo');
  await llegar(page);
  expect(pedidos.filter((ruta) => ruta.includes('/montar.'))).toHaveLength(1);
});

test('en un teléfono pequeño se pone en marcha también si se llega por su última página', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto(`${servidor.origen}/libro/bajar-a-llvm/`);
  const ultima = (await taller(page).locator('.tl-abre .tl-titulo').last().getAttribute('id')) ?? '';
  await page.goto(`${servidor.origen}/libro/bajar-a-llvm/?otra-vez#${encodeURIComponent(ultima)}`);
  await expect(taller(page)).toHaveAttribute('data-vivo', '');
  await abre(page, 'navegador').click();
  await expect(abre(page, 'navegador')).toHaveAttribute('aria-expanded', 'true');
});

test('al pasar a oscuro, la caja se pinta otra vez con los colores de ahora, también parada', async ({
  page,
}) => {
  await abrir(page);
  await boton(page, 'un paso').click();
  /** Cuántos puntos hay pintados del todo con cada color, y cuál es ahora el de las partículas. */
  const pintado = (): Promise<{ color: string; colores: Record<string, number> }> =>
    taller(page)
      .locator('.tl-lienzo')
      .evaluate((lienzo) => {
        const pincel = lienzo instanceof HTMLCanvasElement ? lienzo.getContext('2d') : null;
        const gota = new OffscreenCanvas(1, 1).getContext('2d');
        if (pincel === null || gota === null) throw new Error('No hay caja');
        gota.fillStyle = getComputedStyle(lienzo).color;
        gota.fillRect(0, 0, 1, 1);
        const { data } = pincel.getImageData(0, 0, pincel.canvas.width, pincel.canvas.height);
        const colores: Record<string, number> = {};
        for (let i = 0; i < data.length; i += 4) {
          if (data[i + 3] !== 255) continue;
          const color = data.slice(i, i + 3).join();
          colores[color] = (colores[color] ?? 0) + 1;
        }
        return { color: gota.getImageData(0, 0, 1, 1).data.slice(0, 3).join(), colores };
      });
  const claro = await pintado();
  expect(claro.colores[claro.color]).toBeGreaterThan(500);
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect.poll(async () => (await pintado()).color).not.toBe(claro.color);
  const oscuro = await pintado();
  expect(oscuro.colores[oscuro.color]).toBeGreaterThan(500);
  expect(oscuro.colores[claro.color]).toBeUndefined();
});

test('al escribir cambian a la vez todas las etapas, y un error no detiene nada', async ({ page }) => {
  const fallos = await abrir(page);
  await expect(etapa(page, 'pila')).toContainText('MUL_E');
  await programa(page).evaluate((nodo) => {
    if (!(nodo instanceof HTMLTextAreaElement)) return;
    const donde = nodo.value.indexOf('n * n') + 2;
    nodo.focus();
    nodo.setSelectionRange(donde, donde + 1);
  });
  await page.keyboard.type('-');
  await expect(etapa(page, 'pila')).toContainText('RESTA_E');
  await expect(etapa(page, 'llvm')).toContainText('llvm.ssub.with.overflow');
  await expect(etapa(page, 'procesador')).toContainText('sub ');
  await expect(etapa(page, 'pila').locator('.tl-cambia')).toHaveText('cambia');

  await page.keyboard.type(')');
  const dice = taller(page).locator('.tl-dice');
  await expect(dice).toContainText('Línea 2');
  await expect(dice).toContainText('la caja sigue con el programa anterior');
  await expect(programa(page)).toHaveAttribute('aria-invalid', 'true');
  await expect(etapa(page, 'pila')).toContainText('RESTA_E');
  await dice.getByRole('button', { name: 'Déjalo como estaba' }).click();
  await expect(programa(page)).toHaveValue(/devuelve n \* n;/u);
  await expect(dice).toContainText('Prueba con');
  expect(fallos).toEqual([]);
});

test('un cambio de los propuestos se escribe solo, se ve en las partículas y se quita al tocarlo otra vez', async ({
  page,
}) => {
  const fallos = await abrir(page);
  const suma = boton(page, 'una suma');
  await suma.click();
  await expect(programa(page)).toHaveValue(/devuelve n \+ n;/u);
  await expect(suma).toHaveAttribute('aria-pressed', 'true');
  await expect(etapa(page, 'llvm')).toContainText('llvm.sadd.with.overflow');
  await expect(boton(page, 'Poner en marcha')).toHaveAttribute('aria-pressed', 'true');
  const altura = dato(page, 'y');
  // 7 + 7 son 14, y la caja mide 100: a la partícula 7 le toca ir a 0,14.
  await expect.poll(async () => Number(await altura.innerText()), { timeout: 20_000 }).toBeLessThan(1);
  await suma.click();
  await expect(programa(page)).toHaveValue(/devuelve n \* n;/u);
  await expect(suma).toHaveAttribute('aria-pressed', 'false');
  expect(fallos).toEqual([]);
});

test('a quien ha pedido que nada se mueva, un cambio no le pone en marcha las partículas', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await abrir(page);
  await boton(page, 'decimales').click();
  await expect(etapa(page, 'llvm')).toContainText('fmul double');
  await expect(boton(page, 'Poner en marcha')).toHaveAttribute('aria-pressed', 'false');
});

test('las partículas se mueven, se paran y vuelven al principio', async ({ page }) => {
  const fallos = await abrir(page);
  const altura = dato(page, 'y');
  const alPrincipio = await altura.innerText();
  await boton(page, 'un paso').click();
  await expect(altura).not.toHaveText(alPrincipio);
  await boton(page, 'desde el principio').click();
  await expect(altura).toHaveText(alPrincipio);

  const marcha = boton(page, 'Poner en marcha');
  await marcha.click();
  await expect(marcha).toHaveAttribute('aria-pressed', 'true');
  await expect(altura).not.toHaveText(alPrincipio);
  await marcha.click();
  await expect(marcha).toHaveAttribute('aria-pressed', 'false');
  // Al parar se cuenta una vez más, y ese número puede llegar un momento después que el botón.
  await expect(async () => {
    const parada = await altura.innerText();
    await page.waitForTimeout(400);
    expect(await altura.innerText()).toBe(parada);
  }).toPass({ timeout: 10_000 });
  expect(fallos).toEqual([]);
});

test('con el teclado se elige un trozo en el árbol, y se abre otra etapa', async ({ page }) => {
  await abrir(page);
  const elegido = taller(page).locator('.tl-elegido code');
  await expect(elegido).toHaveText('n * n');
  await etapa(page, 'arbol').locator('.tl-pieza:visible').last().press('Enter');
  await expect(elegido).toHaveText('n');
  await expect(etapa(page, 'pila').locator('.tl-asoma')).toHaveText('LOCAL_CARGA n');

  await expect(abre(page, 'procesador')).toHaveAttribute('aria-expanded', 'false');
  await abre(page, 'procesador').press('Enter');
  await expect(abre(page, 'procesador')).toHaveAttribute('aria-expanded', 'true');
  await expect(abre(page, 'llvm')).toHaveAttribute('aria-expanded', 'false');
});

test('lo que se hace dentro del taller no pasa la página', async ({ page }) => {
  await abrir(page);
  const aqui = await lugar(page).innerText();
  await programa(page).click();
  for (const tecla of ['ArrowRight', 'ArrowLeft', 'PageDown', 'End', 'Space', 'Backspace'])
    await page.keyboard.press(tecla);
  const cuantas = taller(page).getByRole('slider', { name: 'Partículas' });
  await cuantas.focus();
  await page.keyboard.press('ArrowRight');
  await expect(taller(page).locator('.tl-cuantas output')).toHaveText('20 000');

  // Quien coge una partícula y se la lleva de lado no está cogiendo la hoja.
  const caja = await taller(page).locator('.tl-lienzo').boundingBox();
  if (caja === null) throw new Error('La caja no se ve');
  await page.mouse.move(caja.x + caja.width * 0.9, caja.y + caja.height / 2);
  await page.mouse.down();
  await page.mouse.move(caja.x + caja.width * 0.1, caja.y + caja.height / 2, { steps: 6 });
  await expect(page.locator('.vuelo')).toHaveCount(0);
  await page.mouse.up();

  // La rueda corre el programa mientras quede programa por ver.
  await boton(page, 'Viento').click();
  await taller(page).locator('.tl-ventana').hover();
  await page.mouse.wheel(0, 120);
  await expect
    .poll(() =>
      taller(page)
        .locator('.tl-ventana')
        .evaluate(({ scrollTop }) => scrollTop),
    )
    .toBeGreaterThan(0);
  await expect(page.locator('.vuelo')).toHaveCount(0);
  await expect(lugar(page)).toHaveText(aqui);
});

test('la hoja que se pasa lleva las partículas dibujadas y el programa por donde iba', async ({ page }) => {
  await abrir(page);
  await boton(page, 'Viento').click();
  await boton(page, 'un paso').click();
  await boton(page, 'Renglones siguientes').click();
  const copia = await page.evaluate(async () => {
    const otroFotograma = (): Promise<number> => new Promise((listo) => requestAnimationFrame(listo));
    const original = document.querySelector('.hojas > .paginas .tl-lienzo');
    const ventana = document.querySelector('.hojas > .paginas .tl-ventana');
    if (!(original instanceof HTMLCanvasElement) || ventana === null) throw new Error('No hay taller');
    for (let i = 0; i < 20; i += 1) await otroFotograma();
    const [dibujo, altura] = [original.toDataURL(), ventana.scrollTop];
    // La caja está en la página izquierda, que es la que se levanta al volver atrás.
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
    // La hoja se dobla en franjas, y cada una lleva su copia de la página.
    const losQueVuelan = (): readonly HTMLCanvasElement[] =>
      Array.from(document.querySelectorAll<HTMLCanvasElement>('.vuelo .franja canvas.tl-lienzo'));
    for (let i = 0; i < 600 && losQueVuelan().length < 3; i += 1) await otroFotograma();
    const copiados = losQueVuelan();
    const enBlanco = document.createElement('canvas');
    [enBlanco.width, enBlanco.height] = [original.width, original.height];
    return {
      pintado: dibujo !== enBlanco.toDataURL(),
      iguales: copiados.map((uno) => uno.toDataURL() === dibujo),
      altura,
      suyas: copiados.map((uno) => uno.closest('.cara')?.querySelector('.tl-ventana')?.scrollTop),
    };
  });
  expect(copia.pintado).toBe(true);
  expect(copia.iguales.length).toBeGreaterThanOrEqual(3);
  expect(new Set(copia.iguales)).toEqual(new Set([true]));
  expect(copia.altura).toBeGreaterThan(0);
  expect(new Set(copia.suyas)).toEqual(new Set([copia.altura]));
});

test('si el texto de antes crece y el taller cambia de página, sigue como lo había dejado el lector', async ({
  page,
}) => {
  const fallos = await abrir(page);
  await boton(page, 'Viento').click();
  await boton(page, 'el triple de viento').click();
  await boton(page, 'Renglones siguientes').click();
  const ventana = taller(page).locator('.tl-ventana');
  await expect.poll(() => ventana.evaluate(({ scrollTop }) => scrollTop)).toBeGreaterThan(0);
  const antes = await ventana.evaluate(({ scrollTop }) => scrollTop);
  const pagina = (): Promise<number> =>
    taller(page).evaluate((nodo) => {
      const paginas = nodo.closest('.paginas');
      return nodo.getBoundingClientRect().left + (paginas?.scrollLeft ?? 0);
    });
  const estaba = await pagina();
  await page.evaluate((texto) => {
    const [primero] = document.querySelectorAll('.hojas > .paginas > p');
    primero?.append(texto.repeat(60));
  }, PARRAFO);
  await expect.poll(pagina).toBeGreaterThan(estaba);
  await expect(programa(page)).toHaveValue(/viento\(90\.0\)/u);
  expect(await ventana.evaluate(({ scrollTop }) => scrollTop)).toBe(antes);
  await expect(taller(page).locator('.tl')).toHaveCount(1);
  expect(fallos).toEqual([]);
});

for (const colorScheme of ['light', 'dark'] as const)
  test(`no tiene fallos de accesibilidad en el tema ${colorScheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
    await abrir(page);
    const mirar = async (): Promise<unknown> => {
      const { violations } = await new AxeBuilder({ page }).include('.paginas > estratos-taller').analyze();
      return violations.map(({ id, nodes }) => [id, nodes.map(({ target, html }) => [target, html])]);
    };
    expect(await mirar()).toEqual([]);
    await boton(page, 'decimales').click();
    expect(await mirar(), 'con lo que ha cambiado señalado').toEqual([]);
    await programa(page).fill('fn cuadrado(n: Ent) -> Ent {\n    devuelve m * n;\n}');
    expect(await mirar(), 'con un error').toEqual([]);
  });

/** Los renglones que tapa alguna de las hojas en las que están. */
const loQueNoSeLee = (nodo: Element): readonly string[] =>
  Array.from(nodo.querySelectorAll('.tl-renglon, .tl-linea')).flatMap((renglon) => {
    const { top, bottom, height } = renglon.getBoundingClientRect();
    const tapado = ['.tl-listado', '.tl-ventana', '.tl-rollo', '.tl-hoja'].some((cual) => {
      const hoja = renglon.closest(cual)?.getBoundingClientRect();
      return hoja !== undefined && (top < hoja.top - 1 || bottom > hoja.bottom + 1);
    });
    return height === 0 || tapado ? [renglon.textContent] : [];
  });

test('sin JavaScript y en papel quedan el programa, el grabado y lo que da el trozo en cada etapa', async ({
  browser,
}) => {
  const contexto = await browser.newContext({ javaScriptEnabled: false });
  const pagina = await contexto.newPage();
  await pagina.goto(`${servidor.origen}/libro/bajar-a-llvm/`);
  const suyo = pagina.locator('estratos-taller');
  for (const media of ['screen', 'print'] as const) {
    await pagina.emulateMedia({ media });
    await expect(suyo.locator('.tl-impreso')).toContainText('devuelve n * n;');
    await expect(suyo.locator('.tl-grabado')).toBeVisible();
    expect(await suyo.evaluate(loQueNoSeLee), media).toEqual([]);
    // Aquí no hay nada que tocar: no se propone ningún cambio, y de las lengüetas queda la del programa.
    await expect(suyo.getByText('Prueba con')).toBeHidden();
    await expect(suyo.locator('.tl-mandos')).toBeHidden();
    await expect(suyo.locator('.tl-lenguetas button').filter({ visible: true })).toHaveText(['Cuadrado']);
    for (const [cual, linea] of [
      ['pila', 'MUL_E'],
      ['llvm', 'llvm.smul.with.overflow'],
      ['procesador', 'imul rsi, rsi'],
      ['navegador', 'local.get $n'],
    ] as const)
      await expect(
        suyo.locator(`[data-hoja="${cual}"] .tl-linea`, { hasText: linea }).first(),
        `${cual}, ${media}`,
      ).toBeVisible();
  }
  await contexto.close();
});
