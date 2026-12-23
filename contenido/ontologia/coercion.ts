import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'coercion',
  nombre: 'coerción',
  ingles: 'coercion',
  variantes: ['coerciones', 'conversión implícita'],
  necesidad:
    'En `mitad(7)` la función pide un `double` y se le da un entero. En Rust es un error. En C, en C++ y en Java el programa compila, y alguien tiene que haber convertido el 7.',
  definicion:
    'La conversión que pone el compilador, sin que nadie la escriba, para que un valor encaje en el tipo que se pide.',
  frontera:
    'Es una operación, y se ejecuta. El 7 que llega a `mitad` tiene otros bits que el 7 que salió. Si la conversión la pide quien programa se habla de molde.',
  falsosAmigos: [
    {
      palabra: 'coercion',
      idioma: 'en',
      aclaracion:
        'En inglés corriente es obligar a alguien por la fuerza. Aquí no hay más que un cambio de tipo automático.',
    },
  ],
  lenguajes: {
    c: { como: 'Muchas, sobre todo entre números.', codigo: 'double x = 7;' },
    cpp: {
      como: 'Las de C y las que añadan las clases, con constructores y con operadores de conversión.',
      codigo: 'std::string s = "hola";',
    },
    java: { como: 'Entre primitivos, solo hacia uno más ancho.', codigo: 'double x = 7;' },
    python: {
      como: 'Los operadores entre `int` y `float` pasan a `float`. Las funciones no convierten nada.',
    },
    rust: {
      como: 'Casi ninguna. De `i32` a `f64` hay que escribir `f64::from(x)`. Se conservan unas pocas entre referencias, como `&String` a `&str`.',
    },
    cuda: {
      como: 'Las de C++. Entre `float` y `double` conviene mirarlas, porque cambian lo que tarda la cuenta.',
    },
  },
  vecinos: [
    {
      termino: 'polimorfismo',
      vinculo: 'es-un',
      explicacion: 'Por ella la función parece aceptar varios tipos, y por dentro solo acepta uno.',
    },
  ],
  citas: [{ recurso: '05-1985-cardelli-wegner-on-understanding-types-polymorphism', lugar: '§1.3, pág. 5' }],
});
