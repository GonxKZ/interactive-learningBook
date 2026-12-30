import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'deriva-del-reloj',
  nombre: 'deriva del reloj',
  ingles: 'clock drift',
  variantes: ['deriva'],
  necesidad:
    'Dos relojes puestos en hora a la vez dejan de coincidir al cabo de un rato, y hay que saber cada cuánto corregirlos.',
  definicion:
    'Lo que un reloj se adelanta o se atrasa en cada segundo que pasa, porque su cristal no vibra a la frecuencia exacta. Se mide en partes por millón.',
  frontera:
    'Es un ritmo. Lo que separa a dos relojes en un momento es el desfase, y crece con la deriva mientras nadie los corrija. Cambia con la temperatura, así que no se puede medir una vez y descontarla para siempre.',
  falsosAmigos: [
    {
      palabra: 'drift',
      idioma: 'en',
      aclaracion: 'No es *skew*, que es la diferencia entre dos relojes en un momento dado.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'reloj',
      vinculo: 'presupone',
      explicacion: 'El cristal que marca el ritmo de los circuitos es también el que cuenta el tiempo.',
    },
    {
      termino: 'reloj-monotono',
      vinculo: 'se-distingue-de',
      explicacion: 'Un reloj monótono no salta, y deriva como los demás.',
    },
  ],
  citas: [
    { recurso: '16_lib_2021_kleppmann_distributed_systems_cambridge_notes', lugar: '§3.1, p. 25' },
    { recurso: 'lamport-1978-time-clocks', lugar: 'p. 6' },
  ],
});
