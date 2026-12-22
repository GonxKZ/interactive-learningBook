import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'espacio-de-direcciones',
  nombre: 'espacio de direcciones',
  ingles: 'address space',
  variantes: ['espacios de direcciones', 'address space', 'address spaces', 'espacio virtual'],
  necesidad:
    'Dos procesos usan los mismos números y no se estorban. Hace falta un nombre para «todas las direcciones de este proceso», porque una dirección suelta no dice nada si no se sabe de quién es.',
  definicion:
    'Conjunto de las [[direccion-virtual|direcciones virtuales]] que puede usar un [[proceso]], con lo que hay en cada una: a qué marco o archivo corresponde, y con qué permisos.',
  frontera:
    'Que una dirección esté en el espacio no quiere decir que haya memoria detrás. Un proceso puede tener un terabyte de espacio y 8 KiB de datos en la RAM. Los hilos de un proceso comparten el mismo espacio.',
  falsosAmigos: [
    {
      palabra: 'address space',
      idioma: 'en',
      aclaracion:
        'En CUDA y en LLVM nombra también las clases de memoria de la tarjeta (global, compartida, local), que son otra cosa.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'memoria-virtual',
      vinculo: 'se-implementa-con',
      explicacion: 'La traducción es lo que permite que cada proceso tenga uno propio.',
    },
    {
      termino: 'pagina',
      vinculo: 'presupone',
      explicacion: 'Se reparte en páginas, y cada una tiene o no tiene un marco.',
    },
    {
      termino: 'proceso',
      vinculo: 'parte-de',
      explicacion: 'Es una de las cosas que el sistema operativo guarda de cada proceso.',
    },
  ],
  citas: [
    { recurso: '03-libro-2023-ostep-13-vm-intro', lugar: '§13.3' },
    { recurso: '03-especificacion-2025-kdoc-mm_process_addrs', lugar: 'introducción' },
  ],
});
