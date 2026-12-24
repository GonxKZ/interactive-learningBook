import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'ambito-de-hilos',
  nombre: 'ámbito de hilos',
  ingles: 'thread scope',
  variantes: ['ámbito de bloque', 'ámbito de GPU', 'ámbito de sistema', 'thread scope', 'scope'],
  necesidad:
    'Conseguir que toda la tarjeta vea una escritura cuesta mucho más que conseguirlo dentro de un bloque, y muchas veces solo tiene que verla el hilo de al lado.',
  definicion:
    'El conjunto de hilos con los que vale lo que promete un atómico o una valla. En CUDA son el bloque, el clúster, la GPU y el sistema entero, que incluye la CPU y las otras tarjetas.',
  frontera:
    'Tienen que alcanzarse los dos. Si quien escribe pide el ámbito de la GPU y quien lee, en otro bloque, el de su bloque, no hay promesa. El warp no es un ámbito.',
  falsosAmigos: [
    {
      palabra: 'ámbito',
      idioma: 'es',
      aclaracion:
        'En C++ el [[ambito|ámbito]] de una variable es el trozo de texto en el que existe su nombre. Este no tiene que ver con nombres, sino con hilos.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'bloque-de-hilos',
      vinculo: 'presupone',
      explicacion: 'El ámbito más pequeño es el de los hilos de un bloque.',
    },
    {
      termino: 'valla-de-memoria',
      vinculo: 'se-distingue-de',
      explicacion: 'La valla dice qué se ordena, y el ámbito, para quién.',
    },
  ],
  citas: [
    { recurso: '17-2026-nvidia-ptx-isa-9-5', lugar: '§8.5, tabla 21' },
    { recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§3.2.3' },
  ],
});
