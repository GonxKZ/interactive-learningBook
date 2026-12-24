/**
 * Una suma por parejas dentro de cada subgrupo, vuelta a vuelta. Son 64 hilos, cada uno con su número, y el bucle hace
 * que cada hilo sume lo que lleva otro, a una distancia que se va partiendo por la mitad. Al final, el primero de cada
 * subgrupo añade lo suyo al total.
 *
 * De un número no se guarda el valor, sino de qué hilo era: así se sabe cuáles no han llegado al total.
 */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Motor, PiezaViva, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';

export const HILOS = 64;

/** Los unos que suma la página web del capítulo: a cada 64 hilos les pasa lo mismo que a estos. */
const DE_LA_PAGINA = 65536;

/** Cuántos hilos van juntos. */
export type Ancho = 4 | 8 | 16 | 32 | 64;

export interface Configuracion {
  readonly ancho: Ancho;
  /** El bucle empieza en la mitad del subgrupo que haya. Si no, en 16, que es lo que vale para 32 hilos. */
  readonly pregunta: boolean;
}

export interface Hilo {
  /** De qué hilos son los números que lleva sumados. */
  readonly lleva: readonly number[];
  /** A quién le ha pedido el suyo en la última vuelta; `null` si no ha habido ninguna o si pidió uno que no existe. */
  readonly pide: number | null;
}

export interface Estado {
  readonly configuracion: Configuracion;
  readonly vueltas: number;
  readonly hilos: readonly Hilo[];
  /** De qué hilos son los números del total; `null` mientras no se ha sumado. */
  readonly total: readonly number[] | null;
}

export type Accion = { readonly tipo: 'vuelta' } | { readonly tipo: 'sumar' };

export type Suceso =
  | {
      readonly tipo: 'vuelta';
      readonly distancia: number;
      readonly hay: boolean;
      readonly piezas: readonly IdPieza[];
    }
  | {
      readonly tipo: 'sumado';
      readonly primeros: number;
      readonly total: number;
      readonly piezas: readonly IdPieza[];
    }
  | { readonly tipo: 'acabado' };

const hasta = (cuantos: number): readonly number[] => Array.from({ length: cuantos }, (_, i) => i);

export const idDeHilo = (numero: number): IdPieza => `hilo-${String(numero)}`;

/** Las distancias del bucle, de la primera a la última. */
export function distanciasDe({ ancho, pregunta }: Configuracion): readonly number[] {
  const primera = pregunta ? ancho / 2 : 16;
  return hasta(Math.log2(primera) + 1).map((vuelta) => primera / 2 ** vuelta);
}

/** El primero de su subgrupo, que es quien puede añadir lo suyo al total. */
export const esPrimero = (numero: number, { ancho }: Configuracion): boolean => numero % ancho === 0;

/** El hilo que está a esa distancia, si es de su subgrupo. */
function parejaDe(numero: number, distancia: number, ancho: Ancho): number | null {
  const carril = (numero % ancho) ^ distancia;
  return carril < ancho ? numero - (numero % ancho) + carril : null;
}

/** Los hilos cuyo número lleva ya el primero de algún subgrupo. */
export const recogidos = ({ configuracion, hilos }: Estado): readonly number[] =>
  hilos.filter((_, numero) => esPrimero(numero, configuracion)).flatMap(({ lleva }) => lleva);

const siguiente = ({ configuracion, vueltas, total }: Estado): Accion | null => {
  if (vueltas < distanciasDe(configuracion).length) return { tipo: 'vuelta' };
  return total === null ? { tipo: 'sumar' } : null;
};

function darVuelta(antes: Estado, distancia: number): Transicion<Estado, Suceso> {
  const { configuracion, vueltas, hilos } = antes;
  const estado: Estado = {
    ...antes,
    vueltas: vueltas + 1,
    hilos: hilos.map(({ lleva }, numero) => {
      const pide = parejaDe(numero, distancia, configuracion.ancho);
      return { pide, lleva: pide === null ? lleva : [...lleva, ...(hilos[pide]?.lleva ?? [])] };
    }),
  };
  const suceso: Suceso = {
    tipo: 'vuelta',
    distancia,
    hay: distancia < configuracion.ancho,
    piezas: cambiadas(antes, estado),
  };
  return { estado, sucesos: [suceso] };
}

function reducir(antes: Estado, accion: Accion): Transicion<Estado, Suceso> {
  const distancia = distanciasDe(antes.configuracion)[antes.vueltas];
  const toca = siguiente(antes);
  if (toca?.tipo !== accion.tipo) return { estado: antes, sucesos: [{ tipo: 'acabado' }] };
  if (distancia !== undefined) return darVuelta(antes, distancia);
  const total = recogidos(antes);
  const estado: Estado = { ...antes, total };
  const primeros = HILOS / antes.configuracion.ancho;
  return {
    estado,
    sucesos: [{ tipo: 'sumado', primeros, total: total.length, piezas: cambiadas(antes, estado) }],
  };
}

/** Con un espacio fino cada tres cifras, si son cinco o más. */
const conMillares = (numero: number): string =>
  numero < 10_000 ? String(numero) : String(numero).replace(/\B(?=(?:\d{3})+$)/gu, '\u202f');

const cuantos = (numero: number, uno: string, varios: string): string =>
  `${String(numero)} ${numero === 1 ? uno : varios}`;

function contarHilo({ configuracion, vueltas, hilos, total }: Estado, numero: number): string {
  const { ancho } = configuracion;
  const { lleva = [], pide = null } = hilos[numero] ?? {};
  const donde = `Es el ${String(numero % ancho)} de su subgrupo.`;
  const ultima = distanciasDe(configuracion)[vueltas - 1];
  if (total !== null) {
    if (esPrimero(numero, configuracion))
      return `${donde} Ha añadido al total ${cuantos(lleva.length, 'número', 'números')}.`;
    return total.includes(numero)
      ? `${donde} Lo que lleva se queda aquí, pero su número lo ha recogido el primero.`
      : `${donde} Su número no ha llegado al total, porque el primero de su subgrupo no lo lleva.`;
  }
  if (ultima === undefined) return `${donde} Todavía no ha pedido nada.`;
  return pide === null
    ? `${donde} Ha pedido lo que lleva el ${String((numero % ancho) ^ ultima)}, que no existe. Puede recibir cualquier cosa, y aquí ha sido un cero.`
    : `${donde} Ha sumado lo que llevaba el hilo ${String(pide)}.`;
}

function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  const { configuracion, vueltas, hilos, total } = estado;
  const comun = { id, padre: null, partes: [] } as const;
  if (id === 'bucle') {
    const distancias = distanciasDe(configuracion);
    const ahora = distancias[vueltas - 1];
    return {
      ...comun,
      nombre: 'El bucle',
      valor: ahora === undefined ? 'sin empezar' : `distancia ${String(ahora)}`,
      explicacion: configuracion.pregunta
        ? `Empieza en la mitad del subgrupo, que aquí es ${String(distancias[0])}.`
        : 'Empieza en 16, sea como sea el subgrupo. Es lo que hace falta para juntar 32 hilos.',
      relaciones: [],
    };
  }
  if (id === 'total')
    return {
      ...comun,
      nombre: 'Total',
      valor: total === null ? 'sin sumar' : `${String(total.length)} de ${String(HILOS)}`,
      explicacion:
        total === null
          ? 'Lo suman los primeros de cada subgrupo cuando acaba el bucle.'
          : total.length === HILOS
            ? 'Están los números de todos los hilos.'
            : `Faltan ${String(HILOS - total.length)}. Los tiene un hilo que no es el primero, y el programa no le pregunta.`,
      ...(total !== null && {
        cifras: [
          {
            nombre: `Con los ${conMillares(DE_LA_PAGINA)} unos de la página`,
            valor: conMillares((total.length * DE_LA_PAGINA) / HILOS),
            categoria: 'ilustracion',
          },
        ],
      }),
      relaciones: [],
    };
  const numero = hilos.findIndex((_, i) => idDeHilo(i) === id);
  const suyo = hilos[numero];
  if (suyo === undefined) return null;
  return {
    ...comun,
    nombre: `Hilo ${String(numero)}`,
    valor: `lleva ${cuantos(suyo.lleva.length, 'número', 'números')}`,
    explicacion: contarHilo(estado, numero),
    relaciones:
      total !== null || suyo.pide === null
        ? []
        : [
            {
              tipo: 'necesita',
              hacia: idDeHilo(suyo.pide),
              explicacion: 'Le acaba de leer lo que llevaba.',
            },
          ],
  };
}

const piezas = (): readonly IdPieza[] => ['bucle', ...hasta(HILOS).map(idDeHilo), 'total'];

const cambiadas = (antes: Estado, ahora: Estado): readonly IdPieza[] =>
  piezas().filter((id) => haCambiado(examinar(antes, id), examinar(ahora, id)));

function describir(accion: Accion, { configuracion, vueltas }: Estado): string {
  if (accion.tipo === 'sumar') return 'El primero de cada subgrupo añade lo suyo al total';
  const distancia = distanciasDe(configuracion)[vueltas] ?? 0;
  return `Cada hilo suma lo que lleva el que está a distancia ${String(distancia)}`;
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-tres-procesadores-en-una-maquina',
  iniciar: (configuracion) => ({
    configuracion,
    vueltas: 0,
    hilos: hasta(HILOS).map((numero) => ({ lleva: [numero], pide: null })),
    total: null,
  }),
  reducir,
  siguiente,
  describir,
  narrar: (suceso) => {
    switch (suceso.tipo) {
      case 'vuelta':
        return {
          texto: suceso.hay
            ? `Cada hilo suma lo que lleva el que está a distancia ${String(suceso.distancia)}.`
            : `Cada hilo pide lo que lleva el que está a distancia ${String(suceso.distancia)}, y en su subgrupo no hay nadie tan lejos.`,
          piezas: suceso.piezas,
        };
      case 'sumado':
        return {
          texto: `${suceso.primeros === 1 ? 'El primero del subgrupo añade' : `Los primeros de los ${String(suceso.primeros)} subgrupos añaden`} lo suyo al total, que queda en ${String(suceso.total)} de ${String(HILOS)}.`,
          piezas: suceso.piezas,
        };
      case 'acabado':
        return { texto: 'El kernel ha terminado.' };
    }
  },
  piezas,
  examinar,
  invariantes: [
    {
      nombre: 'nadie suma dos veces el mismo número',
      seCumple: ({ hilos }) => hilos.every(({ lleva }) => new Set(lleva).size === lleva.length),
    },
    {
      nombre: 'un hilo solo lleva números de los hilos de su subgrupo',
      seCumple: ({ configuracion: { ancho }, hilos }) =>
        hilos.every(({ lleva }, numero) =>
          lleva.every((otro) => Math.floor(otro / ancho) === Math.floor(numero / ancho)),
        ),
    },
    {
      nombre: 'si el bucle pregunta cuántos son, en el total están todos',
      seCumple: ({ configuracion, total }) =>
        !configuracion.pregunta || total === null || total.length === HILOS,
    },
  ],
};
