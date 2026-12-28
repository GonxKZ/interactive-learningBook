/**
 * Los trabajos de un patrón, unidos por lo que necesita cada uno, y unos hilos que van cogiendo los que ya se pueden hacer. El
 * lector cambia el patrón y el número de hilos, y ve cuántos trabajan y cuántos esperan.
 */
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Escenario, Mesa, Motor, PiezaViva, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { acabaEn, GRAFOS, HILOS_COMO_MUCHO, laCadena, repartoDe, unoSolo } from './patrones.ts';
import type { Grafo, Patron, Trabajo, Turno } from './patrones.ts';

export interface Configuracion {
  readonly patron: Patron;
  readonly hilos: number;
}
export interface Estado extends Configuracion {
  /** Los momentos que han pasado. */
  readonly momento: number;
}

export type Accion = { readonly tipo: 'sigue' } | { readonly tipo: 'hilos'; readonly hilos: number };

export type Suceso =
  | { readonly tipo: 'pasa'; readonly queda: Estado }
  | { readonly tipo: 'hilos'; readonly hilos: number }
  | { readonly tipo: 'acabado' };

/* — Los nombres —————————————————————————————————————————————————————————————————— */

export const PATRON: Readonly<
  Record<Patron, { readonly nombre: string; readonly que: string; readonly explica: string }>
> = {
  tareas: {
    nombre: 'Tareas independientes',
    que: 'ocho fotos sueltas',
    explica: 'Ninguna foto necesita nada de otra, y con más hilos siempre se acaba antes.',
  },
  franjas: {
    nombre: 'Descomposición geométrica',
    que: 'una foto en ocho franjas',
    explica:
      'Una foto cortada en franjas. Para suavizar una hacen falta filas de las de al lado, ya limpias.',
  },
  mitades: {
    nombre: 'Divide y vencerás',
    que: 'ordenar una lista',
    explica: 'Se ordenan cuatro trozos y se mezclan de dos en dos. La última mezcla la hace un hilo solo.',
  },
  saltos: {
    nombre: 'Datos recursivos',
    que: 'cuántas fotos quedan detrás',
    explica:
      'Cada foto pregunta a otra, el doble de lejos en cada vuelta. En tres vueltas lo saben todas, con más sumas que contando de una en una.',
  },
  tuberia: {
    nombre: 'Tubería',
    que: 'leer, buscar y guardar',
    explica: 'Cada etapa va foto a foto. Todo va al paso de la más lenta, que es buscar.',
  },
  'tuberia-ancha': {
    nombre: 'Tubería, y varios buscan',
    que: 'leer, buscar y guardar',
    explica: 'Leer y guardar siguen yendo foto a foto, y buscar se reparte entre los que haya.',
  },
  eventos: {
    nombre: 'Coordinación por eventos',
    que: 'una noche con un punto nuevo',
    explica:
      'Lo que hay que hacer se va sabiendo según acaban otras cosas. Un trabajo no se ve hasta que hace falta.',
  },
};

const enHilos = (cuantos: number): string => (cuantos === 1 ? 'un hilo' : `${cuantos} hilos`);
export const enMomentos = (cuantos: number): string => (cuantos === 1 ? 'un momento' : `${cuantos} momentos`);

/* — Lo que se sabe de un estado —————————————————————————————————————————————————— */

export const elGrafo = ({ patron }: Configuracion): Grafo => GRAFOS[patron];
export const elReparto = ({ patron, hilos }: Configuracion): readonly Turno[] => repartoDe(patron, hilos);
export const elFinal = ({ patron, hilos }: Configuracion): number => acabaEn(patron, hilos);
export const haAcabado = (estado: Estado): boolean => estado.momento >= elFinal(estado);

/** Los que han tenido un hilo encima en el último momento. */
export const enMarcha = (estado: Estado): readonly Turno[] =>
  elReparto(estado).filter(({ desde, hasta }) => desde < estado.momento && hasta >= estado.momento);

export type Como = 'espera' | 'sin-saber' | 'se-puede' | 'en-marcha' | 'acabado';
export function comoVa(estado: Estado, trabajo: number): Como {
  const reparto = elReparto(estado);
  const acabado = (uno: number): boolean =>
    reparto.some((turno) => turno.trabajo === uno && turno.hasta <= estado.momento);
  if (acabado(trabajo)) return 'acabado';
  if (reparto.some((uno) => uno.trabajo === trabajo && uno.desde < estado.momento)) return 'en-marcha';
  if (elGrafo(estado)[trabajo]?.necesita.every(acabado) === true) return 'se-puede';
  return estado.patron === 'eventos' ? 'sin-saber' : 'espera';
}
/** Por eventos, un trabajo no existe hasta que algo lo pone en marcha. */
export const seSabe = (estado: Estado, trabajo: number): boolean => comoVa(estado, trabajo) !== 'sin-saber';
/** Lo que dura la cadena más larga, si ya se conocen todos los trabajos. */
export const loMinimo = (estado: Estado): number | null =>
  estado.patron === 'eventos' && !haAcabado(estado) ? null : laCadena(elGrafo(estado)).dura;
/** «trabajan 2 de 4». */
export const cuantosTrabajan = (estado: Estado): string =>
  estado.momento === 0 ? enHilos(estado.hilos) : `trabajan ${enMarcha(estado).length} de ${estado.hilos}`;

/** Los momentos que lleva hechos un trabajo. */
export function lleva(estado: Estado, trabajo: number): number {
  const suyo = elReparto(estado).find((uno) => uno.trabajo === trabajo);
  return suyo === undefined ? 0 : Math.max(0, Math.min(suyo.hasta, estado.momento) - suyo.desde);
}

/** «2,2 veces antes que uno solo». */
export function comparado({ patron, hilos }: Configuracion): string {
  const [solo, tarda] = [unoSolo(patron), acabaEn(patron, hilos)];
  if (tarda > solo) return 'después que uno solo';
  if (tarda === solo) return 'a la vez que uno solo';
  return `${(solo / tarda).toFixed(1).replace(',0', '').replace('.0', '').replace('.', ',')} veces antes que uno solo`;
}

/* — Lo que puede pasar —————————————————————————————————————————————————————— */

function reducir(estado: Estado, accion: Accion): Transicion<Estado, Suceso> {
  if (accion.tipo === 'hilos') {
    const hilos = Math.min(HILOS_COMO_MUCHO, Math.max(1, accion.hilos));
    return { estado: { ...estado, hilos, momento: 0 }, sucesos: [{ tipo: 'hilos', hilos }] };
  }
  if (haAcabado(estado)) return { estado, sucesos: [{ tipo: 'acabado' }] };
  const queda: Estado = { ...estado, momento: estado.momento + 1 };
  return { estado: queda, sucesos: [{ tipo: 'pasa', queda }] };
}

function narrarMomento(estado: Estado): string {
  const { momento, hilos, patron } = estado;
  const grafo = elGrafo(estado);
  const trabajan = enMarcha(estado);
  const acaban = trabajan
    .filter(({ hasta }) => hasta === momento)
    .map(({ trabajo }) => grafo[trabajo]?.hace ?? '');
  const parados = hilos - trabajan.length;
  const que =
    acaban.length === 0
      ? `${trabajan.length === 1 ? 'Sigue un hilo' : `Siguen ${enHilos(trabajan.length)}`} con lo suyo.`
      : acaban.length === 1
        ? `Se acaba de ${acaban.join('')}.`
        : `Se acaban ${acaban.length} trabajos.`;
  const quedaPorEmpezar = elReparto(estado).some(({ desde }) => desde >= momento);
  const quien =
    parados === 0
      ? ''
      : ` ${parados === 1 ? 'Hay un hilo parado' : `Hay ${enHilos(parados)} parados`}, porque ${
          quedaPorEmpezar ? 'lo que queda espera a otros' : 'ya no queda nada por empezar'
        }.`;
  return haAcabado(estado)
    ? `${que} Acaba en ${momento}, y uno solo tardaría ${unoSolo(patron)}.`
    : `${que}${quien}`;
}

/* — Las piezas ——————————————————————————————————————————————————————————————— */

const COMO: Readonly<Record<Como, string>> = {
  espera: 'espera a otros',
  'sin-saber': 'no se sabe',
  'se-puede': 'ya se puede hacer',
  'en-marcha': 'en marcha',
  acabado: 'acabado',
};

function examinarTrabajo(estado: Estado, trabajo: number, { id, hace, dura, necesita }: Trabajo): PiezaViva {
  const grafo = elGrafo(estado);
  const como = comoVa(estado, trabajo);
  return {
    id: `trabajo/${id}`,
    padre: 'trabajos',
    nombre: hace.charAt(0).toUpperCase() + hace.slice(1),
    valor: COMO[como],
    explicacion: `Tarda ${enMomentos(dura)}. ${
      necesita.length === 0
        ? 'No necesita nada de los demás.'
        : necesita.length === 1
          ? 'Necesita que haya acabado otro.'
          : `Necesita que hayan acabado otros ${necesita.length}.`
    }`,
    partes: [],
    relaciones: necesita.flatMap((antes) => {
      const otro = grafo[antes];
      return otro === undefined
        ? []
        : [
            {
              tipo: 'necesita' as const,
              hacia: `trabajo/${otro.id}`,
              explicacion: `Antes hay que ${otro.hace}.`,
            },
          ];
    }),
  };
}

function examinar(estado: Estado, id: string): PiezaViva | null {
  const { patron, momento } = estado;
  const grafo = elGrafo(estado);
  const minimo = loMinimo(estado);
  const suelta = { id, padre: null, partes: [], relaciones: [] };
  switch (id) {
    case 'trabajos': {
      const conocidos = grafo.filter((_, i) => seSabe(estado, i));
      const hechos = grafo.filter((_, i) => comoVa(estado, i) === 'acabado').length;
      return {
        ...suelta,
        nombre: PATRON[patron].nombre,
        valor: `${hechos} de ${conocidos.length} trabajos hechos`,
        explicacion: PATRON[patron].explica,
        partes: conocidos.map((uno) => `trabajo/${uno.id}`),
      };
    }
    case 'hilos':
      return {
        ...suelta,
        nombre: 'Los hilos',
        valor: cuantosTrabajan(estado),
        explicacion:
          'Una fila por hilo y el tiempo hacia la derecha. Donde no hay nada, el hilo está parado.',
      };
    case 'cadena':
      return {
        ...suelta,
        nombre: 'La cadena más larga',
        valor: minimo === null ? 'aún no se sabe' : enMomentos(minimo),
        explicacion:
          'Trabajos que se esperan uno a otro, del primero al último. Con todos los hilos que se quiera, no se acaba antes.',
      };
    case 'tiempo':
      return {
        ...suelta,
        nombre: 'Lo que se tarda',
        valor: haAcabado(estado) ? `acaba en ${momento}` : `momento ${momento}`,
        explicacion:
          patron === 'saltos'
            ? `Uno solo contaría de una en una, y tardaría ${unoSolo(patron)}.`
            : `Uno solo tardaría ${unoSolo(patron)}, que es todo el trabajo que hay.`,
      };
  }
  const cual = grafo.findIndex((uno) => `trabajo/${uno.id}` === id);
  const suyo = grafo[cual];
  return suyo === undefined || !seSabe(estado, cual) ? null : examinarTrabajo(estado, cual, suyo);
}

/* — El motor ————————————————————————————————————————————————————————————————— */

const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-patron-y-dependencias',
  iniciar: ({ patron, hilos }) => ({ patron, hilos, momento: 0 }),
  reducir,
  siguiente: (estado) => (haAcabado(estado) ? null : { tipo: 'sigue' }),
  describir: (accion, estado) =>
    accion.tipo === 'sigue' ? `Pasa al momento ${estado.momento + 1}` : `Hazlo con ${enHilos(accion.hilos)}`,
  narrar: (suceso) => {
    switch (suceso.tipo) {
      case 'pasa':
        return { texto: narrarMomento(suceso.queda), categoria: 'ilustracion' };
      case 'hilos':
        return { texto: `Lo mismo con ${enHilos(suceso.hilos)}. Se empieza otra vez.` };
      case 'acabado':
        return { texto: 'Ya no queda nada por hacer.' };
    }
  },
  piezas: () => ['trabajos', 'hilos', 'tiempo', 'cadena'],
  examinar,
  invariantes: [
    {
      nombre: 'ningún trabajo empieza antes de que acaben los que necesita',
      seCumple: (estado) => {
        const reparto = elReparto(estado);
        const turnoDe = (trabajo: number) => reparto.find((uno) => uno.trabajo === trabajo);
        return elGrafo(estado).every(({ necesita }, i) =>
          necesita.every((antes) => (turnoDe(antes)?.hasta ?? Infinity) <= (turnoDe(i)?.desde ?? -1)),
        );
      },
    },
    {
      nombre: 'un hilo no hace dos cosas a la vez',
      seCumple: (estado) => {
        const quienes = enMarcha(estado).map(({ hilo }) => hilo);
        return new Set(quienes).size === quienes.length && quienes.length <= estado.hilos;
      },
    },
    {
      nombre: 'no se acaba antes que la cadena más larga, ni se sigue después del final',
      seCumple: (estado) =>
        elFinal(estado) >= laCadena(elGrafo(estado)).dura &&
        estado.momento >= 0 &&
        estado.momento <= elFinal(estado),
    },
  ],
};

/* — Las escenas ——————————————————————————————————————————————————————————————— */

const escena = (
  datos: Omit<Escenario<Configuracion, Estado, Accion>, 'horizonte' | 'fotogramas'>,
): Escenario<Configuracion, Estado, Accion> => {
  const final = elFinal(datos.configuracion);
  return { ...datos, horizonte: final, fotogramas: [1, Math.ceil(final / 2), final] };
};

const escenarios: readonly [
  Escenario<Configuracion, Estado, Accion>,
  ...Escenario<Configuracion, Estado, Accion>[],
] = [
  escena({
    id: 'mitades-con-cuatro',
    titulo: 'Ordenar entre cuatro hilos',
    invitacion:
      'Las flechas dicen quién espera a quién. Pasa los momentos, cambia el número de hilos y prueba con los otros patrones.',
    configuracion: { patron: 'mitades', hilos: 4 },
    prediccion: {
      pregunta: '¿Cuántas veces antes que uno solo acaban cuatro hilos?',
      opciones: ['Cuatro', 'Algo más de tres', 'Algo más de dos'],
      segun: 'esta-historia',
      correcta: ([{ estado }]) => {
        const veces = unoSolo(estado.patron) / estado.momento;
        return veces >= 4 ? 0 : veces > 3 ? 1 : 2;
      },
      explicacion: ([{ estado }]) =>
        `Acaban en ${estado.momento}, y uno solo tardaría ${unoSolo(estado.patron)}. Los cuatro trabajan a la vez solo al principio. La última mezcla es de un hilo, y los otros tres miran.`,
    },
  }),
  escena({
    id: 'saltos-con-dos',
    titulo: 'Dos hilos que van más lentos que uno',
    invitacion: 'Cada fila es una vuelta, y cada foto pregunta el doble de lejos que en la anterior.',
    configuracion: { patron: 'saltos', hilos: 2 },
    prediccion: {
      pregunta: '¿Acaban antes dos hilos saltando que uno solo contando de una en una?',
      opciones: ['Sí, el doble de pronto', 'Sí, por poco', 'No'],
      segun: 'esta-historia',
      correcta: ([{ estado }]) => {
        const veces = unoSolo(estado.patron) / estado.momento;
        return veces >= 2 ? 0 : veces > 1 ? 1 : 2;
      },
      explicacion: ([{ estado }]) =>
        `Tardan ${estado.momento}, y uno solo, ${unoSolo(estado.patron)}. Son ocho sumas en cada una de las tres vueltas. Hacen falta cuatro hilos para acabar antes que uno.`,
    },
  }),
  escena({
    id: 'tuberia-con-tres',
    titulo: 'La tubería, con un hilo más que no ayuda',
    invitacion: 'Es la del capítulo. Quítale un hilo y mira qué cambia. Después elige la otra tubería.',
    configuracion: { patron: 'tuberia', hilos: 3 },
  }),
  escena({
    id: 'franjas-con-tres',
    titulo: 'Ocho franjas para tres hilos',
    invitacion: 'Cada franja espera a tres de la fila de arriba. Busca con cuántos hilos no se para nadie.',
    configuracion: { patron: 'franjas', hilos: 3 },
  }),
  escena({
    id: 'una-noche',
    titulo: 'Un punto que ayer no estaba',
    invitacion: 'Solo hay dos fotos que mirar. Lo demás aparece cuando hace falta.',
    configuracion: { patron: 'eventos', hilos: 2 },
  }),
];

export const mesaDePatrones: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-patron-y-dependencias',
    titulo: 'Quién espera a quién',
    resumen:
      'Seis patrones de PLPP, con las flechas de lo que necesita cada trabajo y los hilos que los hacen.',
    representa: [
      'Los seis patrones de estructura de PLPP, cada uno con un trabajo del observatorio.',
      'Lo que necesita cada trozo para empezar. Un hilo libre coge el primero de la lista que ya se puede hacer.',
      'La tubería tarda lo mismo que en el programa del capítulo: 39 momentos, y 19 cuando buscan tres.',
    ],
    omite: [
      'Lo que cuesta crear los hilos, darles el trabajo y esperarlos.',
      'Cuánto tarda de verdad cada cosa. Los momentos no están medidos, y sirven para comparar.',
      'Las barreras. Aquí una franja espera solo a las tres que necesita, y en el programa del capítulo se esperan todas.',
      'Que en una tubería cada hilo suele hacer siempre la misma etapa. Aquí cualquiera coge lo que haya.',
    ],
    fuentes: [
      {
        recurso: '16_pap_2005_massingill_mattson_sanders_parallel_pattern_language_plpp',
        lugar: 'pp. 3 y 4',
      },
    ],
  },
  motor,
  escenarios,
};

export default registrar(mesaDePatrones);
