/**
 * Los sombreadores, los colores y la letra del motor, en un Chrome de verdad. Los sombreadores solo se compilan aquí: una
 * errata en uno no la ve TypeScript. Compila el procesador, así que da lo mismo la tarjeta que haya.
 */
import { expect, test } from '@playwright/test';
import type { Solido } from '#dominio/montaje/montaje.ts';
import type { Ambiente } from '#ui/motor/ambiente.ts';
import type { Letras } from '#ui/motor/letras.ts';
import type { NivelVivo } from '#ui/motor/nivel.ts';
import type { Aparte, Programas } from '#ui/motor/programas.ts';
import { abrirConModulos } from './modulos.ts';

declare global {
  interface Window {
    tarjeta: WebGL2RenderingContext;
    programas: Programas;
    NOMBRES: readonly string[];
    crearAmbiente: (donde: Element) => Ambiente;
    alCambiarDeTema: (hacer: () => void, mientras: AbortSignal) => void;
    letras: Letras;
    nivelEscrito: (solidos: readonly Solido[]) => NivelVivo;
    chip: (texto: string) => Solido;
  }
}

test.use({ launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] } });
test.describe.configure({ timeout: 120_000 });

const PAGINA = `
  <style>
    :root { --papel: #f8f6f1; --tinta: #1c1f26; --acento: #1d9e60; --tono: 155; color-scheme: light }
    :root[data-tema='oscuro'] { --papel: #16181d; --tinta: #e9e6dd; color-scheme: dark }
  </style>
  <script type="module">
    import { alCambiarDeTema, crearAmbiente } from '#ui/motor/ambiente.ts';
    import { Letras } from '#ui/motor/letras.ts';
    import { MALLAS } from '#ui/motor/mallas.ts';
    import { NivelVivo, subirMalla } from '#ui/motor/nivel.ts';
    import { NOMBRES, Programas } from '#ui/motor/programas.ts';
    const gl = document.createElement('canvas').getContext('webgl2');
    const mallas = new Map([...MALLAS].map(([nombre, crear]) => [nombre, subirMalla(gl, crear())]));
    const taller = { gl, mallas, siguiente: 0, piezaDe: () => 0, numerar: () => {} };
    Object.assign(globalThis, {
      tarjeta: gl, crearAmbiente, alCambiarDeTema, letras: new Letras(gl), programas: new Programas(gl), NOMBRES,
      nivelEscrito: (solidos) => new NivelVivo(taller, { metros: 1, pose: { mira: [0, 0, 0], distancia: 10, grados: 0, altura: 0 }, solidos }),
      chip: (texto) => ({ id: texto, forma: 'caja', en: [0, 0, 0], mide: [9, 1, 9], material: 'resina', impresos: [{ texto, en: [0, 0], cuerpo: 1 }] }),
    });
    document.body.dataset.listo = 'true';
  </script>`;

test.beforeEach(async ({ page }) => {
  await abrirConModulos(page, PAGINA);
  await expect(page.locator('body')).toHaveAttribute('data-listo', 'true');
});

test('todos los programas compilan y se enlazan sin un aviso', async ({ page }) => {
  const visto = await page.evaluate(() => {
    const { tarjeta: gl, programas, NOMBRES } = window;
    return NOMBRES.map((nombre) => {
      const { programa, u } = programas.dar(nombre);
      // Preguntar por un nombre obliga a enlazar, y ahí falla si algo está mal escrito.
      u('u_cualquiera');
      return { nombre, dicho: gl.getProgramInfoLog(programa) ?? '', error: gl.getError() };
    });
  });
  expect(visto.length).toBeGreaterThan(12);
  for (const { nombre, dicho, error } of visto)
    expect([nombre, dicho.trim(), error]).toEqual([nombre, '', 0]);
});

test('se compilan de uno en uno, y los del corte y los de una retícula, solo si se piden', async ({
  page,
}) => {
  const visto = await page.evaluate(async () => {
    const { tarjeta: gl, programas } = window;
    const crear = gl.createProgram.bind(gl);
    let creados = 0;
    gl.createProgram = () => {
      creados += 1;
      return crear();
    };
    const compilar = async (tambien: readonly Aparte[]): Promise<number> => {
      let masDeUno = 0;
      for (let i = 0; i < 4000 && !programas.estan(tambien); i += 1) {
        const antes = creados;
        programas.avanzar(tambien);
        if (creados > antes + 1) masDeUno += 1;
        await new Promise((listo) => setTimeout(listo, 5));
      }
      return masDeUno;
    };
    const todo = ['corte', 'fondo'] as const;
    const visto: (number | boolean)[] = [];
    for (const tambien of [[], ['fondo'], todo] as const)
      visto.push(await compilar(tambien), creados, programas.estan(todo));
    return visto;
  });
  expect(visto).toEqual([0, 10, false, 0, 11, false, 0, 15, true]);
});

test('toma el papel y la tinta de la página, y los cambia con el tema mientras se le pide', async ({
  page,
}) => {
  const visto = await page.evaluate(async () => {
    const { crearAmbiente, alCambiarDeTema } = window;
    const raiz = document.documentElement;
    const enBytes = (color: readonly number[]): number[] => color.map((x) => Math.round(x * 255));
    const turno = (): Promise<void> => new Promise((listo) => setTimeout(listo, 0));
    const [claro, avisos, apagar] = [crearAmbiente(raiz), new Array<string>(), new AbortController()];
    alCambiarDeTema(() => avisos.push(raiz.dataset['tema'] ?? ''), apagar.signal);
    raiz.dataset['tema'] = 'oscuro';
    await turno();
    const oscuro = crearAmbiente(raiz);
    apagar.abort();
    raiz.dataset['tema'] = 'claro';
    await turno();
    return {
      avisos,
      papeles: [enBytes(claro.papel), enBytes(oscuro.papel)],
      tintas: [enBytes(claro.tinta), enBytes(oscuro.tinta)],
      cuales: [claro.oscuro, oscuro.oscuro],
      queda: raiz.querySelectorAll('span').length,
    };
  });
  expect(visto).toEqual({
    avisos: ['oscuro'],
    papeles: [
      [0xf8, 0xf6, 0xf1],
      [0x16, 0x18, 0x1d],
    ],
    tintas: [
      [0x1c, 0x1f, 0x26],
      [0xe9, 0xe6, 0xdd],
    ],
    cuales: [false, true],
    queda: 0,
  });
});

test('un texto se dibuja una vez, y cuando no caben más empieza la lámina con los que se ven', async ({
  page,
}) => {
  const visto = await page.evaluate(() => {
    const { tarjeta: gl, letras, nivelEscrito, chip } = window;
    const subidas: number[] = [];
    const parcial = gl.texSubImage2D.bind(gl);
    gl.texSubImage2D = new Proxy(parcial, {
      apply(subir, _, orden: Parameters<typeof parcial>) {
        subidas.push(1);
        Reflect.apply(subir, gl, orden);
      },
    });
    const trazos = (nivel: NivelVivo): number =>
      letras.deTodos([nivel])[0]?.reduce((todos, { cuantos }) => todos + cuantos, 0) ?? 0;
    const cuenta = (hacer: () => void): number => {
      const antes = subidas.length;
      hacer();
      return subidas.length - antes;
    };
    const nivel = nivelEscrito([chip('CHIP'), { ...chip('CHIP'), id: 'otro' }]);
    const deDos = trazos(nivel);
    const alRepetir = cuenta(() => trazos(nivelEscrito([chip('CHIP')])));
    const alEstrenar = cuenta(() => trazos(nivelEscrito([chip('CACHE')])));
    // Un contador que no para: mil textos distintos no caben en la lámina a la vez.
    let faltan = 0;
    for (let i = 0; i < 1000; i += 1) if (trazos(nivelEscrito([chip(`contador ${i}`)])) !== 12) faltan += 1;
    return { deDos, alRepetir, alEstrenar, faltan, error: gl.getError() };
  });
  // Dos triángulos por texto y otros dos por su hueco, y cada texto nuevo sube por su cuenta.
  expect(visto).toEqual({ deDos: 24, alRepetir: 0, alEstrenar: 1, faltan: 0, error: 0 });
});

for (const como of ['de una vez', 'a trozos'])
  test(`si no caben todos los que se ven, los imprime más pequeños ${como} y no vuelve a empezar en cada imagen`, async ({
    page,
  }) => {
    const visto = await page.evaluate((aTrozos) => {
      const { tarjeta: gl, letras, nivelEscrito, chip } = window;
      const nivel = nivelEscrito(Array.from({ length: 400 }, (_, i) => chip(`letrero número ${String(i)}`)));
      const partes = new Set<string>();
      const subir = gl.bufferData.bind(gl);
      let vertices = new Float32Array();
      gl.bufferData = new Proxy(subir, {
        apply(hacer, _, orden: [number, Float32Array<ArrayBuffer>, number]) {
          if (orden[1] instanceof Float32Array) [, vertices] = orden;
          hacer(...orden);
        },
      });
      let trozos = 0;
      if (aTrozos) while (letras.adelantar([nivel])) trozos += 1;
      else letras.deTodos([nivel]);
      // Primero van los 400 huecos.
      const porVertice = vertices.length / 800 / 6;
      // La esquina de cada texto en la lámina: si a alguno le faltara sitio, estaría en la de otro.
      for (let i = 0; i < 400; i += 1) {
        const suyo = vertices.subarray((400 + i) * 6 * porVertice);
        partes.add(`${String(suyo[3])} ${String(suyo[4])}`);
      }
      const crear = gl.createBuffer.bind(gl);
      let otraVez = 0;
      gl.createBuffer = () => {
        otraVez += 1;
        return crear();
      };
      for (let i = 0; i < 5; i += 1) letras.deTodos([nivel]);
      return { sitios: partes.size, otraVez, deUnoEnUno: trozos > 400, error: gl.getError() };
    }, como === 'a trozos');
    expect(visto).toEqual({ sitios: 400, otraVez: 0, deUnoEnUno: como === 'a trozos', error: 0 });
  });

test('no deja en la tarjeta los textos de la escena anterior', async ({ page }) => {
  const quedan = await page.evaluate(() => {
    const { tarjeta: gl, letras, nivelEscrito, chip } = window;
    let vivos = 0;
    const [crear, borrar] = [gl.createVertexArray.bind(gl), gl.deleteVertexArray.bind(gl)];
    const niveles = Array.from({ length: 5 }, (_, i) => nivelEscrito([chip(`uno ${String(i)}`)]));
    gl.createVertexArray = () => {
      vivos += 1;
      return crear();
    };
    gl.deleteVertexArray = (una) => {
      vivos -= 1;
      borrar(una);
    };
    for (const nivel of niveles) {
      letras.olvidar();
      letras.deTodos([nivel]);
    }
    return vivos;
  });
  expect(quedan).toBe(1);
});
