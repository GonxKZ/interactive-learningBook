import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'funcion-de-fallo',
  nombre: 'función de fallo',
  ingles: 'failure function',
  variantes: ['tabla de fallos', 'función de prefijo', 'prefix function'],
  necesidad:
    'Al fallar a mitad de un patrón, lo que se ha leído del texto ya se conoce. Volver a leerlo es repetir trabajo.',
  definicion:
    'Tabla que dice, para cada comienzo de un patrón, cuánto mide el trozo más largo que está a la vez al principio y al final de ese comienzo, sin contar el comienzo entero.',
  frontera:
    'Depende solo del patrón. El artículo de KMP busca con una versión afinada, que se salta los trozos que van a fallar con la misma letra.',
  falsosAmigos: [
    {
      palabra: 'fallo de caché',
      idioma: 'es',
      aclaracion: 'Es no encontrar un dato en la caché. No tiene nada que ver.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'busqueda-de-patrones',
      vinculo: 'parte-de',
      explicacion: 'Es la tabla de KMP. Dice por dónde seguir comparando sin retroceder en el texto.',
    },
    {
      termino: 'algoritmo-z',
      vinculo: 'se-distingue-de',
      explicacion:
        'El array Z apunta en cada sitio lo que empieza ahí. La función de fallo, lo que acaba ahí.',
    },
    {
      termino: 'analisis-amortizado',
      vinculo: 'presupone',
      explicacion: 'Una letra puede costar muchas comparaciones, y entre todas no pasan de dos por letra.',
    },
  ],
  citas: [
    { recurso: 'knuth-morris-pratt-1977-kmp', lugar: 'pp. 3-6' },
    { recurso: 'laaksonen-2018-cph', lugar: 'p. 254' },
  ],
});
