import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'clausula-requires',
  nombre: 'cláusula requires',
  ingles: 'requires-clause',
  variantes: ['cláusulas requires', 'requires-clause'],
  necesidad:
    'Una condición que junta varias cosas, o que relaciona dos tipos, no cabe en el sitio del `typename`.',
  definicion:
    'La palabra `requires` seguida de una condición, detrás de los parámetros de la plantilla o al final de la firma de la función. Le pone a la plantilla esa [[restriccion|restricción]].',
  frontera:
    'Se escribe igual que la [[expresion-requires|expresión requires]]. Esta espera un `bool`, y la otra lo da.',
  falsosAmigos: [],
  lenguajes: {
    c: { noExiste: 'No hay plantillas.' },
    cpp: {
      como: 'Desde C++20.',
      codigo: 'template <typename T>\n    requires (sizeof(T) <= 8)\nvoid guardar(T x);',
    },
    java: { noExiste: 'Las cotas solo van en la lista de parámetros.' },
    python: { noExiste: 'No hay nada parecido.' },
    rust: { como: 'Con `where`.', codigo: 'fn mayor<T>(a: T, b: T) -> T where T: Ord' },
    cuda: { como: 'Igual que en C++.' },
  },
  vecinos: [
    { termino: 'restriccion', vinculo: 'se-implementa-con', explicacion: 'Es lo que pone.' },
    {
      termino: 'expresion-requires',
      vinculo: 'se-distingue-de',
      explicacion: 'Se llaman igual, y muchas veces van seguidas.',
    },
  ],
  citas: [
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§13.1, párrs. 1 y 9' },
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§13.5.3' },
  ],
});
