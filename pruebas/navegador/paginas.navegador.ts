/**
 * Tres capítulos del libro, página a página: lo que está cerrado va entero en una, abrirlo no mueve la hoja
 * que se lee, un título no se queda sin lo que titula y la dirección de cada página vuelve a ella. Otro lleva
 * las láminas que aún no tienen dibujo, cada una a una altura distinta de la hoja. Las que lo tienen ocupan su propio
 * pliego: eso se mira en `pliegos.navegador.ts`.
 */
import { existsSync, readdirSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { VOLUMENES } from '#dominio/compartido/identificadores.ts';
import { servirCarpeta } from '#herramientas/auditoria/navegador/servidor.ts';
import type { Servidor } from '#herramientas/auditoria/navegador/servidor.ts';
import { construir } from '../construccion/construir.ts';

const RAIZ = new URL('../../', import.meta.url);
const CAPITULOS = ['v1/dram', 'v2/ambito-y-vida', 'v2/memoria-virtual'] as const;
/** Uno de prueba, porque todos los del libro llevan alguna lámina. */
const SIN_LAMINA = 'v2/procesos';
/** El viaje de la portada, que también es un texto con sus páginas y no está en ningún volumen. */
const VIAJE = '/descenso/';
const direccionDe = (ruta: string): string => (ruta === VIAJE ? VIAJE : `/libro/${ruta.slice(3)}/`);
const CARPETA = fileURLToPath(new URL('contenido/laminas/', RAIZ));
/** Delante de cada una van tantas frases como le tocan por su sitio entre todas. */
const SIN_MONTAJE = readdirSync(CARPETA)
  .filter((id) => id.startsWith('lam-'))
  .map((id, cual) => ({ id, frases: 1 + ((cual * 5) % 9) }))
  .filter(({ id }) => !existsSync(`${CARPETA}${id}/montaje.ts`));
const PARRAFO = 'Un párrafo del capítulo, para que cada lámina empiece a una altura distinta de la hoja. ';
/** Soluciones que empiezan por algo más largo que media página. */
const LARGAS = [
  ['```txt', ...Array.from({ length: 20 }, (_, i) => `renglón ${i + 1} de un programa`), '```'].join('\n'),
  Array.from({ length: 4 }, (_, i) => `${i + 1}. ${PARRAFO.repeat(5)}`).join('\n'),
  PARRAFO.repeat(10),
  ['| Uno | Dos |', '|---|---|', ...Array.from({ length: 12 }, () => `| ${PARRAFO} | algo |`)].join('\n'),
];
/** Con ocho renglones de separación entre una altura y la siguiente, y sin repetir ninguna. */
const CON_SOLUCIONES = Array.from({ length: 16 }, (_, i) =>
  [
    PARRAFO.repeat(1 + ((i * 5) % 16)),
    `<Ejercicio id="uno-${i}" titulo="Uno largo" tipo="codigo">`,
    'Escríbelo.',
    '<Solucion>',
    LARGAS[i % LARGAS.length],
    'Y un renglón más.',
    '</Solucion>',
    '</Ejercicio>',
  ].join('\n\n'),
).join('\n\n');
const VENTANAS = [
  { width: 1366, height: 768, abrir: true },
  { width: 390, height: 844, abrir: true },
  { width: 1024, height: 768, abrir: false },
  { width: 844, height: 390, abrir: false },
] as const;

let servidor: Servidor;
test.beforeAll(async () => {
  test.setTimeout(600_000);
  const textos = await Promise.all(
    [...CAPITULOS, SIN_LAMINA].map(async (ruta) => {
      const carpeta = ruta === SIN_LAMINA ? 'pruebas/pagina' : 'contenido';
      return [`${ruta}.mdx`, await readFile(new URL(`${carpeta}/${ruta}.mdx`, RAIZ), 'utf8')] as const;
    }),
  );
  const conTodas = SIN_MONTAJE.map(
    ({ id, frases }) => `${PARRAFO.repeat(frases)}\n\n<Lamina id="${id}" />\n`,
  );
  const { bien, avisos } = await construir('paginas', {
    ...Object.fromEntries(textos),
    'v2/hilos.mdx': conTodas.join('\n'),
    'v2/planificacion.mdx': CON_SOLUCIONES,
  });
  expect(bien, avisos).toBe(true);
  servidor = await servirCarpeta(fileURLToPath(new URL('.cache/construccion/paginas/dist/', RAIZ)));
});
test.afterAll(() => servidor.cerrar());

interface Medida {
  /** La portadilla y lo cerrado, si ocupan más de una página. */
  readonly partidas: readonly string[];
  /** Los títulos que se quedan en una página con su tabla o su dibujo en la siguiente. */
  readonly solos: readonly string[];
  /** Los rótulos que cambian de sitio al abrir lo que nombran. */
  readonly movidas: readonly string[];
  /** Lo que lleva bloques dentro y va en una línea: su margen cuenta al partir la página, y al abrirlo, no. */
  readonly enLinea: readonly string[];
}

const medir = (page: Page, abrir: boolean): Promise<Medida> =>
  page.evaluate(async (abrir) => {
    const paginas = document.querySelector<HTMLElement>('.hojas > .paginas');
    const libro = document.querySelector('[data-libro]');
    if (paginas === null || libro === null) throw new Error('No hay libro');
    const ancho = paginas.clientWidth / Number(getComputedStyle(libro).getPropertyValue('--hojas'));
    const hojasDe = (cosa: Element): readonly number[] => {
      const origen = paginas.getBoundingClientRect().left - paginas.scrollLeft;
      const cajas = [...cosa.getClientRects()].filter(({ height }) => height > 1);
      return [...new Set(cajas.map(({ left, width }) => Math.floor((left + width / 2 - origen) / ancho)))];
    };
    const nombre = (cosa: Element): string =>
      `${cosa.textContent.trim().replace(/\s+/gu, ' ').slice(0, 40)} (${hojasDe(cosa).join(', ')})`;
    const quieta = (): Promise<unknown> =>
      new Promise((listo) => requestAnimationFrame(() => requestAnimationFrame(listo)));

    const enteras = [...paginas.querySelectorAll('.portadilla')];
    const cerradas = [...paginas.querySelectorAll('details:not([open])')].filter(
      (cosa) => hojasDe(cosa).length > 0,
    );
    const partidas = [...enteras, ...cerradas].filter((cosa) => hojasDe(cosa).length > 1).map(nombre);
    const solos = [
      ...paginas.querySelectorAll('.ed-comparativa-marco, .lamina__dibujo, .lamina__sin-dibujo'),
    ].flatMap((cosa) => {
      const suyo = '.ed-comparativa-titulo, .lamina__cabecera';
      const titulo = cosa.closest('.lamina, ed-comparativa')?.querySelector(suyo) ?? cosa;
      return hojasDe(titulo).at(-1) === hojasDe(cosa)[0] ? [] : [nombre(titulo)];
    });
    const forma = (cosa: Element): string => getComputedStyle(cosa).display;
    const enLinea = [...paginas.children]
      .filter((cosa) => forma(cosa) === 'inline')
      .filter(({ children }) => [...children].some((suyo) => !/^(?:none|inline)/u.test(forma(suyo))))
      .map(({ localName }) => localName);
    const movidas: string[] = [];
    for (const cosa of abrir ? cerradas : []) {
      const rotulo = cosa.querySelector('summary');
      if (rotulo === null) continue;
      const sitio = (): string =>
        `${String(hojasDe(rotulo)[0])}:${String(Math.round(rotulo.getBoundingClientRect().top))}`;
      const antes = sitio();
      cosa.toggleAttribute('open', true);
      await quieta();
      if (sitio() !== antes) movidas.push(`${nombre(cosa)}: de ${antes} a ${sitio()}`);
      cosa.toggleAttribute('open', false);
      await quieta();
    }
    return { partidas, solos, movidas, enLinea };
  }, abrir);

test('las portadas del índice y de cada volumen caben en su página', async ({ page }) => {
  test.setTimeout(180_000);
  // 1366 × 641 es lo que deja libre el navegador en un portátil corriente.
  for (const ventana of [
    ...VENTANAS,
    { width: 1366, height: 641 },
    { width: 1440, height: 900 },
    { width: 375, height: 667 },
  ]) {
    await page.setViewportSize(ventana);
    for (const ruta of ['/volumenes/', ...VOLUMENES.map((numero) => `/volumenes/${numero}/`)]) {
      await page.goto(servidor.origen + ruta);
      await page.evaluate(() => document.fonts.ready);
      const { partidas } = await medir(page, false);
      expect(partidas, `${ruta} a ${ventana.width} × ${ventana.height}`).toEqual([]);
    }
  }
});

test('el título de una lámina que aún no tiene dibujo va en la página de su texto', async ({ page }) => {
  test.setTimeout(180_000);
  for (const ventana of [
    ...VENTANAS,
    { width: 1440, height: 900 },
    { width: 1366, height: 641 },
    { width: 390, height: 664 },
  ]) {
    await page.setViewportSize(ventana);
    await page.goto(`${servidor.origen}/libro/hilos/`);
    await page.evaluate(() => document.fonts.ready);
    await expect(page.locator('.lamina')).toHaveCount(SIN_MONTAJE.length);
    // Con el teléfono tumbado, lo que hay se queda con la página entera y el título va en la de antes.
    if (ventana.height > 512)
      expect((await medir(page, false)).solos, `a ${ventana.width} × ${ventana.height}`).toEqual([]);
  }
});

test('una solución larga empieza donde caben su rótulo y cinco renglones, y al abrirla no se mueve', async ({
  page,
}) => {
  test.setTimeout(240_000);
  for (const { width, height } of VENTANAS) {
    await page.setViewportSize({ width, height });
    await page.goto(`${servidor.origen}/libro/planificacion/`);
    await page.evaluate(() => document.fonts.ready);
    await expect(page.locator('.ed-solapa[data-larga]')).toHaveCount(16);
    /** Lo que se queda en blanco delante de cada una que pasa a la página siguiente, si ya cabía. */
    const huecos = await page.evaluate(() => {
      const paginas = document.querySelector('.hojas > .paginas');
      if (paginas === null) throw new Error('No hay libro');
      const { lineHeight, paddingBottom } = getComputedStyle(paginas);
      const pie = paginas.getBoundingClientRect().bottom - parseFloat(paddingBottom);
      return [...document.querySelectorAll('.ed-solapa[data-larga]')].flatMap((solapa) => {
        const [suya] = solapa.getClientRects();
        const antes = [...(solapa.previousElementSibling?.getClientRects() ?? [])].at(-1);
        if (suya === undefined || antes === undefined) return ['no se ve'];
        const margen = parseFloat(getComputedStyle(solapa).marginTop);
        const pide = margen + 44 + 5 * parseFloat(lineHeight);
        return Math.abs(suya.left - antes.left) < 60 || pie - antes.bottom <= pide + 1
          ? []
          : [`sobran ${Math.round(pie - antes.bottom - pide)} px`];
      });
    });
    expect(huecos, `a ${width} × ${height}`).toEqual([]);
    expect(await medir(page, true), `a ${width} × ${height}`).toMatchObject({ partidas: [], movidas: [] });
  }
});

test('al cerrar una solución larga, lo que no cabe bajo el papel no se lee encima de lo siguiente', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto(`${servidor.origen}/libro/planificacion/#ejercicio-uno-0`);
  await page.evaluate(() => document.fonts.ready);
  const solapa = page.locator('.ed-solapa[data-larga]').first();
  await expect(solapa.locator('summary')).toBeInViewport();
  const asoman = await solapa.evaluate(async (suya) => {
    const esperar = (ms: number): Promise<unknown> => new Promise((listo) => setTimeout(listo, ms));
    const tramo = suya.querySelector('.ed-tramo');
    if (tramo === null) throw new Error('No tapa nada');
    suya.toggleAttribute('open', true);
    await esperar(800);
    suya.toggleAttribute('open', false);
    const debajo: string[] = [];
    // El papel tarda seis décimas en bajar, y mientras tanto el texto se sigue viendo.
    for (let vez = 0; vez < 12; vez += 1) {
      const { left, bottom } = tramo.getBoundingClientRect();
      for (const cuanto of [16, 50, 90]) {
        const cosa = document.elementFromPoint(left + 60, bottom + cuanto);
        if (cosa !== null && tramo.contains(cosa)) debajo.push(`${cosa.localName} a ${cuanto} px`);
      }
      await esperar(40);
    }
    return debajo;
  });
  expect(asoman).toEqual([]);
});

test('en la hoja que pasa, una solución abierta se lee desde el primer momento', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto(`${servidor.origen}/libro/planificacion/`);
  await page.evaluate(() => document.fonts.ready);
  const { mirados, transparentes } = await page.evaluate(async () => {
    const otroFotograma = (): Promise<number> => new Promise((listo) => requestAnimationFrame(listo));
    for (const solapa of document.querySelectorAll('.hojas > .paginas .ed-solapa'))
      solapa.toggleAttribute('open', true);
    await new Promise((listo) => setTimeout(listo, 1000));
    let mirados = 0;
    const transparentes: string[] = [];
    for (let hoja = 1; hoja <= 6; hoja += 1) {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
      while (document.querySelector('.vuelo .cara .paginas') === null) await otroFotograma();
      for (const tramo of document.querySelectorAll('.vuelo .ed-tramo:nth-child(n + 2)')) {
        mirados += 1;
        const { opacity } = getComputedStyle(tramo);
        if (opacity !== '1') transparentes.push(`en la hoja ${hoja}, un tramo a ${opacity}`);
      }
      while (document.querySelector('.vuelo') !== null) await otroFotograma();
    }
    return { mirados, transparentes };
  });
  expect(mirados, 'tramos que van en las hojas').toBeGreaterThan(0);
  expect(transparentes).toEqual([]);
});

test('en la página de una lámina, con el dedo, una línea dice qué une sin quitarle el sitio a una pieza', async ({
  browser,
}) => {
  test.slow();
  const contexto = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    reducedMotion: 'reduce',
  });
  const page = await contexto.newPage();
  await page.goto(`${servidor.origen}/laminas/lam-tres-puertas-al-nucleo/`);
  const puertas = page.locator('.lamina');
  await expect(puertas).toHaveAttribute('data-viva', '');
  const elegida = puertas.locator('.ficha[data-elegida]');
  await puertas.locator('svg .pieza[data-pieza="scause"]').dispatchEvent('click');
  await expect(elegida).toHaveAttribute('data-pieza', 'scause');
  /** Lo que se ve de la línea que va de una petición a `scause`: su mitad y su punta. */
  const linea = await puertas
    .locator('.vinculo[data-encendida][data-desde="peticion"] .vinculo__linea')
    .evaluate((una) => {
      const { x, y, width, height } = una.getBoundingClientRect();
      return { x: x + width / 2, mitad: y + height / 2, punta: y + height };
    });
  // Dentro de una pieza, aunque la punta de la línea esté a 6 px, no se toca la línea.
  const tocada = puertas.locator('.vinculo[data-tocada]');
  await page.touchscreen.tap(linea.x, linea.punta + 6);
  await page.evaluate(
    () => new Promise((listo) => requestAnimationFrame(() => requestAnimationFrame(listo))),
  );
  await expect(tocada).toHaveCount(0);
  await expect(elegida).toHaveAttribute('data-pieza', 'scause');
  // A 10 px de la línea, sobre el fondo, se toca la línea. Al lado hay otra: gana la más cercana.
  const masCerca = await puertas.locator('.vinculo[data-encendida] .vinculo__linea').evaluateAll(
    (lineas, dedo) =>
      lineas
        .map((una) => {
          const { x, width } = una.getBoundingClientRect();
          const suya = una.closest<SVGElement>('.vinculo')?.dataset['relacion'] ?? '';
          return { suya, lejos: Math.abs(x + width / 2 - dedo) };
        })
        .sort((a, b) => a.lejos - b.lejos)[0]?.suya,
    linea.x - 22,
  );
  await page.touchscreen.tap(linea.x - 22, linea.mitad);
  await expect(tocada).toHaveAttribute('data-relacion', masCerca ?? '');
  await expect(puertas.locator('.lamina__estado')).toContainText('entrega datos a');
  await contexto.close();
});

test('al pasar la hoja se cierra la ficha abierta, y el foco no devuelve el libro a ella', async ({
  page,
}) => {
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto(`${servidor.origen}/libro/dram/`);
  const lugar = page.locator('[data-aviso]');
  const palabra = page.locator('.paginas a.ed-t').first();
  await expect(async () => {
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('[data-libro]')).not.toHaveAttribute('data-pasando');
    await expect(palabra).toBeInViewport({ timeout: 100 });
  }).toPass();
  await palabra.click();
  const ficha = page.locator('[data-ed-panel]');
  await expect(ficha).toBeVisible();
  await palabra.focus();
  await page.keyboard.press('ArrowRight');
  // La hoja que pasa lleva su copia de la ficha.
  await expect(page.locator('.vuelo')).toHaveCount(0);
  await expect(ficha).toBeHidden();
  const despues = (await lugar.textContent()) ?? '';
  await page.keyboard.press('Escape');
  await expect(palabra).not.toBeInViewport();
  await expect(lugar).toHaveText(despues);
});

test('la dirección de algo que sigue en la página siguiente abre su pliego y no se mueve de él', async ({
  page,
}) => {
  // Abre veinte veces un capítulo con sus láminas.
  test.setTimeout(300_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const capitulo = `${servidor.origen}/libro/memoria-virtual/`;
  /** Por qué página está abierto el libro, contando desde la primera, y con fracción si se ha quedado a medias. */
  const abiertoPor = (): Promise<number> =>
    page.evaluate(async () => {
      for (let i = 0; i < 10; i += 1) await new Promise(requestAnimationFrame);
      const paginas = document.querySelector('.hojas > .paginas');
      const hojas = Number(
        getComputedStyle(document.querySelector('[data-libro]') ?? document.body).getPropertyValue('--hojas'),
      );
      return paginas === null ? NaN : (paginas.scrollLeft * hojas) / paginas.clientWidth + 1;
    });
  for (const [width, height, hojas] of [
    [1366, 768, 2],
    [390, 844, 1],
  ] as const) {
    await page.setViewportSize({ width, height });
    await page.goto(capitulo);
    await page.evaluate(() => document.fonts.ready);
    await abiertoPor();
    const largas = await page.evaluate((hojas) => {
      const paginas = document.querySelector('.hojas > .paginas');
      if (paginas === null) return [];
      const ancho = paginas.clientWidth / hojas;
      const origen = paginas.getBoundingClientRect().left - paginas.scrollLeft;
      return [...paginas.querySelectorAll('[id]')].flatMap((cosa) => {
        const cajas = [...cosa.getClientRects()].filter(({ height }) => height > 1);
        const suyas = cajas.map((caja) => Math.floor((caja.left - origen) / ancho) + 1);
        const [primera, ultima] = [Math.min(...suyas), Math.max(...suyas)];
        return ultima > primera && primera % hojas === 0 ? [{ id: cosa.id, abre: primera - hojas + 1 }] : [];
      });
    }, hojas);
    expect(largas.length, `a ${width} tiene que haber algo que siga en el pliego siguiente`).toBeGreaterThan(
      0,
    );
    for (const { id, abre } of largas.slice(0, 3)) {
      await page.goto('about:blank');
      await page.goto(`${capitulo}#${id}`);
      expect(await abiertoPor(), `${id} a ${width}, al abrir`).toBeCloseTo(abre, 1);
      await page.goto(`${capitulo}#final`);
      await page.goto(`${capitulo}#${id}`);
      expect(await abiertoPor(), `${id} a ${width}, al cambiar la dirección`).toBeCloseTo(abre, 1);
    }
  }
});

/** Pasa todas las hojas con la flecha y tres hacia atrás. Dice en cuál se para o cuál se mueve sola. */
const recorrer = (page: Page): Promise<{ readonly hojas: number; readonly fallos: readonly string[] }> =>
  page.evaluate(async () => {
    const paginas = document.querySelector('.hojas > .paginas');
    if (paginas === null) throw new Error('No hay libro');
    const quieta = async (): Promise<void> => {
      for (let i = 0; i < 4; i += 1) await new Promise(requestAnimationFrame);
    };
    const pulsar = async (key: string): Promise<number> => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
      const alMomento = paginas.scrollLeft;
      await quieta();
      if (Math.abs(paginas.scrollLeft - alMomento) > 1) fallos.push(`la hoja ${hojas} se mueve sola`);
      return paginas.scrollLeft;
    };
    const fallos: string[] = [];
    let hojas = 1;
    let antes = paginas.scrollLeft;
    while (antes < paginas.scrollWidth - paginas.clientWidth - 5 && fallos.length === 0) {
      const ahora = await pulsar('ArrowRight');
      hojas += 1;
      if (ahora <= antes) fallos.push(`no pasa a la hoja ${hojas}`);
      if (document.documentElement.scrollWidth > innerWidth) fallos.push(`algo se sale en la hoja ${hojas}`);
      antes = ahora;
    }
    for (let i = 0; i < 3 && fallos.length === 0; i += 1) {
      const ahora = await pulsar('ArrowLeft');
      if (ahora >= antes) fallos.push(`no vuelve desde la hoja ${hojas - i}`);
      antes = ahora;
    }
    return { hojas, fallos };
  });

test('las obras citadas siguen al texto, sin dejar una página a medias', async ({ page }) => {
  test.setTimeout(240_000);
  for (const { width, height } of VENTANAS) {
    await page.setViewportSize({ width, height });
    for (const ruta of CAPITULOS) {
      await page.goto(`${servidor.origen}/libro/${ruta.slice(3)}/`);
      await page.waitForSelector('[data-libro][data-abierto]');
      const sobra = await page.evaluate(() => {
        const lista = document.querySelector('.paginas > .ed-obras-citadas');
        const antes = lista?.previousElementSibling;
        const caja = lista?.closest('.paginas');
        const [empieza, acaba] = [lista?.getClientRects()[0], [...(antes?.getClientRects() ?? [])].at(-1)];
        if (!(caja instanceof HTMLElement) || empieza === undefined || acaba === undefined) return null;
        // En la misma columna, detrás. En la siguiente, solo si aquí no cabían ya el título y una obra.
        if (Math.abs(empieza.left - acaba.left) < 60) return 0;
        const fondo = caja.getBoundingClientRect().bottom - parseFloat(getComputedStyle(caja).paddingBottom);
        const titulo = parseFloat(getComputedStyle(caja).fontSize) * 12;
        return Math.max(0, Math.round(fondo - acaba.bottom - titulo));
      });
      expect(sobra, `${ruta} a ${width} × ${height}`).toBe(0);
    }
  }
  await page.emulateMedia({ media: 'print' });
  const salto = await page.evaluate(() => {
    const lista = document.querySelector('.paginas > .ed-obras-citadas');
    return lista === null ? null : getComputedStyle(lista).breakBefore;
  });
  expect(salto, 'al imprimir').toBe('auto');
});

for (const ruta of [...CAPITULOS, SIN_LAMINA, VIAJE]) {
  test(`${ruta}: se pasan todas sus hojas, y ninguna se queda clavada ni se mueve sola`, async ({ page }) => {
    test.setTimeout(180_000);
    const errores: string[] = [];
    page.on('pageerror', ({ message }) => errores.push(message));
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const ventana of [
      { width: 1366, height: 768 },
      { width: 1440, height: 900 },
      { width: 390, height: 844 },
    ]) {
      await page.setViewportSize(ventana);
      await page.goto(servidor.origen + direccionDe(ruta));
      await page.evaluate(() => document.fonts.ready);
      const { hojas, fallos } = await recorrer(page);
      expect(fallos, `a ${ventana.width} × ${ventana.height}`).toEqual([]);
      expect(hojas).toBeGreaterThan(3);
    }
    expect(errores).toEqual([]);
  });
}

for (const ruta of [...CAPITULOS, VIAJE]) {
  const direccion = direccionDe(ruta);

  test(`${ruta}: nada cerrado cae en dos páginas, y abrirlo no mueve la hoja`, async ({ page }) => {
    test.setTimeout(240_000);
    for (const ventana of VENTANAS) {
      await page.setViewportSize(ventana);
      await page.goto(servidor.origen + direccion);
      await page.evaluate(() => document.fonts.ready);
      expect(await medir(page, ventana.abrir), `a ${ventana.width} × ${ventana.height}`).toEqual({
        partidas: [],
        solos: [],
        movidas: [],
        enLinea: [],
      });
    }
  });

  test(`${ruta}: la dirección de cada página vuelve a ella`, async ({ page }) => {
    test.setTimeout(120_000);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(servidor.origen + direccion);
    await page.waitForFunction(() =>
      /de \d{2,}$/u.test(document.querySelector('[data-aviso]')?.textContent ?? ''),
    );
    const { ida, vuelta } = await page.evaluate(() => {
      const leer = () => document.querySelector('[data-aviso]')?.textContent ?? '';
      const total = Number(/\d+$/u.exec(leer())?.[0]);
      const ida: (readonly [direccion: string, pagina: string])[] = [];
      for (let i = 2; i < total; i += 1) {
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
        ida.push([location.hash, leer()]);
      }
      const vuelta = ida.map(([suya]) => {
        history.replaceState(null, '', location.pathname + suya);
        dispatchEvent(new PopStateEvent('popstate'));
        return [suya, leer()] as const;
      });
      return { ida, vuelta };
    });
    expect(ida.length).toBeGreaterThan(ruta === VIAJE ? 25 : 40);
    expect(vuelta).toEqual(ida);
  });
}
