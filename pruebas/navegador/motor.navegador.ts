/**
 * El motor de las ilustraciones en un Chrome de verdad. Los sombreadores solo se compilan aquí: una errata en uno no la
 * ve ni TypeScript ni ninguna otra prueba. Se dibuja con el procesador, así que da lo mismo la tarjeta que haya.
 */
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import type { Falta } from '#dominio/anatomia/falta.ts';
import type { Montaje } from '#dominio/montaje/montaje.ts';
import type { Escena, Motor } from '#ui/motor/motor.ts';
import { abrirConModulos, cambiar, conElProcesador } from './modulos.ts';

declare global {
  interface Window {
    motor: Motor;
    escena: Escena;
    montaje: (luz: number) => Montaje;
    abrirMotor: () => Motor | null;
    /** Lo que cada prueba le hace creer al motor. */
    compilando: boolean;
    ocupada: boolean;
    oculta: boolean;
    /** Veces que ha preguntado por el enlace, que hace esperar. */
    esperas: number;
    /** Programas que se han enlazado. */
    enlaces: number;
    /** Lo que se le ha encargado a la tarjeta en cada fotograma. */
    trabajo: number[];
    /** Si lo que se encargue ahora es del mismo rato que lo anterior. */
    enUnRato?: boolean;
    /** Lo que se ha creado en la tarjeta y no se ha borrado. */
    sinBorrar: number;
    /** Por donde el navegador avisa de que ha cambiado la densidad. */
    densidad: MediaQueryList;
  }
}

test.use({
  viewport: { width: 320, height: 240 },
  launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] },
});

// Sin tarjeta gráfica, cada imagen tarda casi un segundo.
test.describe.configure({ timeout: 120_000 });

/** Una pieza de cada forma, con su letra, sus copias, su corte y otro montaje dentro. */
const PAGINA = `
  <style>
    :root { --papel: #f8f6f1; --tinta: #1c1f26; --acento: #1d9e60; --tono: 155; color-scheme: light }
    body { margin: 0; background: var(--papel) }
    figure { margin: 40px 60px; width: 200px; height: 150px }
  </style>
  <figure id="lamina"></figure>
  <script type="module">
    import { abrirMotor } from '#ui/motor/motor.ts';
    const pose = { mira: [0, 1, 0], distancia: 26, grados: -20, altura: 40 };
    const dentro = {
      metros: 1e-4, pose: { mira: [0, 1, 0], distancia: 20, grados: 20, altura: 35 }, niebla: [2, 5],
      corte: { grados: 90, pasaPor: [0, 0, 0], recorrido: 9, parte: 0.5 },
      solidos: [
        { id: 'suelo', pieza: 'celda', forma: 'caja', en: [0, -1, 0], mide: [12, 1, 12], material: 'silicio', corta: 'siempre' },
        { id: 'vasos', pieza: 'condensador', forma: 'vaso', en: [-5, 0, -5], mide: [0.7, 2, 0.7], pared: 0.1, corta: 'siempre',
          material: 'electrodo', copias: { cuantas: [11, 1, 11], paso: [1, 1, 1], edicion: 1,
          luces: Uint8Array.from({ length: 121 }, (_, i) => (i % 3) * 120) } },
      ],
    };
    globalThis.montaje = (luz) => ({
      metros: 1e-3, pose,
      solidos: [
        { id: 'placa', pieza: 'placa', forma: 'hoja', grosor: 0.4, en: [0, 0, 0], material: 'laca',
          hoja: { contorno: [[-7, -4], [7, -4], [7, 4], [-7, 4]], huecos: [[[5, 2], [6, 2], [6, 3], [5, 3]]] } },
        { id: 'chip', pieza: 'chip', forma: 'caja', en: [-3, 0.4, 0], mide: [4, 1, 4], material: 'resina', aparte: [0, 5, 0],
          impresos: [{ texto: 'CHIP', en: [0, 0], cuerpo: 0.9, tinta: 'claro' }] },
        { id: 'dado', pieza: 'dado', forma: 'caja', en: [-3, 0.4, 0], mide: [2, 0.3, 2], material: 'silicio' },
        { id: 'bote', pieza: 'bote', forma: 'cilindro', en: [2, 0.4, 0], mide: [2, 3, 2], material: 'aluminio' },
        { id: 'bola', pieza: 'bola', forma: 'esfera', en: [5, 0.4, -2], mide: [1.5, 1.5, 1.5], material: 'estaño' },
        { id: 'hilo', pieza: 'hilo', forma: 'hilo', en: [-1, 0.6, 2], hasta: [2, 0.6, 3], radio: 0.1, arco: 0.5, material: 'oro', luz },
        { id: 'fila', pieza: 'fila', forma: 'caja', en: [0, 0.41, 3.4], mide: [12, 0.001, 0.001], material: 'tungsteno', luz, minimo: 2.5 },
        { id: 'polvo', forma: 'nube', en: [0, 0, 0], diametro: 0.2, material: 'dato', puntos: new Float32Array([4, 3, 0, 1, 4.5, 3.5, 0, 1]) },
      ],
      dentro: { pieza: 'dado', en: [-3, 0.7, 0], montaje: dentro },
    });
    globalThis.abrirMotor = abrirMotor;
    globalThis.motor = abrirMotor();
    if (globalThis.motor !== null) {
      globalThis.escena = globalThis.motor.montar(document.querySelector('#lamina'), globalThis.montaje(1), { margen: 0.2 });
      globalThis.escena.alPerder = () => { document.body.dataset.perdida = 'true'; };
    }
    document.body.dataset.listo = String(globalThis.motor !== null);
  </script>`;

async function abrir(pagina: Page, conCuantas?: { readonly muestras: 4 }): Promise<void> {
  await conElProcesador(pagina, conCuantas);
  const fallos: string[] = [];
  pagina.on('console', (aviso) => {
    if (aviso.type() === 'error' || aviso.type() === 'warning') fallos.push(aviso.text());
  });
  pagina.on('pageerror', (error) => fallos.push(error.message));
  await abrirConModulos(pagina, PAGINA);
  await expect(pagina.locator('body'), fallos.join('\n')).toHaveAttribute('data-listo', 'true');
}

test('dibuja en tinta y en materia, armado y despiezado, cortado y por dentro, sin un error de la tarjeta', async ({
  page,
}) => {
  // Aquí hacen falta las cuatro muestras del motor. Al juntarlas, WebGL da un error si los formatos o las medidas no son los
  // mismos, y con una sola los deja pasar.
  await abrir(page, { muestras: 4 });
  const estados = [
    { levanta: 0, materia: 0 },
    { levanta: 1, materia: 0.5 },
    { levanta: 1, materia: 1, despiece: 1 },
    { materia: 1, foco: 1, claridad: 0.1 },
    { hondura: 0.5, foco: 0, claridad: 1 },
    { hondura: 1 },
    { hondura: 1, corte: 0.7, gradosDeCorte: 40, materia: 0 },
  ];
  for (const mandos of estados) {
    const visto = await page.evaluate((orden) => {
      const { gl } = window.motor;
      window.escena.destacar(['chip']);
      window.escena.fijar(orden);
      // Una muestra es la imagen de cuando algo se mueve; con dos, además, la que se afina en reposo.
      return [1, 2].map((muestras) => {
        window.escena.pintar({ muestras });
        const [ancho, alto] = [gl.drawingBufferWidth, gl.drawingBufferHeight];
        const puntos = new Uint8Array(ancho * alto * 4);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.readPixels(0, 0, ancho, alto, gl.RGBA, gl.UNSIGNED_BYTE, puntos);
        const tonos = new Set<number>();
        let pintados = 0;
        for (let i = 0; i < puntos.length; i += 4) {
          if ((puntos[i + 3] ?? 0) < 200) continue;
          pintados += 1;
          tonos.add((puntos[i] ?? 0) >> 3);
        }
        return { error: gl.getError(), parte: pintados / (ancho * alto), tonos: tonos.size };
      });
    }, mandos);
    for (const { error, parte, tonos } of visto) {
      const donde = JSON.stringify(mandos);
      expect(error, donde).toBe(0);
      expect(parte, donde).toBeGreaterThan(0.05);
      expect(tonos, donde).toBeGreaterThan(4);
    }
  }
});

test('se toca la pieza: dice cuál es, se coge con la mano y vuelve a su sitio', async ({ page }) => {
  await abrir(page);
  await pinta(page, 0);
  const visto = await page.evaluate(async () => {
    const { escena } = window;
    const llegar = (): Promise<void> =>
      new Promise((hecho) => {
        const mirar = (): void => (window.motor.enReposo ? hecho() : void requestAnimationFrame(mirar));
        requestAnimationFrame(mirar);
      });
    escena.fijar({ levanta: 1, materia: 1 });
    escena.pintar({ muestras: 1 });
    const antes = escena.cajaDe('chip');
    if (antes === null) return null;
    const [x, y] = [antes.x + antes.width / 2, antes.y + antes.height * 0.35];
    const tocada = escena.piezaEn(x, y);
    const fuera = escena.piezaEn(antes.x - 45, antes.y - 30);
    const mano = escena.coger('chip', x, y);
    mano?.mover(x + 30, y - 15);
    await llegar();
    const enLaMano = escena.cajaDe('chip');
    mano?.soltar();
    await llegar();
    const despues = escena.cajaDe('chip');
    return {
      tocada: tocada?.pieza,
      fuera,
      movida: [(enLaMano?.x ?? NaN) - antes.x, (enLaMano?.y ?? NaN) - antes.y],
      vuelta: [(despues?.x ?? NaN) - antes.x, (despues?.y ?? NaN) - antes.y],
    };
  });
  expect(visto?.tocada).toBe('chip');
  expect(visto?.fuera).toBeNull();
  // Va donde el dedo. La caja se deforma un poco porque la pieza cambia de sitio respecto al ojo.
  expect(Math.abs((visto?.movida[0] ?? NaN) - 30)).toBeLessThan(4);
  expect(Math.abs((visto?.movida[1] ?? NaN) + 15)).toBeLessThan(4);
  expect(Math.hypot(...(visto?.vuelta ?? [NaN]))).toBeLessThan(0.5);
});

test('la pieza cogida sigue al dedo aunque el dibujo gire, y otro dedo no la coge', async ({ page }) => {
  await abrir(page);
  await pinta(page, 0);
  const visto = await page.evaluate(async () => {
    const { escena } = window;
    const llegar = (): Promise<void> =>
      new Promise((hecho) => {
        const mirar = (): void => (window.motor.enReposo ? hecho() : void requestAnimationFrame(mirar));
        requestAnimationFrame(mirar);
      });
    escena.fijar({ levanta: 1, materia: 0 });
    escena.pintar({ muestras: 1 });
    const enMedio = (): readonly [number, number] => {
      const caja = escena.cajaDe('chip');
      return [(caja?.x ?? NaN) + (caja?.width ?? NaN) / 2, (caja?.y ?? NaN) + (caja?.height ?? NaN) / 2];
    };
    const [x, y] = enMedio();
    const mano = escena.coger('chip', x, y);
    const deOtroDedo = escena.coger('chip', x + 3, y);
    mano?.mover(x + 20, y + 10);
    escena.fijar({ gira: 40 });
    await llegar();
    const [conElDedo, vertical] = enMedio();
    mano?.soltar();
    const despues = escena.coger('chip', x, y);
    despues?.soltar();
    return { deOtroDedo, sePuede: despues !== null, lejos: [conElDedo - x - 20, vertical - y - 10] };
  });
  expect(visto.deOtroDedo).toBeNull();
  expect(visto.sePuede).toBe(true);
  // La caja cambia de forma al girar: su centro no es exactamente el punto por el que se ha cogido.
  expect(Math.hypot(...visto.lejos)).toBeLessThan(4);
});

test('la cámara se para arriba, y al bajar responde en el acto', async ({ page }) => {
  await abrir(page);
  const sube = await page.evaluate(() => {
    const { escena } = window;
    escena.fijar({ sube: 500 });
    const arriba = escena.mando('sube').destino;
    escena.fijar({ sube: -500 });
    return [arriba, escena.mando('sube').destino];
  });
  // La pose está a 40 grados.
  expect(sube).toEqual([49, -38]);
});

test('una retícula de cientos de copias se pinta entera de una manera, sin costuras por en medio', async ({
  page,
}) => {
  await page.setViewportSize({ width: 960, height: 360 });
  await abrir(page);
  await page.addStyleTag({ content: 'figure { margin: 30px !important; width: 900px; height: 300px }' });
  // Una tira, como las líneas de una caché, que cabe entera en la imagen: lo que se sale no se dibuja, y eso está bien.
  const COPIAS = 300;
  const repartos = await page.evaluate((copias) => {
    const { gl } = window.motor;
    window.escena.retirar();
    return [165, 180, 195, 210, 230, 250, 300].map((distancia) => {
      const escena = window.motor.montar(document.querySelector('figure') ?? document.body, {
        metros: 1e-3,
        pose: { mira: [0, 0, 0], distancia, grados: 0, altura: 45 },
        solidos: [
          {
            id: 'lineas',
            forma: 'caja',
            en: [-99, 0, -3],
            mide: [1.6, 1, 2.6],
            material: 'papel',
            copias: { cuantas: [copias / 3, 1, 3], paso: [2, 1, 3] },
          },
        ],
      });
      escena.fijar({ levanta: 1, materia: 1, sombra: 0 });
      // Copias que se dibujan con cada programa. La superficie que hace de todas es un solo cuerpo.
      const porPrograma: number[] = [];
      const [usar, lanzar] = [gl.useProgram.bind(gl), gl.drawElementsInstanced.bind(gl)];
      gl.useProgram = (programa) => {
        porPrograma.push(0);
        usar(programa);
      };
      gl.drawElementsInstanced = (forma, indices, tipo, desde, cuantas) => {
        if (cuantas > 1) porPrograma.push((porPrograma.pop() ?? 0) + cuantas);
        lanzar(forma, indices, tipo, desde, cuantas);
      };
      escena.pintar({ muestras: 1 });
      Object.assign(gl, { useProgram: usar, drawElementsInstanced: lanzar });
      escena.retirar();
      return { distancia, copias: [...new Set(porPrograma.filter((cuantas) => cuantas > 0))] };
    });
  }, COPIAS);
  for (const { distancia, copias } of repartos)
    expect([[], [COPIAS]], `a ${String(distancia)} de distancia`).toContainEqual(copias);
  // De cerca, todas con cuerpo, y de lejos, una superficie.
  expect(repartos.at(0)?.copias).toEqual([COPIAS]);
  expect(repartos.at(-1)?.copias).toEqual([]);
});

test('una retícula de decenas de miles de copias cuesta lo mismo se mire desde donde se mire', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1200, height: 800 });
  await abrir(page);
  await page.addStyleTag({ content: 'figure { margin: 50px !important; width: 1100px; height: 700px }' });
  const cuentas = await page.evaluate(() => {
    window.escena.retirar();
    // Aquí solo se cuentan. Sin tarjeta, pintar tantos deja al navegador ocupado varios minutos.
    const { gl } = window.motor;
    const pinta = gl.drawElementsInstanced.bind(gl);
    gl.drawElementsInstanced = () => undefined;
    const LADO = 256;
    const cuentas = [40, 80, 160, 400].flatMap((distancia) =>
      [0, 90, 200].map((grados) => {
        const escena = window.motor.montar(document.querySelector('figure') ?? document.body, {
          metros: 1e-3,
          pose: { mira: [0, 0, 0], distancia, grados, altura: 26 },
          solidos: [
            {
              id: 'vasos',
              forma: 'vaso',
              en: [-LADO / 2, 0, -LADO / 2],
              mide: [0.7, 3, 0.7],
              pared: 0.07,
              material: 'cobre',
              copias: { cuantas: [LADO, 1, LADO], paso: [1, 1, 1] },
            },
          ],
        });
        escena.fijar({ levanta: 1, materia: 1, sombra: 0 });
        escena.pintar({ muestras: 1 });
        const { triangulos } = window.motor.cuentas;
        escena.retirar();
        return { distancia, grados, triangulos };
      }),
    );
    gl.drawElementsInstanced = pinta;
    return cuentas;
  });
  for (const { distancia, grados, triangulos } of cuentas) {
    const donde = `a ${String(distancia)} de distancia y ${String(grados)} grados`;
    // De cerca, las que se ven separadas tienen cuerpo. Todas serían nueve millones de triángulos.
    if (distancia < 200) expect(triangulos, donde).toBeGreaterThan(20_000);
    else expect(triangulos, donde).toBeLessThan(1000);
    expect(triangulos, donde).toBeLessThan(2.5e6);
  }
});

test('entre las copias de una retícula grande, el suelo está en sombra por lejos que quede', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1000, height: 700 });
  await abrir(page);
  await page.addStyleTag({ content: 'figure { margin: 50px !important; width: 900px; height: 600px }' });
  const suelo = await page.evaluate(() => {
    window.escena.retirar();
    const { gl } = window.motor;
    const suelo = {
      id: 'suelo',
      forma: 'caja',
      en: [0, -1, 0],
      mide: [130, 1, 260],
      material: 'papel',
    } as const;
    const pilares = {
      id: 'pilares',
      forma: 'caja',
      en: [-64, 0, -128],
      mide: [0.6, 4, 0.6],
      material: 'electrodo',
      copias: { cuantas: [128, 1, 256], paso: [1, 1, 1] },
    } as const;
    // Se mira a lo largo de un pasillo entre dos filas, que se ve hasta el fondo.
    const PASILLO = 0.5;
    const claridades = (solidos: Montaje['solidos']): readonly number[] => {
      const escena = window.motor.montar(document.querySelector('figure') ?? document.body, {
        metros: 1e-3,
        pose: { mira: [PASILLO, 0, 0], distancia: 30, grados: 0, altura: 22 },
        solidos,
      });
      escena.fijar({ levanta: 1, materia: 1, sombra: 0 });
      escena.pintar({ muestras: 1 });
      const vistas = [0, -20, -40, -60].map((z) => {
        const { x, y } = escena.enLienzo(0, [PASILLO, 0, z]);
        const ancho = document.querySelector('canvas')?.clientWidth ?? 1;
        const punto = new Uint8Array(4);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        const lado = gl.drawingBufferWidth / ancho;
        gl.readPixels(
          Math.round(x * lado),
          gl.drawingBufferHeight - Math.round(y * lado),
          1,
          1,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          punto,
        );
        return punto[1] ?? 0;
      });
      escena.retirar();
      return vistas;
    };
    return { solo: claridades([suelo]), conPilares: claridades([suelo, pilares]) };
  });
  // En la primera posición manda el mapa del sol de siempre, y desde la tercera, el de lejos.
  const [cerca = 0, ...lejos] = suelo.conPilares;
  expect(Math.min(...suelo.solo), 'sin nada encima, le da la luz').toBeGreaterThan(cerca * 1.25);
  for (const uno of lejos)
    expect(uno, `entre los pilares: ${suelo.conPilares.join()}`).toBeLessThan(cerca * 1.1);
});

test('cuando se mueve una pieza, a la tarjeta solo va esa', async ({ page }) => {
  await abrir(page);
  const subidos = await page.evaluate(() => {
    const { gl } = window.motor;
    window.escena.retirar();
    const PIEZAS = 40;
    const NUMEROS = 26;
    const montaje = (alto: number): Montaje => ({
      metros: 1e-3,
      pose: { mira: [0, 1, 0], distancia: 60, grados: -20, altura: 40 },
      solidos: [
        ...Array.from({ length: PIEZAS }, (_, i) => ({
          id: `caja-${String(i)}`,
          forma: 'caja' as const,
          en: [i - PIEZAS / 2, i === 7 ? alto : 0, 0] as const,
          mide: [0.8, 1, 0.8] as const,
          material: 'cobre' as const,
        })),
        {
          id: 'chip',
          forma: 'caja',
          en: [0, 0, 5],
          mide: [6, 1, 6],
          material: 'resina',
          impresos: [{ texto: 'CHIP', en: [0, 0], cuerpo: 0.9, tinta: 'claro' }],
        },
      ],
    });
    const escena = window.motor.montar(document.querySelector('figure') ?? document.body, montaje(0));
    escena.fijar({ levanta: 1, materia: 1, sombra: 0 });
    escena.pintar({ muestras: 1 });
    const contar = (hacer: () => void): { numeros: number; imagenes: number; letras: number } => {
      const cuentas = { numeros: 0, imagenes: 0, letras: 0 };
      const trozo = gl.bufferSubData.bind(gl);
      const imagen = gl.texSubImage2D.bind(gl);
      const entero = gl.bufferData.bind(gl);
      gl.bufferSubData = (...dado: unknown[]) => {
        cuentas.numeros += Number(dado[4]) / NUMEROS;
        Reflect.apply(trozo, gl, dado);
      };
      gl.texSubImage2D = (...dado: unknown[]) => {
        cuentas.imagenes += 1;
        Reflect.apply(imagen, gl, dado);
      };
      gl.bufferData = (...dado: unknown[]) => {
        cuentas.letras += 1;
        Reflect.apply(entero, gl, dado);
      };
      hacer();
      Object.assign(gl, { bufferSubData: trozo, texSubImage2D: imagen, bufferData: entero });
      return cuentas;
    };
    return {
      nada: contar(() => {
        escena.pintar({ muestras: 1 });
      }),
      una: contar(() => {
        escena.poner(montaje(2), 'de-golpe');
        escena.pintar({ muestras: 1 });
      }),
    };
  });
  expect(subidos).toEqual({
    nada: { numeros: 0, imagenes: 0, letras: 0 },
    una: { numeros: 1, imagenes: 0, letras: 0 },
  });
});

test('la que se manda encender antes de que salga en el dibujo se enciende al salir', async ({ page }) => {
  await abrir(page);
  const encendidas = await page.evaluate(() => {
    const { escena } = window;
    const conTapa = (alto: number): Montaje => {
      const { solidos, ...resto } = window.montaje(0);
      const tapa = { id: 'tapa', pieza: 'tapa', forma: 'caja', material: 'resina' } as const;
      return { ...resto, solidos: [...solidos, { ...tapa, en: [0, 0.4, -2], mide: [2, alto, 2] }] };
    };
    escena.destacar(['tapa']);
    const antes = escena.hayDestacadas;
    escena.poner(conTapa(1), 'de-golpe');
    const alSalir = escena.hayDestacadas;
    escena.destacar([]);
    escena.poner(conTapa(2), 'de-golpe');
    return { antes, alSalir, yaNo: escena.hayDestacadas };
  });
  expect(encendidas).toEqual({ antes: false, alSalir: true, yaNo: false });
});

test('quieto deja de dibujar', async ({ page }) => {
  await abrir(page);
  await pinta(page, 0);
  const antes = await reposar(page);
  await page.waitForTimeout(400);
  expect(await imagenes(page)).toBe(antes);
});

test('sin movimiento, los mandos llegan de golpe, aunque se pida con la lámina ya abierta', async ({
  page,
}) => {
  await abrir(page);
  const alPedir = (levanta: number): Promise<number> =>
    page.evaluate((cuanto) => {
      window.escena.ir({ levanta: cuanto });
      return window.escena.mando('levanta').valor;
    }, levanta);
  await pinta(page, 0);
  expect(await alPedir(0.5)).toBeLessThan(0.5);
  // Lo que ya iba de camino también: en el primer fotograma que se pinta ha llegado.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect
    .poll(() => page.evaluate(() => window.escena.mando('levanta').valor), { timeout: 60_000 })
    .toBe(0.5);
  expect(await alPedir(1)).toBe(1);
});

test('al retirarse se lleva su lienzo y deja la página como estaba', async ({ page }) => {
  await abrir(page);
  await expect(page.locator('#lamina canvas')).toHaveCount(1);
  await page.evaluate(() => {
    window.escena.retirar();
  });
  await expect(page.locator('#lamina canvas')).toHaveCount(0);
  await expect(page.locator('#lamina')).toHaveCSS('position', 'static');
});

const imagenes = (pagina: Page): Promise<number> => pagina.evaluate(() => window.motor.cuentas.imagenes);
const pinta = (pagina: Page, masDe: number) =>
  expect.poll(() => imagenes(pagina), { timeout: 60_000 }).toBeGreaterThan(masDe);
/** Espera a que esté todo quieto y no se pinte nada más. Devuelve las imágenes que lleva. */
async function reposar(pagina: Page): Promise<number> {
  let antes = -1;
  const sigue = async (): Promise<boolean> => {
    const van = await imagenes(pagina);
    const acabado = van === antes && (await pagina.evaluate(() => window.motor.enReposo));
    antes = van;
    return !acabado;
  };
  await expect.poll(sigue, { timeout: 90_000, intervals: [400] }).toBe(false);
  return antes;
}

const SIN_MOTOR: readonly (readonly [string, (pagina: Page) => Promise<void>])[] = [
  ['sin WebGL2', (pagina) => cambiar(pagina, ['HTMLCanvasElement', 'getContext'], () => null)],
  // Es lo que hay aquí si nadie le dice que da igual.
  ['sin tarjeta gráfica', () => Promise.resolve()],
];
for (const [como, preparar] of SIN_MOTOR)
  test(`${como} no hay motor, y la página se queda como estaba`, async ({ page }) => {
    await preparar(page);
    await abrirConModulos(page, PAGINA);
    await expect(page.locator('body')).toHaveAttribute('data-listo', 'false');
    await expect(page.locator('canvas')).toHaveCount(0);
  });

test('mientras la tarjeta compila no pinta ni la hace esperar', async ({ page }) => {
  await page.addInitScript(() => {
    window.compilando = true;
    window.esperas = 0;
  });
  // El procesador compila sin esta extensión, que las tarjetas sí tienen: se hace como que está.
  await cambiar(page, ['WebGL2RenderingContext', 'getExtension'], (pedir, cual) =>
    cual === 'KHR_parallel_shader_compile' ? {} : pedir(cual),
  );
  await cambiar(page, ['WebGL2RenderingContext', 'getProgramParameter'], (preguntar, programa, que) => {
    const [ENLACE, ACABADO] = [0x8b82, 0x91b1];
    if (que === ACABADO) return !window.compilando;
    if (que === ENLACE && window.compilando) window.esperas += 1;
    return preguntar(programa, que);
  });
  await abrir(page);
  // Al mover el ratón se pregunta qué hay debajo en cada fotograma, también antes de que haya nada.
  const queHay = (): Promise<string | null | undefined> =>
    page.evaluate(() => window.escena.piezaEn(160, 115)?.pieza);
  for (let i = 0; i < 5; i += 1) {
    expect(await queHay()).toBeUndefined();
    await page.waitForTimeout(100);
  }
  expect(await page.evaluate(() => [window.motor.cuentas.imagenes, window.esperas])).toEqual([0, 0]);
  await page.evaluate(() => {
    window.compilando = false;
  });
  await pinta(page, 0);
  expect(await queHay()).toEqual(expect.any(String));
});

test('abierto y sin nada levantado ya compila, para que la primera imagen no espere', async ({ page }) => {
  await page.addInitScript(() => {
    window.enlaces = 0;
  });
  await cambiar(page, ['WebGL2RenderingContext', 'linkProgram'], (enlazar, programa) => {
    window.enlaces += 1;
    return enlazar(programa);
  });
  await conElProcesador(page);
  await abrirConModulos(
    page,
    `<script type="module">
      import { abrirMotor } from '#ui/motor/motor.ts';
      globalThis.motor = abrirMotor();
      document.body.dataset.listo = 'true';
    </script>`,
  );
  await expect(page.locator('body')).toHaveAttribute('data-listo', 'true');
  // Todos, también los del corte, y ahí se para.
  await expect.poll(() => page.evaluate(() => window.enlaces), { timeout: 30_000 }).toBe(15);
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => [window.enlaces, window.motor.cuentas.imagenes])).toEqual([15, 0]);
});

test('no encarga otra imagen a una tarjeta que no ha acabado la anterior', async ({ page }) => {
  await page.addInitScript(() => {
    window.ocupada = true;
  });
  await cambiar(page, ['WebGL2RenderingContext', 'getSyncParameter'], (preguntar, valla, que) => {
    const dicho = preguntar(valla, que);
    return window.ocupada ? WebGL2RenderingContext.UNSIGNALED : dicho;
  });
  await abrir(page);
  await pinta(page, 0);
  await page.waitForTimeout(500);
  expect(await imagenes(page)).toBe(1);
  await page.evaluate(() => {
    window.ocupada = false;
  });
  await pinta(page, 1);
});

test('con la pestaña oculta no pinta, y al volver sigue por donde iba', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(document, 'visibilityState', { get: () => (window.oculta ? 'hidden' : 'visible') });
  });
  const esconder = (oculta: boolean): Promise<void> =>
    page.evaluate((si) => {
      window.oculta = si;
      document.dispatchEvent(new Event('visibilitychange'));
    }, oculta);
  await abrir(page);
  await pinta(page, 0);
  await esconder(true);
  const [antes, donde] = await page.evaluate(() => {
    window.escena.ir({ levanta: 1 });
    return [window.motor.cuentas.imagenes, window.escena.mando('levanta').valor] as const;
  });
  await page.waitForTimeout(500);
  expect(
    await page.evaluate(() => [window.motor.cuentas.imagenes, window.escena.mando('levanta').valor]),
  ).toEqual([antes, donde]);
  await esconder(false);
  await pinta(page, antes);
});

test('al detenerla deja el dibujo en su sitio y no lo afina, y se puede levantar otra', async ({ page }) => {
  await abrir(page);
  await pinta(page, 0);
  const antes = await page.evaluate(() => {
    window.escena.detener();
    window.escena.ir({ levanta: 1 });
    return window.motor.cuentas.imagenes;
  });
  await page.waitForTimeout(500);
  expect(await imagenes(page)).toBe(antes);
  await expect(page.locator('#lamina canvas')).toHaveCount(1);
  await page.evaluate(() => {
    const figura = document.querySelector<HTMLElement>('#lamina');
    if (figura !== null) window.motor.montar(figura, window.montaje(0));
  });
  await pinta(page, antes);
});

test('si el navegador le quita la tarjeta, vuelve la estampa, y al tocar otra vez hay un motor nuevo', async ({
  page,
}) => {
  await abrir(page);
  await pinta(page, 0);
  await page.evaluate(() => {
    window.motor.gl.getExtension('WEBGL_lose_context')?.loseContext();
  });
  await expect(page.locator('body')).toHaveAttribute('data-perdida', 'true');
  await expect(page.locator('canvas')).toHaveCount(0);
  const esOtro = await page.evaluate(() => {
    // Quien la tenía levantada todavía puede pedirle algo, y retirarla.
    window.escena.ir({ levanta: 1 });
    window.escena.retirar();
    const [antes, figura] = [window.motor, document.querySelector<HTMLElement>('#lamina')];
    const otro = window.abrirMotor();
    if (otro === null || figura === null) return false;
    window.motor = otro;
    window.escena = otro.montar(figura, window.montaje(1));
    return otro !== antes;
  });
  expect(esOtro).toBe(true);
  await pinta(page, 0);
});

test('si a la tarjeta no le vale un programa, vuelve la estampa y no se intenta más', async ({ page }) => {
  await cambiar(page, ['WebGL2RenderingContext', 'shaderSource'], (escribir, sombreador, fuente) =>
    escribir(sombreador, `${String(fuente)}\n#error no puedo`),
  );
  const dicho = page.waitForEvent('pageerror');
  await abrir(page);
  await expect(page.locator('body')).toHaveAttribute('data-perdida', 'true');
  await expect(page.locator('canvas')).toHaveCount(0);
  expect((await dicho).message).toContain('no puedo');
  expect(await page.evaluate(() => window.abrirMotor())).toBeNull();
});

test('si a la tarjeta no le vale un programa del corte, solo se pierde el corte', async ({ page }) => {
  await cambiar(page, ['WebGL2RenderingContext', 'shaderSource'], (escribir, sombreador, fuente) => {
    const texto = String(fuente);
    const esDelCorte = texto.includes('#define CORTE') && texto.includes('out uvec4');
    return escribir(sombreador, esDelCorte ? `${texto}\n#error no puedo` : texto);
  });
  const dicho = page.waitForEvent('pageerror');
  await abrir(page);
  expect((await dicho).message).toContain('no puedo');
  await page.evaluate(() => window.escena.fijar({ levanta: 1, materia: 1, corte: 1 }));
  const van = await imagenes(page);
  await pinta(page, van);
  expect(
    await page.evaluate(() => [
      window.motor.sinCorte,
      window.escena.plano(0, 'siempre'),
      window.motor.gl.getError(),
    ]),
  ).toEqual([true, null, 0]);
  await expect(page.locator('canvas')).toHaveCount(1);
  await expect(page.locator('body')).not.toHaveAttribute('data-perdida');
});

test('lo que hace falta para cortar se compila antes que afinar la imagen', async ({ page }) => {
  await page.addInitScript(() => {
    window.trabajo = [];
  });
  await cambiar(page, ['WebGL2RenderingContext', 'linkProgram'], (enlazar, programa) => {
    // Las imágenes que llevaba pintadas al encargar cada programa. Mientras se crea el motor, ninguna.
    window.trabajo.push('motor' in window ? window.motor.cuentas.imagenes : 0);
    return enlazar(programa);
  });
  await abrir(page);
  await reposar(page);
  const alEncargarlos = await page.evaluate(() => window.trabajo);
  expect(alEncargarlos.length).toBeGreaterThan(12);
  const alEncargarElUltimo = Math.max(...alEncargarlos);
  expect(alEncargarElUltimo).toBeLessThan(4);
  // Cuántas hacen falta para afinar depende de lo rápida que sea la tarjeta, pero son casi todas.
  expect(await imagenes(page)).toBeGreaterThan(2 * alEncargarElUltimo);
});

for (const { quien, ocupada } of [
  { quien: 'la página', ocupada: false },
  { quien: 'la tarjeta', ocupada: true },
])
  test(`si la que va despacio es ${quien}, la nitidez ${ocupada ? 'baja' : 'se queda'}`, async ({ page }) => {
    await page.addInitScript((lenta) => {
      window.ocupada = lenta;
      window.esperas = 0;
    }, ocupada);
    // Ocupada, la primera vez que se le pregunta por una imagen dice que aún no está.
    await cambiar(page, ['WebGL2RenderingContext', 'getSyncParameter'], () => {
      window.esperas += 1;
      return window.ocupada && window.esperas % 2 === 1
        ? WebGL2RenderingContext.UNSIGNALED
        : WebGL2RenderingContext.SIGNALED;
    });
    await abrir(page);
    await pinta(page, 0);
    const ancho = await page.evaluate(() => {
      window.escena.fijar({ levanta: 1 });
      // De lado a lado sin parar. Con el procesador, cada imagen tarda bastante más de lo que pide una pantalla.
      let lado = 1;
      setInterval(() => window.escena.ir({ gira: (lado = -lado) * 30 }), 90);
      return window.motor.lienzo.width;
    });
    const van = await imagenes(page);
    await expect.poll(() => imagenes(page), { timeout: 100_000 }).toBeGreaterThan(van + 45);
    const ahora = await page.evaluate(() => window.motor.lienzo.width);
    if (ocupada) expect(ahora).toBeLessThan(ancho * 0.85);
    else expect(ahora).toBe(ancho);
  });

/** Cuenta en la página lo que se crea en la tarjeta y no se borra. */
async function contarLoCreado(pagina: Page): Promise<void> {
  await pagina.addInitScript(() => {
    window.sinBorrar = 0;
  });
  for (const cosa of ['Buffer', 'VertexArray', 'Texture', 'Framebuffer', 'Renderbuffer']) {
    await cambiar(pagina, ['WebGL2RenderingContext', `create${cosa}`], (crear) => {
      window.sinBorrar += 1;
      return crear();
    });
    await cambiar(pagina, ['WebGL2RenderingContext', `delete${cosa}`], (borrar, una) => {
      if (una !== null) window.sinBorrar -= 1;
      return borrar(una);
    });
  }
}

test('al levantar otra, el dueño de la primera se entera, y de la primera no queda nada', async ({
  page,
}) => {
  await contarLoCreado(page);
  await abrir(page);
  await page.addStyleTag({ content: '#otra { width: 200px; height: 150px; margin: 0 60px }' });
  await pinta(page, 0);
  const visto = await page.evaluate(() => {
    const { motor, escena, montaje } = window;
    const sola = window.sinBorrar;
    const otra = document.createElement('figure');
    otra.id = 'otra';
    document.body.append(otra);
    let avisos = 0;
    escena.alPerder = () => {
      avisos += 1;
      // Quien la tenía puede retirarla al enterarse.
      escena.retirar();
    };
    // Si el montaje nuevo está mal escrito, la primera se queda.
    const [suelto = null] = montaje(0).solidos;
    let error = '';
    try {
      if (suelto !== null) motor.montar(otra, { ...montaje(0), solidos: [suelto, suelto] });
    } catch (fallo) {
      error = String(fallo);
    }
    const trasElError = [avisos, window.sinBorrar - sola, escena.cajaDe('chip') !== null];
    motor.montar(otra, montaje(1), { margen: 0.2 });
    return { error, trasElError, avisos, sola };
  });
  expect(visto.error).toContain('placa');
  expect(visto.trasElError).toEqual([0, 0, true]);
  expect(visto.avisos).toBe(1);
  // La primera ya no puede hacer nada, ni que la segunda se pinte otra vez.
  const antes = await reposar(page);
  const vacia = await page.evaluate((sola) => {
    const { escena, montaje } = window;
    escena.ir({ levanta: 1 });
    escena.destacar(['chip']);
    escena.poner(montaje(0));
    escena.pintar({ muestras: 1 });
    return [escena.piezaEn(100, 100), escena.cajaDe('chip'), window.sinBorrar - sola];
  }, visto.sola);
  expect(vacia).toEqual([null, null, 0]);
  await page.waitForTimeout(300);
  expect(await imagenes(page)).toBe(antes);
  await expect(page.locator('#otra canvas')).toHaveCount(1);
  await expect(page.locator('#lamina canvas')).toHaveCount(0);
});

for (const margen of [0.3, 'ventana'] as const)
  test(`con margen ${String(margen)}, el lienzo se recoloca si cambian la ventana, el desplazamiento o la densidad`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 520, height: 300 });
    await page.addInitScript(() => {
      const deVerdad = matchMedia.bind(window);
      window.matchMedia = (consulta) => {
        const lista = deVerdad(consulta);
        if (consulta.includes('resolution')) window.densidad = lista;
        return lista;
      };
    });
    await abrir(page);
    // La ilustración mide siempre lo mismo.
    await page.addStyleTag({ content: 'body { height: 2000px }' });
    await page.evaluate((cual) => {
      const figura = document.querySelector<HTMLElement>('#lamina');
      if (figura !== null) window.escena = window.motor.montar(figura, window.montaje(1), { margen: cual });
    }, margen);
    const lienzo = (): Promise<Record<string, number>> =>
      page.evaluate(() => {
        const { x, y, width, height } = window.motor.lienzo.getBoundingClientRect();
        const { scrollWidth, clientWidth } = document.documentElement;
        return {
          x,
          y,
          width,
          height,
          sobra: scrollWidth - clientWidth,
          puntos: window.motor.lienzo.width / width,
        };
      });
    const enTodaLaVentana = (width: number, height: number): Record<string, number> =>
      margen === 'ventana' ? { x: 0, y: 0, width, height } : {};
    // Quieta, ya no se mide en cada imagen: se tiene que enterar.
    await reposar(page);
    expect(await lienzo()).toMatchObject({ sobra: 0, puntos: 1, ...enTodaLaVentana(520, 300) });
    await page.setViewportSize({ width: 270, height: 400 });
    await expect.poll(lienzo).toMatchObject({ sobra: 0, puntos: 1, ...enTodaLaVentana(270, 400) });
    await reposar(page);
    await page.evaluate(() => {
      scrollTo(0, 60);
    });
    await expect.poll(lienzo).toMatchObject(enTodaLaVentana(270, 400));
    await reposar(page);
    const cdp = await page.context().newCDPSession(page);
    for (const densidad of [2, 1.5]) {
      await cdp.send('Emulation.setDeviceMetricsOverride', {
        width: 270,
        height: 400,
        deviceScaleFactor: densidad,
        mobile: false,
      });
      // Con esta orden Chrome cambia la densidad y no avisa, como sí hace al llevar la ventana a otra pantalla.
      await page.evaluate(() => window.densidad.dispatchEvent(new Event('change')));
      await reposar(page);
      expect((await lienzo())['puntos']).toBeCloseTo(densidad, 1);
    }
  });

/** Un reloj en el que todo tarda: cada trozo llena su fotograma, como en un equipo muy lento. */
async function conRelojLento(pagina: Page): Promise<void> {
  await pagina.addInitScript(() => {
    let reloj = 0;
    performance.now = () => (reloj += 5);
  });
}

test('crear el motor y preparar la primera imagen se reparte en muchos ratos, y la página sigue entre uno y otro', async ({
  page,
}) => {
  await conRelojLento(page);
  await page.addInitScript(() => {
    window.trabajo = [];
  });
  for (const encargo of ['bufferData', 'createVertexArray', 'texStorage2D', 'texSubImage2D', 'linkProgram'])
    await cambiar(page, ['WebGL2RenderingContext', encargo], (hacer, ...orden) => {
      // Lo que se encarga de una vez, hasta que se devuelve el turno a la página, es un rato.
      if (window.enUnRato !== true) {
        window.enUnRato = true;
        window.trabajo.push(0);
        queueMicrotask(() => {
          window.enUnRato = false;
        });
      }
      window.trabajo.push((window.trabajo.pop() ?? 0) + 1);
      return hacer(...orden);
    });
  await abrir(page);
  await pinta(page, 0);
  const visto = await page.evaluate(() => {
    const encargos = (): number => window.trabajo.reduce((a, b) => a + b, 0);
    const { trabajo } = window;
    const figura = document.querySelector<HTMLElement>('#lamina');
    const [antes, ratos, elMayor] = [encargos(), trabajo.length, Math.max(...trabajo)];
    window.escena.retirar();
    if (figura !== null) window.escena = window.motor.montar(figura, window.montaje(1));
    return {
      alLevantar: encargos() - antes,
      ratos,
      elMayor,
      total: antes,
    };
  });
  expect(visto.alLevantar, 'levantarla no le encarga nada a la tarjeta en ese momento').toBe(0);
  expect(visto.ratos).toBeGreaterThan(30);
  expect(visto.elMayor, `de ${String(visto.total)}`).toBeLessThan(visto.total / 8);
});

test('con la lámina ya tocada, prepararla no espera a que pase cada fotograma', async ({ page }) => {
  await conRelojLento(page);
  await abrir(page);
  await pinta(page, 0);
  const visto = await page.evaluate(async () => {
    const { motor } = window;
    const figura = document.querySelector<HTMLElement>('#lamina');
    if (figura === null) return null;
    window.escena.retirar();
    const deVerdad = requestAnimationFrame;
    const parados: FrameRequestCallback[] = [];
    const suelta = (): void => {
      for (const uno of parados.splice(0)) uno(0);
    };
    window.requestAnimationFrame = (hacer) => parados.push(hacer);
    // Que pase el que ya estuviera pedido. Si él pide otro, ese ya se queda parado.
    for (let i = 0; i < 3; i += 1) await new Promise((seguir) => void deVerdad(seguir));
    const [imagenes, trozos] = [motor.cuentas.imagenes, motor.cuentas.trozos];
    window.escena = motor.montar(figura, window.montaje(1), { margen: 0.2 });
    await new Promise((seguir) => setTimeout(seguir, 300));
    const sinFotogramas = motor.cuentas.trozos - trozos;
    // Con uno solo empieza a preparar, y acaba.
    suelta();
    for (let antes = -1; antes !== motor.cuentas.trozos;) {
      antes = motor.cuentas.trozos;
      await new Promise((seguir) => setTimeout(seguir, 200));
    }
    const [preparados, sinPintar] = [motor.cuentas.trozos - trozos, motor.cuentas.imagenes - imagenes];
    // La tarjeta puede estar todavía con lo último de la de antes, y entonces espera a otro.
    for (let i = 0; i < 50 && motor.cuentas.imagenes === imagenes; i += 1) {
      suelta();
      await new Promise((seguir) => setTimeout(seguir, 100));
    }
    window.requestAnimationFrame = deVerdad;
    suelta();
    return { sinFotogramas, preparados, sinPintar };
  });
  expect(visto).toMatchObject({ sinFotogramas: 0, sinPintar: 0 });
  expect(visto?.preparados).toBeGreaterThan(10);
  await pinta(page, await imagenes(page));
});

test('si se cierra a mitad de la preparación, se cancela y no deja nada, y se puede levantar otra', async ({
  page,
}) => {
  await conRelojLento(page);
  await contarLoCreado(page);
  await abrir(page);
  await pinta(page, 0);
  const visto = await page.evaluate(async () => {
    const { motor } = window;
    const figura = document.querySelector<HTMLElement>('#lamina');
    if (figura === null) return null;
    const fotograma = (): Promise<number> => new Promise((seguir) => void requestAnimationFrame(seguir));
    /** Lo que tarda en volver el turno: entre dos ratos de los del motor cabe uno de estos. */
    const { port1, port2 } = new MessageChannel();
    const turno = (): Promise<unknown> =>
      new Promise((seguir) => {
        port1.onmessage = seguir;
        port2.postMessage(null);
      });
    const levantar = (): Escena => motor.montar(figura, window.montaje(1), { margen: 0.2 });
    window.escena.retirar();
    // Lo que falte por compilar es de todas, y sigue aunque no haya nada levantado: se espera a que acabe.
    for (let antes = -1; antes !== motor.cuentas.trozos;) {
      antes = motor.cuentas.trozos;
      for (let i = 0; i < 5; i += 1) await fotograma();
    }
    const [vacia, desde] = [window.sinBorrar, motor.cuentas.trozos];
    // Una entera, para saber en cuántos trozos se prepara.
    const entera = levantar();
    const antes = motor.cuentas.imagenes;
    while (motor.cuentas.imagenes === antes) await fotograma();
    entera.retirar();
    const [trozos, imagenes] = [motor.cuentas.trozos - desde, motor.cuentas.imagenes];
    const restos: unknown[] = [];
    // Y se cierra después de cada uno de ellos.
    for (let cuantos = 0; cuantos < trozos; cuantos += 1) {
      const [escena, inicio] = [levantar(), motor.cuentas.trozos];
      while (motor.cuentas.trozos - inicio < cuantos) await turno();
      escena.retirar();
      const alCerrar = motor.cuentas.trozos;
      await fotograma();
      await fotograma();
      const quedan = window.sinBorrar - vacia;
      const lienzos = document.querySelectorAll('canvas').length;
      if (quedan !== 0 || lienzos !== 0 || motor.cuentas.trozos !== alCerrar)
        restos.push({ cuantos, quedan, lienzos, sigue: motor.cuentas.trozos - alCerrar });
    }
    const pintadas = motor.cuentas.imagenes - imagenes;
    window.escena = levantar();
    return { trozos, restos, pintadas };
  });
  expect(visto?.trozos).toBeGreaterThan(10);
  expect(visto).toMatchObject({ restos: [], pintadas: 0 });
  await pinta(page, await imagenes(page));
  expect(await page.evaluate(() => window.motor.gl.getError())).toBe(0);
});

test.describe('al quitar una pieza', () => {
  /** El chip se va con su dado; el bote lo necesita, y la bola necesita al bote. A la fila solo le daba datos. */
  const FALTA: Falta = {
    seVan: ['chip', 'dado'],
    sueltas: [
      { relacion: 0, tipo: 'necesita', queda: 'bote', falta: 'chip' },
      { relacion: 2, tipo: 'alimenta', queda: 'fila', falta: 'chip' },
    ],
    caidas: [
      { pieza: 'bote', orden: 1, causa: { tipo: 'necesita', de: 'chip', relacion: 0 } },
      { pieza: 'bola', orden: 2, causa: { tipo: 'necesita', de: 'bote', relacion: 1 } },
    ],
  };
  /** Lo que hay puesto en el nivel de fuera, y lo apagada que está cada pieza. */
  const comoEsta = (pagina: Page): Promise<{ solidos: string[]; niveles: number; apagadas: number[] }> =>
    pagina.evaluate(() => {
      const { escena } = window;
      const apagada = (pieza: string): number =>
        Math.round((escena.cambiosDePiezas(true)?.[(escena.piezas.get(pieza) ?? 0) * 4 + 1] ?? 0) * 100) /
        100;
      return {
        solidos: [...(escena.vivos[0]?.vivos.values() ?? [])].flatMap(({ solido, sobra }) =>
          sobra ? [] : [solido.id],
        ),
        niveles: escena.vivos.length,
        apagadas: ['bote', 'bola', 'fila'].map(apagada),
      };
    });
  /** Deja pasar unos segundos de la lámina, sin esperarlos. */
  const pasan = (pagina: Page, segundos: number): Promise<void> =>
    pagina.evaluate((cuantos) => {
      window.escena.detener();
      for (let i = 0; i < cuantos * 60; i += 1) window.escena.avanzar(1 / 60);
    }, segundos);

  test('salen los hilos, se va con lo de dentro, y lo que la necesitaba se apaga por orden', async ({
    page,
  }) => {
    await abrir(page);
    await page.evaluate((falta) => {
      window.escena.quitar(falta);
      window.escena.detener();
    }, FALTA);
    await pasan(page, 0.5);
    const unida = await comoEsta(page);
    expect(unida.solidos).toEqual(expect.arrayContaining(['chip', 'dado', 'hilo-suelto/bote/chip']));
    expect(unida).toMatchObject({ niveles: 2, apagadas: [0, 0, 0] });
    await pasan(page, 0.7);
    const ida = await comoEsta(page);
    expect(ida.solidos).not.toEqual(expect.arrayContaining(['chip']));
    expect(ida.solidos).not.toEqual(expect.arrayContaining(['dado']));
    expect(ida.solidos).toEqual(
      expect.arrayContaining(['bote', 'hilo-suelto/bote/chip', 'hilo-suelto/fila/chip']),
    );
    expect(ida).toMatchObject({ niveles: 1, apagadas: [0, 0, 0] });
    await pasan(page, 0.6);
    const [bote = 0, bola = 1] = (await comoEsta(page)).apagadas;
    expect(bote).toBeGreaterThan(bola);
    await pasan(page, 3);
    expect((await comoEsta(page)).apagadas).toEqual([1, 1, 0]);
  });

  test('al devolverla vuelve todo, y si cambia el montaje mientras falta, sigue faltando', async ({
    page,
  }) => {
    await abrir(page);
    const alEmpezar = await comoEsta(page);
    await page.evaluate((falta) => window.escena.quitar(falta), FALTA);
    await pasan(page, 5);
    await page.evaluate(() => window.escena.poner(window.montaje(0.4)));
    await pasan(page, 5);
    expect((await comoEsta(page)).solidos).not.toEqual(expect.arrayContaining(['chip']));
    await page.evaluate(() => window.escena.quitar(null));
    await pasan(page, 5);
    const alFinal = await comoEsta(page);
    expect(alFinal.solidos.toSorted()).toEqual(alEmpezar.solidos.toSorted());
    expect(alFinal).toMatchObject({ niveles: 2, apagadas: [0, 0, 0] });
  });

  test('si se está mirando dentro, primero se sale', async ({ page }) => {
    await abrir(page);
    await page.evaluate((falta) => {
      window.escena.fijar({ hondura: 1 });
      window.escena.quitar(falta);
      window.escena.detener();
    }, FALTA);
    await pasan(page, 1);
    // Han pasado más segundos de los que tarda en levantarse, y todavía se está saliendo.
    expect(await comoEsta(page)).toMatchObject({ niveles: 2 });
    await pasan(page, 8);
    expect(await comoEsta(page)).toMatchObject({ niveles: 1, apagadas: [1, 1, 0] });
    expect(await page.evaluate(() => window.escena.mando('hondura'))).toMatchObject({ valor: 0, destino: 0 });
  });

  test('con menos movimiento, todo de una vez', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await abrir(page);
    await page.evaluate((falta) => {
      window.escena.quitar(falta);
      window.escena.avanzar(1 / 60);
    }, FALTA);
    const visto = await comoEsta(page);
    expect(visto.solidos).not.toEqual(expect.arrayContaining(['chip']));
    expect(visto).toMatchObject({ niveles: 1, apagadas: [1, 1, 0] });
  });

  test('lo que se apaga pierde el color', async ({ page }) => {
    await abrir(page);
    // Hasta la primera imagen no se sabe qué hay en cada punto.
    await pinta(page, 0);
    const color = (): Promise<number> =>
      page.evaluate(() => {
        const { escena, motor } = window;
        const { gl } = motor;
        escena.pintar({ muestras: 1 });
        const caja = escena.cajaDe('hilo');
        const marco = motor.lienzo.getBoundingClientRect();
        if (caja === null) return -1;
        const puntos = new Uint8Array(gl.drawingBufferWidth * gl.drawingBufferHeight * 4);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.readPixels(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight, gl.RGBA, gl.UNSIGNED_BYTE, puntos);
        const escala = gl.drawingBufferWidth / marco.width;
        let mayor = -1;
        // Solo donde se ve el hilo: en su caja también caben las piezas de al lado.
        for (let i = 1; i < 24; i += 1)
          for (let j = 1; j < 24; j += 1) {
            const [x, y] = [caja.left + (caja.width * i) / 24, caja.top + (caja.height * j) / 24];
            if (escena.piezaEn(x, y)?.pieza !== 'hilo') continue;
            const fila = gl.drawingBufferHeight - 1 - Math.round((y - marco.top) * escala);
            const en = (fila * gl.drawingBufferWidth + Math.round((x - marco.left) * escala)) * 4;
            const rgb = [puntos[en] ?? 0, puntos[en + 1] ?? 0, puntos[en + 2] ?? 0];
            mayor = Math.max(mayor, Math.max(...rgb) - Math.min(...rgb));
          }
        return mayor;
      });
    await page.evaluate(() => window.escena.fijar({ levanta: 1, materia: 1 }));
    await pasan(page, 1);
    const encendido = await color();
    await page.evaluate(() =>
      window.escena.quitar({
        seVan: ['bola'],
        sueltas: [],
        caidas: [{ pieza: 'hilo', orden: 1, causa: { tipo: 'necesita', de: 'bola', relacion: 0 } }],
      }),
    );
    await pasan(page, 5);
    const apagado = await color();
    expect(encendido).toBeGreaterThan(80);
    expect(apagado).toBeGreaterThanOrEqual(0);
    expect(apagado).toBeLessThan(encendido * 0.4);
  });
});
