import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'bloqueo-en-cabeza-de-linea',
  nombre: 'bloqueo en cabeza de línea',
  ingles: 'head-of-line blocking',
  variantes: ['head-of-line blocking', 'HOL blocking'],
  necesidad:
    'Un programa deja de recibir datos que ya están en su máquina. Sin un nombre para eso, se le echa la culpa al ancho de banda.',
  definicion:
    'Lo que ocurre cuando varias cosas tienen que salir en orden y la primera no está lista. Las demás esperan aunque ya hayan llegado. En TCP pasa con los bytes que vienen detrás de un paquete perdido.',
  frontera:
    'No hace falta que se pierda nada. Pasa en cualquier fila con orden, como una respuesta lenta delante de otras rápidas en una misma conexión, o un registro de TLS al que le falta el último byte.',
  falsosAmigos: [
    {
      palabra: 'head',
      idioma: 'en',
      aclaracion:
        'Es la cabeza de la fila, el primero que espera. No tiene que ver con la cabecera de un paquete, que es *header*.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'registro-tls',
      vinculo: 'se-distingue-de',
      explicacion:
        'El registro es un sobre. El bloqueo que añade viene de que hay que tenerlo entero para abrirlo.',
    },
    {
      termino: 'datagrama',
      vinculo: 'se-distingue-de',
      explicacion: 'Como los datagramas no tienen orden entre sí, ninguno espera a otro.',
    },
  ],
  citas: [
    { recurso: '16_lib_2013_grigorik_hpbn_02_building_blocks_of_tcp', lugar: '«Head-of-Line Blocking»' },
  ],
});
