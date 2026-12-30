/**
 * La caja de partículas en Chrome, caso por caso. La lista de casos está en
 * docs/guias/componentes/particulas.md, y cada uno tiene aquí su prueba.
 */
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { huellaTras } from '../../src/domain/particulas/bufer.ts';
import { abrirBanco, type Banco } from '../editorial/banco.ts';
import { abrirConModulos } from './modulos.ts';

const RAIZ = fileURLToPath(new URL('../../', import.meta.url));
const HOJAS = ['src/ui/estilo/tokens.css', 'src/ui/particulas/caja-de-particulas.css'];
const PAGINA =
  'body { margin: 0; background: var(--papel); } main { padding: 16px; max-width: 75rem; margin: auto; }';
const COMPONENTE = '/src/ui/particulas/CajaDeParticulas.astro';

// Levantar Vite cuesta: una vez por archivo, y las pruebas en fila.
test.describe.configure({ mode: 'default' });
let banco: Banco;
let estilos = '';
test.beforeAll(async () => {
  test.setTimeout(120_000);
  banco = await abrirBanco();
  estilos = (await Promise.all(HOJAS.map((hoja) => readFile(`${RAIZ}${hoja}`, 'utf8')))).join('\n');
});
test.afterAll(() => banco.cerrar());

interface Apertura {
  readonly props?: Record<string, unknown>;
  readonly ancho?: number;
  readonly sinGuion?: boolean;
  /** Las propiedades de otras cajas, detrás de la primera. */
  readonly detras?: readonly Record<string, unknown>[];
}

/** Abre una caja de 64 partículas en el paso 1, siguiendo a la 37, si no se dice otra cosa. */
async function abrir(
  pagina: Page,
  { props = {}, ancho = 1280, sinGuion = false, detras = [] }: Apertura = {},
): Promise<void> {
  let cuerpo = '';
  for (const suyas of [props, ...detras]) {
    const caja = await banco.dibujar(COMPONENTE, {
      props: { titulo: 'La caja', cuantas: 64, pasos: 1, seguida: 37, ...suyas },
    });
    cuerpo += caja.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gu, '');
  }
  const guion = `<script type="module">import '#ui/particulas/elemento.ts';</script>`;
  await pagina.setViewportSize({ width: ancho, height: 1100 });
  await abrirConModulos(
    pagina,
    `<html lang="es"><style>${estilos}${PAGINA}</style><main data-volumen="6"><h1>Partículas</h1>${cuerpo}</main>${sinGuion ? '' : guion}`,
  );
  if (!sinGuion) await pagina.waitForSelector('caja-de-particulas[data-viva]');
}

/** Espera a que la caja se haya vuelto a pintar: los textos cambian en la imagen siguiente, no en el acto. */
const alDia = (pagina: Page): Promise<void> =>
  pagina.evaluate(
    () =>
      new Promise<void>((listo) => {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            listo();
          });
        });
      }),
  );
async function leer(pagina: Page, donde: string): Promise<string> {
  await alDia(pagina);
  return pagina.locator(donde).innerText();
}

const paso = async (pagina: Page): Promise<number> => Number(await leer(pagina, '.paso output'));
const huella = (pagina: Page): Promise<string> => leer(pagina, '.huella code');
const manivela = (pagina: Page) => pagina.getByRole('button', { name: 'Manivela' });
const seguida = (pagina: Page): Promise<string> => leer(pagina, '.caja .cual');

/** El centro de un elemento, para mover el ratón desde él. */
async function centro(pagina: Page, donde: string): Promise<{ x: number; y: number }> {
  const marco = await pagina.locator(donde).boundingBox();
  if (marco === null) throw new Error(`${donde} no se ve`);
  return { x: marco.x + marco.width / 2, y: marco.y + marco.height / 2 };
}

/** Dónde está en la pantalla la partícula que se sigue. */
async function dondeEsta(pagina: Page): Promise<{ x: number; y: number }> {
  const marco = await pagina.locator('.caja').boundingBox();
  if (marco === null) throw new Error('la caja no se ve');
  const [x, y] = await pagina
    .locator('.caja .rotulo')
    .evaluate(({ style }: HTMLElement) => ['--x', '--y'].map((eje) => Number(style.getPropertyValue(eje))));
  return { x: marco.x + (x ?? 0) * marco.width, y: marco.y + (1 - (y ?? 0)) * marco.height };
}

test.describe('la manivela', () => {
  test('pulsarla la pone en marcha, y pulsarla otra vez la para en un paso que escriben los programas', async ({
    page,
  }) => {
    await abrir(page);
    await manivela(page).click();
    await expect(manivela(page)).toHaveAttribute('aria-pressed', 'true');
    await expect.poll(() => paso(page)).toBeGreaterThan(20);
    await manivela(page).click();
    await expect(manivela(page)).toHaveAttribute('aria-pressed', 'false');
    const parada = await paso(page);
    expect(await huella(page)).toBe(huellaTras(64, parada, 2026));
    await page.waitForTimeout(200);
    expect(await paso(page)).toBe(parada);
  });

  test('girada a mano, media vuelta son 64 pasos, y al revés vuelve atrás', async ({ page }) => {
    await abrir(page);
    const { x, y } = await centro(page, '.manivela');
    const girar = async (desde: number, hasta: number): Promise<void> => {
      const en = (grados: number): [number, number] => {
        const angulo = (grados * Math.PI) / 180;
        return [x + 24 * Math.sin(angulo), y - 24 * Math.cos(angulo)];
      };
      await page.mouse.move(...en(desde));
      await page.mouse.down();
      const sentido = Math.sign(hasta - desde);
      for (let g = desde; g !== hasta; g += 15 * sentido) await page.mouse.move(...en(g + 15 * sentido));
      await page.mouse.up();
    };
    await girar(0, 180);
    expect(await paso(page)).toBe(65);
    await girar(180, 90);
    expect(await paso(page)).toBe(33);
    expect(await huella(page)).toBe(huellaTras(64, 33, 2026));
    await expect(manivela(page)).toHaveAttribute('aria-pressed', 'false');
  });

  test('al llegar al último paso vuelve a empezar, mucho antes de que la caja se caliente', async ({
    page,
  }) => {
    await abrir(page, { props: { cuantas: 1, seguida: 0, pasos: 8180 } });
    expect(await paso(page)).toBe(8180);
    await manivela(page).click();
    await expect.poll(() => paso(page)).toBeLessThan(4000);
    await manivela(page).click();
    expect(await huella(page)).toBe(huellaTras(1, await paso(page), 2026));
  });

  test('con movimiento reducido da la vuelta entera de una vez', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await abrir(page);
    await manivela(page).click();
    expect(await paso(page)).toBe(129);
    await expect(manivela(page)).toHaveAttribute('aria-pressed', 'false');
    await abrir(page, { props: { cuantas: 1, seguida: 0, pasos: 8192 } });
    await manivela(page).click();
    expect(await paso(page)).toBe(0);
  });
});

test.describe('coger una partícula', () => {
  test('pulsar otra la sigue, y pulsar en un hueco deja de seguir', async ({ page }) => {
    await abrir(page, { props: { cuantas: 1, seguida: undefined } });
    await expect(page.locator('.causas')).toBeHidden();
    await expect(page.locator('.numeros')).toBeHidden();
    await page.locator('.caja').focus();
    await page.keyboard.press('ArrowRight');
    expect(await seguida(page)).toBe('0');
    await expect(page.locator('.numeros')).toBeVisible();
    // Sus bytes no estaban en el HTML, porque al abrir no se seguía a ninguna.
    await expect(page.locator('.numero[data-campo="x"] .donde').first()).toHaveText(
      /^\s*[0-9A-F]{2}\s+23\s*$/u,
    );
    const { x, y } = await dondeEsta(page);
    const caja = await centro(page, '.caja');
    // Al otro lado del centro, a más de media celda de ella.
    await page.mouse.click(x + 1.6 * (caja.x - x) + 1, y + 1.6 * (caja.y - y) + 1);
    await page.keyboard.press('Escape');
    await expect(page.locator('.causas')).toBeHidden();
  });

  test('llevarla a otro sitio y soltarla cambia la caja, y se puede deshacer', async ({ page }) => {
    await abrir(page);
    const { x, y } = await dondeEsta(page);
    const caja = await centro(page, '.caja');
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(caja.x, caja.y, { steps: 5 });
    await page.waitForTimeout(150);
    await page.mouse.up();
    expect(await seguida(page)).toBe('37');
    const ahora = await dondeEsta(page);
    expect(ahora.x).toBeCloseTo(caja.x, 0);
    expect(ahora.y).toBeCloseTo(caja.y, 0);
    await expect(page.locator('.contagio')).toContainText('Acabas de tocar la 37.');
    await expect(page.locator('.huella')).toContainText('ningún programa da esta huella');
    await page.getByRole('button', { name: 'dejarla como si no la hubieras tocado' }).click();
    await expect(page.locator('.contagio')).toBeHidden();
    expect(await huella(page)).toBe(huellaTras(64, 1, 2026));
  });

  test('en marcha, se sigue a la que había debajo al pulsar', async ({ page }) => {
    await abrir(page, { props: { pasos: 60 } });
    await manivela(page).click();
    for (let vez = 0; vez < 8; vez += 1) {
      const { x, y } = await dondeEsta(page);
      await page.mouse.move(x, y);
      await page.mouse.down();
      const alPulsar = await seguida(page);
      // Lo que tarda un dedo en levantarse. Mientras, la partícula se ha ido de debajo.
      await page.waitForTimeout(110);
      await page.mouse.up();
      expect(await seguida(page)).toBe(alPulsar);
      await expect(page.locator('.causas')).toBeVisible();
    }
  });

  test('dar pasos con ella en la mano la suelta, y la huella vuelve a ser la de los programas', async ({
    page,
  }) => {
    await abrir(page, { props: { pasos: 100 } });
    const { x, y } = await dondeEsta(page);
    const caja = await centro(page, '.caja');
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(caja.x, caja.y, { steps: 4 });
    await expect(page.locator('.contagio')).toBeVisible();
    await page.keyboard.press(',');
    await page.keyboard.press(',');
    await page.mouse.up();
    await expect(page.locator('.contagio')).toBeHidden();
    expect(await paso(page)).toBe(98);
    expect(await huella(page)).toBe(huellaTras(64, 98, 2026));
  });

  test('las que la empujan llevan a cada una', async ({ page }) => {
    await abrir(page);
    await page.getByRole('button', { name: 'la 59' }).click();
    expect(await seguida(page)).toBe('59');
    await expect(page.locator('.quienes')).toContainText('la 37');
  });

  test('un byte de la memoria lleva a su partícula', async ({ page }) => {
    await abrir(page);
    const plano = page.locator('.plano');
    // El array empieza en el byte 16, y la y de cada partícula, 8 después: del 24 al 27 de los 64 de la línea.
    const ancho = (await plano.boundingBox())?.width ?? 0;
    const enLaY = { x: (ancho * 26) / 64, y: 60 };
    await plano.hover({ position: enLaY });
    await expect(plano.locator('.rotulo')).toHaveText(/^y de la \d+: bytes [\d.]+ a [\d.]+$/u);
    const deQuien = /de la (\d+)/u.exec(await plano.locator('.rotulo').innerText())?.[1];
    await plano.click({ position: enLaY });
    expect(await seguida(page)).toBe(deQuien);
  });
});

test.describe('los bits', () => {
  test('cambiar el último bit de la x se contagia a las demás', async ({ page }) => {
    await abrir(page);
    const bit = page.locator('.numero[data-campo="x"] button[value="0"]');
    await expect(bit).toHaveAttribute('aria-pressed', 'true');
    await bit.click();
    await expect(bit).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('.contagio')).toContainText('Hay una partícula con algún bit distinto');
    await page.locator('.caja').focus();
    await page.keyboard.press('.');
    await expect(page.locator('.contagio')).toContainText(/Hay \d+ partículas con algún bit distinto/u);
  });

  test('un bit que la sacaría de la caja no cambia, y se dice por qué', async ({ page }) => {
    await abrir(page);
    await page.locator('.numero[data-campo="x"] button[value="31"]').click();
    await expect(page.locator('.rechazo')).toContainText('la partícula quedaría fuera de la caja');
    await expect(page.locator('.contagio')).toBeHidden();
    expect(await huella(page)).toBe(huellaTras(64, 1, 2026));
  });

  test('con las flechas se recorre la tira, y solo un agujero es parada del tabulador', async ({ page }) => {
    await abrir(page);
    const tira = page.getByRole('toolbar', { name: 'Los 32 bits de la x' });
    await tira.locator('button[value="0"]').focus();
    await page.keyboard.press('ArrowLeft');
    await expect(tira.locator('button[value="1"]')).toBeFocused();
    await page.keyboard.press('Home');
    await expect(tira.locator('button[value="31"]')).toBeFocused();
    await expect(tira.locator('button[tabindex="0"]')).toHaveCount(1);
  });
});

test.describe('las versiones', () => {
  test('cambian dónde está todo y cuánto se lee, y no mueven nada', async ({ page }) => {
    await abrir(page);
    const antes = await huella(page);
    await expect(page.locator('.lectura')).toContainText('Están en 24 líneas de 64 bytes');
    await page.getByRole('radio', { name: 'P3' }).check({ force: true });
    await expect(page.locator('.cambio')).toContainText('Un array por campo');
    await expect(page.locator('.lectura')).toContainText('Están en 4 líneas de 64 bytes');
    await expect(page.locator('.campos [data-campo="dibujo"]')).toBeHidden();
    expect(await huella(page)).toBe(antes);
  });

  test('mover el principio del array parte las partículas, y desde P3 ya no se puede', async ({ page }) => {
    await abrir(page);
    const antes = await huella(page);
    const byte = (cual: string) =>
      page.getByRole('radio', { name: cual, exact: true }).and(page.locator('[name="principio"]'));
    await expect(byte('16')).toBeChecked();
    await expect(page.locator('.lectura')).toContainText('partidos entre dos líneas');
    await byte('0').check({ force: true });
    await expect(page.locator('.lectura')).toContainText('Sus 64 bytes caben en una línea.');
    await expect(page.locator('.numero[data-campo="x"] .donde').last()).toContainText('3588');
    expect(await huella(page)).toBe(antes);
    await byte('48').check({ force: true });
    await page.getByRole('radio', { name: 'P3' }).check({ force: true });
    await expect(byte('0')).toBeChecked();
    await expect(byte('48')).toBeDisabled();
    await page.getByRole('radio', { name: 'P2' }).check({ force: true });
    await expect(byte('48')).toBeChecked();
  });

  test('P0 empieza otra vez y baja a 1024 partículas si hay más', async ({ page }) => {
    await abrir(page, { props: { cuantas: 4096 } });
    await page.getByRole('radio', { name: 'P0' }).check({ force: true });
    expect(await paso(page)).toBe(0);
    await expect(page.getByRole('radio', { name: '1024' })).toBeChecked();
    await expect(page.locator('.caja')).toHaveAccessibleName('Caja con 1024 partículas');
  });

  test('con diez mil también anda', async ({ page }) => {
    await abrir(page, { props: { version: 'P9', cuantas: 10_000, seguida: 5000 } });
    await expect(page.locator('.lectura')).toContainText('las suma el hilo');
    await manivela(page).click();
    await expect.poll(() => paso(page), { timeout: 10_000 }).toBeGreaterThan(10);
    await manivela(page).click();
    expect(await huella(page)).toBe(huellaTras(10_000, await paso(page), 2026));
  });
});

test.describe('sin ratón', () => {
  test('con el teclado se elige, se avanza, se vuelve y se mueve', async ({ page }) => {
    await abrir(page);
    // El libro pasa la página con las flechas: las que usa la caja no le tienen que llegar.
    await page.evaluate(() => {
      const teclas: string[] = [];
      document.body.dataset['teclas'] = '';
      document.addEventListener('keydown', ({ key }) => {
        if (key === 'Shift') return;
        teclas.push(key);
        document.body.dataset['teclas'] = teclas.join(' ');
      });
    });
    await page.locator('.caja').focus();
    await page.keyboard.press('ArrowDown');
    expect(await seguida(page)).not.toBe('37');
    await expect(page.locator('.anuncio')).toContainText(/^Paso 1\. Partícula \d+, x /u);
    for (const tecla of ['.', '.', '.', ',']) await page.keyboard.press(tecla);
    expect(await paso(page)).toBe(3);
    await page.keyboard.press('Home');
    expect(await paso(page)).toBe(0);
    await page.keyboard.press('Shift+ArrowLeft');
    await expect(page.locator('.contagio')).toBeVisible();
    await page.keyboard.press(' ');
    await expect(manivela(page)).toHaveAttribute('aria-pressed', 'true');
    await page.keyboard.press(' ');
    await expect(manivela(page)).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('body')).toHaveAttribute('data-teclas', '');
    // Las que no usa, sí.
    await page.keyboard.press('PageDown');
    await expect(page.locator('body')).toHaveAttribute('data-teclas', 'PageDown');
  });

  test('con el dedo se lleva la que se sigue, y la página no se desplaza', async ({ browser }) => {
    const contexto = await browser.newContext({ hasTouch: true });
    const page = await contexto.newPage();
    await abrir(page, { ancho: 390 });
    await page.setViewportSize({ width: 390, height: 600 });
    await page.locator('.caja').scrollIntoViewIfNeeded();
    const pantalla = await contexto.newCDPSession(page);
    const dedo = async (type: 'touchStart' | 'touchMove' | 'touchEnd', x = 0, y = 0): Promise<void> => {
      await pantalla.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: type === 'touchEnd' ? [] : [{ x, y }],
      });
    };
    const antes = await page.evaluate(() => scrollY);
    const { x, y } = await dondeEsta(page);
    await dedo('touchStart', x, y);
    for (let k = 1; k <= 10; k += 1) await dedo('touchMove', x - 4 * k, y + 12 * k);
    await page.waitForTimeout(150);
    await dedo('touchEnd');
    await expect(page.locator('.contagio')).toContainText('Acabas de tocar la 37.');
    const ahora = await dondeEsta(page);
    expect(ahora.x).toBeCloseTo(x - 40, 0);
    expect(ahora.y).toBeCloseTo(y + 120, 0);
    expect(await page.evaluate(() => scrollY)).toBe(antes);
    await contexto.close();
  });

  test('con el dedo se elige tocando, y arrastrar otra no la mueve', async ({ browser }) => {
    const contexto = await browser.newContext({
      hasTouch: true,
      isMobile: true,
      viewport: { width: 390, height: 800 },
    });
    const page = await contexto.newPage();
    await abrir(page, { ancho: 390 });
    const caja = await page.locator('.caja').boundingBox();
    if (caja === null) throw new Error('la caja no se ve');
    await page.touchscreen.tap(caja.x + caja.width * 0.3, caja.y + caja.height * 0.7);
    expect(await seguida(page)).not.toBe('37');
    await expect(page.locator('.contagio')).toBeHidden();
    await contexto.close();
  });
});

test.describe('cómo se ve', () => {
  for (const tema of ['light', 'dark'] as const) {
    test(`no se sale por los lados en ningún ancho, en ${tema === 'light' ? 'claro' : 'oscuro'}`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme: tema });
      for (const ancho of [320, 390, 768, 1024, 1440, 1920]) {
        await abrir(page, { ancho });
        const sobra = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(sobra, `a ${ancho} px`).toBeLessThanOrEqual(0);
      }
    });

    test(`axe no encuentra nada en ${tema === 'light' ? 'claro' : 'oscuro'}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: tema });
      await abrir(page);
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.map(({ id, nodes }) => `${id}: ${nodes.map(({ html }) => html).join(' ')}`)).toEqual(
        [],
      );
    });
  }

  test('ni los pasos, ni tocar una partícula, ni un bit rechazado mueven lo que hay debajo', async ({
    page,
  }) => {
    const alto = async (): Promise<number> => {
      await alDia(page);
      return (await page.locator('caja-de-particulas').boundingBox())?.height ?? 0;
    };
    for (const ancho of [320, 390, 820, 1280]) {
      await abrir(page, { ancho });
      const suyo = await alto();
      await page.locator('.caja').focus();
      for (let k = 0; k < 20; k += 1) {
        await page.keyboard.press('.');
        expect(await alto(), `a ${ancho} px, en el paso ${k + 2}`).toBeCloseTo(suyo, 0);
      }
      await page.keyboard.press('Shift+ArrowUp');
      expect(await alto(), `a ${ancho} px, al tocarla`).toBeCloseTo(suyo, 0);
      await page.locator('.numero[data-campo="x"] button[value="31"]').click();
      await expect(page.locator('.rechazo')).not.toBeEmpty();
      expect(await alto(), `a ${ancho} px, al rechazar un bit`).toBeCloseTo(suyo, 0);
    }
  });

  test('con el texto al 200 % cabe en un móvil', async ({ page }) => {
    await abrir(page, { ancho: 390 });
    await page.addStyleTag({ content: 'html { font-size: 200%; }' });
    const sobra = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(sobra).toBeLessThanOrEqual(0);
  });

  test('sin JavaScript están el dibujo, los bytes y lo que se cuenta', async ({ page }) => {
    await abrir(page, { sinGuion: true });
    await expect(page.locator('.estampa > svg')).toBeVisible();
    await expect(page.locator('.estampa-de-la-memoria svg')).toBeVisible();
    await expect(page.locator('.empuje')).toContainText('La empujan 5');
    await expect(page.locator('.lectura')).toContainText('Ocupa el sitio 56.');
    await expect(page.locator('canvas')).toBeHidden();
  });

  test('en papel sale la estampa, puesta al día', async ({ page }) => {
    await abrir(page);
    const antes = await page.locator('.estampa').innerHTML();
    await page.locator('.caja').focus();
    for (let k = 0; k < 5; k += 1) await page.keyboard.press('.');
    await page.evaluate(() => dispatchEvent(new Event('beforeprint')));
    await page.emulateMedia({ media: 'print' });
    await expect(page.locator('canvas')).toBeHidden();
    await expect(page.locator('.estampa > svg')).toHaveCSS('visibility', 'visible');
    expect(await page.locator('.estampa').innerHTML()).not.toBe(antes);
  });

  test('si el libro la cambia de página, sigue donde estaba y responde', async ({ page }) => {
    await abrir(page);
    await page.locator('.caja').focus();
    for (let k = 0; k < 5; k += 1) await page.keyboard.press('.');
    await page.evaluate(() => {
      const caja = document.querySelector('caja-de-particulas');
      if (caja !== null) document.querySelector('main')?.append(document.createElement('hr'), caja);
    });
    expect(await paso(page)).toBe(6);
    await expect
      .poll(async () => {
        await page.locator('.caja').press('.');
        return paso(page);
      })
      .toBeGreaterThan(6);
  });

  test('partida en varias páginas, anda en la del dibujo aunque empiece mucho antes', async ({ page }) => {
    await abrir(page, { ancho: 390, props: { memoria: false } });
    await page.addStyleTag({
      content: `main { columns: 358px; column-gap: 32px; column-fill: auto; block-size: 420px; overflow: hidden }
        figcaption, .hojas { break-after: column }`,
    });
    const caja = page.locator('.caja');
    await caja.scrollIntoViewIfNeeded();
    await expect(page.locator('figcaption')).not.toBeInViewport();
    await caja.focus();
    await page.keyboard.press('Space');
    await expect.poll(() => paso(page)).toBeGreaterThan(5);
  });

  for (const sinGuion of [true, false]) {
    test(`dos cajas en la misma página no se quitan los mandos, ${sinGuion ? 'sin' : 'con'} JavaScript`, async ({
      page,
    }) => {
      await abrir(page, { sinGuion, detras: [{ version: 'P8', cuantas: 256 }] });
      const elegidos = (cual: number): Promise<readonly string[]> =>
        page
          .locator('caja-de-particulas')
          .nth(cual)
          .locator('input[type="radio"]:checked')
          .evaluateAll((mandos: readonly HTMLInputElement[]) => mandos.map(({ value }) => value));
      expect(await elegidos(0)).toEqual(['64', 'P1', '16', 'x']);
      expect(await elegidos(1)).toEqual(['256', 'P8', '0', 'x']);
      if (sinGuion) return;
      await page.getByRole('radio', { name: 'P3' }).first().check({ force: true });
      await alDia(page);
      expect(await elegidos(0)).toEqual(['64', 'P3', '0', 'x']);
      expect(await elegidos(1)).toEqual(['256', 'P8', '0', 'x']);
    });
  }

  test('la caja sola no habla de la memoria', async ({ page }) => {
    await abrir(page, { props: { memoria: false } });
    await expect(page.locator('.lado-de-la-memoria')).toHaveCount(0);
    await expect(page.locator('.huella')).toHaveCount(0);
    await manivela(page).click();
    await expect.poll(() => paso(page)).toBeGreaterThan(5);
  });
});
