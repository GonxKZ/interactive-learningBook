import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'dependencia-de-salida',
  nombre: 'dependencia de salida',
  ingles: 'output dependence',
  variantes: ['dependencias de salida', 'WAW'],
  necesidad:
    'Si dos instrucciones escriben en el mismo registro y la primera es más lenta, puede terminar la última y dejar el valor viejo encima del nuevo.',
  definicion:
    'Relación entre dos instrucciones que escriben en el mismo registro o en la misma dirección. Si la primera termina después, el valor que queda no es el de la última del programa.',
  frontera:
    'En una máquina que hace las instrucciones de una en una no se nota. Aparece cuando varias están en marcha a la vez y tardan tiempos distintos. Como la antidependencia, depende solo del nombre. Entre registros la quita el renombrado. En la memoria, donde el sitio lo elige el programa, el núcleo hace que las escrituras salgan en orden.',
  falsosAmigos: [
    {
      palabra: 'salida',
      idioma: 'es',
      aclaracion:
        'La salida es aquí el registro en el que escribe la instrucción, no lo que imprime el programa.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'dependencia-verdadera',
      vinculo: 'se-distingue-de',
      explicacion: 'Ninguna de las dos instrucciones necesita lo que calcula la otra.',
    },
    {
      termino: 'registro-arquitectonico',
      vinculo: 'presupone',
      explicacion: 'Las dos escriben en el mismo nombre porque no hay nombres para todos los valores.',
    },
  ],
  citas: [{ recurso: 'mutlu-eth-2021-lec15b-ooo', lugar: 'diaps. 5 y 6' }],
});
