/**
 * La película, puesta en la página: el motor pinta en el aire, encima del libro, lo que `pelicula.ts` dice de cada
 * instante. Empieza siendo el mismo dibujo que hay impreso y ocurre dentro de la doble página, que hace de ventana.
 */
import { abrirMotor } from '#ui/motor/motor.ts';
import { filmar } from './descenso.ts';
import type { Linea } from './montajes/ordenador.ts';
import { imprimirPantalla } from './pantalla-impresa.ts';
import {
  BAJO_EL_TEXTO,
  DE_FRENTE,
  ESCALERA,
  LAMINA,
  LAMINA_DE_PIE,
  NIVEL,
  pantalla,
  rodar,
  VINETAS,
} from './pelicula.ts';
import type { Cuadro } from './pelicula.ts';

export interface Giro {
  readonly gira: number;
  readonly sube: number;
}

/** Cómo acaba la espera hasta la primera imagen. `perdido` es que la tarjeta no puede con ella. */
export type Arranque = 'listo' | 'retirado' | 'perdido';

export interface Rodaje {
  /**
   * El motor ya tiene compilado y armado todo lo que usa la película. Hasta entonces no pinta, así que si empezara antes
   * se quedaría quieta y luego daría un salto.
   */
  readonly listo: Promise<Arranque>;
  /** Si lo último que se ha puesto está todavía sin pintar, porque la tarjeta va con retraso. Lo siguiente puede esperar. */
  readonly vaTarde: () => boolean;
  /** Pinta ese instante, girado lo que diga la mano. Devuelve lo que mide el cuadro de lado a lado, en metros. */
  readonly poner: (t: number, giro: Giro) => number;
  /** Prepara la vuelta al papel desde `t`: devuelve lo que hay que pintar de 0 a 1. */
  readonly posar: (t: number, giro: Giro) => (parte: number) => void;
  readonly piezaEn: (x: number, y: number) => string | null;
  /** Pinta ahora mismo lo último que se ha puesto, sin esperar a la siguiente imagen. */
  readonly pintarYa: () => void;
  /** Vuelve a medir la página. Devuelve `false` si la lámina de la que salió ya no está en ella. */
  readonly medir: () => boolean;
  readonly retirar: () => void;
}

/** La luz de fuera, de noche. Con toda, salir de una página oscura a la mesa deslumbra. */
const DE_NOCHE = 0.45;

function esDeNoche(elemento: Element): boolean {
  const esquema = getComputedStyle(elemento).colorScheme;
  return esquema.includes('light')
    ? esquema.includes('dark') && matchMedia('(prefers-color-scheme: dark)').matches
    : esquema.includes('dark');
}

/** Lo que sobresale de cada renglón el papel que lleva debajo, y lo que se difumina su borde. Como en `apertura.css`. */
const PAPEL = { sobresale: 6.4, difumina: 4.4 } as const;

/** Una máscara de la ventana entera que deja sin pintar unos renglones y un poco de lo que tienen alrededor. */
function alrededorDe(renglones: readonly DOMRect[]): string {
  const { sobresale, difumina } = PAPEL;
  const huecos = renglones
    .map(
      ({ x, y, width, height }) =>
        `<rect x="${x - sobresale}" y="${y - sobresale}" width="${width + 2 * sobresale}" height="${height + 2 * sobresale}"/>`,
    )
    .join('');
  const todo = '<rect width="100%" height="100%"';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${innerWidth}" height="${innerHeight}"><filter id="d"><feGaussianBlur stdDeviation="${difumina}"/></filter><mask id="h">${todo} fill="#fff"/><g filter="url(#d)">${huecos}</g></mask>${todo} mask="url(#h)"/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

const mezclar = (a: number, b: number, f: number): number => a + (b - a) * f;

/** Crea el motor antes de que haga falta, para que la tecla responda al momento. */
export const calentar = (): void => {
  abrirMotor();
};

/** `alPerder` es que se ha quedado sin lienzo: el navegador le ha quitado la tarjeta, u otra lámina se ha levantado. */
export function montarRodaje(
  escenario: HTMLElement,
  plancha: HTMLElement,
  alPerder: () => void,
): Rodaje | null {
  const motor = abrirMotor();
  if (motor === null) return null;
  const figura = document.createElement('div');
  figura.className = 'escenario__lamina';
  escenario.append(figura);
  const impresa = imprimirPantalla(escenario);

  const dePie = plancha.dataset['plancha'] === 'de-pie';
  const lamina = dePie ? LAMINA_DE_PIE : LAMINA;
  const { en, radios, firme } = VINETAS[dePie ? 'de-pie' : 'ancha'];
  let caja = plancha.getBoundingClientRect();
  let hoja = caja;
  let cuadroEn = rodar({ lamina, aspecto: 1 });
  const techo = esDeNoche(plancha) ? DE_NOCHE : 1;

  /** A doble página, lo que hace falta para que la película no pase por encima del texto de entrada. */
  const junto = (): Readonly<Record<string, string>> => {
    const texto = document.querySelector('.paginas .pliego__entrada > span');
    if (texto === null) return {};
    const y = (parte: number): string => `${caja.top + parte * caja.height}px`;
    const izquierda = document.querySelector<HTMLElement>('.paginas .plancha[data-lado="izquierda"]');
    return {
      '--junto': `linear-gradient(90deg,transparent ${texto.getBoundingClientRect().right}px,#000 ${caja.left + 0.5 * caja.width}px)`,
      '--bajo-el-texto':
        (izquierda?.offsetWidth ?? 0) > 0
          ? `transparent ${y(BAJO_EL_TEXTO[0])},#000 ${y(BAJO_EL_TEXTO[1])}`
          : 'transparent 0 0',
      '--renglones': alrededorDe([...texto.getClientRects()]),
    };
  };

  const medir = (): boolean => {
    const nueva = plancha.getBoundingClientRect();
    if (nueva.width === 0) return false;
    caja = nueva;
    const ventana = plancha.closest('.hojas')?.getBoundingClientRect() ?? caja;
    const abajo = plancha.closest('.pliego__lamina')?.getBoundingClientRect().bottom ?? caja.bottom;
    hoja = new DOMRect(ventana.left, ventana.top, ventana.width, abajo - ventana.top);
    Object.assign(figura.style, {
      left: `${caja.left}px`,
      top: `${caja.top}px`,
      width: `${caja.width}px`,
      height: `${caja.height}px`,
    });
    // La película empieza y acaba desvaneciéndose como el grabado (`.grabado`, en `apertura.css`).
    const x = (parte: number): string => `${caja.left + parte * caja.width}px`;
    const y = (parte: number): string => `${caja.top + parte * caja.height}px`;
    const propiedades = {
      '--centro': `${x(en[0])} ${y(en[1])}`,
      '--radios': `${radios[0] * caja.width}px ${radios[1] * caja.height}px`,
      '--firme': `${firme * 100}%`,
      ...(!dePie && junto()),
    };
    for (const [cual, valor] of Object.entries(propiedades)) escenario.style.setProperty(cual, valor);
    for (const [cual, valor] of Object.entries({
      '--hoja-arriba': hoja.top,
      '--hoja-derecha': innerWidth - hoja.right,
      '--hoja-abajo': innerHeight - hoja.bottom,
      '--hoja-izquierda': hoja.left,
    }))
      escenario.style.setProperty(cual, `${valor.toFixed(1)}px`);
    impresa.medir(caja);
    cuadroEn = rodar({ lamina, aspecto: caja.width / caja.height });
    return true;
  };
  medir();
  const escena = motor.montar(figura, cuadroEn(0).montaje, { margen: 'ventana' });
  // Mientras se ve la película la página no se mueve, y su sombra la tapa ella misma.
  escena.fija = true;
  escena.fijar({ sombra: 0 });

  /** Cuánto tapa la página, de 0 a 1. De la página no sale: el canto, las tapas y las uñas se ven siempre. */
  const cubrir = (cuanto: number): void => {
    escenario.style.setProperty('--suelta', cuanto.toFixed(3));
    escenario.toggleAttribute('data-llena', cuanto >= 1);
  };

  let sinPintar = false;
  const pintar = (cuadro: Cuadro, { gira, sube }: Giro, escrito: readonly Linea[]): void => {
    sinPintar = true;
    escena.poner(cuadro.montaje, 'de-golpe');
    const camara = {
      ...cuadro.camara,
      grados: cuadro.camara.grados + gira,
      altura: cuadro.camara.altura + sube,
    };
    impresa.poner(escrito, camara, cuadro.materia);
    escena.fijar({
      camara,
      levanta: cuadro.levanta,
      materia: cuadro.materia,
      claridad: mezclar(cuadro.claridad, Math.min(cuadro.claridad, techo), cuadro.materia),
      desde: cuadro.desde,
      nivel: NIVEL.celdas,
      corte: cuadro.corte,
      gradosDeCorte: cuadro.gradosDeCorte,
    });
    cubrir(cuadro.levanta);
  };

  const espera = Promise.withResolvers<Arranque>();
  // Lo primero que se pide lleva el corte abierto, aunque no se vea: así, lo que hace falta para cortar se compila ahora,
  // con el grabado delante, y no a mitad de la bajada.
  pintar({ ...cuadroEn(0), corte: 0.5 }, { gira: 0, sube: 0 }, pantalla(0));
  escena.alPintar = () => {
    sinPintar = false;
    espera.resolve('listo');
  };
  escena.alPerder = () => {
    espera.resolve('perdido');
    alPerder();
  };

  return {
    listo: espera.promise,
    vaTarde: () => sinPintar,
    poner: (t, giro) => {
      const cuadro = cuadroEn(t);
      pintar(cuadro, giro, pantalla(t));
      return cuadro.ancho;
    },
    posar: (t, giro) => {
      const cuadro = cuadroEn(t);
      const vuelta = filmar(
        ESCALERA,
        [
          { t: 0, ...cuadro.camara },
          // De dentro del módulo se sale por donde se entró: de frente.
          ...(cuadro.camara.nivel >= NIVEL.modulo ? [{ t: 0.5, ...DE_FRENTE }] : []),
          { t: 1, ...lamina },
        ],
        0,
      );
      const final = cuadroEn(0);
      const [antes, despues] = [pantalla(t), pantalla(0)];
      return (parte) => {
        const queda = 1 - parte;
        // Lo de dentro se cierra a mitad de camino, cuando ya no se distingue.
        const base = parte < 0.5 ? cuadro : final;
        pintar(
          {
            ...base,
            camara: vuelta(parte),
            claridad: mezclar(cuadro.claridad, 1, parte),
            materia: cuadro.materia * queda,
            levanta: cuadro.levanta * queda,
          },
          { gira: giro.gira * queda, sube: giro.sube * queda },
          parte < 0.5 ? antes : despues,
        );
      };
    },
    piezaEn: (x, y) => escena.piezaEn(x, y)?.pieza ?? null,
    pintarYa: () => {
      escena.pintar({ muestras: 8 });
    },
    medir,
    retirar: () => {
      espera.resolve('retirado');
      escena.retirar();
      figura.remove();
      impresa.retirar();
    },
  };
}
