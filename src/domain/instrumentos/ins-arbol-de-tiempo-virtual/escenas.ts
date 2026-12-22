import type { Mesa } from '../../laboratorios/nucleo/motor.ts';
import { pesoTotal } from './maquina.ts';
import type { Accion, Configuracion, Encargo, Estado, Suceso } from './maquina.ts';
import { enMs, enTanto } from './textos.ts';

type Escena = Mesa<Configuracion, Estado, Accion, Suceso>['escenarios'][number];

const CFS = { reparto: 'cfs', latencia: 24, minima: 3, alDespertar: 'con-margen' } as const;
const EEVDF = { ...CFS, reparto: 'eevdf' } as const;
const NORMAL = 2.8;

const tarea = (nombre: string, nice: number, resto: Partial<Encargo> = {}): Encargo => ({
  nombre,
  nice,
  porcion: NORMAL,
  ...resto,
});

const deQuien = ({ tareas }: Estado, nombre: string) => tareas.find((una) => una.nombre === nombre);
const parteDe = (estado: Estado, nombre: string): number =>
  (deQuien(estado, nombre)?.corrido ?? 0) / (estado.ahora || 1);
/** Lo que le corresponde por su peso, sin los redondeos de cada rato. */
const porPeso = (estado: Estado, nombre: string): number =>
  (deQuien(estado, nombre)?.peso ?? 0) / pesoTotal(estado.tareas);
const virtualDe = (estado: Estado, nombre: string): number => deQuien(estado, nombre)?.virtual ?? 0;
/** Lo que puede adelantarse un reloj en un turno, en microsegundos: lo que dura el rato entero de CFS. */
const UN_TURNO = 24_000;
const ratosDe = ({ ratos }: Estado, nombre: string): readonly number[] =>
  ratos.filter(({ quien }) => quien === nombre).map(({ desde, hasta }) => hasta - desde);
const peorEspera = (estado: Estado, nombre: string): number =>
  Math.max(0, ...(deQuien(estado, nombre)?.esperas ?? []));

const seisIguales: Escena = {
  id: 'seis-iguales',
  titulo: 'Seis que lo quieren todo',
  invitacion:
    'Las seis pesan lo mismo. En cada paso corre la de más a la izquierda, su reloj avanza y vuelve a entrar en el árbol. Fíjate en dónde.',
  configuracion: { ...CFS, tareas: ['A', 'B', 'C', 'D', 'E', 'F'].map((nombre) => tarea(nombre, 0)) },
  horizonte: 12,
  fotogramas: [0, 1, 4],
};

const amable: Escena = {
  id: 'amable',
  titulo: 'Una se aparta un poco',
  invitacion: 'B tiene nice 5, cinco puntos más amable. Mira a qué velocidad avanza el reloj de cada una.',
  configuracion: { ...CFS, tareas: [tarea('A', 0), tarea('B', 5)] },
  horizonte: 12,
  fotogramas: [0, 1, 2, 12],
  prediccion: {
    pregunta: '¿Cuál de los dos relojes irá más adelantado cuando hayan corrido las dos varias veces?',
    opciones: ['El de A, que corre más rato', 'Irán casi iguales', 'El de B, que avanza más deprisa'],
    segun: 'esta-historia',
    hastaElHorizonte: true,
    correcta: ([{ estado }]) => {
      const ventaja = virtualDe(estado, 'A') - virtualDe(estado, 'B');
      if (Math.abs(ventaja) <= UN_TURNO) return 1;
      return ventaja > 0 ? 0 : 2;
    },
    explicacion: ([{ estado }]) =>
      `El de A marca ${enMs(virtualDe(estado, 'A'))} y el de B, ${enMs(virtualDe(estado, 'B'))}. Corre siempre el más atrasado, así que ninguno se escapa. Para que los dos relojes avancen lo mismo, A tiene que llevarse el ${enTanto(porPeso(estado, 'A'))} del procesador.`,
  },
};

const MISMA_DISTANCIA: Configuracion = { ...CFS, tareas: [tarea('A', -10), tarea('B', -7)] };
const mismaDistancia: Escena = {
  id: 'misma-distancia',
  titulo: 'Tres puntos en dos sitios de la tabla',
  invitacion: 'En los dos lados hay tres puntos de nice entre una y otra. Compara los pesos y los repartos.',
  configuracion: MISMA_DISTANCIA,
  horizonte: 12,
  fotogramas: [0, 12],
  comparar: {
    rotulos: ['Nice −10 y −7', 'Nice 10 y 13'],
    configuracion: { ...CFS, tareas: [tarea('A', 10), tarea('B', 13)] },
  },
  prediccion: {
    pregunta: '¿En cuál de los dos lados se lleva A una parte mayor?',
    opciones: [
      'En el de la izquierda, que tiene más prioridad',
      'En los dos, casi la misma',
      'En el de la derecha',
    ],
    segun: 'las-dos-historias',
    hastaElHorizonte: true,
    correcta: ([izquierda, derecha]) => {
      const diferencia = parteDe(izquierda.estado, 'A') - parteDe(derecha.estado, 'A');
      if (Math.abs(diferencia) < 0.01) return 1;
      return diferencia > 0 ? 0 : 2;
    },
    explicacion: ([izquierda, derecha]) =>
      `El ${enTanto(parteDe(izquierda.estado, 'A'))} y el ${enTanto(parteDe(derecha.estado, 'A'))}. Cada punto de nice divide el peso por 1,25 más o menos, y al repartir solo cuenta la proporción entre los pesos.`,
  },
};

const DORMILONA: Configuracion = {
  ...CFS,
  alDespertar: 'el-suyo',
  tareas: [tarea('A', 0), tarea('B', 0, { despierta: 200 })],
};
const dormilona: Escena = {
  id: 'dormilona',
  titulo: 'La que llevaba mucho rato dormida',
  invitacion:
    'B ha dormido 200 ms mientras A corría sola. A la izquierda vuelve con el reloj que tenía al dormirse. A la derecha, con el de A menos 12 ms.',
  configuracion: DORMILONA,
  horizonte: 32,
  fotogramas: [0, 5, 14],
  comparar: {
    rotulos: ['Con su reloj', 'Con un margen'],
    configuracion: { ...DORMILONA, alDespertar: 'con-margen' },
  },
  prediccion: {
    pregunta: '¿Cuánto rato seguido corre B al despertar, si vuelve con su reloj?',
    opciones: ['12 ms, una porción', 'Unos 50 ms', 'Unos 200 ms'],
    segun: 'las-dos-historias',
    hastaElHorizonte: true,
    correcta: ([suyo]) => {
      const [primero = 0] = ratosDe(suyo.estado, 'B');
      if (primero <= 30_000) return 0;
      return primero <= 100_000 ? 1 : 2;
    },
    explicacion: ([suyo, margen]) =>
      `Corre ${enMs(ratosDe(suyo.estado, 'B')[0] ?? 0)} y A no ve el procesador hasta que B la alcanza. Con el margen son ${enMs(ratosDe(margen.estado, 'B')[0] ?? 0)}. B pasa delante al despertar, y el resto de lo que durmió no lo recupera.`,
  },
};

const porcionCorta: Escena = {
  id: 'porcion-corta',
  titulo: 'Pedir poco cada vez',
  invitacion:
    'Las reglas son ahora las de EEVDF. Las tres pesan lo mismo, pero C pide 1 ms cada vez y las otras piden 3. Mira quién va por delante de la media y no puede elegirse.',
  configuracion: {
    ...EEVDF,
    tareas: [tarea('A', 0, { porcion: 3 }), tarea('B', 0, { porcion: 3 }), tarea('C', 0, { porcion: 1 })],
  },
  horizonte: 20,
  fotogramas: [0, 1, 4],
  prediccion: {
    pregunta: '¿Qué consigue C pidiendo menos cada vez?',
    opciones: [
      'Más procesador que las otras',
      'Correr más a menudo, y el mismo tiempo en total',
      'Menos procesador',
    ],
    segun: 'esta-historia',
    hastaElHorizonte: true,
    correcta: ([{ estado }]) => {
      const parte = parteDe(estado, 'C');
      if (parte > 0.4) return 0;
      return parte > 0.25 ? 1 : 2;
    },
    explicacion: ([{ estado }]) =>
      `C ha corrido ${ratosDe(estado, 'C').length} veces y A, ${ratosDe(estado, 'A').length}. De procesador lleva el ${enTanto(parteDe(estado, 'C'))}. Un plazo más próximo adelanta el turno. La cuenta de lo que se debe a cada una impide que además sume.`,
  },
};

const QUE_GIRAN: readonly Encargo[] = ['A', 'B', 'C'].map((nombre) => tarea(nombre, 0));
const conMusica = (porcion: number): Configuracion => ({
  ...EEVDF,
  tareas: [...QUE_GIRAN, tarea('M', 0, { porcion, ritmo: { corre: 0.5, duerme: 10 }, despierta: 10 })],
});
const musica: Escena = {
  id: 'musica',
  titulo: 'La que tiene prisa',
  invitacion:
    'M es un programa de música. Cada 10 ms despierta, trabaja medio milisegundo y se vuelve a dormir. A, B y C giran sin parar. A la derecha, M pide porciones de medio milisegundo.',
  configuracion: conMusica(NORMAL),
  horizonte: 60,
  fotogramas: [0, 5, 10],
  comparar: { rotulos: ['Porción normal', 'Porción corta'], configuracion: conMusica(0.5) },
  prediccion: {
    pregunta: '¿Cuánto es lo peor que espera M con cada porción?',
    opciones: [
      'Lo mismo con las dos',
      'Menos con la corta, porque su plazo vence antes',
      'Menos con la normal, porque pide más',
    ],
    segun: 'las-dos-historias',
    hastaElHorizonte: true,
    correcta: ([normal, corta]) => {
      const diferencia = peorEspera(normal.estado, 'M') - peorEspera(corta.estado, 'M');
      if (diferencia === 0) return 0;
      return diferencia > 0 ? 1 : 2;
    },
    explicacion: ([normal, corta]) =>
      `Con la porción normal ha llegado a esperar ${enMs(peorEspera(normal.estado, 'M'))}. Con la corta, ${enMs(peorEspera(corta.estado, 'M'))}. El procesador que usa es casi el mismo, el ${enTanto(parteDe(normal.estado, 'M'))} y el ${enTanto(parteDe(corta.estado, 'M'))}.`,
  },
};

const libre: Escena = {
  id: 'libre',
  titulo: 'A tu manera',
  invitacion:
    'Cambia el nice de una tarea mientras corre, o pasa de una regla a la otra. Con ocho tareas, el árbol tiene cuatro pisos como mucho.',
  configuracion: {
    ...EEVDF,
    tareas: [
      tarea('A', 0),
      tarea('B', 0),
      tarea('C', 5),
      tarea('D', 5),
      tarea('E', -5),
      tarea('F', 10),
      tarea('G', 0, { porcion: 0.5, ritmo: { corre: 0.5, duerme: 8 } }),
      tarea('H', 19),
    ],
  },
  horizonte: 100,
  fotogramas: [0, 10],
};

export const escenarios = [
  seisIguales,
  amable,
  mismaDistancia,
  dormilona,
  porcionCorta,
  musica,
  libre,
] as const;
