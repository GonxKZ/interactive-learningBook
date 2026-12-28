import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'cubin',
  nombre: 'cubin',
  ingles: 'cubin',
  variantes: ['cubins', 'CUDA binary'],
  necesidad:
    'Las instrucciones de la GPU no caben en ninguna parte del ejecutable que la CPU sepa leer. Necesitan un archivo propio, con sus nombres y sus tamaños.',
  definicion:
    'Un archivo ELF con el código de la GPU ya en las instrucciones de una arquitectura real. `nvcc` lo mete dentro del ejecutable, y también lo puede dejar suelto con `-cubin`.',
  frontera: 'Lo carga el controlador de la tarjeta. El sistema operativo no sabe qué es.',
  falsosAmigos: [
    {
      palabra: 'archivo objeto',
      idioma: 'es',
      aclaracion: 'También es un ELF, pero lleva instrucciones de la CPU y lo lee el enlazador.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'fatbinario',
      vinculo: 'parte-de',
      explicacion: 'Dentro de uno puede haber varios, cada uno para una GPU.',
    },
    { termino: 'arquitectura-real', vinculo: 'presupone', explicacion: 'Es siempre para una.' },
  ],
  citas: [
    { recurso: '17-2026-nvidia-cuda-binary-utilities-13-5', lugar: '§1.1, pág. 3' },
    { recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§1.3.4, pág. 16' },
  ],
});
