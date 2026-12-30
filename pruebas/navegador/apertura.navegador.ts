/**
 * La tapa, los dos primeros pliegos y el viaje de la H, construidos de verdad y abiertos en Chrome: se abre con el ratón,
 * con el dedo y con el teclado, todo cabe en su página en cualquier ventana, y sin JavaScript o sin movimiento se lee lo
 * mismo.
 */
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { servirCarpeta } from '#herramientas/auditoria/navegador/servidor.ts';
import type { Servidor } from '#herramientas/auditoria/navegador/servidor.ts';
import { cristal, LAMINAS, ocupa, teclaIntro } from '#ui/apertura/lamina.ts';
import { construir } from '../construccion/construir.ts';

const RAIZ = new URL('../../', import.meta.url);
const VENTANAS = [
  { width: 320, height: 568 },
  { width: 390, height: 844 },
  { width: 820, height: 1180 },
  { width: 844, height: 390 },
  { width: 1024, height: 768 },
  { width: 1280, height: 720 },
  { width: 1920, height: 1080 },
] as const;

type Punto = readonly [x: number, y: number];

test.describe.configure({ mode: 'serial' });
// Con la tarjeta gráfica del equipo. Donde no la hay, como en la CI, la tecla lleva a las seis paradas.
test.use({ launchOptions: { args: ['--use-angle=gl', '--enable-gpu', '--ignore-gpu-blocklist'] } });
let servidor: Servidor;
test.beforeAll(async () => {
  // Construir el libro espera su turno, y con el equipo ocupado eso también cuenta.
  test.setTimeout(480_000);
  const { bien, registro } = await construir('apertura', {
    'v2/hilos.mdx': 'Un proceso puede tener varios hilos.',
  });
  expect(bien, registro).toBe(true);
  servidor = await servirCarpeta(fileURLToPath(new URL('.cache/construccion/apertura/dist/', RAIZ)));
});
test.afterAll(() => servidor.cerrar());

// Sin tarjeta gráfica, cada imagen de la tapa cuesta mucho: se le da tiempo.
const abierto = (pagina: Page) =>
  expect(pagina.locator('html')).toHaveAttribute('data-abierto', '', { timeout: 15_000 });
const cerrado = (pagina: Page) => expect(pagina.locator('html')).not.toHaveAttribute('data-abierto');
const tapa = (pagina: Page) => pagina.getByRole('button', { name: /Abrir el libro/u });

test('el libro empieza cerrado, y debajo de la tapa no se puede tocar nada', async ({ page }) => {
  await page.goto(servidor.origen);
  await cerrado(page);
  await expect(tapa(page)).toBeVisible();
  await expect(page.locator('[data-libro]')).toHaveAttribute('inert', '');
  await page.keyboard.press('ArrowLeft');
  await page.waitForTimeout(200);
  await cerrado(page);
});

test('con la tapa puesta solo se pide lo que se ve: los dibujos esperan a que haga falta', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  const pedidos: string[] = [];
  page.on('request', (pedido) => pedidos.push(new URL(pedido.url()).pathname));
  const dibujos = (cuales: RegExp) => pedidos.filter((ruta) => cuales.test(ruta));
  const [DE_LA_PRIMERA, DE_LA_VUELTA] = [/^\/apertura\/.*\.svg$/u, /\.avif$/u];
  let alCargar: readonly string[] = [];
  page.once('load', () => {
    alCargar = [...pedidos];
  });
  await page.goto(servidor.origen);
  // Una hoja de estilo aparte retrasa el primer pintado hasta que llega.
  await expect(page.locator('link[rel="stylesheet"]')).toHaveCount(0);
  await expect.poll(() => dibujos(DE_LA_PRIMERA).length).toBeGreaterThan(0);
  expect(alCargar.filter((ruta) => DE_LA_PRIMERA.test(ruta) || DE_LA_VUELTA.test(ruta))).toEqual([]);
  expect(dibujos(DE_LA_VUELTA)).toEqual([]);
  await tapa(page).click();
  await abierto(page);
  // La del ordenador con la frase escrita y las de las seis paradas.
  await expect.poll(() => dibujos(DE_LA_VUELTA).length).toBe(7);
});

test('al llegar se piden menos de 60 KB de JavaScript, y nada cambia de sitio', async ({ browser }, info) => {
  for (const viewport of [
    { width: 1920, height: 1080 },
    { width: 390, height: 844 },
  ])
    for (const direccion of ['', '#p1']) {
      const contexto = await browser.newContext({ viewport });
      const pagina = await contexto.newPage();
      const guiones: Promise<Buffer>[] = [];
      pagina.on('response', (respuesta) => {
        if (respuesta.url().endsWith('.js')) guiones.push(respuesta.body());
      });
      await pagina.addInitScript(() => {
        window.saltos = [];
        new PerformanceObserver((lista) => {
          for (const salto of lista.getEntries()) window.saltos?.push(JSON.stringify(salto));
        }).observe({ type: 'layout-shift', buffered: true });
        new PerformanceObserver((lista) => {
          const mayor = lista.getEntries().at(-1);
          window.mayor = { cuando: mayor?.startTime ?? 0, que: JSON.stringify(mayor) };
        }).observe({ type: 'largest-contentful-paint', buffered: true });
      });
      await pagina.goto(`${servidor.origen}${direccion}`, { waitUntil: 'load' });
      const pesan = (await Promise.all(guiones)).reduce((suma, guion) => suma + gzipSync(guion).length, 0);
      await pagina.waitForTimeout(3000);
      const { saltos, mayor } = await pagina.evaluate(() => ({ saltos: window.saltos, mayor: window.mayor }));
      const donde = `${viewport.width} × ${viewport.height}, /${direccion}`;
      info.annotations.push({
        type: 'medida',
        description: `${donde}: ${(pesan / 1024).toFixed(1)} KB de JavaScript, y lo mayor se pinta a los ${(mayor?.cuando ?? 0).toFixed(0)} ms`,
      });
      expect(pesan, donde).toBeLessThan(60 * 1024);
      expect(saltos, donde).toEqual([]);
      await contexto.close();
    }
});

test('se abre con un toque, y al volver sigue abierto', async ({ page }) => {
  await page.goto(servidor.origen);
  await tapa(page).click();
  await abierto(page);
  await expect(page.getByRole('heading', { level: 1, name: 'Estratos' })).toBeVisible();
  await expect(page.locator('[data-libro]')).not.toHaveAttribute('inert');
  await page.reload();
  await abierto(page);
});

test('la flecha abre la tapa y no pasa ninguna página', async ({ page }) => {
  await page.goto(servidor.origen);
  await page.keyboard.press('ArrowRight');
  await abierto(page);
  await expect(page.getByRole('heading', { level: 1, name: 'Estratos' })).toBeInViewport();
});

test('con la tapa puesta, Intro abre el libro y no saca la película', async ({ page }) => {
  const raiz = page.locator('html');
  await page.goto(servidor.origen);
  await page.keyboard.press('Enter');
  // A medio abrir tampoco: saldría descolocada.
  await page.waitForTimeout(400);
  await page.keyboard.press('Enter');
  await abierto(page);
  await expect(raiz).not.toHaveAttribute('data-pulsada');
  await expect(raiz).not.toHaveAttribute('data-rodando');
  await expect(page.locator('.escenario > *')).toHaveCount(0);
  await expect(page.getByRole('heading', { level: 1, name: 'Estratos' })).toBeInViewport();
});

test('si se suelta la tapa a medio levantar, se cierra; pasada la mitad, se abre', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(servidor.origen);
  const caja = await tapa(page).boundingBox();
  if (caja === null) throw new Error('la tapa no se ve');
  const [borde, medio] = [caja.x + caja.width - 40, caja.y + caja.height / 2];
  const llevar = async (hasta: number): Promise<void> => {
    await page.mouse.move(borde, medio);
    await page.mouse.down();
    await page.mouse.move(hasta, medio, { steps: 12 });
    await page.waitForTimeout(120);
    await page.mouse.move(hasta - 1, medio);
    await page.mouse.up();
  };
  await llevar(caja.x + caja.width * 0.6);
  await page.waitForTimeout(1500);
  await cerrado(page);
  await llevar(caja.x - caja.width * 0.3);
  await abierto(page);
});

test('sin movimiento, la tapa se quita de golpe y la línea ya está escrita', async ({ browser }) => {
  const contexto = await browser.newContext({ reducedMotion: 'reduce' });
  const pagina = await contexto.newPage();
  await pagina.goto(servidor.origen);
  await tapa(pagina).click();
  await abierto(pagina);
  const invisibles = await pagina
    .locator('.paginas .letras text:not(.respuesta)')
    .evaluateAll((letras) => letras.filter((letra) => getComputedStyle(letra).opacity !== '1').length);
  expect(invisibles).toBe(0);
  await contexto.close();
});

test('sin JavaScript no hay tapa: están el título y las seis paradas, y lo que cuentan se lee entero', async ({
  browser,
}) => {
  const contexto = await browser.newContext({ javaScriptEnabled: false });
  const pagina = await contexto.newPage();
  await pagina.goto(servidor.origen);
  await expect(tapa(pagina)).toBeHidden();
  await expect(pagina.getByRole('heading', { level: 1, name: 'Estratos' })).toBeVisible();
  await expect(pagina.locator('[data-intro]').first()).toBeHidden();
  const paradas = await pagina
    .locator('.etapas a')
    .evaluateAll((todas) => todas.map((una) => una.getAttribute('href')?.split('#')[1] ?? ''));
  expect(paradas).toHaveLength(6);
  await pagina.goto(`${servidor.origen}/descenso/`);
  for (const parada of paradas) await expect(pagina.locator(`h2[id="${parada}"]`), parada).toHaveCount(1);
  await expect(pagina.locator('.fotograma figcaption')).toHaveCount(8);
  // Cada dibujo que se toca trae escrito lo que cuenta: sin guion se lee debajo de él.
  await expect(pagina.locator('.levantable')).toHaveCount(6);
  await contexto.close();
});

test('al imprimir salen el texto de entrada y el ordenador, también desde un teléfono', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${servidor.origen}#p1`);
  await abierto(page);
  await page.emulateMedia({ media: 'print' });
  const entrada = page.locator('main .pliego__entrada');
  expect((await entrada.boundingBox())?.height).toBeGreaterThan(40);
  await expect
    .poll(() =>
      page
        .locator('main .grabado-de-papel')
        .evaluate((lamina) =>
          lamina instanceof HTMLImageElement && lamina.checkVisibility() ? lamina.naturalWidth : 0,
        ),
    )
    .toBe(LAMINAS.ancha.ancho);
  // De alto fijo sería una sola pieza, y el papel la cortaría por la mitad de un renglón.
  await expect(page.locator('.hojas')).toHaveCSS('container-type', 'inline-size');
});

test('sin pasar la hoja se llega a los ocho volúmenes, en cualquier ventana y también sin JavaScript', async ({
  browser,
}) => {
  for (const javaScriptEnabled of [true, false])
    for (const viewport of VENTANAS) {
      const contexto = await browser.newContext({ javaScriptEnabled, viewport });
      const pagina = await contexto.newPage();
      await pagina.goto(`${servidor.origen}#p1`);
      const unas = pagina.getByRole('link', { name: /^Volumen [IV]+$/u });
      const donde = `a ${viewport.width} × ${viewport.height}, ${javaScriptEnabled ? 'con' : 'sin'} JavaScript`;
      await expect(unas, donde).toHaveCount(8);
      for (const [i, una] of (await unas.all()).entries()) {
        await expect(una, donde).toBeInViewport({ ratio: 0.9 });
        await expect(una, donde).toHaveAttribute('href', `/volumenes/${i + 1}/`);
        const caja = await una.boundingBox();
        // La del canto mide 21 píxeles de ancho, y alrededor tiene otros 24 en los que también vale el toque.
        expect(Math.min(caja?.width ?? 0, caja?.height ?? 0), donde).toBeGreaterThanOrEqual(21);
      }
      await contexto.close();
    }
});

for (const ventana of VENTANAS)
  test(`a ${ventana.width} × ${ventana.height} cada cosa cabe en su página`, async ({ page }) => {
    await page.setViewportSize(ventana);
    await page.goto(`${servidor.origen}#p1`);
    await abierto(page);
    const fuera = await page.evaluate(() => {
      const hoja = document.querySelector('.hojas')?.getBoundingClientRect();
      const lamina = document.querySelector('.pliego__lamina')?.getBoundingClientRect();
      if (hoja === undefined || lamina === undefined) return ['no hay libro'];
      const dentro = [
        ...document.querySelectorAll<HTMLElement>('.paginas .pliego :is(h1, p:not(.solo-lectores))'),
      ];
      return dentro.flatMap((texto) => {
        const caja = texto.getBoundingClientRect();
        // El pie de la izquierda y el de la derecha no se ven siempre a la vez.
        if (caja.height === 0) return [];
        const alPie = texto.closest('.pliego__pie') !== null;
        const malo =
          caja.bottom > hoja.bottom - 4 || caja.top < hoja.top || (alPie ? caja.top < lamina.bottom : false);
        return malo
          ? [`${texto.textContent.trim().slice(0, 40)}: ${Math.round(caja.bottom - hoja.bottom)}`]
          : [];
      });
    });
    expect(fuera).toEqual([]);
    // Ni el texto ni los nombres del perfil se pisan unos a otros.
    const pisados = await page.evaluate(() => {
      const textos = [
        ...document.querySelectorAll<HTMLElement>(
          '.paginas .pliego :is(h1, p:not(.solo-lectores), .perfil__parada, .perfil__marca)',
        ),
      ]
        .map((texto) => ({ que: texto.textContent.trim().slice(0, 30), caja: texto.getBoundingClientRect() }))
        .filter(({ caja }) => caja.width > 0);
      return textos.flatMap((uno, i) =>
        textos.slice(i + 1).flatMap((otro) => {
          const ancho = Math.min(uno.caja.right, otro.caja.right) - Math.max(uno.caja.left, otro.caja.left);
          const alto = Math.min(uno.caja.bottom, otro.caja.bottom) - Math.max(uno.caja.top, otro.caja.top);
          return ancho > 1 && alto > 1 ? [`${uno.que} y ${otro.que}`] : [];
        }),
      );
    });
    expect(pisados).toEqual([]);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth),
    ).toBe(true);
  });

for (const letra of [125, 150, 200])
  test(`con la letra al ${letra} % el primer pliego se lee entero y no se pisa nada`, async ({ page }) => {
    test.setTimeout(120_000);
    await page.goto(`${servidor.origen}#p1`);
    await abierto(page);
    await page.evaluate((tanto) => {
      document.documentElement.style.fontSize = `${tanto}%`;
    }, letra);
    for (const ventana of [...VENTANAS, { width: 360, height: 740 }, { width: 1366, height: 768 }]) {
      await page.setViewportSize(ventana);
      // El libro se compone otra vez en cuanto ve que ha cambiado.
      await page.waitForTimeout(400);
      const malo = await page.evaluate(() => {
        const hoja = document.querySelector('.hojas')?.getBoundingClientRect();
        const texto = document.querySelector('.paginas .pliego__entrada > span > span');
        if (hoja === undefined || texto === null) return ['no hay libro'];
        const seVe = (cual: string): readonly { readonly que: string; readonly caja: DOMRect }[] =>
          [...document.querySelectorAll(`.paginas .pliego ${cual}`)]
            .filter((uno) => uno.checkVisibility())
            .map((uno) => ({ que: uno.textContent.trim().slice(0, 24), caja: uno.getBoundingClientRect() }))
            // La letra pequeña que no cabe se va fuera de la hoja.
            .filter(({ caja }) => caja.width > 0 && caja.left < hoja.right + hoja.width - 1);
        const renglones = document.createRange();
        renglones.selectNodeContents(texto);
        const entrada = renglones.getBoundingClientRect();
        const cuerpo = Number.parseFloat(getComputedStyle(texto).fontSize);
        const [unas] = seVe('.pliego__volumenes');
        const suelo = unas?.caja.top ?? hoja.bottom - 4;
        const cosas = [
          { que: 'la entrada', caja: entrada },
          ...seVe(':is(.pliego__nombre, .pliego__lema, .perfil__parada, .perfil__marca, .perfil__pie)'),
          ...seVe('.letra-pequena').filter(({ caja }) => caja.left < hoja.right - 1),
        ];
        return [
          ...(entrada.bottom > suelo ? [`la entrada se sale ${Math.round(entrada.bottom - suelo)}`] : []),
          ...(entrada.width < 7 * cuerpo ? [`la entrada mide ${Math.round(entrada.width)} de ancho`] : []),
          ...cosas.flatMap(({ que, caja }) => (caja.bottom > hoja.bottom ? [`${que} se sale`] : [])),
          ...cosas.flatMap((una, i) =>
            cosas.slice(i + 1).flatMap((otra) => {
              const ancho =
                Math.min(una.caja.right, otra.caja.right) - Math.max(una.caja.left, otra.caja.left);
              const alto =
                Math.min(una.caja.bottom, otra.caja.bottom) - Math.max(una.caja.top, otra.caja.top);
              return ancho > 1 && alto > 1 ? [`${una.que} y ${otra.que} se pisan`] : [];
            }),
          ),
          // En una página muy baja no sale: su sitio es para el texto.
          ...[...document.querySelectorAll('.paginas .viaje__imagen')].flatMap((imagen) => {
            const { height } = imagen.getBoundingClientRect();
            return imagen.checkVisibility() && height < 60
              ? [`la imagen del viaje mide ${Math.round(height)} de alto`]
              : [];
          }),
        ];
      });
      expect(malo, `a ${ventana.width} × ${ventana.height}`).toEqual([]);
    }
  });

test('a la vuelta de la hoja, la pregunta y las seis paradas se leen enteras, también con la letra grande', async ({
  page,
}) => {
  test.setTimeout(180_000);
  await page.goto(`${servidor.origen}#descenso`);
  await abierto(page);
  for (const letra of [100, 150, 200])
    for (const ventana of [...VENTANAS, { width: 360, height: 740 }, { width: 1366, height: 768 }]) {
      await page.setViewportSize(ventana);
      await page.evaluate((tanto) => {
        document.documentElement.style.fontSize = `${tanto}%`;
      }, letra);
      // El libro se compone otra vez en cuanto ve que ha cambiado.
      await page.waitForTimeout(400);
      const malo = await page.evaluate(() => {
        const paginas = document.querySelector('.paginas');
        const hoja = document.querySelector('.hojas')?.getBoundingClientRect();
        if (paginas === null || hoja === undefined) return ['no hay libro'];
        const textos = [
          ...paginas.querySelectorAll<HTMLElement>('.viaje > :is(h2, p), .etapas__titulo, .etapas__pregunta'),
        ].map((uno) => ({ que: uno.textContent.trim().slice(0, 30), cajas: [...uno.getClientRects()] }));
        const seSalen = textos.flatMap(({ que, cajas }) =>
          cajas.length === 0 || cajas.some(({ top, bottom }) => top < hoja.top || bottom > hoja.bottom)
            ? [`${que}: se sale`]
            : [],
        );
        const sePisan = textos.flatMap(({ que, cajas }, i) =>
          textos
            .slice(i + 1)
            .flatMap((otro) =>
              cajas.some((una) =>
                otro.cajas.some(
                  (suya) =>
                    Math.min(una.right, suya.right) - Math.max(una.left, suya.left) > 1 &&
                    Math.min(una.bottom, suya.bottom) - Math.max(una.top, suya.top) > 1,
                ),
              )
                ? [`${que} y ${otro.que}: se pisan`]
                : [],
            ),
        );
        return [...(textos.length < 12 ? ['faltan paradas'] : []), ...seSalen, ...sePisan];
      });
      expect(malo, `a ${ventana.width} × ${ventana.height} y al ${letra} %`).toEqual([]);
    }
});

test('cada parada lleva a la página en la que empieza a contarse', async ({ page }) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto(`${servidor.origen}#descenso`);
  await abierto(page);
  const paradas = await page
    .locator('.paginas .etapas a')
    .evaluateAll((todas) => todas.map((una) => una.getAttribute('href') ?? ''));
  expect(paradas).toHaveLength(6);
  for (const parada of paradas) {
    await page.goto(`${servidor.origen}${parada}`);
    await expect(page.locator(`.paginas h2[id="${parada.split('#')[1]}"]`), parada).toBeInViewport({
      ratio: 0.9,
    });
  }
});

test('en el viaje de la H ninguna página se queda a medias, y detrás de la última no hay otra en blanco', async ({
  page,
}) => {
  test.setTimeout(240_000);
  for (const ventana of [
    { width: 1366, height: 768 },
    { width: 1920, height: 1080 },
    { width: 820, height: 1180 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(ventana);
    await page.goto(`${servidor.origen}/descenso/`);
    await page.evaluate(() => document.fonts.ready);
    // Compuesto el libro, dice en qué página se está a quien no lo ve.
    await expect(page.locator('[data-aviso]')).toHaveText(/^Página \d+ de \d+$/u);
    await page.evaluate(
      () =>
        new Promise((listo) => {
          requestAnimationFrame(() => requestAnimationFrame(listo));
        }),
    );
    const { llenas, total, hojas } = await page.evaluate(() => {
      const paginas = document.querySelector<HTMLElement>('.paginas');
      const libro = document.querySelector('[data-libro]');
      if (paginas === null || libro === null) throw new Error('no hay libro');
      const { left, top } = paginas.getBoundingClientRect();
      const { paddingTop, paddingBottom } = getComputedStyle(paginas);
      const cabe = paginas.clientHeight - Number.parseFloat(paddingTop) - Number.parseFloat(paddingBottom);
      const alAbrir = Number(getComputedStyle(libro).getPropertyValue('--hojas'));
      const ancho = paginas.clientWidth / alAbrir;
      const finales = new Map<number, number>();
      for (const uno of paginas.children)
        for (const trozo of uno.getClientRects()) {
          if (trozo.width === 0 || trozo.height === 0) continue;
          const pagina = Math.floor((trozo.left + trozo.width / 2 - left + paginas.scrollLeft) / ancho) + 1;
          finales.set(pagina, Math.max(finales.get(pagina) ?? 0, trozo.bottom - top));
        }
      return {
        llenas: [...finales]
          .toSorted(([a], [b]) => a - b)
          .map(([pagina, final]) => ({ pagina, llena: (final - Number.parseFloat(paddingTop)) / cabe })),
        total: Math.round(paginas.scrollWidth / ancho),
        hojas: alAbrir,
      };
    });
    const donde = `a ${ventana.width} × ${ventana.height}`;
    expect(llenas.length, donde).toBeGreaterThan(20);
    expect(
      llenas.slice(0, -1).filter(({ llena }) => llena < 0.5),
      donde,
    ).toEqual([]);
    const ultima = llenas.at(-1)?.pagina ?? 0;
    expect(total, donde).toBe(Math.ceil(ultima / hojas) * hojas);
  }
});

test('en el perfil, lo que mide el dibujo no pisa ningún nombre, tampoco con la letra grande', async ({
  page,
}) => {
  test.setTimeout(120_000);
  await page.goto(`${servidor.origen}#p1`);
  await abierto(page);
  for (const letra of [100, 150, 200])
    for (const ventana of VENTANAS) {
      await page.setViewportSize(ventana);
      await page.evaluate((tanto) => {
        document.documentElement.style.fontSize = `${tanto}%`;
      }, letra);
      // El libro se compone otra vez en cuanto ve que ha cambiado.
      await page.waitForTimeout(400);
      const pisa = await page.evaluate(() => {
        const perfil = document.querySelector('.paginas .perfil__corte');
        const medida = perfil?.querySelector('.perfil__medida');
        if (!(perfil instanceof HTMLElement) || !(medida instanceof HTMLElement)) return ['no hay perfil'];
        const nombres = [...perfil.querySelectorAll('.perfil__parada')].filter((uno) =>
          uno.checkVisibility(),
        );
        perfil.style.setProperty('--mide', '"999 nm"');
        const malos = Array.from({ length: 41 }, (_, i) => i / 40).flatMap((parte) => {
          perfil.style.setProperty('--recorrido', String(parte));
          const suya = medida.getBoundingClientRect();
          return nombres.flatMap((uno) => {
            const caja = uno.getBoundingClientRect();
            const ancho = Math.min(suya.right, caja.right) - Math.max(suya.left, caja.left);
            const alto = Math.min(suya.bottom, caja.bottom) - Math.max(suya.top, caja.top);
            return ancho > 0 && alto > 0.5 ? [`${uno.textContent.trim()}, ${alto.toFixed(1)}`] : [];
          });
        });
        perfil.style.setProperty('--recorrido', '0');
        return [...new Set(malos)];
      });
      expect(pisa, `a ${ventana.width} × ${ventana.height} y al ${letra} %`).toEqual([]);
    }
});

test('a doble página, el texto rodea la taza y el cuaderno sin tocarlos, y el ordenador se ve entero', async ({
  page,
}) => {
  const lamina = LAMINAS.ancha;
  const alto = (y: number): number => y / lamina.alto;
  const dibujo = {
    cosas: [ocupa(lamina, 'taza')[0], ocupa(lamina, 'cuaderno')[0]],
    pantalla: Math.min(...cristal(lamina).map(([, y]) => alto(y))),
    tecla: Math.max(...teclaIntro(lamina).map(([, y]) => alto(y))),
  };
  for (const ventana of [
    { width: 1024, height: 640 },
    { width: 1024, height: 768 },
    { width: 1100, height: 700 },
    { width: 1180, height: 820 },
    { width: 1280, height: 600 },
    { width: 1280, height: 720 },
    { width: 1366, height: 625 },
    { width: 1366, height: 768 },
    { width: 1536, height: 730 },
    { width: 1920, height: 1080 },
    { width: 2560, height: 1080 },
  ]) {
    await page.setViewportSize(ventana);
    await page.goto(`${servidor.origen}#p1`);
    await abierto(page);
    const { huecos, recortada } = await page.evaluate(({ cosas, pantalla, tecla }) => {
      const [plancha, marco] = ['.plancha[data-cual="ancha"][data-lado="izquierda"]', '.pliego__lamina'].map(
        (cual) => document.querySelector(`.paginas ${cual}`)?.getBoundingClientRect(),
      );
      const entrada = document.querySelector('.paginas .pliego__entrada > span');
      if (plancha === undefined || marco === undefined || entrada === null)
        return { huecos: [], recortada: Number.NaN };
      const enLaPagina = (y: number): number => plancha.top + y * plancha.height;
      return {
        // De cada renglón, lo que falta hasta cada cosa por la derecha o por abajo: con uno de los dos basta.
        huecos: cosas.map(([x, y]) =>
          Math.min(
            ...[...entrada.getClientRects()].map(({ right, bottom }) =>
              Math.max(plancha.left + x * plancha.width - right, enLaPagina(y) - bottom),
            ),
          ),
        ),
        recortada: Math.min(enLaPagina(pantalla) - marco.top, marco.bottom - enLaPagina(tecla)),
      };
    }, dibujo);
    const donde = `a ${ventana.width} × ${ventana.height}`;
    expect(huecos, donde).toHaveLength(2);
    expect(Math.min(...huecos), donde).toBeGreaterThan(4);
    expect(recortada, donde).toBeGreaterThan(-1);
  }
});

test('en una sola página, la taza cabe entre el texto y la letra pequeña, y si no cabe no sale', async ({
  page,
}) => {
  const seVe: string[] = [];
  for (const [width, height] of [
    [320, 568],
    [360, 640],
    [360, 740],
    [375, 667],
    [390, 844],
    [412, 915],
    [600, 960],
    [820, 1180],
    [1024, 1366],
  ] as const) {
    await page.setViewportSize({ width, height });
    await page.goto(`${servidor.origen}#p1`);
    await abierto(page);
    const sobra = await page.evaluate(() => {
      const [taza, entrada, pie] = [
        '.plancha[data-cual="taza"]',
        '.pliego__entrada > span',
        '.letra-pequena',
      ].map((cual) => document.querySelector(`.paginas ${cual}`)?.getBoundingClientRect());
      if (taza === undefined || entrada === undefined || pie === undefined) return null;
      return taza.height === 0
        ? { taza: 0, texto: pie.top - entrada.bottom }
        : { taza: taza.height, texto: Math.min(taza.top - entrada.bottom, pie.top - taza.bottom) };
    });
    const donde = `a ${width} × ${height}`;
    expect(sobra?.texto, donde).toBeGreaterThan(4);
    if ((sobra?.taza ?? 0) > 0) {
      expect(sobra?.taza, donde).toBeGreaterThan(130);
      seVe.push(donde);
    }
  }
  expect(seVe).toEqual(
    expect.arrayContaining(['a 390 × 844', 'a 412 × 915', 'a 820 × 1180', 'a 1024 × 1366']),
  );
});

test('las capas de la tapa siguen al ratón, y a quien no quiere movimiento no se le mueven', async ({
  browser,
}) => {
  /** Lo que se ha corrido cada capa, de atrás adelante, con el ratón en ese sitio. */
  const corridas = async (pagina: Page, x: number): Promise<readonly number[]> => {
    await pagina.mouse.move(x, 380, { steps: 3 });
    await pagina.waitForTimeout(1200);
    return pagina
      .locator('.bloque[data-lado="izquierda"] .capa')
      .evaluateAll((capas) => capas.map((capa) => new DOMMatrix(getComputedStyle(capa).transform).m41));
  };
  for (const reducedMotion of ['no-preference', 'reduce'] as const) {
    const contexto = await browser.newContext({ reducedMotion, viewport: { width: 1366, height: 768 } });
    const pagina = await contexto.newPage();
    await pagina.goto(servidor.origen);
    await expect(tapa(pagina)).toBeVisible();
    const [aUnLado, alOtro] = [await corridas(pagina, 120), await corridas(pagina, 1250)];
    const pasos = aUnLado.map((x, i) => Math.abs(x - (alOtro[i] ?? 0)));
    expect(pasos).toHaveLength(8);
    if (reducedMotion === 'reduce') expect(Math.max(...pasos)).toBe(0);
    else {
      // La de delante se corre más que la de atrás: eso es lo que da el fondo.
      expect(pasos.at(-1)).toBeGreaterThan(6);
      expect(pasos.toSorted((a, b) => a - b)).toEqual(pasos);
    }
    await contexto.close();
  }
});

test('nada se mueve sin parar: ni la tapa al llegar ni la tecla y el cursor al abrir', async ({ page }) => {
  await page.goto(servidor.origen);
  const loQueDuran = () =>
    page.evaluate(() =>
      document.getAnimations().map((una) => Number(una.effect?.getComputedTiming().endTime ?? 0)),
    );
  const alLlegar = await loQueDuran();
  expect(alLlegar.length).toBeGreaterThan(20);
  expect(Math.max(...alLlegar)).toBeLessThan(10_000);
  await tapa(page).click();
  await abierto(page);
  expect(Math.max(...(await loQueDuran()))).toBeLessThan(15_000);
});

test('la tecla del dibujo se puede pulsar con el dedo', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${servidor.origen}#p1`);
  const caja = await page.locator('.paginas .plancha[data-cual="de-pie"] [data-intro]').boundingBox();
  expect(caja?.width).toBeGreaterThanOrEqual(44);
  expect(caja?.height).toBeGreaterThanOrEqual(40);
});

/** Espera a que la tecla haga lo suyo. Devuelve si ha salido la película o si, sin 3D, se ha ido a las seis paradas. */
async function saleLaPelicula(pagina: Page): Promise<boolean> {
  await pagina.waitForFunction(
    () => {
      const viaje = document.querySelector('#descenso')?.getBoundingClientRect();
      const seVe = viaje !== undefined && viaje.width > 0 && viaje.left >= 0 && viaje.right <= innerWidth;
      return document.documentElement.dataset['rodando'] !== undefined || seVe;
    },
    null,
    { timeout: 60_000 },
  );
  return (await pagina.locator('html[data-rodando]').count()) > 0;
}

test('al pulsar Intro sale la película o, si aquí no se puede pintar, se llega a las seis paradas', async ({
  page,
}) => {
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto(`${servidor.origen}#p1`);
  await page.keyboard.press('Enter');
  const sale = await saleLaPelicula(page);
  if (!sale) return;
  await page.keyboard.press('Escape');
  await expect(page.locator('html')).not.toHaveAttribute('data-rodando');
  await expect(page.locator('.escenario canvas')).toHaveCount(0);
});

test('«una tecla», en el texto, pulsa la del dibujo; en una sola página, primero lleva hasta ella', async ({
  browser,
}) => {
  test.setTimeout(150_000);
  for (const viewport of [
    { width: 1280, height: 720 },
    { width: 390, height: 844 },
  ]) {
    const contexto = await browser.newContext({ viewport });
    const pagina = await contexto.newPage();
    await pagina.goto(`${servidor.origen}#p1`);
    await abierto(pagina);
    await pagina.getByRole('link', { name: 'una tecla' }).click();
    if (await saleLaPelicula(pagina)) {
      const lamina = await pagina.locator('.paginas .plancha[data-plancha]:visible').boundingBox();
      expect(lamina?.x).toBeLessThan(viewport.width / 2);
    }
    await contexto.close();
  }
});

test('si se gira el teléfono con la película en marcha, queda el dibujo de la página nueva', async ({
  page,
}) => {
  test.setTimeout(120_000);
  const errores: string[] = [];
  page.on('pageerror', ({ message }) => errores.push(message));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${servidor.origen}#una-tecla`);
  await abierto(page);
  await expect(page.locator('.paginas .plancha[data-cual="de-pie"] [data-intro]')).toBeInViewport();
  await page.keyboard.press('Enter');
  test.skip(!(await saleLaPelicula(page)), 'aquí no se puede pintar en 3D');
  await page.setViewportSize({ width: 844, height: 390 });
  await expect(page.locator('html')).not.toHaveAttribute('data-rodando');
  await expect(page.locator('.escenario > *')).toHaveCount(0);
  await expect(page.locator('.paginas .plancha[data-plancha="ancha"]')).toBeInViewport();
  expect(errores).toEqual([]);
});

test('mientras el motor se prepara, la tecla se queda hundida y la película espera', async ({ page }) => {
  test.setTimeout(120_000);
  // La tarjeta dice que no ha acabado de compilar hasta que la prueba quiere.
  await page.addInitScript(() => {
    const COMPLETION_STATUS_KHR = 0x91_b1;
    const tarjeta = WebGL2RenderingContext.prototype;
    const pregunta: unknown = Reflect.get(tarjeta, 'getProgramParameter');
    if (typeof pregunta !== 'function') return;
    const contesta = new Proxy(pregunta, {
      apply(orden, quien, datos: readonly unknown[]) {
        if (datos[1] === COMPLETION_STATUS_KHR && window.compilado !== true) return false;
        const valor: unknown = Reflect.apply(orden, quien, datos);
        return valor;
      },
    });
    Object.defineProperty(tarjeta, 'getProgramParameter', { value: contesta });
  });
  await page.goto(`${servidor.origen}#p1`);
  await abierto(page);
  await page.keyboard.press('Enter');
  const raiz = page.locator('html');
  const hay3D = await page.evaluate(() => {
    const tarjeta = document.createElement('canvas').getContext('webgl2');
    return (tarjeta?.getExtension('KHR_parallel_shader_compile') ?? null) !== null;
  });
  test.skip(!hay3D, 'aquí no se puede pintar en 3D o no se sabe cuándo ha compilado');
  await expect(raiz).toHaveAttribute('data-pulsada', '');
  await page.waitForTimeout(800);
  await expect(raiz).not.toHaveAttribute('data-rodando');
  await page.evaluate(() => {
    window.compilado = true;
  });
  await expect(raiz).toHaveAttribute('data-rodando', '', { timeout: 60_000 });
  await expect(raiz).not.toHaveAttribute('data-pulsada');
  // Y no ha corrido mientras tanto.
  expect(Number(await page.locator('.paginas [data-perfil]').getAttribute('aria-valuenow'))).toBeLessThan(2);
});

test('si los avisos de que el lienzo se ve llegan tarde y juntos, la película sale igual', async ({
  page,
}) => {
  test.setTimeout(120_000);
  // Con el equipo ocupado, Chrome dice de una vez que el lienzo aún no estaba en la página y que ya se ve.
  await page.addInitScript(() => {
    const Vigia = window.IntersectionObserver;
    window.IntersectionObserver = class extends Vigia {
      constructor(avisar: IntersectionObserverCallback, opciones?: IntersectionObserverInit) {
        const juntos: IntersectionObserverEntry[] = [];
        super((avisos, vigia) => {
          juntos.push(...avisos);
          if (avisos.some(({ isIntersecting }) => isIntersecting)) avisar(juntos.splice(0), vigia);
          else window.guardados = juntos.length;
        }, opciones);
      }
    };
  });
  await page.goto(`${servidor.origen}#p1`);
  await abierto(page);
  const preparado = await page
    .waitForFunction(() => (window.guardados ?? 0) > 0, null, { timeout: 20_000 })
    .then(
      () => true,
      () => false,
    );
  test.skip(!preparado, 'aquí no se puede pintar en 3D');
  await page.keyboard.press('Enter');
  expect(await saleLaPelicula(page)).toBe(true);
});

test('si el guion de la película no llega, la tecla lleva a las seis paradas', async ({ page }) => {
  const errores: string[] = [];
  page.on('pageerror', ({ message }) => errores.push(message));
  // Le pasa a quien tiene la página abierta cuando se publica otra versión: el archivo ya no se llama igual.
  await page.route(/\/rodaje\.[^/]*\.js$/u, (ruta) => ruta.abort());
  await page.goto(`${servidor.origen}#p1`);
  await abierto(page);
  await page.keyboard.press('Enter');
  expect(await saleLaPelicula(page)).toBe(false);
  await expect(page.locator('html')).not.toHaveAttribute('data-pulsada');
  expect(errores).toEqual([]);
});

test('si el guion de la portada no llega, el libro está abierto', async ({ page }) => {
  await page.route(/\/index\.astro_astro_type_script_index_0[^/]*\.js$/u, (ruta) => ruta.abort());
  await page.goto(servidor.origen);
  await abierto(page);
  await expect(page.getByRole('heading', { level: 1, name: 'Estratos' })).toBeInViewport();
});

test('si a mitad de la película se pierde la tarjeta, se queda el grabado', async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto(`${servidor.origen}#p1`);
  await abierto(page);
  await page.keyboard.press('Enter');
  test.skip(!(await saleLaPelicula(page)), 'aquí no se puede pintar en 3D');
  await page.waitForTimeout(700);
  await page.locator('.escenario canvas').evaluate((lienzo) => {
    if (!(lienzo instanceof HTMLCanvasElement)) return;
    lienzo.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext();
  });
  await expect(page.locator('html')).not.toHaveAttribute('data-rodando');
  await expect(page.locator('.escenario > *')).toHaveCount(0);
  await expect(page.locator('.paginas .plancha[data-plancha="ancha"]')).toBeVisible();
  await expect(page.locator('.paginas .plancha[data-plancha="ancha"]')).toHaveCSS('opacity', '1');
});

declare global {
  interface Window {
    /** Lo que ha cambiado de sitio desde que se empezó a cargar. */
    saltos?: string[];
    /** Lo mayor que se ha pintado, y a los cuántos milisegundos. */
    mayor?: { cuando: number; que: string };
    /** Los avisos de que algo no se ve que aún no se han entregado. */
    guardados?: number;
    /** Si la tarjeta puede decir ya que ha acabado de compilar. */
    compilado?: boolean;
    /** Lo que ha costado cada imagen desde que se abrió la página. */
    imagenes?: { ahora: number; ms: number; llamadas: number }[];
  }
}

/** Se ejecuta en la página, antes que nada: apunta el trabajo de cada imagen y las veces que se llama a la tarjeta. */
function apuntarImagenes(): void {
  const imagenes: { ahora: number; ms: number; llamadas: number }[] = [];
  window.imagenes = imagenes;
  let llamadas = 0;
  const tarjeta = WebGL2RenderingContext.prototype;
  for (const cual of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) {
    const pinta: unknown = Reflect.get(tarjeta, cual);
    if (typeof pinta !== 'function') continue;
    const cuenta = new Proxy(pinta, {
      apply(orden, quien, datos) {
        llamadas += 1;
        const resultado: unknown = Reflect.apply(orden, quien, datos);
        return resultado;
      },
    });
    Object.defineProperty(tarjeta, cual, { value: cuenta });
  }
  const pedir = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (hacer) =>
    pedir((ahora) => {
      llamadas = 0;
      const empieza = performance.now();
      hacer(ahora);
      const ms = performance.now() - empieza;
      const ultima = imagenes.at(-1);
      if (ultima?.ahora === ahora) {
        ultima.ms += ms;
        ultima.llamadas += llamadas;
      } else imagenes.push({ ahora, ms, llamadas });
    });
}

/**
 * Lo que tarda esta máquina en lo que otra libre, a 4 GHz, hace en un milisegundo: un millón de multiplicaciones que
 * esperan cada una a la anterior. Con esto la cuenta vale igual con el reloj bajo.
 */
function unMilisegundo(): number {
  const veces = Array.from({ length: 9 }, () => {
    const empieza = performance.now();
    let x = 1;
    for (let i = 0; i < 1_000_000; i += 1) x = (Math.imul(x, 1_103_515_245) + 12_345) | 0;
    return performance.now() - empieza + (x === 0 ? 1e-9 : 0);
  });
  return veces.sort((a, b) => a - b)[4] ?? 1;
}

/** Con un milisegundo que cuesta más que esto, hay otros programas quitándole el procesador a la página. */
const OCUPADO = 1.6;

const mediana = (valores: readonly number[]): number =>
  valores.toSorted((a, b) => a - b)[Math.floor(valores.length / 2)] ?? 0;

/** Algo que se mide mientras pasa otra cosa. Si no hay 3D la prueba se salta y se queda a medias: no es un fallo. */
function midiendo<Medida>(medida: Promise<Medida>): Promise<Medida> {
  medida.catch(() => undefined);
  return medida;
}

/** Lo que se aparta la pantalla de la película de la del grabado, lado a lado, en la primera imagen que se ve de ella. */
const loQueSeAparta = (pagina: Page): Promise<readonly number[]> =>
  midiendo(
    pagina.evaluate(
      () =>
        new Promise<number[]>((listo) => {
          const mirar = (): void => {
            const [impresa, grabada] = [
              document.querySelector<HTMLElement>('.escenario__pantalla'),
              document.querySelector('.paginas .plancha[data-plancha="ancha"] .cristal'),
            ].map((una) => una?.getBoundingClientRect());
            const { rodando } = document.documentElement.dataset;
            if (rodando === undefined || impresa === undefined || grabada === undefined) {
              requestAnimationFrame(mirar);
              return;
            }
            listo([
              impresa.left - grabada.left,
              impresa.top - grabada.top,
              impresa.right - grabada.right,
              impresa.bottom - grabada.bottom,
            ]);
          };
          mirar();
        }),
    ),
  );

test('la pantalla de la película empieza justo encima de la del grabado', async ({ page }) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto(`${servidor.origen}#p1`);
  await abierto(page);
  const primera = loQueSeAparta(page);
  await page.keyboard.press('Enter');
  test.skip(!(await saleLaPelicula(page)), 'aquí no se puede pintar en 3D');
  for (const resto of await primera) expect(Math.abs(resto)).toBeLessThan(1);
  // Quien la deja sin soltarla y sigue moviendo la mano ya no mueve nada, y la siguiente empieza de frente.
  await expect(page.locator('html')).toHaveAttribute('data-relevado', '');
  await page.mouse.move(700, 300);
  await page.mouse.down();
  await page.mouse.move(850, 330, { steps: 5 });
  await page.keyboard.press('Escape');
  await page.mouse.move(900, 340, { steps: 3 });
  await expect(page.locator('html')).not.toHaveAttribute('data-rodando');
  await page.mouse.move(1000, 360, { steps: 5 });
  const segunda = loQueSeAparta(page);
  await page.keyboard.press('Enter');
  await saleLaPelicula(page);
  for (const resto of await segunda) expect(Math.abs(resto)).toBeLessThan(1);
  await page.mouse.up();
});

test('la película sale del grabado y vuelve a él fundiéndose, sin cambiar un dibujo por otro de golpe', async ({
  page,
}) => {
  test.setTimeout(120_000);
  await page.goto(`${servidor.origen}#p1`);
  await abierto(page);
  /** Lo que se ve la película y lo que se ve el grabado, en cada imagen, hasta que pasa lo que diga `hasta`. */
  const apuntar = (hasta: 'relevado' | 'sin rodar') =>
    page.evaluate(
      (cuando) =>
        new Promise<number[][]>((listo) => {
          const vistas: number[][] = [];
          const mirar = (): void => {
            const { rodando, relevado } = document.documentElement.dataset;
            const [aire, impresa] = [
              document.querySelector('.escenario'),
              document.querySelector('.paginas .plancha'),
            ];
            if (aire !== null && impresa !== null && rodando !== undefined)
              vistas.push([aire, impresa].map((uno) => Number(getComputedStyle(uno).opacity)));
            const ya = cuando === 'relevado' ? relevado !== undefined : rodando === undefined;
            if (ya && vistas.length > 0) listo(vistas);
            else requestAnimationFrame(mirar);
          };
          mirar();
        }),
      hasta,
    );
  const alSalir = midiendo(apuntar('relevado'));
  await page.keyboard.press('Enter');
  const sale = await saleLaPelicula(page);
  test.skip(!sale, 'aquí no se puede pintar en 3D');
  const alVolver = midiendo(alSalir.then(() => apuntar('sin rodar')));
  const salida = await alSalir;
  await page.keyboard.press('Escape');
  const vuelta = await alVolver;
  for (const vistas of [salida, vuelta]) {
    for (const [pelicula = 0, grabado = 0] of vistas) expect(pelicula + grabado).toBeCloseTo(1, 2);
    // Al menos una imagen con los dos a la vez.
    expect(vistas.some(([pelicula = 0]) => pelicula > 0 && pelicula < 1)).toBe(true);
  }
  await expect(page.locator('.paginas .plancha[data-plancha="ancha"]')).toHaveCSS('opacity', '1');
});

/** A qué altura está cada cosa de la página en la que empieza el viaje, en cuanto se ve dentro de `donde`. */
const alturasDelViaje = (pagina: Page, donde: string): Promise<readonly (readonly number[])[]> =>
  pagina.evaluate(
    (selector) =>
      new Promise<number[][]>((listo) => {
        const mirar = (): void => {
          // Mientras la hoja sube, su reverso está oculto y todo mide cero.
          const viaje = [...document.querySelectorAll<HTMLElement>(`${selector} .viaje`)].find(
            ({ offsetHeight }) => offsetHeight > 0,
          );
          if (viaje === undefined) {
            requestAnimationFrame(mirar);
            return;
          }
          listo(
            [...viaje.children].flatMap((cosa) => {
              if (!(cosa instanceof HTMLElement) || cosa.offsetHeight === 0) return [];
              const encima = cosa.offsetParent === viaje ? 0 : viaje.offsetTop;
              return [[cosa.offsetTop - encima, cosa.offsetHeight]];
            }),
          );
        };
        mirar();
      }),
    donde,
  );

test('la hoja que gira lleva el viaje en el mismo sitio que la página que se queda', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto(`${servidor.origen}#p1`);
  await abierto(page);
  // Se coge por la esquina y se queda a medias: por despacio que vaya el equipo, hay un reverso que medir.
  const esquina = await page.locator('.agarre[data-paso="siguiente"]').boundingBox();
  if (esquina === null) throw new Error('no hay por dónde coger la hoja');
  await page.mouse.move(esquina.x + esquina.width / 2, esquina.y + esquina.height / 2);
  await page.mouse.down();
  await page.mouse.move(600, 800, { steps: 8 });
  const enLaHoja = await alturasDelViaje(page, '[data-cara="reverso"]');
  await page.mouse.up();
  await expect(page.locator('.franja')).toHaveCount(0);
  // La imagen, el título, la pregunta, dos párrafos y el enlace.
  expect(enLaHoja).toHaveLength(6);
  expect(enLaHoja).toEqual(await alturasDelViaje(page, 'main'));
});

/** Lleva un dedo de un sitio a otro. Playwright solo sabe dar toques. */
async function arrastrar(pagina: Page, [x0, y0]: Punto, [x1, y1]: Punto): Promise<void> {
  const cdp = await pagina.context().newCDPSession(pagina);
  const dedo = (type: 'touchStart' | 'touchMove', x: number, y: number) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: [{ x, y }] });
  await dedo('touchStart', x0, y0);
  for (let i = 1; i <= 12; i += 1)
    await dedo('touchMove', x0 + ((x1 - x0) * i) / 12, y0 + ((y1 - y0) * i) / 12);
  // Parado un momento antes de soltar: que no cuente como un empujón.
  await pagina.waitForTimeout(150);
  await dedo('touchMove', x1, y1);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await cdp.detach();
}

test.describe('con el dedo', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });

  /** Toca la tecla Intro del dibujo. Donde no se puede pintar en 3D lleva a las seis paradas, y no hay más que probar. */
  async function ponerLaPelicula(pagina: Page): Promise<void> {
    await pagina.goto(`${servidor.origen}#p1`);
    await abierto(pagina);
    // En el teléfono el dibujo está en la segunda página.
    await pagina.keyboard.press('ArrowRight');
    const tecla = pagina.locator('.paginas .plancha[data-cual="de-pie"] [data-intro]');
    // Mientras se dobla la hoja hay varias copias de cada página: se espera a que quede una y esté en la pantalla.
    await expect
      .poll(async () => {
        if ((await tecla.count()) !== 1) return false;
        const sitio = await tecla.boundingBox();
        return sitio !== null && sitio.x >= 0 && sitio.x + sitio.width <= 390;
      })
      .toBe(true);
    const caja = await tecla.boundingBox();
    if (caja === null) throw new Error('la tecla no se ve');
    await pagina.touchscreen.tap(caja.x + caja.width / 2, caja.y + caja.height / 2);
    const sale = await saleLaPelicula(pagina);
    test.skip(!sale, 'aquí no se puede pintar en 3D');
  }

  test('un toque abre la tapa', async ({ page }) => {
    await page.goto(servidor.origen);
    await page.touchscreen.tap(195, 500);
    await abierto(page);
    await expect(page.getByRole('heading', { level: 1, name: 'Estratos' })).toBeInViewport();
  });

  test('la tapa se lleva con el dedo: a medias se cierra y del todo se abre', async ({ page }) => {
    await page.goto(servidor.origen);
    await arrastrar(page, [360, 420], [250, 420]);
    await page.waitForTimeout(1500);
    await cerrado(page);
    await arrastrar(page, [360, 420], [5, 420]);
    await abierto(page);
  });

  test('tocar la película la para y dice qué se ha tocado; tocarlo otra vez la sigue', async ({ page }) => {
    test.setTimeout(120_000);
    await ponerLaPelicula(page);
    await page.waitForTimeout(400);
    await page.touchscreen.tap(195, 330);
    const rotulo = page.locator('.escenario .rotulo');
    await expect(rotulo).toBeVisible();
    await expect(rotulo).not.toBeEmpty();
    const perfil = page.locator('.paginas [data-perfil]');
    const parada = await perfil.getAttribute('aria-valuenow');
    await page.waitForTimeout(600);
    expect(await perfil.getAttribute('aria-valuenow')).toBe(parada);
    await page.touchscreen.tap(195, 330);
    await expect(rotulo).toHaveCount(0);
  });

  test('con el dedo se gira la película y no se pasa la página', async ({ page }) => {
    test.setTimeout(120_000);
    await ponerLaPelicula(page);
    const donde = page.url();
    await arrastrar(page, [300, 300], [80, 320]);
    await page.waitForTimeout(700);
    expect(page.url()).toBe(donde);
    await expect(page.locator('html')).toHaveAttribute('data-rodando', '');
  });

  test('un toque en el perfil lleva la película a ese momento', async ({ page }) => {
    test.setTimeout(120_000);
    await ponerLaPelicula(page);
    const perfil = page.locator('.paginas [data-perfil]');
    const caja = await perfil.boundingBox();
    if (caja === null) throw new Error('el perfil no se ve');
    await page.touchscreen.tap(caja.x + caja.width * 0.5, caja.y + caja.height / 2);
    await expect
      .poll(async () => Number(await perfil.getAttribute('aria-valuenow')), { timeout: 30_000 })
      .toBeGreaterThan(14);
  });
});

test('no hay faltas de accesibilidad con el libro cerrado, abierto ni en el viaje de la H', async ({
  page,
}) => {
  test.setTimeout(120_000);
  await page.goto(servidor.origen);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await tapa(page).click();
  await abierto(page);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.goto(`${servidor.origen}/descenso/`);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

// La última: si el equipo va tan justo que no llega, las demás ya se han visto.
test('cada imagen de la película cuesta menos de ocho milisegundos de JavaScript', async ({ page }, info) => {
  test.setTimeout(240_000);
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.addInitScript(apuntarImagenes);
  await page.goto(`${servidor.origen}#p1`);
  await page.keyboard.press('Enter');
  const sale = await saleLaPelicula(page);
  test.skip(!sale, 'aquí no se puede pintar en 3D');
  const perfil = page.locator('.paginas [data-perfil]');
  const medidas: {
    hasta: number;
    ms: number;
    lento: number;
    llamadas: number;
    pintadas: number;
    pasadas: number;
  }[] = [];
  // De la sala a la placa, los chips, los vasos, el canal y la vuelta.
  for (const hasta of [3, 6, 9, 12, 18, 24, 29]) {
    await page.evaluate(() => window.imagenes?.splice(0));
    await expect
      .poll(async () => Number(await perfil.getAttribute('aria-valuenow')), { timeout: 90_000 })
      .toBeGreaterThanOrEqual(hasta);
    const pasadas = (await page.evaluate(() => window.imagenes)) ?? [];
    // Entre dos dibujos el motor puede esperar a la tarjeta. Esas imágenes no cuestan nada, y contarlas engañaría.
    const imagenes = pasadas.filter(({ llamadas }) => llamadas > 0);
    expect(imagenes.length, `imágenes pintadas hasta el segundo ${hasta}`).toBeGreaterThan(4);
    const lento = await page.evaluate(unMilisegundo);
    medidas.push({
      hasta,
      ms: mediana(imagenes.map(({ ms }) => ms)) / Math.max(1, lento),
      lento,
      llamadas: mediana(imagenes.map(({ llamadas }) => llamadas)),
      pintadas: imagenes.length,
      pasadas: pasadas.length,
    });
  }
  await info.attach('coste por imagen', { body: JSON.stringify(medidas), contentType: 'application/json' });
  for (const { hasta, ms, lento, llamadas } of medidas) {
    // Donde más, en el transistor: el corte parte cada retícula en trozos, y son unas 440.
    expect(llamadas, `llamadas a la tarjeta hasta el segundo ${hasta}`).toBeLessThan(500);
    // En la CI no hay tarjeta gráfica, y lo que tarda no dice nada. Con el equipo lleno de otros programas, tampoco: a la
    // página le quitan el procesador a mitad de una imagen, y el reloj sigue.
    if (process.env['CI'] !== undefined) continue;
    if (lento < OCUPADO) expect(ms, `milisegundos hasta el segundo ${hasta}`).toBeLessThan(8);
    else
      info.annotations.push({
        type: 'sin medir',
        description: `hasta el segundo ${hasta}: el equipo está ocupado, y un milisegundo cuesta ${lento.toFixed(1)}`,
      });
  }
});
