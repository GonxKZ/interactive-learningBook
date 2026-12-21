import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'mapa-de-direcciones-fisicas',
  nombre: 'mapa de direcciones físicas',
  ingles: 'physical memory map',
  variantes: ['memory map'],
  necesidad:
    'Con direcciones de 32 bits hay más de cuatro mil millones de sitios a los que se puede apuntar, y casi ninguno lleva a una memoria. Quien escribe sin sistema operativo tiene que saber cuáles llevan a algo y a qué.',
  definicion:
    'El reparto que dice qué circuito contesta en cada dirección física: qué trozos son flash, cuáles SRAM, cuáles registros de un periférico y cuáles no llevan a nada.',
  frontera:
    'En un Cortex-M hay dos repartos, uno dentro de otro. Arm fija las regiones grandes, iguales en todos, y el fabricante del chip decide qué pone dentro de cada una. En un ordenador con MMU también existe este mapa, pero los programas no lo ven, porque usan direcciones virtuales.',
  falsosAmigos: [
    {
      palabra: 'mapa de memoria',
      idioma: 'es',
      aclaracion:
        'En Linux se llama así a menudo al de un proceso, el que enseña `/proc/self/maps`, y sus direcciones son virtuales. El enlazador escribe además un archivo con el sitio de cada función, que también se llama mapa.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'direccion',
      vinculo: 'presupone',
      explicacion: 'Reparte las direcciones que el procesador puede sacar por sus cables.',
    },
    {
      termino: 'bit-banding',
      vinculo: 'se-implementa-con',
      explicacion:
        'El alias de los bits es posible porque en el mapa sobran direcciones: 32 MiB sirven para apuntar a un solo megabyte.',
    },
  ],
  citas: [
    { recurso: 'arm-2010-cortex-m4-dgug', lugar: '§2.2, p. 2-12' },
    { recurso: 'lee-seshia-2025-embedded-systems-2ed', lugar: '§9.2.1, pp. 239-241' },
  ],
});
