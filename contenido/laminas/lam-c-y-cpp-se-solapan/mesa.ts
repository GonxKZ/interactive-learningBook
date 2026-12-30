/**
 * La mesa de pruebas. Arriba, en un atril, el programa, y debajo, lo que hace compilado como C, sobre cobre, y compilado
 * como C++, sobre aluminio. Ocupa el sitio de lo común mientras se cuenta un caso.
 */
import { PARTE_DE_LETRA } from '#dominio/grabado/letra.ts';
import { anchoDeLetra } from '#dominio/montaje/camara.ts';
import { caja, flecha, letra } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Impreso, Material, Solido, V3 } from '#dominio/montaje/montaje.ts';
import { CASOS } from './casos.ts';
import type { Bloque, Lenguaje, Prueba, Resultado } from './casos.ts';

/**
 * Lo que avanza una letra, en cuerpos. La de código, lo que mide en su fuente, y así los renglones de un programa empiezan
 * todos a la par. Las de leer no avanzan todas lo mismo: lo que ocupan de media en un rótulo, y lo que no pasan nunca.
 *
 * A un texto se le guarda más sitio del que ocupa (`anchoDeLetra`), y la cámara se aleja hasta que cabe ese sitio. Por eso
 * lo largo se mide con las dos cuentas.
 */
const DE_CODIGO = 0.5 * PARTE_DE_LETRA;
const DE_LEER = { media: 0.37, tope: 0.42 } as const;
export const anchoDe = (texto: string, cuerpo: number, cada: number = DE_CODIGO): number =>
  Array.from(texto).length * cada * cuerpo;
const RENGLON = 1.25;

const MESA = { izquierda: -15.6, derecha: 1.4, suelo: 0.6 } as const;
const ANCHO = MESA.derecha - MESA.izquierda;
const CENTRO = (MESA.izquierda + MESA.derecha) / 2;
/** Un atril echado hacia quien lee. Tumbada del todo, y siendo lo que está más lejos, la letra no se lee en un teléfono. */
const ATRIL = { delante: -1.72, fondo: 4.8, grosor: 0.25, grados: 22 } as const;
const FILA = {
  fondo: 4.1,
  grosor: 0.3,
  c: { z: 0.5, nombre: 'C', material: 'cobre' },
  cpp: { z: 4.85, nombre: 'C++', material: 'aluminio' },
} as const;
/** Por dónde pisa lo que hay en una fila. */
const PISO = MESA.suelo + FILA.grosor;
/** Lo que se deja a la izquierda de cada fila para el nombre del lenguaje. */
const MARGEN = 2.35;
const AIRE = 0.25;
const ROTULO = { cuerpo: 0.88, z: -1.35 } as const;

const luzSi = (cierto: boolean | undefined, cuanta = 1): number => (cierto === true ? cuanta : 0);
const deLeer = (texto: string, cuerpo: number, en: Impreso['en'], tinta?: Impreso['tinta']): Impreso =>
  letra(texto, cuerpo, en, { letra: 'interfaz', ...(tinta !== undefined && { tinta }) });
/**
 * Lo que no ha salido va en verde. Con su tono, una cara pide letra blanca o negra según le dé la luz; más oscura, siempre
 * blanca. Al cobre le pasa al revés: un poco más claro, la letra negra se lee mejor.
 */
const TONOS: Partial<Readonly<Record<Material, number>>> = { laca: -0.7, cobre: 0.2 };
export const tonoDe = (material: Material): number => TONOS[material] ?? 0;

/* El programa ------------------------------------------------------------------------------------------ */

const elMasLargo = (textos: readonly string[]): string =>
  textos.reduce((uno, otro) => (otro.length > uno.length ? otro : uno), '');

/** El cuerpo de la letra y dónde empiezan los renglones. Es lo mismo en todos los pasos de un caso, para que al pasar de uno a otro no se mueva. */
const COMO_SE_ESCRIBE: ReadonlyMap<Prueba, { readonly cuerpo: number; readonly izquierda: number }> = new Map(
  Object.values(CASOS).flatMap((pruebas) => {
    const renglones = Math.max(...pruebas.map(({ programa }) => programa.length));
    const largo = elMasLargo(pruebas.flatMap(({ programa }) => programa));
    const cuerpo = Math.min(
      1.5,
      (ANCHO + 0.1) / anchoDeLetra(largo, 1),
      (ATRIL.fondo - 0.35) / (RENGLON * renglones),
    );
    return pruebas.map((una) => [una, { cuerpo, izquierda: -anchoDe(largo, cuerpo) / 2 }] as const);
  }),
);

/** Un punto del atril: lo que se ha subido por la hoja desde su canto de delante, y lo que se despega de ella. */
function enElAtril(sube: number, despega = 0): V3 {
  const angulo = (ATRIL.grados * Math.PI) / 180;
  const [seno, coseno] = [Math.sin(angulo), Math.cos(angulo)];
  return [
    CENTRO,
    MESA.suelo + sube * seno + despega * coseno,
    ATRIL.delante - sube * coseno + despega * seno,
  ];
}

function programa(prueba: Prueba): readonly Solido[] {
  const { de = 'hoja', mira, renglones } = prueba;
  const { cuerpo = 0.8, izquierda = 0 } = COMO_SE_ESCRIBE.get(prueba) ?? {};
  const largo = ANCHO - 0.5;
  const echado: Mas = { giro: [ATRIL.grados, 0, 0] };
  const [, alto, detras] = enElAtril(ATRIL.fondo - 0.4);
  return [
    caja('atril', mira, [CENTRO, MESA.suelo, detras], [ANCHO - 1, alto - MESA.suelo, 0.3], 'electrodo'),
    caja(de, mira, enElAtril(ATRIL.fondo / 2), [ANCHO, ATRIL.grosor, ATRIL.fondo], 'papel', echado),
    ...prueba.programa.map((texto, i) => {
      const encendido = renglones.includes(i);
      const baja = (i - (prueba.programa.length - 1) / 2) * RENGLON * cuerpo;
      return caja(
        `renglon-${String(i)}`,
        mira,
        enElAtril(ATRIL.fondo / 2 - baja, ATRIL.grosor),
        [largo, encendido ? 0.32 : 0.06, 1.18 * cuerpo],
        'papel',
        {
          ...echado,
          luz: luzSi(encendido, 0.55),
          impresos: [letra(texto, cuerpo, [izquierda + anchoDe(texto, cuerpo) / 2, 0])],
        },
      );
    }),
  ];
}

/* Lo que sale, a la derecha de la fila ------------------------------------------------------------------ */

interface Letrero {
  readonly id: string;
  readonly renglones: readonly string[];
  readonly material: Material;
  readonly cuerpo: number;
  readonly deLeer?: boolean;
}
/** Lo que contesta el compilador va mayor si está solo en su fila, mientras quepa. */
function letrerosDe({ sale, cae, dice, compila, nota, bloques }: Resultado): readonly Letrero[] {
  const cuerpo =
    bloques === undefined && dice !== undefined
      ? Math.min(
          1,
          3.75 / (dice.length * RENGLON + 0.35),
          (ANCHO - MARGEN) / anchoDeLetra(elMasLargo(dice), 1),
        )
      : 0.85;
  const deLeer = { cuerpo: 0.95, deLeer: true } as const;
  return [
    ...(sale === undefined
      ? []
      : [{ id: 'sale', renglones: sale, material: 'resina', cuerpo: 0.95 } as const]),
    ...(cae === true ? [{ id: 'cae', renglones: ['se cae'], material: 'laca', ...deLeer } as const] : []),
    ...(dice === undefined ? [] : [{ id: 'dice', renglones: dice, material: 'laca', cuerpo } as const]),
    ...(compila === true
      ? [{ id: 'compila', renglones: ['compila'], material: 'papel', ...deLeer } as const]
      : []),
    ...(nota === undefined
      ? []
      : [{ id: 'nota', renglones: [nota], material: 'carton', ...deLeer } as const]),
  ];
}
const anchoDelLetrero = ({ renglones, cuerpo, deLeer: comoTexto }: Letrero): number =>
  Math.max(...renglones.map((uno) => anchoDe(uno, cuerpo, comoTexto === true ? DE_LEER.tope : DE_CODIGO))) +
  0.9;

function letreros(
  fila: Lenguaje,
  mira: string,
  suyos: readonly Letrero[],
  [izquierda, y, z]: V3,
  ancho: number,
): readonly Solido[] {
  const fondos = suyos.map(({ renglones, cuerpo }) => (renglones.length * RENGLON + 0.35) * cuerpo);
  const total = fondos.reduce((suma, uno) => suma + uno, (suyos.length - 1) * 0.15);
  let desde = z - total / 2;
  return suyos.map(({ id, renglones, material, cuerpo, deLeer: comoTexto }, i) => {
    const fondo = fondos[i] ?? 0;
    const centro = desde + fondo / 2;
    desde += fondo + 0.15;
    const tinta = material === 'papel' || material === 'carton' ? 'tinta' : 'claro';
    return caja(`${fila}-${id}`, mira, [izquierda + ancho / 2, y, centro], [ancho, 0.4, fondo], material, {
      tono: tonoDe(material),
      impresos: renglones.map((uno, j) => {
        const en = [0, (j - (renglones.length - 1) / 2) * RENGLON * cuerpo] as const;
        return comoTexto === true ? deLeer(uno, cuerpo, en, tinta) : letra(uno, cuerpo, en, { tinta });
      }),
    });
  });
}

/* Los bloques ------------------------------------------------------------------------------------------- */

const BLOQUE = { alto: 0.7, fondo: 2.1, z: 0.8 } as const;
const BANDEJA = { alto: 0.18, fondo: 2.35 } as const;
/** La tarjeta de un nombre. Lo que se ve desde los demás archivos asoma por encima de la bandeja. */
const TARJETA = { alto: 0.3, fondo: 1.1, asoma: 0.75 } as const;

interface Puesto {
  readonly bloque: Bloque;
  readonly x: number;
  readonly ancho: number;
}
/** Dónde cae cada bloque, de izquierda a derecha, en lo que dejan libre el nombre del lenguaje y los letreros. */
function repartir({ bloques = [], sitios = 0 }: Resultado, desde: number, hasta: number): readonly Puesto[] {
  const total = Math.max(
    sitios,
    bloques.reduce((suma, uno) => suma + (uno.sitios ?? 1), 0),
  );
  const cabe = (hasta - desde) / total;
  let x = desde;
  return bloques.map((bloque) => {
    const cada = bloque.nombres === undefined ? Math.min(cabe, 4.4) : cabe;
    const ancho = cada * (bloque.sitios ?? 1);
    x += ancho;
    return { bloque, x: x - ancho / 2, ancho: ancho - AIRE };
  });
}

/** El cuerpo con el que caben todos, sin pasar de lo que se pide. */
const queQuepa = (tope: number, textos: readonly (readonly [texto: string, ancho: number])[]): number =>
  Math.min(tope, ...textos.map(([texto, ancho]) => ancho / anchoDe(texto === '' ? ' ' : texto, 1)));

const cuerpoDeLosNombres = ({ bloque: { nombres = [] }, ancho }: Puesto): number =>
  queQuepa(
    1,
    nombres.map(({ texto }) => [texto, ancho - 0.75]),
  );
/** Lo que ocupa la tarjeta en su bandeja. Si hay dos, son iguales, porque una tapa a la otra. */
const anchoDeLaTarjeta = (puesto: Puesto): number =>
  Math.max(
    ...(puesto.bloque.nombres ?? []).map(({ texto }) => anchoDe(texto, cuerpoDeLosNombres(puesto))),
    0,
  ) + 0.5;
const asoma = ({ nombres = [] }: Bloque): number => (nombres[0]?.fuera === true ? TARJETA.asoma : 0);

/** Si hay dos, el segundo está puesto encima del primero, que es más hondo para que se lea por detrás. */
function nombres(id: string, mira: string, puesto: Puesto, z: number): readonly Solido[] {
  const { bloque, x } = puesto;
  const { nombres: suyos = [] } = bloque;
  const cuerpo = cuerpoDeLosNombres(puesto);
  const ancho = anchoDeLaTarjeta(puesto);
  const conOtro = suyos.length > 1;
  return suyos.map(({ texto, fuera, luz }, i) => {
    const tapado = conOtro && i === 0;
    const sube = asoma(bloque) + i * TARJETA.alto;
    return caja(
      `${id}-${String(i)}`,
      mira,
      [x, PISO + BANDEJA.alto + sube, z + (conOtro ? i * 0.52 - 0.04 : 0)],
      [ancho, TARJETA.alto, tapado ? 2.05 : TARJETA.fondo],
      fuera === true ? 'oro' : 'papel',
      {
        luz: luzSi(luz, fuera === true ? 0.5 : 0.8),
        impresos: [letra(texto, cuerpo, [0, tapado ? -0.53 : 0])],
      },
    );
  });
}

function bloques(fila: Lenguaje, mira: string, puestos: readonly Puesto[], z: number): readonly Solido[] {
  const cuerpo = queQuepa(
    1.3,
    puestos.map(({ bloque: { texto = '' }, ancho }) => [texto, ancho - 0.5]),
  );
  return puestos.flatMap((puesto, i) => {
    const { bloque, x, ancho } = puesto;
    const id = `${fila}-${String(i)}`;
    if (bloque.nombres !== undefined)
      return [
        caja(id, mira, [x, PISO, z + BLOQUE.z], [ancho, BANDEJA.alto, BANDEJA.fondo], 'carton'),
        ...nombres(id, mira, puesto, z + BLOQUE.z),
      ];
    const { texto = '', material = 'ceramica', luz } = bloque;
    return [
      caja(id, mira, [x, PISO, z + BLOQUE.z], [ancho, BLOQUE.alto, BLOQUE.fondo], material, {
        tono: tonoDe(material),
        luz: luzSi(luz, 0.7),
        ...(texto !== '' && {
          impresos: [letra(texto, cuerpo, [0, 0], material === 'laca' ? { tinta: 'claro' } : {})],
        }),
      }),
    ];
  });
}

/* La pila ------------------------------------------------------------------------------------------------- */

/** Lo que mide la pila en el Linux donde se ha probado, 8 MiB, y lo que ocupa aquí un millón de bytes. */
export const PILA = 8_388_608;
/** Con esto caben en la fila la pila y, a su lado, los doce millones que se piden fuera de ella. */
const MILLON = 0.66;
const largoDe = (cuantos: number): number => (cuantos / 1e6) * MILLON;
/** «8 000 000», con el espacio fino que separa los millares. */
const conMillares = (cuantos: number): string => String(cuantos).replace(/\B(?=(\d{3})+$)/gu, '\u202f');

type Pila = NonNullable<Resultado['pila']>;
/** Dónde empieza la pila, y dónde, lo que se pide aparte. */
const DESDE = { pila: MESA.izquierda + MARGEN + 0.1, aparte: MESA.izquierda + MARGEN + largoDe(PILA) + 0.65 };
/** Lo que se lee detrás de cada una. Cuando hay dos, el tamaño de la pila ya se ha visto y no cabe. */
const rotulosDeLaPila = ({ aparte }: Pila): readonly Rotulo[] => {
  const dice = aparte === undefined ? `la pila, ${conMillares(PILA)} bytes` : 'la pila';
  return [
    [dice, DESDE.pila + anchoDe(dice, ROTULO.cuerpo, DE_LEER.media) / 2],
    ...(aparte === undefined ? [] : [['en otra parte', DESDE.aparte + largoDe(aparte) / 2] as const]),
  ];
};

function pila(fila: Lenguaje, mira: string, { dentro, aparte }: Pila, zDeLaFila: number): readonly Solido[] {
  const id = `${fila}-pila`;
  const z = zDeLaFila + BLOQUE.z;
  const desde = DESDE.pila;
  const mide = largoDe(PILA);
  const cabe = Math.min(largoDe(dentro), mide);
  const sobra = Math.max(largoDe(dentro) - mide, 0);
  const cabeLaCifra = cabe > 4;
  const pared = (cual: string, x: number, dz: number, ancho: number, fondo: number): Solido =>
    caja(`${id}-${cual}`, mira, [x, PISO, z + dz], [ancho, 0.55, fondo], 'electrodo');
  return [
    caja(id, mira, [desde + mide / 2, PISO, z], [mide, 0.12, 1.6], 'electrodo', {
      impresos: cabeLaCifra ? [] : [letra(`${conMillares(dentro)} bytes`, 0.95, [0.2, 0.05])],
    }),
    pared('detras', desde + mide / 2, -0.85, mide + 0.2, 0.1),
    pared('delante', desde + mide / 2, 0.85, mide + 0.2, 0.1),
    pared('izquierda', desde - 0.05, 0, 0.1, 1.6),
    pared('derecha', desde + mide + 0.05, 0, 0.1, 1.6),
    caja(`${id}-gastada`, mira, [desde + cabe / 2, PISO + 0.12, z], [cabe, 0.5, 1.3], 'dato', {
      luz: 0.6,
      minimo: 3,
      impresos: cabeLaCifra ? [letra(conMillares(dentro), 1)] : [],
    }),
    ...(sobra > 0
      ? [
          caja(`${id}-rebosa`, mira, [desde + mide + sobra / 2, PISO + 0.62, z], [sobra, 0.5, 1.3], 'laca', {
            luz: 0.8,
          }),
        ]
      : []),
    ...(aparte === undefined
      ? []
      : [
          caja(
            `${id}-aparte`,
            mira,
            [DESDE.aparte + largoDe(aparte) / 2, PISO, z],
            [largoDe(aparte), 0.5, 1.3],
            'dato',
            { luz: 0.6, impresos: [letra(`${conMillares(aparte)} bytes`, 1)] },
          ),
          ...flecha(
            `${id}-va`,
            mira,
            [desde + 0.1, PISO + 0.66, z - 0.45],
            [DESDE.aparte + 0.35, PISO + 0.55, z - 0.45],
            { radio: 0.1, arco: 0.3, material: 'tungsteno' },
            { luz: 0.4 },
          ),
        ]),
  ];
}

/* Las filas -------------------------------------------------------------------------------------------------- */

type Rotulo = readonly [texto: string, x: number];
interface Puesta {
  readonly puestos: readonly Puesto[];
  readonly z: number;
  readonly solidos: readonly Solido[];
}

const rotulosDe = (puestos: readonly Puesto[]): readonly Rotulo[] =>
  puestos.flatMap(({ bloque: { rotulo }, x }) => (rotulo === undefined ? [] : [[rotulo, x] as const]));

function fila(lenguaje: Lenguaje, mira: string, suyo: Resultado): Puesta {
  const { z, nombre, material } = FILA[lenguaje];
  const izquierda = MESA.izquierda + MARGEN;
  const derecha = MESA.derecha - AIRE;
  const conBloques = suyo.bloques !== undefined || suyo.pila !== undefined;
  const alLado = letrerosDe(suyo);
  const ancho = Math.max(0, ...alLado.map(anchoDelLetrero));
  const puestos = repartir(suyo, izquierda, alLado.length === 0 ? derecha : derecha - ancho - 0.3);
  const rotulos = [...rotulosDe(puestos), ...(suyo.pila === undefined ? [] : rotulosDeLaPila(suyo.pila))];
  return {
    puestos,
    z,
    solidos: [
      caja(`fila-${lenguaje}`, mira, [CENTRO, MESA.suelo, z], [ANCHO, FILA.grosor, FILA.fondo], material, {
        tono: tonoDe(material),
        impresos: [
          letra(nombre, 1.35, [MARGEN / 2 - ANCHO / 2, suyo.con === undefined ? 0 : -0.55]),
          ...(suyo.con === undefined ? [] : [letra(suyo.con, 0.95, [MARGEN / 2 - ANCHO / 2, 0.8])]),
          ...rotulos.map(([rotulo, x]) => deLeer(rotulo, ROTULO.cuerpo, [x - CENTRO, ROTULO.z])),
        ],
      }),
      ...bloques(lenguaje, mira, puestos, z),
      ...(suyo.pila === undefined ? [] : pila(lenguaje, mira, suyo.pila, z)),
      ...letreros(lenguaje, mira, alLado, [conBloques ? derecha - ancho : izquierda, PISO, z], ancho),
    ],
  };
}

/**
 * Donde empieza o acaba una flecha. En un bloque, en el canto de detrás de su tapa, para no pisar lo que lleva escrito. En
 * un nombre, en el lado de su tarjeta que mira a la otra. Si va de una fila a la otra, sale por detrás y entra por delante,
 * en una esquina, para no pisar el rótulo.
 */
function cabo(puesto: Puesto, z: number, lado: number, delante: number): V3 {
  const { bloque, x, ancho } = puesto;
  if (bloque.nombres === undefined)
    return [x + lado * ancho * 0.27, PISO + BLOQUE.alto + 0.05, z + BLOQUE.z - 0.75];
  const medio = anchoDeLaTarjeta(puesto) / 2;
  return [
    delante === 0 ? x + lado * medio : x + medio - 0.25,
    PISO + BANDEJA.alto + asoma(bloque) + TARJETA.alto / 2,
    z + BLOQUE.z + (delante * TARJETA.fondo) / 2,
  ];
}

function flechas(mira: string, puestas: Readonly<Record<Lenguaje, Puesta>>): readonly Solido[] {
  return (['c', 'cpp'] as const).flatMap((lenguaje) =>
    puestas[lenguaje].puestos.flatMap((puesto, i) =>
      (puesto.bloque.va ?? []).flatMap(([otra, cual]) => {
        const alli = puestas[otra].puestos[cual];
        if (alli === undefined) return [];
        const cruza = otra !== lenguaje;
        const lado = cruza ? 0 : Math.sign(alli.x - puesto.x);
        return flecha(
          `va-${lenguaje}-${String(i)}-${otra}-${String(cual)}`,
          mira,
          cabo(puesto, puestas[lenguaje].z, lado, cruza ? -1 : 0),
          cabo(alli, puestas[otra].z, -lado, cruza ? 1 : 0),
          { radio: 0.11, arco: cruza ? 0.25 : 0.45, material: 'tungsteno' },
          { luz: 0.4 },
        );
      }),
    ),
  );
}

export function mesaDePruebas(prueba: Prueba): readonly Solido[] {
  const { mira } = prueba;
  const puestas = { c: fila('c', mira, prueba.c), cpp: fila('cpp', mira, prueba.cpp) };
  return [...programa(prueba), ...puestas.c.solidos, ...puestas.cpp.solidos, ...flechas(mira, puestas)];
}
