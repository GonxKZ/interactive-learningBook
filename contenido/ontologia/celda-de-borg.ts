import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'celda-de-borg',
  nombre: 'celda',
  ingles: 'cell',
  variantes: ['celda de Borg', 'celdas de Borg'],
  necesidad:
    'Si cada equipo tuviera sus máquinas, las de uno estarían paradas mientras a otro le faltan, y habría que saber en cuál corre cada cosa.',
  definicion:
    'Conjunto de máquinas de un mismo centro de datos que Borg gestiona como si fuera una sola. Quien quiere ejecutar un programa dice cuánto necesita, y Borg elige las máquinas.',
  frontera:
    'La mediana tiene unas 10 000 máquinas. Un trabajo corre entero en una celda, y cada celda se gobierna sola para que un fallo no pase a las demás.',
  falsosAmigos: [
    {
      palabra: 'celda',
      idioma: 'es',
      aclaracion: 'Nada que ver con las celdas de memoria, que guardan un bit.',
    },
  ],
  lenguajes: null,
  vecinos: [],
  citas: [{ recurso: '16_pap_2015_verma_borg_cluster_management_google_eurosys', lugar: 'p. 2 y p. 6' }],
});
