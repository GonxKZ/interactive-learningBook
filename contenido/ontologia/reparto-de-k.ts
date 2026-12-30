import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'reparto-de-k',
  nombre: 'reparto de K',
  ingles: 'split K',
  variantes: ['split-K', 'splitK', 'parallel reduction splitK'],
  necesidad:
    'Si el resultado es pequeño, salen pocas teselas. Con una sola trabaja un SM, y los demás se quedan mirando aunque haya millones de productos por hacer.',
  definicion:
    'Repartir entre varios bloques los productos que se suman en cada resultado. Cada bloque calcula la tesela entera con un tramo de las columnas de A y de las filas de B, y después se suman las teselas parciales.',
  frontera:
    'Hay que guardar las teselas parciales y sumarlas, así que con matrices grandes no compensa. Y como cambia el orden de las sumas, con `float` cambian los últimos bits.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'reduccion-paralela',
      vinculo: 'se-implementa-con',
      explicacion: 'Las teselas parciales se juntan con una reducción.',
    },
    {
      termino: 'tesela-de-bloque',
      vinculo: 'se-distingue-de',
      explicacion: 'Las teselas parten el resultado, y esto parte la suma con la que se obtiene.',
    },
  ],
  citas: [{ recurso: '17-2026-nvidia-cutlass-efficient-gemm', lugar: '§Parallelized Reductions' }],
});
