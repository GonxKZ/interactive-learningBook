import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'conversion-definida-por-el-usuario',
  nombre: 'conversión definida por el usuario',
  ingles: 'user-defined conversion',
  variantes: ['conversiones definidas por el usuario', 'conversión propia'],
  necesidad:
    'El compilador sabe pasar de `int` a `double`. De una clase que acabas de escribir no sabe nada, y se lo tienes que decir tú.',
  definicion:
    'La que hace una función de una clase. Puede ser un [[constructor-de-conversion|constructor]], que trae otro tipo a la clase, o una función `operator T()`, que la lleva a otro tipo.',
  frontera: 'El compilador pone una como mucho por cada valor. Si para llegar hacen falta dos, no llega.',
  falsosAmigos: [
    {
      palabra: 'usuario',
      idioma: 'es',
      aclaracion:
        'Es quien programa, aunque trabaje en la biblioteca estándar. La de `char const*` a `std::string` también se llama así.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'Se llama a una función, siempre a la vista.' },
    cpp: { como: 'Constructores y funciones de conversión.', codigo: 'operator double() const;' },
    java: {
      noExiste:
        'Se llama a un constructor o a un método. Solo se convierten solos los números y sus envoltorios, y cualquier cosa al unirla a un texto con `+`.',
    },
    python: {
      como: 'Hay métodos con ese papel, como `__float__`, que lo llama `float(x)`, y `__bool__`, que lo llama cualquier `if`.',
    },
    rust: { como: 'Se implementa `From`, y quien la quiere escribe `.into()`.' },
    cuda: { como: 'Las mismas que en C++, en el código de la CPU y en el de la GPU.' },
  },
  vecinos: [
    {
      termino: 'secuencia-de-conversion',
      vinculo: 'parte-de',
      explicacion: 'Es el paso del medio, si lo hay.',
    },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§11.4.8.1' }],
});
