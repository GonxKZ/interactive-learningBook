import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'onda-de-bloques',
  nombre: 'onda de bloques',
  ingles: 'wave of blocks',
  variantes: ['onda', 'tanda de bloques'],
  necesidad:
    'Una rejilla puede tener miles de bloques, y en la GPU caben unas decenas. Los demás esperan, y el tiempo crece a saltos cada vez que hace falta otra vuelta.',
  definicion:
    'Los bloques que caben a la vez en toda la GPU, si todos tardan lo mismo. Cuando acaban entra la siguiente onda, y la última puede ir casi vacía.',
  frontera:
    'El hardware no espera a que acabe una onda entera para empezar otra. Cada bloque entra en cuanto queda un sitio, y si duran distinto las ondas se van deshaciendo.',
  falsosAmigos: [
    {
      palabra: 'wavefront',
      idioma: 'en',
      aclaracion: 'En las GPU de AMD es el grupo de hilos que ejecuta junto, lo que NVIDIA llama warp.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'ocupacion-teorica',
      vinculo: 'presupone',
      explicacion: 'Los bloques que caben en un SM, por el número de SM, son los de una onda.',
    },
    {
      termino: 'ocupacion-alcanzada',
      vinculo: 'se-distingue-de',
      explicacion: 'La onda es la causa, y la ocupación alcanzada es donde se nota.',
    },
  ],
  citas: [{ recurso: '17-2026-nvidia-cuda-best-practices-13-5', lugar: '§11.3' }],
});
