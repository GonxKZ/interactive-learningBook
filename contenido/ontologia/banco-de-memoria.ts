import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'banco-de-memoria',
  nombre: 'banco',
  ingles: 'bank',
  variantes: ['banco de memoria', 'bancos de memoria', 'conflicto de banco', 'conflictos de banco'],
  necesidad:
    'Abrir una fila tarda decenas de nanosegundos. Si toda la memoria fuera una sola cuadrícula, cada petición tendría que esperar a que acabara la anterior.',
  definicion:
    'Conjunto de filas de una [[dram|DRAM]] que comparten un [[bufer-de-fila|búfer de fila]]. Tiene como mucho una fila abierta, y trabaja a la vez que los demás bancos.',
  frontera:
    'Dos bancos abren filas en paralelo, pero si cuelgan del mismo canal se turnan para entregar los datos. Y por dentro un banco no es una sola cuadrícula: está cortado en subarrays, cada uno con sus amplificadores, aunque el controlador no lo vea.',
  falsosAmigos: [
    {
      palabra: 'banco de registros',
      idioma: 'es',
      aclaracion:
        'Es otra cosa, el conjunto de registros de un procesador. En inglés se dicen distinto, *register file* y *bank*.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'dram',
      vinculo: 'parte-de',
      explicacion:
        'Un chip de DRAM lleva varios bancos: ocho en DDR3 y treinta y dos en la DDR5 de nuestra máquina.',
    },
    {
      termino: 'bufer-de-fila',
      vinculo: 'se-implementa-con',
      explicacion:
        'Cada banco tiene el suyo. Por eso dos filas del mismo banco no pueden estar abiertas a la vez.',
    },
  ],
  citas: [
    { recurso: 'kim-mutlu-2014-rowhammer', lugar: '§2.2, p. 2' },
    { recurso: 'kim-mutlu-2012-salp-dram', lugar: '§1 y §2, pp. 1-2' },
  ],
});
