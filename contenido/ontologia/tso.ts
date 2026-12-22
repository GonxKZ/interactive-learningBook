import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'tso',
  nombre: 'TSO',
  ingles: 'total store order',
  variantes: ['total store order', 'orden total de las escrituras'],
  necesidad:
    'Los búferes de almacenamiento se notan en cuanto hay dos núcleos, y quitarlos era caro. Hacía falta un modelo que los admitiera y siguiera siendo fácil de contar.',
  definicion:
    'Modelo de consistencia en el que cada hilo ve respetado el orden de sus accesos salvo en un caso: una lectura puede adelantarse a una escritura anterior a otra dirección. Las escrituras de todos los núcleos forman una sola fila, la misma para todos.',
  frontera:
    'Es el modelo que cumplen los x86 en todo lo que se ha observado, aunque ni Intel ni AMD han publicado una definición formal que lo prometa. No alcanza a las escrituras no temporales ni a las de copiar cadenas, que pueden verse desordenadas.',
  falsosAmigos: [
    {
      palabra: 'TSO',
      idioma: 'en',
      aclaracion:
        'En redes, *TSO* es *TCP segmentation offload*, dejar que la tarjeta de red parta los envíos grandes en paquetes.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'consistencia-de-memoria',
      vinculo: 'es-un',
      explicacion: 'Es uno de los modelos posibles.',
    },
    {
      termino: 'bufer-de-almacenamiento',
      vinculo: 'se-implementa-con',
      explicacion: 'Un búfer por núcleo que se vacía por orden basta para dar justo lo que TSO permite.',
    },
    {
      termino: 'consistencia-secuencial',
      vinculo: 'se-distingue-de',
      explicacion: 'La consistencia secuencial tampoco deja que una lectura se adelante a una escritura.',
    },
  ],
  citas: [
    { recurso: 'nagarajan-sorin-hill-wood-2020-primer-2ed', lugar: 'cap. 4, pp. 39-45' },
    { recurso: 'intel-2026-sdm-vol3a', lugar: '§11.2.2' },
    { recurso: 'sewell-2010-x86tso', lugar: '§3' },
  ],
});
