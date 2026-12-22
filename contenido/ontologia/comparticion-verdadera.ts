import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'comparticion-verdadera',
  nombre: 'compartición verdadera',
  ingles: 'true sharing',
  variantes: ['true sharing'],
  necesidad:
    'Una línea puede ir y venir entre dos núcleos por dos motivos que piden arreglos opuestos. Hace falta un nombre para el caso en que el viaje lleva algo que el otro necesita.',
  definicion:
    'Situación en la que dos o más núcleos usan el mismo dato y al menos uno lo escribe, de modo que la línea viaja porque hay algo que comunicar.',
  frontera:
    'Varios núcleos que solo leen el mismo dato también lo comparten, pero eso no mueve la línea: cada uno se queda su copia. Y que la compartición sea verdadera no quiere decir que haga falta tanta: ocho hilos que suman en un contador común pueden sumar cada uno en el suyo y juntarlos al final.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'comparticion-falsa',
      vinculo: 'se-distingue-de',
      explicacion: 'En la falsa, los núcleos usan datos distintos que han caído en la misma línea.',
    },
    {
      termino: 'coherencia-de-cache',
      vinculo: 'presupone',
      explicacion: 'Es la coherencia la que obliga a mover la línea para que el dato llegue.',
    },
  ],
  citas: [
    { recurso: 'travisdowns-2020-concurrency-costs', lugar: '«The Table», nivel 2' },
    { recurso: '17-2023-cmu-15418-lec10-coherence', lugar: 'diapositivas 50 y 51' },
  ],
});
