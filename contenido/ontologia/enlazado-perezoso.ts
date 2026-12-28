import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'enlazado-perezoso',
  nombre: 'enlazado perezoso',
  ingles: 'lazy binding',
  variantes: ['resolución perezosa', 'lazy binding', 'enlace perezoso'],
  necesidad:
    'Un programa grande nombra miles de funciones de fuera y en cada ejecución usa unas pocas. Buscarlas todas antes de empezar es trabajo que quizá no sirva.',
  definicion:
    'No buscar una función hasta que alguien la llama por primera vez. Mientras tanto, su casilla de la [[got|GOT]] apunta a un código que hace la búsqueda, escribe la dirección buena y salta a ella.',
  frontera:
    'Solo vale para funciones que se llaman a través de la [[plt|PLT]]. Las variables se buscan al arrancar, porque leerlas no pasa por ningún código que pueda intervenir. Y obliga a que la tabla se pueda escribir mientras el programa corre.',
  falsosAmigos: [
    {
      palabra: 'evaluación perezosa',
      idioma: 'es',
      aclaracion:
        'En un lenguaje, es no calcular un valor hasta que se usa. La idea es la misma, y lo que se retrasa, distinto.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'plt',
      vinculo: 'se-implementa-con',
      explicacion: 'La segunda mitad de cada parada existe para la primera llamada.',
    },
    {
      termino: 'enlazado-dinamico',
      vinculo: 'parte-de',
      explicacion: 'Es una de las dos maneras de hacerlo. La otra es resolver todo al arrancar.',
    },
  ],
  citas: [
    { recurso: '06-2007-taylor-linkers-complete-20-parts', lugar: 'parte 4' },
    { recurso: '06-2026-gnu-ld-linker-manual', lugar: '§2.1, «-z lazy» y «-z now»' },
  ],
});
