import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'busqueda-de-patrones',
  nombre: 'búsqueda de patrones',
  ingles: 'pattern matching',
  variantes: ['buscar un patrón', 'búsqueda de subcadenas', 'string matching', 'substring search'],
  necesidad:
    'Hay que saber si una palabra sale en un texto, y dónde. Comparar en todos los sitios funciona, y según el texto cuesta una pasada o cientos.',
  definicion:
    'Encontrar los sitios de un texto en los que aparece, letra por letra, una cadena más corta que se llama patrón.',
  frontera:
    'Aquí el patrón es una cadena fija. Con una [[expresion-regular|expresión regular]] se buscan a la vez todas las cadenas que describe, y hace falta otra máquina.',
  falsosAmigos: [
    {
      palabra: 'encaje de patrones',
      idioma: 'es',
      aclaracion:
        'En Rust, Haskell o Python es elegir un caso según la forma que tenga un dato. En inglés se llama también pattern matching.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'funcion-de-fallo',
      vinculo: 'se-implementa-con',
      explicacion: 'Es la tabla con la que KMP busca sin volver a leer el texto.',
    },
    {
      termino: 'automata-finito',
      vinculo: 'se-implementa-con',
      explicacion: 'Un patrón se puede convertir en una máquina que lee el texto letra a letra.',
    },
  ],
  citas: [
    { recurso: 'knuth-morris-pratt-1977-kmp', lugar: 'p. 1' },
    { recurso: 'laaksonen-2018-cph', lugar: 'p. 253' },
  ],
});
