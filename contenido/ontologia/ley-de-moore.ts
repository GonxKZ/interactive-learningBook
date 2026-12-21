import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'ley-de-moore',
  nombre: 'ley de Moore',
  ingles: "Moore's law",
  variantes: ["Moore's law"],
  necesidad:
    'Un chip se empieza a diseñar años antes de venderse. Quien lo diseña necesita apostar por cuántos transistores cabrán cuando salga.',
  definicion:
    'Observación de Gordon Moore, de mediados de los sesenta, según la cual el número de transistores que caben en un chip se duplica cada cierto tiempo. Intel la cita con un plazo de dieciocho meses.',
  frontera:
    'No es una ley de la física, y el plazo depende de los chips que se comparen: en la propia tabla de Intel, entre 1978 y 2011, salen unos veinticinco meses. Cuenta transistores y no dice nada de la velocidad de un programa.',
  falsosAmigos: [
    {
      palabra: 'la velocidad se duplica',
      idioma: 'es',
      aclaracion:
        'Hay libros que llaman ley de Moore a que la velocidad de los ordenadores se doble cada dieciocho meses. Moore hablaba de transistores. Durante años subieron las dos cosas a la vez; hacia 2004 la frecuencia dejó de subir y el número de transistores siguió.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'transistor',
      vinculo: 'presupone',
      explicacion: 'Lo que cuenta la ley son transistores en un chip.',
    },
  ],
  citas: [
    { recurso: 'intel-2026-sdm-vol1', lugar: '§2.3, pp. 2-20 a 2-28' },
    { recurso: '02-bakhvalov-2024-perf-book-2ed', lugar: 'p. 12' },
    { recurso: 'dpv-2006-ch00', lugar: '§0.2, donde se llama así a la velocidad' },
    { recurso: 'mit-6172-2018-lec01', lugar: '«Technology Scaling After 2004»' },
  ],
});
