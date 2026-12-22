import type { Recorrido } from '#dominio/anatomia/anatomia.ts';

export const recorridos: readonly [Recorrido, ...Recorrido[]] = [
  {
    id: 'arranque',
    titulo: 'De la orden a la primera línea de `main`',
    pasos: [
      {
        pieza: 'programa/cabeceras',
        texto:
          'El núcleo abre el archivo y lee las cabeceras. Pone cada trozo en su sitio y encuentra el nombre del enlazador.',
      },
      {
        pieza: 'pila/arranque',
        texto: 'En lo alto de la pila deja los argumentos, el entorno y la lista de avisos.',
      },
      {
        pieza: 'zona-de-mmap/enlazador',
        texto: 'Y salta al enlazador, que es quien empieza a ejecutarse. `main` todavía no.',
      },
      {
        pieza: 'zona-de-mmap/libc',
        texto: 'El enlazador ve que hace falta la biblioteca de C, la busca y la pone en memoria.',
      },
      {
        pieza: 'programa/direcciones-de-fuera',
        texto:
          'Apunta la dirección de cada función que usa el programa. Al terminar, le quita a la tabla el permiso de escritura.',
      },
      {
        pieza: 'programa/codigo',
        texto:
          'Salta al código del programa. Unas instrucciones preparan lo que necesita la biblioteca y llaman a `main`.',
      },
    ],
  },
  {
    id: 'llamar-a-printf',
    titulo: 'Una llamada a `printf`',
    pasos: [
      {
        pieza: 'programa/codigo',
        texto: 'La instrucción de llamar no sabe dónde está `printf`. Sabe en qué casilla mirarlo.',
      },
      {
        pieza: 'programa/direcciones-de-fuera',
        texto: 'En la casilla está la dirección que puso el enlazador al arrancar.',
      },
      {
        pieza: 'zona-de-mmap/libc/codigo',
        texto: 'El procesador salta a la biblioteca y `printf` empieza a leer el texto.',
      },
      {
        pieza: 'programa/constantes',
        texto: 'El texto está en el programa, en una página que nadie puede cambiar.',
      },
      {
        pieza: 'monton',
        texto:
          '`printf` va juntando el resultado en un trozo de memoria que la biblioteca pidió con `malloc` la primera vez. Así no pide cada letra por separado.',
      },
      {
        pieza: 'nucleo/codigo',
        texto: 'Cuando toca, la biblioteca llama a `write` y el núcleo lo manda a la terminal.',
      },
    ],
  },
  {
    id: 'malloc-pequeno-y-grande',
    titulo: 'Un `malloc` de 32 bytes y otro de 1 MiB',
    pasos: [
      {
        pieza: 'zona-de-mmap/libc/codigo',
        texto:
          '`malloc(32)` es una función de la biblioteca de C. De momento, el núcleo no se entera de nada.',
      },
      {
        pieza: 'monton/por-repartir',
        texto: 'Es la primera vez y el montón no existe. La biblioteca pide 132 KiB con `brk`.',
      },
      {
        pieza: 'monton/bloque',
        texto: 'Corta 32 bytes, apunta delante cuánto miden y te da la dirección 0x5d1c238a4010.',
      },
      {
        pieza: 'zona-de-mmap/reserva-grande',
        texto:
          'Con 1 MiB hace otra cosa. No cabe en lo que queda y pasa de 128 KiB, así que pide una zona nueva con `mmap` y te da casi su principio.',
      },
      {
        pieza: 'nucleo/zonas',
        texto:
          'Al devolver el grande, el núcleo borra su zona de la lista. El pequeño se queda en el montón, para otro.',
      },
    ],
  },
  {
    id: 'desbordar-la-pila',
    titulo: 'Una función que se llama a sí misma sin parar',
    pasos: [
      { pieza: 'pila/marcos', texto: 'Cada llamada pone un marco debajo del anterior. La pila baja.' },
      {
        pieza: 'pila',
        texto: 'Se acaban los 132 KiB que había. La siguiente escritura cae justo debajo de la zona.',
      },
      {
        pieza: 'nucleo/zonas',
        texto:
          'El núcleo mira la lista, ve que lo de encima es una pila y la agranda. El programa sigue sin enterarse.',
      },
      {
        pieza: 'pila/marcos',
        texto:
          'Esto se repite hasta los 8 MiB. Ahí el núcleo deja de agrandarla y el proceso recibe `SIGSEGV`.',
      },
    ],
  },
  {
    id: 'puntero-nulo',
    titulo: 'Un `*p = 1` con `p` a cero',
    pasos: [
      { pieza: 'programa/codigo', texto: 'La instrucción manda escribir un 1 en la dirección 0.' },
      {
        pieza: 'nucleo/tablas',
        texto: 'El procesador busca la página en las tablas. No hay ninguna y avisa al núcleo.',
      },
      {
        pieza: 'nucleo/zonas',
        texto: 'El núcleo busca la dirección en su lista. No es de ninguna zona, así que es un error.',
      },
      {
        pieza: 'pagina-nula',
        texto:
          'Manda `SIGSEGV` y dice qué dirección ha fallado, la 0. Casi siempre es un puntero sin rellenar.',
      },
    ],
  },
];
