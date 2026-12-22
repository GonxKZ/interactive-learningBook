import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'ocultacion',
  nombre: 'ocultación',
  ingles: 'shadowing',
  variantes: ['shadowing', 'name hiding'],
  necesidad:
    'Un bloque declara una `x` y otro que está dentro declara la suya. Dentro hay dos variables vivas con el mismo nombre, y al escribir `x` solo se llega a una. Hace falta una palabra para lo que le pasa a la otra.',
  definicion:
    'Lo que ocurre cuando una declaración interior usa un [[nombre]] que ya tenía otra de un bloque que la contiene. En la parte del texto en la que manda la de dentro, escribir el nombre lleva a ella, y así no hay manera de llegar a la de fuera.',
  frontera:
    'Solo afecta al nombre. El objeto de fuera conserva su sitio y su valor, y un puntero que lleve hasta él puede leerlo y cambiarlo. En algunos lenguajes hay además una manera de nombrar lo tapado, como `::x` en C++ para una variable global o `this.x` en Java para un campo.',
  falsosAmigos: [
    {
      palabra: 'hiding',
      idioma: 'en',
      aclaracion:
        'Las normas de C y de C++ dicen *hidden* y los programadores, *shadowing*. En Java son dos cosas distintas. *Shadowing* es esto, y *hiding* es lo que le hace un campo de una clase al campo con el mismo nombre de la clase de la que hereda.',
    },
    {
      palabra: 'information hiding',
      idioma: 'en',
      aclaracion:
        'La ocultación de información es una manera de diseñar programas en la que cada módulo esconde a los demás cómo está hecho por dentro. Con dos nombres iguales no tiene nada que ver.',
    },
  ],
  lenguajes: {
    c: {
      como: 'El nombre de dentro manda desde que se declara hasta la llave que cierra su bloque. GCC y Clang avisan si se les pide con `-Wshadow`.',
      codigo: 'int x = 1;\n{\n    int x = 2;   /* oculta a la de fuera */\n}\n/* aquí x vuelve a valer 1 */',
    },
    cpp: {
      como: 'Como en C, y también un miembro de una clase oculta a los de sus clases base que se llamen igual, aunque sean funciones con otros parámetros.',
      codigo: 'int x = 1;\nint main() {\n    int x = 2;\n    return ::x;   // la global: 1\n}',
    },
    java: {
      como: 'Una variable local puede ocultar un campo, y entonces al campo se llega con `this`. A otra variable local del mismo método no la puede ocultar, porque el programa no compila.',
      codigo: 'class Cuenta {\n    int saldo;\n    Cuenta(int saldo) { this.saldo = saldo; }\n}',
    },
    python: {
      como: 'Una asignación dentro de una función crea una variable local que oculta a la del módulo en toda la función, también en las líneas de antes. Para usar la de fuera hay que escribir `global` o `nonlocal`.',
      codigo: 'x = 1\ndef f():\n    x = 2   # otra x\nf()\nprint(x)    # 1',
    },
    rust: {
      como: 'Es corriente y se usa a propósito. Un `let` puede ocultar a otro del mismo bloque, por ejemplo para quedarse con el valor ya convertido y perder de vista el anterior.',
      codigo: 'let x = 5;\n{\n    let x = x + 1;   // 6\n}\nlet x = x * 10;      // 50',
    },
    cuda: { como: 'La de C++, también dentro de un kernel.' },
  },
  vecinos: [
    {
      termino: 'ambito',
      vinculo: 'presupone',
      explicacion: 'Hay ocultación cuando el ámbito de un nombre cae dentro del de otro que se llama igual.',
    },
    {
      termino: 'vida-util',
      vinculo: 'se-distingue-de',
      explicacion:
        'Lo que está oculto sigue vivo. Cuando acaba el bloque de dentro, reaparece tal como estuviera.',
    },
  ],
  citas: [
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.2.1, párr. 4' },
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§6.5.2 y §8.8, párr. 1' },
    { recurso: '09-2026-jls27', lugar: '§6.4, §6.4.1 y §8.3' },
    { recurso: '09-2026-python-executionmodel', lugar: '§4.2.2' },
    { recurso: '10-2026-the-rust-reference-print', lugar: '«Pattern binding shadowing»' },
  ],
});
