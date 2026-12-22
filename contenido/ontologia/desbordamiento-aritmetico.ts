import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'desbordamiento-aritmetico',
  nombre: 'desbordamiento aritmético',
  ingles: 'integer overflow',
  variantes: ['integer overflow', 'signed overflow', 'desbordamiento con signo'],
  necesidad:
    'Sumas dos números positivos y sale uno negativo. Hace falta saber cuándo ha pasado eso, porque el resultado no se distingue de uno bueno.',
  definicion:
    'Ocurre cuando el resultado de una operación con signo no cabe en los [[bit|bits]] del tipo. En una suma se reconoce porque los dos sumandos tienen el mismo signo y el resultado, el contrario.',
  frontera:
    'En el procesador queda un número conocido, el que se queda a un múltiplo de 2ⁿ del correcto, y una bandera encendida. En C no queda nada con lo que contar: el comportamiento es indefinido y el compilador puede suponer que no pasa.',
  falsosAmigos: [
    {
      palabra: 'stack overflow',
      idioma: 'en',
      aclaracion: 'Es otra cosa, quedarse sin sitio en la pila de llamadas.',
    },
    {
      palabra: 'buffer overflow',
      idioma: 'en',
      aclaracion:
        'Es escribir fuera de un array. A veces lo causa un desbordamiento aritmético, si el tamaño que se pidió salió mal calculado.',
    },
    {
      palabra: 'overflow',
      idioma: 'en',
      aclaracion:
        'Mucha gente llama así también a la vuelta de los enteros sin signo. La norma de C dice que esos no desbordan nunca.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Comportamiento indefinido. C23 trae `ckd_add`, `ckd_sub` y `ckd_mul`, que hacen la cuenta y devuelven si se ha pasado.',
      codigo: '#include <stdckdint.h>\nint suma;\nif (ckd_add(&suma, a, b)) { /* no cabía */ }',
    },
    cpp: { como: 'Comportamiento indefinido, también después de que C++20 obligara al complemento a dos.' },
    java: {
      como: 'Los enteros dan la vuelta sin avisar. `Math.addExact` lanza una excepción si la suma no cabe.',
    },
    python: { noExiste: 'Los enteros tienen los bits que hagan falta.' },
    rust: {
      como: 'Es un error del programa. Compilado para depurar, se detiene. Sin esas comprobaciones, da la vuelta. Nunca es comportamiento indefinido.',
    },
    cuda: { como: 'Como en C++.' },
  },
  vecinos: [
    {
      termino: 'acarreo',
      vinculo: 'se-distingue-de',
      explicacion: 'El acarreo es la señal para los números sin signo.',
    },
    {
      termino: 'complemento-a-dos',
      vinculo: 'presupone',
      explicacion: 'De él sale el intervalo que se puede desbordar, con un negativo más que positivos.',
    },
  ],
  citas: [
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.5.1, párr. 5, y §7.20.1' },
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§6.8.2, nota 2' },
    { recurso: '09-2026-jls27', lugar: '§4.2.2' },
    { recurso: '10-2026-the-rust-reference-print', lugar: '«Overflow»' },
    { recurso: 'intel-2026-sdm-vol1', lugar: '§3.4.3.1' },
  ],
});
