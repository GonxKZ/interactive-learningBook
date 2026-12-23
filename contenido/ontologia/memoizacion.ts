import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'memoizacion',
  nombre: 'memoización',
  ingles: 'memoization',
  variantes: ['memoizar', 'memoizada', 'memoizado', 'memo'],
  necesidad:
    'Una función a la que se le pregunta muchas veces lo mismo repite cada vez todo el trabajo, aunque la respuesta no pueda cambiar.',
  definicion:
    'Guardar lo que contesta una función junto a lo que se le preguntó, y mirar ahí antes de volver a calcularlo.',
  frontera:
    'Vale para funciones que con los mismos datos contestan siempre lo mismo y no hacen nada más. Lo guardado ocupa memoria, y nadie lo borra si no se dice.',
  falsosAmigos: [
    {
      palabra: 'memorización',
      idioma: 'es',
      aclaracion: 'Se escribe sin erre. Viene de *memo*, una nota para acordarse de algo.',
    },
  ],
  lenguajes: {
    c: { como: 'Se hace a mano, con un array o una tabla hash donde buscar antes de calcular.' },
    cpp: { como: 'A mano, por ejemplo con `std::unordered_map`.' },
    java: { como: 'A mano, por ejemplo con `Map.computeIfAbsent`.' },
    python: {
      como: 'El decorador `functools.cache` lo hace por ti si los argumentos se pueden usar como clave de un diccionario.',
      codigo: '@cache\ndef fib(n):\n    return n if n < 2 else fib(n - 1) + fib(n - 2)',
    },
    rust: { como: 'A mano, por ejemplo con `HashMap`.' },
    cuda: { como: 'No hay nada hecho. Lo habitual en la GPU es rellenar la tabla en orden.' },
  },
  vecinos: [
    {
      termino: 'programacion-dinamica',
      vinculo: 'se-distingue-de',
      explicacion:
        'Con la memoización el orden lo pone la recursión, y solo se calcula lo que alguien pide. Rellenando una tabla el orden lo pones tú.',
    },
  ],
  citas: [
    { recurso: 'dpv-2006-ch06', lugar: '«Memoization», p. 15' },
    { recurso: 'mit-6006-2020-lec15', lugar: '«Re-using Subproblem Solutions», p. 3' },
  ],
});
