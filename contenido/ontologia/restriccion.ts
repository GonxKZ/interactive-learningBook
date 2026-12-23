import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'restriccion',
  nombre: 'restricción',
  ingles: 'constraint',
  variantes: ['restricciones'],
  necesidad:
    'Hay plantillas que solo tienen sentido con algunos tipos, y hay que poder decírselo al compilador en la firma.',
  definicion:
    'Una condición que han de cumplir los argumentos de una plantilla para que se pueda usar. Una plantilla de función que no la cumple se retira de las candidatas, como si no estuviera.',
  frontera:
    'Que se cumpla no asegura que el cuerpo compile. Nadie comprueba que la función pida todo lo que usa.',
  falsosAmigos: [],
  lenguajes: {
    c: { noExiste: 'No hay plantillas.' },
    cpp: {
      como: 'Con un concepto delante del parámetro o con una cláusula `requires`.',
      codigo: 'template <std::integral T> T doble(T n);',
    },
    java: { como: 'Se llama cota.', codigo: '<T extends Comparable<T>>' },
    python: { como: 'Se le acerca el argumento `bound` de `TypeVar`, que solo miran las herramientas.' },
    rust: {
      como: 'Se llama cota, y el cuerpo no puede usar nada que no esté en ella.',
      codigo: 'fn doble<T: Add>(n: T)',
    },
    cuda: { como: 'Igual que en C++.' },
  },
  vecinos: [
    { termino: 'concepto', vinculo: 'se-implementa-con', explicacion: 'Es lo que se suele pedir.' },
    { termino: 'plantilla-de-funcion', vinculo: 'presupone', explicacion: 'Es a quien se le suele poner.' },
  ],
  citas: [
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§13.5.1' },
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§13.5.3' },
  ],
});
