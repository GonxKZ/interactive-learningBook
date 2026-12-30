/**
 * La hoja que vuela en capítulos de verdad, con todo tocado: opciones elegidas, solapas abiertas, cosas escritas y listados
 * corridos hacia un lado. Cada copia se compara con su página por sus líneas y por sus píxeles, hacia delante y hacia atrás.
 * De usar y tirar.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { servirCarpeta } from '#herramientas/auditoria/navegador/servidor.ts';
import type { Servidor } from '#herramientas/auditoria/navegador/servidor.ts';
import { construir, SIN_BIBLIOTECA } from '../construccion/construir.ts';
import { conReloj, enLaPagina } from './hoja-de-verdad.ts';
import type { Copia } from './hoja-de-verdad.ts';

const RAIZ = new URL('../../', import.meta.url);
const RUTAS = [
  'v2/ambito-y-vida',
  'v1/enteros',
  'v7/bucle-del-juego',
  'v2/memoria-virtual',
  'v4/funciones',
  'v1/cache',
];
const VENTANAS = [
  { width: 1440, height: 900 },
  { width: 1366, height: 768 },
  { width: 390, height: 844 },
];

let servidor: Servidor;
test.beforeAll(async () => {
  test.setTimeout(900_000);
  const capitulos = Object.fromEntries(
    await Promise.all(
      RUTAS.map(async (ruta) => [
        `${ruta}.mdx`,
        await readFile(new URL(`contenido/${ruta}.mdx`, RAIZ), 'utf8'),
      ]),
    ),
  );
  const { bien, avisos } = await construir('de-verdad', capitulos, {
    ...SIN_BIBLIOTECA,
    ESTRATOS_BORRADOR: '1',
  });
  expect(bien, avisos).toBe(true);
  servidor = await servirCarpeta(fileURLToPath(new URL('.cache/construccion/de-verdad/dist/', RAIZ)));
});
test.afterAll(() => servidor.cerrar());

/** Qué trozos de dos fotos no se parecen, mirándolas de ocho en ocho píxeles. */
function comparar(): void {
  const leer = async (png: string): Promise<ImageData> => {
    const foto = await createImageBitmap(await (await fetch(`data:image/png;base64,${png}`)).blob());
    const lienzo = new OffscreenCanvas(foto.width, foto.height);
    const pincel = lienzo.getContext('2d')!;
    pincel.drawImage(foto, 0, 0);
    return pincel.getImageData(0, 0, foto.width, foto.height);
  };
  window.comparar = async (una, otra) => {
    const [a, b] = [await leer(una), await leer(otra)];
    const [w, h] = [Math.min(a.width, b.width), Math.min(a.height, b.height)];
    let cuantos = 0;
    const caja = [w, h, 0, 0];
    for (let y = 0; y + 8 <= h; y += 8)
      for (let x = 0; x + 8 <= w; x += 8) {
        const resta = [0, 0, 0];
        for (let v = 0; v < 8; v += 1)
          for (let u = 0; u < 8; u += 1)
            for (let c = 0; c < 3; c += 1)
              resta[c]! +=
                a.data[((y + v) * a.width + x + u) * 4 + c]! - b.data[((y + v) * b.width + x + u) * 4 + c]!;
        if (Math.max(...resta.map(Math.abs)) / 64 < 14) continue;
        cuantos += 1;
        caja[0] = Math.min(caja[0]!, x);
        caja[1] = Math.min(caja[1]!, y);
        caja[2] = Math.max(caja[2]!, x + 8);
        caja[3] = Math.max(caja[3]!, y + 8);
      }
    return { cuantos, caja };
  };
}

const foto = async (page: Page, { clip }: Copia): Promise<Buffer> => page.screenshot({ clip });

for (const ruta of RUTAS)
  for (const ventana of VENTANAS) {
    const nombre = ruta.split('/').at(-1) ?? ruta;
    test(`de verdad: ${nombre} a ${ventana.width}`, async ({ page, context }, info) => {
      test.setTimeout(1_200_000);
      await mkdir(info.outputDir, { recursive: true });
      await page.addInitScript(conReloj);
      await page.setViewportSize(ventana);
      await page.goto(`${servidor.origen}/libro/${nombre}/`);
      await page.evaluate(() => document.fonts.ready);
      await page.evaluate(enLaPagina);
      // Una pestaña en blanco para comparar las fotos sin tocar el libro.
      const banco = await context.newPage();
      await banco.evaluate(comparar);
      await page.bringToFront();
      const tocado = await page.evaluate(() => window.tocarTodo());
      const antes = await page.evaluate(() => window.comoEsta());
      const { hojas, pliegos } = await page.evaluate(() => window.aqui());
      console.log(`== ${nombre} ${ventana.width}: ${pliegos} pliegos de ${hojas}, ${JSON.stringify(tocado)}`);
      const sueltas = await page.evaluate(() =>
        [...document.querySelectorAll('.hojas > .paginas > :is(link, style, script)')].map(
          ({ localName }) => localName,
        ),
      );
      console.log(`   sueltos entre los bloques: ${sueltas.join(' ')}`);

      const posadas = new Map<number, Buffer>();
      const lineas: string[] = [];
      const pixeles: string[] = [];
      const animadas = new Set<string>();
      let miradas = 0;
      const pendientes: (readonly [Copia, Buffer, string])[] = [];
      const posar = async (deVuelta: boolean): Promise<void> => {
        const { clips } = await page.evaluate(() => window.aqui());
        for (const una of clips) {
          const suya = await foto(page, una);
          const primera = posadas.get(una.cual);
          if (primera === undefined) posadas.set(una.cual, suya);
          else if (deVuelta) pendientes.push([{ ...una, clase: 'posada al volver' }, suya, '']);
        }
        // Las que esperaban a que su página se viera posada.
        for (let i = pendientes.length - 1; i >= 0; i -= 1) {
          const pendiente = pendientes[i];
          const buena = pendiente === undefined ? undefined : posadas.get(pendiente[0].cual);
          if (pendiente === undefined || buena === undefined) continue;
          pendientes.splice(i, 1);
          const [copia, imagen, tecla] = pendiente;
          const { cuantos, caja } = await banco.evaluate(([a, b]) => window.comparar(a, b), [
            buena.toString('base64'),
            imagen.toString('base64'),
          ] as const);
          miradas += 1;
          if (cuantos <= 2) continue;
          pixeles.push(
            `pág. ${copia.cual} (${copia.clase} ${tecla}): ${cuantos} trozos distintos, en ${caja.join(' ')}`,
          );
          if (pixeles.length <= 40)
            console.log(`   PÍXELES ${nombre} ${ventana.width} ${pixeles.at(-1) ?? ''}`);
          if (pixeles.length > 14) continue;
          const archivo = `${info.outputDir}/p${String(copia.cual).padStart(3, '0')}-${copia.clase.replaceAll(' ', '-')}-${tecla}`;
          await writeFile(`${archivo}-pagina.png`, buena);
          await writeFile(`${archivo}-copia.png`, imagen);
        }
      };
      const pasarla = async (tecla: 'ArrowRight' | 'ArrowLeft'): Promise<void> => {
        const {
          copias,
          distintas,
          animadas: suyas,
        } = await page.evaluate((t) => window.levantarYMirar(t), tecla);
        for (const una of distintas) {
          lineas.push(una);
          if (lineas.length <= 60) console.log(`   LÍNEA ${nombre} ${ventana.width} ${una}`);
        }
        for (const una of suyas) animadas.add(una);
        for (const [i, una] of copias.entries()) {
          await page.evaluate((cual) => window.ensenar(cual), i);
          pendientes.push([una, await foto(page, una), tecla]);
        }
        await page.evaluate(() => window.dejarCaer());
      };

      await posar(false);
      for (let i = 1; i < pliegos; i += 1) {
        await pasarla('ArrowRight');
        await posar(false);
      }
      const alFinal = await page.evaluate(() => window.comoEsta());
      for (let i = 1; i < pliegos; i += 1) {
        await pasarla('ArrowLeft');
        await posar(true);
      }
      const alVolver = await page.evaluate(() => window.comoEsta());

      // — Varias seguidas y deprisa ————————————————————————————————————————————
      const golpes: string[] = [];
      for (const [teclas, cada] of [
        ['RRRRRR', 70],
        ['LLLR', 45],
        ['RRLRRL', 16],
        ['RRRR', 160],
        ['LLLL', 420],
      ] as const) {
        const { sale, llega, espero, queda, pasando } = await page.evaluate(
          async ([suyas, ms]) => {
            const { pagina: sale, hojas: suyasHojas } = window.aqui();
            for (const una of suyas) {
              document.dispatchEvent(
                new KeyboardEvent('keydown', {
                  key: una === 'R' ? 'ArrowRight' : 'ArrowLeft',
                  bubbles: true,
                }),
              );
              await new Promise((listo) => setTimeout(listo, ms));
            }
            const desde = Date.now();
            while (document.querySelector('.vuelo') !== null && Date.now() - desde < 6000)
              await new Promise((listo) => setTimeout(listo, 30));
            const suma = [...suyas].reduce((va, una) => va + (una === 'R' ? 1 : -1), 0);
            return {
              sale,
              llega: window.aqui().pagina,
              espero: sale + suma * suyasHojas,
              queda: document.querySelectorAll('.vuelo').length,
              pasando: document.querySelector('[data-libro]')?.hasAttribute('data-pasando') ?? true,
            };
          },
          [teclas, cada] as const,
        );
        if (llega !== espero || queda !== 0 || pasando)
          golpes.push(
            `${teclas} cada ${cada} ms desde ${sale}: llega a ${llega} y tenía que ser ${espero}; ${queda} en el aire, ${pasando}`,
          );
        await posar(true);
      }

      console.log(`== ${nombre} ${ventana.width}: ${miradas} fotos miradas, ${pendientes.length} sin mirar`);
      console.log(`   ${lineas.length} líneas y ${pixeles.length} fotos distintas`);
      for (const una of animadas) console.log(`   SE ANIMA ${una}`);
      for (const una of golpes) console.log(`   GOLPES ${una}`);
      const cambia = (otro: readonly string[]): readonly string[] =>
        antes.flatMap((uno, i) => (uno === otro[i] ? [] : [`${uno} → ${otro[i] ?? 'no está'}`]));
      for (const una of cambia(alFinal).slice(0, 20)) console.log(`   CAMBIA AL IR ${una}`);
      for (const una of cambia(alVolver).slice(0, 20)) console.log(`   CAMBIA AL VOLVER ${una}`);
      expect.soft(lineas).toEqual([]);
      expect.soft(pixeles).toEqual([]);
      expect.soft(golpes).toEqual([]);
      expect.soft(cambia(alVolver)).toEqual([]);
    });
  }
