import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'entero-sin-signo',
  nombre: 'entero sin signo',
  ingles: 'unsigned integer',
  variantes: ['enteros sin signo', 'unsigned', 'unsigned integer'],
  necesidad:
    'Hay números que no son nunca negativos, como el tamaño de un archivo o los bits de una huella. Con ellos se puede aprovechar la mitad de los patrones que un tipo con signo gasta en negativos, y contar con que las cuentas den la vuelta de una forma conocida.',
  definicion:
    'Un entero que reparte sus 2ⁿ patrones de [[bit|bits]] entre los números de 0 a 2ⁿ − 1. En C, sus cuentas se hacen módulo 2ⁿ: lo que no cabe da la vuelta, y eso es lo que manda la norma.',
  frontera:
    'Sirve para contar módulo 2ⁿ, y no impide que algo sea negativo. Si restas 3 − 5 sin signo sale un número enorme, sin que nadie avise. Los tipos más estrechos que `int` se convierten en `int`, con signo, antes de cada cuenta.',
  falsosAmigos: [
    {
      palabra: 'unsigned',
      idioma: 'en',
      aclaracion:
        'No quiere decir «prohibido poner negativos». Asignar −1 a un `unsigned` compila y deja el número más grande que cabe.',
    },
  ],
  lenguajes: {
    c: {
      como: 'De `unsigned char` a `unsigned long long`, y los de anchura exacta `uint8_t` a `uint64_t`. Al mezclarlos con enteros con signo igual de anchos, ganan ellos.',
      codigo: 'unsigned x = 0;\nx = x - 1; /* UINT_MAX, por norma */',
    },
    cpp: { como: 'Los mismos que C y con la misma aritmética.' },
    java: {
      noExiste:
        'No hay tipos numéricos sin signo salvo `char`, que guarda de 0 a 65 535 y está pensado para texto. Para tratar un `int` como si no llevara signo hay métodos como `Integer.compareUnsigned`.',
    },
    python: {
      noExiste:
        'Un `int` crece lo que haga falta y puede ser negativo. Para quedarse con `n` bits se hace a mano, con `x & 0xffffffff`.',
    },
    rust: {
      como: 'De `u8` a `u128`, y `usize` para tamaños. Pasarse del máximo es un error: el programa se para si se compiló para depurar y da la vuelta si no. Para pedir la vuelta está `wrapping_add`.',
    },
    cuda: { como: 'Los de C++. `unsigned int` tiene 32 bits.' },
  },
  vecinos: [
    {
      termino: 'complemento-a-dos',
      vinculo: 'se-distingue-de',
      explicacion:
        'Los mismos patrones con otra lectura. La mitad que aquí son números grandes, allí son los negativos.',
    },
    {
      termino: 'acarreo',
      vinculo: 'presupone',
      explicacion:
        'El acarreo de la última columna es lo que avisa de que una suma sin signo ha dado la vuelta.',
    },
  ],
  citas: [
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.2.5, párr. 11, y §6.3.1.8' },
    { recurso: '09-2026-jls27', lugar: '§4.2.1' },
    { recurso: '10-2026-the-rust-reference-print', lugar: '«Overflow»' },
  ],
});
