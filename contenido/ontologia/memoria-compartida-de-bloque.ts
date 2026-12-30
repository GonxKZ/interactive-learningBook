import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'memoria-compartida-de-bloque',
  nombre: 'memoria compartida',
  ingles: 'shared memory',
  variantes: ['memoria compartida del bloque', 'scratchpad', '__shared__'],
  necesidad:
    'Los hilos de un bloque a veces se reparten un trabajo y necesitan ver lo que ha hecho otro. Los registros de un hilo no los puede leer nadie más, y la memoria global está lejos.',
  definicion:
    'Memoria que está dentro del SM y que ven todos los hilos de un bloque. El programa decide qué se guarda en ella y dónde, y deja de existir cuando acaba el bloque.',
  frontera:
    'Ocupa el mismo sitio que la L1, pero no es una caché. No trae nada por su cuenta ni recuerda de qué dirección vino cada dato.',
  falsosAmigos: [
    {
      palabra: 'memoria compartida',
      idioma: 'es',
      aclaracion:
        'Fuera de la GPU suele ser la que comparten varios hilos o varios procesos de la CPU, que es la RAM entera. Aquí son 100 KB por SM y solo los ve un bloque.',
    },
    {
      palabra: 'local memory',
      idioma: 'en',
      aclaracion:
        'OpenCL llama *local memory* a esta. La que CUDA llama [[memoria-local-cuda|local]] es de un solo hilo.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'sm',
      vinculo: 'parte-de',
      explicacion: 'Cada SM tiene la suya, y se la reparten los bloques que hay dentro.',
    },
    {
      termino: 'barrera-de-bloque',
      vinculo: 'presupone',
      explicacion: 'Para leer lo que ha escrito otro hilo hay que esperarlo.',
    },
    {
      termino: 'cache',
      vinculo: 'se-distingue-de',
      explicacion: 'La caché la llena el hardware con lo que se va pidiendo. Esta la llena el programa.',
    },
  ],
  citas: [
    { recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§2.3.3.2' },
    { recurso: '17-2026-nvidia-ada-tuning-guide-13-5', lugar: '§1.4.2.2' },
  ],
});
