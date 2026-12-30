import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'byte-de-control',
  nombre: 'byte de control',
  ingles: 'control byte',
  variantes: ['bytes de control', 'control byte', 'metadata byte'],
  necesidad:
    'Leer una clave puede costar un viaje a la memoria. Hacía falta algo más pequeño que dijera, casi siempre, que esa clave no es.',
  definicion:
    'Byte que acompaña a cada casilla de una [[swisstable|SwissTable]]. Dice si está vacía, si hubo una clave que se ha borrado o si hay una, y en ese caso guarda siete bits de su hash.',
  frontera:
    'Que coincida no quiere decir que la clave sea la buscada, porque dos claves distintas comparten esos siete bits una vez de cada 128. Que no coincida sí dice que no lo es.',
  falsosAmigos: [
    {
      palabra: 'carácter de control',
      idioma: 'es',
      aclaracion:
        'En [[ascii|ASCII]] son los que mandan algo al terminal, como el salto de línea. No tienen que ver.',
    },
    {
      palabra: 'suma de comprobación',
      idioma: 'es',
      aclaracion: 'Aquella detecta datos estropeados. Esta sirve para no tener que leerlos.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'swisstable',
      vinculo: 'parte-de',
      explicacion: 'Los de dieciséis casillas seguidas se comparan a la vez.',
    },
    {
      termino: 'falso-positivo',
      vinculo: 'se-distingue-de',
      explicacion: 'Aquí hay uno cuando el byte coincide y la clave no. Se descubre al leerla.',
    },
  ],
  citas: [{ recurso: 'abseil-2026-swisstables', lugar: '«Metadata Information»' }],
});
