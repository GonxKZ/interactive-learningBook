import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'tipado-estatico',
  nombre: 'tipado estático',
  ingles: 'static typing',
  variantes: ['static typing', 'statically typed', 'estáticamente tipado'],
  necesidad:
    'Para traducir `a + b` hay que saber antes de ejecutar si se suman enteros o números con decimales, porque la instrucción es otra. Hace falta un nombre para los lenguajes en los que eso se sabe siempre leyendo el programa.',
  definicion:
    'Que el [[tipo|tipo]] de cada expresión se pueda determinar leyendo el programa, sin ejecutarlo.',
  frontera:
    'Dice cuándo se conocen los tipos, y nada más. Que haya que escribirlos, que el lenguaje convierta unos en otros o que un error no pueda estropear la memoria son otras preguntas. Y casi todos estos lenguajes dejan alguna comprobación para la ejecución, como los límites de un array en Java.',
  falsosAmigos: [
    {
      palabra: 'static',
      idioma: 'en',
      aclaracion:
        'La palabra `static` de C, C++ y Java habla de cuánto vive una variable, de quién ve un nombre o de a quién pertenece un miembro. No tiene que ver con esto.',
    },
    {
      palabra: 'tipado fuerte',
      idioma: 'es',
      aclaracion:
        'No tiene una definición aceptada. Con un texto de Cardelli de 1985, C sería fuerte por ser de tipado estático. En otro de 1996, el propio Cardelli lo pone entre los débiles, y entre los fuertes a LISP, que es dinámico.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Cada expresión tiene un tipo al compilar. Con un `void *` y un molde, el programa puede decirle al compilador que ahí hay otra cosa, y no lo comprueba nadie.',
    },
    cpp: {
      como: 'Como en C, con el compilador resolviendo además qué función sobrecargada se llama. `auto` deja que el tipo lo escriba él, y sigue siendo uno y para siempre.',
      codigo: 'auto x = 1;   // int\nx = "hola";   // no compila',
    },
    java: {
      como: 'La especificación lo dice en la primera frase del capítulo de tipos, que cada variable y cada expresión tienen un tipo conocido al compilar. Además, cada objeto recuerda su clase.',
    },
    python: {
      noExiste:
        'El intérprete no comprueba ningún tipo antes de ejecutar. Las anotaciones, como `x: int`, las leen otros programas.',
    },
    rust: {
      como: 'El compilador tiene que conocer el tipo de todas las variables. Muchas veces lo deduce de cómo se usan después.',
    },
    cuda: { como: 'El mismo que en C++, también en el código de la GPU.' },
  },
  vecinos: [
    {
      termino: 'tipo',
      vinculo: 'presupone',
      explicacion: 'Lo que se conoce antes de ejecutar es el tipo de cada expresión.',
    },
    {
      termino: 'tipado-dinamico',
      vinculo: 'alternativa-a',
      explicacion:
        'En uno el tipo está en el programa y se mira una vez, y en el otro va con cada valor y se mira al operar.',
    },
  ],
  citas: [
    { recurso: '05-1985-cardelli-wegner-on-understanding-types-polymorphism', lugar: '§1.2' },
    { recurso: '08-paper-1996-cardelli-type-systems', lugar: 'pág. 3 y 4' },
    { recurso: '09-2026-jls27', lugar: '§4' },
    { recurso: '10-2026-the-rust-programming-language-print', lugar: '«Data Types»' },
  ],
});
