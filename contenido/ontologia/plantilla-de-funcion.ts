import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'plantilla-de-funcion',
  nombre: 'plantilla de función',
  ingles: 'function template',
  variantes: ['plantillas de función'],
  necesidad: 'Hay que escribir `maximo` para cada tipo que se pueda comparar, y no se sabe cuáles van a ser.',
  definicion:
    'Una [[plantilla]] de la que salen funciones. Cada juego de argumentos da una distinta, con su código y con su dirección.',
  frontera:
    'No se puede llamar a la plantilla ni pedir su dirección sin que quede claro el tipo. Lo que se llama es una de las funciones que salen de ella.',
  falsosAmigos: [
    {
      palabra: 'template function',
      idioma: 'en',
      aclaracion:
        'Se usa para lo mismo, y también para una función ya generada, como `maximo<int>`. La norma solo dice *function template*.',
    },
  ],
  lenguajes: null,
  vecinos: [
    { termino: 'plantilla', vinculo: 'es-un', explicacion: 'Es la clase de plantilla que da funciones.' },
    {
      termino: 'funcion',
      vinculo: 'se-distingue-de',
      explicacion: 'Una función ya tiene todos sus tipos. A la plantilla le faltan.',
    },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§13.7.7.1, párr. 1' }],
});
