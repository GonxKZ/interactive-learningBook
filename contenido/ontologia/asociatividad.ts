import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'asociatividad',
  nombre: 'asociatividad',
  ingles: 'associativity',
  variantes: ['associativity', 'asociativo por la izquierda', 'asociativo por la derecha'],
  necesidad: 'En `10 - 2 - 5` los dos operadores son iguales, y según por dónde se agrupe sale 3 o 13.',
  definicion:
    'El lado hacia el que se agrupan varios operadores seguidos de la misma [[precedencia]]. Si es la izquierda, `a - b - c` es `(a - b) - c`. Si es la derecha, `a ** b ** c` es `a ** (b ** c)`.',
  frontera:
    'Un operador puede no tener ninguna de las dos, y entonces ponerlo dos veces seguidas es un error. En L pasa con las comparaciones.',
  falsosAmigos: [
    {
      palabra: 'propiedad asociativa',
      idioma: 'es',
      aclaracion:
        'En matemáticas quiere decir que da igual cómo se agrupe. La suma de enteros la cumple y la resta no, y las dos se agrupan por la izquierda.',
    },
    {
      palabra: 'associativity',
      idioma: 'en',
      aclaracion:
        'En una memoria caché es en cuántos sitios puede estar una línea. Solo comparten el nombre.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'precedencia',
      vinculo: 'presupone',
      explicacion: 'Solo hace falta cuando la precedencia de los dos operadores es la misma.',
    },
  ],
  citas: [
    { recurso: '06-2021-nystrom-crafting-interpreters-06-parsing-expressions', lugar: '§6.1' },
    { recurso: '06-1973-pratt-top-down-operator-precedence', lugar: '§2.2' },
  ],
});
