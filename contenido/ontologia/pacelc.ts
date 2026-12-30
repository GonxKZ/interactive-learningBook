import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'pacelc',
  nombre: 'PACELC',
  ingles: 'PACELC',
  variantes: [],
  necesidad:
    'Muchas bases de datos dejan leer datos viejos aunque la red vaya bien, y el teorema CAP no explica por qué.',
  definicion:
    'Manera de describir lo que cede un sistema con copias. Con la red partida, disponibilidad o consistencia. Sin partir, latencia o consistencia.',
  frontera:
    'Es una clasificación y no un teorema. Vale para una configuración, y muchas bases de datos dejan elegir en cada petición.',
  falsosAmigos: [
    {
      palabra: 'else',
      idioma: 'en',
      aclaracion: 'La E de las siglas viene de «si no», como en un `if`. No es otra propiedad.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'teorema-cap',
      vinculo: 'presupone',
      explicacion: 'Las tres primeras letras son su elección.',
    },
    {
      termino: 'consistencia-eventual',
      vinculo: 'se-distingue-de',
      explicacion: 'Es una de las promesas entre las que elige quien cede consistencia.',
    },
  ],
  citas: [{ recurso: '16_pap_2012_abadi_pacelc_consistency_tradeoffs_distributed_db', lugar: 'pp. 5-6' }],
});
