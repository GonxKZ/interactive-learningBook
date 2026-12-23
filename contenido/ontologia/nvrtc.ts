import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'nvrtc',
  nombre: 'NVRTC',
  ingles: 'NVRTC',
  variantes: ['NVIDIA Runtime Compilation', 'biblioteca de compilación en ejecución de CUDA'],
  necesidad:
    'Hay datos que hacen mucho más corto un kernel si se saben al compilar, y que no se saben hasta que el programa está en marcha.',
  definicion:
    'La biblioteca de CUDA que compila código fuente mientras el programa corre. Se le da un texto, y devuelve PTX o un cubin que se puede cargar en el momento.',
  frontera: 'Solo compila la parte de la GPU. No lanza `nvcc` ni necesita que esté instalado.',
  falsosAmigos: [
    {
      palabra: 'JIT',
      idioma: 'en',
      aclaracion:
        'El del controlador parte de PTX y lo hace solo, al cargar. NVRTC parte de C++ y hay que llamarlo.',
    },
  ],
  lenguajes: null,
  vecinos: [
    { termino: 'cubin', vinculo: 'presupone', explicacion: 'Es una de las dos cosas que puede devolver.' },
    {
      termino: 'compute-cache',
      vinculo: 'se-implementa-con',
      explicacion:
        'Desde CUDA 12.9, NVRTC también la usa. Si encuentra ahí lo que le piden, se ahorra la última parte del trabajo.',
    },
  ],
  citas: [{ recurso: '17-2026-nvidia-nvrtc-13-5', lugar: 'caps. 1 y 11, págs. 3 y 63' }],
});
