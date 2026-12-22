import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'potencia-de-dos',
  nombre: 'potencia de dos',
  ingles: 'power of two',
  variantes: ['potencias de dos', 'power of two'],
  necesidad:
    'En un ordenador casi todo se decide entre dos posibilidades, y cada decisión más dobla las combinaciones. Los números que salen al doblar aparecen por todas partes, en los tamaños de la memoria, en los topes de los enteros y en lo que tardan algunos algoritmos.',
  definicion:
    'Número que se obtiene al multiplicar 2 por sí mismo unas cuantas veces, 1, 2, 4, 8, 16. Se escribe 2ᵏ, y `k` dice cuántas veces se ha doblado empezando por 1.',
  frontera:
    'El 1 también lo es, porque es doblar cero veces. No basta con que un número sea par. El 12 lo es, y al partirlo por la mitad se llega al 3, que ya no se puede partir en dos partes iguales.',
  falsosAmigos: [
    {
      palabra: 'cuadrado',
      idioma: 'es',
      aclaracion:
        '`2ⁿ` y `n²` se parecen en el papel y no crecen igual. Con `n` igual a 20, el primero vale 1 048 576 y el segundo, 400.',
    },
    {
      palabra: 'kilo',
      idioma: 'es',
      aclaracion:
        'Un kilobyte puede ser 1000 bytes o 1024 según quién lo diga. Para el segundo existe el nombre kibibyte, KiB.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'logaritmo',
      vinculo: 'se-distingue-de',
      explicacion:
        'Una dice qué número sale al doblar `k` veces. El otro, cuántas veces hay que doblar para llegar a un número.',
    },
  ],
  citas: [
    {
      recurso: 'dpv-2006-ch08',
      lugar: 'p. 248',
    },
  ],
});
