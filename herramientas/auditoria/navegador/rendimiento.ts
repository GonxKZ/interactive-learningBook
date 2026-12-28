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
  readonly reglas: readonly string[];
}
interface Uso extends Pick<Medida, 'respuesta' | 'codigo'> {
  /** Lo que ha tardado cada gesto, en el orden en que se hacen. */
  readonly gestos: readonly { readonly cual: string; readonly tarda: number }[];
}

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

/** Lo que se espera detrás de cada gesto: que la hoja acabe de pasar y que se sepa cuánto ha tardado el más lento. */
const REPOSO = 1500;

/** De 0 a 1 en Lighthouse, y de 0 a 100 como lo enseña. Sin nota, un cero: no se da por bueno lo que no se ha mirado. */
const nota = (sobreUno: number | null | undefined): number => Math.round((sobreUno ?? 0) * 100);

/** Una de cada muchas veces, Lighthouse pierde el principio de la grabación y no da ningún número. Entonces se repite. */
async function auditar(url: string, puerto: number, intentos = 3) {
  const salida = await lighthouse(url, { port: puerto, logLevel: 'error', output: 'json' }, deOrdenador);
  const fallo = salida === undefined ? 'no ha contestado' : salida.lhr.runtimeError?.message;
  if (salida !== undefined && fallo === undefined) return salida.lhr;
  if (intentos === 1) throw new Error(`Lighthouse no ha medido ${url}: ${fallo ?? ''}`);
  return auditar(url, puerto, intentos - 1);
}

async function cargar(url: string, puerto: number): Promise<Carga> {
  const { audits, categories } = await auditar(url, puerto);
  const de = (cual: string): number | null => audits[cual]?.numericValue ?? null;
  // Las del rendimiento son medidas, y ya se cuentan aparte.
  const reglas = Object.entries(categories).flatMap(([cual, { auditRefs }]) =>
    cual === 'performance'
      ? []
      : auditRefs.flatMap(({ id, weight }) => {
          const regla = audits[id];
          return weight > 0 && regla !== undefined && regla.score !== null && regla.score < 1
            ? [`${regla.title} (${id})`]
            : [];
        }),
  );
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
    reglas,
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
      Object.assign(window, { masLento: 0 });
      new PerformanceObserver((lista) => {
        for (const suceso of lista.getEntries()) {
          if (!(suceso instanceof PerformanceEventTiming) || suceso.interactionId === 0) continue;
          Object.assign(window, {
            masLento: Math.max(Number(Reflect.get(window, 'masLento')), suceso.duration),
          });
        }
      }).observe(que);
    });
    /** Lo que ha tardado en verse desde la última vez que se preguntó. Por debajo de 16 ms, Chrome no lo apunta. */
    const loMasLento = async (): Promise<number> => {
      await pagina.waitForTimeout(REPOSO);
      return pagina.evaluate(() => {
        const tarda = Number(Reflect.get(window, 'masLento'));
        if (Number.isNaN(tarda))
          throw new Error('El gesto se ha ido a otra página, y no se sabe lo que ha tardado');
        Object.assign(window, { masLento: 0 });
        return tarda;
      });
    };
    const gestos: { cual: string; tarda: number }[] = [];
    // Adelante y atrás, sin llegar al final: en una página corta, seguir adelante abre la siguiente.
    for (const tecla of ['ArrowRight', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'Tab']) {
      await pagina.keyboard.press(tecla);
      gestos.push({ cual: tecla, tarda: await loMasLento() });
    }
    // Lo primero que se pueda pulsar sin salir de la página. Los botones sin letra son las esquinas de la hoja: en la
    // primera página, la de la izquierda lleva al capítulo de antes.
    const primero = await pagina.evaluate(() => {
      const visible = [...document.querySelectorAll('button, summary')].find((uno) => {
        const { left, top, right, bottom, width } = uno.getBoundingClientRect();
        const seVe = width > 0 && left >= 0 && top >= 0 && right <= innerWidth && bottom <= innerHeight;
        return seVe && uno.textContent.trim() !== '';
      });
      if (visible === undefined) return null;
      const { left, top, width, height } = visible.getBoundingClientRect();
      return { x: left + width / 2, y: top + height / 2, dice: visible.textContent.trim().slice(0, 40) };
    });
    if (primero !== null) {
      await pagina.mouse.click(primero.x, primero.y);
      gestos.push({ cual: `pulsar «${primero.dice}»`, tarda: await loMasLento() });
    }
    const respuesta = Math.max(...gestos.map(({ tarda }) => tarda));
    return { codigo, respuesta, gestos };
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
        detalles: [
          ...(usos[0]?.gestos ?? []).map(({ cual }, lugar) => {
            const suyas = usos.flatMap(({ gestos }) => gestos[lugar]?.tarda ?? []);
            return `${cual}: ${mediana(suyas) ?? 0} ms`;
          }),
          ...new Set(cargas.flatMap(({ reglas }) => reglas)),
        ],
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
