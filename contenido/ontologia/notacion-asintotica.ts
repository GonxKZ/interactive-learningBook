import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'notacion-asintotica',
  nombre: 'notación asintótica',
  ingles: 'asymptotic notation',
  variantes: ['notación O', 'asymptotic notation', 'big-O notation'],
  necesidad:
    'Decir que algo «crece más o menos como `n²`» no se puede comprobar ni discutir. Hace falta una manera de escribirlo que diga exactamente qué se afirma.',
  definicion:
    'Escritura con la que se compara cómo crecen dos cuentas. `f = O(g)` dice que `f` no pasa de un múltiplo fijo de `g`. `f = Ω(g)`, que no baja de uno. `f = Θ(g)`, que se cumplen las dos cosas y crecen igual.',
  frontera:
    'O es un tope por arriba y puede quedar lejísimos de lo que ocurre. Un algoritmo de `n` pasos también es O(n²). Quien quiera decir que crece justo así tiene que usar Θ.',
  falsosAmigos: [
    {
      palabra: 'igual',
      idioma: 'es',
      aclaracion:
        'El signo de `f = O(g)` no es una igualdad de las de siempre. No se puede dar la vuelta y escribir `O(g) = f`.',
    },
    {
      palabra: 'peor caso',
      idioma: 'es',
      aclaracion:
        'Son dos cosas. El caso dice con qué entradas se cuenta. O, Ω y Θ describen la cuenta que sale, sea del peor caso, del mejor o del medio.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'orden-de-crecimiento',
      vinculo: 'presupone',
      explicacion: 'Es lo que se describe con ella.',
    },
    {
      termino: 'caso-peor',
      vinculo: 'se-distingue-de',
      explicacion: 'Se puede dar un tope por arriba y otro por abajo del mismo peor caso.',
    },
  ],
  citas: [
    {
      recurso: 'dpv-2006-ch00',
      lugar: 'p. 15 a 17',
    },
  ],
});
