import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'hip',
  nombre: 'HIP',
  ingles: 'HIP',
  variantes: [],
  necesidad:
    'Hay mucho código escrito en CUDA, y las GPU de AMD no lo ejecutan. Volver a escribirlo entero en otro lenguaje sale carísimo.',
  definicion:
    'Lenguaje de kernels y biblioteca de AMD para sus GPU, con los mismos nombres que CUDA y otro prefijo. Donde CUDA dice `cudaMalloc`, HIP dice `hipMalloc`, y los kernels se escriben igual. La herramienta `hipify` cambia los nombres sola.',
  frontera:
    'Que se escriba igual no quiere decir que se comporte igual. El [[warp]] de las tarjetas de AMD para centros de datos tiene 64 hilos, y un kernel que dé por hecho 32 compila sin avisos y calcula mal.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'opencl',
      vinculo: 'se-distingue-de',
      explicacion: 'OpenCL es de un consorcio y no se parece a CUDA. HIP es de AMD y la imita a propósito.',
    },
    {
      termino: 'frente-de-onda',
      vinculo: 'presupone',
      explicacion: 'Es lo que en HIP se llama warp, y en CDNA mide 64 hilos.',
    },
  ],
  citas: [
    { recurso: '17-2026-amd-rocm-hip-porting', lugar: '§Porting CUDA code to HIP y §Using HIPIFY' },
    { recurso: '17-2026-amd-rocm-hip-model', lugar: '§Hierarchical thread model' },
  ],
});
