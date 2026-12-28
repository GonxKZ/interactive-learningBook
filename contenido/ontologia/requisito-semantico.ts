import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'requisito-semantico',
  nombre: 'requisito semántico',
  ingles: 'semantic requirement',
  variantes: ['requisitos semánticos'],
  necesidad:
    'Un algoritmo no necesita solo que exista un `<`. Necesita que ese `<` ordene de verdad, y si no lo hace falla aunque compile.',
  definicion:
    'Lo que tienen que hacer las operaciones de un tipo, y no solo cómo se escriben. Se pone en la documentación, a menudo como un axioma.',
  frontera:
    'El compilador no lo comprueba. En la biblioteca, usar un tipo que no lo cumple deja mal hecho el programa entero, sin que nadie tenga que avisar.',
  falsosAmigos: [],
  lenguajes: {
    c: { como: 'Se escriben en la documentación, como los de la función que recibe `qsort`.' },
    cpp: { como: 'Debajo de cada concepto de la biblioteca hay un párrafo con los suyos.' },
    java: { como: 'En la documentación, como los de `equals` y `compareTo`.' },
    python: { como: 'En la documentación, como los de `__hash__` y `__eq__`.' },
    rust: { como: 'En la documentación del rasgo, como los de `Ord`.' },
    cuda: { como: 'Igual que en C++.' },
  },
  vecinos: [
    {
      termino: 'concepto',
      vinculo: 'se-distingue-de',
      explicacion: 'El concepto comprueba que se puede escribir, y esto dice qué tiene que hacer.',
    },
    {
      termino: 'tipo-regular',
      vinculo: 'presupone',
      explicacion: 'Son los requisitos de copiar y comparar, que casi todos dan por hechos.',
    },
  ],
  citas: [
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§16.4.5.11' },
    { recurso: '08-book-2009-stepanov-elements-of-programming', lugar: '§1.7, pág. 10' },
  ],
});
