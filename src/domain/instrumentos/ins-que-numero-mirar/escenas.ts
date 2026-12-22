import type { Escenario } from '#dominio/laboratorios/nucleo/motor.ts';
import { cuentaDelGrupo, cuentasDe, ocupada } from './cuentas.ts';
import type { Accion, Configuracion, Estado } from './motor.ts';

type Escena = Escenario<Configuracion, Estado, Accion>;

const veces = (cuantas: number, accion: Accion): readonly Accion[] =>
  Array.from({ length: cuantas }, () => accion);

const base: Configuracion = {
  total: 1024,
  sistema: 224,
  maximo: null,
  trozos: 10,
  propia: 4,
  copias: 4,
  cache: 100,
  guion: [],
};

const cerrarUnaAUna: Escena = {
  id: 'cerrar-una-a-una',
  titulo: 'Cerrar las copias una a una',
  invitacion:
    'Cuatro copias comparten una tabla de 100 MiB y tienen 4 MiB cada una para ellas solas. Ciérralas y compara lo que queda disponible con lo que decían sus tres cuentas.',
  configuracion: {
    ...base,
    guion: [4, 3, 2, 1].map((proceso) => ({ tipo: 'cerrar', proceso })),
  },
  horizonte: 4,
  fotogramas: [0, 1, 4],
  prediccion: {
    pregunta: '¿Qué cierre deja más memoria disponible?',
    opciones: ['El primero', 'El último', 'Los cuatro lo mismo'],
    segun: 'esta-historia',
    correcta: ([{ estado }]) => (estado.procesos.length === 0 && estado.partes > 0 ? 1 : 2),
    explicacion: ([{ estado }]) =>
      `Los tres primeros dejan ${estado.propia} MiB cada uno, lo que era solo de esa copia. El último deja ${estado.propia + estado.partes * 10}, porque ya nadie más ve la tabla. La memoria única lo decía cada vez, justo antes de cerrar.`,
  },
};

const escribirLoCompartido: Escena = {
  id: 'escribir-lo-compartido',
  titulo: 'Escribir en lo que se comparte',
  invitacion:
    'Las copias 2 y 3 escriben en los tres primeros trozos de la tabla. Mira la memoria residente de cada una y, al lado, lo que gastan entre las cuatro.',
  configuracion: {
    ...base,
    guion: [2, 3].flatMap((proceso) =>
      [0, 1, 2].map((trozo): Accion => ({ tipo: 'escribir', proceso, trozo })),
    ),
  },
  horizonte: 6,
  fotogramas: [0, 3, 6],
  prediccion: {
    pregunta:
      '¿Cuánto gastan entre las cuatro, que empezaron en 116 MiB, cuando dos han escrito en los mismos 30?',
    opciones: [
      '116, porque cada una sigue viendo 104',
      '146, porque hay 30 MiB cambiados',
      '176, porque cada una de las dos se ha llevado su copia',
    ],
    segun: 'esta-historia',
    correcta: ([{ estado }]) => {
      const gastan = ocupada(estado);
      if (gastan === 116) return 0;
      return gastan === 146 ? 1 : 2;
    },
    explicacion: ([{ estado }]) =>
      `Gastan ${ocupada(estado)}. Los trozos de antes siguen ahí, porque las copias 1 y 4 los ven, y hay otros tres para la 2 y otros tres para la 3. La residente no se ha enterado y sigue en ${cuentasDe(estado, 2)?.residente ?? 0}.`,
  },
};

const cuantasCaben: Escena = {
  id: 'cuantas-caben',
  titulo: 'Cuántas copias caben',
  invitacion:
    'El grupo tiene un máximo de 256 MiB. Cada copia comparte la tabla de 100 y necesita 12 más para ella sola. Ábrelas hasta que no quepa otra.',
  configuracion: {
    ...base,
    maximo: 256,
    propia: 12,
    copias: 1,
    cache: 0,
    guion: veces(13, { tipo: 'abrir' }),
  },
  horizonte: 13,
  fotogramas: [0, 1, 12, 13],
  prediccion: {
    pregunta: '¿Cuántas copias acaban abiertas?',
    opciones: ['2, porque cada una tiene 112 MiB residentes', '13', '21, porque cada una necesita 12'],
    segun: 'esta-historia',
    correcta: ([{ estado }]) => {
      const abiertas = estado.procesos.length;
      if (abiertas <= 2) return 0;
      return abiertas < 21 ? 1 : 2;
    },
    explicacion: ([{ estado }]) =>
      `Caben ${estado.procesos.length}. La tabla se paga una vez y quedan 156 MiB, que dan para 13 veces 12. Gastan ${ocupada(estado)}, y la siguiente no arranca.`,
  },
};

const elGrupoEstaLleno: Escena = {
  id: 'el-grupo-esta-lleno',
  titulo: 'Un grupo lleno de archivos',
  invitacion:
    'Dos copias leen archivos hasta que el grupo llega a su máximo de 256 MiB. Después se abre una tercera. Mira de dónde sale el sitio.',
  configuracion: {
    ...base,
    maximo: 256,
    copias: 2,
    cache: 0,
    guion: [{ tipo: 'leer', mib: 100 }, { tipo: 'leer', mib: 200 }, { tipo: 'abrir' }],
  },
  horizonte: 3,
  fotogramas: [0, 1, 2, 3],
  prediccion: {
    pregunta: '¿Qué pasa al abrir la tercera copia, si el grupo está ya en su máximo?',
    opciones: [
      'Arranca, y el sistema olvida unos cuantos archivos',
      'No arranca, porque ya no queda memoria',
      'Arranca, y el grupo pasa de su máximo',
    ],
    segun: 'esta-historia',
    correcta: ([{ estado }]) => {
      if (estado.procesos.length < 3) return 1;
      return cuentaDelGrupo(estado) > (estado.maximo ?? Infinity) ? 2 : 0;
    },
    explicacion: ([{ estado }]) =>
      `Arranca. La cuenta del grupo sigue en ${cuentaDelGrupo(estado)} MiB y los archivos han bajado a ${estado.cache}. Que un grupo esté en su máximo no quiere decir que sus programas no quepan. Hay que mirar de qué está lleno.`,
  },
};

const libre: Escena = {
  id: 'libre',
  titulo: 'Libre',
  invitacion:
    'Abre y cierra copias, haz que escriban en la tabla, lee archivos y pon un máximo al grupo. Las cuatro preguntas se contestan solas a cada paso.',
  configuracion: { ...base, copias: 1, cache: 0, guion: veces(3, { tipo: 'abrir' }) },
  horizonte: 3,
  fotogramas: [0, 3],
};

export const escenarios: readonly [Escena, ...Escena[]] = [
  cerrarUnaAUna,
  escribirLoCompartido,
  cuantasCaben,
  elGrupoEstaLleno,
  libre,
];
