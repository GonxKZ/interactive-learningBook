import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'producto-ancho-de-banda-retardo',
  nombre: 'producto de ancho de banda por retardo',
  ingles: 'bandwidth-delay product',
  variantes: ['bandwidth-delay product', 'BDP'],
  necesidad:
    'Con una ventana pequeña una línea buena se queda parada casi todo el tiempo. Hacía falta saber cuánto hay que tener en vuelo para llenarla.',
  definicion:
    'El ancho de banda de un camino multiplicado por su tiempo de ida y vuelta. Es la cantidad de datos que puede haber enviados y sin confirmar con la línea llena.',
  frontera:
    'El ancho de banda es el del tramo más estrecho y el retardo, el que hay sin colas. Si se mete más de lo que da la cuenta, no va más deprisa. Lo que sobra espera en algún router.',
  falsosAmigos: [
    {
      palabra: 'delay',
      idioma: 'en',
      aclaracion:
        'Aquí cuenta la ida y la vuelta. Quien multiplica solo por la ida saca la mitad, y con esa ventana la línea no se llena.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'ancho-de-banda',
      vinculo: 'presupone',
      explicacion: 'Es uno de los dos números que se multiplican.',
    },
    { termino: 'tiempo-de-ida-y-vuelta', vinculo: 'presupone', explicacion: 'Es el otro.' },
  ],
  citas: [
    { recurso: '16_lib_2013_grigorik_hpbn_02_building_blocks_of_tcp', lugar: '«Bandwidth-Delay Product»' },
  ],
});
