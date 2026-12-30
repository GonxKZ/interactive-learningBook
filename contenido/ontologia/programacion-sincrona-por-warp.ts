import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'programacion-sincrona-por-warp',
  nombre: 'programación síncrona por warp',
  ingles: 'implicit warp-synchronous programming',
  variantes: ['programación síncrona por warp', 'warp-synchronous programming'],
  necesidad:
    'Muchos kernels anteriores a 2017 se pasan datos entre los hilos de un warp sin ninguna espera. Hace falta un nombre para reconocerlos, porque compilan, suelen dar bien y están mal.',
  definicion:
    'Escribir un kernel dando por hecho que los 32 hilos de un warp ejecutan cada instrucción a la vez, sin pedirlo con ninguna función. Su resultado depende de cómo lleve la GPU a los hilos, y CUDA no promete nada sobre eso.',
  frontera:
    'El problema aparece cuando unos hilos usan lo que escriben otros. Si cada hilo trabaja con lo suyo, da igual que vayan o no a la par. Las funciones que acaban en `_sync` y `__syncwarp()` sí esperan a los hilos de su máscara, y con ellas el programa deja de depender de la suerte.',
  falsosAmigos: [
    {
      palabra: 'SIMT',
      idioma: 'en',
      aclaracion:
        'Que un warp lance una instrucción para todos sus hilos es cómo funciona el hardware. Contar con que siempre van juntos los 32 es otra cosa, y desde Volta no está garantizado.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'planificacion-independiente-de-hilos',
      vinculo: 'se-distingue-de',
      explicacion:
        'Con ella, cada hilo tiene su contador de programa, y un warp puede llevar a unos por delante de otros. Es lo que dejó sin base a esta manera de escribir.',
    },
    {
      termino: 'barrera-de-bloque',
      vinculo: 'alternativa-a',
      explicacion:
        '`__syncthreads()` también arregla el programa, y espera a todos los hilos del bloque en vez de a los de un warp.',
    },
    {
      termino: 'shuffle-de-warp',
      vinculo: 'alternativa-a',
      explicacion: 'Pasa los datos de registro a registro y sincroniza a los carriles que participan.',
    },
  ],
  citas: [
    {
      recurso: '17-2018-lin-warp-level-primitives',
      lugar: '§Implicit Warp-Synchronous Programming is Unsafe',
    },
    { recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§3.2.2.1.1, p. 170' },
  ],
});
