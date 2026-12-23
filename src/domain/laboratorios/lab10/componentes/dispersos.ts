/**
 * Un conjunto disperso por componente, como en EnTT.
 *
 * Cada componente tiene dos arrays densos que van a la par, el de las entidades y el de los valores, y uno
 * disperso que dice, para cada índice de entidad, en qué lugar de los densos está. Poner es añadir al
 * final. Quitar es tapar el hueco con el último.
 */
import { COMPONENTES, NADA, sumar } from './componentes.ts';
import type { Componente, Medidas, Movimiento, Toque } from './componentes.ts';

export interface Conjunto {
  /** Índices de las entidades que lo tienen, sin huecos. */
  readonly densa: readonly number[];
  readonly valores: readonly number[];
  /** Por índice de entidad, su lugar en los densos; `null` si no lo tiene. */
  readonly dispersa: readonly (number | null)[];
}

/** Un grupo dueño de sus conjuntos: las entidades que lo tienen todo van delante, y en el mismo orden en todos. */
export interface Grupo {
  readonly de: readonly Componente[];
  readonly cuantas: number;
}

export interface Dispersos {
  readonly conjuntos: Readonly<Record<Componente, Conjunto>>;
  readonly grupo: Grupo | null;
}

/** Bytes de un índice de entidad en la densa y de un lugar en la dispersa: los de EnTT con entidades de 32 bits. */
export const BYTES_DE_INDICE = 4;

const VACIO: Conjunto = { densa: [], valores: [], dispersa: [] };

export const dispersosVacios = (grupo: readonly Componente[] | null): Dispersos => ({
  conjuntos: { posicion: VACIO, velocidad: VACIO, vida: VACIO, dibujo: VACIO, veneno: VACIO },
  grupo: grupo === null ? null : { de: grupo, cuantas: 0 },
});

export const lugarDe = ({ conjuntos }: Dispersos, componente: Componente, indice: number): number | null =>
  conjuntos[componente].dispersa[indice] ?? null;

const enDispersa = (componente: Componente, indice: number): Toque => ({
  array: `${componente}/dispersa`,
  lugar: indice,
  bytes: BYTES_DE_INDICE,
});
const enDensa = (componente: Componente, lugar: number): Toque => ({
  array: `${componente}/densa`,
  lugar,
  bytes: BYTES_DE_INDICE,
});
const enValores = (componente: Componente, lugar: number, medidas: Medidas): Toque => ({
  array: `${componente}/valores`,
  lugar,
  bytes: medidas[componente],
});

const conConjunto = (dispersos: Dispersos, componente: Componente, nuevo: Conjunto): Dispersos => ({
  ...dispersos,
  conjuntos: { ...dispersos.conjuntos, [componente]: nuevo },
});

/** Una posición con un valor que pone alguien: `with` no deja escribir más allá del final. */
function escribirEn(dispersa: readonly (number | null)[], indice: number, lugar: number | null) {
  const nueva = [...dispersa];
  while (nueva.length <= indice) nueva.push(null);
  nueva[indice] = lugar;
  return nueva;
}

/** Cambia de sitio dos entidades de un conjunto, con sus valores. */
function permutar(
  dispersos: Dispersos,
  componente: Componente,
  [uno, otro]: readonly [number, number],
  medidas: Medidas,
): { readonly dispersos: Dispersos; readonly movimiento: Movimiento } {
  const { densa, valores, dispersa } = dispersos.conjuntos[componente];
  const [deUno, deOtro] = [densa[uno], densa[otro]];
  const [suyo, ajeno] = [valores[uno], valores[otro]];
  if (uno === otro || deUno === undefined || deOtro === undefined) return { dispersos, movimiento: NADA };
  if (suyo === undefined || ajeno === undefined) return { dispersos, movimiento: NADA };
  return {
    dispersos: conConjunto(dispersos, componente, {
      densa: densa.with(uno, deOtro).with(otro, deUno),
      valores: valores.with(uno, ajeno).with(otro, suyo),
      dispersa: dispersa.with(deUno, otro).with(deOtro, uno),
    }),
    movimiento: {
      copias: 2,
      bytes: 2 * medidas[componente],
      toques: [uno, otro].flatMap((lugar, cual) => [
        enDensa(componente, lugar),
        enDispersa(componente, cual === 0 ? deUno : deOtro),
        enValores(componente, lugar, medidas),
      ]),
    },
  };
}

/** Lleva una entidad a un lugar en todos los conjuntos de un grupo. */
function llevarEnElGrupo(
  dispersos: Dispersos,
  { de }: Grupo,
  indice: number,
  lugar: number,
  medidas: Medidas,
): { readonly dispersos: Dispersos; readonly movimiento: Movimiento } {
  let actual = dispersos;
  const movimientos: Movimiento[] = [];
  for (const componente of de) {
    const { dispersos: despues, movimiento } = permutar(
      actual,
      componente,
      [lugar, lugarDe(actual, componente, indice) ?? lugar],
      medidas,
    );
    actual = despues;
    movimientos.push({
      ...movimiento,
      toques: [enDispersa(componente, indice), ...movimiento.toques],
    });
  }
  return { dispersos: actual, movimiento: sumar(...movimientos) };
}

export interface Hecho {
  readonly dispersos: Dispersos;
  readonly movimiento: Movimiento;
  /** En qué lugar se ha escrito lo que se pone, antes de entrar en el grupo, o de cuál se ha quitado. */
  readonly lugar: number;
  /** La entidad que ha tapado el hueco al quitar. */
  readonly tapa: number | null;
  /** Si la entidad ha entrado en el grupo o ha salido de él, y lo que se ha movido para eso. */
  readonly enElGrupo: Movimiento | null;
}

/** Pone un componente a una entidad que no lo tiene. */
export function poner(
  antes: Dispersos,
  { indice, componente, valor }: { indice: number; componente: Componente; valor: number },
  medidas: Medidas,
): Hecho {
  const { densa, valores, dispersa } = antes.conjuntos[componente];
  const lugar = densa.length;
  const conEl = conConjunto(antes, componente, {
    densa: [...densa, indice],
    valores: [...valores, valor],
    dispersa: escribirEn(dispersa, indice, lugar),
  });
  const escrito: Movimiento = {
    ...NADA,
    toques: [
      enDispersa(componente, indice),
      enDensa(componente, lugar),
      enValores(componente, lugar, medidas),
    ],
  };
  const { grupo } = conEl;
  if (!grupo?.de.includes(componente)) {
    return { dispersos: conEl, movimiento: escrito, lugar, tapa: null, enElGrupo: null };
  }
  const otros = grupo.de.filter((uno) => uno !== componente);
  const mirar: Movimiento = { ...NADA, toques: otros.map((uno) => enDispersa(uno, indice)) };
  if (!otros.every((uno) => lugarDe(conEl, uno, indice) !== null)) {
    return { dispersos: conEl, movimiento: sumar(escrito, mirar), lugar, tapa: null, enElGrupo: null };
  }
  const { dispersos, movimiento } = llevarEnElGrupo(conEl, grupo, indice, grupo.cuantas, medidas);
  return {
    dispersos: { ...dispersos, grupo: { ...grupo, cuantas: grupo.cuantas + 1 } },
    movimiento: sumar(escrito, mirar, movimiento),
    lugar,
    tapa: null,
    enElGrupo: movimiento,
  };
}

/** Saca del grupo a una entidad que esté en él: la cambia por la última de las que están. */
function sacarDelGrupo(antes: Dispersos, componente: Componente, indice: number, medidas: Medidas) {
  const { grupo } = antes;
  const [primero] = grupo?.de ?? [];
  if (grupo === null || primero === undefined || !grupo.de.includes(componente)) {
    return { dispersos: antes, enElGrupo: null };
  }
  const lugar = lugarDe(antes, primero, indice);
  if (lugar === null || lugar >= grupo.cuantas) return { dispersos: antes, enElGrupo: null };
  const ultima = grupo.cuantas - 1;
  const { dispersos, movimiento } = llevarEnElGrupo(antes, grupo, indice, ultima, medidas);
  return { dispersos: { ...dispersos, grupo: { ...grupo, cuantas: ultima } }, enElGrupo: movimiento };
}

/** Quita un componente a una entidad que lo tiene. */
export function quitar(
  antes: Dispersos,
  { indice, componente }: { indice: number; componente: Componente },
  medidas: Medidas,
): Hecho {
  const { dispersos: fuera, enElGrupo } = sacarDelGrupo(antes, componente, indice, medidas);
  const { densa, valores, dispersa } = fuera.conjuntos[componente];
  const lugar = dispersa[indice] ?? null;
  const ultima = densa.at(-1);
  const valor = valores.at(-1);
  if (lugar === null || ultima === undefined || valor === undefined) {
    return { dispersos: antes, movimiento: NADA, lugar: 0, tapa: null, enElGrupo: null };
  }
  const final = densa.length - 1;
  const quitado: Movimiento = {
    copias: lugar === final ? 0 : 1,
    bytes: lugar === final ? 0 : medidas[componente],
    toques: [
      enDispersa(componente, indice),
      enDensa(componente, final),
      ...(lugar === final
        ? []
        : [
            enDensa(componente, lugar),
            enValores(componente, final, medidas),
            enValores(componente, lugar, medidas),
            enDispersa(componente, ultima),
          ]),
    ],
  };
  return {
    dispersos: conConjunto(fuera, componente, {
      densa: densa.with(lugar, ultima).slice(0, final),
      valores: valores.with(lugar, valor).slice(0, final),
      dispersa: dispersa.with(ultima, lugar).with(indice, null),
    }),
    movimiento: sumar(enElGrupo ?? NADA, quitado),
    lugar,
    tapa: lugar === final ? null : ultima,
    enElGrupo,
  };
}

/** Una entidad por la que pasa la consulta. */
export interface VisitaDispersa {
  readonly indice: number;
  readonly lugar: number;
  /** Los conjuntos a los que se ha preguntado si la tienen, y lo que han dicho. */
  readonly preguntas: readonly { readonly componente: Componente; readonly esta: boolean }[];
  readonly encaja: boolean;
  readonly toques: readonly Toque[];
}

/** El conjunto que lleva la consulta: el más corto, y con el mismo largo, el primero que se pidió. */
export function quienLlevaLaConsulta({ conjuntos }: Dispersos, de: readonly Componente[]): Componente {
  const [primero = COMPONENTES[0], ...otros] = de;
  return otros.reduce(
    (lleva, uno) => (conjuntos[uno].densa.length < conjuntos[lleva].densa.length ? uno : lleva),
    primero,
  );
}

const mismoConjunto = (unos: readonly Componente[], otros: readonly Componente[]): boolean =>
  unos.length === otros.length && unos.every((uno) => otros.includes(uno));

/** El grupo, si es dueño justo de lo que se consulta. */
export const grupoPara = ({ grupo }: Dispersos, de: readonly Componente[]): Grupo | null =>
  grupo !== null && mismoConjunto(grupo.de, de) ? grupo : null;

/**
 * Por dónde pasa una consulta. Va del final al principio, como EnTT. Con un grupo solo pasa por las que
 * encajan y no pregunta nada; sin él, recorre el conjunto más corto y pregunta a los demás.
 */
export function visitasEnDispersos(
  dispersos: Dispersos,
  de: readonly Componente[],
  medidas: Medidas,
): readonly VisitaDispersa[] {
  const grupo = grupoPara(dispersos, de);
  const lleva = grupo?.de[0] ?? quienLlevaLaConsulta(dispersos, de);
  const { densa } = dispersos.conjuntos[lleva];
  return densa
    .slice(0, grupo?.cuantas ?? densa.length)
    .map((indice, lugar): VisitaDispersa => {
      if (grupo !== null) {
        return {
          indice,
          lugar,
          preguntas: [],
          encaja: true,
          toques: [enDensa(lleva, lugar), ...grupo.de.map((uno) => enValores(uno, lugar, medidas))],
        };
      }
      // En cuanto uno dice que no, a los demás ya no se les pregunta.
      const preguntas: { componente: Componente; esta: boolean }[] = [];
      for (const componente of de) {
        if (componente === lleva) continue;
        const esta = lugarDe(dispersos, componente, indice) !== null;
        preguntas.push({ componente, esta });
        if (!esta) break;
      }
      const encaja = preguntas.every(({ esta }) => esta);
      return {
        indice,
        lugar,
        preguntas,
        encaja,
        toques: [
          enDensa(lleva, lugar),
          ...preguntas.map(({ componente }) => enDispersa(componente, indice)),
          ...(encaja ? de.map((uno) => enValores(uno, lugarDe(dispersos, uno, indice) ?? 0, medidas)) : []),
        ],
      };
    })
    .toReversed();
}
