/**
 * Cuatro preguntas a la GPU. Dos hilos de bloques distintos mandan dos peticiones cada uno, y el lector decide en qué orden
 * llegan a la L2. Si nadie toca nada, se busca lo raro. Al cambiar de prueba o de valla llegan las cuatro de golpe, para que
 * se vea qué ha cambiado.
 */
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type {
  Escenario,
  Final,
  Finales,
  Mesa,
  Motor,
  PiezaViva,
  RelacionViva,
  Transicion,
} from '#dominio/laboratorios/nucleo/motor.ts';
import {
  accesosDe,
  conValla,
  HILOS,
  llegaAlOtro,
  loImpide,
  permite,
  PRUEBAS,
  seEnlazan,
  VALLAS,
} from './reglas.ts';
import type { Hilo, IdAcceso, IdEvento, IdPrueba, Motivo, Puesto, Valla, Variable, Visto } from './reglas.ts';
import {
  buscandoLoRaro,
  enCamino,
  loQueHaVisto,
  MEDIDAS,
  quienLaRetiene,
  quienPasaAntes,
  saleLoRaro,
  VECES,
} from './tarjeta.ts';
import type { Llegadas } from './tarjeta.ts';

export interface Configuracion {
  readonly prueba: IdPrueba;
  readonly valla: Valla;
}

export interface Estado extends Configuracion {
  /** Las peticiones que han llegado a la L2, por orden. */
  readonly llegadas: Llegadas;
}

export type Accion =
  | { readonly tipo: 'llega'; readonly cual: IdAcceso }
  | { readonly tipo: 'prueba'; readonly prueba: IdPrueba }
  | { readonly tipo: 'valla'; readonly valla: Valla }
  /** Las cuatro vuelven a estar en camino. */
  | { readonly tipo: 'repite' };

export type Suceso =
  | {
      readonly tipo: 'llegada';
      readonly prueba: IdPrueba;
      readonly cual: IdAcceso;
      readonly variable: Variable;
      /** Lo que ha encontrado, si es una lectura. */
      readonly visto: Visto | null;
      /** La otra de su hilo salió antes y sigue en camino. */
      readonly adelanta: boolean;
      /** Si con ella han llegado todas: si ha salido lo raro. */
      readonly raro: boolean | null;
    }
  | { readonly tipo: 'espera'; readonly cual: IdAcceso; readonly por: 'valla' | 'delante' }
  | { readonly tipo: 'ya-estaba'; readonly cual: IdAcceso }
  | { readonly tipo: 'no-existe'; readonly cual: IdAcceso }
  | {
      readonly tipo: 'lanza';
      readonly prueba: IdPrueba;
      readonly valla: Valla;
      readonly raro: boolean;
    }
  | { readonly tipo: 'repite' };

export const NOMBRE_DE_PRUEBA: Readonly<Record<IdPrueba, string>> = {
  aviso: 'aviso',
  cruce: 'cruce',
  adelanto: 'adelanto',
  'dos-veces': 'dos veces',
};

export const NOMBRE_DE_VALLA: Readonly<Record<Valla, string>> = {
  ninguna: 'sin valla',
  bloque: 'de bloque',
  gpu: 'de GPU',
  'gpu-sc': 'de GPU, `sc`',
};

/** Lo raro de cada prueba, para ir detrás de «lo raro es que». */
export const LO_RARO: Readonly<Record<IdPrueba, string>> = {
  aviso: '`otro` vea el aviso nuevo y el dato viejo',
  cruce: 'ninguno vea lo que ha escrito el otro',
  adelanto: 'los dos lean lo que el otro escribe después de leer',
  'dos-veces': '`otro` lea lo nuevo y después lo viejo',
};

const conMayuscula = (texto: string): string => texto.charAt(0).toUpperCase() + texto.slice(1);
/** Con un espacio cada tres cifras, que no se parte. */
export const enMiles = (n: number): string => String(n).replaceAll(/\B(?=(\d{3})+$)/gu, '\u202F');

const accesoDe = (prueba: IdPrueba, id: string): Puesto | undefined =>
  accesosDe(prueba).find((uno) => uno.id === id);

/** Qué manda una petición: «la escritura de `dato`», «la segunda lectura de `x`». */
export function queManda(prueba: IdPrueba, { id, hilo, acceso }: Puesto): string {
  if (acceso.clase === 'escribe') return `la escritura de \`${acceso.en}\``;
  const [primera, segunda] = PRUEBAS[prueba].hilos[hilo];
  const lasDos = primera?.clase === 'lee' && segunda?.clase === 'lee' && primera.en === segunda.en;
  const cual = lasDos ? (id.endsWith('/primera') ? 'primera ' : 'segunda ') : '';
  return `la ${cual}lectura de \`${acceso.en}\``;
}

const hiloDe = (id: IdEvento): Hilo => (id.startsWith('uno/') ? 'uno' : 'otro');
const variablesDe = (prueba: IdPrueba): readonly Variable[] => [
  ...new Set(accesosDe(prueba).map(({ acceso }) => acceso.en)),
];

/** El hilo cuya valla fue la primera, si las dos van en fila. */
const primeraValla = ({ prueba, valla, llegadas }: Estado): Hilo | null =>
  valla === 'gpu-sc' ? quienPasaAntes(prueba, llegadas) : null;

/** Las vallas que ya han dejado pasar lo de detrás. */
const cumplidas = ({ prueba, valla, llegadas }: Estado): readonly Hilo[] =>
  conValla(prueba, valla).filter((hilo) => llegadas.includes(`${hilo}/primera`));

/** Las parejas de vallas que ya están enlazadas, cada una con la que va detrás. */
export function enlacesDe(estado: Estado): readonly { readonly antes: Hilo; readonly despues: Hilo }[] {
  if (cumplidas(estado).length < HILOS.length) return [];
  const visto = loQueHaVisto(estado.prueba, estado.llegadas);
  return seEnlazan(estado.prueba, estado.valla, visto, primeraValla(estado)).map(([antes, despues]) => ({
    antes: hiloDe(antes),
    despues: hiloDe(despues),
  }));
}

/** Lo que impide lo raro en esta prueba, si las vallas han ido en el orden en que han ido. */
export const porQueNo = (estado: Estado): Motivo | null =>
  loImpide(estado.prueba, estado.valla, PRUEBAS[estado.prueba].raro, primeraValla(estado));

const todasHanLlegado = ({ prueba, llegadas }: Estado): boolean =>
  llegadas.length === accesosDe(prueba).length;

/* — Lo que puede pasar —————————————————————————————————————————————————————— */

const lanzar = (prueba: IdPrueba, valla: Valla): Transicion<Estado, Suceso> => {
  const llegadas = buscandoLoRaro(prueba, valla);
  return {
    estado: { prueba, valla, llegadas },
    sucesos: [{ tipo: 'lanza', prueba, valla, raro: saleLoRaro(prueba, llegadas) }],
  };
};

function llegar(estado: Estado, cual: IdAcceso): Transicion<Estado, Suceso> {
  const { prueba, valla, llegadas } = estado;
  const suyo = accesoDe(prueba, cual);
  const seQueda = (suceso: Suceso): Transicion<Estado, Suceso> => ({ estado, sucesos: [suceso] });
  if (suyo === undefined) return seQueda({ tipo: 'no-existe', cual });
  if (llegadas.includes(cual)) return seQueda({ tipo: 'ya-estaba', cual });
  const por = quienLaRetiene(prueba, valla, llegadas, suyo);
  if (por !== null) return seQueda({ tipo: 'espera', cual, por });
  const nuevo: Estado = { ...estado, llegadas: [...llegadas, cual] };
  return {
    estado: nuevo,
    sucesos: [
      {
        tipo: 'llegada',
        prueba,
        cual,
        variable: suyo.acceso.en,
        visto: loQueHaVisto(prueba, nuevo.llegadas)[cual] ?? null,
        adelanta: cual.endsWith('/segunda') && !llegadas.includes(`${suyo.hilo}/primera`),
        raro: todasHanLlegado(nuevo) ? saleLoRaro(prueba, nuevo.llegadas) : null,
      },
    ],
  };
}

function reducir(estado: Estado, accion: Accion): Transicion<Estado, Suceso> {
  switch (accion.tipo) {
    case 'llega':
      return llegar(estado, accion.cual);
    case 'prueba':
      return lanzar(accion.prueba, estado.valla);
    case 'valla':
      return lanzar(estado.prueba, accion.valla);
    case 'repite':
      return { estado: { ...estado, llegadas: [] }, sucesos: [{ tipo: 'repite' }] };
  }
}

/* — Lo que se cuenta ————————————————————————————————————————————————————————— */

const LO_QUE_ENCUENTRA: Readonly<Record<Visto, string>> = {
  nuevo: 'encuentra lo nuevo',
  viejo: 'todavía encuentra lo viejo',
};

function narrarLlegada({
  prueba,
  cual,
  variable,
  visto,
  adelanta,
  raro,
}: Extract<Suceso, { tipo: 'llegada' }>): string {
  const que =
    visto === null
      ? `Llega a la L2 lo que \`${hiloDe(cual)}\` escribe en \`${variable}\`.`
      : `Llega a la L2 la lectura de \`${variable}\` de \`${hiloDe(cual)}\` y ${LO_QUE_ENCUENTRA[visto]}.`;
  const adelanto = adelanta ? ' Ha adelantado a la petición que salió antes que ella.' : '';
  const final =
    raro === null
      ? ''
      : raro
        ? ` Ha salido lo raro, que ${LO_RARO[prueba]}.`
        : ' Esta vez no ha salido lo raro.';
  return `${que}${adelanto}${final}`;
}

const CON_LA_VALLA: Readonly<Record<Valla, string>> = {
  ninguna: 'Sin valla, cada hilo manda las dos seguidas y la segunda puede llegar antes.',
  bloque: 'La valla de bloque no detiene a la segunda, porque lo que promete es para los hilos de su bloque.',
  gpu: 'Con la valla de GPU, la segunda no sale hasta que ha llegado la primera.',
  'gpu-sc': 'Con la valla `seq_cst` de GPU, la segunda no sale hasta que ha llegado la primera.',
};

/* — Las piezas ——————————————————————————————————————————————————————————————— */

const QUE_HACE_LA_VALLA: Readonly<Record<Exclude<Valla, 'ninguna'>, string>> = {
  bloque:
    'Ordena los accesos de este hilo para los demás hilos de su bloque. El otro hilo está en otro bloque y no le alcanza.',
  gpu: 'Ordena los accesos de este hilo para toda la GPU. La segunda petición no sale hasta que ha llegado la primera.',
  'gpu-sc':
    'Hace lo mismo que la `acq_rel` de GPU y, además, se pone en fila con las otras `seq_cst`. El orden de esa fila es el mismo para todos los hilos.',
};
const ORDEN_DE_LA_VALLA: Readonly<Record<Exclude<Valla, 'ninguna'>, string>> = {
  bloque: '`acq_rel`, para su bloque',
  gpu: '`acq_rel`, para la GPU',
  'gpu-sc': '`seq_cst`, para la GPU',
};

function examinarAcceso(estado: Estado, suyo: Puesto): PiezaViva {
  const { prueba, valla, llegadas } = estado;
  const { id, hilo, acceso } = suyo;
  const visto = loQueHaVisto(prueba, llegadas)[id];
  const por = quienLaRetiene(prueba, valla, llegadas, suyo);
  const espera: readonly RelacionViva[] =
    por === 'valla'
      ? [
          {
            tipo: 'espera',
            hacia: `${hilo}/valla`,
            explicacion: 'La valla no la deja salir hasta que llegue la primera.',
          },
        ]
      : por === 'delante'
        ? [
            {
              tipo: 'espera',
              hacia: `${hilo}/primera`,
              explicacion: 'Van a la misma línea, así que llegan como salieron.',
            },
          ]
        : [];
  const como =
    por === 'valla' ? 'detenida por la valla' : por === 'delante' ? 'detrás de la primera' : 'en camino';
  return {
    id,
    padre: hilo,
    nombre: conMayuscula(queManda(prueba, suyo).replaceAll('`', '')),
    valor: !llegadas.includes(id) ? como : visto === undefined ? 'ha llegado' : `ha visto lo ${visto}`,
    explicacion:
      acceso.clase === 'escribe'
        ? 'Una escritura `relaxed`. Quien lea la variable después de que llegue verá lo nuevo.'
        : 'Una lectura `relaxed`. Se lleva lo que haya en la L2 en el momento en que llega.',
    partes: [],
    relaciones: [
      { tipo: 'apunta', hacia: `l2/${acceso.en}`, explicacion: `Va a la línea en la que está ${acceso.en}.` },
      ...espera,
    ],
  };
}

function examinarHilo(estado: Estado, hilo: Hilo): PiezaViva {
  const { prueba, valla, llegadas } = estado;
  const suyas = accesosDe(prueba).filter((uno) => uno.hilo === hilo);
  const faltan = suyas.filter(({ id }) => !llegadas.includes(id)).length;
  const [primera, segunda] = suyas.map(({ id }) => id);
  return {
    id: hilo,
    padre: null,
    nombre: `Hilo ${hilo}`,
    valor: faltan === 0 ? 'ha llegado todo' : faltan === 1 ? 'falta una por llegar' : 'faltan dos por llegar',
    explicacion: `Manda ${suyas.map((uno) => queManda(prueba, uno)).join(' y después ')}. Está en un bloque distinto del otro hilo, así que no comparten la L1.`,
    partes: [
      ...(primera === undefined ? [] : [primera]),
      ...(conValla(prueba, valla).includes(hilo) ? [`${hilo}/valla`] : []),
      ...(segunda === undefined ? [] : [segunda]),
    ],
    relaciones: [],
  };
}

function examinarValla(estado: Estado, hilo: Hilo): PiezaViva | null {
  const { prueba, valla } = estado;
  if (valla === 'ninguna' || !conValla(prueba, valla).includes(hilo)) return null;
  return {
    id: `${hilo}/valla`,
    padre: hilo,
    nombre: `Valla del hilo ${hilo}`,
    valor: ORDEN_DE_LA_VALLA[valla],
    explicacion: QUE_HACE_LA_VALLA[valla],
    termino: 'valla-de-memoria',
    partes: [],
    relaciones: enlacesDe(estado)
      .filter(({ antes }) => antes === hilo)
      .map(({ antes, despues }) => ({
        tipo: 'precede',
        hacia: `${despues}/valla`,
        explicacion:
          primeraValla(estado) === antes
            ? 'Las dos son `seq_cst`, y esta ha ido delante en la fila. Lo que hizo su hilo antes de ella lo tiene que ver el otro.'
            : `\`${despues}\` ha leído lo que \`${antes}\` escribió detrás de su valla. Lo que hizo antes de ella lo tiene que ver también.`,
      })),
  };
}

function examinarL2(estado: Estado, variable: Variable | null): PiezaViva | null {
  const { prueba, llegadas } = estado;
  const variables = variablesDe(prueba);
  if (variable === null)
    return {
      id: 'l2',
      padre: null,
      nombre: 'La L2',
      valor: `han llegado ${llegadas.length} de ${accesosDe(prueba).length}`,
      explicacion:
        'Aquí se encuentran los hilos de toda la GPU. De arriba abajo, el orden en que llegan las peticiones.',
      partes: variables.map((una) => `l2/${una}`),
      relaciones: [],
    };
  if (!variables.includes(variable)) return null;
  const escrita = accesosDe(prueba).some(
    ({ id, acceso }) => acceso.clase === 'escribe' && acceso.en === variable && llegadas.includes(id),
  );
  return {
    id: `l2/${variable}`,
    padre: 'l2',
    nombre: `La línea de ${variable}`,
    valor: escrita ? 'lo nuevo' : 'lo viejo',
    explicacion:
      'Tiene lo viejo hasta que llega la escritura. Una lectura que llega antes se lleva lo viejo, aunque su hilo la haya mandado después.',
    partes: [],
    relaciones: [],
  };
}

const POR_LA_REGLA: Readonly<Record<Motivo['regla'], string>> = {
  'orden en cada variable':
    'Lo prohíbe la regla del orden en cada variable: los accesos a una misma variable no van hacia atrás.',
  causalidad: 'Lo prohíbe la regla de la causalidad, porque las vallas de los dos hilos quedan enlazadas.',
};

/** Lo que salió en la tarjeta y lo que dicen las reglas, con una valla. */
function examinarCaso(prueba: IdPrueba, valla: Valla): PiezaViva {
  const veces = MEDIDAS[prueba][valla];
  const { raro } = PRUEBAS[prueba];
  const seDeja = permite(prueba, valla, raro);
  const motivo = seDeja ? null : loImpide(prueba, valla, raro, 'uno');
  return {
    id: `casos/${valla}`,
    padre: 'casos',
    nombre: conMayuscula(NOMBRE_DE_VALLA[valla].replaceAll('`', '')),
    valor: `${enMiles(veces)}, ${seDeja ? 'permitido' : 'prohibido'}`,
    explicacion:
      motivo !== null
        ? POR_LA_REGLA[motivo.regla]
        : veces === 0
          ? 'En la tarjeta no salió ninguna vez, y las reglas de PTX lo permiten. No hay que contar con el cero.'
          : 'Sale en la tarjeta, y las reglas de PTX lo permiten.',
    partes: [],
    relaciones: [],
  };
}

function examinarResultado(estado: Estado): PiezaViva {
  const { prueba, llegadas } = estado;
  const motivo = porQueNo(estado);
  const visto = loQueHaVisto(prueba, llegadas);
  return {
    id: 'resultado',
    padre: null,
    nombre: 'Lo que ha salido',
    valor: !todasHanLlegado(estado)
      ? 'faltan peticiones'
      : saleLoRaro(prueba, llegadas)
        ? 'lo raro'
        : 'nada raro',
    explicacion: `Lo raro es que ${LO_RARO[prueba]}.${motivo === null ? '' : ` ${POR_LA_REGLA[motivo.regla]}`}`,
    partes: [],
    relaciones: accesosDe(prueba).flatMap(({ id }): readonly RelacionViva[] =>
      visto[id] === undefined
        ? []
        : [{ tipo: 'necesita', hacia: id, explicacion: `Ha visto lo ${visto[id]}.` }],
    ),
  };
}

function examinar(estado: Estado, id: string): PiezaViva | null {
  const { prueba } = estado;
  if (id === 'resultado') return examinarResultado(estado);
  if (id === 'casos')
    return {
      id,
      padre: null,
      nombre: 'Cuántas veces sale lo raro',
      valor: VALLAS.map((valla) => enMiles(MEDIDAS[prueba][valla])).join(' · '),
      explicacion: `Lo que contó el programa del capítulo con cada valla, de ${enMiles(VECES)} parejas de hilos, en una RTX 4070 de portátil.`,
      partes: VALLAS.map((valla) => `casos/${valla}`),
      relaciones: [],
    };
  const [raiz, resto] = id.split('/');
  if (raiz === 'casos') {
    const valla = VALLAS.find((una) => una === resto);
    return valla === undefined ? null : examinarCaso(prueba, valla);
  }
  if (raiz === 'l2') {
    if (resto === undefined) return examinarL2(estado, null);
    const variable = variablesDe(prueba).find((una) => una === resto);
    return variable === undefined ? null : examinarL2(estado, variable);
  }
  const hilo = HILOS.find((uno) => uno === raiz);
  if (hilo === undefined) return null;
  if (resto === undefined) return examinarHilo(estado, hilo);
  if (resto === 'valla') return examinarValla(estado, hilo);
  const suyo = accesoDe(prueba, id);
  return suyo === undefined ? null : examinarAcceso(estado, suyo);
}

/* — El motor ————————————————————————————————————————————————————————————————— */

const alternativas = ({ prueba, valla, llegadas }: Estado): readonly Accion[] =>
  enCamino(prueba, valla, llegadas).map((cual) => ({ tipo: 'llega', cual }));

const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-prueba-de-tornasol',
  iniciar: ({ prueba, valla }) => ({ prueba, valla, llegadas: [] }),
  reducir,
  siguiente: ({ prueba, valla, llegadas }) => {
    const cual = buscandoLoRaro(prueba, valla, llegadas)[llegadas.length];
    return cual === undefined ? null : { tipo: 'llega', cual };
  },
  alternativas,
  describir: (accion, { prueba }) => {
    switch (accion.tipo) {
      case 'llega': {
        const suyo = accesoDe(prueba, accion.cual);
        return suyo === undefined
          ? 'Que llegue una petición que no existe'
          : `Llega ${queManda(prueba, suyo)}`;
      }
      case 'prueba':
        return `Lanza la prueba «${NOMBRE_DE_PRUEBA[accion.prueba]}»`;
      case 'valla':
        return accion.valla === 'ninguna'
          ? 'Quita la valla'
          : `Pon la valla ${NOMBRE_DE_VALLA[accion.valla]}`;
      case 'repite':
        return 'Manda otra vez las peticiones';
    }
  },
  narrar: (suceso) => {
    switch (suceso.tipo) {
      case 'llegada':
        return {
          texto: narrarLlegada(suceso),
          categoria: 'ilustracion',
          piezas: [
            suceso.cual,
            'l2',
            // Una lectura no cambia lo que hay en la línea.
            ...(suceso.visto === null ? [`l2/${suceso.variable}`] : []),
            ...(suceso.raro === null ? [] : ['resultado']),
          ],
        };
      case 'espera':
        return {
          texto:
            suceso.por === 'valla'
              ? 'Esa petición no ha salido todavía. La valla espera a que llegue la primera.'
              : 'Esa petición va detrás de otra a la misma línea, y no la puede adelantar.',
          piezas: [suceso.cual],
        };
      case 'ya-estaba':
        return { texto: 'Esa petición ya ha llegado.', piezas: [suceso.cual] };
      case 'no-existe':
        return { texto: 'En esta prueba, ese hilo solo manda una petición.' };
      case 'lanza':
        return {
          texto: `${CON_LA_VALLA[suceso.valla]} ${suceso.raro ? `Sale lo raro, que ${LO_RARO[suceso.prueba]}.` : 'Lleguen como lleguen, no sale lo raro.'}`,
          categoria: 'ilustracion',
        };
      case 'repite':
        return { texto: 'Las peticiones vuelven a estar en camino.' };
    }
  },
  piezas: () => ['uno', 'l2', 'otro', 'casos', 'resultado'],
  examinar,
  invariantes: [
    {
      nombre: 'nada de lo que hace la tarjeta contradice las reglas de PTX',
      seCumple: (estado) =>
        loImpide(
          estado.prueba,
          estado.valla,
          loQueHaVisto(estado.prueba, estado.llegadas),
          primeraValla(estado),
        ) === null,
    },
    {
      nombre: 'las dos peticiones de un hilo llegan como salieron',
      exigible: ({ prueba, valla }) => llegaAlOtro(valla) || prueba === 'dos-veces',
      seCumple: ({ prueba, llegadas }) =>
        accesosDe(prueba).every(
          ({ id, hilo }) =>
            id !== `${hilo}/segunda` ||
            !llegadas.includes(id) ||
            llegadas.slice(0, llegadas.indexOf(id)).includes(`${hilo}/primera`),
        ),
    },
  ],
};

/* — Las escenas ——————————————————————————————————————————————————————————————— */

const haSalido = ({ estado }: Final<Estado>): boolean => saleLoRaro(estado.prueba, estado.llegadas);
const enCuantos = (finales: Finales<Estado>): number => finales.filter(haSalido).length;

const escenas: readonly [
  Escenario<Configuracion, Estado, Accion>,
  ...Escenario<Configuracion, Estado, Accion>[],
] = [
  {
    id: 'aviso',
    titulo: 'El aviso sin la carta',
    invitacion:
      'Toca las peticiones en el orden en que quieras que lleguen, y busca que `otro` vea el aviso nuevo y el dato viejo. Después cambia de valla.',
    configuracion: { prueba: 'aviso', valla: 'ninguna' },
    horizonte: 4,
    fotogramas: [0, 2, 4],
    prediccion: {
      pregunta:
        '¿En cuántos de los 24 órdenes en que pueden llegar las peticiones ve `otro` el aviso nuevo y el dato viejo?',
      opciones: ['En 1', 'En 6', 'En 12', 'En 23'],
      segun: 'todas-las-historias',
      correcta: (finales) => [1, 6, 12, 23].indexOf(enCuantos(finales)),
      explicacion: (finales) =>
        `En ${enCuantos(finales)} de ${finales.length}. Tienen que pasar dos cosas a la vez: que el aviso llegue antes de que lo lean y que el dato llegue después. Cada una se cumple en la mitad de los órdenes. En la tarjeta sale muchísimo menos, ${MEDIDAS.aviso.ninguna} veces de ${enMiles(VECES)}, porque casi siempre llegan como salieron.`,
    },
  },
  {
    id: 'valla-de-bloque',
    titulo: 'Una valla que no llega al otro',
    invitacion:
      'Los dos hilos llevan una valla de ámbito de bloque. Mira hasta dónde llega, y cámbiala después por la de GPU.',
    configuracion: { prueba: 'aviso', valla: 'bloque' },
    horizonte: 4,
    fotogramas: [0, 4],
    prediccion: {
      pregunta: '¿Puede ver `otro` el aviso nuevo y el dato viejo si cada hilo lleva una valla de bloque?',
      opciones: ['No, para eso están las vallas', 'Sí, en los mismos órdenes que sin ellas'],
      segun: 'todas-las-historias',
      correcta: (finales) => (enCuantos(finales) > 0 ? 1 : 0),
      explicacion: (finales) =>
        `Sale en ${enCuantos(finales)} de ${finales.length} órdenes. Los hilos están en bloques distintos, y una valla de bloque solo promete algo a los de su bloque. En la tarjeta salió ${MEDIDAS.aviso.bloque} veces.`,
    },
  },
  {
    id: 'cruce',
    titulo: 'Un cero que no está prohibido',
    invitacion:
      'La tarjeta no lo ha hecho ni una vez con ninguna de las dos vallas de GPU. Cámbialas y busca la flecha que las enlaza: solo está con una.',
    configuracion: { prueba: 'cruce', valla: 'gpu' },
    horizonte: 4,
    fotogramas: [0, 4],
    prediccion: {
      pregunta: '¿Prohíben las reglas de PTX lo raro del cruce si las vallas son `acq_rel` de GPU?',
      opciones: ['Sí, por eso no sale', 'No'],
      segun: 'esta-historia',
      correcta: ([{ estado }]) => (permite(estado.prueba, estado.valla, PRUEBAS[estado.prueba].raro) ? 1 : 0),
      explicacion: ([{ estado }]) =>
        `En la tarjeta ha salido ${MEDIDAS[estado.prueba][estado.valla]} veces, y aun así las reglas lo permiten. Para que dos vallas \`acq_rel\` se enlacen, un hilo tiene que leer lo que el otro ha escrito detrás de la suya. En el cruce, detrás de cada valla solo hay una lectura. Con \`seq_cst\` van siempre en fila, y entonces sí está prohibido.`,
    },
  },
  {
    id: 'en-fila',
    titulo: 'Las vallas, en fila',
    invitacion:
      'Con `seq_cst`, una valla va siempre delante de la otra. Sigue la flecha desde lo que escribe `uno` hasta lo que lee `otro`.',
    configuracion: { prueba: 'cruce', valla: 'gpu-sc' },
    horizonte: 4,
    fotogramas: [0, 3, 4],
  },
  {
    id: 'adelanto',
    titulo: 'Leer lo que aún no se ha escrito',
    invitacion:
      'Cada hilo lee primero y escribe después. Busca que los dos lean lo que el otro escribe al final.',
    configuracion: { prueba: 'adelanto', valla: 'ninguna' },
    horizonte: 4,
    fotogramas: [0, 1, 2, 4],
  },
  {
    id: 'dos-veces',
    titulo: 'La misma variable, dos veces',
    invitacion: 'Busca que `otro` lea primero lo nuevo y después lo viejo.',
    configuracion: { prueba: 'dos-veces', valla: 'ninguna' },
    horizonte: 3,
    fotogramas: [0, 1, 3],
    prediccion: {
      pregunta: '¿Puede `otro` leer lo nuevo y después lo viejo?',
      opciones: ['No, llegue lo que llegue antes', 'Sí, en alguno de los órdenes'],
      segun: 'todas-las-historias',
      correcta: (finales) => (enCuantos(finales) > 0 ? 1 : 0),
      explicacion: (finales) =>
        `No sale en ninguno de los ${finales.length} órdenes. Las dos lecturas van a la misma línea, así que la segunda no adelanta a la primera. Aquí el cero también está en las reglas de PTX, que no dejan ir hacia atrás en una misma variable.`,
    },
  },
];

export const mesaDeLaPruebaDeTornasol: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-prueba-de-tornasol',
    titulo: 'Cuatro pruebas de tornasol en la GPU',
    resumen: 'Dos hilos mandan dos peticiones cada uno, y tú decides en qué orden llegan a la L2.',
    representa: [
      'Las cuatro pruebas del capítulo, con sus accesos `relaxed` y la valla en medio.',
      'Las reglas de PTX que deciden si un resultado está permitido: el orden en cada variable, los enlaces entre vallas y la causalidad.',
      `Cuántas veces salió lo raro en la tarjeta del libro, de ${enMiles(VECES)} en cada caso.`,
    ],
    omite: [
      'Por dónde va cada petición dentro de la tarjeta. Que una adelante a otra por el camino es la explicación más probable de lo que se ve, y no hemos encontrado dónde lo cuenta NVIDIA.',
      'Que unos órdenes son mucho más probables que otros. En la tarjeta las peticiones casi siempre llegan como salieron.',
      'El compilador, que también puede cambiar los accesos de sitio. En estas pruebas se miró el SASS y no lo hacía.',
      'Los accesos corrientes, que se pueden servir de la L1.',
    ],
    fuentes: [{ recurso: '17-2026-nvidia-ptx-isa-9-5', lugar: '§8.7 a §8.10' }],
  },
  motor,
  escenarios: escenas,
};

export default registrar(mesaDeLaPruebaDeTornasol);
