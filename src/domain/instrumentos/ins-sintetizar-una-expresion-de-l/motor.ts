/** Busca una expresión de L que dé lo que piden unos ejemplos, probándolas todas de la más corta a la más larga. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Motor, PiezaViva, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { CANDIDATAS, calcular, enL, escribir } from './expresion.ts';
import type { Expresion } from './expresion.ts';

export interface Configuracion {
  /** La expresión que alguien tenía en la cabeza. El buscador solo ve los ejemplos. */
  readonly objetivo: Expresion;
  /** Los números de los ejemplos con los que se empieza. */
  readonly ejemplos: readonly number[];
  /** Si al encontrar un número en el que no coinciden lo añade a los ejemplos y sigue buscando. */
  readonly aprende: boolean;
  /** Cuántas expresiones se prueban en cada paso como mucho. */
  readonly lote: number;
}

export interface Ejemplo {
  readonly x: number;
  readonly sale: number;
}

export interface Revision {
  readonly coinciden: number;
  /** El número más cercano a cero en el que no dan lo mismo, si hay alguno. */
  readonly distinto: number | null;
}

export interface Estado extends Omit<Configuracion, 'ejemplos'> {
  readonly ejemplos: readonly Ejemplo[];
  /** Cuántas expresiones se han probado ya. La siguiente es la que está en ese lugar. */
  readonly probadas: number;
  readonly encontrada: Expresion | null;
  readonly revision: Revision | null;
  readonly acabado: boolean;
}

export type Accion = { readonly tipo: 'sigue' } | { readonly tipo: 'ejemplo' | 'quita'; readonly x: number };

type PorQueNo = 'repetido' | 'fuera' | 'no-esta' | 'es-el-unico';

export type Suceso = (
  | { readonly tipo: 'descarta'; readonly cuantas: number; readonly ultima: string }
  | { readonly tipo: 'encuentra'; readonly escrita: string; readonly probadas: number }
  | { readonly tipo: 'es-la-buena'; readonly escrita: string }
  | {
      readonly tipo: 'se-parece';
      readonly escrita: string;
      readonly coinciden: number;
      readonly x: number;
      readonly da: number;
      readonly debia: number;
      readonly aprende: boolean;
    }
  | { readonly tipo: 'se-acaban'; readonly probadas: number }
  | {
      readonly tipo: 'ejemplo-nuevo';
      readonly x: number;
      readonly sale: number;
      readonly tira: string | null;
    }
  | { readonly tipo: 'ejemplo-menos'; readonly x: number }
  | { readonly tipo: 'no-sirve'; readonly motivo: PorQueNo }
  | { readonly tipo: 'nada-que-hacer' }
) & { readonly piezas: readonly IdPieza[] };

/** La comprobación final mira todos los enteros de aquí al mismo con el signo cambiado. */
export const LEJOS = 1000;
export const COMPROBADOS = 2 * LEJOS + 1;

const cumple = (expresion: Expresion, ejemplos: readonly Ejemplo[]): boolean =>
  ejemplos.every(({ x, sale }) => calcular(expresion, x) === sale);

function revisar(expresion: Expresion, objetivo: Expresion): Revision {
  let coinciden = 0;
  let distinto: number | null = null;
  for (let lejos = 0; lejos <= LEJOS; lejos += 1)
    for (const x of lejos === 0 ? [0] : [lejos, -lejos])
      if (calcular(expresion, x) === calcular(objetivo, x)) coinciden += 1;
      else distinto ??= x;
  return { coinciden, distinto };
}

const RAICES = ['ejemplos', 'candidatas', 'encontrada'] as const;
const idDeEjemplo = (x: number): IdPieza => `ejemplos/${x < 0 ? `menos-${-x}` : String(x)}`;

function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  const { ejemplos, probadas, encontrada, revision } = estado;
  const base = { id, padre: null, partes: [], relaciones: [] };
  switch (id) {
    case 'ejemplos':
      return {
        ...base,
        nombre: 'Los ejemplos',
        valor: `${ejemplos.length} ${ejemplos.length === 1 ? 'número' : 'números'}`,
        explicacion: 'Es todo lo que sabe el buscador de lo que se le pide.',
        partes: ejemplos.map(({ x }) => idDeEjemplo(x)),
        relaciones: [
          { tipo: 'controla', hacia: 'candidatas', explicacion: 'La que falla en uno se descarta.' },
        ],
      };
    case 'candidatas': {
      const siguiente = CANDIDATAS[probadas];
      return {
        ...base,
        nombre: 'Expresiones probadas',
        valor: `${probadas} de ${CANDIDATAS.length}`,
        explicacion:
          siguiente === undefined
            ? 'Se han probado todas las que tienen cuatro números o menos.'
            : `Van de la más corta a la más larga. La siguiente es \`${escribir(siguiente)}\`.`,
        relaciones: [
          { tipo: 'alimenta', hacia: 'encontrada', explicacion: 'Se queda la primera que acierta todos.' },
        ],
      };
    }
    case 'encontrada':
      return {
        ...base,
        nombre: 'La que ha encontrado',
        valor: encontrada === null ? 'ninguna' : `\`${escribir(encontrada)}\``,
        explicacion:
          encontrada === null
            ? 'Todavía no hay ninguna que acierte todos los ejemplos.'
            : 'Acierta todos los ejemplos, y no hay ninguna más corta que lo haga.',
        partes: revision === null ? [] : ['encontrada/revision'],
      };
    case 'encontrada/revision':
      return revision === null
        ? null
        : {
            ...base,
            padre: 'encontrada',
            nombre: 'En cuántos números coincide',
            valor: `${revision.coinciden} de ${COMPROBADOS}`,
            explicacion: `Se compara con lo que se quería en todos los enteros de −${LEJOS} a ${LEJOS}.`,
          };
    default: {
      const ejemplo = ejemplos.find(({ x }) => idDeEjemplo(x) === id);
      return ejemplo === undefined
        ? null
        : {
            ...base,
            padre: 'ejemplos',
            nombre: `Con \`x\` igual a ${ejemplo.x}`,
            valor: String(ejemplo.sale),
            explicacion: 'Es lo que tiene que salir.',
          };
    }
  }
}

const todas = (estado: Estado): readonly IdPieza[] =>
  RAICES.flatMap((id) => [id, ...(examinar(estado, id)?.partes ?? [])]);
const cambiadas = (antes: Estado, ahora: Estado): readonly IdPieza[] =>
  [...new Set([...todas(ahora), ...todas(antes)])].filter((id) =>
    haCambiado(examinar(antes, id), examinar(ahora, id)),
  );

function buscar(antes: Estado): Transicion<Estado, Suceso> {
  const hasta = Math.min(antes.probadas + antes.lote, CANDIDATAS.length);
  for (let lugar = antes.probadas; lugar < hasta; lugar += 1) {
    const candidata = CANDIDATAS[lugar];
    if (candidata !== undefined && cumple(candidata, antes.ejemplos)) {
      const estado: Estado = { ...antes, probadas: lugar + 1, encontrada: candidata };
      const piezas = cambiadas(antes, estado);
      const escrita = escribir(candidata);
      return { estado, sucesos: [{ tipo: 'encuentra', escrita, probadas: lugar + 1, piezas }] };
    }
  }
  const acabado = hasta >= CANDIDATAS.length;
  const estado: Estado = { ...antes, probadas: hasta, acabado };
  const piezas: readonly IdPieza[] = ['candidatas'];
  if (acabado) return { estado, sucesos: [{ tipo: 'se-acaban', probadas: hasta, piezas }] };
  const ultima = CANDIDATAS[hasta - 1];
  return {
    estado,
    sucesos: [
      {
        tipo: 'descarta',
        cuantas: hasta - antes.probadas,
        ultima: ultima === undefined ? '' : escribir(ultima),
        piezas,
      },
    ],
  };
}

function comprobar(antes: Estado, encontrada: Expresion): Transicion<Estado, Suceso> {
  const revision = revisar(encontrada, antes.objetivo);
  const escrita = escribir(encontrada);
  const { distinto, coinciden } = revision;
  if (distinto === null) {
    const estado: Estado = { ...antes, revision, acabado: true };
    return { estado, sucesos: [{ tipo: 'es-la-buena', escrita, piezas: cambiadas(antes, estado) }] };
  }
  const debia = calcular(antes.objetivo, distinto);
  const estado: Estado = antes.aprende
    ? {
        ...antes,
        ejemplos: [...antes.ejemplos, { x: distinto, sale: debia }],
        encontrada: null,
        revision: null,
      }
    : { ...antes, revision, acabado: true };
  return {
    estado,
    sucesos: [
      {
        tipo: 'se-parece',
        escrita,
        coinciden,
        x: distinto,
        da: calcular(encontrada, distinto),
        debia,
        aprende: antes.aprende,
        piezas: cambiadas(antes, estado),
      },
    ],
  };
}

/** Sin él, alguna de las que se descartaron podría valer: se vuelve a la primera. */
function quitar(antes: Estado, x: number): Transicion<Estado, Suceso> {
  const ejemplos = antes.ejemplos.filter((ejemplo) => ejemplo.x !== x);
  const motivo = ejemplos.length === antes.ejemplos.length ? 'no-esta' : 'es-el-unico';
  if (motivo === 'no-esta' || ejemplos.length === 0)
    return { estado: antes, sucesos: [{ tipo: 'no-sirve', motivo, piezas: ['ejemplos'] }] };
  const estado: Estado = {
    ...antes,
    ejemplos,
    probadas: 0,
    encontrada: null,
    revision: null,
    acabado: false,
  };
  return { estado, sucesos: [{ tipo: 'ejemplo-menos', x, piezas: cambiadas(antes, estado) }] };
}

const vale = ({ ejemplos }: Estado, x: number): 'repetido' | 'fuera' | null =>
  !Number.isInteger(x) || Math.abs(x) > LEJOS
    ? 'fuera'
    : ejemplos.some((ejemplo) => ejemplo.x === x)
      ? 'repetido'
      : null;

function anadir(antes: Estado, x: number): Transicion<Estado, Suceso> {
  const motivo = vale(antes, x);
  if (motivo !== null)
    return { estado: antes, sucesos: [{ tipo: 'no-sirve', motivo, piezas: ['ejemplos'] }] };
  const sale = calcular(antes.objetivo, x);
  const ejemplos = [...antes.ejemplos, { x: x === 0 ? 0 : x, sale }];
  const sigueValiendo = antes.encontrada !== null && cumple(antes.encontrada, ejemplos);
  const tira = antes.encontrada === null || sigueValiendo ? null : escribir(antes.encontrada);
  // Las que ya se han descartado fallaban en algún ejemplo que sigue estando, así que no hay que volver a ellas.
  const estado: Estado = {
    ...antes,
    ejemplos,
    ...(sigueValiendo
      ? {}
      : { encontrada: null, revision: null, acabado: antes.probadas >= CANDIDATAS.length }),
  };
  return {
    estado,
    sucesos: [{ tipo: 'ejemplo-nuevo', x, sale, tira, piezas: cambiadas(antes, estado) }],
  };
}

function reducir(estado: Estado, accion: Accion): Transicion<Estado, Suceso> {
  if (accion.tipo === 'ejemplo') return anadir(estado, accion.x);
  if (accion.tipo === 'quita') return quitar(estado, accion.x);
  if (estado.acabado) return { estado, sucesos: [{ tipo: 'nada-que-hacer', piezas: ['encontrada'] }] };
  return estado.encontrada === null ? buscar(estado) : comprobar(estado, estado.encontrada);
}

function describir(accion: Accion, estado: Estado): string {
  if (accion.tipo === 'ejemplo')
    return vale(estado, accion.x) === null
      ? `Añade un ejemplo, lo que sale con ${accion.x}`
      : 'Ese ejemplo no se puede añadir';
  if (accion.tipo === 'quita') return `Quita el ejemplo de ${accion.x}`;
  if (estado.acabado) return 'No queda nada por hacer';
  return estado.encontrada === null
    ? 'Sigue probando expresiones'
    : `Comprueba \`${escribir(estado.encontrada)}\` con ${COMPROBADOS} números`;
}

const NO_SIRVE: Readonly<Record<PorQueNo, string>> = {
  repetido: 'Ese ejemplo ya está.',
  fuera: `Hace falta un entero de −${LEJOS} a ${LEJOS}.`,
  'no-esta': 'Ese ejemplo no está.',
  'es-el-unico': 'Sin ningún ejemplo valdría cualquiera. Añade otro antes de quitarlo.',
};

function narrar(suceso: Suceso): string {
  switch (suceso.tipo) {
    case 'descarta':
      return `Otras ${suceso.cuantas} expresiones, y todas fallan en algún ejemplo. La última era \`${suceso.ultima}\`.`;
    case 'encuentra':
      return `La número ${suceso.probadas} acierta todos los ejemplos. Es \`${suceso.escrita}\`.`;
    case 'es-la-buena':
      return `\`${suceso.escrita}\` da lo que se quería en los ${COMPROBADOS} números.`;
    case 'se-parece':
      return `\`${suceso.escrita}\` coincide con lo que se quería en ${suceso.coinciden} de ${COMPROBADOS} números. Con ${suceso.x} da ${suceso.da}, y tenía que dar ${suceso.debia}.${
        suceso.aprende ? ' Se añade a los ejemplos.' : ''
      }`;
    case 'se-acaban':
      return `Se han probado las ${suceso.probadas} y ninguna acierta. Haría falta una más larga.`;
    case 'ejemplo-nuevo':
      return `Con ${suceso.x} tiene que salir ${suceso.sale}.${
        suceso.tira === null ? '' : ` \`${suceso.tira}\` no lo da, así que se sigue buscando.`
      }`;
    case 'ejemplo-menos':
      return `Ya no se le dice qué sale con ${suceso.x}. Se vuelve a empezar por la más corta.`;
    case 'no-sirve':
      return NO_SIRVE[suceso.motivo];
    case 'nada-que-hacer':
      return 'La búsqueda ha acabado. Puedes añadir un ejemplo.';
  }
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-sintetizar-una-expresion-de-l',
  iniciar: ({ ejemplos, ...resto }) => ({
    ...resto,
    ejemplos: ejemplos.map((x) => ({ x, sale: calcular(resto.objetivo, x) })),
    probadas: 0,
    encontrada: null,
    revision: null,
    acabado: false,
  }),
  reducir,
  siguiente: ({ acabado }) => (acabado ? null : { tipo: 'sigue' }),
  describir,
  narrar: (suceso) => ({ texto: narrar(suceso), piezas: suceso.piezas }),
  piezas: () => RAICES,
  examinar,
  invariantes: [
    {
      nombre: 'los ejemplos dicen lo que daría la expresión que se quería',
      seCumple: ({ ejemplos, objetivo }) => cumple(objetivo, ejemplos),
    },
    {
      nombre: 'la que se ha encontrado acierta todos los ejemplos, también en el intérprete de L',
      seCumple: ({ encontrada, ejemplos }) =>
        encontrada === null || ejemplos.every(({ x, sale }) => enL(escribir(encontrada), x) === String(sale)),
    },
    {
      nombre: 'es la última que se ha probado',
      seCumple: ({ encontrada, probadas }) => {
        const ultima = CANDIDATAS[probadas - 1];
        return encontrada === null || (ultima !== undefined && escribir(ultima) === escribir(encontrada));
      },
    },
    {
      nombre: 'cuando se da por buena, lo es en todos los números que se comprueban',
      seCumple: ({ encontrada, revision, objetivo }) =>
        revision === null ||
        (encontrada !== null && revisar(encontrada, objetivo).coinciden === revision.coinciden),
    },
  ],
};
