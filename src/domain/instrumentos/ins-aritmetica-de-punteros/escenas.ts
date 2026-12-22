import type { Escenario } from '../../laboratorios/nucleo/motor.ts';
import type { Accion, ArrayEnMemoria, Configuracion, Estado } from './maquina.ts';

const CASILLAS: ArrayEnMemoria = { nombre: 'a', tipo: 'int', base: 0, valores: ['1', '4', '6', '7', '9'] };
const VECINO: ArrayEnMemoria = { nombre: 'b', tipo: 'int', base: 20, valores: ['20', '21', '22'] };

const avanzar: Accion = { tipo: 'mover', puntero: 'p', cuanto: 1 };
const leer: Accion = { tipo: 'leer', puntero: 'p' };
const avanzarTodos: Accion = { tipo: 'mover-todos', cuanto: 1 };
const CINCO_VUELTAS: readonly Accion[] = CASILLAS.valores.flatMap(() => [leer, avanzar]);

const recorrido = (ultima: Accion): Configuracion => ({
  arrays: [CASILLAS],
  punteros: [
    { nombre: 'p', sobre: 'a', indice: 0 },
    { nombre: 'fin', sobre: 'a', indice: 5 },
  ],
  guion: [...CINCO_VUELTAS, ultima],
});

export const escenarios: readonly [
  Escenario<Configuracion, Estado, Accion>,
  ...Escenario<Configuracion, Estado, Accion>[],
] = [
  {
    id: 'mismo-paso-distinto-tamano',
    titulo: 'La misma orden para cuatro punteros',
    invitacion:
      'Los cuatro avanzan un elemento en cada paso. Mira cuántos bytes recorre cada uno y a qué altura quedan.',
    configuracion: {
      arrays: [
        { nombre: 'letras', tipo: 'char', base: 0, valores: ["'h'", "'o'", "'l'", "'a'"] },
        { nombre: 'enteros', tipo: 'int', base: 8, valores: ['10', '11', '12', '13'] },
        { nombre: 'medidas', tipo: 'double', base: 24, valores: ['0.5', '1.5', '2.5', '3.5'] },
        {
          nombre: 'caja',
          tipo: 'struct particula',
          base: 56,
          valores: ['{0, 1}', '{3, 1}', '{5, 1}', '{6, 1}'],
        },
      ],
      punteros: [
        { nombre: 'l', sobre: 'letras', indice: 0 },
        { nombre: 'e', sobre: 'enteros', indice: 0 },
        { nombre: 'm', sobre: 'medidas', indice: 0 },
        { nombre: 'p', sobre: 'caja', indice: 0 },
      ],
      guion: [avanzarTodos, avanzarTodos, avanzarTodos, avanzarTodos],
    },
    horizonte: 4,
    fotogramas: [0, 1, 4],
  },
  {
    id: 'hasta-el-final-y-uno-mas',
    titulo: 'Un recorrido que acaba bien y otro que da una vuelta de más',
    invitacion:
      'Sigue los dos recorridos hasta el final. Después coge el puntero y prueba a pasarte sin leer nada.',
    configuracion: recorrido({ tipo: 'comparar', izquierdo: 'p', operador: '==', derecho: 'fin' }),
    comparar: {
      rotulos: ['Se detiene al llegar a `fin`', 'Da una vuelta de más'],
      configuracion: recorrido(leer),
    },
    horizonte: 11,
    fotogramas: [0, 2, 10, 11],
  },
  {
    id: 'el-vecino',
    titulo: 'Donde acaba un array empieza otro',
    invitacion:
      'El puntero `p` ha recorrido `a` entero y `q` señala el primer elemento de `b`. Compáralos y léelos.',
    configuracion: {
      arrays: [CASILLAS, VECINO],
      punteros: [
        { nombre: 'p', sobre: 'a', indice: 5 },
        { nombre: 'q', sobre: 'b', indice: 0 },
      ],
      guion: [
        { tipo: 'comparar', izquierdo: 'p', operador: '==', derecho: 'q' },
        { tipo: 'leer', puntero: 'q' },
        leer,
      ],
    },
    horizonte: 3,
    fotogramas: [0, 1, 3],
    prediccion: {
      pregunta: '¿Cuánto vale `*p`, si `p == q` da 1 y `*q` vale 20?',
      opciones: [
        '20, porque los dos guardan la misma dirección',
        '9, el último elemento de `a`',
        'Nada que C defina',
      ],
      segun: 'esta-historia',
      correcta: ([{ estado }]) => {
        if (estado.parada !== null) return 2;
        return estado.cuenta?.valor === '20' ? 0 : 1;
      },
      explicacion: ([{ estado }]) =>
        `El programa se detiene en \`${estado.parada?.expresion ?? 'ningún sitio'}\`. La dirección es la misma, pero \`p\` salió de \`a\`, y a partir de su último elemento no puede leer. Que en ese byte haya un elemento de otro array no le da permiso.`,
    },
  },
  {
    id: 'libre',
    titulo: 'Dos arrays y dos punteros',
    invitacion:
      'Mueve los punteros, léelos, compáralos y réstalos. Busca qué operaciones detienen el programa.',
    configuracion: {
      arrays: [CASILLAS, VECINO],
      punteros: [
        { nombre: 'p', sobre: 'a', indice: 0 },
        { nombre: 'q', sobre: 'b', indice: 0 },
      ],
      guion: [],
    },
    horizonte: 12,
    fotogramas: [0],
  },
];
