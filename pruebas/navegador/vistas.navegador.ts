/**
 * El dibujo de cada mesa medido en Chrome, en todos los momentos de sus escenas: que toda pieza se vea y se
 * pueda tocar, que ningún rótulo pise a otro ni se corte, y que lo que cambia se note con los ojos. Lo que se
 * sabe sin medir ya lo ha mirado `pruebas/laboratorio/vistas.prueba.ts`.
 */
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { ARGUMENTOS_DE_CHROME, auditarCondicion } from '../../herramientas/auditoria/navegador/auditar.ts';
import { condiciones } from '../../herramientas/auditoria/nucleo/condiciones.ts';
import type { ClaseDeDefecto } from '../../herramientas/auditoria/nucleo/defectos.ts';
import type { IdMotor } from '../../src/domain/compartido/identificadores.ts';
import { abrirHojas, dibujadas } from '../laboratorio/hojas.ts';
import type { Hojas } from '../laboratorio/hojas.ts';
import {
  abrirComoPagina,
  dibujosFueraDePagina,
  momentosQueSeVenIguales,
  piezasQueNoSeVen,
} from '../laboratorio/medidas-de-hoja.ts';
import type { CajaDePagina } from '../laboratorio/medidas-de-hoja.ts';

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

test.use({ launchOptions: { args: [...ARGUMENTOS_DE_CHROME] } });
test.describe.configure({ timeout: 120_000 });

let hojas: Hojas | undefined;
test.beforeAll(async () => {
  test.setTimeout(120_000);
  hojas = await abrirHojas();
});
test.afterAll(async () => {
  await hojas?.cerrar();
});

async function dibujar(mesa: IdMotor): ReturnType<Hojas['dibujar']> {
  if (hojas === undefined) throw new Error('El servidor de las hojas no ha arrancado');
  return hojas.dibujar(mesa);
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
    const defectos = await page.evaluate(piezasQueNoSeVen);
    expect(defectos).toEqual(dice === null ? [] : [`paso 0: «otra» ${dice}`]);
  });
}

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
] as const) {
  test(`un dibujo ${que}`, async ({ page }) => {
    await page.setViewportSize({ width: 310, height: 480 });
    await page.setContent(enPagina(...dibujos));
    expect(await page.evaluate(dibujosFueraDePagina)).toEqual(dice);
  });
}

test('dos historias que se comparan pueden medir distinto', async ({ page }) => {
  const dibujos = enPagina('block-size: 100px', 'block-size: 120px');
  await page.setContent(dibujos.replace('data-historia="libre"', 'data-historia="la otra"'));
  expect(await page.evaluate(dibujosFueraDePagina)).toEqual([]);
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

/**
 * Los fallos que encuentra axe. Se le quita uno: que el texto de una pieza no esté en su nombre accesible. Pide que
 * se pueda decir en voz alta lo que pone en un botón, y lo que lleva escrito una pieza no es su nombre sino un dato
 * («copia 1»); el nombre completo («La copia del hilo 1: 1») lo pone el banco.
 */
async function fallosDeAccesibilidad(pagina: Page): Promise<readonly string[]> {
  const { violations } = await new AxeBuilder({ page: pagina }).include('main').analyze();
  return violations.flatMap(({ id, nodes }) =>
    nodes
      .filter(({ html }) => id !== 'label-content-name-mismatch' || !/^<[^>]* data-pieza=/u.test(html))
      .map(({ html }) => `${id}: ${html}`),
  );
}

/** La hoja no se mueve sola: solo salta al cargar la letra, que el libro pide por adelantado. */
const NO_ES_DEL_DIBUJO: readonly ClaseDeDefecto[] = ['salto'];
/** Lo impreso no se toca con el dedo. */
const NO_ES_DEL_PAPEL: readonly ClaseDeDefecto[] = ['blanco-pequeno', 'blancos-juntos'];

interface Aviso {
  /** La condición y la clase de defecto. */
  readonly donde: string;
  readonly mensaje: string;
}

/** De cada clase, cuatro: el mismo defecto sale en casi todos los momentos, con otra cifra. */
function sinRepetir(avisos: readonly Aviso[]): readonly string[] {
  const DE_CADA_CLASE = 4;
  const porClase = Map.groupBy(avisos, ({ donde }) => donde);
  return [...porClase].flatMap(([donde, suyos]) => {
    const distintos = [
      ...new Map(suyos.map(({ mensaje }) => [mensaje.replace(/\d+/gu, '#'), mensaje])).values(),
    ];
    const demas = distintos.length - DE_CADA_CLASE;
    return [...distintos.slice(0, DE_CADA_CLASE), ...(demas > 0 ? [`y otros ${demas}`] : [])].map(
      (mensaje) => `${donde} · ${mensaje}`,
    );
  });
}

for (const mesa of dibujadas) {
  test(`${mesa}: nada se pisa, se corta ni se sale`, async ({ browser }) => {
    const { origen, pagina } = await dibujar(mesa);
    const avisos: Aviso[] = [];
    for (const condicion of CONDICIONES) {
      const { defectos } = await auditarCondicion(browser, pagina, condicion, {
        origen,
        excepciones: [],
        maximoDeRecortes: 0,
      });
      for (const { clase, mensaje } of defectos) {
        if (NO_ES_DEL_DIBUJO.includes(clase)) continue;
        if (condicion.impresion && NO_ES_DEL_PAPEL.includes(clase)) continue;
        avisos.push({ donde: `${condicion.nombre} · ${clase}`, mensaje });
      }
    }
    expect(sinRepetir(avisos)).toEqual([]);
  });

  test(`${mesa}: toda pieza se ve, se puede tocar y se distingue si cambia`, async ({ page }) => {
    const { origen, pagina } = await dibujar(mesa);
    for (const caja of PAGINAS) {
      await abrirComoPagina(page, `${origen}${pagina}`, caja);
      expect(await page.evaluate(piezasQueNoSeVen), `a ${caja.ancho} px`).toEqual([]);
    }
    expect(await fallosDeAccesibilidad(page)).toEqual([]);
    expect(await momentosQueSeVenIguales(page)).toEqual([]);
  });

  test(`${mesa}: el dibujo cabe en su página y no cambia de alto`, async ({ page }) => {
    const { origen, pagina } = await dibujar(mesa);
    const defectos: string[] = [];
    for (const caja of PAGINAS) {
      await abrirComoPagina(page, `${origen}${pagina}`, caja);
      const suyos = await page.evaluate(dibujosFueraDePagina);
      defectos.push(...suyos.map((defecto) => `página de ${caja.ancho} × ${caja.alto} px · ${defecto}`));
    }
    expect(defectos).toEqual([]);
  });
}
