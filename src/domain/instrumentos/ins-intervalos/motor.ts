/** Hace la misma pregunta y el mismo cambio a varias estructuras, y apunta qué casillas ha tocado cada una. */
import type { Motor } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Casilla, Estructura, Lectura, Operacion, Tramo } from './estructuras.ts';
import { casillasDe, contestar, CUANTOS, escriturasDe, lecturasDe, salenDe, valorDe } from './estructuras.ts';
import { examinar, idDe } from './piezas.ts';
import { EN_TEXTO, enumerar, escribirTramo, ordinal } from './texto.ts';

export type Tarea =
  /** El primero y el último, los dos incluidos, contando desde el 1 como el lector. */
  | { readonly tipo: 'preguntar'; readonly del: number; readonly al: number }
  | { readonly tipo: 'cambiar'; readonly sitio: number; readonly pone: number };

export type Accion = Tarea | { readonly tipo: 'marcar'; readonly sitio: number };

export interface Configuracion {
  readonly operacion: Operacion;
  readonly numeros: readonly number[];
  readonly estructuras: readonly Estructura[];
  readonly tareas: readonly Tarea[];
}

/** Lo que ha hecho una estructura en la última tarea. */
export interface Trabajo {
  readonly estructura: Estructura;
  readonly leidas: readonly Lectura[];
  readonly escritas: readonly Casilla[];
  /** Lo que ha contestado. `null` si no puede, o si no se le ha preguntado nada. */
  readonly sale: number | null;
}

export interface Hecho {
  readonly tarea: Tarea;
  readonly trabajos: readonly Trabajo[];
  /** La respuesta, mirando los números uno a uno. */
  readonly buena: number | null;
}

export interface Estado extends Configuracion {
  readonly ultimo: Hecho | null;
  /** Cuántas casillas ha leído y escrito cada una desde el principio. */
  readonly tocadas: Readonly<Record<Estructura, number>>;
  /** El primer número de una pregunta a medio hacer. */
  readonly marcado: number | null;
}

export type Suceso =
  | { readonly tipo: 'pregunta'; readonly hecho: Hecho; readonly operacion: Operacion }
  | { readonly tipo: 'cambio'; readonly hecho: Hecho }
  | { readonly tipo: 'marca'; readonly sitio: number }
  | { readonly tipo: 'nada' };

export const MAYOR = 99;

const misma = (una: Tarea | undefined, otra: Tarea): boolean => JSON.stringify(una) === JSON.stringify(otra);

const cabe = (sitio: number): boolean => Number.isInteger(sitio) && sitio >= 1 && sitio <= CUANTOS;

export const tramoDe = ({ del, al }: { readonly del: number; readonly al: number }): Tramo => ({
  de: Math.min(del, al) - 1,
  hasta: Math.max(del, al),
});

const trabajar = ({ operacion, numeros, estructuras }: Estado, tarea: Tarea): readonly Trabajo[] =>
  estructuras.map((estructura) => {
    if (tarea.tipo === 'cambiar') {
      return { estructura, leidas: [], escritas: escriturasDe(estructura, tarea.sitio - 1), sale: null };
    }
    const leidas = lecturasDe(estructura, tramoDe(tarea));
    return { estructura, leidas, escritas: [], sale: contestar(operacion, numeros, leidas) };
  });

function hacer(estado: Estado, tarea: Tarea): Estado & { readonly ultimo: Hecho } {
  const trabajos = trabajar(estado, tarea);
  const [primera, ...otras] = estado.tareas;
  const tocadas = { ...estado.tocadas };
  for (const { estructura, leidas, escritas } of trabajos) {
    tocadas[estructura] += leidas.length + escritas.length;
  }
  return {
    ...estado,
    numeros: tarea.tipo === 'cambiar' ? estado.numeros.with(tarea.sitio - 1, tarea.pone) : estado.numeros,
    // Si el lector hace la suya, las que estaban pensadas siguen esperando.
    tareas: misma(primera, tarea) ? otras : estado.tareas,
    tocadas,
    marcado: null,
    ultimo: {
      tarea,
      trabajos,
      buena: tarea.tipo === 'cambiar' ? null : valorDe(estado.operacion, estado.numeros, tramoDe(tarea)),
    },
  };
}

const vale = (tarea: Tarea): boolean =>
  tarea.tipo === 'preguntar'
    ? cabe(tarea.del) && cabe(tarea.al)
    : cabe(tarea.sitio) && Number.isInteger(tarea.pone) && tarea.pone >= 0 && tarea.pone <= MAYOR;

const nombrar = (estructuras: readonly Trabajo[]): string =>
  enumerar(estructuras.map(({ estructura }) => EN_TEXTO[estructura]));

function contarPregunta({ trabajos, buena }: Hecho, operacion: Operacion): string {
  const fallan = trabajos.filter(({ sale }) => sale !== null && sale !== buena);
  const nada = trabajos.filter(({ sale }) => sale === null);
  const cuantas = trabajos.map(({ estructura, leidas }) => `${EN_TEXTO[estructura]}, ${leidas.length}`);
  return [
    `${operacion === 'suma' ? 'Suman' : 'El menor es'} ${buena ?? ''}.`,
    ...fallan.map(
      ({ estructura, sale }) =>
        `Con ${EN_TEXTO[estructura]} salen ${sale ?? ''}, porque los que están en los dos trozos se cuentan dos veces.`,
    ),
    ...(nada.length === 0 ? [] : [`Con ${nombrar(nada)} no se puede saber.`]),
    `Casillas leídas: ${cuantas.join('; ')}.`,
  ].join(' ');
}

const contarCambio = ({ trabajos }: Hecho): string =>
  `Casillas corregidas: ${trabajos.map(({ estructura, escritas }) => `${EN_TEXTO[estructura]}, ${escritas.length}`).join('; ')}.`;

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-intervalos',
  iniciar: ({ operacion, numeros, estructuras, tareas }) => ({
    operacion,
    numeros: Array.from({ length: CUANTOS }, (_, sitio) =>
      Math.min(MAYOR, Math.max(0, Math.trunc(numeros[sitio] ?? 0))),
    ),
    estructuras,
    tareas: tareas.filter(vale),
    ultimo: null,
    tocadas: { lista: 0, totales: 0, fenwick: 0, segmentos: 0, dispersa: 0 },
    marcado: null,
  }),
  reducir: (estado, accion) => {
    if (accion.tipo === 'marcar') {
      if (!cabe(accion.sitio)) return { estado, sucesos: [{ tipo: 'nada' }] };
      if (estado.marcado === null) {
        return {
          estado: { ...estado, marcado: accion.sitio },
          sucesos: [{ tipo: 'marca', sitio: accion.sitio }],
        };
      }
      const hecho = hacer(estado, {
        tipo: 'preguntar',
        del: Math.min(estado.marcado, accion.sitio),
        al: Math.max(estado.marcado, accion.sitio),
      });
      return {
        estado: hecho,
        sucesos: [{ tipo: 'pregunta', hecho: hecho.ultimo, operacion: estado.operacion }],
      };
    }
    if (!vale(accion)) return { estado, sucesos: [{ tipo: 'nada' }] };
    const hecho = hacer(estado, accion);
    return {
      estado: hecho,
      sucesos: [
        accion.tipo === 'cambiar'
          ? { tipo: 'cambio', hecho: hecho.ultimo }
          : { tipo: 'pregunta', hecho: hecho.ultimo, operacion: estado.operacion },
      ],
    };
  },
  siguiente: ({ tareas }) => tareas[0] ?? null,
  describir: (accion, { operacion, marcado }) => {
    switch (accion.tipo) {
      case 'preguntar': {
        const tramo = escribirTramo(tramoDe(accion));
        if (accion.del === accion.al) return `Se pide ${tramo}`;
        return `Se pide ${operacion === 'suma' ? 'lo que suman' : 'el menor'} ${tramo}`;
      }
      case 'cambiar':
        return `El ${ordinal(accion.sitio)} pasa a valer ${accion.pone}`;
      case 'marcar':
        return marcado === null
          ? `Empezar una pregunta en el ${ordinal(accion.sitio)}`
          : `Acabar la pregunta en el ${ordinal(accion.sitio)}`;
    }
  },
  narrar: (suceso) => {
    switch (suceso.tipo) {
      case 'pregunta':
        return {
          texto: contarPregunta(suceso.hecho, suceso.operacion),
          piezas: [
            'tarea',
            ...suceso.hecho.trabajos.flatMap(({ estructura, leidas }) => [
              estructura,
              ...leidas.map(({ casilla }) => idDe(casilla)),
            ]),
          ],
        };
      case 'cambio':
        return {
          texto: contarCambio(suceso.hecho),
          piezas: [
            'tarea',
            ...suceso.hecho.trabajos.flatMap(({ estructura, escritas }) => [
              estructura,
              ...escritas.map(idDe),
            ]),
          ],
        };
      case 'marca':
        return {
          texto: `La pregunta empieza en el ${ordinal(suceso.sitio)}. Falta decir dónde acaba.`,
          piezas: ['tarea'],
        };
      case 'nada':
        return { texto: `Hay ${CUANTOS} números, y ninguno puede pasar de ${MAYOR}.` };
    }
  },
  piezas: ({ estructuras }) => ['tarea', ...estructuras],
  examinar,
  invariantes: [
    {
      nombre: 'las que pueden contestar dan lo mismo que mirando los números uno a uno',
      seCumple: ({ operacion, ultimo }) =>
        ultimo === null ||
        ultimo.trabajos.every(
          ({ estructura, sale }) =>
            // Con la suma, la tabla dispersa cuenta dos veces lo que se pisa. Es lo que hay que ver.
            (estructura === 'dispersa' && operacion === 'suma') || sale === null || sale === ultimo.buena,
        ),
    },
    {
      nombre: 'cada casilla se puede sacar de las que tiene debajo, sin volver a mirar la lista entera',
      seCumple: ({ operacion, numeros, estructuras }) =>
        estructuras.every((estructura) =>
          casillasDe(estructura).every((casilla) => {
            const debajo = salenDe(casilla);
            return (
              debajo.length === 0 ||
              contestar(
                operacion,
                numeros,
                debajo.map((otra) => ({ casilla: otra, quita: false })),
              ) === valorDe(operacion, numeros, casilla)
            );
          }),
        ),
    },
  ],
};
