/** La caja de partículas en Chrome: cogerlas, escribir la hoja y poner a prueba una frase. */
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { fallosDeAccesibilidad } from '../laboratorio/accesibilidad.ts';
import { vigilar } from '../laboratorio/despertar.ts';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';

// La muestra levanta un servidor de Vite: uno para todo el archivo, y las pruebas en fila.
test.describe.configure({ mode: 'default' });
let sitio: Sitio | null = null;
test.beforeAll(async () => {
  test.setTimeout(120_000);
  sitio = await servirMuestra('/src/ui/instrumentos/ins-particulas-en-papel/Vista.muestra.astro');
});
test.afterAll(async () => {
  await sitio?.cerrar();
});

type Escena = 'la-caja' | 'diez-filas' | 'sin-rebote' | 'tu-invariante';
const lamina = (pagina: Page, escena: Escena) => pagina.locator(`estratos-banco[data-escena="${escena}"]`);
const pieza = (donde: Locator, id: string) => donde.locator(`[data-pieza="${id}"]`);
const fila = (donde: Locator, t: number) =>
  donde.locator('.caja-papel__fila').filter({ has: donde.page().locator(`[data-pieza="hoja/t-${t}"]`) });
const siguiente = (donde: Locator) => donde.getByRole('button', { name: /^Escribe la fila de t = /u });

async function abrir(pagina: Page, escena: Escena, ancho = 1024): Promise<Locator> {
  await pagina.setViewportSize({ width: ancho, height: 900 });
  const despertar = vigilar(pagina);
  await pagina.goto(sitio?.url ?? '');
  const suya = lamina(pagina, escena);
  await suya.scrollIntoViewIfNeeded();
  await despertar(suya);
  return suya;
}

async function centro(donde: Locator): Promise<{ readonly x: number; readonly y: number }> {
  const caja = await donde.boundingBox();
  if (caja === null) throw new Error('No se ve');
  return { x: caja.x + caja.width / 2, y: caja.y + caja.height / 2 };
}

/** Coge una partícula y la lleva encima de una casilla. No la suelta. */
async function llevar(pagina: Page, donde: Locator, nombre: string, casilla: number): Promise<void> {
  await pieza(donde, 'caja').scrollIntoViewIfNeeded();
  const desde = await centro(pieza(donde, `particula-${nombre}`));
  const hasta = await centro(pieza(donde, `casilla-${casilla}`));
  await pagina.mouse.move(desde.x, desde.y);
  await pagina.mouse.down();
  await pagina.mouse.move(hasta.x, hasta.y, { steps: 6 });
}

/** Los bordes de lo escrito. La casilla de un número es más ancha que el número. */
const loEscrito = (
  donde: Locator,
): Promise<{ readonly izquierda: number; readonly derecha: number; readonly alto: number }> =>
  donde.evaluate((parte) => {
    const escrito = document.createRange();
    escrito.selectNodeContents(parte);
    const { left, right, top, height } = escrito.getBoundingClientRect();
    return { izquierda: left, derecha: right, alto: top + height / 2 };
  });

/** En qué casilla está dibujada. */
const enLaCasilla = async (donde: Locator, nombre: string, casilla: number): Promise<void> => {
  const suya = await centro(pieza(donde, `casilla-${casilla}`));
  await expect
    .poll(async () => Math.abs((await centro(pieza(donde, `particula-${nombre}`))).x - suya.x))
    .toBeLessThan(1);
};

test('una partícula se coge, se lleva y se queda donde se suelta', async ({ page }) => {
  const caja = await abrir(page, 'la-caja');
  await llevar(page, caja, 'a', 4);
  await expect(pieza(caja, 'casilla-4')).toHaveAttribute('data-destino', '');
  await page.mouse.up();
  await enLaCasilla(caja, 'a', 4);
  await expect(caja.locator('[data-destino], [data-en-la-mano]')).toHaveCount(0);
  await expect(pieza(caja, 'particula-a/x')).toHaveText('4');
  await expect(caja.locator('.banco__relatos')).toContainText('A sale ahora de la casilla 4');
  await expect(fila(caja, 0)).toHaveText('0...oo..o.o');
  // Soltarla no es tocarla.
  await expect(caja.locator('.nota')).toHaveCount(0);
});

test('entre la mano y su casilla no salta', async ({ page }) => {
  const caja = await abrir(page, 'la-caja');
  await llevar(page, caja, 'a', 6);
  const particula = pieza(caja, 'particula-a');
  const alSoltar = await centro(particula);
  await particula.evaluate((elemento) => {
    const vistos: number[] = [];
    const mirar = () => {
      vistos.push(Math.round(elemento.getBoundingClientRect().x));
      elemento.setAttribute('data-vistos', vistos.join(' '));
      if (vistos.length < 40) requestAnimationFrame(mirar);
    };
    requestAnimationFrame(mirar);
  });
  await page.mouse.up();
  await enLaCasilla(caja, 'a', 6);
  const vistos = ((await particula.getAttribute('data-vistos')) ?? '').split(' ').map(Number);
  const casilla = await pieza(caja, 'casilla-6').boundingBox();
  // Se suelta en el centro de la 6 y ahí se queda: en ningún cuadro ha vuelto hacia la 0.
  expect(Math.min(...vistos)).toBeGreaterThan(alSoltar.x - (casilla?.width ?? 0));
});

test('si se suelta donde estaba, no pasa nada', async ({ page }) => {
  const caja = await abrir(page, 'la-caja');
  await llevar(page, caja, 'b', 5);
  const vuelta = await centro(pieza(caja, 'casilla-3'));
  await page.mouse.move(vuelta.x, vuelta.y, { steps: 4 });
  await page.mouse.up();
  await enLaCasilla(caja, 'b', 3);
  await expect(caja.locator('.banco__paso')).toHaveText('Paso 0 de 40');
});

test('tocarla cuenta de dónde viene, y su camino se dibuja en la hoja', async ({ page }) => {
  const caja = await abrir(page, 'la-caja');
  for (const t of [1, 2, 3]) {
    await siguiente(caja).click();
    await expect(pieza(caja, `hoja/t-${t}`)).toBeVisible();
  }
  await expect(caja.locator('.caja-papel__caminos [data-de="C"]')).toHaveCount(0);
  await pieza(caja, 'particula-c').click();
  await expect(caja.locator('.nota')).toContainText('salió de la casilla 7 hacia la derecha');
  await expect(caja.locator('.caja-papel__caminos [data-de="C"]')).toHaveCount(3);
});

/** En la página de un teléfono los números van en renglones, y en media página de un libro abierto, en columnas. */
for (const [ancho, bordes] of [
  [390, ['alto', 'alto']],
  [1024, ['derecha', 'izquierda']],
] as const)
  test(`a ${ancho} píxeles, en la nota, cada número está en línea con su rótulo`, async ({ page }) => {
    const caja = await abrir(page, 'la-caja', ancho);
    const nota = caja.locator('.caja-papel__nota');
    for (const [rotulo, id, borde] of [
      ['x', 'particula-a/x', bordes[0]],
      ['v', 'particula-d/v', bordes[1]],
    ] as const) {
      const suyo = await loEscrito(nota.locator('> i', { hasText: rotulo }));
      const numero = await loEscrito(pieza(caja, id));
      expect(Math.abs(suyo[borde] - numero[borde])).toBeLessThan(6);
    }
  });

test('en un teléfono, el último instante no toca a la primera partícula', async ({ page }) => {
  const caja = await abrir(page, 'la-caja', 320);
  await caja.getByRole('slider').focus();
  await page.keyboard.press('End');
  const nota = caja.locator('.caja-papel__nota');
  await expect(nota).toContainText('t = 40');
  const [instante, primera] = await Promise.all([
    nota.getByText('t = 40', { exact: true }).boundingBox(),
    nota.locator('.caja-papel__apunte > b').first().boundingBox(),
  ]);
  expect((primera?.x ?? 0) - (instante?.x ?? 0) - (instante?.width ?? 0)).toBeGreaterThan(4);
});

test('la hoja se escribe a la vez que avanza la caja', async ({ page }) => {
  const hoja = await abrir(page, 'diez-filas');
  const filas = ['o..o...o.o', '.oo.....o.', '.oo....o.o'];
  await expect(fila(hoja, 0)).toHaveText(`0${filas[0] ?? ''}`);
  await siguiente(hoja).click();
  await expect(fila(hoja, 1)).toHaveText(`1${filas[1] ?? ''}`);
  await enLaCasilla(hoja, 'a', 1);
  await expect(hoja.locator('.banco__relatos')).toContainText('C y D están juntas en la casilla 8');
  for (let t = 2; t <= 9; t += 1) {
    await siguiente(hoja).click();
    await expect(pieza(hoja, `hoja/t-${t}`)).toBeVisible();
  }
  // La hoja del capítulo tiene diez filas, y ya están todas.
  await expect(siguiente(hoja)).toHaveCount(0);
});

test('con el teclado se hace lo mismo que con la mano', async ({ page }) => {
  const caja = await abrir(page, 'la-caja');
  await pieza(caja, 'particula-a').focus();
  await page.keyboard.press('Shift+ArrowRight');
  await expect(pieza(caja, 'particula-a/x')).toHaveText('1');
  await expect(pieza(caja, 'particula-a')).toBeFocused();
  await page.keyboard.press('Shift+ArrowUp');
  await expect(pieza(caja, 'particula-a/v')).toHaveText('−1');
  await caja.getByRole('button', { name: 'A pasa a salir hacia la derecha' }).click();
  await expect(pieza(caja, 'particula-a/v')).toHaveText('+1');
});

test('con el teclado se mueve desde donde se la ve', async ({ page }) => {
  const caja = await abrir(page, 'la-caja');
  await caja.getByRole('slider').focus();
  for (let paso = 0; paso < 5; paso += 1) await page.keyboard.press('ArrowRight');
  await expect(pieza(caja, 'particula-a/x')).toHaveText('5');
  await pieza(caja, 'particula-a').focus();
  await page.keyboard.press('Shift+ArrowRight');
  await expect(pieza(caja, 'particula-a/x')).toHaveText('6');
  await expect(fila(caja, 0)).toBeVisible();
});

test('al escribirse la última fila, la hoja mide lo mismo', async ({ page }) => {
  const hoja = await abrir(page, 'diez-filas');
  const alto = async () => (await hoja.locator('.caja-papel__hoja').boundingBox())?.height;
  const antes = await alto();
  await hoja.getByRole('slider').focus();
  await page.keyboard.press('End');
  await expect(siguiente(hoja)).toHaveCount(0);
  expect(await alto()).toBe(antes);
});

test('si dos se salen por el mismo lado, se ven las dos', async ({ page }) => {
  const caja = await abrir(page, 'sin-rebote');
  await caja.getByRole('button', { name: 'C', exact: true }).click();
  await caja.getByRole('button', { name: 'D pasa a salir hacia la derecha' }).first().click();
  await expect(pieza(caja, 'particula-d/v').first()).toHaveText('+1');
  await caja.getByRole('slider').focus();
  for (let paso = 0; paso < 4; paso += 1) await page.keyboard.press('ArrowRight');
  await expect(pieza(caja, 'particula-c/x').first()).toHaveText('11');
  const [c, d] = [pieza(caja, 'particula-c').first(), pieza(caja, 'particula-d').first()];
  await expect
    .poll(async () => {
      const [una, otra] = [await c.boundingBox(), await d.boundingBox()];
      return (una?.x ?? 0) - (otra?.x ?? 0) - (otra?.width ?? 0);
    })
    .toBeGreaterThanOrEqual(0);
});

test('una frase se pone a prueba y enseña el estado que la hace fallar', async ({ page }) => {
  const prueba = await abrir(page, 'tu-invariante');
  await prueba.getByRole('radio', { name: 'La suma de las cuatro posiciones es impar' }).check();
  await expect(pieza(prueba, 'frase')).toContainText('es impar');
  await prueba.getByRole('slider').focus();
  for (const paso of [1, 2, 3]) {
    await page.keyboard.press('ArrowRight');
    await expect(prueba.locator('.caja-papel__pruebas b[data-pasa]')).toHaveCount(paso);
  }
  await expect(prueba.locator('.caja-papel__caso').last()).toContainText('A no está sola');
});

test.describe('con el dedo', () => {
  test.use({ hasTouch: true });

  const tocar = async (pagina: Page, donde: Locator): Promise<void> => {
    await donde.scrollIntoViewIfNeeded();
    const { x, y } = await centro(donde);
    await pagina.touchscreen.tap(x, y);
  };

  test('se toca una partícula, un número, una fila y el lápiz', async ({ page }) => {
    const caja = await abrir(page, 'la-caja', 390);
    await tocar(page, siguiente(caja));
    await expect(pieza(caja, 'hoja/t-1')).toBeVisible();
    await enLaCasilla(caja, 'a', 1);
    for (const [id, dice] of [
      ['particula-b', 'Partícula B'],
      ['particula-d/x', 'Posición de D'],
      ['casilla-6', 'Casilla 6'],
    ] as const) {
      await tocar(page, pieza(caja, id));
      await expect(caja.locator('.nota')).toContainText(dice);
      await page.keyboard.press('Escape');
      await expect(caja.locator('.nota')).toHaveCount(0);
    }
    // La fila se toca por cualquier sitio, aunque su nombre esté en el margen.
    await tocar(page, fila(caja, 0));
    await expect(caja.locator('.nota')).toContainText('Fila de t = 0');
  });

  test('con dos dedos, solo cuenta el primero', async ({ page }) => {
    const caja = await abrir(page, 'la-caja');
    await pieza(caja, 'caja').scrollIntoViewIfNeeded();
    const a = await centro(pieza(caja, 'particula-a'));
    const c = await centro(pieza(caja, 'particula-c'));
    const cuatro = await centro(pieza(caja, 'casilla-4'));
    const dedos = await page.context().newCDPSession(page);
    const enviar = async (
      type: 'touchStart' | 'touchMove' | 'touchEnd',
      ...sitios: readonly { readonly x: number; readonly y: number }[]
    ): Promise<void> => {
      await dedos.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: sitios.map((sitio, id) => ({ ...sitio, id })),
      });
    };
    await enviar('touchStart', a);
    await enviar('touchMove', cuatro);
    await enviar('touchStart', cuatro, c);
    await enviar('touchMove', cuatro, { x: c.x - 60, y: c.y });
    await enviar('touchEnd', cuatro);
    await enviar('touchEnd');
    await enLaCasilla(caja, 'a', 4);
    await enLaCasilla(caja, 'c', 7);
    await expect(fila(caja, 0)).toHaveText('0...oo..o.o');
    await expect(caja.locator('[data-destino], [data-en-la-mano]')).toHaveCount(0);
  });

  test('se lleva una partícula sin que la página se mueva', async ({ page }) => {
    const caja = await abrir(page, 'la-caja', 390);
    await pieza(caja, 'caja').scrollIntoViewIfNeeded();
    const desde = await centro(pieza(caja, 'particula-a'));
    const hasta = await centro(pieza(caja, 'casilla-4'));
    const altura = await page.evaluate(() => window.scrollY);
    const dedo = await page.context().newCDPSession(page);
    const mover = async (
      type: 'touchStart' | 'touchMove' | 'touchEnd',
      x: number,
      y: number,
    ): Promise<void> => {
      await dedo.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: type === 'touchEnd' ? [] : [{ x, y }],
      });
    };
    await mover('touchStart', desde.x, desde.y);
    for (const parte of [0.3, 0.6, 1]) {
      await mover('touchMove', desde.x + (hasta.x - desde.x) * parte, desde.y + 30 * parte);
    }
    await expect(pieza(caja, 'casilla-4')).toHaveAttribute('data-destino', '');
    await mover('touchEnd', 0, 0);
    await enLaCasilla(caja, 'a', 4);
    expect(await page.evaluate(() => window.scrollY)).toBe(altura);
    await expect(caja.locator('.nota')).toHaveCount(0);
  });
});

for (const ancho of [320, 390, 768, 1024, 1440, 1920]) {
  test(`a ${ancho} píxeles nada se sale ni es demasiado pequeño para el dedo`, async ({ page }) => {
    await abrir(page, 'la-caja', ancho);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
    ).toBe(0);
    const mal = await page.locator('.caja-papel').evaluateAll((dibujos: HTMLElement[]) =>
      dibujos.flatMap((dibujo) => {
        const { right } = dibujo.getBoundingClientRect();
        return [...dibujo.querySelectorAll<HTMLElement>('*')]
          .filter((parte) => {
            const caja = parte.getBoundingClientRect();
            const pequeno = parte.matches('button') && Math.min(caja.width, caja.height) < 44;
            return pequeno || caja.right > right + 1;
          })
          .map(({ className, textContent }) => `${className} ${textContent}`);
      }),
    );
    expect(mal).toEqual([]);
  });
}

for (const tema of ['light', 'dark'] as const) {
  test(`es accesible con el tema ${tema === 'light' ? 'claro' : 'oscuro'}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: tema });
    await abrir(page, 'la-caja');
    expect(await fallosDeAccesibilidad(page)).toEqual([]);
  });
}

test('en papel no queda nada que tocar', async ({ browser }) => {
  const sinGuiones = await browser.newContext({ javaScriptEnabled: false });
  const quieta = await sinGuiones.newPage();
  await quieta.goto(sitio?.url ?? '');
  await expect(quieta.locator('.banco-fotograma .caja-papel').first()).toBeVisible();
  await expect(quieta.getByRole('button')).toHaveCount(0);
  await sinGuiones.close();
});
