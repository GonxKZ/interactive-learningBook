import type { Secuencia } from '#dominio/explicaciones/secuencia.ts';

const secuencia: Secuencia = {
  id: 'sec-un-acceso-y-la-mmu',
  titulo: 'Tres escrituras del mismo programa y tres finales',
  unidadDeTiempo: null,
  participantes: [
    {
      id: 'programa',
      nombre: 'El programa',
      queEs: 'Corre en modo usuario. Solo conoce direcciones virtuales.',
      termino: 'proceso',
    },
    {
      id: 'mmu',
      nombre: 'La MMU',
      queEs: 'Mira la tabla del proceso y comprueba los permisos en cada acceso.',
      termino: 'mmu',
    },
    {
      id: 'ram',
      nombre: 'La memoria',
      queEs: 'Las cachés y la RAM. Reciben direcciones físicas y no saben de procesos.',
    },
    {
      id: 'nucleo',
      nombre: 'El núcleo del sistema operativo',
      queEs: 'Escribe las tablas y decide qué hacer cuando la MMU no puede seguir.',
    },
  ],
  intercambios: [
    {
      id: 'pide-x',
      de: 'programa',
      a: 'mmu',
      sale: 1,
      llega: 2,
      texto: 'x = 2',
      explicacion:
        'La instrucción lleva la dirección virtual de `x`. El programa no sabe que alguien la va a cambiar.',
    },
    {
      id: 'fisica-x',
      de: 'mmu',
      a: 'ram',
      sale: 3,
      llega: 4,
      texto: 'marco de x, byte 16',
      explicacion:
        'La página tiene marco y se puede escribir. La MMU cambia el número de página por el de marco y deja igual la posición dentro de ella.',
    },
    {
      id: 'pide-grande',
      de: 'programa',
      a: 'mmu',
      sale: 7,
      llega: 8,
      texto: 'grande[500000] = 1',
      explicacion: 'Es la primera vez que el programa toca esta página.',
    },
    {
      id: 'fallo-grande',
      de: 'mmu',
      a: 'nucleo',
      sale: 9,
      llega: 10,
      texto: 'Fallo: sin marco',
      explicacion:
        'La línea de la tabla está vacía. La MMU lanza la excepción y deja apuntadas la dirección y lo que se quería hacer.',
    },
    {
      id: 'vuelve',
      de: 'nucleo',
      a: 'programa',
      sale: 13,
      llega: 14,
      texto: 'Repite la instrucción',
      explicacion:
        'El núcleo devuelve el control a la misma instrucción que falló, y no a la siguiente. Esta vez la traducción existe.',
    },
    {
      id: 'pide-otra-vez',
      de: 'programa',
      a: 'mmu',
      sale: 15,
      llega: 16,
      texto: 'grande[500000] = 1',
      explicacion:
        'Es la misma instrucción, con la misma dirección. El programa no nota que la ha ejecutado dos veces.',
    },
    {
      id: 'fisica-grande',
      de: 'mmu',
      a: 'ram',
      sale: 17,
      llega: 18,
      texto: 'marco nuevo',
      explicacion: 'Ya hay marco y el permiso alcanza, así que la escritura llega a la memoria.',
    },
    {
      id: 'pide-literal',
      de: 'programa',
      a: 'mmu',
      sale: 21,
      llega: 22,
      texto: 'escribe en palabra[0]',
      explicacion: 'La dirección es la de un literal de cadena, que está en una página de solo lectura.',
    },
    {
      id: 'fallo-permiso',
      de: 'mmu',
      a: 'nucleo',
      sale: 23,
      llega: 24,
      texto: 'Fallo: no se puede escribir',
      explicacion: 'Aquí sí hay marco. Lo que falta es el permiso, y la MMU se lo dice al núcleo.',
    },
    {
      id: 'senal',
      de: 'nucleo',
      a: 'programa',
      sale: 27,
      llega: 28,
      texto: 'SIGSEGV',
      explicacion:
        'La zona es de solo lectura también en las notas del núcleo, así que el programa se ha equivocado. La señal, si nadie la atiende, lo mata.',
    },
  ],
  actividades: [
    {
      id: 'mira-x',
      de: 'mmu',
      desde: 2,
      hasta: 3,
      texto: 'Mira la tabla',
      explicacion: 'Encuentra el marco y comprueba que se puede escribir.',
      espera: false,
    },
    {
      id: 'pone-marco',
      de: 'nucleo',
      desde: 10,
      hasta: 13,
      texto: 'Pone un marco',
      explicacion:
        'Comprueba en sus notas que esa dirección es del programa, busca un marco libre, lo llena de ceros y lo apunta en la tabla.',
      espera: false,
    },
    {
      id: 'espera-marco',
      de: 'programa',
      desde: 8,
      hasta: 14,
      texto: 'Parado',
      explicacion: 'La instrucción no ha terminado, así que el programa no avanza.',
      espera: true,
    },
    {
      id: 'decide',
      de: 'nucleo',
      desde: 24,
      hasta: 27,
      texto: 'Decide',
      explicacion:
        'Un fallo por permiso no siempre es un error del programa. Tras un `fork` también ocurre, y entonces copia la página. Aquí no hay nada que copiar.',
      espera: false,
    },
  ],
  citas: [
    { recurso: '03-especificacion-2025-linux-page-tables', lugar: '«MMU, TLB, and Page Faults»' },
    { recurso: 'intel-2026-sdm-vol3a', lugar: '§5.7' },
  ],
};

export default secuencia;
