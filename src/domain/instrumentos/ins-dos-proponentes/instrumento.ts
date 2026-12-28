/**
 * El lector hace de red. Ana y Bea quieren que se elija cada una lo suyo, los mensajes esperan en camino y él decide cuál llega
 * a continuación. Con todas las reglas de Paxos no hay manera de que se elijan dos valores. Quitando una, sí.
 */
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Escenario, Mesa, Motor, PiezaViva, RelacionViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { HISTORIAS } from './historias.ts';
import type { Paso } from './historias.ts';
import {
  apagar,
  elegidos,
  empezar,
  enCamino,
  entregar,
  estaElegido,
  intentoDe,
  MAQUINAS,
  PROPONENTES,
  QUIERE,
  VUELTAS,
} from './paxos.ts';
import type {
  Contestacion,
  Grupo,
  Intento,
  Maquina,
  Mensaje,
  Proponente,
  Propuesta,
  Quitada,
  Valor,
} from './paxos.ts';

export interface Configuracion {
  /** La regla que falta. */
  readonly quitada: Quitada;
  readonly cuantos: 1 | 2;
  /** Si nadie toca nada, se sigue la historia que rompe esa regla. Si no, los mensajes llegan como salieron. */
  readonly guiada: boolean;
}

export interface Estado {
  readonly grupo: Grupo;
  /** Lo que queda de la historia. Se deja en cuanto el lector entrega otra cosa. */
  readonly guion: readonly Paso[];
}

export type Accion = Paso;

export type Suceso =
  | (Contestacion & {
      readonly tipo: 'contesta';
      readonly quien: Proponente;
      /** Lo que iba en la propuesta. `null` si era una pregunta. */
      readonly valor: Valor | null;
      readonly copiaDe: number | null;
      /** Lo ha dejado y ya no va a preguntar más. */
      readonly seRinde: boolean;
      /** Con esto hay dos valores elegidos. */
      readonly dosValores: boolean;
    })
  | { readonly tipo: 'apaga'; readonly maquina: Maquina; readonly olvida: boolean }
  | { readonly tipo: 'nada'; readonly numero: number; readonly maquina: Maquina };

export const NOMBRE: Readonly<Record<Maquina | Proponente, string>> = {
  a: 'A',
  b: 'B',
  c: 'C',
  ana: 'Ana',
  bea: 'Bea',
};

export const REGLA_QUE_FALTA: Readonly<Record<Quitada, string>> = {
  ninguna: 'ninguna',
  'no-prepara': 'no se prepara',
  'propone-lo-suyo': 'propone lo suyo',
  'acepta-siempre': 'acepta aunque haya prometido',
  'al-aceptar-no-promete': 'al aceptar no promete',
  olvida: 'olvida al apagarse',
};

const QUE_PASA_SIN_ELLA: Readonly<Record<Quitada, string>> = {
  ninguna: 'Están todas. Por muy mal que se repartan los mensajes, no se eligen dos valores.',
  'no-prepara': 'Cada una propone sin preguntar antes, y no se entera de lo que ya se ha aceptado.',
  'propone-lo-suyo': 'Quien propone pone lo suyo, aunque le hayan contado que ya había otra cosa aceptada.',
  'acepta-siempre': 'Las máquinas aceptan cualquier número, también uno menor que el que han prometido.',
  'al-aceptar-no-promete':
    'Una máquina que acepta una propuesta no sube el número prometido, y puede cambiarla después por otra más vieja.',
  olvida: 'Una máquina que se apaga vuelve sin acordarse de lo que ha prometido ni de lo que ha aceptado.',
};

const conComas = (partes: readonly string[]): string =>
  partes.length < 2 ? partes.join('') : `${partes.slice(0, -1).join(', ')} y ${partes.at(-1) ?? ''}`;

const proponentesDe = ({ intentos }: Grupo): readonly Proponente[] =>
  PROPONENTES.filter((quien) => intentos.some((uno) => uno.quien === quien));

/** El último intento de una proponente. */
export const elUltimoDe = ({ intentos }: Grupo, quien: Proponente): Intento | undefined =>
  intentos.findLast((uno) => uno.quien === quien);

/* — Lo que puede pasar —————————————————————————————————————————————————————— */

const entregas = ({ intentos }: Grupo): readonly Accion[] =>
  intentos.flatMap((intento) =>
    MAQUINAS.filter((maquina) => enCamino(intento, maquina) !== null).map((maquina): Accion => ({
      tipo: 'entrega',
      numero: intento.numero,
      maquina,
    })),
  );

/** Apagar una máquina solo cambia algo si olvida, y si tiene algo que olvidar. */
const apagables = ({ quitada, maquinas }: Grupo): readonly Accion[] =>
  quitada === 'olvida'
    ? MAQUINAS.filter((maquina) => maquinas[maquina].prometido > 0).map((maquina): Accion => ({
        tipo: 'apaga',
        maquina,
      }))
    : [];

const alternativas = ({ grupo }: Estado): readonly Accion[] => {
  const pendientes = entregas(grupo);
  return pendientes.length === 0 ? [] : [...pendientes, ...apagables(grupo)];
};

const esLoMismo = (una: Accion, otra: Accion | undefined): boolean =>
  una.tipo === 'apaga'
    ? otra?.tipo === 'apaga' && una.maquina === otra.maquina
    : otra?.tipo === 'entrega' && una.numero === otra.numero && una.maquina === otra.maquina;

function reducir(estado: Estado, accion: Accion): { estado: Estado; sucesos: readonly Suceso[] } {
  const { grupo, guion } = estado;
  const queda = esLoMismo(accion, guion[0]) ? guion.slice(1) : [];
  if (accion.tipo === 'apaga') {
    const despues = apagar(grupo, accion.maquina);
    const olvida = despues !== grupo;
    return {
      estado: olvida ? { grupo: despues, guion: queda } : estado,
      sucesos: [{ tipo: 'apaga', maquina: accion.maquina, olvida }],
    };
  }
  const { numero, maquina } = accion;
  const intento = intentoDe(grupo, numero);
  const entregado = entregar(grupo, numero, maquina);
  if (intento === undefined || entregado === null)
    return { estado, sucesos: [{ tipo: 'nada', numero, maquina }] };
  const { contesta } = entregado;
  const lo = intentoDe(entregado.grupo, numero);
  return {
    estado: { grupo: entregado.grupo, guion: queda },
    sucesos: [
      {
        tipo: 'contesta',
        ...contesta,
        quien: intento.quien,
        valor: contesta.que === 'acepta' ? intento.propone : null,
        copiaDe: contesta.propone === null ? null : (lo?.copiaDe ?? null),
        seRinde: lo?.dejado === true && !intento.dejado && contesta.vuelveCon === null,
        dosValores: elegidos(entregado.grupo).length > elegidos(grupo).length && elegidos(grupo).length > 0,
      },
    ],
  };
}

/* — Lo que se cuenta ————————————————————————————————————————————————————————— */

const conSuNumero = ({ numero, valor }: Propuesta): string => `el ${valor} con el ${numero}`;

function narrarContestacion(suceso: Extract<Suceso, { tipo: 'contesta' }>): string {
  const { numero, que, dice, cuenta, prometido, propone, vuelveCon, elige, valor, copiaDe } = suceso;
  const [maquina, quien] = [NOMBRE[suceso.maquina], NOMBRE[suceso.quien]];
  if (dice === 'no') {
    const despues =
      vuelveCon !== null
        ? ` ${quien} lo deja y vuelve a preguntar con el ${vuelveCon}.`
        : suceso.seRinde
          ? ` ${quien} ya ha preguntado ${VUELTAS} veces y no insiste.`
          : '';
    return `${maquina} ha prometido el ${prometido} y al ${numero} le dice que no.${despues}`;
  }
  if (que === 'prepara') {
    const loQueTiene = cuenta === null ? '' : ` Le cuenta que ha aceptado ${conSuNumero(cuenta)}.`;
    const siguiente =
      propone === null
        ? ''
        : ` ${quien} ya tiene dos promesas y propone el ${propone}${copiaDe === null ? '' : ', que es lo que le han contado'}.`;
    return `${maquina} le promete el ${numero} a ${quien}.${loQueTiene}${siguiente}`;
  }
  const final = !elige
    ? ''
    : suceso.dosValores
      ? ' Son dos votos, y ahora hay dos valores elegidos.'
      : ' Son dos votos, y queda elegido.';
  return `${maquina} acepta el ${valor ?? ''} con el ${numero}.${final}`;
}

/* — Las piezas ——————————————————————————————————————————————————————————————— */

const COMO_VA: Readonly<Record<Mensaje, string>> = {
  'sin-mandar': 'sin mandar',
  'en-camino': 'en camino',
  si: 'sí',
  no: 'no',
};
const comoVan = (mensajes: Intento['prepara']): string =>
  MAQUINAS.map((maquina) => `${NOMBRE[maquina]} ${COMO_VA[mensajes[maquina]]}`).join(', ');

const estadoDelIntento = (intento: Intento): string => {
  const { propone, prepara, acepta, dejado } = intento;
  const que =
    propone === null
      ? `pregunta: ${comoVan(prepara)}`
      : `propone el ${propone}: ${comoVan(acepta)}${MAQUINAS.some((maquina) => prepara[maquina] === 'en-camino') ? ', y una pregunta sin llegar' : ''}`;
  return `${que}${dejado ? '. Lo ha dejado' : ''}`;
};

function examinarIntento(grupo: Grupo, intento: Intento): PiezaViva {
  const { numero, quien, propone, copiaDe } = intento;
  const votos: readonly RelacionViva[] =
    propone === null
      ? []
      : MAQUINAS.filter((maquina) => intento.acepta[maquina] === 'si').map((maquina) => ({
          tipo: 'alimenta',
          hacia: `maquina-${maquina}`,
          explicacion: `${NOMBRE[maquina]} ha aceptado el ${propone} con el ${numero}.`,
        }));
  const copia: readonly RelacionViva[] =
    copiaDe === null || intentoDe(grupo, copiaDe) === undefined
      ? []
      : [
          {
            tipo: 'copia',
            hacia: `intento-${copiaDe}`,
            explicacion: `Propone lo mismo que el ${copiaDe}, porque al preguntar le han contado que alguien lo había aceptado.`,
          },
        ];
  return {
    id: `intento-${numero}`,
    padre: quien,
    nombre: `El ${numero} de ${NOMBRE[quien]}`,
    valor: estadoDelIntento(intento),
    explicacion: estaElegido(intento)
      ? 'Lo han aceptado dos de tres con el mismo número, así que está elegido.'
      : propone === null
        ? 'Primero pregunta. Cuando se lo prometan dos, propondrá.'
        : 'Ya ha propuesto. Si lo aceptan dos, queda elegido.',
    partes: [],
    relaciones: [...copia, ...votos],
  };
}

function examinarProponente(grupo: Grupo, quien: Proponente): PiezaViva {
  const suyos = grupo.intentos.filter((uno) => uno.quien === quien);
  const ultimo = suyos.at(-1);
  const haAcabado = suyos.some((uno) => estaElegido(uno) && !uno.dejado);
  return {
    id: quien,
    padre: null,
    nombre: NOMBRE[quien],
    valor:
      ultimo === undefined
        ? 'no ha preguntado'
        : haAcabado
          ? 'ya sabe qué se ha elegido'
          : ultimo.dejado
            ? 'lo ha dejado'
            : `${ultimo.propone === null ? 'pregunta' : `propone el ${ultimo.propone}`} con el ${ultimo.numero}`,
    explicacion: `Quiere el ${QUIERE[quien]}. Usa los números ${quien === 'ana' ? 'impares' : 'pares'}, y si le dicen que hay uno más alto vuelve a preguntar con otro mayor. Ha empezado ${suyos.length === 1 ? 'una vez' : `${suyos.length} veces`}.`,
    partes: suyos.map(({ numero }) => `intento-${numero}`),
    relaciones: [],
  };
}

function examinarMaquina({ maquinas }: Grupo, maquina: Maquina): PiezaViva {
  const { prometido, aceptada } = maquinas[maquina];
  return {
    id: `maquina-${maquina}`,
    padre: null,
    nombre: `Máquina ${NOMBRE[maquina]}`,
    valor: `${prometido === 0 ? 'no ha prometido nada' : `ha prometido el ${prometido}`}, ${aceptada === null ? 'no tiene nada' : `tiene ${conSuNumero(aceptada)}`}`,
    explicacion:
      'Con un número menor que el que ha prometido no acepta nada. Cuando promete, cuenta lo último que ha aceptado.',
    partes: [],
    relaciones: [],
  };
}

function examinar({ grupo }: Estado, id: string): PiezaViva | null {
  if (id === 'elegido') {
    const valores = elegidos(grupo);
    return {
      id,
      padre: null,
      nombre: 'Lo elegido',
      valor: valores.length === 0 ? 'nada' : conComas(valores.map((valor) => `el ${valor}`)),
      explicacion:
        valores.length > 1
          ? 'Hay dos valores elegidos, cada uno con sus dos votos. Es lo que Paxos no puede dejar que pase.'
          : 'Se elige lo que aceptan dos de las tres con el mismo número. Las máquinas no lo saben: cada una conoce solo su voto.',
      partes: [],
      relaciones: grupo.intentos.filter(estaElegido).map(({ numero }) => ({
        tipo: 'necesita',
        hacia: `intento-${numero}`,
        explicacion: `El ${numero} tiene dos votos.`,
      })),
    };
  }
  if (id === 'regla')
    return {
      id,
      padre: null,
      nombre: 'La regla que falta',
      valor: REGLA_QUE_FALTA[grupo.quitada],
      explicacion: QUE_PASA_SIN_ELLA[grupo.quitada],
      partes: [],
      relaciones: [],
    };
  const quien = proponentesDe(grupo).find((uno) => uno === id);
  if (quien !== undefined) return examinarProponente(grupo, quien);
  const maquina = MAQUINAS.find((una) => `maquina-${una}` === id);
  if (maquina !== undefined) return examinarMaquina(grupo, maquina);
  const intento = grupo.intentos.find(({ numero }) => `intento-${numero}` === id);
  return intento === undefined ? null : examinarIntento(grupo, intento);
}

/* — El motor ————————————————————————————————————————————————————————————————— */

const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-dos-proponentes',
  iniciar: ({ quitada, cuantos, guiada }) => ({
    grupo: empezar(quitada, PROPONENTES.slice(0, cuantos)),
    guion: guiada ? HISTORIAS[quitada] : [],
  }),
  reducir,
  siguiente: (estado) => {
    const posibles = alternativas(estado);
    const [paso] = estado.guion;
    return posibles.find((accion) => esLoMismo(accion, paso)) ?? posibles[0] ?? null;
  },
  alternativas,
  describir: (accion, { grupo }) => {
    if (accion.tipo === 'apaga') return `La ${NOMBRE[accion.maquina]} se apaga y vuelve`;
    const intento = intentoDe(grupo, accion.numero);
    const que = intento === undefined ? null : enCamino(intento, accion.maquina);
    if (intento === undefined || que === null)
      return `No hay nada del ${accion.numero} para la ${NOMBRE[accion.maquina]}`;
    return que === 'prepara'
      ? `A la ${NOMBRE[accion.maquina]} le llega la pregunta del ${accion.numero}`
      : `A la ${NOMBRE[accion.maquina]} le llega el ${intento.propone ?? ''} del ${accion.numero}`;
  },
  narrar: (suceso) => {
    switch (suceso.tipo) {
      case 'contesta':
        return { texto: narrarContestacion(suceso), categoria: 'ilustracion' };
      case 'apaga':
        return {
          texto: suceso.olvida
            ? `La ${NOMBRE[suceso.maquina]} se apaga y vuelve sin acordarse de nada.`
            : `La ${NOMBRE[suceso.maquina]} se apaga y vuelve con lo que tenía en el disco.`,
          piezas: [`maquina-${suceso.maquina}`],
        };
      case 'nada':
        return { texto: `No hay nada del ${suceso.numero} en camino para la ${NOMBRE[suceso.maquina]}.` };
    }
  },
  piezas: ({ grupo }) => [
    ...proponentesDe(grupo),
    ...MAQUINAS.map((maquina) => `maquina-${maquina}`),
    'elegido',
    'regla',
  ],
  examinar,
  invariantes: [
    {
      nombre: 'no se eligen dos valores distintos',
      exigible: ({ grupo }) => grupo.quitada === 'ninguna',
      seCumple: ({ grupo }) => elegidos(grupo).length < 2,
    },
    {
      nombre: 'lo que ha aceptado una máquina no lleva un número mayor que el que ha prometido',
      exigible: ({ grupo }) => grupo.quitada !== 'al-aceptar-no-promete',
      seCumple: ({ grupo }) =>
        MAQUINAS.every((maquina) => {
          const { prometido, aceptada } = grupo.maquinas[maquina];
          return aceptada === null || aceptada.numero <= prometido;
        }),
    },
    {
      nombre: 'cada proponente usa números que no usa nadie más',
      seCumple: ({ grupo }) =>
        new Set(grupo.intentos.map(({ numero }) => numero)).size === grupo.intentos.length,
    },
  ],
};

/* — Las escenas ——————————————————————————————————————————————————————————————— */

/** «El rojo tiene con el 1 los votos de B y C». */
const conSusVotos = ({ numero, propone, acepta }: Intento, i: number): string =>
  `${i === 0 ? 'El' : 'el'} ${propone ?? ''} tiene con el ${numero} los votos de ${conComas(
    MAQUINAS.filter((maquina) => acepta[maquina] === 'si').map((maquina) => NOMBRE[maquina]),
  )}`;

const escena = (
  datos: Omit<Escenario<Configuracion, Estado, Accion>, 'configuracion' | 'horizonte' | 'fotogramas'>,
  quitada: Quitada,
): Escenario<Configuracion, Estado, Accion> => {
  const cuantos = HISTORIAS[quitada].length;
  return {
    ...datos,
    configuracion: { quitada, cuantos: 2, guiada: true },
    horizonte: cuantos,
    fotogramas: [0, Math.ceil(cuantos / 2), cuantos],
  };
};

const sinRegla = (id: string, quitada: Quitada, titulo: string, invitacion: string) =>
  escena({ id, titulo, invitacion }, quitada);

export const mesaDeDosProponentes: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-dos-proponentes',
    titulo: 'Haz de red para Ana y Bea',
    resumen: 'Dos proponentes, tres máquinas y los mensajes en el orden que tú quieras.',
    representa: [
      'Las dos fases de Paxos con tres aceptadores: la promesa, lo que se cuenta al prometer y lo que toca proponer.',
      'Que un mensaje puede llegar tarde, después de otros que salieron más tarde, o quedarse en camino para siempre.',
      'Qué pasa si se quita una de las reglas, con las historias que encuentra el programa del capítulo. En una hacía falta un tercero, y su papel lo hace aquí Ana.',
    ],
    omite: [
      'El viaje de vuelta. Aquí la respuesta llega en cuanto la máquina contesta, y solo se elige el orden de la ida.',
      'Los mensajes repetidos. Con todas las reglas, entregar dos veces el mismo no cambia nada.',
      `Que quien propone puede insistir para siempre. Aquí cada una pregunta ${VUELTAS} veces como mucho.`,
      'Si hay en camino una pregunta y una propuesta del mismo número para la misma máquina, llega antes la propuesta.',
    ],
    fuentes: [
      { recurso: '16_pap_2001_lamport_paxos_made_simple', lugar: '§2.2 a §2.5' },
      { recurso: '16_pap_1998_lamport_the_part_time_parliament_paxos', lugar: '§2.4' },
    ],
  },
  motor,
  escenarios: [
    escena(
      {
        id: 'quitar-una-regla',
        titulo: 'Quita una regla',
        invitacion:
          'Toca una pregunta o un sobre, y llega. Aquí falta una regla y se acaban eligiendo dos valores. Prueba con las otras, y busca otro reparto que también lo rompa.',
        prediccion: {
          pregunta:
            '¿Qué queda elegido si a Bea le cuentan que la B ha aceptado el rojo y aun así propone el azul?',
          opciones: ['Solo el rojo', 'Solo el azul', 'Los dos', 'Nada'],
          segun: 'esta-historia',
          hastaElHorizonte: true,
          correcta: ([{ estado }]) => {
            const valores = elegidos(estado.grupo);
            return valores.length === 0 ? 3 : valores.length === 2 ? 2 : valores[0] === 'rojo' ? 0 : 1;
          },
          explicacion: ([{ estado }]) =>
            `${conComas(estado.grupo.intentos.filter(estaElegido).map(conSusVotos))}. Si Bea hubiera propuesto lo que le contó la B, habría salido el rojo las dos veces.`,
        },
      },
      'propone-lo-suyo',
    ),
    escena(
      {
        id: 'con-todas',
        titulo: 'Con todas las reglas',
        invitacion: 'Los mensajes llegan en el mismo orden que antes. Mira qué propone Bea esta vez.',
        prediccion: {
          pregunta: '¿Qué propone Bea cuando la B le cuenta que ha aceptado el rojo?',
          opciones: ['El azul, que es lo que quería', 'El rojo'],
          segun: 'esta-historia',
          hastaElHorizonte: true,
          correcta: ([{ estado }]) => (intentoDe(estado.grupo, 2)?.propone === 'rojo' ? 1 : 0),
          explicacion: ([{ estado }]) =>
            `Propone el ${intentoDe(estado.grupo, 2)?.propone ?? ''}. Todavía no estaba elegido, y eso Bea no puede saberlo, porque quizá la C lo haya aceptado también y ella no la ha oído. Propone lo que vale en los dos casos.`,
        },
      },
      'ninguna',
    ),
    {
      id: 'que-no-acabe',
      titulo: 'Que no acabe nunca',
      invitacion:
        'Haz de red. Consigue que cada una pregunte cinco veces, entregándolo todo, sin que se elija nada. Después repítelo con una sola.',
      configuracion: { quitada: 'ninguna', cuantos: 2, guiada: false },
      horizonte: 12,
      fotogramas: [0, 4, 12],
    },
    {
      id: 'una-sola',
      titulo: 'Con una sola no hay duelo',
      invitacion: 'Nadie le quita las promesas a Ana. Solo puedes retrasarla.',
      configuracion: { quitada: 'ninguna', cuantos: 1, guiada: false },
      horizonte: 6,
      fotogramas: [0, 2, 4],
    },
    sinRegla(
      'sin-preparar',
      'no-prepara',
      'Proponer sin preguntar',
      'Las dos proponen lo suyo nada más empezar. Mira qué se queda apuntado en A y B.',
    ),
    sinRegla(
      'aceptar-siempre',
      'acepta-siempre',
      'Prometer y no cumplir',
      'La A y la B le prometieron el 2 a Bea. Mira qué hacen cuando les llega el rojo de Ana, que es del 1.',
    ),
    sinRegla(
      'al-aceptar-no-promete',
      'al-aceptar-no-promete',
      'Un rojo muy viejo',
      'La C acepta el azul sin haber prometido nada. Mira qué pasa cuando le llega un rojo del principio.',
    ),
    sinRegla(
      'olvidar',
      'olvida',
      'Una máquina sin memoria',
      'La A promete el 2, se apaga y vuelve. Mira qué hace con el rojo del 1.',
    ),
  ],
};

export default registrar(mesaDeDosProponentes);
