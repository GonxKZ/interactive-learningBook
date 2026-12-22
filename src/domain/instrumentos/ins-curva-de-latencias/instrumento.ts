import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { TAMANOS, medidaDe, motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';

/** Las cachés privadas de un núcleo Zen 4 y nada más. */
const dosCaches: Configuracion = {
  caches: [
    { kib: 32, vias: 8, ciclos: 4 },
    { kib: 1024, vias: 8, ciclos: 14 },
  ],
  memoria: 400,
  tlb: null,
  pagina: 2048,
  semilla: 2026,
};

const conTlb: Configuracion = { ...dosCaches, tlb: { entradas: 72, ciclos: 10 } };

const ENTERA = TAMANOS.length;

const cuesta = (estado: Estado, kib: number): number => medidaDe(estado, kib)?.ciclos ?? 0;

/** El primer tamaño en el que dos curvas dejan de ir juntas. */
const seSeparan = (una: Estado, otra: Estado): number =>
  TAMANOS.find((kib) => Math.abs(cuesta(una, kib) - cuesta(otra, kib)) > 1) ?? 0;

export const mesaDeLaCurva: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-curva-de-latencias',
    titulo: 'Las cachés que se ven en una curva',
    resumen:
      'Una lista enlazada barajada, cada vez más larga, en una máquina con las cachés que elijas. La curva dice lo que cuesta un salto con cada tamaño.',
    representa: [
      'Que una lista que da vueltas siempre igual, con reemplazo LRU, no acierta nunca en los conjuntos en los que no cabe.',
      'Que las páginas pequeñas caen en cualquier sitio de la memoria, y llenan unos conjuntos antes que otros.',
      'Que la TLB también se llena, y que lo que cubre depende del tamaño de las páginas.',
    ],
    omite: [
      'Lo que hacen los demás programas. Aquí nadie más usa las cachés, y en una máquina de verdad la última es de todos.',
      'Que la L3 del Zen 4 sea de víctimas. Aquí cada caché guarda lo que le piden, y las de detrás pueden repetir líneas de las de delante.',
      'La prebúsqueda, que con saltos al azar no tiene nada que adivinar, y el segundo nivel de la TLB.',
      'La regla de reemplazo de cada procesador, que los fabricantes no publican. Con otra que no fuera LRU, los escalones saldrían menos afilados.',
      'Lo que cuesta de verdad la memoria y traducir una dirección. Los 400 y los 10 ciclos son de ejemplo, y se pueden cambiar.',
    ],
    fuentes: [
      { recurso: 'amd-2023-sog-zen4-57647', lugar: '§2.6.2, §2.6.3 y §2.7.1, pp. 17, 19 y 20' },
      { recurso: 'drepper-2007-memory', lugar: '§3.3.2, pp. 20 a 24' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'escalones',
      titulo: 'Dos cachés y una lista que crece',
      invitacion:
        'La L1 mide 32 KiB y la L2, 1 MiB. Deja crecer la lista y mira en qué tamaños cambia lo que cuesta un salto.',
      configuracion: dosCaches,
      horizonte: ENTERA,
      fotogramas: [0, 5, ENTERA],
      prediccion: {
        segun: 'esta-historia',
        pregunta: 'La mitad de una lista de 64 KiB cabe en la L1. ¿Cuánto costará un salto en ella?',
        opciones: [
          'Unos 9 ciclos, a medio camino entre las dos cachés',
          '4 ciclos, porque la L1 se queda con las líneas más usadas',
          '14 ciclos, como si la L1 no estuviera',
        ],
        correcta: ([{ estado }]) => [9, 4, 14].indexOf(Math.round(cuesta(estado, 64))),
        explicacion: ([{ estado }]) =>
          `Cuesta ${Math.round(cuesta(estado, 64))} ciclos. La lista da vueltas siempre en el mismo orden, así que la línea que se echa es la que antes va a hacer falta. Con media lista dentro, no se acierta ni una vez.`,
      },
    },
    {
      id: 'dos-paginas',
      titulo: 'La misma máquina con páginas pequeñas y grandes',
      invitacion:
        'Las dos curvas son de las mismas cachés. En una, la memoria se reparte en páginas de 4 KiB, y en la otra, de 2 MiB.',
      configuracion: { ...conTlb, pagina: 4 },
      comparar: { rotulos: ['Páginas de 4 KiB', 'Páginas de 2 MiB'], configuracion: conTlb },
      horizonte: ENTERA,
      fotogramas: [0, 8, ENTERA],
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: 'En la TLB caben 72 traducciones. ¿Con qué lista empiezan a separarse las dos curvas?',
        opciones: ['Con la de 64 KiB', 'Con la de 512 KiB', 'Con la de 4 MiB'],
        correcta: ([una, otra]) => [64, 512, 4096].indexOf(seSeparan(una.estado, otra.estado)),
        explicacion: ([una, otra]) =>
          `Con la de ${seSeparan(una.estado, otra.estado)} KiB. Setenta y dos páginas de 4 KiB son 288 KiB, y esa es la primera lista que no cabe en ellas. Con páginas de 2 MiB la TLB cubre 144 MiB, más que toda la curva.`,
      },
    },
    {
      id: 'libre',
      titulo: 'La máquina que tú quieras',
      invitacion:
        'Cambia el tamaño, las vías y los ciclos de cada caché, pon una tercera o quita la TLB, y mira qué escalones aparecen.',
      configuracion: { ...conTlb, pagina: 4 },
      horizonte: ENTERA,
      fotogramas: [0, ENTERA],
    },
  ],
};

export default registrar(mesaDeLaCurva);
