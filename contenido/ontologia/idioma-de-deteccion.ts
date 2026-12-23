import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'idioma-de-deteccion',
  nombre: 'idioma de detección',
  ingles: 'detection idiom',
  variantes: ['detección con void_t'],
  necesidad:
    'Se quiere saber si con un objeto de un tipo se puede escribir algo, como `x.clear()`, sin que preguntarlo sea un error.',
  definicion:
    'Un [[rasgo-de-tipo|rasgo de tipo]] con dos versiones. La general dice que no. La otra dice que sí, y lleva la expresión metida en su lista de argumentos, dentro de un `std::void_t`, de manera que solo existe si la expresión vale.',
  frontera: 'Dice si se puede escribir, y no qué hace. Un `clear` que no vacíe nada contesta que sí.',
  falsosAmigos: [
    {
      palabra: 'duck typing',
      idioma: 'en',
      aclaracion:
        'La idea se parece, porque se mira lo que el objeto sabe hacer y no de qué clase es. Aquí se mira al compilar.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'No tiene plantillas.' },
    cpp: { como: 'Con `std::void_t`, y desde C++20 con `requires`.', codigo: 'requires { x.clear(); }' },
    java: { noExiste: 'Se pide una interfaz.' },
    python: { como: "`hasattr(x, 'clear')`, al ejecutar." },
    rust: { noExiste: 'Se pide un rasgo.' },
    cuda: { como: 'Igual que en C++.' },
  },
  vecinos: [
    {
      termino: 'sfinae',
      vinculo: 'se-implementa-con',
      explicacion: 'La expresión que no vale retira la especialización.',
    },
    { termino: 'rasgo-de-tipo', vinculo: 'es-un', explicacion: 'Contesta un sí o un no sobre un tipo.' },
  ],
  citas: [
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§21.3.3' },
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§13.10.3.1, párr. 8' },
  ],
});
