/** Lo que se puede señalar: la línea, cada trozo que se evalúa, las variables y lo que sale. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva, RelacionViva } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Estado } from './estado.ts';
import { esperaA } from './evaluacion.ts';
import type { Evaluacion } from './evaluacion.ts';
import { EXPRESIONES } from './expresiones.ts';
import { COMPILADORES, MEDIDO } from './medido.ts';
import {
  acabada,
  choques,
  disponibles,
  evaluacionesDe,
  resultadosDe,
  salidaDe,
  variablesDe,
} from './ordenes.ts';
import { EDICIONES, enMinuscula, idDeEvaluacion, idDeVariable } from './textos.ts';

const NORMA = '07-spec-2023-wg21-cpp23-n4950';

export const primerNivel = (estado: Pick<Estado, 'expresion'>): readonly IdPieza[] => [
  'linea',
  ...Object.keys(variablesDe(estado)).map(idDeVariable),
  'salida',
];

function linea(estado: Estado): PiezaViva {
  const hechas = estado.hechas.length;
  return {
    id: 'linea',
    padre: null,
    nombre: 'La línea',
    valor: `\`${EXPRESIONES[estado.expresion].linea}\`, ${hechas === 1 ? '1 trozo evaluado' : `${hechas} trozos evaluados`}`,
    explicacion: `Se evalúa por trozos, y el orden no tiene por qué ser el de la lectura. Aquí manda lo que dice ${EDICIONES[estado.edicion]}.`,
    termino: 'secuenciado-antes',
    cita: { recurso: NORMA, lugar: '§6.9.1, párrs. 8 y 10' },
    partes: evaluacionesDe(estado).map(({ id }) => idDeEvaluacion(id)),
    relaciones: [],
  };
}

/** Los que esperan a este trozo directamente. */
const leEsperan = (estado: Estado, una: Evaluacion): readonly Evaluacion[] =>
  evaluacionesDe(estado).filter((otra) => esperaA(otra, estado.edicion).includes(una.id));

/** Los que tocan lo mismo que este trozo sin que nada diga cuál va antes. */
const conQuienChoca = (estado: Estado, una: Evaluacion): readonly string[] =>
  choques(estado).flatMap(({ una: primera, otra }) =>
    primera === una.id ? [otra] : otra === una.id ? [primera] : [],
  );

function comoEsta(estado: Estado, una: Evaluacion): string {
  const lugar = estado.hechas.indexOf(una.id) + 1;
  if (lugar > 0) {
    const valor = estado.valores[una.id];
    if (estado.lanzada === una.id) return `la ${lugar}.ª, y lanza una excepción`;
    return valor === undefined ? `la ${lugar}.ª` : `la ${lugar}.ª, y da ${valor}`;
  }
  if (acabada(estado)) return 'no se llega a evaluar';
  return disponibles(estado).some(({ id }) => id === una.id) ? 'puede ir ahora' : 'tiene que esperar';
}

function evaluacion(estado: Estado, una: Evaluacion): PiezaViva {
  const relaciones: readonly RelacionViva[] = [
    ...leEsperan(estado, una).map(({ id, nombre }): RelacionViva => ({
      tipo: 'precede',
      hacia: idDeEvaluacion(id),
      explicacion: `Tiene que acabar antes de ${enMinuscula(nombre)}.`,
    })),
    ...conQuienChoca(estado, una).map((id): RelacionViva => ({
      tipo: 'compite',
      hacia: idDeEvaluacion(id),
      explicacion:
        'Tocan la misma variable y nada dice cuál va antes, así que el comportamiento es indefinido.',
      cita: { recurso: NORMA, lugar: '§6.9.1, párr. 10' },
    })),
  ];
  return {
    id: idDeEvaluacion(una.id),
    padre: 'linea',
    nombre: una.nombre,
    categoria: 'norma',
    valor: comoEsta(estado, una),
    explicacion: una.explicacion,
    cifras: [
      { nombre: 'En la línea', valor: `\`${una.trozo}\``, categoria: 'norma' },
      ...(una.argumento === undefined
        ? []
        : [
            {
              nombre: 'Con el otro argumento',
              valor: estado.edicion === 'cpp17' ? 'no se mezcla' : 'se puede mezclar',
              categoria: 'norma',
            } as const,
          ]),
    ],
    partes: [],
    relaciones,
  };
}

function variable(estado: Estado, id: string): PiezaViva | null {
  const suya = variablesDe(estado)[id];
  if (suya === undefined) return null;
  const vale = estado.variables[id] ?? suya.valor;
  return {
    id: idDeVariable(id),
    padre: null,
    nombre: suya.nombre,
    valor: suya.seLee?.[vale] ?? String(vale),
    explicacion: suya.explicacion,
    partes: [],
    relaciones: [],
  };
}

function loQuePodiaSalir(estado: Estado): string {
  if (choques(estado).length > 0) {
    return 'El comportamiento es indefinido, porque se cambia dos veces la misma variable sin ningún orden. Esta es la respuesta que sale siguiendo los pasos, y el programa podría dar cualquier otra cosa.';
  }
  return resultadosDe(estado).length === 1
    ? 'Es lo que sale siempre. Todos los órdenes que permite la norma acaban igual.'
    : 'Con otro orden habría salido otra cosa. El programa da una, y la norma no dice cuál.';
}

/** Hasta que la línea no acaba no se dice nada de lo que puede salir, que es lo que se pregunta. */
function salida(estado: Estado): PiezaViva {
  const ya = salidaDe(estado);
  const medido = MEDIDO[estado.expresion][estado.edicion];
  return {
    id: 'salida',
    padre: null,
    nombre: 'Lo que sale',
    categoria: 'norma',
    valor: ya ?? 'todavía nada',
    explicacion:
      ya === null ? 'Lo que se ve en la pantalla cuando se acaba la línea.' : loQuePodiaSalir(estado),
    ...(ya === null
      ? {}
      : {
          cifras: [
            { nombre: COMPILADORES.gcc, valor: medido.gcc, categoria: 'observacion' },
            { nombre: COMPILADORES.clang, valor: medido.clang, categoria: 'observacion' },
          ],
        }),
    partes: [],
    relaciones: [],
  };
}

export function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  if (id === 'linea') return linea(estado);
  if (id === 'salida') return salida(estado);
  const una = evaluacionesDe(estado).find((candidata) => idDeEvaluacion(candidata.id) === id);
  if (una !== undefined) return evaluacion(estado, una);
  const suya = Object.keys(variablesDe(estado)).find((nombre) => idDeVariable(nombre) === id);
  return suya === undefined ? null : variable(estado, suya);
}
