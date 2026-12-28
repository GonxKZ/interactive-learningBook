/**
 * Cuatro horas de dos relojes, de diez en diez minutos. El lector tuerce cada uno, decide cada cuánto preguntan la hora y mira
 * cuánto se separan entre pregunta y pregunta.
 */
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Escenario, Mesa, Motor, PiezaViva, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import {
  CADA,
  DERIVAS,
  ENTRE_MENSAJES,
  loMas,
  MINUTOS_POR_PASO,
  PASOS,
  PREGUNTAS,
  QUIENES,
  seAparta,
  seSeparan,
  toca,
  trazo,
} from './relojes.ts';
import type { Cada, Quien, Relojes } from './relojes.ts';

export type Configuracion = Relojes;
export interface Estado extends Relojes {
  readonly pasos: number;
}

export type Accion =
  | { readonly tipo: 'sigue' }
  /** Más deprisa o más despacio. */
  | { readonly tipo: 'tuerce'; readonly quien: Quien; readonly hacia: 1 | -1 }
  | { readonly tipo: 'cada'; readonly cada: Cada };
export type Suceso =
  | { readonly tipo: 'pasa'; readonly queda: Estado }
  | { readonly tipo: 'cambia'; readonly queda: Estado }
  | { readonly tipo: 'nada' };

/* — Cómo se dice cada cosa —————————————————————————————————————————————————————— */

export const NOMBRE: Readonly<Record<Quien, string>> = { ana: 'Ana', bea: 'Bea' };
/** Con un decimal hasta los veinte, y así la resta con los diez milisegundos sale con lo que se ve. */
const conComa = (n: number): string =>
  String(Math.abs(n) < 19.95 ? Math.round(n * 10) / 10 : Math.round(n)).replace('.', ',');
export const enMs = (n: number): string => `${conComa(n)}\u00A0ms`;
/** «+180 ms cada hora». */
export const cadaHora = (deriva: number): string =>
  deriva === 0 ? 'va justo' : `${deriva > 0 ? '+' : '−'}${enMs(Math.abs(seAparta(deriva, 60)))} cada hora`;
/** «gana 180 ms cada hora». */
const loQueHace = (deriva: number): string =>
  deriva === 0
    ? 'va justo'
    : `${deriva > 0 ? 'gana' : 'pierde'} ${enMs(Math.abs(seAparta(deriva, 60)))} cada hora`;
const DE_CADA: Readonly<Record<Cada, string>> = {
  0: 'nunca',
  10: 'cada diez minutos',
  60: 'cada hora',
  120: 'cada dos horas',
};
/** «las 0:50», «la 1:20». */
export const laHora = (pasos: number): string => {
  const minutos = pasos * MINUTOS_POR_PASO;
  const horas = Math.floor(minutos / 60);
  return `${horas === 1 ? 'la' : 'las'} ${horas}:${String(minutos % 60).padStart(2, '0')}`;
};
/** «adelanta 180 ms». */
export const loQueMarca = (desfase: number): string =>
  Math.abs(desfase) < 0.05 ? 'en hora' : `${desfase > 0 ? 'adelanta' : 'atrasa'} ${enMs(Math.abs(desfase))}`;

export const desfaseDe = (estado: Estado, quien: Quien): number =>
  trazo(estado, quien, estado.pasos).at(-1)?.desfase ?? 0;
export const separados = (estado: Estado): number => seSeparan(estado, estado.pasos);
/** Lo que dicen los relojes que ha pasado entre el mensaje de Ana y la respuesta de Bea, en milisegundos. */
export const segunLosRelojes = (estado: Estado): number => ENTRE_MENSAJES + separados(estado);

/* — Lo que puede pasar —————————————————————————————————————————————————————— */

function reducir(estado: Estado, accion: Accion): Transicion<Estado, Suceso> {
  const nada: Transicion<Estado, Suceso> = { estado, sucesos: [{ tipo: 'nada' }] };
  switch (accion.tipo) {
    case 'sigue': {
      if (estado.pasos >= PASOS) return nada;
      const queda = { ...estado, pasos: estado.pasos + 1 };
      return { estado: queda, sucesos: [{ tipo: 'pasa', queda }] };
    }
    case 'tuerce': {
      const { quien, hacia } = accion;
      const nueva = DERIVAS[DERIVAS.indexOf(estado.derivas[quien]) + hacia];
      if (nueva === undefined) return nada;
      const queda = { ...estado, derivas: { ...estado.derivas, [quien]: nueva }, pasos: 0 };
      return { estado: queda, sucesos: [{ tipo: 'cambia', queda }] };
    }
    case 'cada': {
      const queda = { ...estado, cada: accion.cada, pasos: 0 };
      return { estado: queda, sucesos: [{ tipo: 'cambia', queda }] };
    }
  }
}

function narrarPaso(estado: Estado): string {
  const [ana, bea] = QUIENES.map((quien) => trazo(estado, quien, estado.pasos).at(-1));
  const cuando = `A ${laHora(estado.pasos)}`;
  if (ana === undefined || bea === undefined) return '';
  const van = `Ana ${loQueMarca(ana.desfase)}, y Bea ${loQueMarca(bea.desfase)}.`;
  return toca(estado, estado.pasos)
    ? `${cuando} preguntan la hora. Justo antes estaban a ${enMs(Math.abs(bea.antes - ana.antes))}. ${van}`
    : `${cuando}, ${van}`;
}

/* — Las piezas ——————————————————————————————————————————————————————————————— */

function examinar(estado: Estado, id: string): PiezaViva | null {
  const suelta = { id, padre: null, partes: [], relaciones: [] };
  const quien = QUIENES.find((uno) => uno === id);
  if (quien !== undefined) {
    const deriva = estado.derivas[quien];
    return {
      ...suelta,
      nombre: `El reloj de ${NOMBRE[quien]}`,
      valor: loQueMarca(desfaseDe(estado, quien)),
      explicacion:
        deriva === 0
          ? 'Va justo a su ritmo, y no hay ninguno así.'
          : `Se ${deriva > 0 ? 'adelanta' : 'atrasa'} ${enMs(Math.abs(seAparta(deriva, 60)))} en una hora. Son ${Math.abs(deriva)} partes por millón, que se escriben ${Math.abs(deriva)} ppm.`,
    };
  }
  switch (id) {
    case 'papel':
      return {
        ...suelta,
        nombre: 'El papel',
        valor: laHora(estado.pasos),
        explicacion:
          'La raya del centro es la hora buena. Cada pluma se va hacia la derecha si su reloj adelanta, y vuelve cuando pregunta.',
      };
    case 'separados':
      return {
        ...suelta,
        nombre: 'Lo que se separan',
        valor: enMs(Math.abs(separados(estado))),
        explicacion: `Lo más que han llegado a estar son ${enMs(loMas(estado, estado.pasos))}.`,
      };
    case 'respuesta': {
      const dicen = segunLosRelojes(estado);
      return {
        ...suelta,
        nombre: 'Un mensaje y su respuesta',
        valor: dicen >= 0 ? 'en su orden' : 'al revés',
        explicacion: `Bea contesta a Ana a los ${ENTRE_MENSAJES} milisegundos. Por las horas que apuntan sus relojes, ${
          dicen >= 0
            ? `le contesta a los ${enMs(dicen)}`
            : `le ha contestado ${enMs(-dicen)} antes de que preguntara`
        }.`,
      };
    }
    default:
      return null;
  }
}

/* — El motor ————————————————————————————————————————————————————————————————— */

const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-relojes-que-derivan',
  iniciar: ({ derivas, cada }) => ({ derivas, cada, pasos: 0 }),
  reducir,
  siguiente: ({ pasos }) => (pasos < PASOS ? { tipo: 'sigue' } : null),
  describir: (accion, estado) => {
    switch (accion.tipo) {
      case 'sigue':
        return estado.pasos < PASOS ? 'Deja pasar diez minutos' : 'Ya han pasado las cuatro horas';
      case 'tuerce': {
        const nueva = DERIVAS[DERIVAS.indexOf(estado.derivas[accion.quien]) + accion.hacia];
        return nueva === undefined
          ? `El reloj de ${NOMBRE[accion.quien]} no se tuerce más`
          : `Que el reloj de ${NOMBRE[accion.quien]} ${nueva === 0 ? 'vaya justo' : `${nueva > 0 ? 'gane' : 'pierda'} ${enMs(Math.abs(seAparta(nueva, 60)))} cada hora`}`;
      }
      case 'cada':
        return accion.cada === 0 ? 'Que no pregunten nunca' : `Que pregunten ${DE_CADA[accion.cada]}`;
    }
  },
  narrar: (suceso) => {
    switch (suceso.tipo) {
      case 'pasa':
        return { texto: narrarPaso(suceso.queda), categoria: 'ilustracion' };
      case 'cambia': {
        const { derivas, cada } = suceso.queda;
        return {
          texto: `El reloj de Ana ${loQueHace(derivas.ana)}, y el de Bea ${loQueHace(derivas.bea)}. ${cada === 0 ? 'No preguntan nunca' : `Preguntan ${DE_CADA[cada]}`}. Salen en hora.`,
        };
      }
      case 'nada':
        return { texto: 'Aquí eso no cambia nada.' };
    }
  },
  piezas: () => ['ana', 'bea', 'papel', 'separados', 'respuesta'],
  examinar,
  invariantes: [
    {
      nombre:
        'entre pregunta y pregunta, un reloj no se aparta más de lo que da su deriva y el error de la última respuesta',
      seCumple: (estado) => {
        const cuanto = estado.cada === 0 ? PASOS * MINUTOS_POR_PASO : estado.cada;
        const error = Math.max(...PREGUNTAS.map(({ ida, vuelta }) => Math.abs(ida - vuelta) / 2));
        return QUIENES.every((quien) =>
          trazo(estado, quien, estado.pasos).every(
            ({ antes }) =>
              Math.abs(antes) <= Math.abs(seAparta(estado.derivas[quien], cuanto)) + error + 1e-6,
          ),
        );
      },
    },
    {
      nombre: 'no pasan más de cuatro horas',
      seCumple: ({ pasos, cada }) => pasos >= 0 && pasos <= PASOS && CADA.includes(cada),
    },
  ],
};

/* — Las escenas ——————————————————————————————————————————————————————————————— */

const escenarios: readonly [
  Escenario<Configuracion, Estado, Accion>,
  ...Escenario<Configuracion, Estado, Accion>[],
] = [
  {
    id: 'cada-hora',
    titulo: 'Preguntar cada hora',
    invitacion:
      'Son dos relojes corrientes que se tuercen hacia lados contrarios. Cambia la deriva y cada cuánto preguntan, y mira si los mensajes salen en su orden.',
    configuracion: { derivas: { ana: 50, bea: -50 }, cada: 60 },
    horizonte: PASOS,
    fotogramas: [5, 13, PASOS],
    prediccion: {
      pregunta: '¿Cuánto llegan a separarse estos dos relojes si preguntan la hora cada hora?',
      opciones: ['Unos diez milisegundos', 'Cerca de cien', 'Más de trescientos'],
      segun: 'esta-historia',
      correcta: ([{ estado }]) => {
        const mas = loMas(estado, estado.pasos);
        return mas < 40 ? 0 : mas < 200 ? 1 : 2;
      },
      explicacion: ([{ estado }]) =>
        `Hasta ${enMs(loMas(estado, estado.pasos))}. Son 50 millonésimas de cada segundo para cada lado, y una hora tiene 3600 segundos. La respuesta del servidor falla en unos pocos milisegundos, y casi todo lo pone el tiempo que pasa entre pregunta y pregunta.`,
    },
  },
  {
    id: 'sin-preguntar',
    titulo: 'Sin preguntar nunca',
    invitacion:
      'Lo que se aparta uno en una hora se le suma a la siguiente. Endereza uno de los dos y mira al otro.',
    configuracion: { derivas: { ana: 50, bea: -20 }, cada: 0 },
    horizonte: PASOS,
    fotogramas: [6, PASOS],
  },
  {
    id: 'cada-diez-minutos',
    titulo: 'Preguntar cada diez minutos',
    invitacion:
      'Casi no se apartan de la raya, y aun así diez milisegundos entre dos mensajes no siempre bastan.',
    configuracion: { derivas: { ana: 50, bea: -50 }, cada: 10 },
    horizonte: PASOS,
    fotogramas: [4, PASOS],
  },
];

export const mesaDeLosRelojes: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-relojes-que-derivan',
    titulo: 'Dos plumas torcidas',
    resumen: 'Dos relojes que se apartan de la hora buena, y lo que tardan en volver a preguntarla.',
    representa: [
      'Dos relojes de cuarzo dentro de lo corriente, 50 millonésimas para un lado o para el otro.',
      'Las ocho preguntas de NTP del capítulo, una detrás de otra, con lo que se equivocó cada respuesta.',
      `Un mensaje y su respuesta, a ${ENTRE_MENSAJES} milisegundos, como en el foro.`,
    ],
    omite: [
      'Que la deriva cambia con la temperatura. Aquí es siempre la misma.',
      'Que NTP no mueve el reloj de golpe si falta poco. Lo acelera o lo frena hasta que se pone en hora.',
      'Que pregunta varias veces y se fía más de las respuestas rápidas.',
    ],
    fuentes: [
      { recurso: '16_lib_2021_kleppmann_distributed_systems_cambridge_notes', lugar: '§3.1 y §3.2' },
      { recurso: 'mills-2010-rfc5905-ntpv4', lugar: '§4, p. 9' },
    ],
  },
  motor,
  escenarios,
};

export default registrar(mesaDeLosRelojes);
