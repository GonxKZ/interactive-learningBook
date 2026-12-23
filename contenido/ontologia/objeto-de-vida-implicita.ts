import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'objeto-de-vida-implicita',
  nombre: 'objeto de vida implícita',
  ingles: 'implicit-lifetime object',
  variantes: [
    'objetos de vida implícita',
    'tipo de vida implícita',
    'tipos de vida implícita',
    'implicit-lifetime type',
    'implicit-lifetime types',
    'implicit object creation',
  ],
  necesidad:
    'Miles de programas pedían una `struct` a `malloc` y escribían en ella sin construirla. Funcionaban, y según la norma de C++ no había allí ningún objeto. Hacía falta un nombre para los que pueden aparecer así.',
  definicion:
    '[[objeto]] que ciertas operaciones, como `malloc` o `memcpy`, crean sin que nadie lo construya, si con eso el programa tiene sentido. Solo vale para algunos [[tipo|tipos]]: los números y punteros, los arrays, las `struct` de datos sin destructor escrito y las clases con un constructor y un destructor triviales.',
  frontera:
    'Nace el objeto y no su valor. Sus miembros llevan lo que hubiera en los bytes. Si dentro tiene un miembro que necesita constructor, ese no nace. La regla está en C++ desde C++20; en C no hace falta, porque allí un trozo de memoria ya es un objeto.',
  falsosAmigos: [
    {
      palabra: 'tipo efectivo',
      idioma: 'es',
      aclaracion:
        'Es la respuesta de C a la misma pregunta. Allí el tipo de un trozo de `malloc` lo pone la última escritura.',
    },
    {
      palabra: 'trivially copyable',
      idioma: 'en',
      aclaracion:
        'Habla de si se puede copiar byte a byte. Un array de textos es de vida implícita y no se puede copiar así.',
    },
  ],
  lenguajes: {
    c: {
      noExiste: 'Un objeto es una región de memoria. Al escribir en ella con un tipo queda marcada con él.',
    },
    cpp: {
      como: 'Lo hacen `malloc` y sus parientes, `operator new`, `memcpy`, `memmove`, `std::bit_cast` y los arrays de `unsigned char` o de `std::byte`.',
      codigo: 'struct X { int a, b; };\nX* p = static_cast<X*>(std::malloc(sizeof(X)));\np->a = 1;',
    },
    java: {
      noExiste: 'Todo objeto se crea con `new` o con una operación del lenguaje que lo hace por dentro.',
    },
    python: { noExiste: 'No se puede tratar un trozo de memoria como un objeto desde el lenguaje.' },
    rust: {
      noExiste:
        'La memoria no tiene tipo. Lo que se exige es que los bytes sean válidos para el tipo con el que se leen.',
    },
    cuda: {
      como: 'Vale la regla de C++ en la CPU. En la GPU es costumbre dar por hecho lo mismo con lo que se copia con `cudaMemcpy`.',
    },
  },
  vecinos: [
    {
      termino: 'vida-util',
      vinculo: 'presupone',
      explicacion: 'Es una manera de que empiece sin constructor.',
    },
    {
      termino: 'tipo-efectivo',
      vinculo: 'alternativa-a',
      explicacion: 'C y C++ resuelven el mismo problema por caminos distintos.',
    },
  ],
  citas: [
    {
      recurso: '07-spec-2023-wg21-cpp23-n4950',
      lugar: '§6.7.2, párr. 10 a 13, §6.8.1, párr. 9, y §11.2, párr. 9',
    },
    { recurso: '07-paper-2020-smith-p0593r6-implicit-object-creation', lugar: '§2.1 y §3.1' },
  ],
});
