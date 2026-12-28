/**
 * Lo que tarda y pesa una página en Chrome. La carga la mide Lighthouse, con su perfil de ordenador. La respuesta se mide
 * usándola: se pasan hojas y se pulsa lo primero que haya, y cuenta el gesto que más tarda en verse.
 */
import { gzipSync } from 'node:zlib';
import { createServer } from 'node:net';
import { chromium } from '@playwright/test';
import type { Browser } from '@playwright/test';
import lighthouse from 'lighthouse';
import deOrdenador from 'lighthouse/core/config/desktop-config.js';
import { mediana } from '../nucleo/presupuestos.ts';
import type { Medida, Notas } from '../nucleo/presupuestos.ts';

interface Carga extends Pick<Medida, 'pintura' | 'movimiento' | 'bloqueo'> {
  readonly notas: Notas;
}
type Uso = Pick<Medida, 'respuesta' | 'codigo'>;

async function puertoLibre(): Promise<number> {
  const reserva = createServer();
  await new Promise<void>((listo) => reserva.listen(0, '127.0.0.1', listo));
  const donde = reserva.address();
  await new Promise((listo) => reserva.close(listo));
  if (donde === null || typeof donde === 'string') throw new Error('No hay ningún puerto libre');
  return donde.port;
}

export interface Medidor {
  readonly medir: (origen: string, pagina: string, veces: number) => Promise<Medida>;
  readonly cerrar: () => Promise<void>;
}

/** De 0 a 1 en Lighthouse, y de 0 a 100 como lo enseña. Sin nota, un cero: no se da por bueno lo que no se ha mirado. */
const nota = (sobreUno: number | null | undefined): number => Math.round((sobreUno ?? 0) * 100);

async function cargar(url: string, puerto: number): Promise<Carga> {
  const salida = await lighthouse(url, { port: puerto, logLevel: 'error', output: 'json' }, deOrdenador);
  if (salida === undefined) throw new Error(`Lighthouse no ha medido ${url}`);
  const { audits, categories, runtimeError } = salida.lhr;
  if (runtimeError !== undefined) throw new Error(`Lighthouse no ha medido ${url}: ${runtimeError.message}`);
  const de = (cual: string): number | null => audits[cual]?.numericValue ?? null;
  return {
    pintura: de('largest-contentful-paint'),
    movimiento: de('cumulative-layout-shift'),
    bloqueo: de('total-blocking-time'),
    notas: {
      rendimiento: nota(categories['performance']?.score),
      accesibilidad: nota(categories['accessibility']?.score),
      practicas: nota(categories['best-practices']?.score),
      buscadores: nota(categories['seo']?.score),
    },
  };
}

async function usar(navegador: Browser, url: string): Promise<Uso> {
  const contexto = await navegador.newContext({ viewport: { width: 1350, height: 940 } });
  try {
    const pagina = await contexto.newPage();
    const pesos: Promise<number>[] = [];
    let cargada = false;
    pagina.on('response', (respuesta) => {
      if (cargada || respuesta.request().resourceType() !== 'script') return;
      pesos.push(respuesta.body().then((cuerpo) => gzipSync(cuerpo).length));
    });
    await pagina.goto(url, { waitUntil: 'load' });
    cargada = true;
    const codigo = (await Promise.all(pesos)).reduce((suma, peso) => suma + peso, 0);

    await pagina.evaluate(() => {
      // TypeScript no conoce todavía `durationThreshold`, y Chrome sí.
      const que = { type: 'event', buffered: true, durationThreshold: 16 };
      const gestos = new Map<number, number>();
      Object.assign(window, { gestos });
      new PerformanceObserver((lista) => {
        for (const suceso of lista.getEntries()) {
          if (!(suceso instanceof PerformanceEventTiming) || suceso.interactionId === 0) continue;
          gestos.set(suceso.interactionId, Math.max(gestos.get(suceso.interactionId) ?? 0, suceso.duration));
        }
      }).observe(que);
    });
    for (const tecla of ['ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowLeft', 'Tab']) {
      await pagina.keyboard.press(tecla);
      await pagina.waitForTimeout(700);
    }
    // Lo primero que se pueda pulsar sin salir de la página.
    const primero = await pagina.evaluate(() => {
      const visible = [...document.querySelectorAll('button, summary')].find((uno) => {
        const { left, top, right, bottom, width } = uno.getBoundingClientRect();
        return width > 0 && left >= 0 && top >= 0 && right <= innerWidth && bottom <= innerHeight;
      });
      if (visible === undefined) return null;
      const { left, top, width, height } = visible.getBoundingClientRect();
      return { x: left + width / 2, y: top + height / 2 };
    });
    if (primero !== null) {
      await pagina.mouse.click(primero.x, primero.y);
      await pagina.waitForTimeout(700);
    }
    const respuesta = await pagina.evaluate(() => {
      const gestos: unknown = Reflect.get(window, 'gestos');
      // Lo que tarda menos de 16 ms no se apunta, y es la respuesta de un gesto que no se ha notado.
      return gestos instanceof Map ? Math.max(0, ...[...gestos.values()].map(Number)) : null;
    });
    return { codigo, respuesta };
  } finally {
    await contexto.close();
  }
}

const sinHuecos = (medidas: readonly (number | null)[]): readonly number[] =>
  medidas.filter((medida) => medida !== null);

export async function abrirMedidor(): Promise<Medidor> {
  const puerto = await puertoLibre();
  const navegador = await chromium.launch({ channel: 'chrome', args: [`--remote-debugging-port=${puerto}`] });
  return {
    medir: async (origen, pagina, veces) => {
      const cargas: Carga[] = [];
      const usos: Uso[] = [];
      // De una en una: dos a la vez se quitarían el procesador.
      for (let vez = 0; vez < veces; vez += 1) {
        cargas.push(await cargar(origen + pagina, puerto));
        usos.push(await usar(navegador, origen + pagina));
      }
      const enMedio = (cual: 'pintura' | 'movimiento' | 'bloqueo') =>
        mediana(sinHuecos(cargas.map((una) => una[cual])));
      const notaDe = (cual: keyof Notas) => mediana(cargas.map(({ notas }) => notas[cual])) ?? 0;
      return {
        ...{
          pagina,
          veces,
          pintura: enMedio('pintura'),
          movimiento: enMedio('movimiento'),
          bloqueo: enMedio('bloqueo'),
        },
        respuesta: mediana(sinHuecos(usos.map((uno) => uno.respuesta))),
        codigo: mediana(sinHuecos(usos.map((uno) => uno.codigo))),
        notas: {
          rendimiento: notaDe('rendimiento'),
          accesibilidad: notaDe('accesibilidad'),
          practicas: notaDe('practicas'),
          buscadores: notaDe('buscadores'),
        },
      };
    },
    cerrar: () => navegador.close(),
  };
}
