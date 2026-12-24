import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'energia-por-operacion',
  nombre: 'energía por operación',
  ingles: 'energy per operation',
  variantes: ['julios por operación', 'picojulios por operación', 'energy per operation'],
  necesidad:
    'Un chip no puede gastar más vatios de los que se le pueden quitar en forma de calor. Con ese tope, cuántas operaciones hace por segundo depende de lo que cueste cada una.',
  definicion:
    'Los julios que gasta el hardware en una operación, casi siempre en picojulios, que son billonésimas de julio. Multiplicada por las operaciones que se hacen en un segundo da los vatios.',
  frontera:
    'Suele contarse solo la operación, sin lo que cuesta leer la instrucción, decodificarla y traer los datos, que puede ser bastante más. Y cambia con cada generación de chips, así que una cifra suelta sirve para comparar y no para hacer una factura.',
  falsosAmigos: [
    {
      palabra: 'potencia',
      idioma: 'es',
      aclaracion:
        'La potencia son vatios, julios en cada segundo. Un programa puede tardar la mitad con el doble de potencia y gastar la misma energía.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'latencia',
      vinculo: 'se-distingue-de',
      explicacion:
        'Una dice cuánto se tarda y la otra cuánto se gasta. Traer un número de la DRAM es caro en las dos.',
    },
  ],
  citas: [{ recurso: '17-2023-cmu-15418-lec20-heterogeneity', lugar: 'PDF p. 51' }],
});
