import type { Escenario } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Accion, Configuracion, Estado, Orden } from './estado.ts';
import { cuantas, tamano } from './textos.ts';

type Escena = Escenario<Configuracion, Estado, Accion>;

/** La página de `x`, la variable del capítulo. */
const X = 0x555555558;
/** Páginas que caben en 2 MiB, lo que cubre una tabla del último piso. */
const DOS_MEGAS = 512;

const unaSolaPagina: Escena = {
  id: 'una-sola-pagina',
  titulo: 'La primera sale cara',
  invitacion:
    'Entran tres páginas. La segunda va justo detrás de la primera, y la tercera, 2 MiB más allá. Mira qué tablas hay que crear para cada una.',
  configuracion: {
    guion: [X, X + 1, X + DOS_MEGAS].map((pagina): Orden => ({ tipo: 'poner', pagina })),
  },
  horizonte: 15,
  fotogramas: [0, 5, 10, 15],
  prediccion: {
    pregunta: '¿Cuántas tablas habrá cuando estén puestas las tres?',
    opciones: ['Tres, una por página', 'Cinco', 'Doce, cuatro por página'],
    segun: 'esta-historia',
    correcta: ([{ estado }]) => {
      if (estado.tablas.length === estado.paginas.length) return 0;
      return estado.tablas.length === 4 * estado.paginas.length ? 2 : 1;
    },
    explicacion: ([{ estado }]) =>
      `La primera necesitó cuatro, contando la PML4, y la segunda, ninguna más. La tercera cae fuera de los 2 MiB que cubre la última tabla y necesita otra, pero las tres de encima le sirven. En total, ${cuantas(estado.tablas.length, 'tabla', 'tablas')}, ${tamano(estado.tablas.length)}.`,
  },
};

const TANDAS = [0, 16, 32, 48];
const enTandas = (salto: number): readonly Orden[] =>
  TANDAS.map((primera) => ({ tipo: 'poner-varias', desde: X - 344 + primera * salto, cuantas: 16, salto }));

const juntasYSeparadas: Escena = {
  id: 'juntas-y-separadas',
  titulo: 'Las mismas páginas, juntas y separadas',
  invitacion:
    'A cada lado entran 64 páginas, de 16 en 16. A la izquierda van seguidas. A la derecha hay 2 MiB de una a otra. Compara cuántas tablas aparecen.',
  configuracion: { guion: enTandas(1) },
  comparar: { rotulos: ['Seguidas', 'Una cada 2 MiB'], configuracion: { guion: enTandas(DOS_MEGAS) } },
  horizonte: 4,
  fotogramas: [0, 4],
  prediccion: {
    pregunta: '¿Cuánto ocuparán las tablas de las páginas separadas, comparadas con las de las juntas?',
    opciones: ['Lo mismo', 'Más o menos el doble', 'Más de quince veces más'],
    segun: 'las-dos-historias',
    correcta: ([juntas, separadas]) => {
      const veces = separadas.estado.tablas.length / juntas.estado.tablas.length;
      if (veces < 1.5) return 0;
      return veces < 15 ? 1 : 2;
    },
    explicacion: ([juntas, separadas]) =>
      `Las seguidas caben en una tabla del último piso, y con las de encima son ${tamano(juntas.estado.tablas.length)}. De las otras, cada una necesita una para ella sola. Son ${tamano(separadas.estado.tablas.length)} de tablas para ${tamano(separadas.estado.paginas.length)} de datos.`,
  },
};

const libre: Escena = {
  id: 'libre',
  titulo: 'Donde tú quieras',
  invitacion:
    'Pon páginas en las direcciones que quieras, quítalas y mira qué tablas aparecen y cuáles se van. Prueba a gastar muchas tablas con pocas páginas.',
  configuracion: {
    guion: [
      { tipo: 'poner', pagina: 0x401 },
      { tipo: 'poner', pagina: 0x7ffd5a3c1 },
    ],
  },
  horizonte: 40,
  fotogramas: [0, 5, 10],
};

export const escenas = [unaSolaPagina, juntasYSeparadas, libre] as const satisfies readonly Escena[];
