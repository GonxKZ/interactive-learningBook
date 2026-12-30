import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'prediccion-de-saltos',
  nombre: 'predicción de saltos',
  ingles: 'branch prediction',
  variantes: ['branch prediction', 'predictor de saltos', 'branch predictor'],
  necesidad:
    'El cauce tiene que buscar una instrucción en cada ciclo, y un salto tarda más de diez en decir cuál es la siguiente.',
  definicion:
    'Técnica por la que el procesador apuesta por el camino que seguirá un salto antes de ejecutarlo, y sigue buscando instrucciones por ahí.',
  frontera:
    'Cambia cuánto tarda un programa y no lo que calcula. Cuando la apuesta falla, lo que se había empezado por el camino malo se deshace. Predice el camino y no los datos, así que un salto que depende de números sin orden se falla la mitad de las veces con cualquier predictor.',
  falsosAmigos: [
    {
      palabra: 'dirección',
      idioma: 'es',
      aclaracion:
        'En este capítulo, la dirección de un salto es si se toma o no. El número al que va se llama destino.',
    },
    {
      palabra: 'speculation',
      idioma: 'en',
      aclaracion:
        'La predicción elige el camino. La especulación es ejecutar lo que hay en él antes de saber si era el bueno.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'fallo-de-prediccion',
      vinculo: 'presupone',
      explicacion: 'Predecir solo tiene sentido si se puede deshacer lo hecho cuando se falla.',
    },
    {
      termino: 'historia-de-saltos',
      vinculo: 'se-implementa-con',
      explicacion: 'Los predictores actuales apuestan según lo que acaban de hacer otros saltos.',
    },
  ],
  citas: [
    { recurso: 'mutlu-eth-2022-lec18-branch-prediction', lugar: 'pp. 7 a 9' },
    { recurso: 'amd-2023-sog-zen4-57647', lugar: '§2.8.1, p. 21' },
  ],
});
