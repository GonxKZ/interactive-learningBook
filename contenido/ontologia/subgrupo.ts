import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'subgrupo',
  nombre: 'subgrupo',
  ingles: 'subgroup',
  variantes: ['subgrupos', 'subgroup', 'sub-group'],
  necesidad:
    'Un programa para cualquier GPU tiene que poder hablar de los hilos que van juntos sin saber cuántos son.',
  definicion:
    'Parte de un grupo de hilos que el procesador ejecuta junta y que puede pasarse datos sin usar la memoria. Es el nombre que le dan OpenCL, SYCL, Vulkan y WebGPU a lo que en CUDA es un [[warp]].',
  frontera:
    'Su tamaño lo ponen la GPU, el controlador y a veces el compilador, y puede cambiar de un kernel a otro. En WebGPU va de 4 a 128. El kernel lo pregunta cuando ya está en marcha.',
  falsosAmigos: [
    {
      palabra: 'subgrupo',
      idioma: 'es',
      aclaracion: 'En álgebra es una parte de un grupo que también es un grupo. Aquí solo son hilos.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'warp',
      vinculo: 'se-distingue-de',
      explicacion: 'El warp es el de NVIDIA y tiene siempre 32 hilos.',
    },
    {
      termino: 'barrera-de-bloque',
      vinculo: 'se-distingue-de',
      explicacion:
        'La barrera espera a todo el grupo. En un subgrupo basta con las operaciones que juntan sus hilos.',
    },
  ],
  citas: [
    { recurso: '17-2026-w3c-wgsl-spec', lugar: '§15.6.3 y §13.3.1.1.18' },
    { recurso: '17-2026-khronos-opencl-3-0-spec', lugar: 'págs. 34 y 35' },
    { recurso: '17-2025-khronos-sycl-2020-spec', lugar: 'pág. 36' },
  ],
});
