import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'rasgo',
  nombre: 'rasgo',
  ingles: 'trait',
  variantes: ['rasgos', 'trait', 'traits'],
  necesidad:
    'Una función que suma áreas vale para un cuadrado y para un rectángulo, y no vale para un texto. Hace falta poder decir qué le pide a un tipo, y que el compilador lo compruebe.',
  definicion:
    'En Rust, una lista de métodos, tipos y constantes que un tipo promete tener. Un tipo la cumple cuando alguien escribe `impl Rasgo for Tipo`. Se usa como condición de una función genérica o como [[objeto-rasgo]].',
  frontera:
    'No guarda datos y no se puede crear un valor de un rasgo a secas. Tampoco basta con que un tipo tenga métodos con los mismos nombres. Hay que escribir la implementación.',
  falsosAmigos: [
    {
      palabra: 'trait',
      idioma: 'en',
      aclaracion:
        'Las clases de `<type_traits>` de C++ preguntan cosas sobre un tipo. Un rasgo de Rust es una promesa del tipo.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'Se hace a mano, con una estructura de punteros a función.' },
    cpp: {
      como: 'Lo más cercano es un concepto, que comprueba si las expresiones compilan sin que el tipo tenga que declarar nada. Con funciones virtuales, una clase abstracta.',
    },
    java: {
      como: 'Una interfaz. La tiene que declarar la propia clase, así que no se le puede añadir a una ajena.',
    },
    python: { como: 'Un protocolo o una clase abstracta. Al ejecutar solo importa que el método exista.' },
    rust: {
      como: 'Se declara con `trait` y se cumple con `impl`.',
      codigo:
        'trait Forma {\n    fn area(&self) -> u64;\n}\n\nimpl Forma for Cuadrado {\n    fn area(&self) -> u64 { self.0 * self.0 }\n}',
    },
    cuda: { noExiste: 'Es C++, con sus conceptos y sus clases abstractas.' },
  },
  vecinos: [
    {
      termino: 'despacho-dinamico',
      vinculo: 'se-distingue-de',
      explicacion:
        'Un rasgo se puede usar sin él. Con una función genérica, la llamada se decide al compilar.',
    },
  ],
  citas: [{ recurso: '10-2026-the-rust-reference-print', lugar: '«Traits»' }],
});
