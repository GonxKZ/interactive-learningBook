import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'paginas-sombra',
  nombre: 'páginas sombra',
  ingles: 'shadow paging',
  variantes: ['shadow paging', 'página sombra'],
  necesidad:
    'Un cambio que toca varias páginas no se puede escribir de golpe, y escribirlo encima de lo que había deja mezclas si se va la luz.',
  definicion:
    'Manera de guardar en la que las páginas cambiadas se escriben en sitios libres, junto con una tabla nueva que dice dónde está cada una. Se confirma cambiando un puntero, la raíz, para que señale a la tabla nueva.',
  frontera:
    'Al arrancar no hay nada que arreglar. Se paga mientras se trabaja, porque se copian páginas y tablas enteras, las que eran vecinas acaban repartidas y solo puede confirmar una transacción cada vez.',
  falsosAmigos: [
    {
      palabra: 'tabla de páginas sombra',
      idioma: 'es',
      aclaracion:
        'En una máquina virtual es una tabla que lleva el hipervisor para traducir direcciones del invitado. No tiene que ver con guardar en el disco.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'registro-de-escritura-anticipada',
      vinculo: 'alternativa-a',
      explicacion: 'Escribe encima de lo que había y apunta aparte cada cambio.',
    },
  ],
  citas: [
    { recurso: '16_gui_2024_cmu_15445_20_database_logging_recovery_notes', lugar: '§3, pp. 2-3' },
    { recurso: '16_pap_1992_mohan_aries_wal_transaction_recovery', lugar: '§1.1 y figura 1, pp. 4-5' },
  ],
});
