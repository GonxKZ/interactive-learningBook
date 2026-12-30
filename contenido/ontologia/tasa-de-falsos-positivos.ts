import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'tasa-de-falsos-positivos',
  nombre: 'tasa de falsos positivos',
  ingles: 'false positive rate',
  variantes: [
    'tasas de falsos positivos',
    'probabilidad de falso positivo',
    'falso positivo',
    'falsos positivos',
  ],
  necesidad: 'Quien va a usar un filtro tiene que saber cuántas veces le hará trabajar para nada.',
  definicion: 'De las preguntas por algo que no está, la parte que un filtro contesta con un «quizá».',
  frontera:
    'Se cuenta sobre lo que no está. No es la parte de los «quizá» que son mentira, que depende de cuántas de las cosas por las que se pregunta están.',
  falsosAmigos: [
    {
      palabra: 'positivo',
      idioma: 'es',
      aclaracion: 'No quiere decir bueno. Es un «sí», como en un análisis.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'filtro-de-bloom',
      vinculo: 'parte-de',
      explicacion: 'En un filtro de Bloom crece según se llena.',
    },
  ],
  citas: [{ recurso: 'broder-mitzenmacher-2005-bloom', lugar: 'pp. 3-5' }],
});
