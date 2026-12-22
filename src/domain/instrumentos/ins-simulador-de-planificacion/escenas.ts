import type { Mesa } from '../../laboratorios/nucleo/motor.ts';
import { mayorAusencia, media, respuesta, retorno } from './maquina.ts';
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
/** Parte del procesador que se ha llevado un trabajo entre que llegó y acabó, en tanto por ciento. */
const parteDe = ({ trabajos, ahora }: Estado, nombre: string): number => {
  const trabajo = trabajos.find((candidato) => candidato.nombre === nombre);
  if (trabajo === undefined) return 0;
  return (100 * trabajo.hecho) / ((trabajo.acabo ?? ahora) - trabajo.llega || 1);
};
const corrido = ({ trabajos }: Estado): string =>
  trabajos.map(({ nombre, hecho }) => `${nombre}, ${enMs(hecho)}`).join('; ');

const UNO_LARGO: readonly Encargo[] = [
  { nombre: 'A', llega: 0, dura: 100 },
  { nombre: 'B', llega: 0, dura: 10 },
  { nombre: 'C', llega: 0, dura: 10 },
];

const convoy: Escena = {
  id: 'convoy',
  titulo: 'Uno largo y dos cortos',
  invitacion:
    'Los tres llegan a la vez y A se ha puesto el primero. Mira en qué momento acaba cada uno, y cuánto de ese tiempo estaba trabajando.',
  configuracion: { ...BASE, politica: 'fifo', encargos: UNO_LARGO },
  horizonte: 3,
  fotogramas: [0, 1, 2, 3],
  prediccion: {
    pregunta: '¿Cuánto pasa de media entre que un trabajo llega y acaba?',
    opciones: ['40 ms', '50 ms', '110 ms'],
    segun: 'esta-historia',
    correcta: ([{ estado }]) => ['40', '50', '110'].indexOf(conComa(retornoMedio(estado))),
    explicacion: ([{ estado }]) =>
      `Son ${enMs(retornoMedio(estado))}. Los 40 serían la media de lo que dura cada trabajo, y eso no cuenta la espera. B y C necesitan 10 ms y acaban después de cien.`,
  },
};

const elMejorOrden: Escena = {
  id: 'el-mejor-orden',
  titulo: 'Los mismos tres, y eliges tú',
  invitacion: 'Busca el orden que deje el retorno medio más bajo. Hay seis.',
  configuracion: { ...BASE, politica: 'a-mano', encargos: UNO_LARGO },
  horizonte: 3,
  fotogramas: [0, 3],
  prediccion: {
    pregunta: '¿Hasta cuánto se puede bajar la media sin quitarle trabajo a nadie?',
    opciones: ['Hasta 50 ms', 'Hasta 80 ms', 'No baja de 110 ms, porque el trabajo es el mismo'],
    segun: 'todas-las-historias',
    correcta: (finales) => {
      const mejor = Math.min(...finales.map(({ estado }) => retornoMedio(estado)));
      return mejor === 50 ? 0 : mejor === 80 ? 1 : 2;
    },
    explicacion: (finales) => {
      const medias = [...new Set(finales.map(({ estado }) => retornoMedio(estado)))].sort((a, b) => a - b);
      return `De los seis órdenes salen tres medias: ${medias.map(enMs).join(', ')}. La mejor deja A para el final. A pierde 20 ms, y B y C ganan cien cada uno.`;
    },
  },
};

const LLEGA_TARDE: Configuracion = {
  ...BASE,
  politica: 'sjf',
  encargos: [
    { nombre: 'A', llega: 0, dura: 100 },
    { nombre: 'B', llega: 10, dura: 10 },
    { nombre: 'C', llega: 10, dura: 10 },
  ],
};

const llegaTarde: Escena = {
  id: 'llega-tarde',
  titulo: 'Los cortos llegan un poco después',
  invitacion:
    'Ahora B y C llegan cuando A lleva 10 ms corriendo. A la izquierda no se le puede quitar el procesador; a la derecha, sí.',
  configuracion: LLEGA_TARDE,
  horizonte: 6,
  fotogramas: [0, 1, 3],
  comparar: {
    rotulos: ['Hasta que acabe', 'Quitándoselo'],
    configuracion: { ...LLEGA_TARDE, politica: 'stcf' },
  },
  prediccion: {
    pregunta: '¿Cuánto mejora el retorno medio si se le puede quitar el procesador a A?',
    opciones: ['Nada', 'Baja un poco', 'Baja a la mitad o menos'],
    segun: 'las-dos-historias',
    correcta: ([sin, con]) => {
      const queda = retornoMedio(con.estado) / retornoMedio(sin.estado);
      if (queda >= 1) return 0;
      return queda > 0.5 ? 1 : 2;
    },
    explicacion: ([sin, con]) =>
      `Pasa de ${enMs(retornoMedio(sin.estado))} a ${enMs(retornoMedio(con.estado))}. Elegir bien no sirve de nada si solo se puede elegir cuando el largo ha acabado.`,
  },
};

const TURNOS: Configuracion = {
  ...BASE,
  politica: 'turnos',
  cuanto: 1,
  encargos: [
    { nombre: 'A', llega: 0, dura: 5 },
    { nombre: 'B', llega: 0, dura: 5 },
    { nombre: 'C', llega: 0, dura: 5 },
  ],
};

const turnos: Escena = {
  id: 'turnos',
  titulo: 'Un poco a cada uno',
  invitacion:
    'Tres trabajos iguales. A la izquierda se turnan cada milisegundo; a la derecha cada uno corre de un tirón. Fíjate en las dos medidas.',
  configuracion: TURNOS,
  horizonte: 15,
  fotogramas: [0, 3, 15],
  comparar: { rotulos: ['Por turnos', 'De un tirón'], configuracion: { ...TURNOS, politica: 'fifo' } },
  prediccion: {
    pregunta: '¿Qué pasa con el retorno medio al repartir por turnos?',
    opciones: ['Mejora', 'Se queda igual', 'Empeora'],
    segun: 'las-dos-historias',
    correcta: ([porTurnos, seguidos]) =>
      1 + Math.sign(retornoMedio(porTurnos.estado) - retornoMedio(seguidos.estado)),
    explicacion: ([porTurnos, seguidos]) =>
      `El retorno medio sube de ${enMs(retornoMedio(seguidos.estado))} a ${enMs(retornoMedio(porTurnos.estado))}. La respuesta baja de ${enMs(respuestaMedia(seguidos.estado))} a ${enMs(respuestaMedia(porTurnos.estado))}. Todos empiezan antes y casi todos acaban más tarde.`,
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
    'Pasar de uno a otro cuesta aquí 1 ms. A la izquierda los turnos son de 2 ms; a la derecha, de 10.',
  configuracion: TURNOS_CORTOS,
  horizonte: 30,
  fotogramas: [0, 6, 30],
  comparar: {
    rotulos: ['Turnos de 2 ms', 'Turnos de 10 ms'],
    configuracion: { ...TURNOS_CORTOS, cuanto: 10 },
  },
  prediccion: {
    pregunta: 'Los tres necesitan 60 ms entre todos. ¿Cuándo acaba el último con turnos de 2 ms?',
    opciones: ['Hacia los 60 ms', 'Hacia los 65 ms', 'Hacia los 90 ms'],
    segun: 'las-dos-historias',
    correcta: ([cortos]) => (cortos.estado.ahora <= 62 ? 0 : cortos.estado.ahora <= 70 ? 1 : 2),
    explicacion: ([cortos, largos]) =>
      `En el ${cortos.estado.ahora}. Con turnos de 10 ms habría sido en el ${largos.estado.ahora}. Uno de cada tres milisegundos se ha ido en cambiar de trabajo.`,
  },
};

const SOLAPAR: Configuracion = {
  ...BASE,
  politica: 'stcf',
  retiene: true,
  encargos: [
    { nombre: 'A', llega: 0, dura: 50, disco: { cada: 10, tarda: 10 } },
    { nombre: 'B', llega: 0, dura: 50 },
  ],
};

const solapar: Escena = {
  id: 'solapar',
  titulo: 'Mientras el disco contesta',
  invitacion:
    'A corre 10 ms, espera otros 10 al disco y vuelve a empezar. B solo calcula. A la izquierda, A no suelta el procesador mientras espera.',
  configuracion: SOLAPAR,
  horizonte: 12,
  fotogramas: [0, 2, 10],
  comparar: { rotulos: ['Sin soltarlo', 'Soltándolo'], configuracion: { ...SOLAPAR, retiene: false } },
  prediccion: {
    pregunta: '¿Cuánto se adelanta el final si A suelta el procesador al esperar?',
    opciones: ['Nada', '40 ms', '50 ms'],
    segun: 'las-dos-historias',
    correcta: ([sin, con]) => [0, 40, 50].indexOf(sin.estado.ahora - con.estado.ahora),
    explicacion: ([sin, con]) =>
      `Los dos acaban en el ${con.estado.ahora} y no en el ${sin.estado.ahora}. B ha corrido en los huecos. Los dos han hecho el mismo trabajo, y el procesador no ha estado parado nunca.`,
  },
};

const aprende: Escena = {
  id: 'aprende',
  titulo: 'Tres colas y nadie dice cuánto dura',
  invitacion:
    'A lleva un rato corriendo cuando llega B, que es corto. El planificador no sabe cuál es cuál. Mira por qué cola va cada uno.',
  configuracion: {
    ...BASE,
    politica: 'mlfq',
    encargos: [
      { nombre: 'A', llega: 0, dura: 120 },
      { nombre: 'B', llega: 60, dura: 20 },
    ],
  },
  horizonte: 20,
  fotogramas: [0, 2, 6, 8],
  prediccion: {
    pregunta: 'B necesita 20 ms. ¿Cuánto tarda en acabar desde que llega?',
    opciones: ['20 ms', 'Unos 40 ms, porque se turna con A', '80 ms, porque A estaba antes'],
    segun: 'esta-historia',
    correcta: ([{ estado }]) => {
      const tarda = retorno(estado.trabajos[1] ?? { llega: 0, acabo: 0 }) ?? 0;
      return tarda <= 20 ? 0 : tarda <= 50 ? 1 : 2;
    },
    explicacion: () =>
      'Tarda 20 ms, como si no hubiera nadie más. A ya había demostrado que era largo y estaba abajo. B ha acabado antes de bajar del todo.',
  },
};

const HABLADORES: readonly Encargo[] = ['B', 'C'].map((nombre) => ({
  nombre,
  llega: 40,
  dura: 60,
  disco: { cada: 5, tarda: 5 },
}));

const HAMBRE: Configuracion = {
  ...BASE,
  politica: 'mlfq',
  cupo: 10,
  olvida: true,
  encargos: [{ nombre: 'A', llega: 0, dura: 100 }, ...HABLADORES],
};

const hambre: Escena = {
  id: 'hambre',
  titulo: 'El de abajo no come',
  invitacion:
    'A es largo. B y C corren 5 ms, esperan 5 y vuelven. A la derecha, cada 30 ms suben todos a la cola de arriba.',
  configuracion: HAMBRE,
  horizonte: 60,
  fotogramas: [0, 4, 16],
  comparar: {
    rotulos: ['Sin impulso', 'Con un impulso cada 30 ms'],
    configuracion: { ...HAMBRE, impulso: 30 },
  },
  prediccion: {
    pregunta: 'Sin el impulso, ¿cuánto rato seguido se queda A sin correr?',
    opciones: ['5 ms, lo que corre uno de ellos', 'Unos 30 ms', 'Todo lo que duren B y C'],
    segun: 'las-dos-historias',
    correcta: ([sin]) => {
      const ausencia = ausenciaDe(sin.estado, 'A');
      if (ausencia <= 10) return 0;
      return ausencia <= 40 ? 1 : 2;
    },
    explicacion: ([sin, con]) =>
      `Son ${enMs(ausenciaDe(sin.estado, 'A'))}. Cuando B espera corre C, y al revés, y en la cola de arriba siempre hay alguien. Con el impulso, lo más que espera A son ${enMs(ausenciaDe(con.estado, 'A'))}.`,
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
    pregunta: 'Hacen el mismo trabajo. ¿Qué parte del procesador se lleva B mientras está?',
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
  { nombre: 'A', llega: 0, dura: 1000, billetes: 100 },
  { nombre: 'B', llega: 0, dura: 1000, billetes: 50 },
  { nombre: 'C', llega: 0, dura: 1000, billetes: 250 },
];

const BILLETES: Configuracion = { ...BASE, politica: 'loteria', encargos: CON_BILLETES };

const billetes: Escena = {
  id: 'billetes',
  titulo: 'Repartir según los billetes',
  invitacion:
    'A tiene 100 billetes, B tiene 50 y C, 250. A la izquierda se sortea cada turno; a la derecha corre siempre el del recuento más bajo.',
  configuracion: BILLETES,
  horizonte: 8,
  fotogramas: [0, 4, 8],
  comparar: { rotulos: ['Por sorteo', 'Por pasos'], configuracion: { ...BILLETES, politica: 'pasos' } },
  prediccion: {
    pregunta: 'En ocho turnos justos les tocarían dos a A, uno a B y cinco a C. ¿Quién lo clava?',
    opciones: ['Los dos', 'Solo el sorteo', 'Solo el recuento', 'Ninguno'],
    segun: 'las-dos-historias',
    hastaElHorizonte: true,
    correcta: ([sorteo, recuento]) => {
      const justo = ({ trabajos }: Estado): boolean =>
        trabajos.map(({ hecho }) => hecho).join() === '20,10,50';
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
