/**
 * Una lámina dentro de su capítulo, abierto en Chrome, y lo que le cuesta al libro tenerla. Una lámina ocupa siempre
 * su página entera, así que ni pasar hojas la cambia a ella ni tocarla cambia de sitio el texto.
 */
import { fileURLToPath } from 'node:url';
import { devices, expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { servirCarpeta } from '#herramientas/auditoria/navegador/servidor.ts';
import type { Servidor } from '#herramientas/auditoria/navegador/servidor.ts';
import { construir } from '../construccion/construir.ts';
import { cambiar, conElProcesador } from './modulos.ts';

const RAIZ = new URL('../../', import.meta.url);
const PARRAFO =
  'El condensador guarda la carga, la puerta deja pasar la corriente y la línea de bit la lleva hasta el amplificador. ';
const TEXTO = Array.from({ length: 14 }, () => PARRAFO.repeat(6)).join('\n\n');
/** Un título, el párrafo que presenta un listado y el listado, que se parte entre dos páginas. */
const LISTADO = `## El listado

${PARRAFO}

\`\`\`c
${Array.from({ length: 34 }, (_, i) => `int linea_${String(i)} = ${String(i)};`).join('\n')}
\`\`\``;
const LAMINA = '<Lamina id="lam-celda-dram" />';

let servidor: Servidor;
test.beforeAll(async () => {
  // Con el equipo ocupado, construir el libro lleva varios minutos.
  test.setTimeout(600_000);
  const { bien, avisos } = await construir('levantable', {
    'v1/dram.mdx': `${TEXTO}\n\n${LAMINA}\n\n${TEXTO}\n`,
    'v1/cache.mdx': `${TEXTO}\n\n${LISTADO}\n\n${LAMINA}\n\n${TEXTO}\n`,
    // Detrás no hay texto que llene la página.
    'v2/procesos.mdx': `${TEXTO}\n\n${LAMINA}\n`,
    'v2/hilos.mdx': `${PARRAFO}\n\n${LAMINA}\n`,
    // La que más tarda en dibujarse.
    'v1/fuera-de-orden.mdx': `${PARRAFO}\n\n<Lamina id="lam-nucleo-superescalar-zen-4" />\n`,
    // La que levanta ocho piezas iguales a la vez.
    'v1/coherencia.mdx': `${PARRAFO}\n\n<Lamina id="lam-organizacion-de-la-dram" />\n`,
    // La que cuenta con los números de quien lee.
    'v1/que-es-calcular.mdx': `${PARRAFO}\n\n<Lamina id="lam-tres-caras-de-euclides" recorrido="la-cuenta" />\n`,
    // La que tiene una pieza que no está dibujada: «alrededor de la llamada» son las cuatro terrazas.
    'v4/nombres-dependientes.mdx': `${PARRAFO}\n\n<Lamina id="lam-donde-busca-el-compilador" />\n`,
  });
  expect(bien, avisos).toBe(true);
  servidor = await servirCarpeta(fileURLToPath(new URL('.cache/construccion/levantable/dist/', RAIZ)));
});
test.afterAll(() => servidor.cerrar());

interface Cuenta {
  /** Lo que ha cambiado dentro de la lámina. */
  readonly cambios: readonly string[];
  /** Las veces que el libro ha vuelto a repartir el texto en páginas. */
  readonly compuesto: number;
}

/** Empieza a contar en cuanto el libro se queda quieto. Lo que devuelve para la cuenta y la da. */
async function contar(pagina: Page): Promise<() => Promise<Cuenta>> {
  const cuenta = await pagina.evaluateHandle(async () => {
    await document.fonts.ready;
    for (let i = 0; i < 4; i += 1) await new Promise((listo) => requestAnimationFrame(listo));
    const [libro, lamina] = [document.querySelector('[data-libro]'), document.querySelector('.levantable')];
    if (libro === null || lamina === null) throw new Error('No hay lámina en el libro');
    const cambios: string[] = [];
    let compuesto = 0;
    const deLaLamina = new MutationObserver((vistos) => {
      for (const { type, target, attributeName } of vistos)
        cambios.push(`${type} ${attributeName ?? ''} ${target.nodeName}`);
    });
    deLaLamina.observe(lamina, { attributes: true, childList: true, characterData: true, subtree: true });
    // Al componer, el libro vuelve a escribir cuántos pliegos tiene, aunque sean los mismos.
    const delLibro = new MutationObserver((vistos) => {
      compuesto += vistos.length;
    });
    delLibro.observe(libro, { attributes: true, attributeFilter: ['data-pliegos'] });
    return () => ({ cambios, compuesto });
  });
  return () => cuenta.evaluate((dar) => dar());
}

const pasar = (pagina: Page, tecla: string): Promise<void> =>
  pagina.evaluate(async (cual) => {
    const libro = document.querySelector('[data-libro]');
    const quieta = new Promise((listo) => {
      libro?.addEventListener('libro:pagina-quieta', listo, { once: true });
    });
    document.dispatchEvent(new KeyboardEvent('keydown', { key: cual, bubbles: true }));
    await quieta;
    // Lo que se haya pedido para el fotograma siguiente también cuenta.
    for (let i = 0; i < 3; i += 1) await new Promise((listo) => requestAnimationFrame(listo));
  }, tecla);

/**
 * Lo que dura la tarea más larga del hilo principal mientras se hace algo, en milisegundos. Chrome solo avisa de las
 * que pasan de 50, así que por debajo todas cuentan lo mismo.
 */
async function laMasLarga(pagina: Page, hacer: () => Promise<void>): Promise<number> {
  const cuenta = await pagina.evaluateHandle(() => {
    let peor = 50;
    const contarlas = (vistas: PerformanceEntryList): void => {
      for (const { duration } of vistas) peor = Math.max(peor, duration);
    };
    const observador = new PerformanceObserver((lista) => {
      contarlas(lista.getEntries());
    });
    observador.observe({ type: 'longtask' });
    return async () => {
      // El aviso de una tarea llega cuando ya ha acabado.
      for (let i = 0; i < 3; i += 1) await new Promise((listo) => requestAnimationFrame(listo));
      contarlas(observador.takeRecords());
      observador.disconnect();
      return peor;
    };
  });
  await hacer();
  return cuenta.evaluate((dar) => dar());
}

const enMedio = (cifras: readonly number[]): number =>
  [...cifras].sort((a, b) => a - b)[Math.floor(cifras.length / 2)] ?? 0;

const { defaultBrowserType: _, ...TELEFONO } = devices['Pixel 7'];
const SITIOS = [
  { donde: 'en un ordenador', opciones: { viewport: { width: 1280, height: 800 } } },
  { donde: 'en un teléfono', opciones: TELEFONO },
];

for (const { donde, opciones } of SITIOS) {
  test.describe(donde, () => {
    test.use(opciones);

    const conElDedo = donde === 'en un teléfono';
    // En un teléfono los nombres no van sobre el dibujo, sino en su lista.
    const tocarUnNombre = async (page: Page): Promise<void> => {
      const nombre = page.locator('.levantable a[data-senala]').filter({ visible: true }).first();
      if (!conElDedo) {
        await nombre.click();
        return;
      }
      const caja = await nombre.boundingBox();
      if (caja === null) throw new Error('El nombre no se ve');
      await page.touchscreen.tap(caja.x + caja.width / 2, caja.y + caja.height / 2);
    };

    test('pasar una hoja en la que no está la lámina no cambia nada en ella ni recompone el libro', async ({
      page,
    }) => {
      await page.goto(`${servidor.origen}/libro/dram/`);
      const dar = await contar(page);
      await pasar(page, 'ArrowRight');
      await pasar(page, 'ArrowLeft');
      expect(await dar()).toEqual({ cambios: [], compuesto: 0 });
    });

    test('si crece el texto de detrás, la lámina no se toca; si crece el de delante, busca otra vez su pliego', async ({
      page,
    }) => {
      await page.goto(`${servidor.origen}/libro/dram/`);
      await contar(page);
      const alCrecer = (cual: 'primero' | 'último'): Promise<{ movida: boolean; aLaIzquierda: boolean }> =>
        page.evaluate(async (elQueCrece) => {
          const [libro, paginas] = [
            document.querySelector('[data-libro]'),
            document.querySelector<HTMLElement>('.paginas'),
          ];
          const parrafos = [...document.querySelectorAll('.paginas > p')];
          const parrafo = parrafos.at(elQueCrece === 'primero' ? 0 : -1);
          const lamina = document.querySelector('.paginas > .levantable');
          if (libro === null || paginas === null || parrafo === undefined || lamina === null)
            throw new Error('No hay lámina en el libro');
          let movida = false;
          new MutationObserver(() => {
            movida = true;
          }).observe(paginas, { childList: true });
          const repartido = new Promise((listo) => {
            new MutationObserver(listo).observe(libro, {
              attributes: true,
              attributeFilter: ['data-pliegos'],
            });
          });
          parrafo.append(` ${parrafo.textContent.repeat(2)}`);
          await repartido;
          const hojas = getComputedStyle(libro).getPropertyValue('--hojas').trim() === '2' ? 2 : 1;
          const principio = paginas.getBoundingClientRect().left - paginas.scrollLeft;
          const pagina = Math.floor(
            (lamina.getBoundingClientRect().left - principio) / (paginas.clientWidth / hojas),
          );
          return { movida, aLaIzquierda: pagina % hojas === 0 };
        }, cual);
      expect(await alCrecer('último')).toEqual({ movida: false, aLaIzquierda: true });
      expect(await alCrecer('primero')).toEqual({ movida: true, aLaIzquierda: true });
    });

    test('la hoja que vuela lleva de la lámina solo lo que se está viendo', async ({ page }) => {
      await page.goto(`${servidor.origen}/libro/dram/#lam-celda-dram`);
      await expect(page.locator('.levantable')).toHaveAttribute('data-viva', '');
      const lleva = await page.evaluate(async () => {
        const vistas = (donde: ParentNode): string[] =>
          [...donde.querySelectorAll('.levantable')].map((una) =>
            [...una.querySelectorAll('[data-a-ratos]')]
              .flatMap((parte, i) => (parte.childElementCount > 0 ? [`${parte.className} ${String(i)}`] : []))
              .join(),
          );
        const seVen = [...document.querySelectorAll('.levantable [data-a-ratos]')].flatMap((parte, i) =>
          parte.checkVisibility({ visibilityProperty: true }) ? [`${parte.className} ${String(i)}`] : [],
        );
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
        while (document.querySelector('.vuelo .hoja') === null)
          await new Promise((listo) => requestAnimationFrame(listo));
        const vuelo = document.querySelector('.vuelo');
        return { seVen: seVen.join(), copiadas: vuelo === null ? [] : vistas(vuelo) };
      });
      expect(lleva.copiadas.length).toBeGreaterThan(0);
      expect([...new Set(lleva.copiadas)]).toEqual([lleva.seVen]);
    });

    test('leer una pieza en la lámina no recompone el libro, y al pasar la hoja se olvida', async ({
      page,
    }) => {
      // Levantarla trae el motor y compila sus sombreadores: sin tarjeta gráfica tarda.
      test.slow();
      await conElProcesador(page);
      await page.goto(`${servidor.origen}/libro/dram/#lam-celda-dram`);
      const dar = await contar(page);
      const lamina = page.locator('.levantable');
      await tocarUnNombre(page);
      await expect(lamina).toHaveAttribute('data-contando', '');
      await pasar(page, 'ArrowRight');
      await expect(lamina).not.toHaveAttribute('data-contando');
      expect((await dar()).compuesto).toBe(0);
    });

    test('de los ocho chips, se toca uno y la cámara se acerca a leerlo; al soltarlo, vuelven los ocho', async ({
      page,
    }) => {
      test.setTimeout(240_000);
      await conElProcesador(page);
      await page.goto(`${servidor.origen}/libro/coherencia/#lam-organizacion-de-la-dram`);
      const lamina = page.locator('.levantable');
      await expect(lamina).toHaveAttribute('data-viva', '');
      const dar = await contar(page);
      const tocar = (x: number, y: number): Promise<void> =>
        conElDedo ? page.touchscreen.tap(x, y) : page.mouse.click(x, y);
      const dicho = lamina.locator('.dicho');
      // El punto del que cuelga el nombre está en la tapa de uno de los chips.
      const enUno = page.locator('.capa-de-lamina circle');
      const nombre = page.locator('.capa-de-lamina .rotulo');

      const [x, y] = await lamina.evaluate((suya) => {
        // Un punto con chip alrededor: junto al borde hay hilos y placa.
        const hayChip = (x: number, y: number): boolean =>
          document.elementFromPoint(x, y)?.closest('[data-pieza]')?.getAttribute('data-pieza') === 'chip';
        for (const chip of suya.querySelectorAll('.estampa [data-pieza="chip"]')) {
          const { left, top, width, height } = chip.getBoundingClientRect();
          for (let i = 1; i < 40; i += 1)
            for (let j = 1; j < 40; j += 1) {
              const [a, b] = [left + (width * i) / 40, top + (height * j) / 40];
              if ([-4, 0, 4].every((d) => hayChip(a + d, b) && hayChip(a, b + d))) return [a, b] as const;
            }
        }
        throw new Error('No se ve ningún chip');
      });
      await tocar(x, y);
      await expect(lamina).toHaveAttribute('data-en-el-aire', '', { timeout: 60_000 });
      await expect(nombre).toHaveCSS('opacity', '1', { timeout: 60_000 });
      const [losOcho = ''] = await dicho.allTextContents();
      expect(losOcho).not.toBe('');

      const punto = await enUno.boundingBox();
      if (punto === null) throw new Error('El nombre no cuelga de ningún chip');
      await tocar(punto.x + punto.width / 2, punto.y + punto.height / 2);
      await expect(dicho).toHaveText(`${losOcho}, de cerca`);
      await expect(nombre).toHaveCSS('opacity', '1', { timeout: 60_000 });
      await page.keyboard.press('Escape');
      await expect(dicho).toHaveText(losOcho);
      await expect(lamina).toHaveAttribute('data-en-el-aire', '');
      await page.keyboard.press('Escape');
      await expect(lamina).not.toHaveAttribute('data-en-el-aire', { timeout: 60_000 });
      // Sus textos llevan notas, y ni al levantarse ni al volver han cambiado de página.
      expect((await dar()).compuesto).toBe(0);
    });

    /** Se compara con pasar la hoja sin tocar nada: así da lo mismo lo rápido que vaya el equipo. */
    test('tocar un nombre y pasar la hoja no para la página más que pasarla sin tocar nada', async ({
      page,
    }) => {
      test.setTimeout(300_000);
      const lamina = page.locator('.levantable');
      const veces: { readonly nada: number; readonly enseguida: number; readonly levantada: number }[] = [];
      for (let vez = 0; vez < 3; vez += 1) {
        // Cada vez, desde el principio: el motor se abre una sola vez por página.
        await page.goto('about:blank');
        const motor = page.waitForResponse(/\/motor[^/]*\.js$/u);
        await page.goto(`${servidor.origen}/libro/dram/#lam-celda-dram`);
        await expect(lamina).toHaveAttribute('data-viva', '');
        // Con la lámina a la vista, el motor se abre solo. Se espera a que lo haya hecho.
        await motor;
        await page.evaluate(async () => {
          for (let i = 0; i < 3; i += 1) await new Promise((listo) => requestIdleCallback(listo));
        });
        const nada = await laMasLarga(page, () => pasar(page, 'ArrowRight'));
        await pasar(page, 'ArrowLeft');
        const enseguida = await laMasLarga(page, async () => {
          await tocarUnNombre(page);
          await pasar(page, 'ArrowRight');
        });
        await pasar(page, 'ArrowLeft');
        const levantada = await laMasLarga(page, async () => {
          await tocarUnNombre(page);
          // Sin tarjeta gráfica no se levanta: se señala en la estampa.
          await page.waitForFunction(
            () =>
              document.querySelector('.levantable[data-en-el-aire], .levantable [data-encendida]') !== null,
          );
          await pasar(page, 'ArrowRight');
        });
        veces.push({ nada, enseguida, levantada });
      }
      const nada = enMedio(veces.map((una) => una.nada));
      const contado = JSON.stringify(veces);
      expect(enMedio(veces.map(({ enseguida }) => enseguida)) / nada, contado).toBeLessThan(2);
      expect(enMedio(veces.map(({ levantada }) => levantada)) / nada, contado).toBeLessThan(2);
    });
  });
}

test('si se pasa la hoja mientras llega el motor, la lámina no sale encima de otra página', async ({
  page,
}) => {
  test.slow();
  await conElProcesador(page);
  const motor = /\/motor[^/]*\.js$/u;
  let soltar = (): void => undefined;
  const suelto = new Promise<void>((listo) => {
    soltar = listo;
  });
  await page.route(motor, async (ruta) => {
    await suelto;
    await ruta.continue();
  });
  await page.goto(`${servidor.origen}/libro/dram/#lam-celda-dram`);
  const levantadas = await page.evaluateHandle(() => {
    let cuantas = 0;
    new MutationObserver((vistos) => {
      for (const { addedNodes } of vistos)
        for (const nodo of addedNodes)
          if (nodo instanceof Element && nodo.matches('.capa-de-lamina')) cuantas += 1;
    }).observe(document.body, { childList: true });
    return () => cuantas;
  });
  const lamina = page.locator('.levantable');
  await lamina.locator('a[data-caso]').filter({ visible: true }).first().click();
  await expect(lamina).toHaveAttribute('data-contando', '');
  await pasar(page, 'ArrowRight');
  soltar();
  await pasar(page, 'ArrowLeft');
  // Al volver se levanta con normalidad, y es la primera vez que lo hace.
  await lamina.locator('a[data-senala]').filter({ visible: true }).first().click();
  await expect(lamina).toHaveAttribute('data-en-el-aire', '', { timeout: 60_000 });
  expect(await levantadas.evaluate((dar) => dar())).toBe(1);
});

/**
 * Lo que mide la hoja decide en qué línea cae todo lo de delante. Con muchas alturas se pasa por todos los casos: que
 * el listado acabe en una izquierda, en una derecha o justo al final.
 */
test('empiece donde empiece el texto, la lámina abre siempre un pliego', async ({ page }) => {
  test.setTimeout(120_000);
  for (const capitulo of ['cache', 'procesos', 'hilos']) {
    await page.setViewportSize({ width: 1366, height: 700 });
    await page.goto(`${servidor.origen}/libro/${capitulo}/`);
    const sitios: number[] = [];
    for (let alto = 700; alto <= 960; alto += 20) {
      await page.setViewportSize({ width: 1366, height: alto });
      sitios.push(
        await page.evaluate(async () => {
          await document.fonts.ready;
          for (let i = 0; i < 6; i += 1) await new Promise((listo) => requestAnimationFrame(listo));
          const [paginas, lamina] = [
            document.querySelector('.paginas'),
            document.querySelector('.levantable'),
          ];
          if (paginas === null || lamina === null) throw new Error('No hay lámina en el libro');
          const hasta = lamina.getBoundingClientRect().left - paginas.getBoundingClientRect().left;
          return Math.floor((hasta + paginas.scrollLeft) / (paginas.clientWidth / 2)) + 1;
        }),
      );
    }
    expect(
      sitios.filter((cual) => cual % 2 === 0),
      `${capitulo}: ${sitios.join(' ')}`,
    ).toEqual([]);
  }
});

test('de cerca lleva siempre su filete, también si el equipo se para a mitad de camino', async ({ page }) => {
  test.setTimeout(360_000);
  await conElProcesador(page);
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto(`${servidor.origen}/libro/fuera-de-orden/#lam-nucleo-superescalar-zen-4`);
  const lamina = page.locator('.levantable');
  const estampa = lamina.locator('.vista.ancho');
  await expect(estampa).toBeInViewport({ ratio: 0.99 });
  const caja = await estampa.boundingBox();
  if (caja === null) throw new Error('La estampa no se ve');
  const capa = page.locator('.capa-de-lamina');
  for (let vez = 1; vez <= 6; vez += 1) {
    await page.mouse.click(caja.x + caja.width / 2, caja.y + caja.height / 2);
    await expect(lamina).toHaveAttribute('data-en-el-aire', '', { timeout: 30_000 });
    // Una vez de cada dos, el equipo se queda parado y se pierde casi todo el viaje de la cámara.
    if (vez % 2 === 0)
      await page.evaluate(() => {
        const desde = performance.now();
        while (performance.now() - desde < 2500);
      });
    await expect(capa, `la vez ${String(vez)}`).toHaveAttribute('style', /--cerca: 1\.000/u, {
      timeout: 15_000,
    });
    await page.keyboard.press('Escape');
    await expect(capa).toHaveCount(0, { timeout: 15_000 });
  }
});

test('sin tarjeta gráfica no se levanta, y se puede señalar cada pieza y leer lo que se dice de ella', async ({
  page,
}) => {
  test.slow();
  // Lo que contesta el navegador cuando solo puede pintar con el procesador, y el libro no lo quiere así.
  await cambiar(page, ['HTMLCanvasElement', 'getContext'], (pedir, tipo, ...orden) =>
    tipo === 'webgl2' ? null : pedir(tipo, ...orden),
  );
  await page.goto(`${servidor.origen}/libro/dram/#lam-celda-dram`);
  const lamina = page.locator('.levantable');
  await expect(lamina).toHaveAttribute('data-viva', '');
  const nombres = lamina.locator('.hilo-de-paradas a[data-senala]');
  expect(await nombres.count()).toBeGreaterThan(3);
  let senaladas = 0;
  for (const nombre of await nombres.all()) {
    const pieza = (await nombre.getAttribute('data-senala')) ?? '';
    await nombre.click();
    const relato = lamina.locator(`.relato[data-pieza="${pieza}"]`);
    await expect(relato, pieza).toHaveAttribute('data-presente', '');
    await expect(relato, pieza).toBeVisible();
    expect((await relato.innerText()).length, pieza).toBeGreaterThan(60);
    await page.mouse.move(5, 5);
    // La que se ve en el papel se queda señalada en él. La estampa no se queda a medio levantar.
    const enElPapel = lamina.locator(`.estampa [data-pieza="${pieza}"]`).filter({ visible: true });
    if ((await enElPapel.count()) > 0) {
      senaladas += 1;
      await expect(enElPapel.first(), pieza).toHaveAttribute('data-encendida', '');
    }
    await expect(lamina, pieza).not.toHaveAttribute('data-despega');
    await expect(page.locator('.capa-de-lamina')).toHaveCount(0);
  }
  expect(senaladas).toBeGreaterThan(3);
  await page.keyboard.press('Escape');
  await expect(lamina.locator('.estampa [data-encendida]')).toHaveCount(0);
});

/** La tarjeta parece ocupada compilando hasta que se le dice otra cosa: la primera imagen tarda lo que se quiera. */
async function conLaTarjetaOcupada(page: Page): Promise<() => Promise<void>> {
  await cambiar(page, ['WebGL2RenderingContext', 'getExtension'], (pedir, cual) =>
    cual === 'KHR_parallel_shader_compile' ? {} : pedir(cual),
  );
  await cambiar(page, ['WebGL2RenderingContext', 'getProgramParameter'], (preguntar, programa, que) =>
    que === 0x91b1 ? document.documentElement.dataset['compilado'] !== undefined : preguntar(programa, que),
  );
  return () =>
    page.evaluate(() => {
      document.documentElement.dataset['compilado'] = '';
    });
}

test('mientras llega la primera imagen se ve qué se ha tocado, y tocarlo otra vez no lo levanta dos veces', async ({
  page,
}) => {
  test.slow();
  await conElProcesador(page);
  const acabar = await conLaTarjetaOcupada(page);
  await page.goto(`${servidor.origen}/libro/dram/#lam-celda-dram`);
  const lamina = page.locator('.levantable');
  await expect(lamina).toHaveAttribute('data-viva', '');
  const levantadas = await page.evaluateHandle(() => {
    let cuantas = 0;
    new MutationObserver((vistos) => {
      for (const { addedNodes } of vistos)
        for (const nodo of addedNodes)
          if (nodo instanceof Element && nodo.matches('.capa-de-lamina')) cuantas += 1;
    }).observe(document.body, { childList: true });
    return () => cuantas;
  });
  const nombre = lamina.locator('.vista a[data-senala]').filter({ visible: true }).first();
  const pieza = (await nombre.getAttribute('data-senala')) ?? '';
  const relato = lamina.locator(`.relato[data-pieza="${pieza}"]`);
  await nombre.dblclick();
  await expect(relato).toHaveAttribute('data-presente', '');
  // «Celda de DRAM» no está dibujada: lo están sus partes, y se encienden ellas.
  await expect(lamina.locator('.estampa [data-encendida]').filter({ visible: true })).not.toHaveCount(0);
  await expect(lamina).toHaveAttribute('data-despega', '');
  await expect(lamina).not.toHaveAttribute('data-en-el-aire');
  await expect(lamina.locator('.vista').filter({ visible: true })).toHaveCSS(
    'transform',
    'matrix(1, 0, 0, 1, 0, -14)',
  );
  await expect.poll(() => levantadas.evaluate((dar) => dar())).toBe(1);
  await nombre.click();
  await acabar();
  await expect(lamina).toHaveAttribute('data-en-el-aire', '', { timeout: 60_000 });
  await expect(lamina).not.toHaveAttribute('data-despega');
  await expect(relato).toHaveAttribute('data-presente', '');
  await expect(page.locator('.capa-de-lamina')).toHaveCount(1);
  await expect(page.locator('.capa-de-lamina .rotulo')).toHaveCSS('opacity', '1', { timeout: 60_000 });
  expect(await levantadas.evaluate((dar) => dar())).toBe(1);
  // El lienzo ha empezado a la altura de la estampa, y se queda en su sitio.
  const [marco, estampa] = await Promise.all(
    [page.locator('.capa-de-lamina'), lamina.locator('.plancha')].map((una) => una.boundingBox()),
  );
  expect(marco?.y).toBeCloseTo(estampa?.y ?? 0, 0);
});

test('lo que se toca se señala y se lee antes de abrir el motor, que puede parar la página', async ({
  page,
}) => {
  test.slow();
  await conElProcesador(page);
  // Pedir el lienzo es lo que tarda: se apunta si para entonces ya se había pintado la pieza señalada.
  await page.addInitScript(() => {
    // Sin ratos libres, el motor no se abre hasta que se toca algo.
    Object.defineProperty(window, 'requestIdleCallback', { value: () => 0 });
    new MutationObserver((_, observador) => {
      if (document.querySelector('.levantable [data-encendida]') === null) return;
      observador.disconnect();
      requestAnimationFrame(() => {
        setTimeout(() => {
          document.documentElement.dataset['pintada'] = '';
        });
      });
    }).observe(document, { subtree: true, attributes: true, attributeFilter: ['data-encendida'] });
  });
  await cambiar(page, ['HTMLCanvasElement', 'getContext'], (pedir, ...orden) => {
    const apuntado = document.documentElement.dataset;
    if (orden[0] === 'webgl2') apuntado['alAbrir'] ??= String(apuntado['pintada'] !== undefined);
    return pedir(...orden);
  });
  await page.goto(`${servidor.origen}/libro/dram/#lam-celda-dram`);
  const lamina = page.locator('.levantable');
  await expect(lamina).toHaveAttribute('data-viva', '');
  await lamina.locator('.vista a[data-senala]').filter({ visible: true }).first().click();
  await expect(lamina).toHaveAttribute('data-en-el-aire', '', { timeout: 60_000 });
  await expect(page.locator('html')).toHaveAttribute('data-al-abrir', 'true');
});

/** Apunta cuántas veces se pide un lienzo: abrir el motor empieza por ahí. */
async function contarMotores(page: Page): Promise<() => Promise<number>> {
  await conElProcesador(page);
  await cambiar(page, ['HTMLCanvasElement', 'getContext'], (pedir, ...orden) => {
    const apuntado = document.documentElement.dataset;
    if (orden[0] === 'webgl2') apuntado['motores'] = String(Number(apuntado['motores'] ?? 0) + 1);
    return pedir(...orden);
  });
  return () => page.evaluate(() => Number(document.documentElement.dataset['motores'] ?? 0));
}

/** Cuántas veces se ha pedido el código que atiende a una lámina. */
function contarCodigo(page: Page): () => number {
  let veces = 0;
  page.on('request', (peticion) => {
    if (/\/levantable\.[^/]+\.js$/u.test(peticion.url())) veces += 1;
  });
  return () => veces;
}

test('si se toca una palabra que lleva a una lámina lejana antes de que haya llegado su código, el toque espera', async ({
  page,
}) => {
  test.slow();
  await conElProcesador(page);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.route(/\/levantable\.[^/]+\.js$/u, async (ruta) => {
    await new Promise((listo) => setTimeout(listo, 1500));
    await ruta.continue();
  });
  await page.goto(`${servidor.origen}/libro/dram/`, { waitUntil: 'networkidle' });
  // Con la hoja en el aire hay copias de la página entera: la buena es la del libro.
  const lamina = page.locator('.hojas > .paginas > .levantable');
  await expect(lamina).not.toHaveAttribute('data-viva');
  await page.evaluate(() => {
    const palabra = Object.assign(document.createElement('a'), {
      textContent: 'el condensador',
      id: 'la-palabra',
    });
    palabra.href = '#lam-celda-dram';
    Object.assign(palabra.dataset, { senala: 'condensador', deLamina: 'lam-celda-dram' });
    document.querySelector('.paginas p')?.prepend(palabra);
  });
  await page.locator('#la-palabra').click();
  await expect(lamina).not.toHaveAttribute('data-viva');
  await expect(lamina).toHaveAttribute('data-contando', '', { timeout: 60_000 });
  await expect(lamina.locator('.relato[data-presente]')).toHaveAttribute('data-pieza', 'condensador');
});

test('el motor se abre solo cuando la lámina está en la página siguiente, y no antes', async ({ page }) => {
  test.slow();
  await page.setViewportSize({ width: 1280, height: 800 });
  const motores = await contarMotores(page);
  const codigo = contarCodigo(page);
  await page.goto(`${servidor.origen}/libro/dram/`, { waitUntil: 'networkidle' });
  const lamina = page.locator('.levantable');
  /** A cuántos pliegos está de los que se ven. */
  const lejos = (): Promise<number> =>
    lamina.evaluate((raiz) => {
      const paginas = raiz.closest('.paginas');
      if (paginas === null) return 0;
      const { left, width } = paginas.getBoundingClientRect();
      return Math.floor((raiz.getBoundingClientRect().left - left) / width);
    });
  expect(await lejos()).toBeGreaterThan(1);
  while ((await lejos()) > 1) {
    await page.waitForTimeout(400);
    expect(await motores()).toBe(0);
    expect(codigo()).toBe(0);
    await pasar(page, 'ArrowRight');
  }
  expect(await lejos()).toBe(1);
  await expect(lamina).toHaveAttribute('data-viva', '');
  expect(codigo()).toBe(1);
  await expect.poll(motores, { timeout: 30_000 }).toBeGreaterThan(0);
});

test('si quien lee pide gastar menos datos, el motor espera a que toque algo', async ({ page }) => {
  test.slow();
  const motores = await contarMotores(page);
  await page.addInitScript(() => {
    Object.defineProperty(Navigator.prototype, 'connection', {
      value: { saveData: true },
      configurable: true,
    });
  });
  await page.goto(`${servidor.origen}/libro/dram/#lam-celda-dram`);
  const lamina = page.locator('.levantable');
  await expect(lamina).toHaveAttribute('data-viva', '');
  await page.waitForTimeout(2000);
  expect(await motores()).toBe(0);
  await lamina.locator('a[data-senala]').filter({ visible: true }).first().click();
  await expect(lamina).toHaveAttribute('data-en-el-aire', '', { timeout: 60_000 });
  expect(await motores()).toBeGreaterThan(0);
});

test('si el navegador se queda con la tarjeta, se sigue leyendo sobre la estampa y se puede volver a levantar', async ({
  page,
}) => {
  test.slow();
  await conElProcesador(page);
  await page.goto(`${servidor.origen}/libro/dram/#lam-celda-dram`);
  const lamina = page.locator('.levantable');
  const nombre = lamina.locator('a[data-senala]').filter({ visible: true }).first();
  await nombre.click();
  await expect(lamina).toHaveAttribute('data-en-el-aire', '', { timeout: 60_000 });
  await page.evaluate(() => {
    const lienzo = document.querySelector<HTMLCanvasElement>('.capa-de-lamina canvas');
    lienzo?.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext();
  });
  await expect(page.locator('.capa-de-lamina')).toHaveCount(0);
  await expect(lamina).not.toHaveAttribute('data-en-el-aire');
  await expect(lamina).toHaveAttribute('data-contando', '');
  await expect(lamina.locator('.estampa [data-encendida]').first()).toBeAttached();
  await nombre.click();
  await expect(lamina).toHaveAttribute('data-en-el-aire', '', { timeout: 60_000 });
});

test('con el teclado, volver a pedir los ocho chips acerca uno, y otra vez los devuelve a su sitio', async ({
  page,
}) => {
  test.setTimeout(240_000);
  await conElProcesador(page);
  await page.goto(`${servidor.origen}/libro/coherencia/#lam-organizacion-de-la-dram`);
  const lamina = page.locator('.levantable');
  await expect(lamina).toHaveAttribute('data-viva', '');
  // Con el tabulador se llega a los nombres del hilo. Los del dibujo se tocan, y al levantarse se van.
  await lamina.locator('.hilo-de-paradas a[data-senala="chip"]').focus();
  await page.keyboard.press('Enter');
  await expect(lamina).toHaveAttribute('data-en-el-aire', '', { timeout: 60_000 });
  // Hasta que no han llegado, pedirlos otra vez es pedir lo mismo.
  await expect(page.locator('.capa-de-lamina .rotulo')).toHaveCSS('opacity', '1', { timeout: 60_000 });
  const dicho = lamina.locator('.dicho');
  const losOcho = await dicho.textContent();
  await page.keyboard.press('Enter');
  await expect(dicho).toHaveText(`${losOcho ?? ''}, de cerca`);
  await page.keyboard.press('Enter');
  await expect(dicho).toHaveText(losOcho ?? '');
});

/** Se cumple cuando el dibujo deja de moverse. Aquí lo pinta el procesador, y cada imagen suya tarda cientos de milisegundos. */
const quieto = (): Promise<void> =>
  new Promise((listo) => {
    let [seguidas, antes] = [0, performance.now()];
    const otra = (ahora: number): void => {
      seguidas = ahora - antes < 40 ? seguidas + 1 : 0;
      antes = ahora;
      if (seguidas < 20) requestAnimationFrame(otra);
      else listo();
    };
    requestAnimationFrame(otra);
  });

/**
 * Con el procesador cuatro veces más lento, y pintando con él: es el peor caso, porque la primera imagen del dibujo
 * compite con lo que se lee. Lo primero que cambia es «Contar», que se ve pulsado, y después el título, con la respuesta.
 */
test('desde Intro hasta el primer cambio pasan menos de 50 milisegundos, y la respuesta llega enseguida', async ({
  page,
}) => {
  test.setTimeout(240_000);
  await conElProcesador(page);
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto(`${servidor.origen}/libro/que-es-calcular/#lam-tres-caras-de-euclides`);
  const lamina = page.locator('.levantable');
  const caso = page.locator('[data-caso-de="la-cuenta"]');
  const huecoDe = (cual: 'a' | 'b') => caso.locator(`[data-entrada="${cual}"]`);
  await expect(lamina).toHaveAttribute('data-viva', '');
  await page.getByRole('button', { name: 'Prueba con otros números' }).click();
  await expect(lamina).toHaveAttribute('data-en-el-aire', '', { timeout: 60_000 });
  const cliente = await page.context().newCDPSession(page);
  await cliente.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const tardan: { readonly primero: number; readonly respuesta: number }[] = [];
  for (const [a, b] of [
    [6765, 4181],
    [4181, 6765],
    [9999, 1],
    [-6765, -4181],
    [1071, 462],
  ] as const) {
    await huecoDe('a').fill(String(a));
    await huecoDe('b').fill(String(b));
    // Nadie escribe otros dos números antes de que se vea la cuenta anterior.
    await expect(caso.locator('form')).not.toHaveAttribute('data-pulsado');
    // Al escribir se ha dejado de contar. Quien lee tarda en acabar más que el dibujo en llegar adonde iba.
    await page.evaluate(quieto);
    const cuenta = await page.evaluateHandle(() => {
      const [form, h3] = ['form', 'h3'].map((cual) =>
        document.querySelector(`[data-caso-de="la-cuenta"] ${cual}`),
      );
      if (form === null || form === undefined || h3 === null || h3 === undefined)
        throw new Error('No hay huecos');
      let pulsada = 0;
      addEventListener(
        'keydown',
        ({ timeStamp }) => {
          pulsada = timeStamp;
        },
        { capture: true, once: true },
      );
      const alCambiar = (donde: Element, que: MutationObserverInit): Promise<number> =>
        new Promise((listo) => {
          new MutationObserver((_vistos, observador) => {
            observador.disconnect();
            // Lo que se encarga desde un fotograma llega cuando ya se ha pintado. Con la mayor prisa, porque si no se queda
            // detrás de lo que el libro hace después, que es dibujar la lámina.
            requestAnimationFrame(() => {
              const pintado = (): void => {
                listo(performance.now() - pulsada);
              };
              void scheduler.postTask(pintado, { priority: 'user-blocking' });
            });
          }).observe(donde, que);
        });
      return {
        primero: alCambiar(form, { attributeFilter: ['data-pulsado'] }),
        respuesta: alCambiar(h3, { childList: true, subtree: true, characterData: true }),
      };
    });
    await huecoDe('b').press('Enter');
    tardan.push(
      await cuenta.evaluate(async ({ primero, respuesta }) => ({
        primero: await primero,
        respuesta: await respuesta,
      })),
    );
  }
  await cliente.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  const todas = tardan.map(({ primero, respuesta }) => `${primero.toFixed(0)} y ${respuesta.toFixed(0)}`);
  expect(enMedio(tardan.map(({ primero }) => primero)), todas.join(' · ')).toBeLessThan(50);
  expect(enMedio(tardan.map(({ respuesta }) => respuesta)), todas.join(' · ')).toBeLessThan(100);
});

/**
 * Apunta lo que el motor manda encender a la tarjeta, y cuánto apaga lo demás. Las piezas van en una tabla con una columna
 * para cada una, por el número que les ha puesto, y lo primero de la columna es cuánto está encendida.
 */
async function apuntarLoQueSeEnciende(page: Page): Promise<void> {
  await cambiar(page, ['WebGL2RenderingContext', 'texSubImage2D'], (subir, ...orden) => {
    const tabla = orden.at(-1);
    if (tabla instanceof Float32Array && orden[5] === 2) {
      const luces = Array.from({ length: tabla.length / 8 }, (_, pieza) => tabla[pieza * 4] ?? 0);
      document.documentElement.dataset['encendidas'] = luces
        .flatMap((luz, pieza) => (luz === 0 ? [] : [luz === 1 ? String(pieza) : `${String(pieza)}-a-medias`]))
        .join(' ');
    }
    return subir(...orden);
  });
  await cambiar(page, ['WebGL2RenderingContext', 'getUniformLocation'], (pedir, programa, nombre) => {
    const donde = pedir(programa, nombre);
    return nombre === 'u_foco' && donde instanceof WebGLUniformLocation
      ? Object.assign(donde, { apaga: true })
      : donde;
  });
  await cambiar(page, ['WebGL2RenderingContext', 'uniform1f'], (poner, donde, valor) => {
    if (donde instanceof WebGLUniformLocation && 'apaga' in donde)
      document.documentElement.dataset['apaga'] = String(valor);
    return poner(donde, valor);
  });
}

test('de una pieza que solo agrupa a otras se encienden todas ellas, al leerla y al señalarla', async ({
  page,
}) => {
  test.setTimeout(300_000);
  await conElProcesador(page);
  await apuntarLoQueSeEnciende(page);
  await page.goto(`${servidor.origen}/libro/nombres-dependientes/#lam-donde-busca-el-compilador`);
  const lamina = page.locator('.levantable');
  await expect(lamina).toHaveAttribute('data-viva', '');
  const enElHilo = (pieza: string): Locator => lamina.locator(`.hilo-de-paradas a[data-senala="${pieza}"]`);
  const alrededor = lamina.locator('.relato[data-presente] a[data-senala="fuera"]').first();
  const apartarse = (): Promise<void> => page.mouse.move(5, 5);
  const queHay = (): Promise<{ readonly encendidas: readonly string[]; readonly apaga: string }> =>
    page.evaluate(() => {
      const { encendidas = '', apaga = '' } = document.documentElement.dataset;
      return { encendidas: encendidas.split(' ').filter(Boolean), apaga };
    });

  // «La llamada» es la primera, y con ella se enseña la lámina entera.
  await enElHilo('llamada').click();
  await expect(lamina).toHaveAttribute('data-en-el-aire', '', { timeout: 60_000 });
  /** De quién es cada número: de la única que se enciende al señalarla. */
  const nombres = new Map<string, string>();
  const terrazas = ['fuera/bloque', 'fuera/clase', 'fuera/espacio', 'fuera/global'];
  for (const pieza of [...terrazas, 'llamada/nombre']) {
    await enElHilo(pieza).focus();
    const laNueva = async (): Promise<string | undefined> => {
      const [una, ...mas] = (await queHay()).encendidas;
      return mas.length > 0 || una === undefined || nombres.has(una) ? undefined : una;
    };
    await expect.poll(laNueva, { timeout: 30_000 }).toMatch(/^\d+$/u);
    nombres.set((await laNueva()) ?? '', pieza);
  }
  const seVen = (encendidas: readonly string[], apaga: '0' | '0.35'): Promise<void> =>
    expect
      .poll(
        async () => {
          const hay = await queHay();
          return {
            encendidas: hay.encendidas.map((una) => nombres.get(una) ?? una).toSorted(),
            apaga: hay.apaga,
          };
        },
        { timeout: 30_000 },
      )
      .toEqual({ encendidas, apaga });

  await alrededor.click();
  await apartarse();
  await seVen(terrazas, '0.35');

  // Mientras se lee otra, basta con señalarla. En la estampa, que sigue debajo, son las mismas.
  await enElHilo('llamada/nombre').click();
  await apartarse();
  await seVen(['llamada/nombre'], '0.35');
  await alrededor.hover();
  await seVen(terrazas, '0.35');
  const enLaEstampa = await lamina
    .locator('.estampa [data-encendida]')
    .evaluateAll((grupos) => [...new Set(grupos.map((grupo) => grupo.getAttribute('data-pieza')))].sort());
  expect(enLaEstampa).toEqual(terrazas);
  await apartarse();
  await seVen(['llamada/nombre'], '0.35');
  await alrededor.focus();
  await seVen(terrazas, '0.35');

  // Con la lámina entera delante no se enciende ninguna, ni se apaga nada.
  await enElHilo('llamada').click();
  await apartarse();
  await seVen([], '0');

  // Al volver al papel se va soltando todo por el camino, porque lo que hay debajo es la estampa. De ese viaje aquí se
  // pintan tres o cuatro imágenes: basta con que en la última no quede ninguna encendida del todo, ni lo demás apagado.
  await alrededor.click();
  await apartarse();
  await seVen(terrazas, '0.35');
  await page.keyboard.press('Escape');
  await expect(lamina).not.toHaveAttribute('data-en-el-aire', { timeout: 60_000 });
  const alPosarse = await queHay();
  expect(alPosarse.encendidas.filter((una) => !una.endsWith('-a-medias'))).toEqual([]);
  expect(Number(alPosarse.apaga)).toBeLessThan(0.35);
});
