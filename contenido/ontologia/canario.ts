import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'canario',
  nombre: 'Canario',
  ingles: 'stack canary',
  variantes: ['canarios', 'stack canary', 'stack cookie', 'canario de pila'],
  necesidad:
    'Un texto demasiado largo puede llegar hasta la dirección de vuelta de una función y cambiarla. Cuando la función termina, el programa salta a donde diga ese texto, y nadie ha comprobado nada por el camino.',
  definicion:
    'Número secreto que una función deja en la [[pila|pila]] al entrar, entre sus arrays y la [[direccion-de-vuelta|dirección de vuelta]], y que compara antes de volver. Si ha cambiado, termina el programa.',
  frontera:
    'Descubre el error cuando ya ha ocurrido y no lo impide. Solo ve lo que pasa por encima de él, así que no nota una escritura que se lo salte ni una que se quede antes. Tampoco vale fuera de la pila.',
  falsosAmigos: [
    {
      palabra: 'canary release',
      idioma: 'en',
      aclaracion:
        'Es probar una versión nueva con unos pocos usuarios antes de dársela a todos. Comparten el pájaro de las minas y nada más.',
    },
    {
      palabra: 'cookie',
      idioma: 'en',
      aclaracion: 'En Windows se le llama *security cookie*. No tiene relación con las de los navegadores.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'desbordamiento-de-bufer',
      vinculo: 'presupone',
      explicacion: 'Es el error que descubre, si ocurre en la pila y va de seguido.',
    },
    {
      termino: 'marco-de-llamada',
      vinculo: 'parte-de',
      explicacion: 'Ocupa ocho bytes del marco de las funciones que lo llevan.',
    },
  ],
  citas: [{ recurso: '04-paper-2013-szekeres-sok-2013', lugar: 'pág. 12, §VIII.B' }],
});
