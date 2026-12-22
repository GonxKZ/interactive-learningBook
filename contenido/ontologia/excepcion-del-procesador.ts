import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'excepcion-del-procesador',
  nombre: 'excepción del procesador',
  ingles: 'exception',
  variantes: ['excepciones del procesador', 'processor exception'],
  necesidad:
    'Una instrucción puede ser imposible de terminar: divide entre cero, no existe o usa una dirección en la que no hay nada. El procesador no puede inventarse un resultado y alguien tiene que decidir qué se hace.',
  definicion:
    'Aviso que da el procesador cuando una instrucción no se puede terminar, o pide pararse. Deja el motivo apuntado con un número y provoca una [[trampa]] para que lo atienda el núcleo.',
  frontera:
    'No siempre es un error. La mayoría de los fallos de página de un programa sano son excepciones que el núcleo resuelve poniendo la memoria que faltaba, y la instrucción se repite como si nada. Tampoco es una señal, porque la señal la manda el núcleo después, y solo si no puede arreglarlo.',
  falsosAmigos: [
    {
      palabra: 'excepción',
      idioma: 'es',
      aclaracion:
        'Las de C++, Java o Python las lanza y las recoge el propio programa, con código que genera el compilador o el intérprete. El procesador no se entera.',
    },
    {
      palabra: 'excepción de coma flotante',
      idioma: 'es',
      aclaracion:
        'En la norma de coma flotante son situaciones como el desbordamiento, que normalmente solo encienden una marca y siguen con un resultado previsto. En Linux, `SIGFPE` llega casi siempre por una división de enteros.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'trampa',
      vinculo: 'se-implementa-con',
      explicacion: 'Es la manera de llegar al núcleo con el motivo apuntado.',
    },
    {
      termino: 'interrupcion',
      vinculo: 'se-distingue-de',
      explicacion:
        'La excepción la causa la instrucción que se está ejecutando y se repite en el mismo punto. La interrupción llega de fuera, cuando sea.',
    },
    {
      termino: 'senal',
      vinculo: 'se-distingue-de',
      explicacion:
        'La señal es un aviso del núcleo a un proceso. Muchas excepciones acaban en una y hay señales que no vienen de ninguna.',
    },
  ],
  citas: [
    { recurso: 'intel-2026-sdm-vol3a', lugar: '§7.1 y §7.2, págs. 7-1 y 7-2' },
    { recurso: '03-libro-2025-xv6-riscv-rev5', lugar: 'cap. 4, pág. 43' },
  ],
});
