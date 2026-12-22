import { registrar } from '../../laboratorios/nucleo/motor.ts';
import type { Escenario, FichaDeMesa, Finales, Mesa } from '../../laboratorios/nucleo/motor.ts';
import { MODELOS } from './modelos.ts';
import type { Modelo } from './modelos.ts';
import { CITA_MODELOS, CITA_TS, motor, nombrar, porQueFalla } from './motor.ts';
import type { Configuracion, Estado, Suceso } from './motor.ts';
import { MAXIMO_DE_LINEAS, leerPrograma } from './programa.ts';
import type { Instruccion } from './programa.ts';

function programa(texto: string): Configuracion {
  const leido = leerPrograma(texto);
  if ('error' in leido) throw new Error(leido.error);
  return { programa: leido.instrucciones };
}

const aceptan = ([{ estado }]: Finales<Estado>): readonly Modelo[] =>
  MODELOS.filter((modelo) => estado.modelos[modelo].falta === null);

const POR_ENTEROS = 'p = &x\np = p + 1\na = p\nq = &y\nb = q\nr = a\n*r = 11';

const escenarios: readonly [
  Escenario<Configuracion, Estado, Instruccion>,
  ...Escenario<Configuracion, Estado, Instruccion>[],
] = [
  {
    id: 'por-enteros',
    titulo: 'Un rodeo por un entero',
    invitacion: 'Fíjate en `a`. Hay un modelo en el que ese número recuerda de dónde ha salido.',
    configuracion: programa(POR_ENTEROS),
    horizonte: 7,
    prediccion: {
      pregunta: '¿Cuántos de los cuatro modelos dan por buena la escritura de `*r = 11`?',
      opciones: ['Ninguno', 'Uno', 'Dos', 'Tres', 'Los cuatro'],
      segun: 'esta-historia',
      correcta: (finales) => aceptan(finales).length,
      explicacion: (finales) =>
        `La aceptan ${nombrar(aceptan(finales))}. En PVI, ${finales[0].estado.modelos['por-los-enteros'].falta === null ? 'también' : porQueFalla(finales[0].estado.modelos['por-los-enteros'].falta)}.`,
    },
    fotogramas: [0, 3, 6, 7],
  },
  {
    id: 'vecino',
    titulo: 'Escribir en el vecino',
    invitacion: 'El programa con el que empieza el capítulo, sin enteros por medio.',
    configuracion: programa('p = &x\np = p + 1\nq = &y\n*p = 11\nlee *q'),
    horizonte: 5,
    fotogramas: [0, 2, 4, 5],
  },
  {
    id: 'el-final-y-el-principio',
    titulo: 'El final de uno y el principio del otro',
    invitacion:
      'En PNVI-ae-udi, `r` puede ser de las dos variables hasta que se usa. Mira en qué renglón se decide y qué pasa en el siguiente.',
    configuracion: programa(`${POR_ENTEROS}\nr = r - 1`),
    horizonte: 8,
    prediccion: {
      pregunta: '¿Deja PNVI-ae-udi restarle uno a `r`, para llegar a `x`, después de haber escrito por él?',
      opciones: ['Sí', 'No'],
      segun: 'esta-historia',
      correcta: ([{ estado }]) => (estado.modelos['pnvi-ae-udi'].falta === null ? 0 : 1),
      explicacion: ([{ estado }]) => {
        const { falta } = estado.modelos['pnvi-ae-udi'];
        return falta === null
          ? 'La resta vale, porque `r` es de `x`.'
          : `Con la escritura se decidió que \`r\` era de \`y\`. Al restarle uno, ${porQueFalla(falta)}.`;
      },
    },
    fotogramas: [0, 6, 7, 8],
  },
  {
    id: 'xor',
    titulo: 'El XOR de dos direcciones',
    invitacion:
      'La cuenta de la lista con un solo enlace. Mira qué recuerda `c` en PVI después de cada renglón.',
    configuracion: programa('p = &x\nq = &y\na = p\nb = q\nc = a ^ b\nc = c ^ a\nr = c\n*r = 11'),
    horizonte: 8,
    fotogramas: [0, 5, 6, 8],
  },
  {
    id: 'adivinar',
    titulo: 'Acertar una dirección',
    invitacion: 'Nadie ha convertido `&x` en entero. El programa escribe su dirección a mano.',
    configuracion: programa('q = &y\na = 0x1000\nr = a\n*r = 11'),
    horizonte: 4,
    fotogramas: [0, 3, 4],
  },
  {
    id: 'marca',
    titulo: 'Una marca en el bit de abajo',
    invitacion: 'La dirección de un `int` acaba en dos bits a cero. Aquí se usa uno para guardar otra cosa.',
    configuracion: programa('p = &x\na = p\na = a | 1\na = a & -2\nr = a\n*r = 11'),
    horizonte: 6,
    fotogramas: [0, 3, 4, 6],
  },
  {
    id: 'libre',
    titulo: 'Escribe tú el programa',
    invitacion:
      'Escribe un programa, renglón a renglón, y busca uno en el que PVI y PNVI-ae-udi no estén de acuerdo. Mientras no haya ninguno, la hoja está en blanco.',
    configuracion: { programa: [] },
    horizonte: MAXIMO_DE_LINEAS,
    fotogramas: [0],
  },
];

const ficha: FichaDeMesa = {
  id: 'ins-cuatro-modelos-de-procedencia',
  titulo: 'Cuatro maneras de decir a qué llega un puntero',
  resumen: 'El mismo programa, juzgado paso a paso por cuatro modelos de memoria.',
  representa: [
    'Las reglas de PVI, PNVI simple y PNVI-ae-udi para sumar, convertir y acceder por un puntero, tomadas del anexo B de N3005, y un modelo en el que solo cuentan las direcciones.',
    'Dos variables `int` seguidas y sin hueco, `x` en 0x1000 e `y` en 0x1004.',
  ],
  omite: [
    'Las variables que dejan de existir, la memoria de `malloc` y el puntero nulo.',
    'La comparación de punteros y las copias byte a byte, que también exponen.',
    'Lo que haría un compilador con un programa indefinido. Al llegar a una falta, el modelo se para.',
    'Que las direcciones cambian de una ejecución a otra. Aquí son siempre las mismas, así que un programa que acierta una por casualidad parece correcto en dos modelos.',
  ],
  fuentes: [CITA_MODELOS, CITA_TS],
};

export const mesaDeLosCuatroModelos: Mesa<Configuracion, Estado, Instruccion, Suceso> = {
  ficha,
  motor,
  escenarios,
};

export default registrar(mesaDeLosCuatroModelos);
