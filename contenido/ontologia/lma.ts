import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'lma',
  nombre: 'LMA',
  ingles: 'load memory address',
  variantes: ['dirección de carga'],
  necesidad:
    'Al apagar el chip, la SRAM lo pierde todo. El valor inicial de una variable tiene que guardarse en la flash, y la variable tiene que vivir en la SRAM, así que hacen falta dos direcciones para lo mismo.',
  definicion:
    'La dirección en la que se cargan los bytes de una sección. En un microcontrolador es el sitio de la flash donde se graban.',
  frontera:
    'Solo dice dónde están guardados. Llevarlos después a la VMA es trabajo del arranque, y el enlazador no lo comprueba. En un ejecutable de Linux suele coincidir con la VMA, y el cargador no la mira.',
  falsosAmigos: [
    {
      palabra: 'cargar',
      idioma: 'es',
      aclaracion:
        'Aquí cargar es dejar los bytes en la memoria del chip antes de encenderlo, con un programador. Cargar un valor en un registro, con `ldr`, es otra cosa.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'vma',
      vinculo: 'se-distingue-de',
      explicacion: 'La VMA es donde los espera el programa cuando está en marcha.',
    },
    {
      termino: 'memoria-flash',
      vinculo: 'presupone',
      explicacion: 'Si toda la memoria conservara los datos sin corriente, no harían falta dos direcciones.',
    },
  ],
  citas: [
    { recurso: '06-2026-gnu-ld-linker-manual', lugar: '§3.1, p. 61' },
    { recurso: 'memfault-2019-linker-scripts', lugar: '.data Section' },
  ],
});
