import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'comparticion-falsa',
  nombre: 'compartición falsa',
  ingles: 'false sharing',
  variantes: ['false sharing', 'falsa compartición'],
  necesidad:
    'Dos hilos que no tocan ninguna variable en común pueden ir varias veces más despacio que cada uno por su cuenta. En el código no se ve nada, así que hace falta un nombre para saber qué buscar.',
  definicion:
    'Situación en la que varios núcleos usan datos distintos que están en la misma línea de caché, y al menos uno escribe. La coherencia va por líneas, así que se las quitan unos a otros como si usaran el mismo dato.',
  frontera:
    'Si nadie escribe, no pasa nada, porque la línea puede estar en todas las cachés a la vez. Tampoco importa la distancia: dos datos pegados pueden caer en líneas distintas, y dos separados 56 bytes, en la misma. No cambia el resultado del programa, solo lo que tarda.',
  falsosAmigos: [
    {
      palabra: 'false',
      idioma: 'en',
      aclaracion:
        'Lo falso es que compartan datos. Compartir la línea la comparten de verdad, y por eso cuesta.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'comparticion-verdadera',
      vinculo: 'se-distingue-de',
      explicacion: 'En la verdadera usan el mismo dato, y mover los datos de sitio no la quita.',
    },
    {
      termino: 'linea-de-cache',
      vinculo: 'presupone',
      explicacion: 'Existe porque los permisos se dan por líneas enteras.',
    },
    {
      termino: 'coherencia-de-cache',
      vinculo: 'presupone',
      explicacion: 'Sin coherencia nadie quitaría la línea a nadie, y las escrituras se perderían.',
    },
  ],
  citas: [
    { recurso: 'nagarajan-sorin-hill-wood-2020-primer-2ed', lugar: '§9.2.2, p. 199' },
    { recurso: 'ostrovsky-2010-gallery-cache-effects', lugar: 'Example 6' },
  ],
});
