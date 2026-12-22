import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'btb',
  nombre: 'BTB',
  ingles: 'branch target buffer',
  variantes: ['branch target buffer', 'búfer de destinos de salto'],
  necesidad:
    'Hay que buscar en el destino de un salto antes de haber decodificado el salto, cuando ni siquiera se sabe que hay uno.',
  definicion:
    'Tabla del núcleo que se consulta con la dirección desde la que se está buscando y dice si ahí hay un salto conocido y a qué dirección fue la última vez.',
  frontera:
    'Guarda destinos y no dice si un salto condicional se tomará, aunque algunos diseños pongan el contador en la misma entrada. Es una caché con un número fijo de entradas, y un programa con más saltos de los que caben los va olvidando.',
  falsosAmigos: [
    {
      palabra: 'TLB',
      idioma: 'en',
      aclaracion:
        'Se parece en las siglas y en la forma. La TLB guarda traducciones de direcciones virtuales a físicas.',
    },
    {
      palabra: 'buffer',
      idioma: 'en',
      aclaracion: 'Suele ser una cola por la que pasan datos. Aquí es una tabla en la que se busca.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'prediccion-de-saltos',
      vinculo: 'parte-de',
      explicacion: 'Contesta la segunda pregunta de cada salto, adónde va.',
    },
    {
      termino: 'pila-de-direcciones-de-vuelta',
      vinculo: 'se-distingue-de',
      explicacion: 'Para los `ret`, el último destino no sirve y se usa una pila.',
    },
  ],
  citas: [
    { recurso: 'amd-2023-sog-zen4-57647', lugar: '§2.8.1.2, p. 22' },
    { recurso: 'godbolt-2016-bpu-part3', lugar: '«Total size of the BTB»' },
  ],
});
