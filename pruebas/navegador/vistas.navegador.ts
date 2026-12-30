/**
 * El dibujo de cada mesa medido en Chrome, en todos los momentos de sus escenas: que toda pieza se vea y se
 * pueda tocar, que ningún rótulo pise a otro ni se corte, y que lo que cambia se note con los ojos. Lo que se
 * sabe sin medir ya lo ha mirado `pruebas/laboratorio/cada-dibujo.ts`.
 */
import { expect, test } from '@playwright/test';
import type { Browser } from '@playwright/test';
import { ARGUMENTOS_DE_CHROME, auditarCondicion } from '../../herramientas/auditoria/navegador/auditar.ts';
import { condiciones } from '../../herramientas/auditoria/nucleo/condiciones.ts';
import type { ClaseDeDefecto } from '../../herramientas/auditoria/nucleo/defectos.ts';
import type { IdMotor } from '../../src/domain/compartido/identificadores.ts';
import { elegirRepresentativos } from '../../src/ui/laboratorio/revision/elegir.ts';
import { pesar } from '../../src/ui/laboratorio/revision/trozos.ts';
import { fallosDeAccesibilidad } from '../laboratorio/accesibilidad.ts';
import { alternados, repartirDibujos } from '../laboratorio/dibujos-que-se-miran.ts';
import { abrirElLibro, laminasQueNoCaben } from '../laboratorio/en-el-libro.ts';
import type { Ventana } from '../laboratorio/en-el-libro.ts';
import { abrirHojas, dibujadas } from '../laboratorio/hojas.ts';
import type { Hojas, Reparto } from '../laboratorio/hojas.ts';
import {
  abrirComoPagina,
  dibujosFueraDePagina,
  enCadaPagina,
  momentoDeCada,
  momentosQueSeVenIguales,
  pesoDeCadaMomento,
  piezasQueNoSeVen,
  sitiosDeCadaMomento,
} from '../laboratorio/medidas-de-hoja.ts';
import type { CajaDePagina, Mirado } from '../laboratorio/medidas-de-hoja.ts';

/** El contraste se mide una vez con cada tema: es lo que más tarda, y no depende del ancho. */
const CON_CONTRASTE = ['320-claro', '768-oscuro'];
const CONDICIONES = condiciones({
  modo: 'completo',
  solo: [...CON_CONTRASTE, '1280-claro', '320-claro-texto-200', 'impresion-claro'],
}).map((condicion) => ({ ...condicion, contraste: CON_CONTRASTE.includes(condicion.nombre) }));
/** Lo que deja una página del libro, sin márgenes: en una pantalla ancha y en un teléfono. */
const PAGINAS: readonly CajaDePagina[] = [
  { ancho: 516, alto: 670 },
  { ancho: 310, alto: 480 },
];

/** El libro abierto en dos teléfonos, en un portátil y con la letra al doble. */
const VENTANAS: readonly Ventana[] = [
  { ancho: 320, alto: 568, letra: 100 },
  { ancho: 390, alto: 844, letra: 100 },
  { ancho: 1366, alto: 768, letra: 100 },
  { ancho: 390, alto: 844, letra: 200 },
  // Un teléfono con las barras del navegador, uno tumbado y otro más pequeño, también tumbado y con las barras.
  { ancho: 390, alto: 664, letra: 200 },
  { ancho: 844, alto: 390, letra: 100 },
  { ancho: 667, alto: 320, letra: 100 },
];

test.use({ launchOptions: { args: [...ARGUMENTOS_DE_CHROME] } });
/**
 * Con la máquina ocupada, una mesa grande pasa de dos minutos. El plazo solo está para que algo colgado acabe:
 * agotarlo no dice nada de la vista.
 */
const PLAZO = 1_200_000;
test.describe.configure({ timeout: PLAZO });

/** Las hojas ya elegidas: las usan varias pruebas, y elegir obliga a dibujar la mesa entera. */
const yaElegidas = new Map<IdMotor, Awaited<ReturnType<Hojas['dibujar']>>>();
let hojas: Hojas | undefined;
test.beforeAll(async () => {
  test.setTimeout(PLAZO);
  hojas = await abrirHojas();
});
test.afterAll(async () => {
  // El mismo proceso puede volver a este archivo más tarde, con otro servidor: lo elegido llevaba la dirección de este.
  yaElegidas.clear();
  await hojas?.cerrar();
});

function abiertas(): Hojas {
  if (hojas === undefined) throw new Error('El servidor de las hojas no ha arrancado');
  return hojas;
}

/** Junta lo de todas las páginas de una mesa. Si alguna se queda sin mirar, falla: lo que no se mira parece que está bien. */
function deTodos({ momentos, paginas }: Reparto, vistos: readonly Mirado[]): readonly string[] {
  const mirados = vistos.reduce((suma, uno) => suma + uno.momentos, 0);
  test
    .info()
    .annotations.push({ type: 'momentos mirados', description: `${mirados}, en ${paginas.length} páginas` });
  expect(mirados, `momentos mirados, en ${paginas.length} páginas`).toBe(momentos);
  return vistos.flatMap(({ defectos }) => defectos);
}

/** Momentos en los que se mira lo que más tarda. Con más, serían demasiados minutos para tantas mesas. */
const CON_CUIDADO = 16;

/** Un teléfono, donde es más fácil que algo no quepa. */
const EN_TELEFONO: CajaDePagina = { ancho: 310, alto: 480 };

/** La hoja con los momentos en los que es más fácil que algo falle, elegidos después de verlos todos colocados. */
async function dibujarAlgunos(browser: Browser, mesa: IdMotor): ReturnType<Hojas['dibujar']> {
  const ya = yaElegidas.get(mesa);
  if (ya !== undefined) return ya;
  const reparto = await abiertas().repartir(mesa);
  const contexto = await browser.newContext();
  const colocados = await enCadaPagina(contexto, reparto, EN_TELEFONO, async (pagina) => {
    const pantalla = await pagina.evaluate(sitiosDeCadaMomento);
    await pagina.emulateMedia({ media: 'print' });
    const papel = await pagina.evaluate(sitiosDeCadaMomento);
    await pagina.emulateMedia({ media: null });
    return { pantalla, papel };
  });
  await contexto.close();

  // Lo raro que es algo se cuenta entre todos los momentos, y no solo entre los de su página.
  const enPapel = pesar(colocados.map(({ papel }) => papel));
  const momentos = pesar(colocados.map(({ pantalla }) => pantalla)).map((peso, lugar) => ({
    ...peso,
    lugar,
    papel: enPapel[lugar]?.rareza ?? 0,
  }));
  const elegidos = elegirRepresentativos(
    momentos,
    CON_CUIDADO,
    ({ texto }) => texto,
    ({ rareza }) => rareza,
    ({ papel }) => papel,
  );
  const hoja = await abiertas().dibujar(mesa, new Set(elegidos.map(({ lugar }) => lugar)));
  yaElegidas.set(mesa, hoja);
  return hoja;
}

const COLOCADO = 'position: absolute; inline-size: 40px; block-size: 20px;';

/** Un dibujo de 200 × 60 px con una pieza que está bien y otra colocada a propósito. */
const conOtraPieza = (otra: string): string => `
  <style>* { margin: 0 } [data-momento] { position: relative; inline-size: 200px; block-size: 60px }</style>
  <div data-momento="paso 0"><p data-pieza="buena" style="${COLOCADO}">una</p>${otra}</div>`;

for (const [que, otra, dice] of [
  [
    'transparente',
    `<p data-pieza="otra" style="${COLOCADO} left: 80px; opacity: 0">dos</p>`,
    'está escondida',
  ],
  ['sin tamaño', '<p data-pieza="otra" style="position: absolute; left: 80px"></p>', 'no ocupa sitio'],
  [
    'debajo de otra cosa',
    `<p data-pieza="otra" style="${COLOCADO} left: 80px">dos</p><i style="${COLOCADO} left: 80px; background: red"></i>`,
    'está tapada entera o no responde al dedo',
  ],
  ['fuera del dibujo', `<p data-pieza="otra" style="${COLOCADO} left: 190px">dos</p>`, 'se sale del dibujo'],
  ['entera a la vista', `<p data-pieza="otra" style="${COLOCADO} left: 80px">dos</p>`, null],
  [
    'cubierta por sus partes',
    `<p data-pieza="otra" style="${COLOCADO} left: 80px"><b data-pieza="otra/parte" style="display: block; block-size: 100%"></b></p>`,
    null,
  ],
  [
    'más ancha, dentro de algo que se desplaza',
    '<div style="overflow-x: auto; padding-block-start: 24px"><p data-pieza="otra" style="inline-size: 400px">dos</p></div>',
    null,
  ],
] as const) {
  test(`una pieza ${que}: ${dice ?? 'sin defectos'}`, async ({ page }) => {
    await page.setContent(conOtraPieza(otra));
    expect(await page.evaluate(piezasQueNoSeVen)).toEqual({
      momentos: 1,
      defectos: dice === null ? [] : [`paso 0: «otra» ${dice}`],
    });
  });
}

test('una pieza escondida en la última página de una mesa se encuentra, y ninguna se queda sin mirar', async ({
  context,
}) => {
  const buena = `<p data-pieza="otra" style="${COLOCADO} left: 80px">dos</p>`;
  const paginas = new Map([
    ['/1/', buena],
    ['/2/', buena],
    ['/3/', buena.replace('left', 'visibility: hidden; left')],
  ]);
  await context.route('http://una.mesa/**', (ruta) =>
    ruta.fulfill({
      contentType: 'text/html',
      body: conOtraPieza(paginas.get(new URL(ruta.request().url()).pathname) ?? ''),
    }),
  );
  const reparto: Reparto = { origen: 'http://una.mesa', momentos: 3, paginas: [...paginas.keys()] };
  const mirar = (de: Reparto): Promise<readonly Mirado[]> =>
    enCadaPagina(context, de, EN_TELEFONO, (pagina) => pagina.evaluate(piezasQueNoSeVen));
  expect(deTodos(reparto, await mirar(reparto))).toEqual(['paso 0: «otra» está escondida']);
  const sinLaUltima = await mirar({ ...reparto, paginas: reparto.paginas.slice(0, -1) });
  expect(() => deTodos(reparto, sinLaUltima)).toThrow('momentos mirados, en 3 páginas');
});

const enPagina = (...altos: readonly string[]): string =>
  `<style>* { margin: 0 } .mide-el-alto { position: absolute; block-size: 200px }</style>${altos
    .map(
      (estilo, paso) => `<div class="banco__hoja"><span class="mide-el-alto"></span>
        <div data-momento="paso ${paso}" data-historia="libre"><p style="${estilo}">dibujo</p></div></div>`,
    )
    .join('')}`;

for (const [que, dibujos, dice] of [
  ['que cabe y no cambia de alto', ['block-size: 200px', 'block-size: 200px'], []],
  [
    'más alto que la página',
    ['block-size: 260px', 'block-size: 260px'],
    ['paso 0: mide 260 px de alto y en la página caben 200 px'],
  ],
  [
    'que se desborda por abajo',
    ['block-size: 100px; margin-block-end: -80px; position: relative; inset-block-start: 180px'],
    ['paso 0: mide 280 px de alto y en la página caben 200 px'],
  ],
  [
    'más ancho que la página',
    ['inline-size: 400px; block-size: 20px'],
    ['paso 0: mide 400 px de ancho y en la página caben 310 px'],
  ],
  [
    'que crece en un paso',
    ['block-size: 100px', 'block-size: 120px'],
    ['paso 1: mide 120 px de alto, y paso 0, 100 px'],
  ],
  [
    'que crece un píxel justo',
    ['block-size: 100px', 'block-size: 101px'],
    ['paso 1: mide 101 px de alto, y paso 0, 100 px'],
  ],
] as const) {
  test(`un dibujo ${que}`, async ({ page }) => {
    await page.setViewportSize({ width: 310, height: 480 });
    await page.setContent(enPagina(...dibujos));
    expect(await page.evaluate(dibujosFueraDePagina)).toMatchObject({ defectos: dice });
  });
}

for (const [que, piezas, dice] of [
  [
    'la pieza que ha crecido',
    [
      '<p data-pieza="una" style="block-size: 40px"></p><p data-pieza="otra" style="block-size: 40px"></p>',
      '<p data-pieza="una" style="block-size: 42px"></p><p data-pieza="otra" style="block-size: 40px"></p>',
    ],
    ['paso 1: mide 82 px de alto, y paso 0, 80 px. «una» mide 42 px, y en otro momento 40 px'],
  ],
  [
    'la que llega más lejos, si ninguna ha crecido',
    [
      '<p data-pieza="una" style="block-size: 40px"></p><p data-pieza="otra" style="block-size: 40px"></p>',
      '<p data-pieza="una" style="block-size: 40px"></p><p data-pieza="otra" style="block-size: 40px; padding-block-start: 9px; box-sizing: border-box; margin-block-start: 9px"></p>',
    ],
    ['paso 1: mide 89 px de alto, y paso 0, 80 px. La pieza que llega más lejos es «otra»'],
  ],
] as const) {
  test(`un dibujo que cambia de alto dice ${que}`, async ({ page }) => {
    const momento = (dentro: string, paso: number) =>
      `<div class="banco__hoja"><i class="mide-el-alto"></i><div data-momento="paso ${paso}" data-historia="libre">${dentro}</div></div>`;
    await page.setContent(
      `<style>* { margin: 0 } .mide-el-alto { position: absolute; block-size: 200px }</style>${piezas.map(momento).join('')}`,
    );
    expect(await page.evaluate(dibujosFueraDePagina)).toMatchObject({ defectos: dice });
  });
}

test('el momento en el que algo está donde nunca pesa más, y cada defecto se sitúa en el suyo', async ({
  page,
}) => {
  const momento = (_: unknown, paso: number) =>
    `<section><div data-momento="paso ${paso}"><p data-pieza="una">${paso % 10}</p>
      <button type="button" style="inline-size: ${paso === 7 ? 43 : 60}px">Avanza</button></div></section>`;
  await page.setContent(Array.from({ length: 40 }, momento).join(''));
  const pesos = pesar([await page.evaluate(sitiosDeCadaMomento)]);
  expect(await page.evaluate(pesoDeCadaMomento)).toEqual(pesos);
  const rarezas = pesos.map(({ rareza }) => rareza);
  expect(rarezas.indexOf(Math.max(...rarezas))).toBe(7);
  expect(await page.evaluate(momentoDeCada, ['section:nth-of-type(8) button', '#no-existe'])).toEqual([
    'paso 7',
    null,
  ]);
});

test('dos historias que se comparan pueden medir distinto', async ({ page }) => {
  const dibujos = enPagina('block-size: 100px', 'block-size: 120px');
  await page.setContent(dibujos.replace('data-historia="libre"', 'data-historia="la otra"'));
  expect(await page.evaluate(dibujosFueraDePagina)).toMatchObject({ defectos: [] });
});

/** Un libro de páginas de 300 × 400 px. La lámina tiene un título, su papel con el dibujo y la tira, y un pie. */
const enUnLibro = (alto: number, estilo = ''): string => `<style>* { margin: 0 }
    .paginas { box-sizing: border-box; inline-size: 340px; block-size: 440px; padding: 20px; columns: 300px;
      column-gap: 40px; column-fill: auto; overflow: hidden; font: 11px / 20px monospace }
    .banco__hoja { break-inside: avoid; box-shadow: 0 0 0 1px } .banco__dibujo { block-size: ${alto}px }
    .molde { display: none } ${estilo}</style>
  <main class="paginas"><p>Antes.</p><figure class="banco-marco" data-escena="una"><p>Título</p>
    <div class="banco__hoja"><div class="banco__dibujo">a</div><div class="tira">tira</div></div>
    <div class="molde"><svg></svg></div><p>Pie</p></figure></main>`;

for (const [que, alto, estilo, dice] of [
  ['que cabe en la página siguiente', 370, '', []],
  [
    'más alto que la página',
    600,
    '',
    [
      'el dibujo mide 600 px de alto y en la página caben 400 px',
      'el dibujo y su tira están en páginas distintas',
    ],
  ],
  [
    'que se parte porque su papel no lo impide',
    370,
    '.banco__hoja { break-inside: auto }',
    ['el dibujo se parte entre dos páginas', 'el dibujo y su tira están en páginas distintas'],
  ],
  [
    'con la tira más abajo que la página',
    370,
    '.banco__hoja { block-size: 390px } .tira { translate: 0 15px }',
    ['la tira se sale 5 px por debajo de la página'],
  ],
  [
    'que deja una página en blanco',
    370,
    '.banco__hoja { padding-block-start: 400px }',
    ['hay papel en una página y lo que va encima, en otra', 'deja una página en blanco'],
  ],
  [
    'que se va a otra página sin su papel',
    370,
    `.banco__hoja { break-inside: auto } .banco__hoja::before { content: ''; display: block; block-size: 5px }
      .banco__dibujo { break-before: column }`,
    ['hay papel en una página y lo que va encima, en otra'],
  ],
  [
    'con sitio guardado para algo que ocupa una página',
    370,
    '.molde { display: block; block-size: 420px; visibility: hidden }',
    ['deja una página en blanco'],
  ],
  [
    'con dos renglones en el mismo sitio',
    20,
    '.tira { inline-size: 10px; line-height: 0; overflow-wrap: anywhere }',
    ['los renglones de «tira» se pisan'],
  ],
  [
    'más ancho que la página',
    20,
    '.banco__dibujo { inline-size: 330px }',
    ['algo se sale 30 px por la derecha'],
  ],
  [
    'con la letra pequeña',
    20,
    '.banco__dibujo { font-size: 9px }',
    ['la letra de «a» mide 9.0 px y tiene que medir 11'],
  ],
] as const) {
  test(`en el libro, un dibujo ${que}`, async ({ page }) => {
    await page.setContent(enUnLibro(alto, estilo));
    expect(await page.evaluate(laminasQueNoCaben)).toEqual(dice.map((defecto) => `escena «una»: ${defecto}`));
  });
}

test('en el libro, un dibujo y su tira solo van en páginas distintas si la ventana es baja', async ({
  page,
}) => {
  await page.setContent(
    enUnLibro(
      390,
      '.banco__hoja { break-inside: auto; box-shadow: none } .banco__dibujo { break-inside: avoid }',
    ),
  );
  expect(await page.evaluate(laminasQueNoCaben)).toEqual([
    'escena «una»: el dibujo y su tira están en páginas distintas',
  ]);
  await page.setViewportSize({ width: 800, height: 400 });
  expect(await page.evaluate(laminasQueNoCaben)).toEqual([]);
});

test('en el libro, el rótulo de una historia va en la página de su dibujo', async ({ page }) => {
  const historia = (alto: number): string =>
    `<div class="banco__historia"><p class="banco__rotulo">Una</p><div class="banco__dibujo" style="break-inside: avoid; block-size: ${alto}px">a</div></div>`;
  const conHistoria = (alto: number): string =>
    enUnLibro(0, '.banco__hoja { box-shadow: none }').replace(
      '<div class="banco__dibujo">a</div>',
      historia(alto),
    );
  await page.setContent(conHistoria(300));
  expect(await page.evaluate(laminasQueNoCaben)).toEqual([]);
  await page.setContent(conHistoria(390));
  expect(await page.evaluate(laminasQueNoCaben)).toContain(
    'escena «una»: un dibujo y su rótulo están en páginas distintas',
  );
});

for (const [que, dentro, dice] of [
  ['en otra cara de un hueco no se sale', '<p>uno</p><p style="break-before: column"><svg></svg></p>', []],
  [
    'en la cara que se ve, sí',
    '<svg style="inline-size: 330px"></svg>',
    ['escena «una»: algo se sale 30 px por la derecha'],
  ],
] as const) {
  test(`en el libro, lo que está ${que}`, async ({ page }) => {
    const caras = `<style>.hueco__caras { overflow: hidden; block-size: 20px; columns: 1; column-gap: 16px }
      .hueco__caras svg { inline-size: 20px; block-size: 15px }</style><div class="hueco__caras">${dentro}</div>`;
    await page.setContent(enUnLibro(20).replace('<p>Pie</p>', caras));
    expect(await page.evaluate(laminasQueNoCaben)).toEqual(dice);
  });
}

test('en el libro, dos renglones de código seguidos de un dibujo no se pisan', async ({ page }) => {
  const { origen, pagina } = await abiertas().ponerEnElLibro('ins-muestra');
  await abrirElLibro(page, `${origen}${pagina}`, { ancho: 320, alto: 568, letra: 100 });
  const entreLosDos = await page
    .locator('.banco__dibujo')
    .first()
    .evaluate((dibujo) => {
      const [uno, dos] = ['int a = 1;', 'int b = 2;'].map((escrito) => {
        const renglon = document.createElement('code');
        renglon.style.display = 'block';
        renglon.textContent = escrito;
        dibujo.append(renglon);
        return renglon;
      });
      const caja = (renglon: Element | undefined): DOMRect => {
        const letras = document.createRange();
        if (renglon !== undefined) letras.selectNodeContents(renglon);
        return letras.getBoundingClientRect();
      };
      return caja(dos).top - caja(uno).bottom;
    });
  expect(entreLosDos).toBeGreaterThanOrEqual(-0.5);
});

test('en el libro, una respuesta de más de una página se tapa con una solapa que cabe en ella', async ({
  page,
}) => {
  const { origen, pagina } = await abiertas().ponerEnElLibro('ins-muestra');
  await abrirElLibro(page, `${origen}${pagina}`, { ancho: 320, alto: 568, letra: 100 });
  const respuestas = await page
    .locator('.solapa :is(.apilado__moldes, .hueco__caras)')
    .evaluateAll((escritas) => {
      for (const escrita of escritas) escrita.textContent = 'Una respuesta larga. '.repeat(80);
      return escritas.length;
    });
  expect(respuestas).toBeGreaterThan(0);
  expect(await page.evaluate(laminasQueNoCaben)).toEqual([]);
});

test('dos momentos que solo se diferencian en un atributo se ven iguales', async ({ page }) => {
  const momento = (paso: number, fase: string) =>
    `<div data-momento="paso ${paso}"><p data-fase="${fase}">Hilo 1</p></div>`;
  const hoja = momento(0, 'antes') + momento(1, 'dentro');
  await page.setContent(hoja);
  expect(await momentosQueSeVenIguales(page)).toEqual([
    'paso 1 se ve igual que paso 0, y alguna pieza ha cambiado',
  ]);
  await page.setContent(`<style>[data-fase='dentro'] { font-weight: 700 }</style>${hoja}`);
  expect(await momentosQueSeVenIguales(page)).toEqual([]);
});

/** La hoja no se mueve sola: solo salta al cargar la letra, que el libro pide por adelantado. */
const NO_ES_DEL_DIBUJO: readonly ClaseDeDefecto[] = ['salto'];
/** Lo impreso no se toca con el dedo. */
const NO_ES_DEL_PAPEL: readonly ClaseDeDefecto[] = ['blanco-pequeno', 'blancos-juntos'];

/** En qué momentos está cada defecto. Solo se pregunta si hay alguno, porque hay que abrir la hoja otra vez. */
async function situar(
  browser: Browser,
  direccion: string,
  avisos: readonly AvisoSinSitio[],
): Promise<readonly Aviso[]> {
  if (avisos.length === 0) return [];
  const pagina = await browser.newPage();
  await pagina.goto(direccion);
  const situados: Aviso[] = [];
  for (const { donde, mensaje, selectores } of avisos) {
    const momentos = new Set(
      (await pagina.evaluate(momentoDeCada, selectores)).filter((uno) => uno !== null),
    );
    const lugar = momentos.size === 0 ? '' : `${[...momentos].join(' y ')}: `;
    situados.push({ donde, mensaje: `${lugar}${mensaje}` });
  }
  await pagina.close();
  return situados;
}

interface AvisoSinSitio extends Aviso {
  readonly selectores: readonly string[];
}

interface Aviso {
  /** La clase de defecto, o el ancho de la página. */
  readonly donde: string;
  readonly mensaje: string;
}

/** De cada clase, cuatro: el mismo defecto sale en casi todos los momentos, con otra cifra. */
function sinRepetir(avisos: readonly Aviso[]): readonly string[] {
  const DE_CADA_CLASE = 4;
  const porClase = Map.groupBy(avisos, ({ donde }) => donde);
  return [...porClase].flatMap(([donde, suyos]) => {
    const parecidos = Map.groupBy(suyos, ({ mensaje }) => mensaje.replace(/\d+/gu, '#'));
    const distintos = [...parecidos.values()].flatMap(([primero]) => primero?.mensaje ?? []);
    const demas = distintos.length - DE_CADA_CLASE;
    return [...distintos.slice(0, DE_CADA_CLASE), ...(demas > 0 ? [`y otros ${demas}`] : [])].map(
      (mensaje) => `${donde} · ${mensaje}`,
    );
  });
}

const { mirados, sinMirar, resumen } = repartirDibujos(dibujadas, process.env);
test(resumen, () => {
  expect(mirados.length + sinMirar.length).toBe(dibujadas.length);
});
for (const mesa of sinMirar) {
  test.skip(`${mesa}: esta vez no se mira`, () => undefined);
}

for (const mesa of alternados(mirados)) {
  // Una prueba por condición: en una mesa con muchas piezas, las cinco seguidas son varios minutos.
  for (const condicion of CONDICIONES) {
    test(`${mesa}: nada se pisa, se corta ni se sale (${condicion.nombre})`, async ({ browser }) => {
      const { origen, pagina } = await dibujarAlgunos(browser, mesa);
      const { defectos } = await auditarCondicion(browser, pagina, condicion, {
        origen,
        excepciones: [],
        maximoDeRecortes: 0,
      });
      const avisos = defectos
        .filter(({ clase }) => !NO_ES_DEL_DIBUJO.includes(clase))
        .filter(({ clase }) => !condicion.impresion || !NO_ES_DEL_PAPEL.includes(clase))
        .map(({ clase, mensaje, implicados }) => ({
          donde: clase,
          mensaje,
          selectores: implicados.map(({ selector }) => selector),
        }));
      expect(sinRepetir(await situar(browser, `${origen}${pagina}`, avisos))).toEqual([]);
    });
  }

  test(`${mesa}: toda pieza se ve, se puede tocar y se distingue si cambia`, async ({
    browser,
    context,
    page,
  }) => {
    const reparto = await abiertas().repartir(mesa);
    for (const caja of PAGINAS) {
      const vistos = await enCadaPagina(context, reparto, caja, (una) => una.evaluate(piezasQueNoSeVen));
      const noSeVen = deTodos(reparto, vistos);
      expect(sinRepetir(noSeVen.map((mensaje) => ({ donde: `a ${caja.ancho} px`, mensaje })))).toEqual([]);
    }
    const { origen, pagina } = await dibujarAlgunos(browser, mesa);
    await abrirComoPagina(page, `${origen}${pagina}`, EN_TELEFONO);
    expect(await fallosDeAccesibilidad(page)).toEqual([]);
    expect(await momentosQueSeVenIguales(page)).toEqual([]);
  });

  test(`${mesa}: el dibujo cabe en su página y no cambia de alto`, async ({ context }) => {
    // Se comparan los pasos de una historia entre ellos, y cada historia va entera en su página.
    const reparto = await abiertas().repartir(mesa);
    const defectos: string[] = [];
    for (const caja of PAGINAS) {
      const suyos = await enCadaPagina(context, reparto, caja, (una) => una.evaluate(dibujosFueraDePagina));
      defectos.push(
        ...deTodos(reparto, suyos).map((defecto) => `página de ${caja.ancho} × ${caja.alto} px · ${defecto}`),
      );
    }
    expect(defectos).toEqual([]);
  });

  test(`${mesa}: la lámina entera, con su tira, cabe en una página del libro`, async ({ page }) => {
    const { origen, pagina } = await abiertas().ponerEnElLibro(mesa);
    const defectos: string[] = [];
    for (const ventana of VENTANAS) {
      await abrirElLibro(page, `${origen}${pagina}`, ventana);
      const donde = `${ventana.ancho} × ${ventana.alto} px${ventana.letra === 100 ? '' : `, letra al ${ventana.letra} %`}`;
      defectos.push(...(await page.evaluate(laminasQueNoCaben)).map((defecto) => `${donde} · ${defecto}`));
    }
    expect(defectos).toEqual([]);
  });
}
