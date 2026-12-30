/**
 * Abre el libro en Chrome y lo graba fotograma a fotograma, con el reloj de la página parado entre uno y otro. Así
 * una captura sale igual de fluida en una máquina rápida que en una cargada, y repetirla da lo mismo.
 */
import { chromium } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { animar, type Fotograma } from './animado.ts';

export const TEMAS = { claro: 'light', oscuro: 'dark' } as const;
export type Tema = keyof typeof TEMAS;

export interface Ventana {
  readonly ancho: number;
  readonly alto: number;
}

/** Lo que se le puede pedir a la cámara desde un guion. */
export interface Camara {
  readonly pagina: Page;
  /** Deja que pase el tiempo sin grabar. */
  readonly esperar: (milisegundos: number) => Promise<void>;
  /** Graba mientras algo se mueve. */
  readonly rodar: (milisegundos: number) => Promise<void>;
  /** Espera a que todo se quede quieto, con sus sombras ya afinadas, y lo deja puesto un rato. */
  readonly posar: (milisegundos: number) => Promise<void>;
  /**
   * Lleva el dedo a un sitio y toca. El dedo se dibuja encima, para que se entienda qué lo ha puesto en marcha.
   * `parte` dice en qué punto de su caja: `[0, 0]` arriba a la izquierda. Si no se dice, en el centro.
   */
  readonly tocar: (donde: Locator, parte?: readonly [number, number]) => Promise<void>;
}

/** Veinticinco fotogramas por segundo. */
const CADA = 40;
/** En movimiento no da tiempo a ver los detalles, y son los fotogramas que más abultan. */
const CALIDAD = { quieto: 0.84, enMarcha: 0.5 } as const;
/** Lo que tarda el motor en sumar las imágenes con las que afina las sombras, con holgura. */
const EN_POSAR = 1600;
/** Cuántos fotogramas tarda el dedo en llegar y en irse. */
const DEDO = { llega: 6, se: 8 } as const;

interface Visto {
  readonly imagen: string;
  readonly dedo: { readonly x: number; readonly y: number; readonly fuerza: number } | null;
  readonly calidad: number;
  readonly dura: number;
}

/** Adelanta el reloj de la página y, con él, las animaciones que lleva el propio navegador, que no miran ese reloj. */
async function adelantar(pagina: Page, milisegundos: number): Promise<void> {
  await pagina.clock.runFor(milisegundos);
  await pagina.evaluate((cuanto) => {
    for (const animacion of document.getAnimations()) {
      const fin = Number(animacion.effect?.getComputedTiming().endTime ?? 0);
      if (animacion.playState === 'running') animacion.pause();
      const va = Number(animacion.currentTime ?? 0) + cuanto;
      if (va >= fin) animacion.finish();
      else animacion.currentTime = va;
    }
  }, milisegundos);
}

/**
 * Reduce cada fotograma, le pinta el dedo y se queda con el trozo que ha cambiado desde el anterior. Lo hace Chrome, que
 * ya sabe leer un PNG y guardar un WebP. Va en una página aparte para no tocar la del libro.
 */
async function recortar(
  taller: Page,
  vistos: readonly Visto[],
  ancho: number,
): Promise<{ readonly fotogramas: readonly Fotograma[]; readonly alto: number }> {
  let alto = 0;
  const fotogramas: (Omit<Fotograma, 'dura'> & { dura: number })[] = [];
  for (const { imagen, dedo, calidad, dura } of vistos) {
    const trozo = await taller.evaluate(
      async ([datos, destino, toque, nitidez]) => {
        const cruda = new Image();
        cruda.src = `data:image/png;base64,${datos}`;
        await cruda.decode();
        const escala = destino / cruda.naturalWidth;
        const suAlto = Math.round(cruda.naturalHeight * escala);
        const lienzo = document.createElement('canvas');
        [lienzo.width, lienzo.height] = [destino, suAlto];
        const pincel = lienzo.getContext('2d', { alpha: false, willReadFrequently: true });
        if (pincel === null) throw new Error('Chrome no ha dado un lienzo');
        pincel.imageSmoothingQuality = 'high';
        pincel.drawImage(cruda, 0, 0, destino, suAlto);
        if (toque !== null) {
          const radio = (15 + 9 * (1 - toque.fuerza)) * (destino / 1440);
          pincel.globalAlpha = 0.28 * Math.min(1, toque.fuerza * 1.6);
          pincel.fillStyle = '#5b606b';
          pincel.beginPath();
          pincel.arc(toque.x * escala, toque.y * escala, radio, 0, 2 * Math.PI);
          pincel.fill();
          pincel.globalAlpha = Math.min(1, toque.fuerza * 1.6);
          for (const [color, grosor] of [
            ['#ffffff', 4],
            ['#5b606b', 1.8],
          ] as const) {
            [pincel.strokeStyle, pincel.lineWidth] = [color, grosor];
            pincel.stroke();
          }
          pincel.globalAlpha = 1;
        }
        const ahora = pincel.getImageData(0, 0, destino, suAlto).data;
        const antes: unknown = Reflect.get(globalThis, 'antes');
        Reflect.set(globalThis, 'antes', ahora);
        let [izquierda, arriba, derecha, abajo] = [destino, suAlto, -1, -1];
        for (let y = 0; y < suAlto; y++)
          for (let x = 0; x < destino; x++) {
            const sitio = 4 * (y * destino + x);
            const igual =
              antes instanceof Uint8ClampedArray &&
              [0, 1, 2].every(
                (color) => Math.abs((antes[sitio + color] ?? 0) - (ahora[sitio + color] ?? 0)) < 3,
              );
            if (igual) continue;
            if (x < izquierda) izquierda = x;
            if (x > derecha) derecha = x;
            if (y < arriba) arriba = y;
            if (y > abajo) abajo = y;
          }
        if (derecha < 0) return null;
        // El formato solo admite que un trozo empiece en un número par.
        izquierda -= izquierda % 2;
        arriba -= arriba % 2;
        const zona = { x: izquierda, y: arriba, ancho: derecha - izquierda + 1, alto: abajo - arriba + 1 };
        const recorte = document.createElement('canvas');
        [recorte.width, recorte.height] = [zona.ancho, zona.alto];
        recorte
          .getContext('2d', { alpha: false })
          ?.drawImage(lienzo, zona.x, zona.y, zona.ancho, zona.alto, 0, 0, zona.ancho, zona.alto);
        return { ...zona, suAlto, bytes: recorte.toDataURL('image/webp', nitidez).split(',')[1] ?? '' };
      },
      [imagen, ancho, dedo, calidad] as const,
    );
    const ultimo = fotogramas.at(-1);
    if (trozo === null) {
      if (ultimo !== undefined) ultimo.dura += dura;
      continue;
    }
    const { bytes, suAlto, ...zona } = trozo;
    alto = suAlto;
    fotogramas.push({ ...zona, dura, bytes: Uint8Array.from(Buffer.from(bytes, 'base64')) });
  }
  return { fotogramas, alto };
}

export interface Pedido {
  readonly servidor: string;
  readonly ruta: string;
  readonly tema: Tema;
  readonly ventana: Ventana;
  /** Cuánto mide de ancho la imagen que sale. */
  readonly ancho: number;
  readonly guion: (camara: Camara) => Promise<void>;
}

/** Hace una captura. Con un solo fotograma sale una imagen quieta. */
export async function capturar(
  pedido: Pedido,
): Promise<{ readonly bytes: Uint8Array; readonly cuantos: number }> {
  const navegador = await chromium.launch({
    channel: 'chrome',
    args: ['--use-angle=gl', '--enable-gpu', '--ignore-gpu-blocklist'],
  });
  try {
    const { ancho: width, alto: height } = pedido.ventana;
    const contexto = await navegador.newContext({
      viewport: { width, height },
      deviceScaleFactor: pedido.ancho > width ? 2 : 1,
      locale: 'es-ES',
      colorScheme: TEMAS[pedido.tema],
    });
    const pagina = await contexto.newPage();
    await pagina.clock.install();
    const respuesta = await pagina.goto(new URL(pedido.ruta, pedido.servidor).href, { waitUntil: 'load' });
    if (respuesta?.ok() !== true) throw new Error(`${pedido.ruta} no está en ${pedido.servidor}`);
    await pagina.evaluate(() => document.fonts.ready);
    // Hasta aquí el reloj ha ido solo. A partir de ahora solo anda cuando se le dice.
    await pagina.clock.pauseAt((await pagina.evaluate(() => Date.now())) + 3000);
    await adelantar(pagina, 1000);

    const vistos: Visto[] = [];
    const mirar = async (dedo: Visto['dedo'], dura: number, calidad: number): Promise<void> => {
      const imagen = (await pagina.screenshot({ animations: 'allow', caret: 'hide' })).toString('base64');
      vistos.push({ imagen, dedo, calidad, dura });
    };
    const escala = pedido.ancho > width ? 2 : 1;
    await pedido.guion({
      pagina,
      esperar: (milisegundos) => adelantar(pagina, milisegundos),
      rodar: async (milisegundos) => {
        for (let va = 0; va < milisegundos; va += CADA) {
          await adelantar(pagina, CADA);
          await mirar(null, CADA, CALIDAD.enMarcha);
        }
      },
      posar: async (milisegundos) => {
        await adelantar(pagina, EN_POSAR);
        await mirar(null, milisegundos, CALIDAD.quieto);
      },
      tocar: async (donde, [ancho, alto] = [0.5, 0.5]) => {
        const caja = await donde.boundingBox();
        if (caja === null) throw new Error('Lo que había que tocar no se ve');
        const [x, y] = [caja.x + caja.width * ancho, caja.y + caja.height * alto];
        const quieta = vistos.at(-1)?.imagen;
        for (let i = 1; i <= DEDO.llega; i++) {
          const dedo = { x: x * escala, y: y * escala, fuerza: i / DEDO.llega };
          if (quieta === undefined) await mirar(dedo, CADA, CALIDAD.quieto);
          else vistos.push({ imagen: quieta, dedo, calidad: CALIDAD.quieto, dura: CADA });
        }
        await pagina.mouse.click(x, y);
        for (let i = 1; i <= DEDO.se; i++) {
          await adelantar(pagina, CADA);
          await mirar({ x: x * escala, y: y * escala, fuerza: 1 - i / DEDO.se }, CADA, CALIDAD.enMarcha);
        }
      },
    });
    if (vistos.length === 0) await mirar(null, 0, CALIDAD.quieto);

    const taller = await contexto.newPage();
    const { fotogramas, alto } = await recortar(taller, vistos, pedido.ancho);
    const [unico] = fotogramas;
    if (unico !== undefined && fotogramas.length === 1) return { bytes: unico.bytes, cuantos: 1 };
    return { bytes: animar(fotogramas, { ancho: pedido.ancho, alto }), cuantos: fotogramas.length };
  } finally {
    await navegador.close();
  }
}
