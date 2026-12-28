/**
 * Lo que tarda y pesa una página en Chrome. La carga la mide Lighthouse, con su perfil de ordenador. La respuesta se mide
 * usándola: se pasan hojas y se pulsa lo primero que haya, y cuenta el gesto que más tarda en verse.
 */
import { gzipSync } from 'node:zlib';
import { createServer } from 'node:net';
import { chromium } from '@playwright/test';
import type { Browser, Page } from '@playwright/test';
import lighthouse from 'lighthouse';
import deOrdenador from 'lighthouse/core/config/desktop-config.js';
import { mediana } from '../nucleo/presupuestos.ts';
import type { Medida, Notas } from '../nucleo/presupuestos.ts';

interface Carga extends Pick<Medida, 'pintura' | 'movimiento' | 'bloqueo'> {
  readonly notas: Notas;
  readonly reglas: readonly string[];
}
interface Uso extends Pick<Medida, 'respuesta' | 'codigo'> {
  /** En el orden en que se hacen. */
  readonly gestos: readonly Gesto[];
  readonly avisos: readonly string[];
}
interface Gesto {
  readonly cual: string;
  /** Milisegundos, o `null` si en esa página no hace nada. */
  readonly tarda: number | null;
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

/** Espera a que se vea lo que ha pedido el gesto, tarde lo que tarde, y a que la hoja acabe de pasar. */
async function dejarQueSeVea(pagina: Page): Promise<void> {
  await pagina.evaluate(
    () =>
      new Promise<void>((visto) => {
        requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(visto)));
      }),
  );
  await pagina.waitForTimeout(REPOSO);
}

/** Apunta lo que tarda cada gesto, y lo que haría falta mirar para saber que ha hecho algo. */
function vigilar(): void {
  // TypeScript no conoce todavía `durationThreshold`, y Chrome sí. Lo que tarda menos de 16 ms no se apunta.
  const que = { type: 'event', buffered: true, durationThreshold: 16 };
  const leer = () => ({
    hoja: document.querySelector('.paginas')?.scrollLeft ?? 0,
    foco: document.activeElement,
    escrito: document.activeElement instanceof HTMLInputElement ? document.activeElement.value : '',
  });
  let antes = leer();
  let pulsado = false;
  let tarda = 0;
  addEventListener('click', () => (pulsado = true), { capture: true });
  new PerformanceObserver((lista) => {
    for (const suceso of lista.getEntries())
      if (suceso instanceof PerformanceEventTiming && suceso.interactionId !== 0)
        tarda = Math.max(tarda, suceso.duration);
  }).observe(que);
  Object.assign(window, {
    /** Los milisegundos desde la última vez que se preguntó, o `null` si el gesto no ha hecho nada. */
    loQueHaTardado: (): number | null => {
      const ahora = leer();
      const algo =
        pulsado || ahora.hoja !== antes.hoja || ahora.foco !== antes.foco || ahora.escrito !== antes.escrito;
      const suyo = algo ? tarda : null;
      [antes, pulsado, tarda] = [ahora, false, 0];
      return suyo;
    },
  });
}

/** Lo primero que se puede pulsar de verdad: con letra, encendido y sin nada encima. */
function primerBoton(): { readonly x: number; readonly y: number; readonly dice: string } | null {
  // Los que no tienen letra son las esquinas de la hoja, y la de la izquierda lleva al capítulo de antes.
  for (const uno of document.querySelectorAll('button:enabled, summary')) {
    const { left, top, right, bottom, width, height } = uno.getBoundingClientRect();
    if (width === 0 || left < 0 || top < 0 || right > innerWidth || bottom > innerHeight) continue;
    const [x, y, dice] = [left + width / 2, top + height / 2, uno.textContent.trim()];
    if (dice !== '' && uno.contains(document.elementFromPoint(x, y)))
      return { x, y, dice: dice.slice(0, 40) };
  }
  return null;
}

async function usar(navegador: Browser, url: string): Promise<Uso> {
  const contexto = await navegador.newContext({ viewport: { width: 1350, height: 940 } });
  try {
    const pagina = await contexto.newPage();
    const pesos: Promise<number>[] = [];
    pagina.on('response', (respuesta) => {
      if (respuesta.request().resourceType() !== 'script') return;
      pesos.push(respuesta.body().then((cuerpo) => gzipSync(cuerpo).length));
    });
    const loQueLleva = async (): Promise<number> =>
      (await Promise.all(pesos)).reduce((suma, peso) => suma + peso, 0);
    // Sin tocar nada, y hasta que no se pida nada más: parte del código llega un momento después de abrirse.
    await pagina.goto(url, { waitUntil: 'networkidle' });
    const codigo = await loQueLleva();

    await pagina.evaluate(vigilar);
    const gestos: Gesto[] = [];
    const hacer = async (cual: string, gesto: () => Promise<void>): Promise<void> => {
      await gesto();
      await dejarQueSeVea(pagina);
      const tarda = await pagina.evaluate((): unknown => {
        const esPregunta = (algo: unknown): algo is () => unknown => typeof algo === 'function';
        const preguntar: unknown = Reflect.get(window, 'loQueHaTardado');
        return esPregunta(preguntar) ? preguntar() : undefined;
      });
      if (tarda === undefined)
        throw new Error(`«${cual}» se ha ido a otra página, y no se sabe lo que ha tardado`);
      gestos.push({ cual, tarda: typeof tarda === 'number' ? tarda : null });
    };
    // Adelante y atrás, sin llegar al final: en una página corta, seguir adelante abre la siguiente.
    for (const tecla of ['ArrowRight', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'Tab'])
      await hacer(tecla, () => pagina.keyboard.press(tecla));
    const trasPasar = (await loQueLleva()) - codigo;
    const buscador = pagina.locator('input[type="search"]:visible').first();
    if ((await buscador.count()) > 0) {
      await hacer('ir al buscador', () => buscador.click());
      await hacer('escribir en el buscador', () => pagina.keyboard.press('m'));
    }
    const boton = await pagina.evaluate(primerBoton);
    if (boton !== null) await hacer(`pulsar «${boton.dice}»`, () => pagina.mouse.click(boton.x, boton.y));
    const avisos = [
      ...(boton === null ? ['no hay nada que pulsar en la primera hoja'] : []),
      ...(trasPasar > 0 ? [`al pasar hojas llegan ${Math.round(trasPasar / 1000)} kB de código más`] : []),
    ];
    const tiempos = gestos.flatMap(({ tarda }) => tarda ?? []);
    return { codigo, respuesta: tiempos.length === 0 ? null : Math.max(...tiempos), gestos, avisos };
  } finally {
    await contexto.close();
  }
}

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
      const enMedio = (cual: 'pintura' | 'movimiento' | 'bloqueo') => mediana(cargas.map((una) => una[cual]));
      const notaDe = (cual: keyof Notas) => mediana(cargas.map(({ notas }) => notas[cual])) ?? 0;
      return {
        ...{
          pagina,
          veces,
          pintura: enMedio('pintura'),
          movimiento: enMedio('movimiento'),
          bloqueo: enMedio('bloqueo'),
        },
        respuesta: mediana(usos.map((uno) => uno.respuesta)),
        codigo: mediana(usos.map((uno) => uno.codigo)),
        detalles: [
          ...(usos[0]?.gestos ?? []).map(({ cual }, lugar) => {
            const suya = mediana(usos.map(({ gestos }) => gestos[lugar]?.tarda ?? null));
            return suya === null ? `${cual}: aquí no hace nada` : `${cual}: ${suya} ms`;
          }),
          ...new Set(usos.flatMap(({ avisos }) => avisos)),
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
