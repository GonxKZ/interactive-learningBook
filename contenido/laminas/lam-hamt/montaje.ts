/**
 * Buscar «silla» en el árbol del capítulo, bajando de escalón en escalón. Arriba, la palabra pasa por `crc32` y sale su
 * hash. Sus cinco bits de la derecha dicen qué bit del mapa hay que mirar, y los unos que quedan por debajo de él, en
 * qué cajón está la pareja. Delante, el nodo del segundo nivel y un nodo sin mapa, con sus treinta y dos huecos.
 *
 * Las palabras se meten de verdad, con las mismas cuentas que hace `trie.py`.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, enCuesta, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

/* ---- El árbol ---- */

interface Pareja {
  readonly clave: string;
  readonly valor: number;
}
interface Nodo {
  /** Un bit a 1 por cada rama que existe. */
  readonly mapa: number;
  /** Uno por cada 1 del mapa, empezando por el de más abajo. */
  readonly huecos: readonly (Pareja | Nodo)[];
}
const esNodo = (hueco: Pareja | Nodo): hueco is Nodo => 'mapa' in hueco;

/** El mismo hash que usa el programa, el de `zlib`. */
function crc32(texto: string): number {
  let resto = 0xffffffff;
  for (const byte of new TextEncoder().encode(texto)) {
    resto ^= byte;
    for (let bit = 0; bit < 8; bit += 1) resto = (resto >>> 1) ^ ((resto & 1) === 1 ? 0xedb88320 : 0);
  }
  return ~resto >>> 0;
}

const POR_GRUPO = 5;
const RAMAS = 2 ** POR_GRUPO;
/** El número que dan los cinco bits que tocan en ese nivel. */
export const ramaDe = (clave: string, nivel = 0): number =>
  (crc32(clave) >>> (POR_GRUPO * nivel)) & (RAMAS - 1);
/** Los bits que están a 1, empezando por el de más abajo. */
export const unosDe = (mapa: number): readonly number[] =>
  Array.from({ length: RAMAS }, (_, bit) => bit).filter((bit) => ((mapa >>> bit) & 1) === 1);
const porDebajo = (mapa: number, rama: number): number => unosDe(mapa).filter((bit) => bit < rama).length;

const VACIO: Nodo = { mapa: 0, huecos: [] };
function pone({ mapa, huecos }: Nodo, nueva: Pareja, nivel = 0): Nodo {
  const rama = ramaDe(nueva.clave, nivel);
  const cual = porDebajo(mapa, rama);
  const hay = unosDe(mapa).includes(rama) ? huecos[cual] : undefined;
  if (hay === undefined)
    return { mapa: (mapa | (1 << rama)) >>> 0, huecos: huecos.toSpliced(cual, 0, nueva) };
  // Si ya hay otra pareja, las dos bajan juntas un nivel.
  const abajo = esNodo(hay) ? hay : pone(VACIO, hay, nivel + 1);
  return { mapa, huecos: huecos.with(cual, pone(abajo, nueva, nivel + 1)) };
}

/** Las cuatro del capítulo y «taza», que cae en la misma rama que «mesa». */
export const RAIZ = ['cama', 'mesa', 'silla', 'lámpara', 'taza'].reduce(
  (nodo, clave) => pone(nodo, { clave, valor: clave.length }),
  VACIO,
);
const BUSCADA = 'silla';
const RAMA = ramaDe(BUSCADA);
const HUECO = porDebajo(RAIZ.mapa, RAMA);

/* ---- La búsqueda ---- */

const PASOS = ['hash', 'primeros', 'mapa', 'raiz', 'pareja'] as const;
type Paso = (typeof PASOS)[number];
export interface Estado {
  /** Cuántos pasos se han dado. En el papel, todos. */
  readonly van: number;
  readonly toca: Paso | null;
}
export const REPOSO: Estado = { van: PASOS.length, toca: null };
export const estadoDelPaso = pasosDe({
  'buscar-silla': PASOS.map((toca, i): Estado => ({ van: i + 1, toca })),
}) satisfies EstadoDelPaso<Estado>;
const luzEn = ({ toca }: Estado, ...cuando: readonly Paso[]): number =>
  toca !== null && cuando.includes(toca) ? 1 : 0;

/* ---- Lo que se lee ---- */

const CUERPO = 1.2;
const PAPEL = { material: 'papel', tono: 0 } as const;
/** Los números de rama y los bits que están a 1. El 10 del hash y el del mapa son del mismo color. */
const LACA = { material: 'laca', tono: 0 } as const;
/** Un nodo entero, y lo que se guarda en él. */
const NEGRO = { material: 'resina', tono: 0 } as const;
interface Ficha extends Mas {
  readonly dice: string;
  readonly ancho: number;
  readonly alto?: number;
  readonly grosor?: number;
  readonly cuerpo?: number;
  readonly de?: { readonly material: Material; readonly tono: number };
}
/** Una ficha en cuesta con la letra justa. `en` es el centro de su borde de delante. */
const ficha = (
  id: string,
  pieza: string,
  en: V3,
  { dice, ancho, alto = 1.5, grosor = 0.2, cuerpo = CUERPO, de = PAPEL, ...mas }: Ficha,
): Solido =>
  enCuesta(
    caja(id, pieza, en, [ancho, grosor, alto], de.material, {
      tono: de.tono,
      impresos: [letra(dice, cuerpo, [0, 0], de === PAPEL ? {} : { tinta: 'claro' })],
      ...mas,
    }),
  );

/* ---- La escalera ---- */

const ANCHO = 25.8;
const MESA = 0.4;
interface Escalon {
  readonly y: number;
  readonly z: readonly [detras: number, delante: number];
}
const DEL_HASH: Escalon = { y: 5.5, z: [-5.8, -2.6] };
const DEL_MAPA: Escalon = { y: 4.2, z: [-2.6, 0.2] };
const DE_LOS_HUECOS: Escalon = { y: 2.2, z: [0.2, 3] };
const enMedio = ([detras, delante]: Escalon['z']): number => (detras + delante) / 2;
const escalon = (id: string, pieza: string | null, { y, z }: Escalon, mas: Mas = {}): Solido =>
  caja(
    id,
    pieza,
    [0, MESA, enMedio(z)],
    [ANCHO, y - MESA, z[1] - z[0]],
    pieza === null ? 'carton' : 'plastico',
    mas,
  );

/* ---- El hash ---- */

/** Cada bit es una tecla, y al lado de cada grupo va el número que dan sus cinco. */
const BIT = 0.98;
const NUMERO = 1.8;
const LA_MAQUINA = -10.5;
const POR_LA_IZQUIERDA = -8;
const GRUPOS = [2, 1, 0] as const;
/** Lo que ocupa un grupo con su número al lado, y el aire que queda hasta el siguiente. */
const SEPARADO = POR_GRUPO * BIT + NUMERO + 0.4;

const separado = (grupo: number, { van, toca }: Estado): boolean => toca === null || (grupo === 0 && van > 1);
/** Dónde empieza un grupo. Los de la izquierda siguen pegados hasta que alguien los necesita. */
const desdeDonde = (grupo: number, estado: Estado): number =>
  POR_LA_IZQUIERDA + (2 - grupo) * (separado(grupo, estado) ? SEPARADO : POR_GRUPO * BIT);

function elHash(estado: Estado): readonly Solido[] {
  const entero = luzEn(estado, 'hash');
  const [y, z] = [DEL_HASH.y, DEL_HASH.z[1] - 0.2];
  return [
    caja('crc32', 'hash', [LA_MAQUINA, y, z - 2.1], [4.6, 1.3, 1.5], 'plastico', { luz: entero }),
    ficha('crc32/nombre', 'hash', [LA_MAQUINA, y, z], { dice: 'crc32', ancho: 4.6, luz: entero }),
    ...GRUPOS.flatMap((grupo): readonly Solido[] => {
      // Mientras no se separa, es un trozo más del hash.
      const suya = !separado(grupo, estado) || grupo === 2 ? 'hash' : grupo === 0 ? 'primeros' : 'segundos';
      const desde = desdeDonde(grupo, estado);
      const acaba = desde + POR_GRUPO * BIT;
      const rama = ramaDe(BUSCADA, grupo);
      const luz = grupo === 0 ? luzEn(estado, 'hash', 'primeros') : entero;
      const numero = `grupo/${String(grupo)}`;
      return [
        ...Array.from({ length: POR_GRUPO }, (_, i) =>
          ficha(
            `hash/${String(grupo * POR_GRUPO + POR_GRUPO - 1 - i)}`,
            suya,
            [desde + (i + 0.5) * BIT, y, z],
            {
              dice: String((rama >>> (POR_GRUPO - 1 - i)) & 1),
              ancho: BIT - 0.07,
              luz,
            },
          ),
        ),
        // Hasta que se lee, el número espera debajo del último de sus bits.
        separado(grupo, estado)
          ? ficha(numero, suya, [acaba + NUMERO / 2, y, z], {
              dice: String(rama),
              ancho: NUMERO,
              grosor: 0.45,
              de: LACA,
              luz: grupo === 0 ? luzEn(estado, 'primeros') : 0,
            })
          : caja(numero, suya, [acaba - 0.5, y, z - 0.6], [0.6, 0.1, 0.5], LACA.material, {
              tono: LACA.tono,
            }),
      ];
    }),
  ];
}

/* ---- Un nodo ---- */

const CAJON = { paso: 6.35, ancho: 6.15 } as const;
const ALTO = { cero: 0.22, uno: 0.75 } as const;
/** Cómo está puesto un nodo: el centro de su mapa y el de su fila de cajones, y lo que mide cada bit. */
interface Puesto {
  readonly mapa: V3;
  readonly cajones: V3;
  readonly paso: number;
}
const enElMapa = ({ mapa: [x, y, z], paso }: Puesto, bit: number): V3 => [
  x + ((RAMAS - 1) / 2 - bit) * paso,
  y,
  z,
];
/** Los cajones van en el mismo orden que sus bits: el 0, a la derecha. */
const enElCajon = ({ cajones: [x, y, z] }: Puesto, cual: number, cuantos: number): V3 => [
  x + ((cuantos - 1) / 2 - cual) * CAJON.paso,
  y,
  z,
];

/** Los treinta y dos bits de un nodo. Los que están a 1 se levantan y llevan su número encima. */
const losBits = (
  id: string,
  pieza: string,
  mapa: number,
  puesto: Puesto,
  luz: (bit: number) => number = () => 0,
): readonly Solido[] =>
  Array.from({ length: RAMAS }, (_, i) => RAMAS - 1 - i).flatMap((bit) => {
    const [x, y, z] = enElMapa(puesto, bit);
    const hay = unosDe(mapa).includes(bit);
    const suyo = `${id}/${String(bit)}`;
    return [
      caja(
        suyo,
        pieza,
        [x, y, z],
        [puesto.paso * 0.86, hay ? ALTO.uno : ALTO.cero, 1.2],
        hay ? LACA.material : 'papel',
        {
          tono: hay ? LACA.tono : 0,
          luz: luz(bit),
        },
      ),
      ...(hay
        ? [
            ficha(`${suyo}/numero`, pieza, [x, y + ALTO.uno, z + 0.6], {
              dice: String(bit),
              ancho: 1.8,
              de: LACA,
              luz: luz(bit),
            }),
          ]
        : []),
    ];
  });

/** Lo que cuelga del frente de un escalón, algo levantado para que le dé la luz. */
const DE_PIE: V3 = [62, 0, 0];
/** Un cajón, con su número en el frente. */
const elCajon = (id: string, pieza: string, [x, y, z]: V3, numero: number, luz = 0): readonly Solido[] => [
  caja(id, pieza, [x, y, z], [CAJON.ancho, 0.25, 2.5], 'electrodo', { luz }),
  caja(`${id}/numero`, pieza, [x + 2.2, y - 0.75, z + 1.62], [1.4, 0.12, 1.3], 'papel', {
    giro: DE_PIE,
    tono: 0.4,
    luz,
    impresos: [letra(String(numero), CUERPO)],
  }),
];
/** La clave y, pegado a ella, su valor. */
function laPareja({ clave, valor }: Pareja, pieza: string, [x, y, z]: V3, luz = 0): readonly Solido[] {
  const mas: Mas = { luz, aparte: [0, 0.5, 0.2] };
  return [
    ficha(`clave/${clave}`, pieza, [x - 0.53, y + 0.25, z + 0.9], {
      dice: clave,
      ancho: 5.02,
      cuerpo: 1.15,
      ...mas,
    }),
    ficha(`valor/${clave}`, pieza, [x + 2.53, y + 0.25, z + 0.9], {
      dice: String(valor),
      ancho: 1.04,
      cuerpo: 1.15,
      de: NEGRO,
      ...mas,
    }),
  ];
}

const LA_RAIZ: Puesto = {
  mapa: [0, DEL_MAPA.y, DEL_MAPA.z[0] + 0.85],
  cajones: [0, DE_LOS_HUECOS.y, enMedio(DE_LOS_HUECOS.z)],
  paso: 0.79,
};

/** Un hilo recto. Si no está puesto, espera recogido en su principio. */
const recto = (id: string, de: V3, a: V3, puesto: boolean, luz: number): Solido => ({
  id,
  pieza: 'mapa',
  forma: 'hilo',
  en: de,
  hasta: puesto ? a : [de[0], de[1] + 0.01, de[2]],
  radio: puesto ? 0.09 : 0.001,
  material: 'cobre',
  luz,
});
/** De un 1 del mapa a su cajón, pegado al escalón: primero hasta el borde y después por el frente. */
function elCable(id: string, desde: number, hasta: number, puesto: boolean, luz: number): readonly Solido[] {
  const borde: V3 = [desde + (hasta - desde) * 0.45, DEL_MAPA.y + 0.02, DEL_MAPA.z[1] + 0.06];
  return [
    recto(id, [desde, DEL_MAPA.y + 0.05, DEL_MAPA.z[0] + 1.45], borde, puesto, luz),
    recto(`${id}/baja`, borde, [hasta, DE_LOS_HUECOS.y + 0.3, DE_LOS_HUECOS.z[0] + 0.08], puesto, luz),
  ];
}

function laRaiz(estado: Estado): readonly Solido[] {
  const { van, toca } = estado;
  const unos = unosDe(RAIZ.mapa);
  const contado = van > 3;
  const izquierda = enElMapa(LA_RAIZ, RAMA)[0] + LA_RAIZ.paso / 2;
  const derecha = enElMapa(LA_RAIZ, 0)[0] + LA_RAIZ.paso / 2;
  return [
    escalon('raiz/mapa', 'raiz', DEL_MAPA),
    escalon('raiz/huecos', 'raiz', DE_LOS_HUECOS),
    ...losBits('mapa', 'mapa', RAIZ.mapa, LA_RAIZ, (bit) =>
      bit === RAMA
        ? luzEn(estado, 'mapa') + luzEn(estado, 'raiz') * 0.5
        : bit === unos[0]
          ? luzEn(estado, 'raiz')
          : 0,
    ),
    // El 10 señala su bit. El hilo sale de debajo de su ficha.
    ...flecha(
      'elige',
      'primeros',
      [desdeDonde(0, estado) + POR_GRUPO * BIT + NUMERO / 2, DEL_HASH.y - 0.02, DEL_HASH.z[1] + 0.02],
      [enElMapa(LA_RAIZ, RAMA)[0] + 0.7, DEL_MAPA.y + ALTO.uno + 0.8, DEL_MAPA.z[0] + 0.55],
      { radio: 0.1, arco: 0.2, tendida: van > 2 },
      { luz: luzEn(estado, 'mapa') },
    ),
    // Cuelga justo debajo de los bits que cuenta. Hasta que toca contar, espera dentro del escalón.
    caja(
      'cuenta',
      'mapa',
      [
        (izquierda + derecha) / 2,
        DEL_MAPA.y - (contado ? 0.58 : 1.4),
        DEL_MAPA.z[1] + (contado ? 0.36 : -0.9),
      ],
      [derecha - izquierda, 0.12, 1.35],
      'papel',
      {
        giro: DE_PIE,
        tono: 0.4,
        luz: luzEn(estado, 'raiz'),
        // Al separar las piezas, las parejas suben, y sin esto la taparían.
        aparte: [0, 0.6, 0.1],
        impresos: contado ? [letra('un 1 debajo', 1.12)] : [],
      },
    ),
    ...RAIZ.huecos.flatMap((hueco, i): readonly Solido[] => {
      const en = enElCajon(LA_RAIZ, i, RAIZ.huecos.length);
      const suyo = i === HUECO;
      return [
        ...elCajon(`hueco/${String(i)}`, 'raiz', en, i, suyo ? luzEn(estado, 'raiz') : 0),
        ...elCable(
          `lleva/${String(i)}`,
          enElMapa(LA_RAIZ, unos[i] ?? 0)[0],
          en[0],
          toca === null || (suyo && contado),
          suyo ? luzEn(estado, 'raiz') : 0,
        ),
        ...(esNodo(hueco)
          ? [
              ficha('otro-nodo', 'hijo', [en[0], en[1] + 0.25, en[2] + 0.9], {
                dice: 'un nodo',
                ancho: 6,
                cuerpo: 1.15,
                de: NEGRO,
              }),
            ]
          : laPareja(hueco, 'pareja', en, hueco.clave === BUSCADA ? luzEn(estado, 'pareja') : 0)),
      ];
    }),
  ];
}

/* ---- Lo que hay delante ---- */

const MITAD = 12.7;
const DELANTE = { detras: 3.9, y: MESA } as const;
const EL_HIJO: Puesto = {
  mapa: [-(ANCHO - MITAD) / 2, DELANTE.y + 0.6, DELANTE.detras + 0.85],
  cajones: [-(ANCHO - MITAD) / 2, DELANTE.y + 0.3, DELANTE.detras + 3],
  paso: 0.385,
};
function elHijo(): readonly Solido[] {
  const cual = RAIZ.huecos.findIndex(esNodo);
  const hijo = RAIZ.huecos[cual];
  if (hijo === undefined || !esNodo(hijo)) throw new RangeError('En la raíz no hay ningún nodo');
  const [x] = EL_HIJO.mapa;
  const [enX, enY, enZ] = enElCajon(LA_RAIZ, cual, RAIZ.huecos.length);
  return [
    caja('hijo/atras', 'hijo', [x, DELANTE.y, DELANTE.detras + 0.8], [MITAD, 0.6, 1.6], 'plastico'),
    caja('hijo/delante', 'hijo', [x, DELANTE.y, DELANTE.detras + 3], [MITAD, 0.3, 2.8], 'plastico'),
    ...losBits('hijo/mapa', 'hijo', hijo.mapa, EL_HIJO),
    ...hijo.huecos.flatMap((hueco, i) =>
      esNodo(hueco) ? [] : laPareja(hueco, 'hijo', enElCajon(EL_HIJO, i, hijo.huecos.length)),
    ),
    ...flecha(
      'al-hijo',
      'hijo',
      [enX - 1.8, enY + 0.3, enZ + 1.1],
      [enX - 1.8, EL_HIJO.mapa[1], EL_HIJO.mapa[2] - 0.7],
      { radio: 0.12, arco: 0.5 },
      { luz: 0 },
    ),
  ];
}

const EL_COMPLETO: Puesto = {
  ...EL_HIJO,
  mapa: [(ANCHO - MITAD) / 2, DELANTE.y + 0.3, DELANTE.detras + 1.5],
};
function elCompleto(): readonly Solido[] {
  const [x, y, z] = EL_COMPLETO.mapa;
  return [
    caja('completo', 'completo', [x, DELANTE.y, z], [MITAD, 0.3, 2.4], 'plastico'),
    ...Array.from({ length: RAMAS }, (_, bit) => {
      const hay = unosDe(RAIZ.mapa).includes(bit);
      return caja(
        `completo/${String(bit)}`,
        'completo',
        enElMapa(EL_COMPLETO, bit),
        [0.33, hay ? 0.8 : 0.1, 1.9],
        hay ? LACA.material : 'papel',
        { tono: hay ? LACA.tono : 0 },
      );
    }),
    // Aquí no hay que contar: la rama 10 está en el hueco 10.
    ficha(
      `completo/${String(RAMA)}/numero`,
      'completo',
      [enElMapa(EL_COMPLETO, RAMA)[0], y + 0.75, z + 0.9],
      { dice: String(RAMA), ancho: 1.8, de: LACA },
    ),
    ficha('completo/cuantos', 'completo', [x, y - 0.3, z + 3], { dice: '32 huecos', ancho: 8.4 }),
  ];
}

/** La palabra que se busca, asomando de la máquina. Al final baja a compararse con la clave del cajón. */
function laBuscada(estado: Estado): Solido {
  const [x, y, z] = enElCajon(LA_RAIZ, HUECO, RAIZ.huecos.length);
  const comparando = estado.toca === 'pareja';
  return ficha(
    'busca',
    comparando ? 'pareja' : 'hash',
    comparando ? [x - 0.53, y + 1.65, z] : [LA_MAQUINA, DEL_HASH.y + 1.3, DEL_HASH.z[1] - 2],
    { dice: BUSCADA, ancho: 5.02, cuerpo: 1.15, luz: luzEn(estado, 'hash', 'pareja') },
  );
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  caja('mesa', null, [0, 0, 1.2], [ANCHO + 0.8, MESA, 14.6], 'carton', { canto: 0.12 }),
  escalon('del-hash', null, DEL_HASH),
  ...elHash(estado),
  laBuscada(estado),
  ...laRaiz(estado),
  ...elHijo(),
  ...elCompleto(),
];

const { pose } = conCamara(solidosDe(REPOSO), { grados: -10, altura: 40 });
export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose, solidos: solidosDe(estado) });
