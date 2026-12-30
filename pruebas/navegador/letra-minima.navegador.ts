/**
 * Un letrero demasiado pequeño para leerse no se enseña. Con la cámara quieta, está o no está; en marcha, se apaga. Sus
 * renglones salen todos o ninguno, y son los mismos que enseña la estampa. Al que le falta poco y tiene sitio se le agranda
 * la letra hasta que se lee, igual en los dos.
 */
import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import fc from 'fast-check';
import { abrirConModulos, conElProcesador } from './modulos.ts';

test.use({ launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] } });
test.describe.configure({ timeout: 120_000 });

interface Orden {
  readonly levanta: number;
  readonly enMarcha: boolean;
  readonly altura: number;
  /** Lo que se pide que mida como poco, en veces lo que mide esa letra. */
  readonly parte: number;
}
/** Un letrero de varios renglones en una ventana, visto desde algún sitio. */
interface EnVentana {
  readonly tamano: 'ancho' | 'estrecho';
  readonly anchura: number;
  /** Dónde va cada renglón: en qué columna y en qué fila. */
  readonly sitios: readonly (readonly [columna: number, fila: number])[];
  readonly grados: number;
  readonly altura: number;
  /** Lo que mide el renglón de en medio, en veces la letra más pequeña que se enseña. */
  readonly parte: number;
  /** Lo que puede crecer. */
  readonly tope: number;
}
/** Un texto en medio de su placa. Sin agrandar mediría `mide` píxeles. */
interface Uno {
  readonly anchura: number;
  readonly mide: number;
  readonly tope: number;
}
/** Lo que ocupa la tinta en la lámina, en píxeles, o `null` si no hay ninguna. */
type Tinta = readonly [x0: number, y0: number, x1: number, y1: number] | null;
/** Cuántos de sus renglones salen. */
type Salen = 'todos' | 'ninguno' | 'a medias';
declare global {
  interface Window {
    /** Lo que mide la letra, en píxeles de la página, y la tinta que deja, de 0 a 255. */
    escribir: (orden: Orden) => { readonly mide: number; readonly tinta: number };
    /** Lo que sale en el motor, en la estampa y según `altoDeLetra`, y lo que le falta o le sobra para salir. */
    renglones: (
      como: EnVentana,
    ) => Readonly<Record<'motor' | 'estampa' | 'cuenta', Salen>> & { readonly holgura: number };
    /** Lo que ocupa la tinta de un texto en el motor. Deja puesta la estampa, para mirar lo que ocupa en ella. */
    tintaDe: (uno: Uno) => Tinta;
  }
}

const paginaCon = (estilosDeLaEstampa: string): string => `
  <style>
    ${estilosDeLaEstampa}
    .en-papel { container: estampa / inline-size }
    :root { --papel: #f8f6f1; --tinta: #1c1f26; --acento: #1d9e60; --tono: 155; color-scheme: light;
      --letra-interfaz: sans-serif; --letra-codigo: monospace }
    body { margin: 0; background: var(--papel) }
    figure { margin: 0; width: 600px; height: 400px }
  </style>
  <figure id="lamina"></figure>
  <script type="module">
    import { abrirMotor } from '#ui/motor/motor.ts';
    import { tamanoDeLetra } from '#dominio/grabado/letra.ts';
    import { camaraDeEstampa } from '#dominio/grabado/geometria.ts';
    import { grabar } from '#dominio/grabado/grabar.ts';
    import { PAPELES } from '#dominio/libro/estampas.ts';
    import { altoDeLetra, enQueAnchuras, letraMinimaEn, letrerosDe } from '#dominio/libro/legible.ts';
    import { miradaDe } from '#dominio/libro/llamadas.ts';
    const motor = abrirMotor();
    const montaje = (texto, altura) => ({
      metros: 1e-3, pose: { mira: [0, 0, 0], distancia: 40, grados: 0, altura },
      solidos: [{ id: 'pieza', forma: 'caja', en: [0, -1, 0], mide: [12, 1, 8], material: 'papel',
        impresos: texto === '' ? [] : [{ texto, en: [0, 0], cuerpo: 2 }] }],
    });
    let escena = null;
    const puntos = (texto, { levanta, altura, enMarcha }, letraMinima) =>
      pintar(montaje(texto, altura), { levanta, enMarcha, letraMinima });
    const pintar = (cual, { levanta, enMarcha, letraMinima, tope = 1 }) => {
      escena?.retirar();
      escena = motor.montar(document.querySelector('#lamina'), cual, { crece: () => tope });
      escena.fijar({ levanta, materia: 0, sombra: 0, letraMinima });
      // Una millonésima de grado: la cámara se mueve, y la imagen es la misma.
      escena.ir({ gira: 1e-6 });
      escena.avanzar(0.2);
      if (!enMarcha) escena.avanzar(0.2);
      escena.pintar({ muestras: 1 });
      const { gl } = motor;
      const datos = new Uint8Array(gl.drawingBufferWidth * gl.drawingBufferHeight * 4);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.readPixels(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight, gl.RGBA, gl.UNSIGNED_BYTE, datos);
      return datos;
    };
    globalThis.escribir = ({ parte, ...como }) => {
      const nada = puntos('', como, 0);
      const [lejos, cerca] = [escena.enLienzo(0, [0, 0, -1]), escena.enLienzo(0, [0, 0, 1])];
      const mide = tamanoDeLetra(cerca.y - lejos.y);
      const escrito = puntos('███', como, mide * parte);
      return { mide, tinta: escrito.reduce((peor, x, i) => Math.max(peor, Math.abs(x - nada[i])), 0) };
    };
    globalThis.tintaDe = ({ anchura, mide, tope }) => {
      const papel = PAPELES.ancho;
      const alto = (anchura * papel.alto) / papel.ancho;
      const lamina = document.querySelector('#lamina');
      Object.assign(lamina.style, { width: anchura + 'px', height: alto + 'px' });
      const pose = { mira: [0, 0, 0], distancia: 50, grados: 20, altura: 50 };
      const con = (cuerpo, ...textos) => ({ metros: 1e-3, pose, solidos: [{ id: 'pieza', pieza: 'pieza', forma: 'caja',
        en: [0, -1, 0], mide: [30, 1, 20], material: 'papel', impresos: textos.map((texto) => ({ texto, en: [0, 0], cuerpo })) }] });
      const [deUnaUnidad] = letrerosDe(con(1, '███').solidos);
      const cuerpo = mide / altoDeLetra(deUnaUnidad, miradaDe(camaraDeEstampa(pose, anchura, alto)));
      const como = { levanta: 0, enMarcha: false, letraMinima: letraMinimaEn(anchura), tope };
      const nada = pintar(con(cuerpo), como);
      const escrito = pintar(con(cuerpo, '███'), como);
      const { drawingBufferWidth: w, drawingBufferHeight: h } = motor.gl;
      const lienzo = lamina.querySelector('canvas');
      const escala = w / lienzo.offsetWidth;
      const xs = [], ys = [];
      for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
        const i = (y * w + x) * 4;
        if (nada[i] - escrito[i] < 110) continue;
        // El motor cuenta los renglones de abajo arriba.
        xs.push(x / escala + lienzo.offsetLeft), ys.push((h - 1 - y) / escala + lienzo.offsetTop);
      }
      const { svg } = grabar(con(cuerpo, '███'), { ...papel, titulo: '', enQueAnchuras: enQueAnchuras(papel.ancho), topeDe: () => tope });
      escena.retirar();
      escena = null;
      lamina.innerHTML = '<div class="en-papel">' + svg + '</div>';
      const menor = (todos) => todos.reduce((a, b) => Math.min(a, b));
      const mayor = (todos) => todos.reduce((a, b) => Math.max(a, b));
      return xs.length === 0 ? null : [menor(xs), menor(ys), mayor(xs), mayor(ys)];
    };
    globalThis.renglones = ({ tamano, anchura, sitios, grados, altura, parte, tope }) => {
      const papel = PAPELES[tamano];
      const alto = (anchura * papel.alto) / papel.ancho;
      Object.assign(document.querySelector('#lamina').style, { width: anchura + 'px', height: alto + 'px' });
      const pose = { mira: [0, 0, 0], distancia: 50, grados, altura };
      const conCuerpo = (cuerpo) => ({
        metros: 1e-3, pose,
        solidos: [{ id: 'pieza', pieza: 'pieza', forma: 'caja', en: [0, -1, 0], mide: [30, 1, 30], material: 'papel',
          impresos: sitios.map(([columna, fila], i) => ({
            texto: '█'.repeat(2 + (i % 3)), en: [columna * cuerpo * 4, fila * cuerpo * 1.5], cuerpo })) }],
      });
      const mide = (letreros, ancho, alto) => {
        const mirada = miradaDe(camaraDeEstampa(pose, ancho, alto));
        return letreros.map((uno) => altoDeLetra(uno, mirada));
      };
      const letraMinima = letraMinimaEn(anchura);
      // Un renglón solo, en medio y de una unidad: con lo que mide se sabe qué cuerpo hace falta.
      const deEnMedio = { ...conCuerpo(1).solidos[0], impresos: [{ texto: '█', en: [0, 0], cuerpo: 1 }] };
      const elegido = conCuerpo((letraMinima * parte) / mide(letrerosDe([deEnMedio]), anchura, alto)[0]);
      const cuantos = (salen) =>
        salen.every(Boolean) ? 'todos' : salen.some(Boolean) ? 'a medias' : 'ninguno';

      const enMotor = (cual, letraMinima) => pintar(cual, { levanta: 0, enMarcha: false, letraMinima, tope });
      const nada = enMotor({ ...elegido, solidos: [{ ...elegido.solidos[0], impresos: [] }] }, 0);
      const tinta = (datos) => datos.reduce((total, x, i) => total + (Math.abs(x - nada[i]) > 40), 0);
      const [entera, suya] = [0, letraMinima].map((minima) => tinta(enMotor(elegido, minima)));

      const { svg } = grabar(elegido, { ...papel, titulo: 'Una prueba', enQueAnchuras: enQueAnchuras(papel.ancho), topeDe: () => tope });
      const enLaEstampa = [...svg.matchAll(/<text([^>]*)>/gu)].filter(
        ([, atributos]) => Number(/data-desde="([0-9]+)"/u.exec(atributos)?.[1] ?? 0) <= anchura);
      const altos = mide(letrerosDe(elegido.solidos), anchura, alto);
      return {
        motor: entera > 0 && suya === entera ? 'todos' : suya === 0 ? 'ninguno' : 'a medias',
        estampa: cuantos(sitios.map((_, i) => i < enLaEstampa.length)),
        cuenta: cuantos(altos.map((uno) => uno * tope >= letraMinima)),
        holgura: Math.min(...altos.map((uno) => Math.abs(uno * tope - letraMinima))),
      };
    };
    document.body.dataset.listo = String(motor !== null);
  </script>`;

test.beforeEach(async ({ page }) => {
  await conElProcesador(page);
  const estilos = await readFile(new URL('../../src/ui/libro/estampa.css', import.meta.url), 'utf8');
  await abrirConModulos(page, paginaCon(estilos));
  await expect(page.locator('body')).toHaveAttribute('data-listo', 'true');
});

// De frente y tumbada: cuenta lo que mide la letra tal como se ve.
for (const altura of [88, 30])
  test(`se enseña si mide lo que se pide, con la cámara a ${String(altura)} grados`, async ({ page }) => {
    const con = async (como: Pick<Orden, 'levanta' | 'enMarcha'>, parte: number): Promise<number> =>
      (await page.evaluate((orden) => window.escribir(orden), { ...como, altura, parte })).tinta;
    for (const levanta of [0, 1]) {
      const quieta = { levanta, enMarcha: false };
      const entera = await con(quieta, 0);
      expect(entera).toBeGreaterThan(150);
      expect(await con(quieta, 0.99)).toBe(entera);
      expect(await con(quieta, 1.01)).toBe(0);
      const enMarcha = { levanta, enMarcha: true };
      expect(await con(enMarcha, 0.99)).toBe(entera);
      const aMedias = await con(enMarcha, 1.03);
      expect(aMedias).toBeGreaterThan(entera * 0.2);
      expect(aMedias).toBeLessThan(entera * 0.8);
      expect(await con(enMarcha, 1.07)).toBe(0);
    }
  });

const entre = (min: number, max: number): fc.Arbitrary<number> => fc.double({ min, max, noNaN: true });
/** Una columna de renglones, o una tabla a la que le faltan casillas. */
const sitios: fc.Arbitrary<EnVentana['sitios']> = fc.oneof(
  fc
    .integer({ min: 2, max: 5 })
    .map((filas) => Array.from({ length: filas }, (_, i) => [0, i - (filas - 1) / 2] as const)),
  fc.uniqueArray(fc.tuple(fc.integer({ min: -1, max: 1 }), fc.integer({ min: -2, max: 2 })), {
    minLength: 2,
    maxLength: 9,
    selector: String,
  }),
);
const letrero = (tamano: EnVentana['tamano'], anchura: fc.Arbitrary<number>): fc.Arbitrary<EnVentana> =>
  fc
    .record({
      tamano: fc.constant(tamano),
      anchura,
      sitios,
      grados: entre(-40, 40),
      altura: entre(25, 80),
      parte: entre(0.93, 1.12),
      tope: fc.constantFrom(1, 1.08, 1.2),
    })
    // Al que puede crecer se le pone la letra más pequeña: así sigue estando cerca del límite.
    .map((como) => ({ ...como, parte: como.parte / como.tope }));

test('los renglones de un letrero salen todos o ninguno, los mismos en el motor y en la estampa', async ({
  page,
}) => {
  test.setTimeout(300_000);
  const salieron = new Set<Salen>();
  await fc.assert(
    fc.asyncProperty(
      fc.oneof(
        letrero('ancho', fc.integer({ min: 720, max: 1200 })),
        letrero('estrecho', fc.integer({ min: 240, max: 640 })),
      ),
      async (como) => {
        const { holgura, ...salen } = await page.evaluate((uno) => window.renglones(uno), como);
        // Justo en el límite, el motor lo pinta a medio apagar.
        fc.pre(holgura > 0.02);
        salieron.add(salen.motor);
        expect(salen).toEqual({ motor: salen.cuenta, estampa: salen.cuenta, cuenta: salen.cuenta });
        expect(salen.cuenta).not.toBe('a medias');
      },
    ),
    { numRuns: 24 },
  );
  expect([...salieron].toSorted()).toEqual(['ninguno', 'todos']);
});

// Los nombres de las filas a la izquierda y los de las columnas detrás. Donde se cruzarían no hay ninguno, y mirado desde
// la derecha es lo que queda más lejos: con «parte» entre 1,15 y 1,22, un texto puesto ahí no se leería, y los que hay, sí.
test('donde no hay texto no se mira: una ele sale en cuanto se lee su texto más pequeño', async ({
  page,
}) => {
  const ele: EnVentana['sitios'] = [
    [-1, 0],
    [-1, 2],
    [0, -2],
    [1, -2],
  ];
  const casos: readonly (readonly [parte: number, salen: Salen])[] = [
    [1.12, 'ninguno'],
    [1.16, 'todos'],
    [1.2, 'todos'],
  ];
  for (const [parte, salen] of casos) {
    const como: EnVentana = {
      tamano: 'ancho',
      anchura: 900,
      sitios: ele,
      grados: 40,
      altura: 35,
      parte,
      tope: 1,
    };
    const { motor, estampa, cuenta } = await page.evaluate((uno) => window.renglones(uno), como);
    expect({ parte, motor, estampa, cuenta }).toEqual({ parte, motor: salen, estampa: salen, cuenta: salen });
  }
});

/** Lo que ocupa la tinta de la estampa que ha quedado puesta, en una foto. */
async function tintaDeLaEstampa(page: Page): Promise<Tinta> {
  const lamina = page.locator('#lamina');
  const conTexto = (await lamina.screenshot()).toString('base64');
  const sinTexto = (await lamina.screenshot({ style: '.estampa text { visibility: hidden }' })).toString(
    'base64',
  );
  return page.evaluate(
    async (fotos) => {
      const [antes, ahora] = await Promise.all(
        fotos.map(async (base64) => {
          const imagen = await createImageBitmap(
            await (await fetch(`data:image/png;base64,${base64}`)).blob(),
          );
          const pincel = new OffscreenCanvas(imagen.width, imagen.height).getContext('2d');
          if (pincel === null) throw new Error('No se puede leer la foto');
          pincel.drawImage(imagen, 0, 0);
          return pincel.getImageData(0, 0, imagen.width, imagen.height);
        }),
      );
      if (antes === undefined || ahora === undefined) throw new Error('Faltan las fotos');
      const [xs, ys]: [number[], number[]] = [[], []];
      for (let i = 0; i < ahora.data.length; i += 4) {
        if ((antes.data[i] ?? 0) - (ahora.data[i] ?? 0) < 110) continue;
        xs.push((i / 4) % ahora.width);
        ys.push(Math.floor(i / 4 / ahora.width));
      }
      return xs.length === 0
        ? null
        : ([Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] as const);
    },
    [sinTexto, conTexto],
  );
}

test('al que le falta poco se le agranda la letra, y ocupa lo mismo en el motor que en la estampa', async ({
  page,
}) => {
  const ocupa = async (uno: Uno): Promise<readonly [motor: Tinta, estampa: Tinta]> => [
    await page.evaluate((cual) => window.tintaDe(cual), uno),
    await tintaDeLaEstampa(page),
  ];
  const ancho = (tinta: Tinta): number => (tinta === null ? 0 : tinta[2] - tinta[0] + 1);
  const anchura = 1000;
  const [deNueve] = await ocupa({ anchura, mide: 9, tope: 1 });
  expect(ancho(deNueve)).toBeGreaterThan(12);
  for (const [mide, tope] of [
    [8.6, 1.2],
    [8, 1.2],
    [7.6, 1.2],
  ] as const) {
    const [enElMotor, enLaEstampa] = await ocupa({ anchura, mide, tope });
    if (enElMotor === null || enLaEstampa === null) throw new Error(`Con ${String(mide)} no sale`);
    // Agrandada ocupa lo que una de 9 píxeles, en los dos sitios.
    expect(Math.abs(ancho(enElMotor) - ancho(deNueve)), `el motor, con ${String(mide)}`).toBeLessThan(1.6);
    for (const [i, borde] of enElMotor.entries())
      expect(
        Math.abs(borde - (enLaEstampa[i] ?? Infinity)),
        `borde ${String(i)}, ${String(mide)}`,
      ).toBeLessThan(1.6);
  }
  // La que ya se lee se queda como está, y a la que no le basta con lo que puede crecer no se la enseña a medias.
  const [grande, grandeEnEstampa] = await ocupa({ anchura, mide: 12, tope: 1.2 });
  expect(ancho(grande) / ancho(deNueve)).toBeCloseTo(12 / 9, 0);
  expect(Math.abs(ancho(grande) - ancho(grandeEnEstampa))).toBeLessThan(1.6);
  expect(await ocupa({ anchura, mide: 8, tope: 1.08 })).toEqual([null, null]);
});
