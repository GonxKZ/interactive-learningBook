import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'llamada-de-cola',
  nombre: 'llamada de cola',
  ingles: 'tail call',
  variantes: ['llamadas de cola', 'recursión de cola', 'tail call', 'tail calls', 'tail recursion'],
  necesidad:
    'Una función que se llama a sí misma gasta un marco de pila en cada llamada, y con diez millones se acaba la pila. Si al volver no queda nada por hacer, el marco no hacía falta.',
  definicion:
    'Llamada que es lo último que hace una función, de modo que lo que devuelva la llamada es lo que devuelve la función.',
  frontera:
    'Lo que manda es lo que falta por hacer al volver. En `return n + suma(n - 1)`, la llamada está al final de la línea y no es de cola, porque queda una suma. Que sea de cola tampoco garantiza que no gaste pila. Scheme lo exige, y en C depende del compilador y de sus opciones.',
  falsosAmigos: [
    {
      palabra: 'cola',
      idioma: 'es',
      aclaracion:
        'La estructura en la que sale primero lo que entró primero. En inglés son *queue* y *tail*, y aquí se habla de la segunda.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'recursion',
      vinculo: 'se-distingue-de',
      explicacion: 'Una llamada de cola puede ser a cualquier función, también a otra distinta.',
    },
    {
      termino: 'marco-de-llamada',
      vinculo: 'presupone',
      explicacion: 'Es lo que se puede soltar antes de llamar.',
    },
  ],
  citas: [{ recurso: '05-2013-shinn-cowan-gleckler-r7rs-scheme-report', lugar: '§3.5, p. 11' }],
});
