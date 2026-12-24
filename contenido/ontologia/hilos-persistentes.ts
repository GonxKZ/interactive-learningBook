import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'hilos-persistentes',
  nombre: 'hilos persistentes',
  ingles: 'persistent threads',
  variantes: ['hilo persistente', 'persistent threads'],
  necesidad:
    'Un rayo que se pierde entre las hojas de un árbol tarda varias veces más que los otros. Había trabajo esperando, y la GPU no lo repartía lo bastante deprisa entre los hilos que ya habían acabado.',
  definicion:
    'Hilos que se lanzan una sola vez, los justos para llenar la GPU, y que piden trabajo de una lista común hasta que se acaba.',
  frontera:
    'Los reparte el programa y no el circuito que lo hacía. Sirvió de mucho en 2009, y en una tarjeta de ahora puede no notarse.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    { termino: 'warp', vinculo: 'presupone', explicacion: 'Cada uno pide su trabajo entero, de 32 en 32.' },
  ],
  citas: [{ recurso: '15_pap_2009_aila_laine_ray_traversal_efficiency_gpus_hpg', lugar: 'pp. 3 y 4' }],
});
