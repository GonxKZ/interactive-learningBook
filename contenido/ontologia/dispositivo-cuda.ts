import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'dispositivo-cuda',
  nombre: 'dispositivo',
  ingles: 'device',
  variantes: ['device'],
  necesidad:
    'Lo que se reserva y se ejecuta en la GPU no está en el mismo sitio que lo demás, y confundirlos hace que el programa se caiga.',
  definicion: 'La GPU y la memoria que tiene al lado. Ejecuta los kernels que le manda el anfitrión.',
  frontera: 'No se pone a trabajar por su cuenta. Un programa puede tener varios, y elige a cuál le habla.',
  falsosAmigos: [
    {
      palabra: 'dispositivo',
      idioma: 'es',
      aclaracion:
        'Para Linux, un dispositivo es cualquier aparato con un archivo en `/dev`. La GPU también es uno de esos, y aquí la palabra se usa con el sentido de CUDA.',
    },
  ],
  lenguajes: null,
  vecinos: [
    { termino: 'anfitrion-cuda', vinculo: 'se-distingue-de', explicacion: 'Es la CPU, que es quien manda.' },
    {
      termino: 'memoria-global',
      vinculo: 'se-implementa-con',
      explicacion: 'Es su memoria grande, la que reserva `cudaMalloc`.',
    },
  ],
  citas: [{ recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§1.2.1' }],
});
