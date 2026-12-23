import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'espacio-de-direcciones-virtual-unificado',
  nombre: 'espacio de direcciones virtual unificado',
  ingles: 'unified virtual addressing, UVA',
  variantes: ['UVA', 'unified virtual addressing'],
  necesidad:
    'Con una memoria en la CPU y otra en la GPU, un mismo número podría ser una dirección válida en las dos, y habría que llevar la cuenta de cuál es cuál.',
  definicion:
    'Reparto de direcciones virtuales en el que ninguna se repite entre la memoria de la CPU y la de las GPU de un proceso. Mirando un puntero se sabe de quién es.',
  frontera:
    'Junta las direcciones, y no los datos. Que un puntero sea válido no quiere decir que se pueda leer desde el otro lado.',
  falsosAmigos: [
    {
      palabra: 'memoria unificada',
      idioma: 'es',
      aclaracion:
        'La [[memoria-gestionada|memoria unificada]] mueve los datos sola a quien los usa. Esto solo reparte los números.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'espacio-de-direcciones',
      vinculo: 'es-un',
      explicacion: 'Es el del proceso, y ahora también tiene sitio para las GPU.',
    },
  ],
  citas: [
    { recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§2.6.1' },
    { recurso: '17-2026-nvidia-cuda-best-practices-13-5', lugar: '§10.1.4' },
  ],
});
