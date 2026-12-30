import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'truetime',
  nombre: 'TrueTime',
  ingles: 'TrueTime',
  variantes: ['TrueTime'],
  necesidad:
    'Dos relojes de dos máquinas no marcan lo mismo, y con una sola cifra no hay manera de saber cuánto se equivoca cada uno.',
  definicion:
    'Reloj de los centros de datos de Google que devuelve dos horas, la más temprana y la más tardía que puede ser, con la garantía de que la verdadera está entre las dos.',
  frontera:
    'La garantía depende de que ningún reloj se desvíe más de lo supuesto, 200 microsegundos por segundo. La anchura del intervalo cambia, y en 2012 iba de unos 2 a unos 14 milisegundos.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'deriva-del-reloj',
      vinculo: 'presupone',
      explicacion: 'Hay que suponer un máximo para saber cuánto ha podido crecer el error.',
    },
    {
      termino: 'reloj-hibrido-logico',
      vinculo: 'alternativa-a',
      explicacion: 'Este necesita antenas y relojes atómicos, y el híbrido funciona con cualquier máquina.',
    },
  ],
  citas: [{ recurso: '16_pap_2012_corbett_dean_spanner_google_osdi', lugar: '§3, pp. 5-6' }],
});
