/** Lo que un nivel guarda en la tarjeta gráfica. Se lee de vuelta de una de verdad, que aquí hace el procesador. */
import { expect, test } from '@playwright/test';
import { cuerposDe } from '#dominio/grabado/cuerpos.ts';
import type { Copias, Solido, V3 } from '#dominio/montaje/montaje.ts';
import type { NivelVivo } from '#ui/motor/nivel.ts';
import { abrirConModulos } from './modulos.ts';

declare global {
  interface Window {
    gl: WebGL2RenderingContext;
    /** Un nivel con estos sólidos. */
    nivelCon: (solidos: readonly Solido[], cual?: number) => NivelVivo;
    cambiar: (nivel: NivelVivo, solidos: readonly Solido[], deGolpe: boolean) => void;
    caja: (id: string, en: V3) => Solido;
    /** Lo que se ha creado y no se ha borrado desde que se abrió la página, sin contar las mallas comunes. */
    enLaTarjeta: () => number;
    /** Los sólidos que el taller recuerda. */
    cuantosHay: () => number;
  }
}

test.use({ launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] } });
test.describe.configure({ timeout: 60_000 });

const PAGINA = `
  <script type="module">
    import { MALLAS } from '#ui/motor/mallas.ts';
    import { NivelVivo, subirMalla } from '#ui/motor/nivel.ts';
    const gl = document.createElement('canvas').getContext('webgl2');
    const mallas = new Map([...MALLAS].map(([nombre, crear]) => [nombre, subirMalla(gl, crear())]));
    let vivos = 0;
    for (const cosa of ['Buffer', 'VertexArray', 'Texture']) {
      const [crear, borrar] = [gl['create' + cosa].bind(gl), gl['delete' + cosa].bind(gl)];
      gl['create' + cosa] = () => { vivos += 1; return crear(); };
      gl['delete' + cosa] = (una) => { if (una !== null) vivos -= 1; borrar(una); };
    }
    const montajeDe = (solidos) => ({ metros: 1, pose: { mira: [0, 0, 0], distancia: 10, grados: 0, altura: 0 }, solidos });
    const numerados = new Set();
    globalThis.gl = gl;
    globalThis.cuantosHay = () => numerados.size;
    globalThis.enLaTarjeta = () => vivos;
    globalThis.caja = (id, en) => ({ id, forma: 'caja', en, mide: [1, 1, 1], material: 'silicio' });
    globalThis.nivelCon = (solidos, cual) => new NivelVivo({ gl, mallas, siguiente: 0, piezaDe: ({ pieza }) => (pieza ?? '').length, numerar: ({ quien }) => numerados.add(quien), olvidar: ({ quien }) => numerados.delete(quien) }, montajeDe(solidos), cual);
    globalThis.cambiar = (nivel, solidos, deGolpe) => nivel.poner(montajeDe(solidos), deGolpe);
    document.body.dataset.listo = 'true';
  </script>`;

test.beforeEach(async ({ page }) => {
  await abrirConModulos(page, PAGINA);
  await expect(page.locator('body')).toHaveAttribute('data-listo', 'true');
});

test('si se mueve una pieza de tres, a la tarjeta solo van sus números, y son los suyos', async ({
  page,
}) => {
  const visto = await page.evaluate(() => {
    const { gl, caja, nivelCon, cambiar } = window;
    const nivel = nivelCon([caja('a', [0, 0, 0]), caja('b', [2, 0, 0]), caja('c', [4, 0, 0])]);
    nivel.subir();
    const subidas: number[] = [];
    gl.bufferSubData = new Proxy(gl.bufferSubData.bind(gl), {
      apply(subir, _, orden: [number, number, Float32Array<ArrayBuffer>, number, number]) {
        subidas.push(orden[1] / 4, orden[4]);
        subir(...orden);
      },
    });
    cambiar(nivel, [caja('a', [0, 0, 0]), caja('b', [2, 5, 0]), caja('c', [4, 0, 0])], true);
    nivel.subir();
    nivel.subir();
    const [grupo] = nivel.grupos.values();
    const guardado = new Float32Array(78);
    gl.bindBuffer(gl.ARRAY_BUFFER, grupo?.armado?.buffer ?? null);
    gl.getBufferSubData(gl.ARRAY_BUFFER, 0, guardado);
    return { subidas, sitios: [0, 1, 2].map((i) => [...guardado.slice(i * 26, i * 26 + 3)]) };
  });
  // Empieza en el número 26 y son 26. La segunda vez no hay nada que subir.
  expect(visto.subidas).toEqual([26, 26]);
  expect(visto.sitios).toEqual([
    [0, 0, 0],
    [2, 5, 0],
    [4, 0, 0],
  ]);
});

test('el orden es el de la lista, aunque el de fuera sea más nuevo, y los de dentro van después', async ({
  page,
}) => {
  const visto = await page.evaluate(() => {
    const { gl, caja, nivelCon, cambiar } = window;
    const nivel = nivelCon([caja('fuera', [0, 0, 0]), caja('dentro', [0, 0, 0])]);
    nivel.subir();
    // El de fuera cambia de nombre: es otro sólido, nacido después que el de dentro.
    cambiar(nivel, [caja('otro', [0, 0, 0]), caja('dentro', [0, 0, 0])], true);
    nivel.subir();
    const [grupo] = nivel.grupos.values();
    const guardado = new Float32Array(26 * 2);
    gl.bindBuffer(gl.ARRAY_BUFFER, grupo?.armado?.buffer ?? null);
    gl.getBufferSubData(gl.ARRAY_BUFFER, 0, guardado);
    const suyo = new Map(grupo?.miembros.map(({ solido, sitio }) => [solido.id, guardado[sitio + 25]]));
    return [suyo.get('otro'), suyo.get('dentro'), nivelCon([caja('a', [0, 0, 0])], 2).vivos.get('a')?.orden];
  });
  expect(visto).toEqual([1, 2, 8193]);
});

test('lo que falta se encoge antes de irse, y lo que llega de golpe ya está', async ({ page }) => {
  const visto = await page.evaluate(() => {
    const { caja, nivelCon, cambiar } = window;
    const nivel = nivelCon([caja('a', [0, 0, 0]), caja('b', [2, 0, 0])]);
    const quedan = (): string => [...nivel.vivos.keys()].join();
    cambiar(nivel, [caja('a', [0, 0, 0])], false);
    const alPedirlo = quedan();
    let imagenes = 0;
    while (nivel.avanzar(1 / 60) && imagenes < 600) imagenes += 1;
    const alFinal = quedan();
    cambiar(nivel, [caja('a', [0, 0, 0]), caja('c', [1, 0, 0])], true);
    const deGolpe = quedan();
    return {
      alPedirlo,
      alFinal,
      imagenes,
      deGolpe,
      quieto: !nivel.avanzar(1 / 60),
      numerados: window.cuantosHay(),
    };
  });
  expect(visto).toMatchObject({
    alPedirlo: 'a,b',
    alFinal: 'a',
    deGolpe: 'a,c',
    quieto: true,
    numerados: 2,
  });
  expect(visto.imagenes).toBeGreaterThan(10);
  expect(visto.imagenes).toBeLessThan(600);
});

test('lo que cambia de pieza y sigue siendo lo mismo viaja: no se va ni vuelve a nacer', async ({ page }) => {
  const visto = await page.evaluate(() => {
    const { caja, nivelCon, cambiar } = window;
    const ficha = (pieza: string, x: number): Solido => {
      const una: Record<string, unknown> = { pieza };
      return Object.assign(caja('ficha', [x, 0, 0]), una);
    };
    const nivel = nivelCon([ficha('uno', 0)]);
    const antes = nivel.vivos.get('ficha');
    cambiar(nivel, [ficha('cuatro', 10)], false);
    nivel.avanzar(0.1);
    const ahora = nivel.vivos.get('ficha');
    // Sitio, presencia y pieza, tal como los lee la tarjeta.
    const datos = ahora === undefined ? [] : nivel.datosDe(ahora);
    return { misma: antes === ahora, x: datos[0] ?? NaN, presencia: datos[16], pieza: datos[17] };
  });
  expect(visto).toMatchObject({ misma: true, presencia: 1, pieza: 6 });
  expect(visto.x).toBeGreaterThan(0);
  expect(visto.x).toBeLessThan(10);
});

test('un montaje mal escrito se rechaza entero, dice qué sólido es y no deja nada a medias', async ({
  page,
}) => {
  const visto = await page.evaluate(() => {
    const { caja, nivelCon, cambiar, enLaTarjeta } = window;
    const intentar = (hacer: () => unknown): string => {
      try {
        hacer();
        return 'nada';
      } catch (error) {
        return error instanceof Error ? error.message : 'otra cosa';
      }
    };
    const bueno = [caja('a', [0, 0, 0])];
    const [repetido, roto] = [
      [caja('b', [0, 0, 0]), caja('b', [1, 0, 0])],
      [caja('a', [0, 0, 0]), caja('c', [NaN, 0, 0])],
    ];
    const alAbrir = [intentar(() => nivelCon(repetido)), intentar(() => nivelCon(roto)), enLaTarjeta()];
    const nivel = nivelCon(bueno);
    const despues = [repetido, repetido, roto].map((mal) => intentar(() => cambiar(nivel, mal, true)));
    return { alAbrir, despues, quedan: [...nivel.vivos.keys()], quieto: !nivel.avanzar(1) };
  });
  const [dos, raro] = ['Hay dos sólidos que se llaman «b»', 'A «c» le sale una medida que no es un número'];
  expect(visto).toEqual({
    alAbrir: [dos, raro, 0],
    despues: [dos, dos, raro],
    quedan: ['a'],
    quieto: true,
  });
});

test('una nube que crece sube todos sus puntos, aunque no diga que es otra edición', async ({ page }) => {
  const visto = await page.evaluate(() => {
    const { gl, nivelCon, cambiar } = window;
    const nube = (cuantos: number, edicion?: number): Solido => ({
      id: 'polvo',
      forma: 'nube',
      en: [0, 0, 0],
      diametro: 1,
      material: 'dato',
      puntos: new Float32Array(cuantos * 4).fill(cuantos),
      ...(edicion !== undefined && { edicion }),
    });
    const subidos = (nivel: NivelVivo): number => {
      nivel.subir();
      gl.bindBuffer(gl.ARRAY_BUFFER, nivel.propios[0]?.propio?.puntos ?? null);
      const bytes: unknown = gl.getBufferParameter(gl.ARRAY_BUFFER, gl.BUFFER_SIZE);
      return Number(bytes) / 16;
    };
    const nivel = nivelCon([nube(2)]);
    nivel.subir();
    cambiar(nivel, [nube(50)], true);
    return [subidos(nivel), subidos(nivelCon([nube(3, -1)]))];
  });
  expect(visto).toEqual([50, 3]);
});

test('dice lo que ocupa cada cosa, también doblada, girada, en fila o vacía', async ({ page }) => {
  const visto = await page.evaluate(() => {
    const { nivelCon } = window;
    const caja = (solido: Solido): number[][] => {
      const nivel = nivelCon([solido]);
      const [vivo] = nivel.vivos.values();
      const puntos = vivo === undefined ? [] : nivel.esquinas(vivo, 0);
      const redondo = (x: number): number => Math.round(x * 100) / 100 + 0;
      return [0, 1, 2].map((k) => {
        const suyos = puntos.map((p) => p[k] ?? NaN);
        return [redondo(Math.min(...suyos)), redondo(Math.max(...suyos))];
      });
    };
    const barra: Solido = { id: 'b', forma: 'caja', en: [0, 0, 0], mide: [4, 1, 2], material: 'cobre' };
    const hilo: Solido = {
      id: 'h',
      forma: 'hilo',
      en: [0, 0, 0],
      hasta: [8, 0, 0],
      radio: 1,
      material: 'oro',
    };
    const contorno = [
      [0, 0],
      [2, 0],
      [2, 1],
      [0, 1],
    ].map(([x = 0, z = 0]) => [x, z] as const);
    const papel: Solido = {
      id: 'p',
      forma: 'hoja',
      en: [0, 0, 0],
      grosor: 0.1,
      material: 'papel',
      hoja: { contorno, pliegues: [{ de: [1, 0], a: [1, 1], grados: 90 }] },
    };
    const nube = (puntos: number[]): Solido => ({
      id: 'n',
      forma: 'nube',
      en: [0, 0, 0],
      diametro: 2,
      material: 'dato',
      puntos: new Float32Array(puntos),
    });
    return {
      girada: caja({ ...barra, giro: [0, 90, 0], copias: { cuantas: [2, 1, 1], paso: [10, 0, 0] } }),
      haciaAtras: caja({ ...barra, copias: { cuantas: [5, 1, 1], paso: [-2, 0, 0] } }),
      hilo: caja(hilo),
      cuelga: caja({ ...hilo, arco: -3 }),
      alto: (caja(papel)[1] ?? [])[1] ?? NaN,
      nube: caja(nube([...Array.from({ length: 16 }, () => [0, 0, 0, 1]).flat(), 30, 0, 0, 3])),
      vacia: caja(nube([])),
    };
  });
  expect(visto).toMatchObject({
    girada: [
      [-1, 11],
      [0, 1],
      [-2, 2],
    ],
    haciaAtras: [
      [-10, 2],
      [0, 1],
      [-1, 1],
    ],
    hilo: [
      [-1, 9],
      [-1, 1],
      [-1, 1],
    ],
    cuelga: [
      [-1, 9],
      [-4, 1],
      [-1, 1],
    ],
    nube: [
      [-1, 33],
      [-3, 3],
      [-3, 3],
    ],
  });
  expect(visto.alto).toBeGreaterThan(0.9);
  expect(visto.vacia.flat().every(Number.isFinite)).toBe(true);
});

test('lo que está girado y tiene copias queda en el mismo sitio en el motor y en el grabado', async ({
  page,
}) => {
  const fila = (giro: V3, cuantas: Copias['cuantas'], paso: V3): Solido => ({
    ...{ id: 'fila', forma: 'caja', en: [1, 2, 3], mide: [4, 1, 2], material: 'cobre' },
    ...{ giro, copias: { cuantas, paso } },
  });
  const filas = [
    fila([90, 0, 0], [1, 1, 4], [0, 0, 3]),
    fila([35, 0, 0], [5, 1, 1], [6, 0, 0]),
    fila([0, 30, 0], [3, 2, 4], [6, 2, 5]),
    fila([20, -40, 65], [2, 3, 2], [-7, 3, 4]),
  ];
  const enElMotor = await page.evaluate(
    (solidos) =>
      solidos.map((solido) => {
        const nivel = window.nivelCon([solido]);
        return [...nivel.vivos.values()].flatMap((vivo) => nivel.esquinas(vivo, 0));
      }),
    filas,
  );
  /** De dónde a dónde llegan unos puntos, a lo ancho, a lo alto y a lo hondo. */
  const hasta = (puntos: readonly V3[]): readonly number[] =>
    ([0, 1, 2] as const).flatMap((k) => {
      const suyos = puntos.map((p) => p[k]);
      return [Math.min(...suyos), Math.max(...suyos)].map((x) => Math.round(x * 1e6) / 1e6 + 0);
    });
  const grabadas = filas.map((una) => cuerposDe(una).flatMap(({ vertices }) => vertices));
  expect(enElMotor.map(hasta)).toEqual(grabadas.map(hasta));
});

test('una retícula con luces puede cambiar de tamaño', async ({ page }) => {
  const visto = await page.evaluate(() => {
    const { gl, nivelCon, cambiar } = window;
    const reticula = (lado: number): Solido => ({
      id: 'vasos',
      forma: 'vaso',
      en: [0, 0, 0],
      mide: [0.7, 2, 0.7],
      pared: 0.1,
      material: 'electrodo',
      copias: {
        cuantas: [lado, 1, lado],
        paso: [1, 1, 1],
        edicion: lado,
        luces: new Uint8Array(lado * lado).fill(lado),
      },
    });
    const nivel = nivelCon([reticula(11)]);
    nivel.subir();
    cambiar(nivel, [reticula(50)], true);
    nivel.subir();
    const [vivo] = nivel.propios;
    gl.bindFramebuffer(gl.FRAMEBUFFER, gl.createFramebuffer());
    gl.framebufferTexture2D(
      gl.FRAMEBUFFER,
      gl.COLOR_ATTACHMENT0,
      gl.TEXTURE_2D,
      vivo?.propio?.luces ?? null,
      0,
    );
    const ultima = new Uint8Array(4);
    // Son 2.500 en filas de 1.024: la última está en la tercera fila.
    gl.readPixels(451, 2, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, ultima);
    return { error: gl.getError(), ultima: ultima[0], cuantos: nivel.propios.length };
  });
  expect(visto).toEqual({ error: 0, ultima: 50, cuantos: 1 });
});

test('al retirarse no deja nada en la tarjeta, ni una hoja que ha cambiado de forma', async ({ page }) => {
  const visto = await page.evaluate(() => {
    const { gl, caja, nivelCon, cambiar, enLaTarjeta } = window;
    const hoja = (ancho: number): Solido => ({
      id: 'hoja',
      forma: 'hoja',
      en: [0, 0, 0],
      grosor: 0.1,
      material: 'papel',
      hoja: {
        contorno: [
          [0, 0],
          [ancho, 0],
          [ancho, 1],
          [0, 1],
        ],
      },
    });
    const polvo: Solido = {
      id: 'polvo',
      forma: 'nube',
      en: [0, 0, 0],
      diametro: 0.1,
      material: 'dato',
      puntos: new Float32Array(8),
    };
    const vaso: Solido = {
      id: 'vaso',
      forma: 'vaso',
      en: [0, 0, 0],
      mide: [1, 1, 1],
      pared: 0.1,
      material: 'electrodo',
      copias: { cuantas: [2, 1, 2], paso: [2, 1, 2], edicion: 1, luces: new Uint8Array(4) },
    };
    const nivel = nivelCon([caja('a', [0, 0, 0]), hoja(1), polvo, vaso]);
    nivel.subir();
    const conTodo = enLaTarjeta();
    cambiar(nivel, [caja('a', [0, 0, 0]), hoja(3), polvo, vaso], true);
    nivel.subir();
    const trasCambiar = enLaTarjeta();
    nivel.retirar();
    return { conTodo, trasCambiar, alFinal: enLaTarjeta(), error: gl.getError() };
  });
  expect(visto.conTodo).toBeGreaterThan(5);
  expect(visto).toMatchObject({ trasCambiar: visto.conTodo, alFinal: 0, error: 0 });
});
