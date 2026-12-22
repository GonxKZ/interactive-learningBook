import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'bufer-de-reordenacion',
  nombre: 'búfer de reordenación',
  ingles: 'reorder buffer',
  variantes: ['reorder buffer', 'ROB', 'cola de retiro', 'retire queue'],
  necesidad:
    'Si las instrucciones terminan en cualquier orden, hay que recordar cuál era el del programa para poder parar en un punto exacto cuando algo falla.',
  definicion:
    'Lista en la que cada instrucción ocupa un sitio, en el orden del programa, desde que entra en el núcleo hasta que se [[retiro|retira]]. En su entrada se apunta si ha terminado y si ha fallado.',
  frontera:
    'No es donde esperan los datos que les faltan, que es la cola de un planificador. Una instrucción sale de esa cola al empezar y sigue en el búfer hasta que se retira. Su tamaño se da en entradas, y en algunos núcleos una entrada puede llevar más de una instrucción.',
  falsosAmigos: [
    {
      palabra: 'reordenar',
      idioma: 'es',
      aclaracion:
        'El búfer no reordena nada. Las instrucciones ya están en él en el orden del programa, y sirve para recuperarlo.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'retiro',
      vinculo: 'presupone',
      explicacion: 'Las entradas se van vaciando por el principio, al retirarse las instrucciones.',
    },
    {
      termino: 'ejecucion-fuera-de-orden',
      vinculo: 'parte-de',
      explicacion: 'Es la parte que evita que el desorden se note.',
    },
  ],
  citas: [
    { recurso: 'amd-2023-sog-zen4-57647', lugar: '§2.10.3, págs. 33 y 34' },
    { recurso: 'mutlu-eth-2021-lec15b-ooo', lugar: 'diap. 68' },
  ],
});
