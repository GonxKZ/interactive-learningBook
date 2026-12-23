import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'memoria-global',
  nombre: 'memoria global',
  ingles: 'global memory',
  variantes: ['device memory', 'memoria de la tarjeta', 'VRAM'],
  necesidad:
    'Lo que hay dentro de un SM es pequeño y desaparece cuando acaba el bloque. Los datos de entrada y los resultados tienen que estar en un sitio grande, que vean todos y que siga ahí al acabar el kernel.',
  definicion:
    'La memoria grande de la GPU, que está en los chips de DRAM de la tarjeta. La leen y la escriben todos los hilos de todos los kernels, y lo que se guarda en ella dura hasta que se libera o acaba el programa.',
  frontera:
    'Es global porque la ven todos, no porque sea de todos los programas. Cada proceso tiene su espacio de direcciones, como en la CPU.',
  falsosAmigos: [
    {
      palabra: 'variable global',
      idioma: 'es',
      aclaracion:
        'En C es una variable declarada fuera de las funciones. Aquí se habla de una memoria, y casi todo lo que hay en ella se reserva con `cudaMalloc`. Una variable `__device__` está en las dos listas.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'La norma conoce una sola memoria.' },
    cpp: { noExiste: 'La norma conoce una sola memoria.' },
    java: { noExiste: 'La máquina virtual no sabe que la tarjeta tiene la suya.' },
    python: { noExiste: 'Se llega con bibliotecas que reservan y copian por su cuenta.' },
    rust: { noExiste: 'La biblioteca estándar no llega a la tarjeta.' },
    cuda: {
      como: 'Se reserva con `cudaMalloc`, se llena con `cudaMemcpy` y se suelta con `cudaFree`. En el kernel es un puntero corriente.',
      codigo: 'float *x;\ncudaMalloc(&x, n * sizeof(float));',
    },
  },
  vecinos: [
    {
      termino: 'dram',
      vinculo: 'se-implementa-con',
      explicacion: 'Son chips de DRAM soldados junto a la GPU. En una de portátil, GDDR6.',
    },
    {
      termino: 'memoria-compartida-de-bloque',
      vinculo: 'se-distingue-de',
      explicacion: 'La compartida está dentro del SM, es de un bloque y se vacía con él.',
    },
    {
      termino: 'sector-de-cache',
      vinculo: 'presupone',
      explicacion: 'Se pide de cuatro en cuatro bytes y viaja de 32 en 32.',
    },
  ],
  citas: [{ recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§2.3.3.1' }],
});
