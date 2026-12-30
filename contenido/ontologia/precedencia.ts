import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'precedencia',
  nombre: 'precedencia',
  ingles: 'operator precedence',
  variantes: ['precedencias', 'operator precedence', 'precedencia de operadores'],
  necesidad:
    'En `a + b * c`, la `b` está entre dos operadores y los dos la quieren. Escribir siempre los paréntesis cansa, así que hay que ponerse de acuerdo en quién se la queda.',
  definicion:
    'Un orden entre los operadores de un lenguaje. Cuando dos se disputan el mismo operando se lo queda el que tiene más, y el otro recibe el resultado.',
  frontera:
    'Dice cómo se agrupa una expresión, no qué se calcula antes. En `f() + g() * h()`, C deja que se llame a `f` la primera o la última. Entre dos operadores con la misma precedencia decide la [[asociatividad]].',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'asociatividad',
      vinculo: 'se-distingue-de',
      explicacion: 'La precedencia compara operadores distintos. La asociatividad deshace los empates.',
    },
    {
      termino: 'gramatica',
      vinculo: 'se-implementa-con',
      explicacion:
        'Con una regla por cada nivel, donde cada una llama a la del nivel siguiente. También se puede hacer con un número por operador.',
    },
  ],
  citas: [
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.5.1, ¶3 y nota 82' },
    { recurso: '06-1973-pratt-top-down-operator-precedence', lugar: '§2.2' },
  ],
});
