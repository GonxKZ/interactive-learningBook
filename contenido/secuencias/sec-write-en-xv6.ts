import type { Secuencia } from '#dominio/explicaciones/secuencia.ts';

const XV6 = '03-libro-2025-xv6-riscv-rev5';

/** Lo que tarda cada paso no está medido: el orden es lo único que se lee en el eje. */
const secuencia: Secuencia = {
  id: 'sec-write-en-xv6',
  titulo: '`write(1, "hola\\n", 5)` en xv6, desde `ecall` hasta la respuesta',
  unidadDeTiempo: null,
  participantes: [
    {
      id: 'programa',
      nombre: 'Programa',
      queEs: 'El código que quiere saludar, en modo usuario y con su propio mapa de memoria.',
      termino: 'proceso',
    },
    {
      id: 'procesador',
      nombre: 'Procesador',
      queEs: 'Hace el salto en los dos sentidos. No decide nada.',
      termino: 'trampa',
    },
    {
      id: 'trampolin',
      nombre: 'Trampolín',
      queEs: 'La página de ensamblador de `trampoline.S`, que está en la misma dirección en los dos mapas.',
    },
    {
      id: 'nucleo',
      nombre: 'Núcleo en C',
      queEs: '`usertrap`, `syscall`, `sys_write` y el controlador de la terminal.',
      termino: 'nucleo-del-sistema-operativo',
    },
  ],
  intercambios: [
    {
      id: 'ecall',
      de: 'programa',
      a: 'procesador',
      sale: 1,
      llega: 2,
      texto: 'ecall, con a7 = 16',
      explicacion:
        'Los tres argumentos ya están en `a0`, `a1` y `a2`. El 16 de `a7` es `SYS_write`, el número de la petición.',
    },
    {
      id: 'salto',
      de: 'procesador',
      a: 'trampolin',
      sale: 3,
      llega: 4,
      texto: 'salta a stvec',
      explicacion:
        'Guarda en `sepc` la dirección de `ecall`, apunta el motivo en `scause`, sube al modo supervisor y sigue en `uservec`. Los registros del programa siguen intactos.',
    },
    {
      id: 'a-usertrap',
      de: 'trampolin',
      a: 'nucleo',
      sale: 7,
      llega: 8,
      texto: 'usertrap()',
      explicacion: 'Ya hay pila, mapa del núcleo y los 32 registros guardados. Se puede ejecutar C.',
    },
    {
      id: 'a-userret',
      de: 'nucleo',
      a: 'trampolin',
      sale: 14,
      llega: 15,
      texto: 'vuelve, con el 5 en el trapframe',
      explicacion:
        'La respuesta de `sys_write` está en el sitio de `a0`. `prepare_return` ha vuelto a apuntar `stvec` a `uservec` para la próxima vez.',
    },
    {
      id: 'sret',
      de: 'trampolin',
      a: 'procesador',
      sale: 17,
      llega: 18,
      texto: 'sret',
      explicacion: 'Baja a modo usuario y copia `sepc` en el contador de programa, las dos cosas a la vez.',
    },
    {
      id: 'respuesta',
      de: 'procesador',
      a: 'programa',
      sale: 19,
      llega: 20,
      texto: 'a0 = 5',
      explicacion:
        'El programa sigue en `ret`, la instrucción de detrás de `ecall`, y encuentra un 5 donde esperaba lo que devuelve la función.',
    },
  ],
  actividades: [
    {
      id: 'guardar',
      de: 'trampolin',
      desde: 4,
      hasta: 6,
      texto: 'guarda los 32 registros',
      explicacion:
        'Usa `sscratch` para liberar `a0`, apunta con él al trapframe y va dejando allí los demás. Al final recupera el `a0` del programa y lo guarda también.',
      espera: false,
    },
    {
      id: 'mapa-del-nucleo',
      de: 'trampolin',
      desde: 6,
      hasta: 7,
      texto: 'cambia al mapa del núcleo',
      explicacion:
        'Escribe en `satp`. La instrucción siguiente sigue en su sitio porque esta página está en la misma dirección en los dos mapas.',
      espera: false,
    },
    {
      id: 'decidir',
      de: 'nucleo',
      desde: 8,
      hasta: 10,
      texto: 'mira el motivo y busca el 16 en la tabla',
      explicacion:
        '`usertrap` lee `scause`, suma 4 a la dirección de vuelta para no repetir `ecall` y llama a `syscall`, que usa el 16 como índice en una tabla de funciones.',
      espera: false,
    },
    {
      id: 'trabajar',
      de: 'nucleo',
      desde: 10,
      hasta: 14,
      texto: 'sys_write comprueba, copia y empieza a transmitir',
      explicacion:
        'Mira que el descriptor 1 esté abierto, busca la dirección del texto en el mapa del programa, copia los cinco bytes a la memoria del núcleo y le da el primero al aparato. Los demás saldrán con sus interrupciones.',
      espera: false,
    },
    {
      id: 'restaurar',
      de: 'trampolin',
      desde: 15,
      hasta: 17,
      texto: 'vuelve al mapa del programa y a sus registros',
      explicacion: '`userret` deshace lo que hizo `uservec`, en orden contrario.',
      espera: false,
    },
    {
      id: 'programa-parado',
      de: 'programa',
      desde: 2,
      hasta: 20,
      texto: 'parado',
      explicacion:
        'Para el programa, todo esto cabe entre una instrucción y la siguiente. Solo puede notarlo si mira la hora.',
      espera: true,
    },
  ],
  citas: [
    { recurso: XV6, lugar: '§4.1 a §4.4, págs. 44 a 48' },
    { recurso: XV6, lugar: '§6.2, pág. 58' },
  ],
};

export default secuencia;
