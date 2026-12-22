import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'complemento-a-dos',
  nombre: 'complemento a dos',
  ingles: "two's complement",
  variantes: ['en complemento a dos', 'two’s complement'],
  necesidad:
    'Hay que escribir negativos con ceros y unos, y si se reserva un bit para el signo el circuito que suma deja de servir. Se busca un reparto de patrones con el que se sume igual haya signo o no.',
  definicion:
    'Forma de escribir enteros con signo en la que el [[bit]] de la izquierda pesa −2ⁿ⁻¹ y los demás, lo de siempre. Con `n` bits van de −2ⁿ⁻¹ a 2ⁿ⁻¹ − 1, y `-x` se saca invirtiendo todos los bits de `x` y sumando uno.',
  frontera:
    'El número más negativo no tiene opuesto. En ocho bits, el opuesto de −128 sale −128. Y el complemento a dos dice qué patrón es cada número, no qué ocurre cuando una cuenta se pasa: en C, desbordar un entero con signo es comportamiento indefinido aunque sus bits estén en complemento a dos.',
  falsosAmigos: [
    {
      palabra: 'complemento a uno',
      idioma: 'es',
      aclaracion:
        'Otra forma de escribir negativos, la de invertir los bits sin sumar uno. Tiene dos ceros, y C la admitió hasta la edición de 2018.',
    },
    {
      palabra: 'complementar',
      idioma: 'es',
      aclaracion: 'El operador `~` de C invierte los bits. Le falta sumar uno para cambiar de signo.',
    },
  ],
  lenguajes: {
    c: { como: 'Obligatorio desde C23. Antes, la norma dejaba elegir entre tres sistemas.' },
    cpp: { como: 'Obligatorio desde C++20.' },
    java: {
      como: 'Lo fija la definición del lenguaje desde el principio para `byte`, `short`, `int` y `long`.',
    },
    python: {
      como: 'Los enteros no tienen un número fijo de bits, y las operaciones bit a bit se comportan como si fuera complemento a dos con infinitas copias del signo.',
    },
    rust: { como: 'Obligatorio para los tipos de `i8` a `i128` y para `isize`.' },
    cuda: { como: 'Como en C++.' },
  },
  vecinos: [
    {
      termino: 'entero-sin-signo',
      vinculo: 'se-distingue-de',
      explicacion: 'Cambia solo la lectura. La suma y la resta de patrones son las mismas.',
    },
    {
      termino: 'extension-de-signo',
      vinculo: 'presupone',
      explicacion: 'Copiar el bit de la izquierda conserva el valor porque ese bit pesa en negativo.',
    },
    {
      termino: 'desbordamiento-aritmetico',
      vinculo: 'presupone',
      explicacion: 'Es salirse del intervalo que da este sistema.',
    },
  ],
  citas: [
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.2.6.2, párr. 2 y 6' },
    { recurso: 'von-neumann-1945-edvac', lugar: '§8.1 y §8.2' },
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§6.8.2, párr. 5' },
    { recurso: '09-2026-jls27', lugar: '§4.2' },
    { recurso: '10-2026-the-rust-reference-print', lugar: '«Arithmetic and Logical Binary Operators»' },
    { recurso: '09-2026-python-library-stdtypes', lugar: '«Bitwise Operations on Integer Types»' },
  ],
});
