import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'instantanea-distribuida',
  nombre: 'instantánea distribuida',
  ingles: 'distributed snapshot',
  variantes: ['instantánea de Chandy y Lamport'],
  necesidad:
    'Hace falta saber cómo está un sistema de varias máquinas que no se puede parar, para copiarlo o para ver si se ha quedado atascado.',
  definicion:
    'Estado guardado de cada máquina y de lo que iba de camino por cada canal, que juntos forman un corte consistente. Se consigue mandando un marcador por cada canal.',
  frontera:
    'Con los marcadores a secas, los canales tienen que entregar en orden y sin perder nada. El estado que sale podría haberse dado, aunque a lo mejor no se dio.',
  falsosAmigos: [
    {
      palabra: 'snapshot',
      idioma: 'en',
      aclaracion:
        'En una base de datos es la versión de los datos que ve una transacción, y en un sistema de archivos, una copia que comparte bloques con el original.',
    },
  ],
  lenguajes: null,
  vecinos: [
    { termino: 'corte-consistente', vinculo: 'es-un', explicacion: 'Añade el contenido de los canales.' },
    {
      termino: 'propiedad-estable',
      vinculo: 'se-distingue-de',
      explicacion: 'Es lo que se puede preguntar con seguridad a una instantánea.',
    },
  ],
  citas: [
    { recurso: '16_pap_1985_chandy_lamport_distributed_snapshots', lugar: '§3.2, p. 8, y §4, pp. 9-11' },
  ],
});
