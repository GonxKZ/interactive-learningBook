import type { Mesa } from '../../laboratorios/nucleo/motor.ts';
import { COLA_ALTA, mayorAusencia, media, respuesta, retorno } from './maquina.ts';
import type { Accion, Configuracion, Encargo, Estado, Suceso } from './maquina.ts';
import { conComa, enMs } from './textos.ts';

type Escena = Mesa<Configuracion, Estado, Accion, Suceso>['escenarios'][number];

const BASE = {
  cuanto: 10,
  cambio: 0,
  retiene: false,
  cupo: 10,
  olvida: false,
  impulso: null,
  semilla: 7,
} as const satisfies Partial<Configuracion>;

const retornoMedio = (estado: Estado): number => media(estado, retorno)?.valor ?? 0;
const respuestaMedia = (estado: Estado): number => media(estado, respuesta)?.valor ?? 0;
const ausenciaDe = (estado: Estado, nombre: string): number => {
  const trabajo = estado.trabajos.find((candidato) => candidato.nombre === nombre);
  return trabajo === undefined ? 0 : mayorAusencia(estado, trabajo);
};
const colaDe = ({ trabajos }: Estado, nombre: string): number =>
  trabajos.find((candidato) => candidato.nombre === nombre)?.nivel ?? COLA_ALTA;
/** Lo que un trabajo necesitaba todavía en un momento dado. */
const leFaltaba = ({ trabajos, tramos }: Estado, nombre: string, cuando: number): number =>
  tramos
    .filter(({ clase, quien, desde }) => clase === 'corre' && quien === nombre && desde < cuando)
    .reduce(
      (falta, { desde, hasta }) => falta - (Math.min(hasta, cuando) - desde),
      trabajos.find((candidato) => candidato.nombre === nombre)?.dura ?? 0,
    );
/** Parte del procesador que se ha llevado un trabajo entre que llegó y acabó, en tanto por ciento. */
const parteDe = ({ trabajos, ahora }: Estado, nombre: string): number => {
  const trabajo = trabajos.find((candidato) => candidato.nombre === nombre);
  if (trabajo === undefined) return 0;
  return (100 * trabajo.hecho) / ((trabajo.acabo ?? ahora) - trabajo.llega || 1);
};
const corrido = ({ trabajos }: Estado): string =>
  trabajos.map(({ nombre, hecho }) => `${nombre}, ${enMs(hecho)}`).join('; ');

/** Pasar una foto a otro formato, revisar la ortografía de una página y pintar una letra. */
const FOTO_PAGINA_LETRA: readonly Encargo[] = [
  { nombre: 'A', llega: 0, dura: 60 },
  { nombre: 'B', llega: 0, dura: 30 },
  { nombre: 'C', llega: 0, dura: 6 },
];

const convoy: Escena = {
  id: 'convoy',
  titulo: 'Una foto, una página y una letra',
  invitacion:
    'Los tres han llegado a la vez y se atienden en el orden de la lista. Mira en qué momento acaba cada uno, y cuánto de ese tiempo estaba trabajando.',
  configuracion: { ...BASE, politica: 'fifo', encargos: FOTO_PAGINA_LETRA },
  horizonte: 3,
  fotogramas: [0, 1, 2, 3],
  prediccion: {
    pregunta: '¿Cuánto pasa de media entre que un trabajo llega y acaba?',
    opciones: ['32 ms', '46 ms', '82 ms'],
    segun: 'esta-historia',
    correcta: ([{ estado }]) => ['32', '46', '82'].indexOf(conComa(retornoMedio(estado))),
    explicacion: ([{ estado }]) =>
      `Son ${enMs(retornoMedio(estado))}. Los 32 serían la media de lo que dura cada trabajo, y ahí falta la espera. A la letra le bastan 6 ms y aparece en el ${estado.ahora}.`,
  },
};

const elMejorOrden: Escena = {
  id: 'el-mejor-orden',
  titulo: 'Los mismos tres, y eliges tú',
  invitacion: 'Busca el orden que deje el retorno medio más bajo. Hay seis.',
  configuracion: { ...BASE, politica: 'a-mano', encargos: FOTO_PAGINA_LETRA },
  horizonte: 3,
  fotogramas: [0, 3],
  prediccion: {
    pregunta: '¿Hasta cuánto se puede bajar la media sin quitarle trabajo a nadie?',
    opciones: ['Hasta 46 ms', 'Hasta 64 ms', 'No baja de 82 ms, porque el trabajo es el mismo'],
    segun: 'todas-las-historias',
    correcta: (finales) => {
      const mejor = Math.min(...finales.map(({ estado }) => retornoMedio(estado)));
      if (mejor <= 46) return 0;
      return mejor <= 64 ? 1 : 2;
    },
    explicacion: (finales) => {
      const medias = [...new Set(finales.map(({ estado }) => retornoMedio(estado)))].sort((a, b) => a - b);
      return `Las medias posibles son ${medias.map(enMs).join(', ')}. La más baja sale con la letra delante y la foto al final. Comparado con el orden de la lista, la foto se retrasa 36 ms, la página gana 54 y la letra, 90.`;
    },
  },
};

const LLEGAN_SUELTOS: Configuracion = {
  ...BASE,
  politica: 'sjf',
  encargos: [
    { nombre: 'A', llega: 0, dura: 60 },
    { nombre: 'B', llega: 45, dura: 30 },
    { nombre: 'C', llega: 20, dura: 6 },
  ],
};

const llegaTarde: Escena = {
  id: 'llega-tarde',
  titulo: 'Cada uno llega cuando le parece',
  invitacion:
    'A, de 60 ms, está solo hasta que llegan C, de 6, en el 20, y B, de 30, en el 45. A la izquierda nadie le puede quitar el procesador; a la derecha, sí.',
  configuracion: LLEGAN_SUELTOS,
  horizonte: 6,
  fotogramas: [0, 1, 3],
  comparar: {
    rotulos: ['Hasta que acabe', 'Quitándoselo'],
    configuracion: { ...LLEGAN_SUELTOS, politica: 'stcf' },
  },
  prediccion: {
    pregunta: '¿Qué pasa a la derecha cuando llega B?',
    opciones: [
      'A pierde el procesador, porque B es más corto',
      'A sigue, porque ya le queda menos que a B',
      'A sigue, porque llegó antes',
    ],
    segun: 'las-dos-historias',
    correcta: ([, con]) => {
      const de = (nombre: string) => con.estado.trabajos.find((trabajo) => trabajo.nombre === nombre);
      const [largo, corto] = [de('A'), de('B')];
      if (largo === undefined || corto === undefined) return 0;
      if ((corto.empezo ?? 0) < (largo.acabo ?? Infinity)) return 0;
      return leFaltaba(con.estado, 'A', corto.llega) <= corto.dura ? 1 : 2;
    },
    explicacion: ([sin, con]) =>
      `Cuando llega B, A solo necesita ya ${enMs(leFaltaba(con.estado, 'A', 45))} y sigue. C sí se lo había quitado, en el 20. Con ese único cambio, el retorno medio pasa de ${enMs(retornoMedio(sin.estado))} a ${enMs(retornoMedio(con.estado))}.`,
  },
};

const TURNOS: Configuracion = {
  ...BASE,
  politica: 'turnos',
  cuanto: 6,
  encargos: FOTO_PAGINA_LETRA,
};

const turnos: Escena = {
  id: 'turnos',
  titulo: 'Uno que no sabe nada contra uno que lo sabe todo',
  invitacion:
    'Otra vez la foto, la página y la letra. A la izquierda se turnan cada 6 ms. A la derecha se sabe cuánto dura cada una, y va delante la más corta.',
  configuracion: TURNOS,
  horizonte: 16,
  fotogramas: [0, 3, 16],
  comparar: {
    rotulos: ['Por turnos', 'La más corta primero'],
    configuracion: { ...TURNOS, politica: 'sjf' },
  },
  prediccion: {
    pregunta: '¿En qué medida gana el que se turna, que no sabe cuánto dura nadie?',
    opciones: ['En ninguna', 'Solo en el retorno', 'Solo en la respuesta', 'En las dos'],
    segun: 'las-dos-historias',
    correcta: ([porTurnos, sabiendo]) =>
      (retornoMedio(porTurnos.estado) < retornoMedio(sabiendo.estado) ? 1 : 0) +
      (respuestaMedia(porTurnos.estado) < respuestaMedia(sabiendo.estado) ? 2 : 0),
    explicacion: ([porTurnos, sabiendo]) =>
      `La respuesta media es de ${enMs(respuestaMedia(porTurnos.estado))} contra ${enMs(respuestaMedia(sabiendo.estado))}, porque la foto no espera a las otras dos para empezar. El retorno medio es peor, ${enMs(retornoMedio(porTurnos.estado))} contra ${enMs(retornoMedio(sabiendo.estado))}.`,
  },
};

const TRES_DE_VEINTE: readonly Encargo[] = ['A', 'B', 'C'].map((nombre) => ({ nombre, llega: 0, dura: 20 }));

const TURNOS_CORTOS: Configuracion = {
  ...BASE,
  politica: 'turnos',
  cuanto: 2,
  cambio: 1,
  encargos: TRES_DE_VEINTE,
};

const turnosCortos: Escena = {
  id: 'turnos-cortos',
  titulo: 'Cuando cambiar cuesta',
  invitacion:
    'Pasar de uno a otro cuesta aquí 1 ms. A la izquierda los turnos son de 2 ms; a la derecha, de 12.',
  configuracion: TURNOS_CORTOS,
  horizonte: 30,
  fotogramas: [0, 6, 30],
  comparar: {
    rotulos: ['Turnos de 2 ms', 'Turnos de 12 ms'],
    configuracion: { ...TURNOS_CORTOS, cuanto: 12 },
  },
  prediccion: {
    pregunta: '¿Cuándo acaba el último con turnos de 2 ms, si entre los tres necesitan 60?',
    opciones: ['Hacia los 60 ms', 'Hacia los 65 ms', 'Hacia los 90 ms'],
    segun: 'las-dos-historias',
    correcta: ([cortos]) => (cortos.estado.ahora <= 62 ? 0 : cortos.estado.ahora <= 70 ? 1 : 2),
    explicacion: ([cortos, largos]) =>
      `En el ${cortos.estado.ahora}. Con turnos de 12 ms habría sido en el ${largos.estado.ahora}. Uno de cada tres milisegundos se ha ido en cambiar de trabajo.`,
  },
};

const SOLAPAR: Configuracion = {
  ...BASE,
  politica: 'stcf',
  retiene: true,
  encargos: [
    { nombre: 'A', llega: 0, dura: 24, disco: { cada: 6, tarda: 14 } },
    { nombre: 'B', llega: 0, dura: 40 },
  ],
};

const solapar: Escena = {
  id: 'solapar',
  titulo: 'Mientras el disco contesta',
  invitacion:
    'A es la copia de seguridad. Comprime durante 6 ms, espera 14 al disco y sigue con el trozo siguiente, hasta cuatro. B solo calcula. A la izquierda, A no suelta el procesador mientras espera.',
  configuracion: SOLAPAR,
  horizonte: 12,
  fotogramas: [0, 2, 5],
  comparar: { rotulos: ['Sin soltarlo', 'Soltándolo'], configuracion: { ...SOLAPAR, retiene: false } },
  prediccion: {
    pregunta: '¿Cuánto se adelanta el final si A suelta el procesador al esperar?',
    opciones: ['Nada', '14 ms, lo que dura una espera', '40 ms, lo que dura B'],
    segun: 'las-dos-historias',
    correcta: ([sin, con]) => [0, 14, 40].indexOf(sin.estado.ahora - con.estado.ahora),
    explicacion: ([sin, con]) =>
      `Todo acaba en el ${con.estado.ahora} y no en el ${sin.estado.ahora}. Las tres esperas de A suman 42 ms, y B ha cabido entero dentro de ellas.`,
  },
};

const aprende: Escena = {
  id: 'aprende',
  titulo: 'Tres trabajos y nadie dice cuánto duran',
  invitacion:
    'En cada cola se pueden gastar 10 ms. A lleva un rato corriendo cuando llega B, que necesita 8 ms, y más tarde C, que necesita 18. Mira por qué colas pasa cada uno.',
  configuracion: {
    ...BASE,
    politica: 'mlfq',
    encargos: [
      { nombre: 'A', llega: 0, dura: 110 },
      { nombre: 'B', llega: 44, dura: 8 },
      { nombre: 'C', llega: 70, dura: 18 },
    ],
  },
  horizonte: 20,
  fotogramas: [0, 2, 6, 11],
  prediccion: {
    pregunta: '¿En qué cola estará C cuando acabe?',
    opciones: ['En la de arriba', 'En la de en medio', 'En la de abajo, con A'],
    segun: 'esta-historia',
    correcta: ([{ estado }]) => COLA_ALTA - colaDe(estado, 'C'),
    explicacion: ([{ estado }]) =>
      `En la de en medio, en el ${estado.trabajos.find(({ nombre }) => nombre === 'C')?.acabo ?? 0}. Ha gastado arriba los 10 ms y ha bajado con 8 por hacer. B se fue sin bajar, y A sigue en la última. Cada uno se ha quedado a la altura de lo que ha corrido.`,
  },
};

/** Una compilación, que lanza un proceso por cada archivo. */
const COMPILACION: readonly Encargo[] = ['B', 'C', 'D', 'E', 'F'].map((nombre, lugar) => ({
  nombre,
  llega: 30 + 10 * lugar,
  dura: 10,
}));

const HAMBRE: Configuracion = {
  ...BASE,
  politica: 'mlfq',
  encargos: [{ nombre: 'A', llega: 0, dura: 90 }, ...COMPILACION],
};

const hambre: Escena = {
  id: 'hambre',
  titulo: 'Un proceso detrás de otro',
  invitacion:
    'A está ya en la cola de abajo cuando empieza una compilación. Lanza un proceso por archivo, de B a F. Cada uno necesita 10 ms y llega 10 ms después del anterior. A la derecha, cada 25 ms suben todos a la cola de arriba.',
  configuracion: HAMBRE,
  horizonte: 30,
  fotogramas: [0, 3, 8],
  comparar: {
    rotulos: ['Sin impulso', 'Con un impulso cada 25 ms'],
    configuracion: { ...HAMBRE, impulso: 25 },
  },
  prediccion: {
    pregunta: '¿Cuánto rato seguido se queda A sin correr si no hay impulso?',
    opciones: ['10 ms, lo que dura uno de ellos', 'Unos 20 ms', '50 ms, hasta que acaba el último'],
    segun: 'las-dos-historias',
    correcta: ([sin]) => {
      const ausencia = ausenciaDe(sin.estado, 'A');
      if (ausencia <= 10) return 0;
      return ausencia <= 40 ? 1 : 2;
    },
    explicacion: ([sin, con]) =>
      `Son ${enMs(ausenciaDe(sin.estado, 'A'))}. Cuando termina uno ya ha llegado el siguiente, y al ser nuevo entra arriba. Con cien archivos habría sido un segundo. Con el impulso, lo más que espera A son ${enMs(ausenciaDe(con.estado, 'A'))}.`,
  },
};

const TRAMPOSO: Configuracion = {
  ...BASE,
  politica: 'mlfq',
  olvida: true,
  encargos: [
    { nombre: 'A', llega: 0, dura: 90 },
    { nombre: 'B', llega: 0, dura: 90, disco: { cada: 9, tarda: 1 } },
  ],
};

const tramposo: Escena = {
  id: 'tramposo',
  titulo: 'Soltar el procesador un instante antes',
  invitacion:
    'El cupo es de 10 ms. B corre 9 y le pide al disco un dato que no necesita. A la izquierda, soltar el procesador perdona lo gastado; a la derecha, no.',
  configuracion: TRAMPOSO,
  horizonte: 60,
  fotogramas: [0, 4, 12],
  comparar: {
    rotulos: ['Perdona lo gastado', 'Lo cuenta todo'],
    configuracion: { ...TRAMPOSO, olvida: false },
  },
  prediccion: {
    pregunta: '¿Qué parte del procesador se lleva B mientras está, si los dos hacen el mismo trabajo?',
    opciones: ['La mitad', 'Unas tres cuartas partes', 'Más del 80 %'],
    segun: 'las-dos-historias',
    correcta: ([perdona]) => {
      const parte = parteDe(perdona.estado, 'B');
      if (parte < 60) return 0;
      return parte < 80 ? 1 : 2;
    },
    explicacion: ([perdona, cuenta]) =>
      `El ${conComa(parteDe(perdona.estado, 'B'))} %. Nunca agota el cupo y nunca baja. Contando lo que ha corrido en total en cada cola se queda en el ${conComa(parteDe(cuenta.estado, 'B'))} %.`,
  },
};

const CON_BILLETES: readonly Encargo[] = [
  { nombre: 'A', llega: 0, dura: 1000, billetes: 50 },
  { nombre: 'B', llega: 0, dura: 1000, billetes: 30 },
  { nombre: 'C', llega: 0, dura: 1000, billetes: 20 },
];

const BILLETES: Configuracion = { ...BASE, politica: 'loteria', encargos: CON_BILLETES };

const billetes: Escena = {
  id: 'billetes',
  titulo: 'Repartir según los billetes',
  invitacion:
    'A tiene 50 billetes, B tiene 30 y C, 20. A la izquierda se sortea cada turno; a la derecha corre siempre el del recuento más bajo.',
  configuracion: BILLETES,
  horizonte: 10,
  fotogramas: [0, 5, 10],
  comparar: { rotulos: ['Por sorteo', 'Por pasos'], configuracion: { ...BILLETES, politica: 'pasos' } },
  prediccion: {
    pregunta: '¿Cuál de los dos da en diez turnos cinco para A, tres para B y dos para C?',
    opciones: ['Los dos', 'Solo el sorteo', 'Solo el recuento', 'Ninguno'],
    segun: 'las-dos-historias',
    hastaElHorizonte: true,
    correcta: ([sorteo, recuento]) => {
      const justo = ({ trabajos }: Estado): boolean =>
        trabajos.map(({ hecho }) => hecho).join() === '50,30,20';
      if (justo(sorteo.estado)) return justo(recuento.estado) ? 0 : 1;
      return justo(recuento.estado) ? 2 : 3;
    },
    explicacion: ([sorteo, recuento]) =>
      `Con el sorteo han corrido ${corrido(sorteo.estado)}. Con el recuento, ${corrido(recuento.estado)}. El sorteo se acerca a la proporción cuando hay muchos turnos. El recuento la cumple al cerrar cada vuelta.`,
  },
};

const libre: Escena = {
  id: 'libre',
  titulo: 'A tu manera',
  invitacion:
    'Cambia la política, los trabajos, el turno y lo que cuesta cambiar. Intenta que dos medidas mejoren a la vez.',
  configuracion: {
    ...BASE,
    politica: 'mlfq',
    cambio: 1,
    impulso: 100,
    encargos: [
      { nombre: 'A', llega: 0, dura: 80 },
      { nombre: 'B', llega: 20, dura: 15 },
      { nombre: 'C', llega: 30, dura: 40, disco: { cada: 4, tarda: 12 } },
    ],
  },
  horizonte: 120,
  fotogramas: [0, 8],
};

export const escenarios = [
  convoy,
  elMejorOrden,
  llegaTarde,
  turnos,
  turnosCortos,
  solapar,
  aprende,
  hambre,
  tramposo,
  billetes,
  libre,
] as const;
