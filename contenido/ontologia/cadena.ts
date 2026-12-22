import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'cadena',
  nombre: 'cadena',
  ingles: 'string',
  variantes: ['cadena de caracteres'],
  necesidad:
    'Un puntero al primer carácter de un texto no dice dónde acaba. Hace falta un acuerdo para saberlo, y cada lenguaje ha elegido el suyo.',
  definicion:
    'En C, sucesión de caracteres que acaba en el primer carácter nulo y lo incluye. El lenguaje no tiene un tipo para ella. Hay una cadena en un array de `char` cuando alguno de sus elementos vale cero.',
  frontera:
    'Un array de `char` sin ningún cero no contiene una cadena, aunque se vea un texto en él, y pasarlo a `strlen` o a `printf` con `%s` es comportamiento indefinido. La longitud cuenta bytes, no letras, y en UTF-8 una `ñ` ocupa dos.',
  falsosAmigos: [
    {
      palabra: 'string',
      idioma: 'en',
      aclaracion:
        'En casi todos los lenguajes posteriores, `string` es un tipo que conoce su longitud. En C es solo un acuerdo sobre cómo acaba el texto.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Un array de `char` con un cero al final. `strlen` tiene que recorrerlo para saber cuánto mide.',
      codigo: 'char s[] = "hola";   /* cinco bytes: h o l a \\0 */',
    },
    cpp: {
      como: 'Conserva las de C y añade `std::string`, que guarda la longitud aparte y se encarga de su memoria. Un literal sigue siendo un array acabado en cero.',
    },
    java: {
      como: '`String` es una clase, y sus objetos no se pueden modificar. Un `char[]` es otra cosa, y ninguno de los dos acaba en un carácter nulo.',
    },
    python: {
      como: 'El tipo `str`, una sucesión inmutable de caracteres Unicode. `len` cuenta caracteres. Para los bytes está `bytes`.',
    },
    rust: {
      como: '`&str` y `String` guardan la longitud y contienen siempre UTF-8 válido. Para hablar con C existe `CStr`, acabada en cero, con literales como `c"hola"`.',
    },
    cuda: {
      como: 'Las de C, sin casi nada de su biblioteca. En la GPU se trabaja poco con textos.',
    },
  },
  vecinos: [
    {
      termino: 'objeto',
      vinculo: 'se-distingue-de',
      explicacion:
        'El objeto es el array, y puede ser más largo que la cadena que contiene. Lo que haya después del primer cero ya no forma parte de ella.',
    },
  ],
  citas: [
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§7.1.1, párr. 1' },
    { recurso: '05-1993-ritchie-hopl2-development-of-c-language-pdf', lugar: 'pág. 4' },
    { recurso: '09-2026-jls27', lugar: '§10.9' },
  ],
});
