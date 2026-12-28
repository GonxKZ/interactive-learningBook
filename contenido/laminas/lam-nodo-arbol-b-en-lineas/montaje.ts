/**
 * A la izquierda, un nodo del árbol B+: cuatro líneas de caché seguidas, apoyadas en el mismo atril, con lo que hay en cada
 * una a escala. A la derecha, cuatro nodos de `std::set` en cuatro líneas sueltas, cada una más allá que la anterior y sin más
 * unión que un cordel, que sale del puntero que hay que leer para llegar a la siguiente.
 *
 * Un milímetro de papel son siempre los mismos bytes, así que los 12 que se usan de una línea se ven tan pocos como son.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { atril, caja, conCamara, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Atril, Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

/** Lo que se enciende, por el `id` del sólido. */
export interface Estado {
  readonly luces: readonly string[];
}

/** Las veinte claves, y los hijos, contados desde cero. Son menores nueve, así que toca el décimo. */
const CLAVES_EN_LA_PRIMERA = 16;
const CLAVES_EN_LA_SEGUNDA = 4;
const HIJOS_POR_LINEA = 8;
const EL_DECIMO = 9;

const varias = (que: string, desde: number, hasta: number): readonly string[] =>
  Array.from({ length: hasta - desde }, (_, i) => `${que}-${String(desde + i)}`);
const delBinario = (cual: number): readonly string[] =>
  ['clave', 'puntero', 'cordel'].map((que) => `${que}-del-${String(cual)}`);

export const REPOSO: Estado = { luces: [] };
const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  buscar: [
    { luces: varias('clave', 0, CLAVES_EN_LA_PRIMERA + CLAVES_EN_LA_SEGUNDA) },
    { luces: [...varias('clave', 0, EL_DECIMO), `hijo-${String(EL_DECIMO)}`] },
    { luces: ['linea-0', 'linea-1', 'linea-2', `hijo-${String(EL_DECIMO)}`] },
    { luces: delBinario(0) },
    { luces: delBinario(1) },
    { luces: delBinario(3) },
  ],
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

/* ---- Las medidas ---- */

/** Lo que ocupan ocho bytes a lo largo. Una línea de caché son ocho de estos. */
const OCHO = 2.4;
const LINEA = { largo: 8 * OCHO, fondo: 2.1, grueso: 0.4 } as const;
const PALABRA = { alto: 0.4, fondo: 1.55 } as const;
const HUECO = 0.12;

const luzDe = ({ luces }: Estado, id: string): number => (luces.includes(id) ? 1 : 0);

/** Un trozo de una línea, desde tal byte y de tantos bytes, puesto en su sitio. */
interface Trozo {
  readonly id: string;
  readonly pieza: string;
  readonly desde: number;
  readonly bytes: number;
  readonly material: Solido['material'];
  readonly dice?: string;
  readonly mas?: Mas;
}

const enSuLinea = (
  estado: Estado,
  { giro, punto }: Atril,
  [x, sube]: readonly [number, number],
  { id, pieza, desde, bytes, material, dice = '', mas = {} }: Trozo,
): Solido =>
  caja(
    id,
    pieza,
    punto(x - LINEA.largo / 2 + ((desde + bytes / 2) / 8) * OCHO, sube, LINEA.grueso),
    [(bytes / 8) * OCHO - HUECO, PALABRA.alto, PALABRA.fondo],
    material,
    {
      giro,
      luz: luzDe(estado, id),
      impresos: dice === '' ? [] : [letra(dice, 1.15, [0, 0], { letra: 'interfaz' })],
      ...mas,
    },
  );

/* ---- El nodo del árbol B+ ---- */

const DEL_NODO = -11.4;
const ENTRE_LINEAS = 2.35;
const delNodo = atril([0, 0, 6.2]);
const LAS_CUATRO = ['nodo/claves', 'nodo/mezcla', 'nodo/hijos', 'nodo/ultimos'] as const;
const subeDe = (linea: number): number => LINEA.fondo / 2 + (LAS_CUATRO.length - 1 - linea) * ENTRE_LINEAS;

function elNodo(estado: Estado): readonly Solido[] {
  /** Al despiezarlo, las líneas se separan. */
  const apartar = (linea: number): Mas => ({ aparte: [0, 0.5 * (3 - linea), -0.7 * (3 - linea)] });
  const enLinea = (linea: number, trozo: Trozo): Solido =>
    enSuLinea(estado, delNodo, [DEL_NODO, subeDe(linea)], {
      ...trozo,
      mas: { ...apartar(linea), ...trozo.mas },
    });
  const clave = (cual: number): Solido => {
    const linea = cual < CLAVES_EN_LA_PRIMERA ? 0 : 1;
    return enLinea(linea, {
      ...{ id: `clave-${String(cual)}`, pieza: LAS_CUATRO[linea], material: 'papel', bytes: 4 },
      ...{ desde: (cual % CLAVES_EN_LA_PRIMERA) * 4, dice: String(cual + 1) },
    });
  };
  const hijo = (cual: number): Solido => {
    // En la segunda línea caben cinco, a partir del byte 24. Los demás van de ocho en ocho.
    const enLaSegunda = cual < 5;
    const linea = enLaSegunda ? 1 : 2 + Math.floor((cual - 5) / HIJOS_POR_LINEA);
    const lugar = enLaSegunda ? cual + 3 : (cual - 5) % HIJOS_POR_LINEA;
    return enLinea(linea, {
      ...{ id: `hijo-${String(cual)}`, pieza: LAS_CUATRO[linea] ?? 'nodo/hijos', material: 'cobre' },
      ...{ desde: lugar * 8, bytes: 8, dice: String(cual + 1) },
    });
  };
  return [
    ...LAS_CUATRO.map((pieza, linea) =>
      caja(
        `linea-${String(linea)}`,
        pieza,
        delNodo.punto(DEL_NODO, subeDe(linea)),
        [LINEA.largo + 0.4, LINEA.grueso, LINEA.fondo],
        'carton',
        { giro: delNodo.giro, luz: luzDe(estado, `linea-${String(linea)}`), ...apartar(linea) },
      ),
    ),
    ...Array.from({ length: CLAVES_EN_LA_PRIMERA + CLAVES_EN_LA_SEGUNDA }, (_, cual) => clave(cual)),
    enLinea(1, {
      ...{ id: 'cuenta', pieza: 'nodo/mezcla', material: 'aluminio', desde: 16, bytes: 4, dice: 'n' },
    }),
    ...Array.from({ length: 5 + 2 * HIJOS_POR_LINEA }, (_, cual) => hijo(cual)),
  ];
}

/* ---- Los cuatro nodos sueltos ---- */

const SUELTOS = ['binario/primero', 'binario/segundo', 'binario/tercero', 'binario/cuarto'] as const;
/** De los 40 bytes de un nodo, 32 son del árbol: el color, el padre y los dos hijos. Detrás va la clave. */
const DEL_SET = { mide: 40, izquierdo: 16, derecho: 24, clave: 32 } as const;
/** Por dónde se sigue en cada uno. */
const POR = ['derecho', 'izquierdo', 'derecho', 'izquierdo'] as const;

/** Cada una en un sitio, sin orden ninguno. */
const SITIOS: readonly { readonly x: number; readonly z: number }[] = [
  { x: 12.2, z: -4.6 },
  { x: 14.6, z: -0.9 },
  { x: 11.6, z: 2.8 },
  { x: 14, z: 6.5 },
];
const atrilDe = (cual: number): Atril => atril([0, 0, SITIOS[cual]?.z ?? 0]);
const CENTRO_DE_LINEA = LINEA.fondo / 2;
/** Dónde está un byte de una de ellas, encima de lo que hay en ella. */
const byteDe = (cual: number, byte: number, sube = CENTRO_DE_LINEA): V3 =>
  atrilDe(cual).punto(
    (SITIOS[cual]?.x ?? 0) - LINEA.largo / 2 + (byte / 8) * OCHO,
    sube,
    LINEA.grueso + PALABRA.alto,
  );

const SALE: Mas = { aparte: [0, 0.9, 0.35] };

function elSuelto(estado: Estado, cual: number): readonly Solido[] {
  const pieza = SUELTOS[cual] ?? 'binario';
  const suyo = atrilDe(cual);
  const sitio = [SITIOS[cual]?.x ?? 0, CENTRO_DE_LINEA] as const;
  const [numero, por] = [String(cual), POR[cual] ?? 'izquierdo'];
  const trozo = (uno: Trozo): Solido => enSuLinea(estado, suyo, sitio, uno);
  return [
    caja(
      `linea-del-${numero}`,
      pieza,
      suyo.punto(...sitio),
      [LINEA.largo + 0.4, LINEA.grueso, LINEA.fondo],
      'carton',
      {
        giro: suyo.giro,
        tono: -0.1,
        // Detrás del nodo, en lo que queda de línea, hay cosas de otros.
        impresos: [letra('se usan 12', 1.1, [(LINEA.largo * 20) / 64, 0], { letra: 'interfaz' })],
      },
    ),
    // Lo que ha venido en la línea y no se mira. Al despiezarlo, lo que sí se mira sale de ella.
    trozo({
      ...{
        id: `sin-usar-del-${numero}`,
        pieza,
        material: 'aluminio',
        desde: 0,
        bytes: por === 'derecho' ? 24 : 16,
      },
    }),
    ...(por === 'izquierdo'
      ? [
          trozo({
            id: `otro-hijo-del-${numero}`,
            pieza,
            material: 'aluminio',
            desde: DEL_SET.derecho,
            bytes: 8,
          }),
        ]
      : []),
    trozo({
      ...{ id: `puntero-del-${numero}`, pieza, material: 'cobre', desde: DEL_SET[por], bytes: 8 },
      mas: SALE,
    }),
    trozo({ id: `clave-del-${numero}`, pieza, material: 'papel', desde: DEL_SET.clave, bytes: 4, mas: SALE }),
    trozo({ id: `relleno-del-${numero}`, pieza, material: 'aluminio', desde: 36, bytes: 4 }),
    ...(cual + 1 < SUELTOS.length
      ? flecha(
          `cordel-del-${numero}`,
          pieza,
          byteDe(cual, DEL_SET[por] + 4, 0.45),
          byteDe(cual + 1, 0, LINEA.fondo - 0.3),
          { arco: 0.5, radio: 0.1 },
          { luz: luzDe(estado, `cordel-del-${numero}`) },
        )
      : []),
  ];
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...elNodo(estado),
  ...SUELTOS.flatMap((_, cual) => elSuelto(estado, cual)),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { pose: POSE } = conCamara(solidosDe(REPOSO), { grados: -8, altura: 40 });

export const montaje = (estado: Estado): Montaje => ({
  metros: 1e-2,
  pose: POSE,
  solidos: solidosDe(estado),
});
