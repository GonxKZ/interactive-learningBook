import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'redondeo',
  nombre: 'redondeo',
  ingles: 'rounding',
  variantes: ['rounding', 'redondeos'],
  necesidad:
    'La suma de dos números de un formato puede no ser ninguno de los del formato. Hay que decidir cuál se devuelve, y que todas las máquinas decidan lo mismo.',
  definicion:
    'Elección del número de un formato que representa a un valor que no está en él. IEEE 754 pide que la suma, la resta, el producto, la división y la raíz den el resultado exacto redondeado una sola vez. Por defecto se elige el más cercano y, si hay dos a la misma distancia, el que tiene un 0 en el último bit.',
  frontera:
    'La garantía es para una operación. Al encadenar varias, cada una redondea el resultado de la anterior. Y no alcanza a las funciones como el seno o el logaritmo, cuya última cifra depende de la biblioteca.',
  falsosAmigos: [
    {
      palabra: 'truncar',
      idioma: 'es',
      aclaracion:
        'Truncar es quitar las cifras que sobran, o sea, redondear hacia cero. Lo hace C al convertir un `double` en `int`, aunque el modo de redondeo sea otro.',
    },
    {
      palabra: 'round',
      idioma: 'en',
      aclaracion:
        'La función `round` de C y la de Rust llevan los empates lejos del cero, así que 2,5 da 3. La de Python los lleva al par y da 2.',
    },
  ],
  lenguajes: {
    c: {
      como: '`fesetround`, de `<fenv.h>`, cambia el modo. `rint` redondea a un entero con el modo en vigor.',
    },
    cpp: { como: 'Los mismos modos y funciones, en `<cfenv>` y `<cmath>`.' },
    java: {
      como: 'Los operadores redondean al más cercano y el modo no se puede cambiar. `Math.rint(2.5)` da 2,0 y `Math.round(2.5)` da 3.',
    },
    python: {
      como: '`round(2.5)` da 2. El modo de los `float` no se cambia desde el lenguaje, y en el módulo `decimal` sí.',
    },
    rust: {
      como: 'Los operadores redondean al más cercano. `2.5f64.round()` da 3 y `2.5f64.round_ties_even()` da 2.',
    },
    cuda: {
      como: 'El modo se elige en cada instrucción, con funciones como `__fadd_rz` para sumar redondeando hacia cero. Los operadores usan el más cercano.',
    },
  },
  vecinos: [
    {
      termino: 'ulp',
      vinculo: 'presupone',
      explicacion:
        'Lo que se puede equivocar un redondeo se mide en ulps, como mucho media si se elige el más cercano.',
    },
    {
      termino: 'coma-flotante',
      vinculo: 'parte-de',
      explicacion: 'Un formato sin su regla de redondeo no dice qué resultado da una suma.',
    },
  ],
  citas: [
    { recurso: 'goldberg-1991-floating-point', lugar: 'p. 186, 195 y 209' },
    { recurso: 'kahan-1997-ieee754-status', lugar: 'p. 3 y 18' },
    { recurso: '17-2026-nvidia-floating-point-13-5', lugar: '§4.1' },
  ],
});
