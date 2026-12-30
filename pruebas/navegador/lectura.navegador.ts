/**
 * Un capítulo construido de verdad y abierto en Chrome: es un libro. Se pasan sus hojas con las flechas,
 * con la rueda, por la esquina o con el dedo; la hoja que se dobla es la página que había; un enlace lleva
 * a su página, y al cambiar la letra o la ventana se sigue leyendo por el mismo sitio.
 */
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { servirCarpeta } from '#herramientas/auditoria/navegador/servidor.ts';
import type { Servidor } from '#herramientas/auditoria/navegador/servidor.ts';
import { construir } from '../construccion/construir.ts';

const RAIZ = new URL('../../', import.meta.url);
const CAPITULO = '/libro/procesos/';
const CON_NOMBRES = 'Un procesador x86-64 lee UTF-8, igual que uno RISC-V o un Cortex-M4. '.repeat(8).trim();
const ANCHOS = [320, 390, 768, 1024, 1440, 1920] as const;
/** Un solo bloque que sigue durante muchas páginas, y que lleva la cuenta. */
const LISTA_LARGA = Array.from(
  { length: 90 },
  (_, i) =>
    `${i + 1}. Con el **hilo** número ${i + 1} van ${'muchos, '.repeat(i % 9)}más de los que _hacen falta_.`,
).join('\n');

const COMPARTEN = 'Todos leen y escriben la misma memoria, y cada uno lleva su pila. ';
/** Con más renglones que su capitular, que si no entraría en el párrafo de debajo. */
const PRIMERO = `Un proceso puede tener varios hilos. ${COMPARTEN.repeat(4)}`;

const PARA_ELEGIR = `<p><label><input type="radio" name="hilos" value="uno" /> Uno</label> <label><input type="radio" name="hilos" value="dos" checked /> Dos</label> <select aria-label="Cuántos procesos"><option>Uno</option><option>Dos</option></select></p>

<div class="se-corre"><p>${'Una línea que no cabe y hay que correrla. '.repeat(6)}</p></div>`;

/** Una nota va al margen si la siguen dos párrafos, y el segundo puede haber quedado en otra página. */
const CON_NOTA = `<aside class="ed-nota" data-hueco="margen"><p>Una nota al margen, con sus líneas.</p></aside>

${COMPARTEN.repeat(8)}

${COMPARTEN.repeat(8)}`;

/** Un elemento propio que ocupa varias páginas. En la copia deja de ser de HTML. */
const PROPIO = `<ed-larga>${Array.from({ length: 70 }, (_, i) => `<div>Lo que va en el puesto ${i + 1} de una caja muy larga.</div>`).join('')}</ed-larga>`;

/** Una lámina sin dibujar, que son fichas con mucho texto. Mira si le falta el dibujo para saber cómo se coloca. */
const SIN_DIBUJO = `<figure class="lamina">
<figcaption>Una lámina sin dibujar</figcaption>
<p class="lamina__sin-dibujo">Todavía no tiene dibujo.</p>
<ol>${Array.from({ length: 60 }, (_, i) => `<li>La pieza ${i + 1} <em>hace</em> lo suyo.</li>`).join('')}</ol>
<p>Esto es lo que deja fuera.</p>
<p>Y de aquí sale.</p>
</figure>`;

let servidor: Servidor;
test.beforeAll(async () => {
  test.setTimeout(600_000);
  const { bien, avisos } = await construir('lectura', {
    'v2/procesos.mdx': await readFile(new URL('pruebas/pagina/v2/procesos.mdx', RAIZ), 'utf8'),
    'v2/hilos.mdx': `${PRIMERO}\n\n${PARA_ELEGIR}\n\n${CON_NOMBRES}\n\n| Con guion |\n|---|\n| ${CON_NOMBRES} |\n\n${SIN_DIBUJO}\n\n${LISTA_LARGA}\n\n${CON_NOTA}\n\n${PROPIO}\n\nY ya está.`,
  });
  expect(bien, avisos).toBe(true);
  servidor = await servirCarpeta(fileURLToPath(new URL('.cache/construccion/lectura/dist/', RAIZ)));
});
test.afterAll(() => servidor.cerrar());

const EN_PAPEL = { width: 1440, height: 900 } as const;
const EN_TELEFONO = { width: 390, height: 844 } as const;

async function abrir(
  pagina: Page,
  ventana: { readonly width: number; readonly height: number } = EN_PAPEL,
  ruta = CAPITULO,
): Promise<void> {
  await pagina.setViewportSize(ventana);
  await pagina.goto(servidor.origen + ruta);
  await pagina.evaluate(() => document.fonts.ready);
}

const libro = (pagina: Page): Locator => pagina.locator('[data-libro]');
const hojaEnElAire = (pagina: Page): Locator => pagina.locator('.vuelo');
/** «Página 4 de 9», que es lo que oye quien no ve el libro. */
const lugar = (pagina: Page): Locator => pagina.locator('[data-aviso]');

/** Si el principio de un elemento está dentro de las hojas que se ven. */
const aLaVista = (elemento: Locator): Promise<boolean> =>
  elemento.evaluate((suyo) => {
    const caja = suyo.getClientRects()[0];
    const hojas = document.querySelector('.hojas')?.getBoundingClientRect();
    return (
      caja !== undefined &&
      hojas !== undefined &&
      caja.left >= hojas.left &&
      caja.left < hojas.right &&
      caja.top >= hojas.top &&
      caja.bottom <= hojas.bottom
    );
  });

test('sin JavaScript se lee, se pasa de página deslizando y no queda ningún botón que no haga nada', async ({
  browser,
}) => {
  const contexto = await browser.newContext({ javaScriptEnabled: false });
  const pagina = await contexto.newPage();
  await pagina.setViewportSize(EN_TELEFONO);
  await pagina.goto(servidor.origen + CAPITULO);
  await expect(pagina.getByRole('heading', { level: 1 })).toHaveText('Un programa en marcha');
  await expect(pagina.locator('.agarre')).toHaveCount(2);
  for (const agarre of await pagina.locator('.agarre').all()) await expect(agarre).toBeHidden();

  await pagina
    .getByRole('navigation', { name: 'En este capítulo' })
    .getByRole('link', { name: 'Estados de un proceso' })
    .click();
  await expect
    .poll(() => aLaVista(pagina.getByRole('heading', { name: 'Estados de un proceso' })))
    .toBe(true);

  await pagina.goto(servidor.origen + CAPITULO);
  await pagina.getByRole('link', { name: /^Volumen II\./u }).click();
  await expect(pagina).toHaveURL(/\/volumenes\/2\/$/u);
  await pagina.getByRole('link', { name: 'Un programa en marcha' }).click();
  await expect(pagina).toHaveURL(new RegExp(`${CAPITULO}$`, 'u'));
  await contexto.close();
});

test('un nombre con guion no queda partido entre dos líneas, y se busca y se copia con su guion', async ({
  page,
}) => {
  const partidos = () =>
    page
      .locator('.entero')
      .evaluateAll((nombres) => nombres.filter((nombre) => nombre.getClientRects().length > 1).length);
  let seHabrianPartido = 0;
  for (const width of ANCHOS) {
    await abrir(page, { width, height: 900 }, '/libro/hilos/');
    await expect(page.locator('.entero')).toHaveCount(64);
    expect(await partidos(), `a ${width} px`).toBe(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
    await page.addStyleTag({ content: '.entero { white-space: normal !important }' });
    seHabrianPartido += await partidos();
  }
  // Si no se partiera ninguno sin la regla, lo de arriba no probaría nada.
  expect(seHabrianPartido).toBeGreaterThan(0);

  // Lo que hace Ctrl+F, y lo que se llevaría quien copiase lo encontrado.
  expect(await page.evaluate<unknown>("window.find('procesador x86-64 lee')")).toBe(true);
  expect(await page.evaluate(() => getSelection()?.toString())).toBe('procesador x86-64 lee');
});

test('el tema elegido se recuerda y se pone antes de pintar', async ({ page }) => {
  await abrir(page, EN_PAPEL, '/volumenes/');
  const papel = () => page.locator('.hojas').evaluate((hojas) => getComputedStyle(hojas).backgroundColor);
  const claro = await papel();
  await page.getByRole('button', { name: /luz/u }).click();
  await expect(page.locator('html')).toHaveAttribute('data-tema', 'oscuro');
  expect(await papel()).not.toBe(claro);

  // El tema ya está puesto cuando el navegador llega al cuerpo de la página siguiente.
  await page.addInitScript(() => {
    new MutationObserver((_, vigia) => {
      if (document.querySelector('body') === null) return;
      document.documentElement.dataset['alLlegar'] = document.documentElement.dataset['tema'] ?? 'ninguno';
      vigia.disconnect();
    }).observe(document, { childList: true, subtree: true });
  });
  await page.goto(servidor.origen + CAPITULO);
  await expect(page.locator('html')).toHaveAttribute('data-al-llegar', 'oscuro');
  await page.keyboard.press('t');
  await expect(page.locator('html')).toHaveAttribute('data-tema', 'claro');
});

test('las hojas se pasan con las flechas, con la rueda y por la esquina, una cada vez', async ({ page }) => {
  await abrir(page);
  await expect(lugar(page)).toHaveText(/^Página 2 de/u);
  await expect(page.getByRole('button', { name: 'Página anterior' })).toBeHidden();

  await page.keyboard.press('ArrowRight');
  await expect(hojaEnElAire(page)).toBeVisible();
  await expect(hojaEnElAire(page)).toHaveCount(0);
  await expect(lugar(page)).toHaveText(/^Página 4 de/u);

  // Un empujón de la rueda llega en muchos trozos y pasa una sola hoja.
  await page.locator('.hojas').hover();
  // Todos seguidos: esperando a cada uno, en una máquina cargada parecerían empujones distintos.
  await Promise.all(Array.from({ length: 6 }, () => page.mouse.wheel(0, 60)));
  await expect(lugar(page)).toHaveText(/^Página 6 de/u);

  await page.getByRole('button', { name: 'Página anterior' }).click();
  await expect(lugar(page)).toHaveText(/^Página 4 de/u);
  await page.keyboard.press('Home');
  await expect(lugar(page)).toHaveText(/^Página 2 de/u);
  await expect(page.getByRole('heading', { level: 1 })).toBeInViewport();
});

test('pasar la hoja no vuelve a cargar la letra, aunque haya hojas de estilo entre los párrafos', async ({
  page,
}) => {
  await abrir(page);
  // Astro las deja ahí al escribir el capítulo. Una por bloque, para que caiga en la hoja que se pase. Cada una es
  // distinta, como las suyas: con varias iguales, Chrome carga las letras hasta por una hoja vacía.
  await page.evaluate(() => {
    for (const [cual, bloque] of document.querySelectorAll('.hojas > .paginas > p').entries()) {
      const hoja = document.createElement('style');
      hoja.textContent = `@layer componentes { .de-prueba-${String(cual)} { color: red } }`;
      bloque.before(hoja);
    }
  });
  const estarQuieto = () =>
    page.evaluate(async () => {
      for (let vez = 0; vez < 3; vez += 1) await new Promise(requestAnimationFrame);
      await document.fonts.ready;
    });
  await estarQuieto();
  await page.evaluate(() => {
    document.fonts.addEventListener('loading', () => {
      document.body.dataset['cargas'] = String(Number(document.body.dataset['cargas'] ?? 0) + 1);
    });
  });
  for (const pagina of [4, 6, 8]) {
    await page.keyboard.press('PageDown');
    await expect(lugar(page)).toHaveText(new RegExp(`^Página ${String(pagina)} de`, 'u'));
    await expect(hojaEnElAire(page)).toHaveCount(0);
    await estarQuieto();
  }
  await expect(page.locator('body')).not.toHaveAttribute('data-cargas');
  // Si Chrome no las cargara de nuevo con una hoja así, lo de arriba no probaría nada.
  await page.addStyleTag({ content: '@layer componentes { .de-prueba { color: blue } }' });
  await expect(page.locator('body')).toHaveAttribute('data-cargas', /[1-9]/u);
});

test('al pasar la hoja, lo que estaba elegido en la página sigue elegido', async ({ page }) => {
  await abrir(page, EN_TELEFONO, '/libro/hilos/');
  const elegida = page.locator('.hojas > .paginas input[value="dos"]');
  await expect(elegida).toBeChecked();
  // Se pasan hojas hasta llegar a la de la pregunta.
  const enLasCopias = await page.evaluate(async () => {
    const copias = () => [...document.querySelectorAll<HTMLInputElement>('.vuelo input[value="dos"]')];
    const hasta = async (selector: string, esta: boolean): Promise<void> => {
      while ((document.querySelector(selector) !== null) !== esta) await new Promise(requestAnimationFrame);
    };
    for (let hoja = 0; hoja < 6 && copias().length === 0; hoja += 1) {
      await hasta('.vuelo', false);
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
      await hasta('.vuelo .hoja', true);
    }
    return copias().map((una) => una.checked);
  });
  expect(enLasCopias).toContain(true);
  expect(enLasCopias).not.toContain(false);
  await expect(hojaEnElAire(page)).toHaveCount(0);
  await expect(elegida).toBeChecked();
});

test('lo que se ha corrido y lo que se ha elegido en una lista siguen igual en la hoja que vuela', async ({
  page,
}) => {
  await abrir(page, EN_TELEFONO, '/libro/hilos/');
  await page.addStyleTag({ content: '.se-corre { overflow-x: auto; white-space: nowrap }' });
  await page.locator('.hojas > .paginas select').selectOption('Dos');
  const corrida = page.locator('.hojas > .paginas .se-corre');
  await corrida.evaluate((una) => {
    una.scrollLeft = 120;
  });
  await expect(corrida).toHaveAttribute('data-corrido', '120 0');
  // La hoja va en franjas, y cada una lleva su copia. Se miran todas, en todos los fotogramas, hasta pasar la de la pregunta.
  const { corridas, elegidas, aLaVez } = await page.evaluate(async () => {
    const [corridas, elegidas] = [new Set<number>(), new Set<string>()];
    let aLaVez = 0;
    const enElAire = () => document.querySelector('.vuelo') !== null;
    const fotograma = () => new Promise(requestAnimationFrame);
    for (let hoja = 0; hoja < 6 && (corridas.size === 0 || elegidas.size === 0); hoja += 1) {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
      while (!enElAire()) await fotograma();
      while (enElAire()) {
        const suyas = document.querySelectorAll('.vuelo .se-corre');
        aLaVez = Math.max(aLaVez, suyas.length);
        for (const { scrollLeft } of suyas) corridas.add(scrollLeft);
        for (const { value } of document.querySelectorAll<HTMLSelectElement>('.vuelo select'))
          elegidas.add(value);
        await fotograma();
      }
    }
    return { corridas: [...corridas], elegidas: [...elegidas], aLaVez };
  });
  expect(corridas).toEqual([120]);
  expect(elegidas).toEqual(['Dos']);
  expect(aLaVez).toBeGreaterThan(1);
});

test('nada de lo que se pone y se quita al pasar la hoja obliga a componer el capítulo', async ({ page }) => {
  await abrir(page);
  await page.keyboard.press('ArrowRight');
  await expect(hojaEnElAire(page).locator('.franja').first()).toBeAttached();
  // Al quitar o esconder algo que aísla sus contadores, Chrome recuenta las listas de toda la página.
  const { conContadoresAparte, escondidas } = await page.evaluate(() => ({
    conContadoresAparte: [...document.querySelectorAll('.adorno, .vuelo, .vuelo *')]
      .filter((uno) => /strict|content|style/u.test(getComputedStyle(uno).contain))
      .map(({ className }) => className),
    // Un contenedor de tamaño, como un simulador, también los aísla, y `contain` no lo dice: lo que lo lleva dentro se
    // vuelve transparente, y no se esconde.
    escondidas: [...document.querySelectorAll('.vuelo :is(.franja, .cara)')]
      .filter((una) => getComputedStyle(una).display === 'none')
      .map(({ className }) => className),
  }));
  expect(conContadoresAparte).toEqual([]);
  expect(escondidas).toEqual([]);
});

test('la esquina se levanta en el acto, y la hoja se monta cuando eso ya se ha visto', async ({ page }) => {
  await abrir(page);
  const { quieta, pedida } = await page.evaluate(() => {
    const comoVa = () => {
      const esquina = document.querySelector('.agarre[data-paso="siguiente"]');
      if (esquina === null) throw new Error('No hay por dónde coger la hoja');
      return {
        esquina: Number.parseFloat(getComputedStyle(esquina, '::after').inlineSize),
        montada: document.querySelector('.vuelo .hoja') !== null,
      };
    };
    const quieta = comoVa();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    return { quieta, pedida: comoVa() };
  });
  expect(pedida.esquina).toBeGreaterThan(2 * quieta.esquina);
  expect(pedida.montada).toBe(false);
  await expect(hojaEnElAire(page).locator('.hoja')).toHaveCount(1);
  await expect(hojaEnElAire(page)).toHaveCount(0);
  await expect(lugar(page)).toHaveText(/^Página 4 de/u);
});

test('si se pide otra hoja antes de que salga la primera, se pasan las dos', async ({ page }) => {
  await abrir(page);
  await page.evaluate(() => {
    for (let i = 0; i < 2; i += 1)
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
  });
  await expect(hojaEnElAire(page)).toHaveCount(1);
  await expect(hojaEnElAire(page)).toHaveCount(0);
  await expect(lugar(page)).toHaveText(/^Página 6 de/u);
  await expect(libro(page)).not.toHaveAttribute('data-pasando');
});

test('la segunda hoja, pedida con la primera cayendo, también enseña su esquina y cae igual de despacio', async ({
  page,
}) => {
  await abrir(page);
  const { montadaEnseguida, sola, segunda } = await page.evaluate(async () => {
    const espera = (ms: number) => new Promise((listo) => setTimeout(listo, ms));
    const enElAire = () => document.querySelector('.vuelo') !== null;
    const pedir = () =>
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    const loQueTarda = async (): Promise<number> => {
      const desde = performance.now();
      while (enElAire()) await new Promise(requestAnimationFrame);
      return performance.now() - desde;
    };
    pedir();
    const sola = await loQueTarda();
    pedir();
    while (document.querySelector('.vuelo .hoja') === null) await espera(1);
    await espera(100);
    pedir();
    const caida = loQueTarda();
    await new Promise(requestAnimationFrame);
    const montadaEnseguida = document.querySelector('.vuelo .hoja') !== null;
    return { montadaEnseguida, sola, segunda: await caida };
  });
  expect(montadaEnseguida).toBe(false);
  expect(segunda).toBeGreaterThan(0.75 * sola);
});

test('con un diálogo encima, las teclas no pasan las hojas ni cambian el tema de lo que hay debajo', async ({
  page,
}) => {
  await abrir(page);
  await page.keyboard.press('ArrowRight');
  await expect(lugar(page)).toHaveText(/^Página 4 de/u);
  await expect(hojaEnElAire(page)).toHaveCount(0);
  await page.evaluate(() => {
    const dialogo = document.createElement('dialog');
    dialogo.append(document.createElement('button'));
    document.body.append(dialogo);
    dialogo.showModal();
  });
  await expect(page.locator('dialog button')).toBeFocused();
  for (const tecla of ['ArrowRight', 'PageDown', 'End', 't']) await page.keyboard.press(tecla);
  await expect(page.locator('html')).not.toHaveAttribute('data-tema');
  await expect(hojaEnElAire(page)).toHaveCount(0);
  await expect(lugar(page)).toHaveText(/^Página 4 de/u);

  // Cerrado el diálogo, las teclas vuelven a ser del libro.
  await page.keyboard.press('Escape');
  await expect(page.locator('dialog')).toBeHidden();
  await page.keyboard.press('ArrowRight');
  await expect(lugar(page)).toHaveText(/^Página 6 de/u);
});

test('la hoja sigue al ratón: si se suelta pronto, vuelve; si se lleva lejos, pasa', async ({ page }) => {
  await abrir(page);
  const esquina = await page.getByRole('button', { name: 'Página siguiente' }).boundingBox();
  if (esquina === null) throw new Error('No hay por dónde coger la hoja');
  const [x, y] = [esquina.x + esquina.width - 8, esquina.y + esquina.height - 20];
  const llevarHasta = async (destino: number): Promise<void> => {
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(destino, y - 30, { steps: 12 });
    await expect(hojaEnElAire(page)).toBeVisible();
    // Quieta un momento, para soltarla sin impulso.
    for (let i = 0; i < 8; i += 1) await page.mouse.move(destino + (i % 2), y - 30);
    await page.mouse.up();
    await expect(hojaEnElAire(page)).toHaveCount(0);
  };
  await llevarHasta(x - 250);
  await expect(lugar(page)).toHaveText(/^Página 2 de/u);
  await llevarHasta(x - 1000);
  await expect(lugar(page)).toHaveText(/^Página 4 de/u);
});

test.describe('con el dedo', () => {
  test.use({ hasTouch: true, viewport: EN_TELEFONO });

  interface Punto {
    readonly x: number;
    readonly y: number;
  }

  /** Dedos de verdad: Chrome recibe los toques y decide él qué es un gesto, un clic o una ampliación. */
  async function ponerDedos(pagina: Page) {
    const chrome = await pagina.context().newCDPSession(pagina);
    // Cada aviso lleva su hora, 8 ms después del anterior. Si la pusiera Chrome al atenderlo, en una máquina cargada
    // pasaría un rato antes de levantar el dedo, y para el libro se habría parado.
    let hora = 0;
    const mandar =
      (type: 'touchStart' | 'touchMove' | 'touchEnd') =>
      (...dedos: readonly Punto[]): Promise<unknown> => {
        hora = Math.max(hora + 0.008, type === 'touchStart' ? Date.now() / 1000 : 0);
        return chrome.send('Input.dispatchTouchEvent', {
          type,
          touchPoints: dedos.map((dedo, id) => ({ ...dedo, id })),
          timestamp: hora,
        });
      };
    const [posar, mover, levantar] = [mandar('touchStart'), mandar('touchMove'), mandar('touchEnd')];
    /** Despacio y parándose antes de levantarlo, para que no cuente el impulso. */
    const arrastrar = async (de: Punto, a: Punto): Promise<void> => {
      await posar(de);
      for (let paso = 1; paso <= 12; paso += 1)
        await mover({ x: de.x + ((a.x - de.x) * paso) / 12, y: de.y + ((a.y - de.y) * paso) / 12 });
      for (let quieto = 0; quieto < 8; quieto += 1) await mover({ x: a.x + (quieto % 2), y: a.y });
    };
    return { posar, mover, levantar, arrastrar };
  }

  const EN_MEDIO = { x: 330, y: 420 } as const;

  test('la hoja sale desde donde está, sigue al dedo y pasa solo si se lleva más allá de la mitad', async ({
    page,
  }) => {
    await abrir(page, EN_TELEFONO);
    const dedos = await ponerDedos(page);
    await dedos.arrastrar(EN_MEDIO, { x: 260, y: 430 });
    await expect(hojaEnElAire(page)).toBeVisible();
    await dedos.levantar();
    await expect(hojaEnElAire(page)).toHaveCount(0);
    await expect(lugar(page)).toHaveText(/^Página 2 de/u);

    await dedos.arrastrar(EN_MEDIO, { x: 60, y: 430 });
    await dedos.levantar();
    await expect(hojaEnElAire(page)).toHaveCount(0);
    await expect(lugar(page)).toHaveText(/^Página 3 de/u);

    // Y hacia el otro lado, lo mismo.
    await dedos.arrastrar({ x: 40, y: 420 }, { x: 110, y: 420 });
    await dedos.levantar();
    await expect(hojaEnElAire(page)).toHaveCount(0);
    await expect(lugar(page)).toHaveText(/^Página 3 de/u);
    await dedos.arrastrar({ x: 40, y: 420 }, { x: 330, y: 420 });
    await dedos.levantar();
    await expect(lugar(page)).toHaveText(/^Página 2 de/u);
  });

  test('un golpe de dedo corto pasa la hoja hacia cada lado', async ({ page }) => {
    await abrir(page, EN_TELEFONO);
    const dedos = await ponerDedos(page);
    const golpe = async (de: Punto, hacia: number): Promise<void> => {
      // Sin esperar a cada toque: es la rapidez lo que cuenta.
      await Promise.all([
        dedos.posar(de),
        ...[20, 50, 90, 130].map((lejos) => dedos.mover({ x: de.x + hacia * lejos, y: de.y })),
        dedos.levantar(),
      ]);
      await expect(hojaEnElAire(page)).toHaveCount(0);
    };
    await golpe({ x: 300, y: 400 }, -1);
    await expect(lugar(page)).toHaveText(/^Página 3 de/u);
    await golpe({ x: 90, y: 400 }, 1);
    await expect(lugar(page)).toHaveText(/^Página 2 de/u);
  });

  test('dos golpes seguidos pasan dos hojas, aunque la primera siga en el aire', async ({ page }) => {
    await abrir(page, EN_TELEFONO);
    const dedos = await ponerDedos(page);
    const golpe = (hacia: number): Promise<unknown> =>
      Promise.all([
        dedos.posar({ x: 195, y: 400 }),
        ...[20, 50, 90, 130].map((lejos) => dedos.mover({ x: 195 + hacia * lejos, y: 400 })),
        dedos.levantar(),
      ]);
    for (const [hacia, llega] of [
      [-1, /^Página 4 de/u],
      [1, /^Página 2 de/u],
    ] as const) {
      await golpe(hacia);
      await golpe(hacia);
      await expect(hojaEnElAire(page)).toHaveCount(0);
      await expect(lugar(page)).toHaveText(llega);
    }
  });

  test('tocar la esquina pasa la hoja, y tocar el texto no', async ({ page }) => {
    await abrir(page, EN_TELEFONO);
    const esquina = await page.getByRole('button', { name: 'Página siguiente' }).boundingBox();
    if (esquina === null) throw new Error('No hay por dónde coger la hoja');
    await page.touchscreen.tap(esquina.x + esquina.width / 2, esquina.y + esquina.height / 2);
    await expect(lugar(page)).toHaveText(/^Página 3 de/u);
    await expect(hojaEnElAire(page)).toHaveCount(0);

    await page.touchscreen.tap(200, 400);
    // Justo encima de la esquina: Chrome lleva el clic al botón, pero el dedo no se ha posado en él.
    await page.touchscreen.tap(esquina.x + esquina.width / 2, esquina.y - 6);
    await expect(hojaEnElAire(page)).toHaveCount(0);
    await expect(lugar(page)).toHaveText(/^Página 3 de/u);
  });

  test('dos dedos amplían y no pasan la hoja; ampliada, un dedo mueve la página', async ({ page }) => {
    await abrir(page, EN_TELEFONO);
    const dedos = await ponerDedos(page);
    const [uno, otro] = [
      { x: 180, y: 400 },
      { x: 220, y: 440 },
    ];
    await dedos.posar(uno);
    await dedos.posar(uno, otro);
    for (const lejos of [15, 40, 80, 120])
      await dedos.mover({ x: uno.x - lejos, y: uno.y }, { x: otro.x + lejos, y: otro.y });
    await dedos.levantar();
    await expect(hojaEnElAire(page)).toHaveCount(0);
    await expect(lugar(page)).toHaveText(/^Página 2 de/u);

    expect(await page.evaluate(() => window.visualViewport?.scale)).toBeGreaterThan(1.2);
    await dedos.arrastrar(EN_MEDIO, { x: 80, y: 430 });
    await dedos.levantar();
    await expect(hojaEnElAire(page)).toHaveCount(0);
    await expect(lugar(page)).toHaveText(/^Página 2 de/u);
  });

  test('si el segundo dedo llega tarde, la hoja vuelve; y arrastrar hacia arriba no la coge', async ({
    page,
  }) => {
    await abrir(page, EN_TELEFONO);
    const dedos = await ponerDedos(page);
    await dedos.arrastrar(EN_MEDIO, { x: 80, y: 430 });
    await expect(hojaEnElAire(page)).toBeVisible();
    await dedos.posar({ x: 80, y: 430 }, { x: 200, y: 300 });
    await dedos.levantar();
    await expect(hojaEnElAire(page)).toHaveCount(0);
    await expect(lugar(page)).toHaveText(/^Página 2 de/u);

    await dedos.arrastrar({ x: 200, y: 600 }, { x: 185, y: 200 });
    await dedos.levantar();
    await expect(hojaEnElAire(page)).toHaveCount(0);
    await expect(lugar(page)).toHaveText(/^Página 2 de/u);
  });
});

test('después de deslizar, el primer Intro sobre un enlace también cuenta', async ({ browser }) => {
  const contexto = await browser.newContext({ hasTouch: true });
  const page = await contexto.newPage();
  await abrir(page, EN_TELEFONO, `${CAPITULO}#estados-de-un-proceso`);
  const chrome = await contexto.newCDPSession(page);
  const tocar = (type: 'touchStart' | 'touchMove' | 'touchEnd', x?: number): Promise<unknown> =>
    chrome.send('Input.dispatchTouchEvent', { type, touchPoints: x === undefined ? [] : [{ x, y: 300 }] });
  await tocar('touchStart', 60);
  for (const x of [90, 160, 240, 320]) await tocar('touchMove', x);
  await tocar('touchEnd');
  await expect(hojaEnElAire(page)).toHaveCount(0);
  const enlace = page.getByRole('link', { name: 'Cuando un proceso cruza al núcleo' });
  await enlace.focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#cuando-un-proceso/u);
  await expect
    .poll(() => aLaVista(page.getByRole('heading', { name: 'Cuando un proceso cruza al núcleo' })))
    .toBe(true);
  await contexto.close();
});

test('deslizar en la última página lleva al capítulo siguiente', async ({ browser }) => {
  const contexto = await browser.newContext({ hasTouch: true });
  const page = await contexto.newPage();
  await abrir(page, EN_TELEFONO, `${CAPITULO}#final`);
  const chrome = await contexto.newCDPSession(page);
  const tocar = (type: 'touchStart' | 'touchMove' | 'touchEnd', x?: number): Promise<unknown> =>
    chrome.send('Input.dispatchTouchEvent', { type, touchPoints: x === undefined ? [] : [{ x, y: 300 }] });
  await tocar('touchStart', 300);
  for (const x of [280, 240, 200, 150]) await tocar('touchMove', x);
  await tocar('touchEnd');
  await expect(page).toHaveURL(/\/libro\/hilos\/$/u);
  await contexto.close();
});

test('si alguien pide esperar, varias pulsaciones seguidas levantan una sola hoja', async ({ page }) => {
  await abrir(page);
  await page.evaluate(() => {
    document.querySelector('[data-libro]')?.addEventListener('libro:antes-de-pasar', (evento) => {
      const detalle: unknown = evento instanceof CustomEvent ? evento.detail : null;
      if (typeof detalle !== 'object' || detalle === null || !('esperar' in detalle)) return;
      if (typeof detalle.esperar !== 'function') return;
      Reflect.apply(detalle.esperar, null, [new Promise((listo) => setTimeout(listo, 200))]);
    });
  });
  for (let i = 0; i < 3; i += 1) await page.keyboard.press('ArrowRight');
  await expect(hojaEnElAire(page)).toHaveCount(1);
  await expect(hojaEnElAire(page)).toHaveCount(0);
  await expect(lugar(page)).toHaveText(/^Página 4 de/u);
});

test('un enlace del índice pasa la hoja y avisa antes', async ({ page }) => {
  await abrir(page);
  await page.evaluate(() => {
    document.querySelector('[data-libro]')?.addEventListener('libro:antes-de-pasar', () => {
      document.documentElement.toggleAttribute('data-avisado', true);
    });
  });
  await page.locator('.portadilla__indice a').last().click();
  await expect(hojaEnElAire(page)).toHaveCount(1);
  await expect(page.locator('html')).toHaveAttribute('data-avisado', '');
  await expect(hojaEnElAire(page)).toHaveCount(0);
  await expect(page.locator('.paginas > :focus')).toHaveCount(1);
});

test('en un navegador sin caretPositionFromPoint se pasa igual de página', async ({ page }) => {
  await page.addInitScript(() => Reflect.deleteProperty(Document.prototype, 'caretPositionFromPoint'));
  await abrir(page);
  await page.keyboard.press('ArrowRight');
  await expect(lugar(page)).toHaveText(/^Página 4 de/u);
  await expect(libro(page)).not.toHaveAttribute('data-pasando');
});

test('con movimiento reducido la página cambia sin doblarse', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await abrir(page);
  await page.keyboard.press('ArrowRight');
  await expect(hojaEnElAire(page)).toHaveCount(0);
  await expect(lugar(page)).toHaveText(/^Página 4 de/u);
});

// Lo difícil es una página que empieza a mitad de algo: cada ventana dice qué tiene que quedar partido en ella.
for (const { nombre, ventana, partido, ruta = CAPITULO, hojear = null, estilo = '' } of [
  { nombre: 'abierto por dos páginas', ventana: EN_PAPEL, partido: 'tabla' },
  { nombre: 'en un teléfono', ventana: EN_TELEFONO, partido: 'P' },
  { nombre: 'en un teléfono pequeño', ventana: { width: 320, height: 640 }, partido: 'astro-code' },
  // De un bloque que sigue en otras páginas se copia solo lo de esta.
  { nombre: 'en una lista muy larga', ventana: EN_PAPEL, partido: 'OL', ruta: '/libro/hilos/' },
  { nombre: 'en una lista, en un teléfono', ventana: EN_TELEFONO, partido: 'OL', ruta: '/libro/hilos/' },
  // Lo que pide empezar página, o no partirse, y no cabe en una: en la copia empieza donde cayó el corte.
  {
    nombre: 'en una lista que empieza página',
    ventana: EN_PAPEL,
    partido: 'OL',
    ruta: '/libro/hilos/',
    estilo: '.paginas > ol { break-before: column }',
  },
  {
    nombre: 'en una lista que no quería partirse',
    ventana: EN_PAPEL,
    partido: 'OL',
    ruta: '/libro/hilos/',
    estilo: '.paginas > ol { break-inside: avoid }',
  },
  // Una tabla de una fila va con lo de detrás, que es más largo que una página, y arrastra las dos líneas de antes.
  {
    nombre: 'en una tabla que no se separa de lo que sigue',
    ventana: EN_PAPEL,
    partido: 'P',
    ruta: '/libro/hilos/',
    estilo: '.tabla tbody > tr:last-child { break-after: avoid }',
  },
  {
    nombre: 'en una lámina sin dibujar',
    ventana: EN_PAPEL,
    partido: 'lamina',
    ruta: '/libro/hilos/',
    estilo:
      '.lamina { display: grid; gap: 1rem } .lamina:has(> .lamina__sin-dibujo) { display: block } .lamina > * { margin: 0 }',
  },
  // El segundo párrafo de detrás de la nota queda en la página siguiente, y la copia no lo lleva.
  {
    nombre: 'con una nota al margen al final',
    ventana: EN_PAPEL,
    partido: 'OL',
    ruta: '/libro/hilos/',
    estilo: '.ed-nota + p + p { break-before: column }',
  },
  // Lo de dentro casi llena la página: con el margen que la caja tiene en su principio, ya no cabría.
  {
    nombre: 'en un elemento propio',
    ventana: EN_TELEFONO,
    partido: 'ED-LARGA',
    ruta: '/libro/hilos/',
    estilo: 'ed-larga { display: block; margin-block: 3rem }',
  },
  { nombre: 'en un temario', ventana: EN_PAPEL, partido: 'temario', ruta: '/volumenes/2/' },
  { nombre: 'en el glosario', ventana: EN_PAPEL, partido: 'GLO-ESTRATOS', ruta: '/glosario/', hojear: 9 },
] satisfies readonly {
  readonly nombre: string;
  readonly ventana: { readonly width: number; readonly height: number };
  readonly partido: string;
  readonly ruta?: string;
  /** Cuántas hojas se pasan, si no son todas. */
  readonly hojear?: number;
  /** Reglas que se añaden a las del libro. */
  readonly estilo?: string;
}[]) {
  test(`la hoja que se dobla lleva las mismas líneas que la página, ${nombre}`, async ({ page }) => {
    test.setTimeout(120_000);
    await page.route(servidor.origen + ruta, async (una) => {
      const respuesta = await una.fetch();
      const pagina = await respuesta.text();
      await una.fulfill({
        response: respuesta,
        body: pagina.replace('</head>', `<style>${estilo}</style></head>`),
      });
    });
    await abrir(page, ventana, ruta);
    const { miradas, distintas, total, partidos, llevan } = await page.evaluate(async (hojear) => {
      const paginas = document.querySelector('.hojas > .paginas');
      const caja = document.querySelector('[data-libro]');
      if (paginas === null || caja === null) throw new Error('No hay libro');
      const hojas = Number(getComputedStyle(caja).getPropertyValue('--hojas'));
      const ancho = paginas.clientWidth / hojas;
      // Sin la curva, cada copia queda plana y se puede medir.
      const planas = document.createElement('style');
      planas.textContent =
        '.vuelo, .vuelo .franja, .vuelo .cara { transform: none !important; clip-path: none !important; inset-inline-start: 0 !important }';
      document.head.append(planas);

      /** El número que lleva delante lo que está en una lista: también tiene que ser el mismo. */
      const numero = (nodo: Node): string => {
        const punto = nodo.parentElement?.closest('ol > li') ?? null;
        if (punto === null) return '';
        let va = 0;
        for (const uno of punto.parentElement?.children ?? []) {
          if (!(uno instanceof HTMLLIElement) || getComputedStyle(uno).display !== 'list-item') continue;
          va = uno.hasAttribute('value') ? uno.value : va + 1;
          if (uno === punto) break;
        }
        return `${String(va)}. `;
      };
      type Linea = readonly [texto: string, x: number, y: number];
      const lineasDe = (raiz: Element, x: number, y: number): Linea[] => {
        const lineas: Linea[] = [];
        const textos = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT);
        const tramo = document.createRange();
        while (textos.nextNode() !== null) {
          const texto = textos.currentNode.textContent?.trim() ?? '';
          // La fórmula repetida para quien no ve la página está recortada: no se ve, y su final cae en otra.
          if (texto === '' || textos.currentNode.parentElement?.closest('.katex-mathml') !== null) continue;
          tramo.selectNodeContents(textos.currentNode);
          for (const { left, top, width, height } of tramo.getClientRects())
            if (width > 1 && height > 1)
              lineas.push([numero(textos.currentNode) + texto.slice(0, 30), left - x, top - y]);
        }
        return lineas;
      };
      const faltan = (unas: readonly Linea[], otras: readonly Linea[]): readonly Linea[] =>
        unas.filter(
          ([texto, x, y]) =>
            !otras.some(([otro, x2, y2]) => otro === texto && Math.abs(x - x2) < 2 && Math.abs(y - y2) < 2),
        );

      const marco = paginas.getBoundingClientRect();
      const todas = lineasDe(paginas, marco.left - paginas.scrollLeft, marco.top);
      const total = Math.ceil(Math.max(...todas.map(([, x]) => x)) / ancho);
      // Qué clases de bloque han quedado partidas entre dos páginas.
      const partidos = [...paginas.children]
        .filter((bloque) => new Set([...bloque.getClientRects()].map(({ left }) => left)).size > 1)
        .map(({ className, tagName }) => (className === '' ? tagName : (className.split(' ')[0] ?? '')));
      const distintas: string[] = [];
      const miradas = new Set<number>();
      /** Los elementos de la copia que más lleva. */
      let llevan = 0;
      for (let i = 1; i < Math.ceil(total / hojas) && i <= (hojear ?? Infinity); i += 1) {
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
        const vuelo = document.querySelector('.vuelo');
        if (vuelo === null) throw new Error(`No se ha levantado la hoja ${i}`);
        while (vuelo.querySelector('.hoja') === null) await new Promise(requestAnimationFrame);
        const copias = ['.cara[data-quieta]', '.cara[data-cara="anverso"]', '.cara[data-cara="reverso"]'].map(
          (cual) => vuelo.querySelector<HTMLElement>(cual),
        );
        for (const copia of copias) {
          if ((copia?.querySelector('.paginas') ?? null) === null || copia === null) continue;
          const cual = Number(copia.querySelector('.adorno b')?.textContent) - 2;
          const { left, top } = copia.getBoundingClientRect();
          const suyas = lineasDe(copia.querySelector('.paginas') ?? copia, left, top).filter(
            ([, x]) => x >= 0 && x < ancho,
          );
          const buenas = todas
            .filter(([, x]) => Math.floor(x / ancho) === cual)
            .map(([texto, x, y]): Linea => [texto, x - cual * ancho, y]);
          miradas.add(cual + 1);
          llevan = Math.max(llevan, copia.querySelectorAll('*').length);
          for (const [de, lineas] of [
            ['en la página', faltan(buenas, suyas)],
            ['en la copia', faltan(suyas, buenas)],
          ] as const)
            for (const [texto, x, y] of lineas)
              distintas.push(`${cual + 2}, ${de}: «${texto}» en ${x.toFixed(1)}, ${y.toFixed(1)}`);
        }
        while (document.querySelector('.vuelo') !== null)
          await new Promise((listo) => requestAnimationFrame(listo));
      }
      return { miradas: miradas.size, distintas, total, partidos, llevan };
    }, hojear);
    expect(distintas).toEqual([]);
    // La que queda debajo de la última hoja no se copia: la última, salvo si el libro acaba a la izquierda.
    const debajo = ventana.width < 640 || total % 2 === 0 ? 1 : 0;
    expect(miradas, 'todas las que se copian').toBe(hojear === null ? total - debajo : 2 * hojear + 1);
    expect(partidos).toContain(partido);
    // Más de las que caben en una página, y se habría copiado un bloque entero.
    expect(llevan).toBeLessThan(500);
  });
}

test('un enlace lleva a su página, y al cambiar la letra o la ventana se sigue por el mismo sitio', async ({
  page,
}) => {
  await abrir(page);
  await page.getByRole('link', { name: /Cuando un proceso cruza al núcleo/u }).click();
  const titulo = page.getByRole('heading', { name: 'Cuando un proceso cruza al núcleo' });
  await expect.poll(() => aLaVista(titulo)).toBe(true);
  await expect(titulo).toBeFocused();
  await expect(hojaEnElAire(page)).toHaveCount(0);
  // El número que da el índice es el de la página en la que está.
  const numero = await page
    .locator('[data-pagina-de="cuando-un-proceso-cruza-al-núcleo"]')
    .evaluate((cifra) => cifra.textContent);
  const visibles = await page.locator('.hojas > .adorno b').allTextContents();
  expect(visibles).toContain(numero);

  await page.setViewportSize({ width: 820, height: 1180 });
  await expect.poll(() => aLaVista(titulo)).toBe(true);
  await page.setViewportSize(EN_TELEFONO);
  await expect.poll(() => aLaVista(titulo)).toBe(true);
  await page.addStyleTag({ content: 'html { font-size: 150% }' });
  await expect.poll(() => aLaVista(titulo)).toBe(true);

  await abrir(page, EN_TELEFONO, `${CAPITULO}#estados-de-un-proceso`);
  await expect.poll(() => aLaVista(page.getByRole('heading', { name: 'Estados de un proceso' }))).toBe(true);
});

test('cada página tiene su dirección, también las que empiezan a mitad de un párrafo', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await abrir(page, { width: 320, height: 640 });
  await page.addStyleTag({ content: 'html { font-size: 200% }' });
  await page.waitForFunction(() =>
    /de (?:[3-9]\d|\d{3})$/u.test(document.querySelector('[data-aviso]')?.textContent ?? ''),
  );
  const { ida, vuelta } = await page.evaluate(() => {
    const leer = () => document.querySelector('[data-aviso]')?.textContent ?? '';
    const total = Number(/\d+$/u.exec(leer())?.[0]);
    const ida: (readonly [direccion: string, pagina: string])[] = [];
    for (let i = 2; i < total; i += 1) {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
      ida.push([location.hash, leer()]);
    }
    const vuelta = ida.map(([direccion]) => {
      history.replaceState(null, '', location.pathname + direccion);
      dispatchEvent(new PopStateEvent('popstate'));
      return [direccion, leer()] as const;
    });
    return { ida, vuelta };
  });
  expect(ida.length).toBeGreaterThan(20);
  expect(ida.filter(([direccion]) => /^#p\d+-\d+$/u.test(direccion)).length).toBeGreaterThan(5);
  expect(vuelta).toEqual(ida);
});

test('una dirección mal escrita abre el libro por el principio', async ({ page }) => {
  await abrir(page, EN_TELEFONO, `${CAPITULO}#100%`);
  await expect(lugar(page)).toHaveText(/^Página 2 de/u);
  await page.keyboard.press('ArrowRight');
  await expect(lugar(page)).toHaveText(/^Página 3 de/u);
});

test('girar el teléfono y volver a girarlo deja la lectura donde estaba', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await abrir(page, EN_TELEFONO);
  const medidas = () =>
    page.evaluate(() => {
      const caja = document.querySelector('[data-libro]');
      const paginas = document.querySelector('.hojas > .paginas');
      if (caja === null || paginas === null) throw new Error('No hay libro');
      const hojas = Number(getComputedStyle(caja).getPropertyValue('--hojas'));
      return { hojas, ancho: paginas.clientWidth / hojas };
    });
  for (let i = 0; i < 5; i += 1) await page.keyboard.press('ArrowRight');
  const antes = await lugar(page).textContent();
  for (let i = 0; i < 3; i += 1) {
    await page.setViewportSize({ width: 844, height: 390 });
    await expect.poll(medidas).toEqual({ hojas: 2, ancho: 416 });
    await expect(lugar(page)).not.toHaveText(antes ?? '');
    await page.setViewportSize(EN_TELEFONO);
    await expect.poll(medidas).toEqual({ hojas: 1, ancho: 384 });
    await expect(lugar(page)).toHaveText(antes ?? '');
  }
});

test('después de pasar hojas, el tabulador entra por la página que se ve', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await abrir(page, EN_TELEFONO);
  for (let i = 0; i < 4; i += 1) await page.keyboard.press('ArrowRight');
  await expect(lugar(page)).toHaveText(/^Página 6 de/u);
  await page.keyboard.press('Tab');
  // En esta página no hay enlaces, o los hay: en ninguno de los dos casos se vuelve atrás.
  await expect(lugar(page)).not.toHaveText(/^Página [2-5] de/u);
  await expect(page.locator('body')).not.toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(page.locator('body')).not.toBeFocused();
});

test('con el tabulador se llega a cada enlace en su página', async ({ page }) => {
  await abrir(page, EN_TELEFONO);
  const enlace = page.getByRole('link', { name: 'manual de páginas de Linux' });
  await enlace.focus();
  await expect.poll(() => aLaVista(enlace)).toBe(true);
  await expect(lugar(page)).not.toHaveText(/^Página 2 de/u);
});

test('nada se sale de su página, tampoco con la letra al 200 %', async ({ page }) => {
  test.setTimeout(90_000);
  const seSalen = () =>
    page.evaluate(() => {
      const paginas = document.querySelector('.hojas > .paginas');
      const caja = document.querySelector('[data-libro]');
      if (paginas === null || caja === null) throw new Error('No hay libro');
      const hojas = Number(getComputedStyle(caja).getPropertyValue('--hojas'));
      const ancho = paginas.clientWidth / hojas;
      const origen = paginas.getBoundingClientRect().left - paginas.scrollLeft;
      /** Los trozos de página por los que asoma algo: una lámina tapa las hojas de su relato que no se están leyendo. */
      const marcosDe = (suyo: Element): readonly DOMRect[] => {
        const marcos: DOMRect[] = [];
        for (let uno: Element | null = suyo; uno !== null && uno !== paginas; uno = uno.parentElement)
          if (getComputedStyle(uno).overflowX !== 'visible') marcos.push(uno.getBoundingClientRect());
        return marcos;
      };
      const textos = document.createTreeWalker(paginas, NodeFilter.SHOW_TEXT);
      const tramo = document.createRange();
      const fuera: string[] = [];
      while (textos.nextNode() !== null) {
        const texto = textos.currentNode.textContent ?? '';
        const suyo = textos.currentNode.parentElement;
        // Una fórmula que ni partida cabe se lleva con el dedo.
        if (suyo === null || texto.trim() === '' || suyo.closest('.katex-display') !== null) continue;
        if (!suyo.checkVisibility({ visibilityProperty: true })) continue;
        const marcos = marcosDe(suyo);
        // Una lámina va de lado a lado del libro abierto.
        const suSitio = suyo.closest('[data-caja="doble"]') === null ? ancho : ancho * hojas;
        // Palabra a palabra: en un listado, los espacios del final de un renglón cuelgan de él, y no se ven.
        for (const { 0: palabra, index } of texto.matchAll(/\S+/gu)) {
          tramo.setStart(textos.currentNode, index);
          tramo.setEnd(textos.currentNode, index + palabra.length);
          for (const caja of tramo.getClientRects()) {
            const [left, top] = [
              Math.max(caja.left, ...marcos.map((marco) => marco.left)),
              Math.max(caja.top, ...marcos.map((marco) => marco.top)),
            ];
            const [right, bottom] = [
              Math.min(caja.right, ...marcos.map((marco) => marco.right)),
              Math.min(caja.bottom, ...marcos.map((marco) => marco.bottom)),
            ];
            if (right - left < 2 || bottom - top < 2) continue;
            const principio = Math.floor((left - origen) / suSitio) * suSitio;
            if (right - origen > principio + suSitio) fuera.push(`«${palabra}», en «${texto.trim()}»`);
          }
        }
      }
      return [document.documentElement.scrollWidth > innerWidth ? 'la ventana' : [], fuera].flat();
    });
  for (const width of ANCHOS) {
    for (const ruta of [CAPITULO, '/descenso/', '/volumenes/', '/volumenes/2/', '/glosario/ambito/']) {
      await abrir(page, { width, height: 900 }, ruta);
      expect(await seSalen(), `${ruta} a ${width} px`).toEqual([]);
      await page.addStyleTag({ content: 'html { font-size: 200% }' });
      expect(await seSalen(), `${ruta} a ${width} px y 200 %`).toEqual([]);
    }
  }
});

test('en un teléfono de 320 px ni el código corto, ni una cifra con su unidad, ni «x86-64» se parten en dos', async ({
  page,
}) => {
  await abrir(page, { width: 320, height: 640 });
  const trozos = await page.evaluate(() => {
    const renglones = (tramo: Range): number =>
      new Set(
        [...tramo.getClientRects()].map(({ left, bottom }) => `${Math.floor(left / innerWidth)}·${bottom}`),
      ).size;
    const codigos = [...document.querySelectorAll('.paginas .entero > code')].map((codigo) => {
      const tramo = document.createRange();
      tramo.selectNodeContents(codigo);
      return [codigo.textContent, renglones(tramo)] as const;
    });
    const cifras: (readonly [string, number])[] = [];
    const textos = document.createTreeWalker(
      document.querySelector('main') ?? document,
      NodeFilter.SHOW_TEXT,
    );
    while (textos.nextNode() !== null) {
      const nodo = textos.currentNode;
      for (const { 0: cifra, index } of (nodo.textContent ?? '').matchAll(/\d+\u00A0\p{L}+/gu)) {
        const tramo = document.createRange();
        tramo.setStart(nodo, index);
        tramo.setEnd(nodo, index + cifra.length);
        cifras.push([cifra, renglones(tramo)]);
      }
    }
    const nombres = [...document.querySelectorAll('.paginas .entero:not(:has(code))')].map((nombre) => {
      const tramo = document.createRange();
      tramo.selectNodeContents(nombre);
      return [nombre.textContent, renglones(tramo)] as const;
    });
    return { codigos, cifras, nombres };
  });
  expect(trozos.nombres.map(([nombre]) => nombre)).toContain('x86-64');
  // El título lleva dentro el nombre en su caja, y su dirección es la de siempre.
  await expect(page.locator('#lo-que-cuenta-linux-de-un-proceso-en-x86-64')).toHaveCount(1);
  expect(trozos.codigos.map(([codigo]) => codigo)).toContain('xor eax, eax');
  expect(trozos.cifras.map(([cifra]) => cifra)).toEqual(
    expect.arrayContaining(['4\u00A0KiB', '0\u00A0ciclos']),
  );
  expect(
    [...trozos.codigos, ...trozos.cifras, ...trozos.nombres].filter(([, cuantos]) => cuantos > 1),
  ).toEqual([]);
});

test('en papel sale el capítulo entero, sin el libro alrededor', async ({ page }) => {
  await abrir(page);
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('.tapas')).toBeHidden();
  await expect(page.locator('.hojas > .adorno').first()).toBeHidden();
  const alto = await page.locator('main').evaluate((texto) => texto.getBoundingClientRect().height);
  expect(alto).toBeGreaterThan(1200);
  await expect(libro(page)).toBeVisible();
  // Lo que sobra a lo ancho hace que el navegador encoja la hoja entera, y la letra con ella.
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  const parrafo = page.locator('.paginas > p').first();
  expect((await parrafo.boundingBox())?.width).toBeGreaterThan(0.95 * EN_PAPEL.width);
  await expect(page.locator('.portadilla__indice')).not.toContainText(/NaN|\d$/u);
  // Al volver a la pantalla, el libro sigue abierto por donde estaba.
  await page.emulateMedia({ media: 'screen' });
  await expect(lugar(page)).toHaveText(/^Página 2 de \d+$/u);
});

for (const tema of ['light', 'dark'] as const) {
  test(`cumple las reglas de accesibilidad que se pueden comprobar solas (${tema})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: tema });
    for (const ruta of [CAPITULO, '/volumenes/2/', '/glosario/ambito/']) {
      await abrir(page, EN_PAPEL, ruta);
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.map(({ id, nodes }) => `${ruta} ${id}: ${nodes[0]?.html}`)).toEqual([]);
    }
  });
}
