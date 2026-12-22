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
import type { IdMotor } from '../../src/domain/compartido/identificadores.ts';
import { abrirHojas, dibujadas } from '../laboratorio/hojas.ts';
import type { Hojas } from '../laboratorio/hojas.ts';
import { momentosQueSeVenIguales, piezasQueNoSeVen } from '../laboratorio/medidas-de-hoja.ts';

/** El contraste se mide una vez con cada tema: es lo que más tarda, y no depende del ancho. */
const CON_CONTRASTE = ['320-claro', '768-oscuro'];
const CONDICIONES = condiciones({
  modo: 'completo',
  solo: [...CON_CONTRASTE, '1280-claro', '320-claro-texto-200', 'impresion-claro'],
}).map((condicion) => ({ ...condicion, contraste: CON_CONTRASTE.includes(condicion.nombre) }));
const ANCHOS = [320, 1280] as const;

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

for (const mesa of dibujadas) {
  test(`${mesa}: nada se pisa, se corta ni se sale`, async ({ browser }) => {
    const { origen, pagina } = await dibujar(mesa);
    const avisos: string[] = [];
    for (const condicion of CONDICIONES) {
      const { defectos } = await auditarCondicion(browser, pagina, condicion, {
        origen,
        excepciones: [],
        maximoDeRecortes: 0,
      });
      avisos.push(...defectos.map(({ clase, mensaje }) => `${condicion.nombre} · ${clase} · ${mensaje}`));
    }
    expect(avisos).toEqual([]);
  });

  test(`${mesa}: toda pieza se ve, se puede tocar y se distingue si cambia`, async ({ page }) => {
    const { origen, pagina } = await dibujar(mesa);
    for (const width of ANCHOS) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`${origen}${pagina}`);
      expect(await page.evaluate(piezasQueNoSeVen), `a ${width} px`).toEqual([]);
    }
    expect(await fallosDeAccesibilidad(page)).toEqual([]);
    expect(await momentosQueSeVenIguales(page)).toEqual([]);
  });
}
