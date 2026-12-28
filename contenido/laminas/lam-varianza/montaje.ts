/**
 * Tres mesas, una por regla. En cada una hay una ranura y una barra. La ranura es lo que alguien exige, y mide `'a`. La barra
 * es un `&'static str`, que dura más y es más larga. En la primera, la ranura está abierta por un lado y la barra entra, aunque
 * sobresalga. La de en medio tiene un tope, porque por ahí se puede escribir, y la barra se queda montada en él.
 *
 * En negro va lo que das. En las dos primeras es la barra. En la última es la función con su ranura, y la barra es lo que le
 * van a dar después. Por eso ahí conviene pedir poco.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, enCuesta, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

/* ---- Los grupos y los pasos ---- */

interface Grupo {
  readonly id: 'pasa-igual' | 'solo-el-mismo' | 'al-reves';
  /** Cuánto tiene que durar lo que se da, comparado con lo que se pide. */
  readonly signo: string;
  readonly casos: readonly (readonly [id: string, dice: string])[];
  /** Lo que exige la ranura. */
  readonly pide: string;
  readonly conTope: boolean;
  /** Lo que das es la barra, o es la ranura. */
  readonly das: 'barra' | 'ranura';
}
const GRUPOS: readonly Grupo[] = [
  {
    id: 'pasa-igual',
    signo: '≥',
    casos: [
      ['compartida', "&'a T"],
      ['caja', 'Box<T>'],
      ['resultado', 'fn() -> T'],
    ],
    pide: "&'a str",
    conTope: false,
    das: 'barra',
  },
  {
    id: 'solo-el-mismo',
    signo: '=',
    casos: [
      ['exclusiva', "&'a mut T"],
      ['celda', 'Cell<T>'],
      ['puntero-mut', '*mut T'],
    ],
    pide: "&'a str",
    conTope: true,
    das: 'barra',
  },
  {
    id: 'al-reves',
    signo: '≤',
    casos: [['parametro', 'fn(T)']],
    pide: "fn(&'a str)",
    conTope: false,
    das: 'ranura',
  },
];
const RECORRIDOS = {
  'mirar-o-escribir': ['compartida', 'exclusiva', 'celda', 'caja'],
  'las-funciones': ['resultado', 'parametro'],
} as const;
export interface Estado {
  readonly toca: (typeof RECORRIDOS)[keyof typeof RECORRIDOS][number] | null;
}
export const REPOSO: Estado = { toca: null };
export const estadoDelPaso = pasosDe<Estado>({
  'mirar-o-escribir': RECORRIDOS['mirar-o-escribir'].map((toca) => ({ toca })),
  'las-funciones': RECORRIDOS['las-funciones'].map((toca) => ({ toca })),
}) satisfies EstadoDelPaso<Estado>;
/** Al hablar de un caso se enciende también, a medias, lo que pasa en su mesa. */
const luzDelGrupo = ({ casos }: Grupo, { toca }: Estado): number =>
  casos.some(([id]) => id === toca) ? 0.35 : 0;

/* ---- Las mesas ---- */

const ANCHO = 26;
const [IZQUIERDA, FONDO_DE_NOMBRES] = [-12.8, 2.05] as const;
/** La de en medio tiene más sitio, porque su barra se levanta y taparía los nombres. */
const FONDO_DE_RANURA = [2.95, 4.15, 2.95] as const;
/** Dónde empieza cada mesa, y al final, dónde acaba la última. */
const EMPIEZAN = FONDO_DE_RANURA.reduce<readonly number[]>(
  (van, ranura) => [...van, (van.at(-1) ?? 0) + FONDO_DE_NOMBRES + ranura],
  [0],
);
const [BAJA, ENTRE_MESAS, PIE] = [0.55, 1.2, 5] as const;
const DETRAS = -(EMPIEZAN.at(-1) ?? 0) / 2;
/** Un punto de la fila de los nombres o de la de la ranura. `atras` es lo que hay hasta su borde de delante. */
const enLaMesa = (cual: number, fila: 'nombres' | 'ranura', x: number, atras = 0.15): V3 => {
  const empieza = DETRAS + (EMPIEZAN[cual] ?? 0);
  const delante = FONDO_DE_NOMBRES + (fila === 'nombres' ? 0 : (FONDO_DE_RANURA[cual] ?? 0));
  return [x, PIE - cual * (BAJA + ENTRE_MESAS) - (fila === 'nombres' ? 0 : BAJA), empieza + delante - atras];
};
const lasMesas: readonly Solido[] = GRUPOS.flatMap(({ id }, cual) =>
  (['nombres', 'ranura'] as const).map((fila) => {
    const fondo = fila === 'nombres' ? FONDO_DE_NOMBRES : (FONDO_DE_RANURA[cual] ?? 0);
    const [x, y, z] = enLaMesa(cual, fila, 0, fondo / 2);
    return caja(`mesa/${id}/${fila}`, id, [x, 0, z], [ANCHO, y, fondo], 'carton', {
      tono: cual === 1 ? -0.3 : 0.1,
    });
  }),
);

/* ---- Lo que se lee ---- */

const CUERPO = 1.3;
const ALTO = 1.6;
/** Lo de atrás queda más lejos y va algo más grande, para que en un móvil se lea igual. */
const VECES = [1.1, 1, 1] as const;
const paraLeer = (texto: string, veces: number): number =>
  (Array.from(texto).length * 0.62 * CUERPO + 0.35) * veces;
const SUBE: Mas = { aparte: [0, 1.3, 0] };
/** Una ficha en cuesta. `izquierda` es su esquina de delante. */
const ficha = (
  id: string,
  pieza: string,
  [izquierda, y, z]: V3,
  { dice, material = 'papel', veces, luz }: { dice: string; material?: Material; veces: number; luz: number },
): Solido =>
  enCuesta(
    caja(
      id,
      pieza,
      [izquierda + paraLeer(dice, veces) / 2, y, z],
      [paraLeer(dice, veces) - 0.05, 0.25, ALTO * veces],
      material,
      {
        impresos: [letra(dice, CUERPO * veces, [0, 0], material === 'papel' ? {} : { tinta: 'claro' })],
        luz,
        ...SUBE,
      },
    ),
  );

function losNombres(grupo: Grupo, cual: number, { toca }: Estado): readonly Solido[] {
  const veces = VECES[cual] ?? 1;
  let izquierda = IZQUIERDA + paraLeer(grupo.signo, veces) + 0.9;
  return [
    ficha(`signo/${grupo.id}`, grupo.id, enLaMesa(cual, 'nombres', IZQUIERDA), {
      dice: grupo.signo,
      material: 'laca',
      veces,
      luz: 0,
    }),
    ...grupo.casos.map(([id, dice]) => {
      const suya = ficha(id, id, enLaMesa(cual, 'nombres', izquierda), {
        dice,
        veces,
        luz: toca === id ? 1 : 0,
      });
      izquierda += paraLeer(dice, veces) + 0.5;
      return suya;
    }),
  ];
}

/* ---- La ranura y la barra ---- */

const LARGA = "&'static str";
/** Lo que miden la vida que se pide y la que tiene la barra, que llega hasta el final del programa. */
const [CORTO, LARGO] = [8.6, 14.2] as const;
const [GRUESO, HONDO, BORDE] = [0.7, 1.95, 0.28] as const;
const ALTO_DEL_TOPE = 1.1;

function laRanura(grupo: Grupo, cual: number, estado: Estado): readonly Solido[] {
  const { id, pide, conTope, das } = grupo;
  const luz = luzDelGrupo(grupo, estado);
  const veces = VECES[cual] ?? 1;
  const [deLaRanura, deLaBarra]: readonly Material[] =
    das === 'barra' ? ['papel', 'resina'] : ['resina', 'papel'];
  const empieza = IZQUIERDA + paraLeer(pide, veces) + 0.5;
  const [, y, z] = enLaMesa(cual, 'ranura', 0, 0.3 + BORDE + HONDO / 2);
  const mas: Mas = { luz, ...SUBE };
  const borde = (cualBorde: string, x: number, dz: number, mide: V3): Solido =>
    caja(`ranura/${id}/${cualBorde}`, id, [x, y, z + dz], mide, deLaRanura ?? 'papel', mas);
  const alLado = HONDO / 2 + BORDE / 2 + 0.04;
  // Con tope, la barra se apoya por la izquierda en el fondo y por la derecha en él.
  const inclinada = conTope ? Math.atan((ALTO_DEL_TOPE - 0.1) / CORTO) : 0;
  const medio = LARGO / 2;
  return [
    ficha(`pide/${id}`, id, enLaMesa(cual, 'ranura', IZQUIERDA, 0.5), {
      dice: pide,
      material: das === 'ranura' ? 'resina' : 'papel',
      veces,
      luz,
    }),
    borde('fondo', empieza + CORTO / 2, 0, [CORTO, 0.1, HONDO]),
    borde('delante', empieza + CORTO / 2, alLado, [CORTO, 0.62, BORDE]),
    borde('detras', empieza + CORTO / 2, -alLado, [CORTO, 0.62, BORDE]),
    borde('principio', empieza - BORDE / 2, 0, [BORDE, 0.62, HONDO + 2 * BORDE + 0.08]),
    ...(conTope
      ? [borde('tope', empieza + CORTO + BORDE / 2, 0, [BORDE, ALTO_DEL_TOPE, HONDO + 2 * BORDE + 0.08])]
      : []),
    caja(
      `barra/${id}`,
      id,
      [empieza + 0.12 + medio * Math.cos(inclinada), y + 0.12 + medio * Math.sin(inclinada), z],
      [LARGO, GRUESO, HONDO - 0.08],
      deLaBarra ?? 'resina',
      {
        ...(conTope && { giro: [0, 0, (inclinada * 180) / Math.PI] }),

        impresos: [letra(LARGA, 1.85, [0, 0], das === 'barra' ? { tinta: 'claro' } : {})],
        ...mas,
      },
    ),
  ];
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...lasMesas,
  ...GRUPOS.flatMap((grupo, cual) => [...losNombres(grupo, cual, estado), ...laRanura(grupo, cual, estado)]),
];

const { pose } = conCamara(solidosDe(REPOSO), { grados: -10, altura: 50 });
export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose, solidos: solidosDe(estado) });
