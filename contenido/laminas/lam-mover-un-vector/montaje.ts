/**
 * El bloque de los números, que no se mueve en ningún paso, y encima los dos vectores, que son tres palabras cada uno. Lo
 * que cambia de sitio son las flechas: salen de `a` y acaban saliendo de `b`. Delante, aplastado contra la mesa, el
 * bloque que habría pedido una copia.
 *
 * Los tres punteros son los de la biblioteca de GCC. El vector se ha creado de una vez y está lleno, así que dos de ellos
 * señalan al mismo sitio.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { bandeja, caja, conCamara, flecha, letra, pasosDe, tarjeta } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

type Mira =
  | 'bloque'
  | 'origen'
  | 'destino'
  | 'copia'
  | 'origen/principio'
  | 'destino/principio'
  | 'destino/final'
  | 'destino/tope';

export interface Estado {
  readonly mira: Mira | null;
  /** Cuántas de las tres direcciones ha copiado ya `b`. */
  readonly copiadas: 0 | 1 | 2 | 3;
  /** En `a` ya hay tres nulos. */
  readonly vacio: boolean;
}

export const REPOSO: Estado = { mira: null, copiadas: 3, vacio: true };
export const estadoDelPaso = pasosDe<Estado>({
  mover: [
    { mira: 'bloque', copiadas: 0, vacio: false },
    { mira: 'origen', copiadas: 0, vacio: false },
    { mira: 'destino/principio', copiadas: 1, vacio: false },
    { mira: 'destino/final', copiadas: 2, vacio: false },
    { mira: 'destino/tope', copiadas: 3, vacio: false },
    { mira: 'origen/principio', copiadas: 3, vacio: true },
    { mira: 'destino', copiadas: 3, vacio: true },
    { mira: 'copia', copiadas: 3, vacio: true },
  ],
}) satisfies EstadoDelPaso<Estado>;

const SUELO = 0.4;
/** Lo que mide de alto algo que está, y lo que queda en la mesa de lo que no. */
const ALTO = 1.3;
const HUELLA = 0.06;

const PALABRAS = ['principio', 'final', 'tope'] as const;
const PALABRA = { ancho: 5.7, paso: 5.8, fondo: 3.8 } as const;
const VECTORES = {
  origen: { x: -10.9, nombre: 'a' },
  destino: { x: 10.9, nombre: 'b' },
} as const;
type Vector = keyof typeof VECTORES;
const Z = { vectores: -4.6, bloque: 4.6, copia: 10.2 } as const;

const xDePalabra = (vector: Vector, i: number): number => VECTORES[vector].x + 1.35 + (i - 1) * PALABRA.paso;

/** El bloque ocupa todo el ancho, y sus dos extremos es adonde llevan las flechas. */
const LARGO = 41;
const CELDA = { lado: 0.72, paso: 0.8, filas: 3 } as const;
const COLUMNAS = Math.floor((LARGO - 0.6) / CELDA.paso);
const IZQUIERDA = -(COLUMNAS - 1) * CELDA.paso * 0.5;

function numeros(id: 'bloque' | 'copia', alto: number, luz: number): Solido {
  return {
    id: `${id}-numeros`,
    pieza: id,
    forma: 'caja',
    en: [IZQUIERDA, SUELO, Z[id] - CELDA.paso * ((CELDA.filas - 1) / 2) - 0.75],
    mide: [CELDA.lado, alto, CELDA.lado],
    material: id === 'bloque' ? 'cobre' : 'papel',
    luz,
    copias: { cuantas: [COLUMNAS, 1, CELDA.filas], paso: [CELDA.paso, 0, CELDA.paso] },
    aparte: [0, 1.6, 0],
    turno: id === 'bloque' ? 0.2 : 0.8,
  };
}

function elBloque(id: 'bloque' | 'copia', texto: string, { alto, luz }: { alto: number; luz: number }) {
  const rotulo = tarjeta(
    `${id}-rotulo`,
    id,
    [0, SUELO, Z[id] + 1.55],
    { renglones: [texto], cuerpo: 1.2, ancho: LARGO - 1, grosor: 0.1, material: 'carton', letra: 'interfaz' },
    { luz: luz * 0.4 },
  );
  return [rotulo, numeros(id, alto, luz)];
}

function vector(cual: Vector, { mira, copiadas, vacio }: Estado): readonly Solido[] {
  const { x, nombre } = VECTORES[cual];
  const entero = mira === cual;
  // `b` no existe hasta que copia la primera dirección.
  const hay = cual === 'origen' || copiadas > 0;
  const palabras = PALABRAS.map((palabra, i) => {
    const suya = mira === `${cual}/${palabra}`;
    // Los tres nulos se escriben a la vez.
    const nula = cual === 'origen' && vacio;
    const alguna = mira === 'origen/principio' && cual === 'origen';
    const luz = suya ? 1 : entero ? 0.7 : alguna ? 0.5 : 0;
    const escrita = cual === 'origen' || i < copiadas;
    return caja(
      `${cual}-${palabra}`,
      `${cual}/${palabra}`,
      [xDePalabra(cual, i), SUELO, Z.vectores],
      [PALABRA.ancho, escrita ? ALTO : HUELLA, PALABRA.fondo],
      escrita ? 'papel' : 'carton',
      {
        // Debajo del nombre, lo que guarda. Si es una dirección, de ahí sale la flecha.
        impresos: [
          letra(palabra, 1.15, [0, -0.85], { letra: 'interfaz' }),
          ...(nula ? [letra('0', 1.7, [0, 0.75])] : []),
        ],
        luz,
        aparte: [0, 1.6, 0],
        turno: 0.4,
      },
    );
  });
  return [
    tarjeta(
      `${cual}-nombre`,
      cual,
      [x - 9.1, SUELO, Z.vectores],
      {
        renglones: [nombre],
        cuerpo: 1.9,
        ancho: 2.4,
        fondo: PALABRA.fondo,
        grosor: hay ? 0.5 : HUELLA,
        material: hay ? 'aluminio' : 'carton',
      },
      { luz: entero ? 1 : 0, aparte: [0, 1.6, 0], turno: 0.4 },
    ),
    ...palabras,
  ];
}

const xDelFinal = -IZQUIERDA + CELDA.paso;
/** De cada palabra a la dirección que guarda. */
function flechas(cual: Vector, { mira, copiadas, vacio }: Estado): readonly Solido[] {
  return PALABRAS.flatMap((palabra, i) => {
    const tendida = cual === 'origen' ? !vacio : i < copiadas;
    const x = xDePalabra(cual, i);
    const llega: V3 =
      i === 0
        ? [IZQUIERDA + (cual === 'origen' ? 0 : 0.3), SUELO + ALTO, Z.bloque - 1.9]
        : // Uno al lado del otro y por detrás del bloque, para que ninguna flecha lo cruce.
          [xDelFinal + (i - 1) * 0.55, SUELO, Z.bloque - 2.3];
    const importa = mira === null || mira === cual || mira === `${cual}/${palabra}`;
    return flecha(
      `${cual}-${palabra}-flecha`,
      `${cual}/${palabra}`,
      [x, SUELO + ALTO, Z.vectores + 1.6],
      llega,
      { radio: 0.13, arco: 0.3, tendida },
      { aparte: [0, 1.6, 0], turno: 0.4, luz: tendida ? (importa ? 1 : 0.3) : 0 },
    );
  });
}

const partes = (estado: Estado) => ({
  origen: vector('origen', estado),
  destino: vector('destino', estado),
  bloque: elBloque('bloque', '1 000 000 de double, 8 000 000 bytes', {
    alto: ALTO,
    luz: estado.mira === 'bloque' ? 1 : estado.mira === 'destino' ? 0.6 : 0,
  }),
  copia: elBloque('copia', 'lo que habría pedido una copia', {
    alto: estado.mira === 'copia' ? ALTO : HUELLA,
    luz: estado.mira === 'copia' ? 1 : 0,
  }),
});

const enReposo = partes(REPOSO);
const SUELOS = [
  bandeja('suelo-origen', 'origen', enReposo.origen, { margen: 0.4, grosor: SUELO }),
  bandeja('suelo-destino', 'destino', enReposo.destino, { margen: 0.4, grosor: SUELO }),
  bandeja('suelo-bloque', 'bloque', enReposo.bloque, { margen: 0.4, grosor: SUELO, material: 'aluminio' }),
  bandeja('suelo-copia', 'copia', enReposo.copia, { margen: 0.4, grosor: SUELO }),
];

const todo = (estado: Estado): readonly Solido[] => [
  ...SUELOS,
  ...Object.values(partes(estado)).flat(),
  ...flechas('origen', estado),
  ...flechas('destino', estado),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { pose: POSE } = conCamara(todo(REPOSO), { grados: -6, altura: 54 });

export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose: POSE, solidos: todo(estado) });
