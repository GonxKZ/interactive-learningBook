import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'atributo',
  nombre: 'atributo',
  ingles: 'attribute',
  variantes: ['atributos'],
  necesidad:
    'Quieres que el compilador avise si alguien llama a `guardar()` y no mira si ha fallado. No es parte de lo que hace la función ni de su tipo, y no hay ninguna palabra del lenguaje para eso.',
  definicion:
    'Un dato para el compilador, escrito entre dobles corchetes junto a aquello de lo que habla. Unos cambian los avisos y otros le dejan suponer algo o guardar los datos más juntos.',
  frontera:
    'Si se quitan todos, un programa correcto sigue haciendo algo que ya podía hacer antes. Uno que el compilador no conoce se ignora, así que una errata en el nombre lo deja sin efecto.',
  falsosAmigos: [
    {
      palabra: 'attribute',
      idioma: 'en',
      aclaracion:
        'En Python y en otros lenguajes, *attribute* es un dato que pertenece a un objeto. En C++ a eso se le llama miembro.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Desde C23, con la misma escritura.',
      codigo: '[[nodiscard("mira si ha fallado")]] int guardar(void);',
    },
    cpp: {
      como: 'Desde C++11. Los de un compilador llevan su nombre delante, como `[[gnu::hot]]`.',
      codigo: '[[nodiscard("mira si ha fallado")]] bool guardar();',
    },
    java: {
      como: 'Son las anotaciones. Se pueden escribir nuevas y leerlas mientras el programa corre.',
      codigo: '@Deprecated void quitar() {}',
    },
    python: {
      como: 'Se le parecen los decoradores, que sí cambian la función. Son otra función que la recibe y devuelve la que se usará.',
      codigo: '@functools.cache',
    },
    rust: {
      como: 'Con una almohadilla. También hacen de instrucciones para generar código.',
      codigo: '#[must_use]\nfn guardar() -> bool { true }',
    },
    cuda: {
      como: 'Los de C++, y además los suyos, como `__global__` y `__device__`, que se escriben sin corchetes.',
    },
  },
  vecinos: [
    {
      termino: 'declaracion',
      vinculo: 'parte-de',
      explicacion: 'Va dentro de una declaración o delante de una sentencia, y habla de ella.',
    },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§9.12.1, párrs. 5 y 6' }],
});
