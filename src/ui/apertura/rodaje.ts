/**
 * La película, puesta en la página: el motor pinta en el aire, encima del libro, lo que `pelicula.ts` dice de cada
 * instante. Empieza siendo el mismo dibujo que hay impreso, del tamaño del pliego, y se suelta de la hoja.
 */
import { abrirMotor } from '#ui/motor/motor.ts';
import { filmar } from './descenso.ts';
import { ESCALERA, LAMINA, LAMINA_DE_PIE, NIVEL, rodar } from './pelicula.ts';
import type { Cuadro } from './pelicula.ts';
import { limitar } from './montajes/utiles.ts';

export interface Giro {
  readonly gira: number;
  readonly sube: number;
}

export interface Rodaje {
  /** Pinta ese instante, girado lo que diga la mano. Devuelve lo que mide el cuadro de lado a lado, en metros. */
  readonly poner: (t: number, giro: Giro) => number;
  /** Prepara la vuelta al papel desde `t`: devuelve lo que hay que pintar de 0 a 1. */
  readonly posar: (t: number, giro: Giro) => (parte: number) => void;
  readonly piezaEn: (x: number, y: number) => string | null;
  /** Pinta ahora mismo lo último que se ha puesto, sin esperar a la siguiente imagen. */
  readonly pintarYa: () => void;
  /** Vuelve a medir la página. */
  readonly medir: () => void;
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

const mezclar = (a: number, b: number, f: number): number => a + (b - a) * f;

/** Crea el motor antes de que haga falta, para que la tecla responda al momento. */
export const calentar = (): void => {
  abrirMotor();
};

export function montarRodaje(escenario: HTMLElement, plancha: HTMLElement): Rodaje | null {
  const motor = abrirMotor();
  if (motor === null) return null;
  const figura = document.createElement('div');
  figura.className = 'escenario__lamina';
  escenario.append(figura);

  const dePie = plancha.dataset['plancha'] === 'de-pie';
  const lamina = dePie ? LAMINA_DE_PIE : LAMINA;
  // La misma viñeta que desvanece el grabado (`apertura.css`), en partes de la lámina.
  const vineta = dePie
    ? { x: 0.5, y: 0.52, rx: 0.96, ry: 0.56, firme: 60 }
    : { x: 0.72, y: 0.52, rx: 0.42, ry: 0.6, firme: 56 };
  let caja = plancha.getBoundingClientRect();
  let hoja = caja;
  let cuadroEn = rodar({ lamina, aspecto: 1, alto: 1 });
  const techo = esDeNoche(plancha) ? DE_NOCHE : 1;

  const medir = (): void => {
    caja = plancha.getBoundingClientRect();
    const ventana = plancha.closest('.hojas')?.getBoundingClientRect() ?? caja;
    hoja = new DOMRect(ventana.left, ventana.top, ventana.width, caja.bottom - ventana.top);
    Object.assign(figura.style, {
      left: `${caja.left}px`,
      top: `${caja.top}px`,
      width: `${caja.width}px`,
      height: `${caja.height}px`,
    });
    escenario.style.setProperty(
      '--centro',
      `${caja.left + vineta.x * caja.width}px ${caja.top + vineta.y * caja.height}px`,
    );
    escenario.style.setProperty('--radios', `${vineta.rx * caja.width}px ${vineta.ry * caja.height}px`);
    escenario.style.setProperty('--firme', `${vineta.firme}%`);
    cuadroEn = rodar({ lamina, aspecto: caja.width / caja.height, alto: caja.height });
  };
  medir();
  const escena = motor.montar(figura, cuadroEn(0).montaje, { margen: 'ventana' });

  /** Cuánto se ha salido de la página, de 0 a 1. Por abajo nunca pasa del pie, que sigue impreso. */
  const soltar = (cuanto: number): void => {
    const abajo = innerHeight - hoja.bottom;
    const lados = [hoja.top, innerWidth - hoja.right, abajo, hoja.left];
    // Primero ocupa la página entera y, cuando ya no se transparenta nada, sale del libro.
    const fuera = limitar(2 * cuanto - 1);
    escenario.style.setProperty(
      '--recorte',
      lados.map((lado, i) => `${mezclar(lado, i === 2 ? abajo : 0, fuera).toFixed(1)}px`).join(' '),
    );
    escenario.style.setProperty('--suelta', limitar(2 * cuanto).toFixed(3));
  };

  const pintar = (cuadro: Cuadro, { gira, sube }: Giro): void => {
    escena.poner(cuadro.montaje, 'de-golpe');
    const { camara } = cuadro;
    escena.fijar({
      camara: { ...camara, grados: camara.grados + gira, altura: camara.altura + sube },
      levanta: cuadro.levanta,
      materia: cuadro.materia,
      claridad: mezclar(cuadro.claridad, Math.min(cuadro.claridad, techo), cuadro.materia),
      desde: cuadro.desde,
      nivel: NIVEL.celdas,
      corte: cuadro.corte,
      gradosDeCorte: cuadro.gradosDeCorte,
    });
    soltar(cuadro.levanta);
  };

  return {
    poner: (t, giro) => {
      const cuadro = cuadroEn(t);
      pintar(cuadro, giro);
      return cuadro.ancho;
    },
    posar: (t, giro) => {
      const cuadro = cuadroEn(t);
      const vuelta = filmar(
        ESCALERA,
        [
          { t: 0, ...cuadro.camara },
          { t: 1, ...lamina },
        ],
        0,
      );
      const final = cuadroEn(0);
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
        );
      };
    },
    piezaEn: (x, y) => escena.piezaEn(x, y)?.pieza ?? null,
    pintarYa: () => {
      escena.pintar({ muestras: 8 });
    },
    medir,
    retirar: () => {
      escena.retirar();
      figura.remove();
    },
  };
}
