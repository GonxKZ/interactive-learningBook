import type { Lamina } from '#dominio/anatomia/lamina.ts';

const guia = (lugar: string) => ({ recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar });
const LIN = { recurso: '17-2018-lin-warp-level-primitives', lugar: '§Warp-level Primitives' };
const BARAJADO = guia('§5.4.6.5');

const lamina: Lamina = {
  id: 'lam-mariposa-de-un-warp',
  titulo: 'Ocho carriles que suman en tres rondas',
  pregunta: '¿Cómo acaba cada carril con la suma de los ocho si en cada ronda solo recibe un número?',
  omite: [
    'Las dos primeras rondas de un warp entero, con distancias 16 y 8. Son iguales, con más separación.',
    'La máscara. Aquí participan todos.',
    'Los registros en los que se guarda lo que llega antes de sumarlo.',
  ],
  fuentes: [LIN, BARAJADO],
  piezas: [
    {
      id: 'principio',
      padre: null,
      nombre: 'Lo que trae cada carril',
      categoria: 'ilustracion',
      queEs: 'Un número en un registro. De izquierda a derecha son 3, 1, 4, 1, 5, 9, 2 y 6.',
      porQue: 'Nadie ve el registro de otro, así que al empezar cada carril solo sabe su número.',
      cita: LIN,
    },
    {
      id: 'ronda-4',
      padre: null,
      nombre: 'Primera ronda, distancia 4',
      ingles: '__shfl_xor_sync(m, x, 4)',
      categoria: 'implementacion',
      queEs:
        'Se cruzan el 0 con el 4, el 1 con el 5, el 2 con el 6 y el 3 con el 7. Cada uno suma lo que recibe.',
      porQue:
        'Al acabar, cada carril lleva la suma de dos números, y la mitad izquierda tiene lo mismo que la derecha.',
      sinElla: 'La mitad izquierda no sabría nada de la derecha.',
      termino: 'shuffle-de-warp',
      cita: BARAJADO,
    },
    {
      id: 'ronda-4/pareja',
      padre: 'ronda-4',
      nombre: 'El 0 y el 4',
      categoria: 'ilustracion',
      queEs: 'El 0 tenía 3 y el 4 tenía 5. Los dos se quedan con 8.',
      porQue: 'El número del compañero sale de cambiar un bit, y por eso cada uno es el compañero del otro.',
      cita: BARAJADO,
    },
    {
      id: 'ronda-2',
      padre: null,
      nombre: 'Segunda ronda, distancia 2',
      ingles: '__shfl_xor_sync(m, x, 2)',
      categoria: 'implementacion',
      queEs: 'Se cruzan el 0 con el 2, el 1 con el 3, el 4 con el 6 y el 5 con el 7.',
      porQue: 'Lo que llega ya es la suma de dos, así que cada carril pasa a llevar la de cuatro.',
      sinElla: 'Los carriles pares e impares se quedarían con la suma de dos números.',
      cita: BARAJADO,
    },
    {
      id: 'ronda-2/pareja',
      padre: 'ronda-2',
      nombre: 'El 0 y el 2',
      categoria: 'ilustracion',
      queEs: 'Llegan con 8 y con 6, y se quedan los dos con 14.',
      porQue: 'En el 8 están los números de los carriles 0 y 4, y en el 6, los de 2 y 6.',
      cita: BARAJADO,
    },
    {
      id: 'ronda-1',
      padre: null,
      nombre: 'Tercera ronda, distancia 1',
      ingles: '__shfl_xor_sync(m, x, 1)',
      categoria: 'implementacion',
      queEs: 'Se cruza cada carril par con el impar que tiene al lado.',
      porQue: 'Uno lleva la suma de los pares, que es 14, y el otro la de los impares, que es 17.',
      sinElla: 'Habría dos totales, el de los pares y el de los impares.',
      cita: BARAJADO,
    },
    {
      id: 'final',
      padre: null,
      nombre: 'El total',
      categoria: 'ilustracion',
      queEs: 'Un 31 en los ocho carriles.',
      porQue: 'Con `__shfl_down_sync` las rondas son las mismas, pero solo sería bueno el 31 del carril 0.',
      cita: LIN,
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'principio',
      hacia: 'ronda-4',
      explicacion: 'En la primera ronda se cruzan los números tal como estaban.',
      cita: LIN,
    },
    {
      tipo: 'alimenta',
      desde: 'ronda-4',
      hacia: 'ronda-2',
      explicacion: 'Lo que se cruza ahora son sumas de dos.',
      cita: LIN,
    },
    {
      tipo: 'alimenta',
      desde: 'ronda-2',
      hacia: 'ronda-1',
      explicacion: 'Y aquí, sumas de cuatro.',
      cita: LIN,
    },
    {
      tipo: 'alimenta',
      desde: 'ronda-1',
      hacia: 'final',
      explicacion: 'Dos sumas de cuatro hacen la de ocho.',
      cita: LIN,
    },
    {
      tipo: 'alimenta',
      desde: 'ronda-4/pareja',
      hacia: 'ronda-2/pareja',
      explicacion: 'El 8 del carril 0 es lo que este da en la ronda siguiente.',
      cita: BARAJADO,
    },
  ],
  recorridos: [
    {
      id: 'tres-rondas',
      titulo: 'Las tres rondas',
      pasos: [
        { pieza: 'principio', texto: 'Cada carril tiene un número, y quiere la suma de los ocho.' },
        { pieza: 'ronda-4', texto: 'Cada uno recibe el del que está cuatro sitios más allá, y lo suma.' },
        { pieza: 'ronda-2', texto: 'Ahora el que está a dos. Cada número recibido vale por dos.' },
        { pieza: 'ronda-1', texto: 'Y el de al lado, que vale por cuatro.' },
        { pieza: 'final', texto: 'Con tres números recibidos, cada carril tiene los ocho sumados.' },
      ],
    },
    {
      id: 'el-carril-cero',
      titulo: 'Lo que ve el carril 0',
      pasos: [
        { pieza: 'principio', texto: 'Empieza con un 3.' },
        { pieza: 'ronda-4/pareja', texto: 'Le llega el 5 del carril 4, y tiene 8.' },
        { pieza: 'ronda-2/pareja', texto: 'Le llega el 6 del carril 2, que es 4 más 2, y tiene 14.' },
        { pieza: 'ronda-1', texto: 'Le llega el 17 del carril 1, con todos los impares, y tiene 31.' },
      ],
    },
  ],
};

export default lamina;
