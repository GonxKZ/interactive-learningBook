/**
 * `<Bytes>` en Chrome: se señala, se marca y se borra con el ratón, con el dedo y con el teclado; la tira se
 * dobla y se lee con otro tipo; y nada se mueve de sitio ni se sale de la página.
 */
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { escaparate } from '../editorial/escaparate.ts';
import { abrirConModulos } from './modulos.ts';

test.describe.configure({ mode: 'serial' });
let cuerpo = '';
test.beforeAll(async () => {
  test.setTimeout(180_000);
  cuerpo = await escaparate('/src/ui/editorial/Bytes.muestra.astro');
});

async function abrir(pagina: Page, ancho = 1024): Promise<Locator> {
  await pagina.setViewportSize({ width: ancho, height: 900 });
  await abrirConModulos(pagina, cuerpo);
  await expect(pagina.locator('[data-bit]').first()).toBeEnabled();
  return pagina.locator('ed-bytes');
}
/** Los bits que quedan a la vista, de la izquierda a la derecha. */
const bits = (tira: Locator) =>
  tira.locator('[data-bit]').evaluateAll((casillas) =>
    casillas
      .filter((casilla) => casilla.closest('[inert]') === null)
      .map((casilla) => casilla.getAttribute('data-v'))
      .join(''),
  );
const valor = (tira: Locator) => tira.locator('input');

test('señalar un bit cuenta qué es y enciende lo que sale de él', async ({ page }) => {
  const tira = (await abrir(page)).nth(0);
  await tira.locator('[data-bit="26"]').hover();
  await expect(tira.locator('.by-del-bit')).toHaveText(
    'Bit 26, del exponente. Pesa 8, que es 2³. Si fuera 0, el valor sería 0,000390625.',
  );
  await expect(tira.locator('.by-termino[data-luz]')).toHaveCount(1);
  await expect(tira.locator('.by-termino[data-luz]')).toContainText('exponente');
  await tira.locator('.by-termino').first().hover();
  await expect(tira.locator('[data-bit][data-luz]')).toHaveCount(1);
  await page.mouse.move(0, 0);
  await expect(tira.locator('[data-luz]')).toHaveCount(0);
  await expect(tira.locator('.by-del-bit')).toBeEmpty();
});

test('marcar una casilla cambia el valor, y arrastrar pinta varias', async ({ page }) => {
  const tira = (await abrir(page)).nth(1);
  await expect.poll(() => bits(tira)).toBe('11111110');
  await tira.locator('[data-bit="0"]').click();
  await expect.poll(() => bits(tira)).toBe('11111111');
  await expect(valor(tira)).toHaveValue('−1');
  await tira.locator('[data-bit="7"]').hover();
  await page.mouse.down();
  await tira.locator('[data-bit="6"]').hover();
  await tira.locator('[data-bit="5"]').hover();
  await page.mouse.up();
  await expect.poll(() => bits(tira)).toBe('00011111');
  await expect(valor(tira)).toHaveValue('31');
  await expect(tira.locator('.by-hex')).toHaveText(['1', 'f']);
});

test.describe('con el dedo', () => {
  test.use({ hasTouch: true });

  test('el primer arrastre pinta, aunque empiece antes de que lleguen las cuentas', async ({ page }) => {
    const PESADO = /\/bytes\/montar\.ts$/u;
    const tira = (await abrir(page)).nth(1);
    const { promise: permiso, resolve: dejarPasar } = Promise.withResolvers<undefined>();
    await page.route(PESADO, async (peticion) => {
      await permiso;
      await peticion.fallback();
    });
    const chrome = await page.context().newCDPSession(page);
    const dedo = async (type: 'touchStart' | 'touchMove', bit: number) => {
      const caja = await tira.locator(`[data-bit="${String(bit)}"]`).boundingBox();
      const touchPoints = caja === null ? [] : [{ x: caja.x + caja.width / 2, y: caja.y + caja.height / 2 }];
      await chrome.send('Input.dispatchTouchEvent', { type, touchPoints });
    };

    await tira.scrollIntoViewIfNeeded();
    const pedido = page.waitForRequest(PESADO);
    await dedo('touchStart', 7);
    await pedido;
    dejarPasar(undefined);
    await expect(async () => {
      await dedo('touchMove', 6);
      await dedo('touchMove', 7);
      expect(await bits(tira)).toBe('00111110');
    }).toPass();
    await dedo('touchMove', 5);
    await expect.poll(() => bits(tira)).toBe('00011110');
    await chrome.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });

    // Con la máquina ahogada, Chrome pierde algún toque: dice que el dedo baja y sube, y no manda el `click`. Se toca
    // hasta que llega uno, y ese tiene que valer.
    await tira.evaluate((una) => {
      una.addEventListener('click', () => una.toggleAttribute('data-tocada', true), { once: true });
    });
    await expect(async () => {
      await tira.locator('[data-bit="0"]').tap();
      await expect(tira).toHaveAttribute('data-tocada', '', { timeout: 2000 });
    }).toPass();
    await expect.poll(() => bits(tira)).toBe('00011111');
  });
});

test('con el teclado se recorre la tira por filas y se marca, sin perder el foco', async ({ page }) => {
  const tira = (await abrir(page, 480)).nth(0);
  await valor(tira).focus();
  for (let paso = 0; paso < 4; paso += 1) await page.keyboard.press('Tab');
  await expect(tira.locator('[data-bit="31"]')).toBeFocused();
  await expect(tira.locator('.by-del-bit')).toContainText('Bit 31');
  await page.keyboard.press('ArrowDown');
  await expect(tira.locator('[data-bit="15"]')).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowUp');
  await expect(tira.locator('[data-bit="30"]')).toBeFocused();
  await page.keyboard.press('Space');
  await expect(tira.locator('[data-bit="30"]')).toBeFocused();
  await expect(tira.locator('[data-bit="30"]')).toHaveAttribute('data-v', '1');
  await page.keyboard.press('End');
  await expect(tira.locator('[data-bit="0"]')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(tira.getByRole('button', { name: 'little-endian' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(tira.getByRole('button', { name: 'big-endian' })).toBeFocused();
  await expect(tira.locator('.by-direccion')).toHaveText(['+0', '+1', '+2', '+3']);
});

test('en un texto con dos bytes por fila, la flecha baja recta', async ({ page }) => {
  const tira = (await abrir(page, 1440)).nth(3);
  await page.addStyleTag({ content: 'ed-bytes { width: 60rem; }' });
  // «año 😀»: la ñ y el emoji llenan sus filas, y los demás caracteres ocupan media.
  await tira.locator('[data-bit="63"]').focus();
  await expect(tira.locator('.by-del-bit')).toContainText('Bit 7 del byte +1');
  for (const bit of [47, 39, 31, 15]) {
    await page.keyboard.press('ArrowDown');
    await expect(tira.locator(`[data-bit="${bit}"]`)).toBeFocused();
  }
  await page.keyboard.press('ArrowDown');
  await expect(tira.locator('[data-bit="15"]')).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(tira.locator('[data-bit="31"]')).toBeFocused();
});

test('al romper un carácter se sigue leyendo el bit que se ha tocado', async ({ page }) => {
  for (const ancho of [320, 1440]) {
    const tira = (await abrir(page, ancho)).nth(3);
    // La ñ es c3 b1. Sin ese bit, b1 pasa a ser 31, que es un «1», y c3 se queda solo.
    await tira.locator('[data-bit="55"]').click();
    await expect(tira.locator('.by-caracter[data-campo="roto"]')).toHaveCount(1);
    await expect(tira.locator('.by-del-bit')).toContainText('Bit 7 del byte +2');
  }
  // Las palabras que tapa la explicación vuelven al acercarse a ellas.
  const numero = page.locator('ed-bytes').nth(0);
  await numero.locator('[data-bit="0"]').click();
  await expect(numero.locator('.by-del-bit')).not.toBeEmpty();
  await numero.getByRole('button', { name: 'little-endian' }).hover();
  await expect(numero.locator('.by-del-bit')).toBeEmpty();
});

test('la tira se lee con otro tipo, se dobla y se desdobla, y vuelve como estaba', async ({ page }) => {
  const tira = (await abrir(page)).nth(0);
  const antes = await bits(tira);
  await tira.getByRole('button', { name: 'uint32', exact: true }).click();
  await expect(valor(tira)).toHaveValue('1036831949');
  await tira.getByRole('button', { name: 'Doblada por la mitad' }).click();
  await expect(valor(tira)).toHaveValue('52429');
  await expect.poll(() => bits(tira)).toBe(antes.slice(16));
  await expect(tira.locator('[data-bit="16"]')).toBeHidden();
  await expect(tira.locator('.by-lengueta')).toHaveText(['uint16', 'int16', 'float16', 'bfloat16']);
  await expect(tira.getByRole('button', { name: 'desdóblala' })).toBeFocused();
  // Con signo y con un bit cambiado, vuelve a ser el entero con signo que mide el doble.
  await tira.getByRole('button', { name: 'int16', exact: true }).click();
  await tira.locator('[data-bit="0"]').click();
  await tira.getByRole('button', { name: 'desdóblala' }).click();
  await expect.poll(() => bits(tira)).toBe(`${antes.slice(0, 31)}0`);
  await expect(tira.locator('.by-lengueta[aria-pressed="true"]')).toHaveText('int32');
  await expect(valor(tira)).toHaveValue('1036831948');
});

test('se escribe otro valor, y lo que no cabe se dice sin tocar los bits', async ({ page }) => {
  const tira = (await abrir(page)).nth(1);
  await valor(tira).fill('100');
  await expect.poll(() => bits(tira)).toBe('01100100');
  await valor(tira).fill('300');
  await expect(tira.getByRole('alert')).toHaveText('300 no cabe en int8, que va de −128 a 127.');
  await expect(valor(tira)).toHaveAttribute('aria-invalid', 'true');
  await expect.poll(() => bits(tira)).toBe('01100100');
  await tira.locator('[data-bit="0"]').click();
  await expect(tira.getByRole('alert')).toBeEmpty();
  await expect(valor(tira)).toHaveValue('101');
});

test('quien solo lee no descarga las cuentas, y lo que se toca mientras llegan no se pierde', async ({
  page,
}) => {
  const PESADO = /\/bytes\/montar\.ts$/u;
  const tira = (await abrir(page)).nth(1);
  const { promise: permiso, resolve: dejarPasar } = Promise.withResolvers<undefined>();
  await page.route(PESADO, async (peticion) => {
    await permiso;
    await peticion.fallback();
  });
  const pedido = page.waitForRequest(PESADO);
  await tira.locator('[data-bit="0"]').click();
  await pedido;
  expect(await bits(tira)).toBe('11111110');
  dejarPasar(undefined);
  await expect(valor(tira)).toHaveValue('−1');
  expect(await bits(tira)).toBe('11111111');
});

test('si las cuentas no llegan, la tira se queda como en papel', async ({ page }) => {
  const tira = (await abrir(page)).nth(1);
  await page.route(/\/bytes\/montar\.ts$/u, (peticion) => peticion.abort());
  await tira.locator('[data-bit="0"]').click();
  await expect(tira.locator('[data-bit="0"]')).toBeDisabled();
  await expect(valor(tira)).toBeDisabled();
});

test('en un texto, un bit cambiado puede romper un carácter, y se ve cuál', async ({ page }) => {
  const tira = (await abrir(page)).nth(3);
  await tira.locator('[data-bit="63"]').click();
  await expect(tira.locator('.by-dibujo')).toContainText(['a', 'C', '�', 'o']);
  await expect(tira.locator('[data-bit="63"]')).toBeFocused();
  await valor(tira).fill('ab');
  await expect(tira.locator('.by-dibujo')).toHaveText(['a', 'b']);
});

test('cabe en todos los anchos, también con la letra al doble, y leer un bit no mueve nada', async ({
  page,
}) => {
  test.setTimeout(180_000);
  const vistas = [
    ...[320, 390, 480, 768, 1024, 1440, 1920].map((ancho) => ({ ancho, letra: '100%' })),
    ...[320, 480, 1024].map((ancho) => ({ ancho, letra: '200%' })),
  ];
  for (const { ancho, letra } of vistas) {
    const donde = `a ${ancho} px, con la letra al ${letra}`;
    const tiras = await abrir(page, ancho);
    await page.evaluate((cuerpo) => {
      document.documentElement.style.fontSize = cuerpo;
    }, letra);
    const sobra = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(sobra, donde).toBeLessThanOrEqual(0);
    // Las cuentas llegan al acercarse. Hasta entonces no se escribe nada, y no habría nada que comprobar.
    for (const tira of await tiras.all()) {
      await tira.locator('[data-bit]').first().focus();
      await expect(tira.locator('.by-del-bit')).not.toBeEmpty();
    }
    const alturas = await tiras.evaluateAll((todas) =>
      todas.map((tira) => {
        const alto = tira.scrollHeight;
        const cambian = [...tira.querySelectorAll<HTMLElement>('[data-bit]')].filter((casilla) => {
          casilla.focus();
          return tira.scrollHeight !== alto;
        });
        return cambian.length;
      }),
    );
    expect(alturas, donde).toEqual(alturas.map(() => 0));
    const menor = await page
      .locator('[data-bit]')
      .evaluateAll((todas) => Math.min(...todas.map((una) => una.getBoundingClientRect().width)));
    expect(menor, donde).toBeGreaterThanOrEqual(24);
  }
});

test('compuesta en páginas, ningún byte se parte entre dos', async ({ page }) => {
  await abrir(page, 1440);
  for (const alto of [520, 600, 680]) {
    const partidos = await page.evaluate((altura) => {
      const hoja = document.querySelector<HTMLElement>('.muestra-editorial');
      if (hoja === null) return ['no está la muestra'];
      hoja.style.cssText = `position: absolute; inset: 0 auto auto 0; width: 1380px; max-width: none; height: ${altura}px; columns: 3 420px; column-gap: 60px; column-fill: auto;`;
      return [...hoja.querySelectorAll('.by-byte, .by-termino, .by-vecinos')]
        .filter((pieza) => pieza.getClientRects().length > 1)
        .map((pieza) => pieza.className);
    }, alto);
    expect(partidos, `con páginas de ${alto} px`).toEqual([]);
  }
});

test('compuesta en páginas, la tira va con su valor y sus lengüetas, y los vecinos con su nota', async ({
  page,
}) => {
  const tiras = await abrir(page, 1440);
  // Se baja el corte poco a poco para que alguna vez caiga justo entre las lengüetas y la tira.
  for (let altura = 420; altura <= 900; altura += 24) {
    await page.locator('.muestra-editorial').evaluate((hoja: HTMLElement, alto) => {
      hoja.style.cssText = `position: absolute; inset: 0 auto auto 0; width: 1380px; max-width: none; height: ${String(alto)}px; columns: 3 420px; column-gap: 60px; column-fill: auto;`;
    }, altura);
    const separadas = await tiras.evaluateAll((todas) =>
      todas.flatMap((tira) => {
        const juntas = [
          ['.by-valor', '.by-lenguetas', '.by-byte'],
          ['.by-nota', '.by-vecinos:not(:empty)'],
        ];
        return juntas.flatMap((partes) => {
          const columnas = partes.flatMap((parte) => {
            const caja = tira.querySelector(parte)?.getBoundingClientRect();
            return caja === undefined ? [] : [Math.floor((caja.left + 2) / 480)];
          });
          return new Set(columnas).size > 1
            ? [
                `${tira.querySelector('figure')?.ariaLabel ?? ''}: ${partes.join(' ')} en ${columnas.join(' ')}`,
              ]
            : [];
        });
      }),
    );
    expect(separadas, `en páginas de ${altura} px`).toEqual([]);
  }
});

test('sin fallos de accesibilidad, en los dos temas', async ({ page }) => {
  // Son cientos de casillas, y axe las mira todas dos veces.
  test.setTimeout(120_000);
  for (const tema of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: tema });
    const tiras = await abrir(page, 480);
    await tiras.nth(2).getByRole('button', { name: 'Doblada por la mitad' }).click();
    const { violations } = await new AxeBuilder({ page })
      .disableRules(['html-has-lang', 'page-has-heading-one'])
      .analyze();
    expect(violations).toEqual([]);
  }
});

test('sin JavaScript y en papel se ve el valor entero, y nada que parezca que se puede tocar', async ({
  browser,
}) => {
  const contexto = await browser.newContext({ javaScriptEnabled: false });
  const pagina = await contexto.newPage();
  await pagina.setContent(cuerpo);
  for (const medio of ['screen', 'print'] as const) {
    await pagina.emulateMedia({ media: medio });
    const tira = pagina.locator('ed-bytes').nth(2);
    await expect.poll(() => bits(tira)).toBe('0000010000000000');
    await expect(tira.locator('.by-lengueta:visible')).toHaveText(['uint16']);
    await expect(tira.getByText('Doblada por la mitad')).toBeHidden();
    await expect(tira.getByText('va primero el byte de más peso')).toBeVisible();
  }
  await contexto.close();
});
