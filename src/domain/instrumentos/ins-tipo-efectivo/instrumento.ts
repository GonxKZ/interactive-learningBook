import { registrar } from '../../laboratorios/nucleo/motor.ts';
import type { Escenario, FichaDeMesa, Finales, Mesa } from '../../laboratorios/nucleo/motor.ts';
import type { Operacion } from './memoria.ts';
import { CITA_LISTA, CITA_TIPO_EFECTIVO, motor } from './motor.ts';
import type { Configuracion, Estado, Suceso } from './motor.ts';

const prohibidos = ([{ estado }]: Finales<Estado>): number =>
  estado.memoria.accesos.filter(({ permiso }) => !permiso.permitido).length;

const escenarios: readonly [
  Escenario<Configuracion, Estado, Operacion>,
  ...Escenario<Configuracion, Estado, Operacion>[],
] = [
  {
    id: 'pedida',
    titulo: 'Un trozo de memoria que cambia de tipo',
    invitacion:
      'Avanza paso a paso y mira el tipo efectivo. Al terminar, léelo otra vez como `int` y verás cómo acaba.',
    configuracion: {
      sitio: { clase: 'pedido' },
      guion: [
        { clase: 'escribir', como: 'int', valor: 7 },
        { clase: 'leer', como: 'int' },
        { clase: 'escribir', como: 'float', valor: 2.5 },
        { clase: 'leer', como: 'float' },
      ],
    },
    horizonte: 4,
    prediccion: {
      pregunta:
        '¿Cuántos accesos rompen la regla si se escribe un `int`, se lee, se escribe un `float` encima y se lee?',
      opciones: ['Ninguno', 'Uno', 'Dos', 'Los cuatro'],
      segun: 'esta-historia',
      correcta: (finales) => Math.min(prohibidos(finales), 3),
      explicacion: (finales) =>
        `Rompen la regla ${String(prohibidos(finales))} de los cuatro. La memoria de \`malloc\` no tiene tipo declarado, así que cada escritura le pone el suyo y la lectura que viene detrás coincide con él.`,
    },
    fotogramas: [0, 1, 3, 4],
  },
  {
    id: 'declarada',
    titulo: 'Una variable declarada no cambia',
    invitacion: 'La misma escritura de antes, ahora sobre una variable `int`.',
    configuracion: {
      sitio: { clase: 'declarado', tipo: 'int' },
      guion: [
        { clase: 'escribir', como: 'float', valor: 0 },
        { clase: 'leer', como: 'int' },
      ],
    },
    horizonte: 2,
    fotogramas: [0, 1, 2],
  },
  {
    id: 'copiada',
    titulo: 'Con memcpy viaja también el tipo',
    invitacion: 'Mira qué tipo queda después de copiar un `float`, y qué pasa al leerlo como `unsigned`.',
    configuracion: {
      sitio: { clase: 'pedido' },
      guion: [
        { clase: 'copiar', desde: 'float', valor: 1 },
        { clase: 'leer', como: 'unsigned' },
      ],
    },
    horizonte: 2,
    prediccion: {
      pregunta:
        '¿Vale leer como `unsigned` la memoria de `malloc` en la que has copiado un `float` con `memcpy`?',
      opciones: ['Sí, porque `memcpy` solo mueve bytes', 'No, porque la copia le deja el tipo `float`'],
      segun: 'esta-historia',
      correcta: (finales) => (prohibidos(finales) === 0 ? 0 : 1),
      explicacion: ([{ estado }]) =>
        `Después de la copia, el tipo efectivo es \`${estado.memoria.efectivo ?? 'ninguno'}\`, el del objeto del que salieron los bytes. Para leer los bits hay que copiarlos a una variable declarada como \`unsigned\`, porque su tipo ya no cambia.`,
    },
    fotogramas: [0, 1, 2],
  },
  {
    id: 'mensaje',
    titulo: 'Bytes que llegan de fuera',
    invitacion:
      'Un array de `unsigned char`, como los que se rellenan al leer de la red, visto como un `int`.',
    configuracion: {
      sitio: { clase: 'declarado', tipo: 'unsigned-char' },
      guion: [
        { clase: 'copiar', desde: 'int', valor: 42 },
        { clase: 'leer', como: 'unsigned-char' },
        { clase: 'leer', como: 'int' },
      ],
    },
    horizonte: 3,
    fotogramas: [0, 1, 3],
  },
  {
    id: 'libre',
    titulo: 'Escribe tú el programa',
    invitacion:
      'Elige cómo nace la memoria y con qué tipo se escribe y se lee. Busca una lectura prohibida que no lleve delante ninguna escritura prohibida.',
    configuracion: { sitio: { clase: 'pedido' }, guion: [] },
    horizonte: 12,
    fotogramas: [0],
  },
];

const ficha: FichaDeMesa = {
  id: 'ins-tipo-efectivo',
  titulo: 'El tipo que lleva la memoria',
  resumen: 'Cuatro bytes, el tipo efectivo que tienen en cada momento y qué accesos admite.',
  representa: [
    'Las reglas del tipo efectivo de C23 para una variable declarada y para la memoria que da `malloc`: qué lo fija, cuándo cambia y qué hace `memcpy`.',
    'La lista de tipos con los que se puede acceder a cada objeto, y los bytes que deja cada escritura en x86-64.',
  ],
  omite: [
    'Los objetos de otros tamaños y los que solo se solapan en parte. Aquí todos miden cuatro bytes.',
    'Lo que haría un compilador después de un acceso prohibido. Se enseñan los bytes como si cada sentencia se ejecutara tal cual, y un programa optimizado puede hacer otra cosa.',
    'La regla de C++, donde escribir en memoria sin objeto no le da un tipo.',
  ],
  fuentes: [CITA_TIPO_EFECTIVO, CITA_LISTA],
};

export const mesaDelTipoEfectivo: Mesa<Configuracion, Estado, Operacion, Suceso> = {
  ficha,
  motor,
  escenarios,
};

export default registrar(mesaDelTipoEfectivo);
