/** Lo que un nivel guarda en la tarjeta gráfica. Se lee de vuelta de una de verdad, que aquí hace el procesador. */
import { expect, test } from '@playwright/test';
import type { Solido, V3 } from '#dominio/montaje/montaje.ts';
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
  }
}

test.use({ launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] } });
test.describe.configure({ timeout: 60_000 });

const PAGINA = `
  <script type="module">
    import { crearMallas } from '#ui/motor/mallas.ts';
    import { NivelVivo, subirMalla } from '#ui/motor/nivel.ts';
    const gl = document.createElement('canvas').getContext('webgl2');
    const mallas = new Map(Object.entries(crearMallas()).map(([nombre, malla]) => [nombre, subirMalla(gl, malla)]));
    let vivos = 0;
    for (const cosa of ['Buffer', 'VertexArray', 'Texture']) {
      const [crear, borrar] = [gl['create' + cosa].bind(gl), gl['delete' + cosa].bind(gl)];
      gl['create' + cosa] = () => { vivos += 1; return crear(); };
      gl['delete' + cosa] = (una) => { if (una !== null) vivos -= 1; borrar(una); };
    }
    const montajeDe = (solidos) => ({ metros: 1, pose: { mira: [0, 0, 0], distancia: 10, grados: 0, altura: 0 }, solidos });
    globalThis.gl = gl;
    globalThis.enLaTarjeta = () => vivos;
    globalThis.caja = (id, en) => ({ id, forma: 'caja', en, mide: [1, 1, 1], material: 'silicio' });
    globalThis.nivelCon = (solidos, cual) => new NivelVivo({ gl, mallas, siguiente: 0, piezaDe: () => 0, numerar: () => {} }, montajeDe(solidos), cual);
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
    gl.bindBuffer(gl.ARRAY_BUFFER, grupo?.buffer ?? null);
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
    gl.bindBuffer(gl.ARRAY_BUFFER, grupo?.buffer ?? null);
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
    return { alPedirlo, alFinal, imagenes, deGolpe: quedan(), quieto: !nivel.avanzar(1 / 60) };
  });
  expect(visto).toMatchObject({ alPedirlo: 'a,b', alFinal: 'a', deGolpe: 'a,c', quieto: true });
  expect(visto.imagenes).toBeGreaterThan(10);
  expect(visto.imagenes).toBeLessThan(600);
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
    cambiar(nivel, [reticula(50)], true);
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
    const conTodo = enLaTarjeta();
    cambiar(nivel, [caja('a', [0, 0, 0]), hoja(3), polvo, vaso], true);
    const trasCambiar = enLaTarjeta();
    nivel.retirar();
    return { conTodo, trasCambiar, alFinal: enLaTarjeta(), error: gl.getError() };
  });
  expect(visto.conTodo).toBeGreaterThan(5);
  expect(visto).toMatchObject({ trasCambiar: visto.conTodo, alFinal: 0, error: 0 });
});
