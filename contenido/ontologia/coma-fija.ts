import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'coma-fija',
  nombre: 'coma fija',
  ingles: 'fixed point',
  variantes: ['fixed-point'],
  necesidad:
    'Un programa necesita medios y cuartos, y el procesador que tiene delante solo sabe sumar y multiplicar enteros. O hay que sumar dinero sin perder un céntimo.',
  definicion:
    'Manera de representar números con decimales mediante un entero y una escala que se acuerda una vez para todos. El valor es el entero dividido entre la escala, de modo que la distancia entre un número y el siguiente es la misma en todo el intervalo.',
  frontera:
    'La suma es exacta mientras quepa. El producto y la división casi nunca, porque hay que volver a la escala y se pierde un resto. Y que la distancia sea la misma en todas partes quiere decir que el error relativo no lo es: los números pequeños conservan pocas cifras.',
  falsosAmigos: [
    {
      palabra: 'punto fijo',
      idioma: 'es',
      aclaracion:
        'En matemáticas y en teoría de compiladores, un punto fijo de una función es un valor que la función deja igual. En inglés las dos ideas comparten el nombre, *fixed point*.',
    },
  ],
  lenguajes: {
    c: {
      como: 'No hay un tipo para ella. Se usa un entero y la escala la recuerda quien programa; el producto se hace en un tipo más ancho y se divide después.',
      codigo:
        'int32_t a = 98304;                        /* 1,5 con 16 bits de fracción */\nint32_t cuadrado = (int64_t)a * a / 65536;   /* 2,25 */',
    },
    cpp: {
      como: 'La biblioteca estándar no trae una clase de coma fija. Se puede escribir una que lleve la escala en el tipo, para que el compilador no deje mezclar dos escalas.',
    },
    java: {
      como: '`BigDecimal` guarda un entero sin límite de tamaño y una escala decimal, pero cada número lleva la suya.',
      codigo: 'new BigDecimal("0.10").scale();   // 2',
    },
    python: {
      como: 'Los enteros no tienen límite, así que basta con contar en la unidad pequeña. El módulo `decimal` ofrece coma flotante en base diez, que tampoco pierde los céntimos.',
    },
    rust: {
      como: 'La biblioteca estándar no la incluye. Se escribe como un tipo propio que envuelve un entero.',
    },
    cuda: {
      como: 'Como en C++, con enteros. No hay un tipo propio.',
    },
  },
  vecinos: [
    {
      termino: 'coma-flotante',
      vinculo: 'alternativa-a',
      explicacion:
        'En la coma fija, la escala es la misma para todos los números. En la flotante, cada número trae la suya en el exponente.',
    },
    {
      termino: 'desbordamiento-aritmetico',
      vinculo: 'presupone',
      explicacion:
        'Por dentro es un entero, y cuando se pasa del máximo le ocurre lo mismo que a cualquier entero.',
    },
  ],
  citas: [{ recurso: '15_gui_2010_sanglard_doom_classic_renderer', lugar: '«Walls», nota sobre el FPU' }],
});
