import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'prefetch-de-memoria-gestionada',
  nombre: 'prefetch de memoria gestionada',
  ingles: 'managed memory prefetch',
  variantes: ['prefetch de páginas', 'cudaMemPrefetchAsync'],
  necesidad:
    'Los fallos de página salen caros, y casi siempre quien escribe el programa sabe de antemano qué va a leer el siguiente kernel. Hacía falta una manera de decirlo.',
  definicion:
    'Pedir que unas páginas de [[memoria-gestionada|memoria gestionada]] se lleven ya a la CPU o a la GPU, antes de que nadie las toque. Se hace con `cudaMemPrefetchAsync`, y va en un stream como cualquier copia.',
  frontera:
    'No ahorra el viaje, solo los fallos. Olvidarlo no estropea ningún resultado, y las páginas se mueven entonces cuando hagan falta.',
  falsosAmigos: [
    {
      palabra: 'prefetch',
      idioma: 'en',
      aclaracion:
        'En una CPU es traer una línea a la caché, y la copia de la RAM se queda donde estaba. Aquí la página se muda.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'migracion-de-paginas-a-la-gpu',
      vinculo: 'es-un',
      explicacion: 'La pide el programa, y no un fallo de página.',
    },
  ],
  citas: [{ recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§4.1.4.1' }],
});
