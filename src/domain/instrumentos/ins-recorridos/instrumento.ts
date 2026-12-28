import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';
import { NOMBRES, PAGINAS, WIKI } from './wiki.ts';
import type { Pagina } from './wiki.ts';

const LA_DEL_CAPITULO: Configuracion = { enlaces: WIKI, empieza: 'inicio' };

const enLista = new Intl.ListFormat('es');

const CANDIDATAS: readonly [Pagina, Pagina, Pagina, Pagina] = ['inicio', 'molino', 'taza', 'hoja'];

/** La que tiene la hora de salida más baja. */
const primeraEnCerrarse = ({ salida }: Estado): Pagina =>
  PAGINAS.reduce((una, otra) => ((salida[otra] ?? Infinity) < (salida[una] ?? Infinity) ? otra : una));

/** Los enlaces por los que se fue bajando hasta que se cerró la primera página. */
const elCaminoHasta = ({ entrada }: Estado, ultima: Pagina): readonly Pagina[] =>
  PAGINAS.filter((pagina) => (entrada[pagina] ?? Infinity) <= (entrada[ultima] ?? 0)).toSorted(
    (una, otra) => (entrada[una] ?? 0) - (entrada[otra] ?? 0),
  );

export const mesaDelRecorrido: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-recorridos',
    titulo: 'Hasta el fondo, y luego atrás',
    resumen:
      'Las ocho páginas del capítulo recorridas en profundidad, con las horas en que se abre y se cierra cada una y la clase de cada enlace.',
    representa: [
      'De la última página abierta se mira el siguiente enlace, y cuando no le quedan se cierra y se vuelve a la anterior.',
      'El reloj avanza al abrir y al cerrar, como en el programa del capítulo, y con esas horas se sabe de qué clase es cada enlace.',
      'Se puede elegir qué enlace se mira antes. Cambian las horas y las clases, y las rayas siguen sin cruzarse.',
    ],
    omite: [
      'Son ocho páginas. En un grafo grande importa además en qué líneas de la memoria están, y aquí no se cuentan.',
      'El programa guarda en la pila por qué enlace iba cada página. En el dibujo son los que ya tienen puesta la clase.',
    ],
    fuentes: [{ recurso: 'dpv-2006-ch03', lugar: 'pp. 98 a 100' }],
  },
  motor,
  escenarios: [
    {
      id: 'las-ocho-paginas',
      titulo: 'Las ocho páginas, empezando por inicio',
      invitacion:
        'Sigue siempre el primer enlace que quede por mirar. En las rayas se ve cuánto tiempo pasa abierta cada página.',
      configuracion: LA_DEL_CAPITULO,
      // Dieciséis horas y los cinco enlaces que no llevan a nada nuevo.
      horizonte: 21,
      fotogramas: [0, 5, 21],
      prediccion: {
        pregunta: '¿Qué página se cierra antes que ninguna?',
        opciones: [
          `La de ${NOMBRES[CANDIDATAS[0]]}, que se abre la primera`,
          `La de ${NOMBRES[CANDIDATAS[1]]}`,
          `La de ${NOMBRES[CANDIDATAS[2]]}, que no tiene enlaces`,
          `La de ${NOMBRES[CANDIDATAS[3]]}`,
        ],
        segun: 'esta-historia',
        correcta: ([{ estado }]) => CANDIDATAS.indexOf(primeraEnCerrarse(estado)),
        explicacion: ([{ estado }]) => {
          const primera = primeraEnCerrarse(estado);
          const camino = elCaminoHasta(estado, primera).map((pagina) => NOMBRES[pagina]);
          return `Se abren ${enLista.format(camino)} sin cerrar ninguna. El único enlace de ${NOMBRES[primera]} lleva a una página que sigue abierta, así que ahí no hay nada nuevo y se cierra en la hora ${estado.salida[primera] ?? 0}.`;
        },
      },
    },
    {
      id: 'libre',
      titulo: 'Recórrelas en el orden que quieras',
      invitacion:
        'En cada página puedes elegir qué enlace se mira antes. También se puede empezar por otra página.',
      configuracion: LA_DEL_CAPITULO,
      horizonte: 24,
      fotogramas: [0, 21],
    },
  ],
};

export default registrar(mesaDelRecorrido);
