import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'memoria-fijada',
  nombre: 'memoria fijada',
  ingles: 'page-locked memory, pinned memory',
  variantes: ['pinned memory', 'page-locked memory', 'memoria anclada'],
  necesidad:
    'La GPU copia de la RAM sin que la CPU intervenga, y mientras lo hace los datos no pueden cambiar de sitio.',
  definicion:
    'Memoria de la CPU cuyas páginas el sistema operativo ha prometido no mover ni sacar de la RAM. La GPU la puede leer y escribir directamente.',
  frontera:
    'Ocupa RAM de verdad hasta que se suelta, y deja menos para los demás. Los datos siguen en la CPU, y fijarlos no los lleva a la GPU.',
  falsosAmigos: [
    {
      palabra: 'pinned',
      idioma: 'en',
      aclaracion: 'También se dice de un hilo atado a un núcleo. Aquí lo que no se mueve son las páginas.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'memoria-paginable',
      vinculo: 'se-distingue-de',
      explicacion: 'Es la misma RAM, con una promesa más.',
    },
    {
      termino: 'motor-de-copia',
      vinculo: 'se-distingue-de',
      explicacion: 'Uno mueve los datos y la otra es de donde los puede coger.',
    },
  ],
  citas: [
    { recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§2.6.3' },
    { recurso: '17-2026-nvidia-cuda-best-practices-13-5', lugar: '§10.1.1' },
  ],
});
