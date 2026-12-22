import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'canal-de-memoria',
  nombre: 'canal',
  ingles: 'memory channel',
  variantes: ['canal de memoria', 'canales de memoria', 'subcanal', 'subcanales'],
  necesidad:
    'Por muchos bancos que trabajen a la vez, los datos tienen que salir por unos cables, y en cada instante solo los puede usar uno.',
  definicion:
    'Cables de órdenes, direcciones y datos que unen el controlador de memoria con uno o más rangos de chips. Los bancos de un canal se turnan para usarlos, y dos canales no comparten cables.',
  frontera:
    'Un módulo no es un canal. Dos módulos pueden colgar del mismo, y entonces añaden capacidad y no ancho de banda. En DDR5 pasa lo contrario, y cada módulo lleva dos subcanales de la mitad de ancho que funcionan por separado.',
  falsosAmigos: [
    {
      palabra: 'channel',
      idioma: 'en',
      aclaracion:
        'En programación concurrente, un canal es una cola por la que dos hilos se pasan mensajes, como los de Go. Este es de cobre.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'ancho-de-banda',
      vinculo: 'presupone',
      explicacion: 'El máximo que puede dar la memoria es la suma de lo que dan sus canales.',
    },
    {
      termino: 'banco-de-memoria',
      vinculo: 'se-distingue-de',
      explicacion: 'El banco guarda y el canal transporta. Se puede quedar corto cualquiera de los dos.',
    },
  ],
  citas: [
    { recurso: 'kim-mutlu-2012-salp-dram', lugar: '§2, p. 2' },
    { recurso: 'mutlu-eth-2022-lec22-dram', lugar: 'diapositivas 99 a 104' },
  ],
});
