import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'sobrecompromiso',
  nombre: 'sobrecompromiso',
  ingles: 'overcommit',
  variantes: ['sobrecompromiso', 'overcommit', 'overcommit_memory', 'memory overcommit'],
  necesidad:
    'Los programas piden más memoria de la que usan, y `fork` promete una copia entera que casi nunca se hace. Si el sistema solo prometiera lo que tiene, diría que no a peticiones que habrían salido bien.',
  definicion:
    'Conceder entre todos los programas más [[memoria-comprometida|memoria comprometida]] de la que se podría poner juntando la RAM y el [[espacio-de-intercambio|espacio de intercambio]]. En Linux se elige cuánto con `overcommit_memory`.',
  frontera:
    'No crea memoria. Mientras los programas no la usen toda a la vez, nadie nota nada. Si la usan, el que muere puede no ser el que pidió de más, y se entera al escribir y no al pedir.',
  falsosAmigos: [
    {
      palabra: 'overprovisioning',
      idioma: 'en',
      aclaracion:
        'Es lo contrario, tener de sobra. Se usa para servidores y para los discos SSD, que guardan bloques sin anunciar.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'paginacion-por-demanda',
      vinculo: 'presupone',
      explicacion: 'Se puede prometer de más porque los marcos no se entregan hasta que se tocan.',
    },
    {
      termino: 'copia-en-escritura',
      vinculo: 'presupone',
      explicacion: 'Cada `fork` es una promesa de copiar, si hace falta, todo lo que se puede escribir.',
    },
  ],
  citas: [
    { recurso: '03-especificacion-2025-kdoc-mm_overcommit_accounting', lugar: 'introducción' },
    { recurso: '03-especificacion-2025-kdoc-admin_sysctl_vm', lugar: 'overcommit_memory' },
    { recurso: '03-paper-2019-baumann-fork-2019', lugar: '§4' },
  ],
});
