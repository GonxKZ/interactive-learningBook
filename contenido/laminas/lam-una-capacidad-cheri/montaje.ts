/**
 * La capacidad es un calibre. Las dos patas son los límites y abrazan el bloque, y la aguja es la dirección, que señala
 * un byte entre ellas. Encima lleva los permisos y el sitio del sello. La etiqueta de validez es una luz que está
 * aparte, en el procesador: cuando se apaga, las patas y la aguja se recogen y el calibre ya no llega a la memoria.
 *
 * Al otro lado de la memoria hay otro calibre más pequeño, que ha salido de este. Sus patas quedan por dentro.
 *
 * La memoria está a escala: de `DESDE` a `HASTA` van 96 bytes, uno por tecla, con un hueco cada ocho.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import {
  bandeja,
  caja,
  conCamara,
  enFila,
  flecha,
  letra,
  medidaDe,
  pasosDe,
  tarjeta,
} from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

/** Lo último que ha comprobado el procesador. Cada cosa se mira cuando la anterior ha salido bien. */
const COMPROBADO = ['nada', 'validez', 'sello', 'permisos', 'limites', 'bloque'] as const;
type Comprobado = (typeof COMPROBADO)[number];

export interface Estado {
  readonly comprobado: Comprobado;
  /** Una letra ha caído encima del último byte de la dirección. */
  readonly pisada: boolean;
  /** La etiqueta: si estos 16 bytes son todavía una capacidad. */
  readonly vale: boolean;
  /** Si con ella se llega a la memoria. */
  readonly llega: boolean;
  /** La que se saca de esta: todavía dentro, ya fuera, o en uso por quien la ha recibido. */
  readonly otra: 'dentro' | 'fuera' | 'en-uso';
}

export const REPOSO: Estado = {
  comprobado: 'nada',
  pisada: false,
  vale: true,
  llega: true,
  otra: 'fuera',
};

const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'leer-un-byte': COMPROBADO.slice(1).map((comprobado) => ({ ...REPOSO, comprobado })),
  'un-byte-encima': [
    { ...REPOSO, pisada: true },
    { ...REPOSO, pisada: true, vale: false },
    { ...REPOSO, pisada: true, vale: false, llega: false },
  ],
  'prestar-un-trozo': [
    { ...REPOSO, otra: 'dentro' },
    { ...REPOSO, otra: 'fuera' },
    { ...REPOSO, otra: 'en-uso' },
  ],
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

/* ---- La memoria, a escala ---- */

const [DESDE, HASTA] = [0x4ff0, 0x5050];
const BLOQUE = { base: 0x5000, limite: 0x5020 } as const;
const TROZO = { base: 0x5008, limite: 0x5018 } as const;
/** Los ocho bytes de la dirección, de más a menos peso. Señala el 12 del bloque. */
const DIRECCION = [0x00, 0x00, 0x5d, 0x1c, 0x23, 0x8a, 0x50, 0x0c] as const;
/** La letra que cae encima, `@`, se guarda como un 64. */
const LETRA = 0x40;
const loQueSenala = (pisada: boolean): number => 0x5000 + (pisada ? LETRA : DIRECCION[7]);

const TECLA = { paso: 0.16, ancho: 0.13, alto: 0.55, fondo: 1.9 } as const;
const HUECO = 0.42;
const ANCHO = (HASTA - DESDE) * TECLA.paso + ((HASTA - DESDE) / 8 - 1) * HUECO;
/** Dónde empieza un byte, de izquierda a derecha. */
const xDe = (direccion: number): number => {
  const van = direccion - DESDE;
  return van * TECLA.paso + Math.floor(van / 8) * HUECO - ANCHO / 2;
};
const centroDe = (direccion: number): number => xDe(direccion) + TECLA.paso / 2;
/** El hueco que hay delante de un grupo de ocho, donde se mete una pata. */
const huecoAntesDe = (direccion: number): number => xDe(direccion) - HUECO / 2;

/** El centro del bloque, y el del calibre que lo abraza. */
const CENTRO_X = (huecoAntesDe(BLOQUE.base) + huecoAntesDe(BLOQUE.limite)) / 2;

const SUELO = 0.4;
/** De atrás adelante: la capacidad que se presta, la memoria y la capacidad entera. */
const Z = { otra: -4.7, teclas: -1, rotulos: 0.6, calibre: 5 } as const;

const enHexadecimal = (n: number, cifras: number): string => n.toString(16).padStart(cifras, '0');
const alFinal = (direccion: number): string => `…${enHexadecimal(direccion, 4)}`;
const entre = (
  direccion: number,
  { base, limite }: { readonly base: number; readonly limite: number },
): boolean => direccion >= base && direccion < limite;

function memoria({ comprobado, pisada, otra }: Estado): readonly Solido[] {
  const leido = comprobado === 'bloque' ? loQueSenala(pisada) : null;
  const teclas = Array.from({ length: HASTA - DESDE }, (_, i): Solido => {
    const direccion = DESDE + i;
    const suya = entre(direccion, BLOQUE);
    const seVe = otra === 'en-uso' && entre(direccion, TROZO);
    return caja(
      `byte-${enHexadecimal(direccion, 4)}`,
      suya ? 'bloque' : null,
      [centroDe(direccion), SUELO + (direccion === leido ? 0.35 : 0), Z.teclas],
      [TECLA.ancho, suya ? TECLA.alto : TECLA.alto * 0.6, TECLA.fondo],
      suya ? 'papel' : 'aluminio',
      { luz: direccion === leido || seVe ? 1 : 0, tono: suya ? 0 : -0.35, canto: 0.02 },
    );
  });
  const rotulos = Array.from({ length: (HASTA - DESDE) / 16 }, (_, i) => DESDE + 16 * i)
    .filter((direccion) => !entre(direccion, BLOQUE))
    .map((direccion) =>
      caja(
        `rotulo-${enHexadecimal(direccion, 4)}`,
        null,
        [(xDe(direccion) + xDe(direccion + 15) + TECLA.paso) / 2, SUELO, Z.rotulos],
        [3.1, 0.06, 0.95],
        'papel',
        { impresos: [letra(alFinal(direccion), 0.8)] },
      ),
    );
  // Lo que mide el bloque, donde no lo cruza la aguja.
  const cuantoMide = caja(
    'bloque-mide',
    'bloque',
    [CENTRO_X, SUELO, Z.rotulos],
    [huecoAntesDe(BLOQUE.limite) - huecoAntesDe(BLOQUE.base) - 0.6, 0.06, 0.95],
    'papel',
    {
      impresos: [
        letra(`${String(BLOQUE.limite - BLOQUE.base)} bytes`, 0.76, [1.22, 0], { letra: 'interfaz' }),
      ],
    },
  );
  const encima = [...teclas, ...rotulos, cuantoMide];
  return [bandeja('memoria', null, encima, { margen: 0.35, grosor: SUELO }), ...encima];
}

/* ---- El calibre ---- */

const CUERPO = 0.45;
const FICHA = 0.32;
const MANGO = { ancho: 4.6, fondo: 2.1 } as const;
const FILAS = { limites: Z.calibre - 2.25, direccion: Z.calibre, permisos: Z.calibre + 2.2 } as const;
const PASO_DE_BYTE = 1.95;
/** Lo que ocupan las tres filas. A su izquierda, el cuerpo sigue: ahí va el sello, con lo que mide todo delante. */
const LARGO = 2 * MANGO.ancho + huecoAntesDe(BLOQUE.limite) - huecoAntesDe(BLOQUE.base);
const COLUMNA_DEL_SELLO = 4.4;
const SELLO_X = CENTRO_X - LARGO / 2 - COLUMNA_DEL_SELLO / 2;
const SELLO_Z = Z.calibre - 1;

/** Al separarse hacen gradas: la fila de más atrás sube más, y así ninguna esconde a la que tiene detrás. */
const SUBE = {
  limites: { aparte: [0, 2.7, 0], turno: 0 },
  direccion: { aparte: [0, 1.9, 0], turno: 0.35 },
  permisos: { aparte: [0, 1.1, 0], turno: 0.7 },
  otra: { aparte: [0, 2.6, -1.4], turno: 1 },
} as const;

interface Pata {
  readonly direccion: number;
  readonly lado: -1 | 1;
  /** Dónde se apoya el mango, y lo que mide. */
  readonly y: number;
  readonly z: number;
  readonly mide: { readonly ancho: number; readonly fondo: number };
  readonly cuerpo: number;
  readonly material: Material;
  /** Lo que mide de alto la pata. Recogida, no asoma del cuerpo. */
  readonly alto: number | 'recogida';
}

/** Un mango con su límite escrito, el brazo que sale de él y, al final, la pata, metida entre dos bytes. */
function pata(
  id: string,
  pieza: string,
  { direccion, lado, y, z, mide, cuerpo, material, alto }: Pata,
  mas: Mas,
): readonly Solido[] {
  const x = huecoAntesDe(direccion);
  const [cerca, lejos] = [Z.teclas + TECLA.fondo / 2, Z.teclas - TECLA.fondo / 2];
  const recogida = alto === 'recogida';
  // Hacia la memoria se va por delante o por detrás, según de qué lado esté el mango.
  const llega = recogida ? z : z > Z.teclas ? cerca : lejos;
  const brazo = { ancho: 0.34, alto: 0.3 } as const;
  return [
    tarjeta(
      `${id}/mango`,
      pieza,
      [x + (lado * mide.ancho) / 2, y, z],
      { renglones: [alFinal(direccion)], cuerpo, ...mide, grosor: FICHA, material },
      mas,
    ),
    caja(
      `${id}/brazo`,
      pieza,
      [x, y - (recogida ? 0.1 : 0), (z + llega) / 2],
      [brazo.ancho, brazo.alto, Math.max(0.4, Math.abs(z - llega))],
      material,
      mas,
    ),
    caja(
      `${id}/pata`,
      pieza,
      recogida ? [x, y - 0.1, z] : [x, SUELO, Z.teclas],
      recogida ? [brazo.ancho, brazo.alto, 0.4] : [brazo.ancho, alto, TECLA.fondo + 0.3],
      material,
      mas,
    ),
  ];
}

const PERMISOS = [
  { cual: 'leer', deja: true },
  { cual: 'escribir', deja: true },
  { cual: 'ejecutar', deja: false },
] as const;
type Permiso = (typeof PERMISOS)[number]['cual'];

function permisos(luz: (cual: Permiso) => number): readonly Solido[] {
  let x = CENTRO_X - LARGO / 2 + 0.3;
  return PERMISOS.map(({ cual, deja }) => {
    const que = {
      renglones: [cual],
      cuerpo: 0.86,
      fondo: 1.7,
      grosor: FICHA,
      material: deja ? 'cobre' : 'carton',
    } as const;
    const [ancho] = medidaDe(que);
    const suya = tarjeta(
      `permiso-${cual}`,
      'capacidad/permisos',
      // El que falta está hundido, como una tecla que no se puede pulsar.
      [x + ancho / 2, CUERPO - (deja ? 0 : 0.24), FILAS.permisos],
      que,
      { luz: luz(cual), ...SUBE.permisos },
    );
    x += ancho + 0.25;
    return suya;
  });
}

function direccion({ comprobado, pisada, llega }: Estado): readonly Solido[] {
  const sitios = enFila(DIRECCION.length, PASO_DE_BYTE, [CENTRO_X, CUERPO, FILAS.direccion]);
  const ultimo = DIRECCION.length - 1;
  // La aguja sale justo enfrente del byte que señala.
  const eje: V3 = [centroDe(loQueSenala(false)), CUERPO + FICHA, FILAS.direccion - 0.9];
  const senala = loQueSenala(pisada);
  const seCompara = comprobado === 'limites' || comprobado === 'bloque';
  return [
    ...DIRECCION.map((valor, i) => {
      const conLetra = pisada && i === ultimo;
      return caja(
        `direccion-${String(i)}`,
        'capacidad/direccion',
        sitios[i] ?? eje,
        [PASO_DE_BYTE - 0.08, FICHA, 1.9],
        'papel',
        {
          impresos: [letra(enHexadecimal(conLetra ? LETRA : valor, 2), 1.3)],
          luz: conLetra ? 1 : 0,
          tono: i % 2 === 0 ? 0 : -0.12,
          ...SUBE.direccion,
        },
      );
    }),
    ...flecha(
      'aguja',
      'capacidad/direccion',
      eje,
      llega ? [centroDe(senala), SUELO + TECLA.alto + 0.5, Z.teclas + 0.4] : [eje[0], eje[1], eje[2] - 0.9],
      // Si señala fuera, pasa por encima de la pata.
      { radio: 0.13, arco: pisada && llega ? 2.2 : 0.1 },
      { luz: !llega ? 0 : pisada || seCompara ? 1 : 0.25, ...SUBE.direccion },
    ),
    // La letra que ha caído, delante del byte que ha cambiado.
    ...(pisada
      ? [
          caja(
            'letra',
            'capacidad/direccion',
            [sitios[ultimo]?.[0] ?? 0, CUERPO, FILAS.permisos],
            [1.8, 0.7, 1.7],
            'papel',
            { impresos: [letra('@', 1.3)], luz: 1, ...SUBE.direccion },
          ),
        ]
      : []),
  ];
}

function calibre(estado: Estado): readonly Solido[] {
  const { comprobado, vale, llega, otra } = estado;
  const van = COMPROBADO.indexOf(comprobado);
  const mirado = (cual: Comprobado): number => (van >= COMPROBADO.indexOf(cual) ? 1 : 0);
  /** Antes de sacar otra se enciende todo lo que tiene esta para dar. */
  const da = otra === 'dentro' ? 1 : 0;
  return [
    caja(
      'calibre',
      'capacidad',
      [CENTRO_X - COLUMNA_DEL_SELLO / 2, 0, Z.calibre],
      [LARGO + COLUMNA_DEL_SELLO + 0.5, CUERPO, 7.1],
      'laca',
      { tono: vale ? 0 : -0.5 },
    ),
    caja('calibre-mide', 'capacidad', [SELLO_X, CUERPO, FILAS.permisos + 0.15], [4, 0.08, 1.4], 'papel', {
      impresos: [letra('128 bits', 0.88, [0, 0], { letra: 'interfaz' })],
    }),
    ...direccion(estado),
    ...permisos((cual) =>
      cual === 'leer' ? Math.max(mirado('permisos'), da) : cual === 'escribir' ? da : 0,
    ),
    {
      id: 'sello/cerco',
      pieza: 'capacidad/sello',
      forma: 'cilindro',
      en: [SELLO_X, CUERPO, SELLO_Z],
      mide: [3.8, 0.22, 3.8],
      material: 'cobre',
      ...SUBE.permisos,
    },
    {
      id: 'sello',
      pieza: 'capacidad/sello',
      forma: 'cilindro',
      en: [SELLO_X, CUERPO + 0.22, SELLO_Z],
      mide: [3.2, 0.08, 3.2],
      material: 'papel',
      luz: mirado('sello'),
      ...SUBE.permisos,
      impresos: [
        letra('sin', 0.86, [0, -0.5], { letra: 'interfaz' }),
        letra('sellar', 0.86, [0, 0.5], { letra: 'interfaz' }),
      ],
    },
    ...(['base', 'limite'] as const).flatMap((cual) =>
      pata(
        cual,
        'capacidad/limites',
        {
          direccion: BLOQUE[cual],
          lado: cual === 'base' ? -1 : 1,
          y: CUERPO,
          z: FILAS.limites,
          mide: MANGO,
          cuerpo: 1.15,
          material: 'oro',
          alto: llega ? 1.5 : 'recogida',
        },
        { luz: Math.max(mirado('limites'), da), ...SUBE.limites },
      ),
    ),
  ];
}

/* ---- La luz ---- */

/** Un piloto: el casquillo y media bola que asoma. */
const piloto = (
  id: string,
  pieza: string,
  [x, y, z]: V3,
  ancho: number,
  luz: number,
  mas: Mas = {},
): readonly Solido[] => [
  {
    id: `${id}/casquillo`,
    pieza,
    forma: 'cilindro',
    en: [x, y, z],
    mide: [ancho * 1.3, ancho * 0.28, ancho * 1.3],
    material: 'aluminio',
    ...mas,
  },
  {
    id: `${id}/luz`,
    pieza,
    forma: 'esfera',
    en: [x, y - ancho * 0.2, z],
    mide: [ancho, ancho, ancho],
    material: 'vidrio',
    ...mas,
    luz,
  },
];

function etiqueta({ comprobado, vale }: Estado): readonly Solido[] {
  const [x, z] = [CENTRO_X + LARGO / 2 + 3.9, Z.calibre + 0.2];
  return [
    caja('procesador', 'validez', [x, 0, z], [5, 0.45, 6.2], 'silicio'),
    ...piloto('validez', 'validez', [x, 0.45, z - 1.2], 2.4, vale ? 1 : 0),
    caja('validez-dice', 'validez', [x, 0.45, z + 1.9], [4, 0.1, 2.2], 'papel', {
      luz: comprobado === 'validez' ? 1 : 0,
      impresos: [
        letra('1 bit', 0.9, [0, -0.52], { letra: 'interfaz' }),
        letra(vale ? 'vale' : 'no vale', 0.9, [0, 0.52], { letra: 'interfaz' }),
      ],
    }),
    ...flecha(
      'validez-hilo',
      'validez',
      [x - 2.5, 0.3, z - 1.2],
      [CENTRO_X + LARGO / 2 + 0.25, 0.3, z - 1.2],
      { radio: 0.12, arco: 0 },
      { luz: vale ? 1 : 0 },
    ),
  ];
}

/* ---- La que ha salido de ella ---- */

const OTRO_MANGO = { ancho: 4.1, fondo: 1.8 } as const;

function prestada({ otra }: Estado): readonly Solido[] {
  // Antes de sacarla no hay nada: la grande tiene todo lo que ella va a llevar.
  if (otra === 'dentro') return [];
  const mas = { luz: otra === 'en-uso' ? 1 : 0, ...SUBE.otra } as const;
  const largo = 2 * OTRO_MANGO.ancho + huecoAntesDe(TROZO.limite) - huecoAntesDe(TROZO.base);
  return [
    caja('otra', 'mas-estrecha', [CENTRO_X, 0, Z.otra], [largo + 0.4, 0.4, 2.2], 'laca', {
      tono: 0.3,
      ...SUBE.otra,
    }),
    ...(['base', 'limite'] as const).flatMap((cual) =>
      pata(
        `otra-${cual}`,
        'mas-estrecha',
        {
          direccion: TROZO[cual],
          lado: cual === 'base' ? -1 : 1,
          y: 0.4,
          z: Z.otra,
          mide: OTRO_MANGO,
          cuerpo: 1,
          material: 'oxido',
          alto: 1,
        },
        mas,
      ),
    ),
    caja('otra-leer', 'mas-estrecha', [CENTRO_X, 0.4, Z.otra], [2.9, FICHA, 1.5], 'cobre', {
      ...mas,
      impresos: [letra('leer', 0.95)],
    }),
    ...piloto('otra-vale', 'mas-estrecha', [CENTRO_X + largo / 2 + 1.1, 0, Z.otra], 1, 1, SUBE.otra),
  ];
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...memoria(estado),
  ...calibre(estado),
  ...etiqueta(estado),
  ...prestada(estado),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const POSE = conCamara(solidosDe(REPOSO), { grados: -12, altura: 47 }).pose;

export const montaje = (estado: Estado): Montaje => ({
  metros: 1e-2,
  pose: POSE,
  solidos: solidosDe(estado),
});
