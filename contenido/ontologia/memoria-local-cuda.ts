import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'memoria-local-cuda',
  nombre: 'memoria local',
  ingles: 'local memory',
  variantes: ['.local'],
  necesidad:
    'Un hilo puede necesitar más sitio del que tiene en registros, o guardar un array y elegir el elemento con un dato. Los registros no tienen dirección.',
  definicion:
    'Memoria que solo ve un hilo y que dura lo que dura el hilo. Está en la memoria de la tarjeta y pasa por las cachés L1 y L2.',
  frontera:
    'Se llama local por quién la ve. Está tan lejos como la memoria global, y si no está en la caché, tarda lo mismo.',
  falsosAmigos: [
    {
      palabra: 'local memory',
      idioma: 'en',
      aclaracion:
        'En OpenCL, *local memory* es la que comparten los hilos de un grupo. En CUDA esa se llama [[memoria-compartida-de-bloque|memoria compartida]]. Lo que CUDA llama local, OpenCL lo llama *private*.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'derrame',
      vinculo: 'presupone',
      explicacion: 'Los valores que no caben en registros acaban en ella.',
    },
    {
      termino: 'memoria-compartida-de-bloque',
      vinculo: 'se-distingue-de',
      explicacion: 'La compartida la ven todos los hilos del bloque y está dentro del SM.',
    },
    { termino: 'espacio-de-estado', vinculo: 'es-un', explicacion: 'En PTX es el espacio `.local`.' },
  ],
  citas: [
    { recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§2.3.3.4' },
    { recurso: '17-2026-nvidia-ptx-isa-9-5', lugar: '§5.1.5' },
  ],
});
