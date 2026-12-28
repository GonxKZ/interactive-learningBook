/**
 * Los dos aros, apuntados de las dos maneras. A la izquierda hay cinco imágenes, y cada una está hecha de lo que guarda: la
 * del sitio tiene relieve, la de la normal lleva alfileres que salen hacia donde mira la superficie, y en la última cada
 * triángulo es de un tono. A la derecha solo está la última. Delante van los bytes de una muestra, uno por botón, y una
 * aguja señala el mismo píxel en todas.
 *
 * Al fondo está la imagen con luz, que es para lo que se guarda, y a su lado lo que sigue en la memoria.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import { cartel, conComa } from '../lam-cauce-grafico/cartel.ts';
import { deColor, gris } from '../lam-grafo-de-un-fotograma-diferido/mosaico.ts';
import type { Cuenta } from '../lam-grafo-de-un-fotograma-diferido/mosaico.ts';
import {
  ALTO,
  ANCHO,
  BYTES,
  enLaMalla,
  enLaPantalla,
  luzDe,
  MUESTRAS,
  muestraEn,
  pesosEn,
  PIXEL,
  separa,
  TUBO,
  verticesDe,
  VUELTA,
} from './escena.ts';
import type { Muestra } from './escena.ts';

const GUARDADAS = ['posicion', 'normal', 'mate', 'brillo', 'quien'] as const;
type Guardada = (typeof GUARDADAS)[number];

export interface Estado {
  readonly mira: Guardada | 'flaco' | 'copia' | 'triangulo' | 'vertices' | 'texturas' | null;
  /** Lo que se sabe ya de la superficie: dónde está, hacia dónde mira, su color y su brillo. */
  readonly sabe: number;
}
export const REPOSO: Estado = { mira: null, sabe: 4 };
export const estadoDelPaso = pasosDe<Estado>({
  'con-el-g-bufer': [
    { mira: 'posicion', sabe: 1 },
    { mira: 'normal', sabe: 2 },
    { mira: 'mate', sabe: 3 },
    { mira: 'brillo', sabe: 4 },
  ],
  'con-el-otro': [
    { mira: 'flaco', sabe: 0 },
    { mira: 'copia', sabe: 0 },
    { mira: 'triangulo', sabe: 0 },
    // Con los tres vértices colocados se sabe otra vez el sitio y la normal. Con las texturas, lo demás.
    { mira: 'vertices', sabe: 2 },
    { mira: 'texturas', sabe: 4 },
  ],
}) satisfies EstadoDelPaso<Estado>;

// — Medidas ——————————————————————————————————————————————————————————————————————————————————

const PASO = 3.5;
const enX = (cual: Guardada): number => -9.7 + GUARDADAS.indexOf(cual) * PASO;
const DEL_FLACO = 9.55;
const PLACA: V3 = [3.1, 0.14, 2.3];
/** Lo que mide un píxel en una placa, y lo que mide en la imagen del fondo. */
const LADO = 0.104;
const LADO_DEL_FONDO = 0.22;
const SOBRE_LA_PLACA = PLACA[1] + LADO * 0.4;
const LADRILLOS = 1.85;
const LETREROS = 3.75;

/** Del centro de una imagen al de un píxel, hacia la derecha y hacia quien mira. */
const enPlaca = (columna: number, fila: number, lado = LADO): readonly [x: number, z: number] => [
  (columna + 0.5 - ANCHO / 2) * lado,
  (fila + 0.5 - ALTO / 2) * lado,
];
const SUBE: Mas = { aparte: [0, 0.7, 0] };
const SIGUE = muestraEn(PIXEL.x, PIXEL.y);
const [SU_COPIA, SU_TRIANGULO] = separa(SIGUE.id);

const VISIBLES = MUESTRAS.flatMap((muestra, i) =>
  muestra === null ? [] : [{ muestra, columna: i % ANCHO, fila: Math.floor(i / ANCHO) }],
);

// — Las imágenes ————————————————————————————————————————————————————————————————————————————

interface Grano {
  readonly en: V3;
  readonly cuenta: Pick<Cuenta, 'material' | 'tono'>;
}
/** Una nube por cada clase de cuenta. */
function nubes(
  id: string,
  pieza: string | null,
  en: V3,
  granos: readonly Grano[],
  lado: number,
  mas: Mas = {},
) {
  const porCuenta = new Map<string, Grano[]>();
  for (const grano of granos) {
    const clave = `${grano.cuenta.material}${String(grano.cuenta.tono)}`;
    porCuenta.set(clave, [...(porCuenta.get(clave) ?? []), grano]);
  }
  return [...porCuenta].map(([clave, suyos]): Solido => ({
    id: `${id}/${clave}`,
    ...(pieza !== null && { pieza }),
    forma: 'nube',
    en,
    material: suyos[0]?.cuenta.material ?? 'papel',
    tono: suyos[0]?.cuenta.tono ?? 0,
    // Un poco más grandes que su hueco: así se tocan y no se ve el fondo.
    diametro: lado * 1.45,
    puntos: new Float32Array(suyos.flatMap(({ en: [x, y, z] }) => [x, y, z, 1])),
    ...mas,
  }));
}

/** Lo que sobresale en el relieve: el punto más cercano, algo menos de una unidad. */
const RELIEVE = 0.52;
const HONDO = Math.min(...VISIBLES.map(({ muestra }) => muestra.posicion[2]));
const relieve = ({ posicion }: Muestra): number => (posicion[2] - HONDO) * RELIEVE;
/** El relieve no tiene agujeros: cada columna baja hasta la más baja de sus vecinas. */
function enRelieve(): readonly Grano[] {
  const alturas = new Map(
    VISIBLES.map(({ muestra, columna, fila }) => [`${String(columna)} ${String(fila)}`, relieve(muestra)]),
  );
  return VISIBLES.flatMap(({ muestra, columna, fila }) => {
    const [x, z] = enPlaca(columna, fila);
    const suya = relieve(muestra);
    const vecinas = [
      [columna - 1, fila],
      [columna + 1, fila],
      [columna, fila - 1],
      [columna, fila + 1],
    ].map(([c = 0, f = 0]) => alturas.get(`${String(c)} ${String(f)}`) ?? 0);
    const cuantas = Math.max(1, Math.ceil((suya - Math.min(suya, ...vecinas)) / LADO));
    return Array.from({ length: cuantas }, (_, i): Grano => ({
      en: [x, SOBRE_LA_PLACA + suya - i * LADO, z],
      cuenta: gris(0.35 + (0.65 * suya) / (RELIEVE * 1.7)),
    }));
  });
}

const TONOS_DE_TRIANGULO = [-0.55, 0.5, -0.1, 0.9, 0.2] as const;
/** Dos triángulos vecinos no salen nunca del mismo tono. */
function tonoDe(triangulo: number): number {
  const [i, j] = [Math.floor(triangulo / 2 / TUBO), Math.floor(triangulo / 2) % TUBO];
  return TONOS_DE_TRIANGULO[(i * 2 + j * 4 + (triangulo % 2)) % TONOS_DE_TRIANGULO.length] ?? 0;
}
const conNumero = ({ id }: Muestra): Pick<Cuenta, 'material' | 'tono'> => {
  const [copia, triangulo] = separa(id);
  return { material: copia === 0 ? 'oro' : 'laca', tono: tonoDe(triangulo) };
};
const planos = (cuenta: (muestra: Muestra) => Pick<Cuenta, 'material' | 'tono'>): readonly Grano[] =>
  VISIBLES.map(({ muestra, columna, fila }) => {
    const [x, z] = enPlaca(columna, fila);
    return { en: [x, SOBRE_LA_PLACA, z], cuenta: cuenta(muestra) };
  });

const GRANOS: Readonly<Record<Guardada, readonly Grano[]>> = {
  posicion: enRelieve(),
  normal: planos(({ normal: [x, y, z] }) => deColor([0.5 + x / 2, 0.5 + y / 2, 0.5 + z / 2])),
  mate: planos(({ mate }) => deColor(mate)),
  brillo: planos(({ brillo }) => deColor(brillo)),
  quien: planos(conNumero),
};

const LARGO_DEL_ALFILER = 0.42;
/** Uno de cada cuatro píxeles lleva un alfiler clavado, que sale hacia donde mira la superficie. */
function alfileres([x0, y, z0]: V3): readonly Solido[] {
  const suyos = VISIBLES.filter(({ columna, fila }) => columna % 2 === 1 && fila % 2 === 0).map(
    ({ muestra, columna, fila }) => {
      const [x, z] = enPlaca(columna, fila);
      const [nx, ny, nz] = muestra.normal;
      const de: V3 = [x0 + x, y + SOBRE_LA_PLACA, z0 + z];
      // En la imagen, arriba es hacia el fondo de la mesa, y hacia quien la mira es hacia arriba.
      const a: V3 = [
        de[0] + nx * LARGO_DEL_ALFILER,
        de[1] + Math.max(0, nz) * LARGO_DEL_ALFILER,
        de[2] - ny * LARGO_DEL_ALFILER,
      ];
      return { id: `normal/${String(columna)}-${String(fila)}`, de, a };
    },
  );
  return [
    ...suyos.map(({ id, de, a }): Solido => ({
      id,
      pieza: 'normal',
      forma: 'hilo',
      en: de,
      hasta: a,
      radio: 0.017,
      material: 'aluminio',
      ...SUBE,
    })),
    ...nubes(
      'normal/cabeza',
      'normal',
      [0, 0, 0],
      suyos.map(({ a }) => ({ en: a, cuenta: { material: 'papel', tono: 0.3 } })),
      0.07,
      SUBE,
    ),
  ];
}

const placa = (id: string, pieza: string, [x, y, z]: V3): Solido =>
  caja(id, pieza, [x, y, z], PLACA, 'ceramica', { tono: 0.35, canto: 0.03, ...SUBE });

/** Lo alta que es la aguja, por encima de lo que haya. */
const AGUJA = 1.35;
function aguja(id: string, pieza: string | null, [x0, y, z0]: V3, desde: number): readonly Solido[] {
  const [x, z] = enPlaca(PIXEL.x, PIXEL.y);
  const [de, a]: readonly [V3, V3] = [
    [x0 + x, y + desde, z0 + z],
    [x0 + x, y + AGUJA, z0 + z],
  ];
  const comun = { ...(pieza !== null && { pieza }), material: 'cobre' as const, tono: 0.1, ...SUBE };
  return [
    { ...comun, id: `${id}/aguja`, forma: 'hilo', en: de, hasta: a, radio: 0.03 },
    { ...comun, id: `${id}/ojo`, forma: 'esfera', en: [a[0], a[1] - 0.05, a[2]], mide: [0.2, 0.2, 0.2] },
  ];
}
const puntaDe = (x0: number): V3 => {
  const [x, z] = enPlaca(PIXEL.x, PIXEL.y);
  return [x0 + x, AGUJA + 0.05, z];
};

// — Los bytes ———————————————————————————————————————————————————————————————————————————————

const BOTON = 0.72;
interface Pintura {
  readonly material: Material;
  readonly tono: number;
}
const SOBRA: Pintura = { material: 'carton', tono: -0.2 };
const ROJO: Pintura = { material: 'cobre', tono: 0.1 };
const VERDE: Pintura = { material: 'laca', tono: 0.8 };
const AZUL: Pintura = { material: 'silicio', tono: 0.3 };
const NUMERO: Pintura = { material: 'oro', tono: 0.1 };
const PINTADOS: Readonly<Record<Guardada, readonly Pintura[]>> = {
  posicion: [
    { material: 'oxido', tono: 0.4 },
    { material: 'oxido', tono: 0 },
    { material: 'oxido', tono: -0.4 },
    SOBRA,
  ],
  normal: [
    { material: 'tungsteno', tono: 0.4 },
    { material: 'tungsteno', tono: -0.1 },
  ],
  mate: [ROJO, VERDE, AZUL, SOBRA],
  brillo: [ROJO, VERDE, AZUL, { material: 'aluminio', tono: 0 }],
  quien: [NUMERO],
};

/** Un ladrillo por número, con un botón por byte. En una fila caben cuatro. */
function ladrillos(id: string, pieza: string, x0: number, cual: Guardada): readonly Solido[] {
  const adelante: Mas = { aparte: [0, 0.2, 0.5] };
  let va = 0;
  return BYTES[cual].flatMap((bytes, lugar): readonly Solido[] => {
    const [columna, fila] = [va % 4, Math.floor(va / 4)];
    va += bytes;
    const { material, tono } = PINTADOS[cual][lugar] ?? NUMERO;
    const en: V3 = [x0 + (columna + bytes / 2 - 2) * BOTON, 0, LADRILLOS + fila * BOTON];
    return [
      caja(`${id}/${String(lugar)}`, pieza, en, [bytes * BOTON - 0.07, 0.36, BOTON - 0.07], material, {
        tono,
        canto: 0.04,
        ...adelante,
      }),
      ...Array.from({ length: bytes }, (_, i): Solido => ({
        id: `${id}/${String(lugar)}/${String(i)}`,
        pieza,
        forma: 'cilindro',
        en: [x0 + (columna + i + 0.5 - 2) * BOTON, 0.36, en[2]],
        mide: [0.42, 0.13, 0.42],
        material,
        tono,
        ...adelante,
      })),
    ];
  });
}

/** El número, bit a bit: los que valen uno sobresalen. Los de la copia van en cobre y los del triángulo, en verde. */
const POR_BIT = 0.135;
const enBit = (bit: number): number => DEL_FLACO + (bit - 15.5) * POR_BIT + (bit < 12 ? -0.05 : 0.05);
function bits(): readonly Solido[] {
  const escrito = SIGUE.id.toString(2).padStart(32, '0');
  return Array.from(escrito, (uno, bit): Solido => {
    const pieza = bit < 12 ? 'copia' : 'triangulo';
    return caja(
      `${pieza}/${String(bit)}`,
      pieza,
      [enBit(bit), 0, LADRILLOS + BOTON + 0.05],
      [POR_BIT * 0.76, uno === '1' ? 0.42 : 0.1, 0.5],
      bit < 12 ? 'cobre' : 'laca',
      { tono: uno === '1' ? 0.8 : -0.4, canto: 0.015, aparte: [0, 0.4, 0.8] },
    );
  });
}

// — Los letreros —————————————————————————————————————————————————————————————————————————————

const NOMBRES: Readonly<Record<Guardada, string>> = {
  posicion: 'posición',
  normal: 'normal',
  mate: 'mate',
  brillo: 'brillo',
  quien: 'quién',
};
const enByte = (canal: number): string => String(Math.round(canal * 255));
/** Lo que vale cada cosa en el píxel de la aguja. */
const VALORES: Readonly<Record<Guardada, string>> = {
  posicion: SIGUE.posicion.map((eje) => conComa(eje)).join('  '),
  normal: SIGUE.normal
    .slice(0, 2)
    .map((eje) => conComa(eje))
    .join('  '),
  mate: SIGUE.mate.map(enByte).join('  '),
  brillo: [...SIGUE.brillo, SIGUE.rugosidad].map(enByte).join('  '),
  quien: `${String(SU_COPIA)}  ${String(SU_TRIANGULO)}`,
};
const cuantosBytes = (cual: Guardada): number =>
  BYTES[cual].reduce<number>((total, bytes) => total + bytes, 0);
const DEL_GORDO = GUARDADAS.reduce((total, cual) => total + cuantosBytes(cual), 0);

function letreros(): readonly Solido[] {
  const adelante: Mas = { aparte: [0, 0, 1] };
  return [
    ...GUARDADAS.map((cual) =>
      cartel(
        `${cual}/letrero`,
        cual,
        [enX(cual), 0, LETREROS],
        [
          [NOMBRES[cual], 0.5],
          [`${String(cuantosBytes(cual))} bytes`, 0.42],
          [VALORES[cual], 0.36],
        ],
        { ancho: 3.1, ...adelante },
      ),
    ),
    cartel(
      'copia/letrero',
      'copia',
      [DEL_FLACO - 1.42, 0, LETREROS],
      [
        ['copia', 0.44],
        ['12 bits', 0.38],
        [String(SU_COPIA), 0.36],
      ],
      { ancho: 1.7, ...adelante },
    ),
    cartel(
      'triangulo/letrero',
      'triangulo',
      [DEL_FLACO + 0.9, 0, LETREROS],
      [
        ['triángulo', 0.44],
        ['20 bits', 0.38],
        [String(SU_TRIANGULO), 0.36],
      ],
      { ancho: 2.75, ...adelante },
    ),
    cartel(
      'gordo/total',
      'gordo',
      [enX('mate'), 0, LETREROS + 1.05],
      [[`${String(DEL_GORDO)} bytes`, 0.68]],
      {
        ancho: 4 * PASO + PLACA[0],
        ...adelante,
      },
    ),
    cartel(
      'flaco/total',
      'flaco',
      [DEL_FLACO, 0, LETREROS + 1.05],
      [[`${String(cuantosBytes('quien'))} bytes`, 0.68]],
      { ancho: 4.5, ...adelante },
    ),
  ];
}

// — Lo que sigue en la memoria —————————————————————————————————————————————————————————————————

const MALLA: V3 = [7.1, 0, -4.4];
const TEXTURAS: V3 = [11, 0, -4.4];
const DE_MALLA = 1.45;
/** Los vértices, como están en la memoria: el aro tumbado, sin colocar. */
const enLaMesa = (vertice: number): V3 => {
  const [x, y, z] = enLaMalla(Math.floor(vertice / TUBO), vertice % TUBO).sitio;
  return [MALLA[0] + x * DE_MALLA, MALLA[1] + 0.45 + z * DE_MALLA, MALLA[2] - y * DE_MALLA];
};
const SUS_VERTICES = verticesDe(SU_TRIANGULO);
const COLOR_DE_VERTICE: readonly Pintura[] = [ROJO, VERDE, AZUL];

function vertices({ mira }: Estado): readonly Solido[] {
  const sube: Mas = { aparte: [0, 0.8, -0.4] };
  const lados = SUS_VERTICES.map((vertice, i): Solido => ({
    id: `vertices/lado-${String(i)}`,
    pieza: 'vertices',
    forma: 'hilo',
    en: enLaMesa(vertice),
    hasta: enLaMesa(SUS_VERTICES[(i + 1) % 3] ?? vertice),
    radio: 0.035,
    material: 'cobre',
    ...sube,
  }));
  return [
    ...nubes(
      'vertices/malla',
      'vertices',
      [0, 0, 0],
      Array.from({ length: VUELTA * TUBO }, (_, vertice) => ({
        en: enLaMesa(vertice),
        cuenta: { material: 'papel' as const, tono: 0 },
      })),
      0.08,
      sube,
    ),
    ...SUS_VERTICES.map((vertice, i): Solido => {
      const [x, y, z] = enLaMesa(vertice);
      return {
        id: `vertices/suyo-${String(i)}`,
        pieza: 'vertices',
        forma: 'esfera',
        en: [x, y - 0.13, z],
        mide: [0.26, 0.26, 0.26],
        ...(COLOR_DE_VERTICE[i] ?? ROJO),
        ...sube,
      };
    }),
    ...lados,
    cartel('vertices/letrero', 'vertices', [MALLA[0], 0, MALLA[2] + 2.2], [['vértices', 0.5]], {
      ancho: 2.9,
      aparte: [0, 0, 0.4],
    }),
    ...(mira === 'vertices' ? colocado() : []),
  ];
}

/** El triángulo colocado otra vez en la pantalla, muy grande, con el píxel dentro y lo que pesa cada vértice. */
function colocado(): readonly Solido[] {
  const puntas = enLaPantalla(SIGUE.id);
  const aqui = [PIXEL.x + 0.5, PIXEL.y + 0.5] as const;
  const lejos = Math.max(...puntas.map(([x, y]) => Math.hypot(x - aqui[0], y - aqui[1])));
  const [veces, giro, en]: readonly [number, V3, V3] = [1.25 / lejos, [56, 0, 0], [MALLA[0], 2.1, MALLA[2]]];
  const contorno = puntas.map(([x, y]) => [(x - aqui[0]) * veces, (y - aqui[1]) * veces] as const);
  const [seno, coseno] = [Math.sin((56 * Math.PI) / 180), Math.cos((56 * Math.PI) / 180)];
  const enSuPlano = ([x, z]: readonly [number, number], alto = 0): V3 => [
    en[0] + x,
    en[1] - z * seno + alto * coseno,
    en[2] + z * coseno + alto * seno,
  ];
  const pesos = pesosEn(SIGUE.id, PIXEL.x, PIXEL.y);
  return [
    {
      id: 'vertices/colocado',
      pieza: 'vertices',
      forma: 'hoja',
      en,
      giro,
      hoja: { contorno },
      grosor: 0.08,
      material: 'ceramica',
      tono: 0.4,
    },
    ...contorno.map((punta, i): Solido => {
      const [x, y, z] = enSuPlano(punta, 0.1);
      const mide = 0.22 + 0.5 * (pesos[i] ?? 0);
      return {
        id: `vertices/peso-${String(i)}`,
        pieza: 'vertices',
        forma: 'esfera',
        en: [x, y - mide / 2, z],
        mide: [mide, mide, mide],
        ...(COLOR_DE_VERTICE[i] ?? ROJO),
      };
    }),
    caja('vertices/pixel', 'vertices', enSuPlano([0, 0], 0.08), [0.16, 0.06, 0.16], 'cobre', { giro }),
    cartel(
      'vertices/pesos',
      'vertices',
      [MALLA[0], 0.95, MALLA[2] + 1.35],
      [[pesos.map((peso) => conComa(peso)).join('  '), 0.44]],
      { ancho: 2.9 },
    ),
  ];
}

function texturas(): readonly Solido[] {
  const [x0, , z0] = TEXTURAS;
  const sube: Mas = { aparte: [0, 0.8, -0.4] };
  const cuadros = [0, 1, 2, 3].map((cual): Solido => {
    const [columna, fila] = [cual % 2, Math.floor(cual / 2)];
    const claro = (columna + fila) % 2 === 0;
    return {
      ...caja(
        `texturas/cuadro-${String(cual)}`,
        'texturas',
        [x0 - 0.99 + columna * 0.66, 0, z0 - 1.4 + fila * 0.66],
        [0.63, 0.2, 0.63],
        claro ? 'papel' : 'laca',
        { tono: claro ? 0 : 0.5, canto: 0.02, ...sube },
      ),
      copias: { cuantas: [2, 1, 2], paso: [1.32, 1, 1.32] },
    };
  });
  return [
    ...cuadros,
    caja('texturas/oro', 'texturas', [x0, 0.24, z0 + 0.55], [2.62, 0.1, 1.05], 'oro', {
      tono: 0,
      canto: 0.03,
      ...sube,
    }),
    cartel('texturas/letrero', 'texturas', [x0, 0, z0 + 2.2], [['texturas', 0.5]], {
      ancho: 2.9,
      aparte: [0, 0, 0.4],
    }),
  ];
}

// — La imagen con luz ———————————————————————————————————————————————————————————————————————

const CABALLETE: V3 = [-2.7, 0, -2.7];
const TUMBADO = 62;
const [SENO, COSENO] = [Math.sin((TUMBADO * Math.PI) / 180), Math.cos((TUMBADO * Math.PI) / 180)];
/** Un sitio de la imagen del fondo, que está de pie, un poco recostada. */
const enElCaballete = (x: number, z: number, encima: number): V3 => {
  const medio = (ALTO * LADO_DEL_FONDO) / 2 + 0.15;
  return [
    CABALLETE[0] + x,
    CABALLETE[1] + (medio - z) * SENO + encima * COSENO,
    CABALLETE[2] - (medio - z) * COSENO + encima * SENO,
  ];
};
/** Lo que hace una pantalla con una luz que no tiene máximo. */
const pasa = (canal: number): number => ((canal * 1.6) / (1 + canal * 1.6)) ** (1 / 2.2);
const CON_LUZ = [1, 2, 3, 4].map((sabe) =>
  nubes(
    `luz/${String(sabe)}`,
    null,
    [0, 0, 0],
    VISIBLES.map(({ muestra, columna, fila }): Grano => {
      const [x, z] = enPlaca(columna, fila, LADO_DEL_FONDO);
      const [r, g, b] = luzDe(muestra, sabe);
      return { en: enElCaballete(x, z, 0.16), cuenta: deColor([pasa(r), pasa(g), pasa(b)]) };
    }),
    LADO_DEL_FONDO,
  ),
);
function conLuz({ sabe }: Estado): readonly Solido[] {
  const [ancho, alto] = [ANCHO * LADO_DEL_FONDO + 0.3, ALTO * LADO_DEL_FONDO + 0.3];
  const [x, z] = enPlaca(PIXEL.x, PIXEL.y, LADO_DEL_FONDO);
  const marca = enElCaballete(x, z, 0.3);
  return [
    caja('luz/lienzo', null, enElCaballete(0, 0, 0), [ancho, 0.14, alto], 'ceramica', {
      tono: 0.35,
      canto: 0.04,
      giro: [TUMBADO, 0, 0],
    }),
    ...(CON_LUZ[sabe - 1] ?? []),
    {
      id: 'luz/marca',
      forma: 'esfera',
      en: [marca[0], marca[1] - 0.11, marca[2]],
      mide: [0.22, 0.22, 0.22],
      material: 'cobre',
      tono: 0.1,
    },
  ];
}

/** Qué usa quien da la luz. Se enciende lo que se está leyendo. */
function cables({ mira }: Estado): readonly Solido[] {
  const cable = (id: string, de: V3, a: V3, arco: number, encendido: boolean): readonly Solido[] =>
    flecha(`cable/${id}`, null, de, a, { radio: 0.05, arco }, { luz: encendido ? 0.45 : 0 });
  const alLienzo = (cual: 'posicion' | 'normal' | 'mate' | 'brillo', lugar: number): readonly Solido[] =>
    cable(
      cual,
      [enX(cual), 0.1, -PLACA[2] / 2],
      enElCaballete(-2 + lugar * 1.33, (ALTO * LADO_DEL_FONDO) / 2 + 0.05, 0.2),
      0.35,
      mira === cual,
    );
  const [punta, vertice] = [puntaDe(DEL_FLACO), enLaMesa(SUS_VERTICES[0] ?? 0)];
  const alLado = (alto: number): V3 => enElCaballete((ANCHO * LADO_DEL_FONDO) / 2 + 0.15, alto, 0.05);
  return [
    ...alLienzo('posicion', 0),
    ...alLienzo('normal', 1),
    ...alLienzo('mate', 2),
    ...alLienzo('brillo', 3),
    ...cable('triangulo', punta, vertice, 0.7, mira === 'triangulo' || mira === 'copia'),
    ...cable('vertices', [MALLA[0] - 1.35, 0.5, MALLA[2]], alLado(0.6), 0.5, mira === 'vertices'),
    ...cable('texturas', [TEXTURAS[0] - 0.6, 0.3, TEXTURAS[2] - 1.4], alLado(-1), 1.4, mira === 'texturas'),
  ];
}

const bandejas = (): readonly Solido[] => [
  caja('gordo/bandeja', 'gordo', [enX('mate'), -0.3, 1.2], [4 * PASO + PLACA[0] + 0.5, 0.3, 5.4], 'carton', {
    tono: 0.1,
    canto: 0.08,
  }),
  caja('flaco/bandeja', 'flaco', [DEL_FLACO, -0.3, 1.2], [5, 0.3, 5.4], 'carton', { tono: 0.1, canto: 0.08 }),
  caja('fuera/bandeja', 'fuera', [9.05, -0.3, -4.1], [7.4, 0.3, 4], 'resina', { tono: 0.6, canto: 0.08 }),
];

function solidosDe(estado: Estado): readonly Solido[] {
  const imagenes = GUARDADAS.flatMap((cual): readonly Solido[] => {
    const en: V3 = [enX(cual), 0, 0];
    return [
      placa(`${cual}/placa`, cual, en),
      ...nubes(cual, cual, en, GRANOS[cual], LADO, SUBE),
      ...aguja(cual, cual, en, SOBRE_LA_PLACA + (cual === 'posicion' ? relieve(SIGUE) : 0)),
      ...ladrillos(`${cual}/byte`, cual, enX(cual), cual),
    ];
  });
  const flaco: V3 = [DEL_FLACO, 0, 0];
  return [
    ...bandejas(),
    ...imagenes,
    ...alfileres([enX('normal'), 0, 0]),
    {
      id: 'gordo/hebra',
      pieza: 'gordo',
      forma: 'hilo',
      en: puntaDe(enX('posicion')),
      hasta: puntaDe(enX('quien')),
      radio: 0.02,
      material: 'cobre',
      ...SUBE,
    },
    placa('flaco/placa', 'flaco', flaco),
    ...nubes('flaco', 'flaco', flaco, GRANOS.quien, LADO, SUBE),
    ...aguja('flaco', 'flaco', flaco, SOBRE_LA_PLACA),
    ...ladrillos('flaco/byte', 'flaco', DEL_FLACO, 'quien'),
    ...bits(),
    ...letreros(),
    ...vertices(estado),
    ...texturas(),
    ...conLuz(estado),
    ...cables(estado),
  ];
}
const { pose } = conCamara(solidosDe(REPOSO), { grados: -10, altura: 42 });

export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose, solidos: solidosDe(estado) });
