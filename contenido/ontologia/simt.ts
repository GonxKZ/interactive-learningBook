import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'simt',
  nombre: 'SIMT',
  ingles: 'single instruction, multiple threads',
  variantes: ['single instruction, multiple threads', 'una instrucción, muchos hilos'],
  necesidad:
    'Con instrucciones vectoriales, quien programa tiene que juntar los datos a mano en grupos del ancho del registro y arreglárselas si a cada uno le toca una cosa distinta.',
  definicion:
    'Manera de ejecutar en la que se escribe el programa de un solo hilo y la máquina junta los hilos en [[warp|warps]], con una instrucción para todos los de cada uno.',
  frontera:
    'El ancho no sale en el programa, pero se nota en lo que tarda. Que cada hilo pueda ir por su camino no quiere decir que los caminos se recorran a la vez.',
  falsosAmigos: [
    {
      palabra: 'SMT',
      idioma: 'en',
      aclaracion:
        'Es otra cosa, aunque solo cambie una letra: varios hilos independientes que comparten un núcleo de CPU.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'warp',
      vinculo: 'se-implementa-con',
      explicacion: 'Es el grupo de hilos que recibe cada instrucción.',
    },
    {
      termino: 'divergencia-de-warp',
      vinculo: 'presupone',
      explicacion: 'Es lo que ocurre cuando los hilos de un grupo no quieren la misma instrucción.',
    },
  ],
  citas: [
    { recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§3.2.2.1' },
    { recurso: '17-2009-nvidia-fermi-gf100-whitepaper', lugar: 'pág. 4' },
  ],
});
