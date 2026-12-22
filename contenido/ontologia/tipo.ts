import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'tipo',
  nombre: 'tipo',
  ingles: 'type',
  variantes: ['tipo de datos', 'data type'],
  necesidad:
    'Los bytes `63 61 6a 61` pueden ser un entero, un número con decimales o la palabra «caja», y nada en ellos dice cuál. Alguien tiene que decirle al compilador cómo leerlos y qué instrucción poner cuando en el programa pone `+`.',
  definicion:
    'Lo que dice qué combinaciones de bits son un [[valor|valor]] y cuál, cuánto ocupan y qué operaciones se pueden hacer con ellos.',
  frontera:
    'Esta es la parte del tipo que mira a la memoria. Un tipo sirve también para que el compilador rechace programas y para separar cosas que se guardan igual, como unos metros y unos segundos que son los dos `double`. Y en algunos lenguajes el tipo es de la variable, y en otros, del objeto.',
  falsosAmigos: [
    {
      palabra: 'clase',
      idioma: 'es',
      aclaracion:
        'Una clase declara un tipo nuevo, pero hay tipos que no son clases, como `int` o «puntero a `int`».',
    },
  ],
  lenguajes: {
    c: {
      como: 'Lo que significa el valor guardado en un objeto lo determina el tipo de la expresión con la que se lee. Se comprueba al compilar y después no queda en el programa.',
    },
    cpp: {
      como: 'Como en C, con más maneras de crear tipos. Un objeto tiene un tipo desde que se crea, y el de las clases con funciones virtuales se puede consultar mientras el programa corre.',
    },
    java: {
      como: 'Los hay primitivos, como `int`, y de referencia. Lo tienen las variables y las expresiones, y se comprueba al compilar. Cada objeto recuerda además su clase.',
    },
    python: {
      como: 'Lo tiene cada objeto, y un mismo nombre puede pasar de uno a otro de tipo distinto. Decide qué operaciones admite el objeto y qué valores puede tener, y `type(x)` lo da mientras el programa corre.',
      codigo: 'x = 1\ntype(x)      # int\nx = "uno"\ntype(x)      # str: ha cambiado el objeto, no x',
    },
    rust: {
      como: 'Define cómo se interpreta la memoria que guarda un valor y qué operaciones se pueden hacer con él. Lo tiene cada variable y cada valor, y el compilador puede deducirlo.',
    },
    cuda: { como: 'Los de C++, más los tipos vectoriales como `float4`.' },
  },
  vecinos: [
    {
      termino: 'objeto',
      vinculo: 'se-distingue-de',
      explicacion:
        'El tipo está en el programa que escribes y vale para todos los objetos de ese tipo. Cada objeto está en la memoria mientras el programa corre.',
    },
  ],
  citas: [
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.2.5, párr. 1' },
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§6.7.2, párr. 1, y §6.8' },
    { recurso: '09-2026-jls27', lugar: '§4.1' },
    { recurso: '08-guide-2026-python-datamodel', lugar: '§3.1' },
    { recurso: '10-2026-the-rust-reference-print', lugar: '«Types»' },
  ],
});
