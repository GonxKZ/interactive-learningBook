/**
 * A la izquierda, un nodo del árbol B+: cuatro líneas de caché seguidas, apoyadas en el mismo atril, con lo que hay en cada
 * una a escala. A la derecha, cuatro nodos de `std::set` en cuatro líneas sueltas, cada una más allá que la anterior y sin más
 * unión que un cordel, que sale del puntero que hay que leer para llegar a la siguiente.
 *
 * Un milímetro de papel son siempre los mismos bytes, así que los 12 que se usan de una línea se ven tan pocos como son.
 * Una línea que no ha llegado está en blanco: no se sabe qué pone.
 */
import { atril, caja, conCamara, flecha, letra } from '#dominio/montaje/formas.ts';
import type { Atril, Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import { CLAVES, HIJOS, REPOSO, SUELTOS } from './casos.ts';
import type { Estado } from './casos.ts';

export { estadoDelPaso, REPOSO } from './casos.ts';

const CLAVES_POR_LINEA = 16;
const HIJOS_POR_LINEA = 8;
/** Los que caben en la segunda línea, detrás de las claves y de la cuenta. */
const HIJOS_CON_LAS_CLAVES = 5;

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
  readonly cuerpo?: number;
  readonly letra?: 'interfaz' | 'codigo';
  readonly mas?: Mas;
}
/**
 * Lo que mide la letra. Dos cifras tienen que caber en los cuatro bytes de una clave, y desde lejos se tienen que leer todas
 * o ninguna: con la mitad en blanco parecería que la línea está a medio llenar.
 */
const LETRA = { clave: 1.038, hijo: 1.08 } as const;
/** En blanco y apagado, lo que está en una línea que no ha llegado. */
const POR_LLEGAR = { impresos: [], tono: -0.3 } as const satisfies Mas;
/** Lo que no lleva nada, o nada que se mire. Es mate, para que se vea del mismo gris desde todos los sitios. */
const HUECA = { material: 'papel', mas: { tono: -0.35 } } as const satisfies Partial<Trozo>;
/** En las casillas de clave que sobran, el entero más grande que hay. La letra de interfaz no tiene ese signo. */
const SOBRA = { ...HUECA, dice: '∞', letra: 'codigo' } as const satisfies Partial<Trozo>;

const enSuLinea = (
  estado: Estado,
  { giro, punto }: Atril,
  [x, sube]: readonly [number, number],
  { id, pieza, desde, bytes, material, dice = '', cuerpo = 1.15, letra: con = 'interfaz', mas = {} }: Trozo,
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
      impresos: dice === '' ? [] : [letra(dice, cuerpo, [0, 0], { letra: con })],
      ...mas,
    },
  );

/* ---- El nodo del árbol B+ ---- */

const DEL_NODO = -11.4;
const ENTRE_LINEAS = 2.35;
const delNodo = atril([0, 0, 6.2]);
const LAS_CUATRO = ['nodo/claves', 'nodo/mezcla', 'nodo/hijos', 'nodo/ultimos'] as const;
const subeDe = (linea: number): number => LINEA.fondo / 2 + (LAS_CUATRO.length - 1 - linea) * ENTRE_LINEAS;

/** Dónde va la dirección de un hijo. En la segunda línea caben cinco, a partir del byte 24, y las demás van de ocho en ocho. */
const sitioDelHijo = (cual: number): { readonly linea: number; readonly desde: number } =>
  cual < HIJOS_CON_LAS_CLAVES
    ? { linea: 1, desde: (cual + 3) * 8 }
    : {
        linea: 2 + Math.floor((cual - HIJOS_CON_LAS_CLAVES) / HIJOS_POR_LINEA),
        desde: ((cual - HIJOS_CON_LAS_CLAVES) % HIJOS_POR_LINEA) * 8,
      };

function elNodo(estado: Estado): readonly Solido[] {
  const { claves, hijos, estan, conUnPuntero } = estado.nodo;
  const haLlegado = (linea: number): boolean => estan.some((una) => una === linea);
  /** Al despiezarlo, las líneas se separan. */
  const apartar = (linea: number): Mas => ({ aparte: [0, 0.5 * (3 - linea), -0.7 * (3 - linea)] });
  const enLinea = (linea: number, trozo: Omit<Trozo, 'pieza'>): Solido =>
    enSuLinea(estado, delNodo, [DEL_NODO, subeDe(linea)], {
      ...{ ...trozo, pieza: LAS_CUATRO[linea] ?? 'nodo' },
      mas: { ...apartar(linea), ...trozo.mas, ...(haLlegado(linea) ? {} : POR_LLEGAR) },
    });
  /** Cuatro bytes, contados desde el principio del nodo de cuatro en cuatro. */
  const enCuatro = (lugar: number, id: string, lleva: Pick<Trozo, 'material' | 'dice' | 'mas'>): Solido =>
    enLinea(Math.floor(lugar / CLAVES_POR_LINEA), {
      ...{ id, bytes: 4, desde: (lugar % CLAVES_POR_LINEA) * 4, cuerpo: LETRA.clave },
      ...lleva,
    });
  const hijo = (cual: number): Solido => {
    const { linea, desde } = sitioDelHijo(cual);
    const suyo = hijos[cual] ?? null;
    return enLinea(linea, {
      ...{ id: suyo === null ? `vacio-${String(cual)}` : `hijo-${String(suyo)}`, desde, bytes: 8 },
      ...(suyo === null
        ? HUECA
        : { material: 'electrodo', dice: `${String(cual + 1)}.º`, cuerpo: LETRA.hijo }),
    });
  };
  const cuenta = (linea: number, desde: number): Solido =>
    enLinea(linea, { ...HUECA, id: 'cuenta', desde, bytes: 4, dice: 'n' });
  /** La casilla `cual` de las claves, que está en tal sitio del nodo. Entre dos claves puede haber una que se ha corrido. */
  const deLasClaves = (cual: number, lugar: number): Solido => {
    const clave = claves[cual];
    return clave === null || clave === undefined
      ? enCuatro(lugar, `libre-${String(cual)}`, clave === null ? HUECA : SOBRA)
      : enCuatro(lugar, `clave-${String(clave)}`, { material: 'papel', dice: String(clave) });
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
    ...(conUnPuntero === null
      ? [
          ...Array.from({ length: CLAVES }, (_, cual) => deLasClaves(cual, cual)),
          cuenta(1, 16),
          ...Array.from({ length: HIJOS }, (_, cual) => hijo(cual)),
        ]
      : [
          // Primero va la dirección del primer hijo, y la cuenta. Todo lo que queda es para claves.
          enLinea(0, {
            ...{ id: 'primero', material: 'electrodo', desde: 0, bytes: 8, dice: '1.º' },
            cuerpo: LETRA.hijo,
          }),
          cuenta(0, 8),
          ...Array.from({ length: conUnPuntero }, (_, cual) =>
            cual < CLAVES ? deLasClaves(cual, cual + 3) : enCuatro(cual + 3, `mas-${String(cual)}`, HUECA),
          ),
        ]),
  ];
}

/** Delante del nodo y corrida hacia la derecha, para que no parezca otra de sus líneas. */
const DEL_HIJO = { x: DEL_NODO + 3.4, atril: atril([0, 0, 10.6]) } as const;
/** La primera línea del hijo al que se va. Se acaba de pedir y no ha llegado, así que solo se sabe qué cuelga de él. */
function elQueSePide(estado: Estado): readonly Solido[] {
  const { pide, nodo } = estado;
  if (pide === null) return [];
  const { linea, desde } = sitioDelHijo(nodo.hijos.indexOf(pide.hijo));
  const { giro, punto } = DEL_HIJO.atril;
  return [
    caja(
      'linea-del-hijo',
      'nodo/hijos',
      punto(DEL_HIJO.x, LINEA.fondo / 2),
      [LINEA.largo + 0.4, LINEA.grueso, LINEA.fondo],
      'carton',
      {
        ...{ giro, tono: -0.1, luz: luzDe(estado, 'linea-del-hijo') },
        impresos: [letra(pide.guarda, 1.1, [0, 0], { letra: 'interfaz' })],
      },
    ),
    ...flecha(
      'cordel-al-hijo',
      'nodo/hijos',
      delNodo.punto(
        DEL_NODO - LINEA.largo / 2 + ((desde + 4) / 8) * OCHO,
        subeDe(linea) - 0.5,
        LINEA.grueso + PALABRA.alto,
      ),
      punto(DEL_HIJO.x - LINEA.largo / 2, LINEA.fondo - 0.3, LINEA.grueso),
      { arco: 0.5, radio: 0.1 },
    ),
  ];
}

/**
 * Cuando el nodo se parte, lo que sale de él se queda detrás: la primera línea del nodo nuevo y, encima, la clave que se va al
 * de arriba. No van alineadas con él, para que no parezcan otras dos líneas suyas, y la del nodo nuevo se corre hacia la
 * izquierda, porque hacia la derecha su sombra caería en el primer nodo suelto.
 */
const FUERA = {
  separa: 0.7,
  nuevo: { largo: LINEA.largo, corre: -1.2 },
  /** Con sitio para dos cifras y el nombre. */
  deArriba: { largo: 11.4, corre: 2.6 },
} as const;

function loQueSale(estado: Estado): readonly Solido[] {
  const { partido } = estado;
  if (partido === null) return [];
  const { giro, punto } = delNodo;
  const bandeja = (
    id: string,
    { largo, corre }: { largo: number; corre: number },
    { fila, dice, claves }: { fila: number; dice: string; claves: readonly number[] },
  ): readonly Solido[] => {
    const izquierda = DEL_NODO - LINEA.largo / 2 + corre;
    const sube = subeDe(-fila) + fila * FUERA.separa;
    const ocupan = claves.length * (OCHO / 2);
    return [
      caja(
        id,
        'nodo/claves',
        punto(izquierda + largo / 2, sube),
        [largo + 0.4, LINEA.grueso, LINEA.fondo],
        'carton',
        // El nombre va en lo que queda libre de la bandeja, detrás de las claves.
        { giro, impresos: [letra(dice, 1.1, [ocupan / 2, 0], { letra: 'interfaz' })] },
      ),
      ...claves.map((clave, cual) =>
        enSuLinea(estado, delNodo, [izquierda + LINEA.largo / 2, sube], {
          ...{ id: `clave-${String(clave)}`, pieza: 'nodo/claves', material: 'papel' },
          ...{ desde: cual * 4, bytes: 4, dice: String(clave), cuerpo: LETRA.clave },
        }),
      ),
    ];
  };
  return [
    ...bandeja('nodo-nuevo', FUERA.nuevo, { fila: 1, dice: 'nodo nuevo', claves: partido.nuevo }),
    ...bandeja('nodo-de-arriba', FUERA.deArriba, { fila: 2, dice: 'nodo de arriba', claves: [partido.sube] }),
  ];
}

/* ---- Los cuatro nodos sueltos ---- */

const PIEZAS_SUELTAS = ['binario/primero', 'binario/segundo', 'binario/tercero', 'binario/cuarto'] as const;
/** De los 40 bytes de un nodo, 32 son del árbol: el color, el padre y los dos hijos. Detrás va la clave. */
const DEL_SET = { mide: 40, izquierdo: 16, derecho: 24, clave: 32 } as const;

/** Cada una en un sitio, sin orden ninguno, y la primera bastante cerca para que se lea su clave. */
const SITIOS: readonly { readonly x: number; readonly z: number }[] = [
  { x: 12, z: -2.6 },
  { x: 13.4, z: 0.5 },
  { x: 10.8, z: 3.6 },
  { x: 12.6, z: 6.7 },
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
  const pieza = PIEZAS_SUELTAS[cual] ?? 'binario';
  const { por, clave } = SUELTOS[cual] ?? SUELTOS[0];
  const haLlegado = cual < estado.sueltos;
  const suyo = atrilDe(cual);
  const sitio = [SITIOS[cual]?.x ?? 0, CENTRO_DE_LINEA] as const;
  const numero = String(cual);
  const trozo = (uno: Trozo): Solido =>
    enSuLinea(estado, suyo, sitio, {
      ...uno,
      mas: { ...uno.mas, ...(haLlegado ? {} : POR_LLEGAR) },
    });
  return [
    caja(
      `linea-del-${numero}`,
      pieza,
      suyo.punto(...sitio),
      [LINEA.largo + 0.4, LINEA.grueso, LINEA.fondo],
      'carton',
      {
        ...{ giro: suyo.giro, tono: -0.1, luz: luzDe(estado, `linea-del-${numero}`) },
        // Detrás del nodo, en lo que queda de línea, hay cosas de otros.
        impresos: haLlegado
          ? [letra('se usan 12', 1.1, [(LINEA.largo * 20) / 64, 0], { letra: 'interfaz' })]
          : [],
      },
    ),
    // Lo que ha venido en la línea y no se mira. Al despiezarlo, lo que sí se mira sale de ella.
    trozo({
      ...{
        ...HUECA,
        id: `sin-usar-del-${numero}`,
        pieza,
        desde: 0,
        bytes: por === 'derecho' ? 24 : 16,
      },
    }),
    ...(por === 'izquierdo'
      ? [
          trozo({
            ...HUECA,
            id: `otro-hijo-del-${numero}`,
            pieza,
            desde: DEL_SET.derecho,
            bytes: 8,
          }),
        ]
      : []),
    trozo({
      ...{ id: `puntero-del-${numero}`, pieza, material: 'electrodo', desde: DEL_SET[por], bytes: 8 },
      mas: SALE,
    }),
    trozo({
      ...{ id: `clave-del-${numero}`, pieza, material: 'papel', desde: DEL_SET.clave, bytes: 4 },
      ...{ dice: String(clave), cuerpo: LETRA.clave, mas: SALE },
    }),
    trozo({ ...HUECA, id: `relleno-del-${numero}`, pieza, desde: 36, bytes: 4 }),
    ...(cual + 1 < SUELTOS.length
      ? flecha(
          `cordel-del-${numero}`,
          pieza,
          byteDe(cual, DEL_SET[por] + 4, 0.45),
          byteDe(cual + 1, 0, LINEA.fondo - 0.3),
          // Hasta que llega el nodo no se sabe adónde va su puntero.
          { arco: 0.5, radio: 0.1, tendida: haLlegado },
          { luz: luzDe(estado, `cordel-del-${numero}`) },
        )
      : []),
  ];
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...elNodo(estado),
  ...elQueSePide(estado),
  ...loQueSale(estado),
  ...SUELTOS.flatMap((_, cual) => elSuelto(estado, cual)),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { pose: POSE } = conCamara(solidosDe(REPOSO), { grados: -8, altura: 40 });

export const montaje = (estado: Estado): Montaje => ({
  metros: 1e-2,
  pose: POSE,
  solidos: solidosDe(estado),
});
