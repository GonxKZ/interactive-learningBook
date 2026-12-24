import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'plantilla-abreviada',
  nombre: 'plantilla abreviada',
  ingles: 'abbreviated function template',
  variantes: ['plantillas abreviadas', 'plantilla de función abreviada'],
  necesidad:
    'Muchas plantillas de función usan el nombre de su parámetro una sola vez, y escribir `template <typename T>` para eso es más largo que la función.',
  definicion:
    'Una función con `auto` en el tipo de algún parámetro. Es una plantilla, con un parámetro escondido por cada `auto`, y delante de cada uno se puede poner un concepto.',
  frontera:
    'Dos `auto` son dos tipos distintos. Si tienen que ser el mismo, hay que escribir la plantilla entera.',
  falsosAmigos: [
    {
      palabra: 'auto',
      idioma: 'es',
      aclaracion:
        'En una variable, `auto` da un tipo y ya está. En un parámetro convierte la función en una plantilla.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'No hay plantillas.' },
    cpp: { como: 'Desde C++20.', codigo: 'auto doble(std::integral auto n) { return 2 * n; }' },
    java: { noExiste: 'Los parámetros de tipo se escriben siempre.' },
    python: {
      noExiste: 'Un parámetro puede llevar una anotación de tipo, y al ejecutar nadie la comprueba.',
    },
    rust: { como: 'Con `impl` y un rasgo en el tipo del parámetro.', codigo: 'fn pinta(x: impl Display)' },
    cuda: { como: 'Igual que en C++.' },
  },
  vecinos: [
    {
      termino: 'plantilla-de-funcion',
      vinculo: 'es-un',
      explicacion: 'Es la misma, escrita sin nombrar los parámetros.',
    },
    { termino: 'especificador-auto', vinculo: 'se-implementa-con', explicacion: 'Cada uno es un hueco.' },
  ],
  citas: [
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§9.3.4.6, párr. 22' },
    { recurso: '08-paper-2018-sutter-p1141r2-constrained-declarations', lugar: '«Abstract»' },
  ],
});
