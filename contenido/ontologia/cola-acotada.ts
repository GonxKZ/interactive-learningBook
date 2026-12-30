import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'cola-acotada',
  nombre: 'cola acotada',
  ingles: 'bounded queue',
  variantes: ['colas acotadas', 'cola con límite', 'cola finita', 'bounded queues'],
  necesidad:
    'Si llegan más mensajes de los que se atienden, una cola sin límite crece hasta quedarse sin memoria, y mucho antes de eso contesta tarde a todo el mundo.',
  definicion:
    'Cola con un número de sitios decidido de antemano. Cuando están todos ocupados, meter uno más no se puede, y quien lo intenta se entera.',
  frontera:
    'El límite no hace que se atienda más deprisa. Obliga a decidir qué se hace con lo que no cabe, y esa decisión la tiene que tomar alguien.',
  falsosAmigos: [
    {
      palabra: 'búfer',
      idioma: 'es',
      aclaracion:
        'Un búfer también tiene un tamaño, pero guarda bytes que se leen de una vez. En una cola cada mensaje se saca por separado.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'contrapresion',
      vinculo: 'se-distingue-de',
      explicacion:
        'La cola es el sitio, y la contrapresión es lo que nota quien se encuentra con que está llena.',
    },
  ],
  citas: [
    { recurso: '16_gui_2011_thompson_lmax_disruptor_whitepaper', lugar: '«The Problems of Queues»' },
    { recurso: '16_pap_2001_welsh_culler_brewer_seda_sosp', lugar: '§ 3.3, p. 5' },
  ],
});
