/**
 * Un tablero de dieciséis por dieciséis píxeles con el triángulo encima. Al mirar una arista se hunden las teclas que no
 * están a su izquierda, y al final quedan de pie las 48 suyas. Cada cuenta es un recorte de papel: el triángulo que forman
 * el píxel y esa arista, así que los tres juntos tapan el grande.
 *
 * Al lado, los tres recortes se montan sobre tres postes tan altos como la profundidad de cada vértice, y la aguja lee la
 * del píxel. A la derecha está ese mismo píxel en grande: cada franja mide lo que pesa su color.
 *
 * Los números y qué teclas quedan los calcula `raster.ts`, que hace las mismas cuentas que el programa del capítulo.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, letra, medidaDe, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import { cuentasDe, EN_LA_CAJA, ENFRENTE, ESQUINAS, FRAGMENTOS, LADO, VERTICES } from './raster.ts';
import type { Fragmento, Vertice } from './raster.ts';

type Pieza = `enfrente-del-${Vertice}` | 'pesos' | 'profundidad' | 'color' | 'fuera';
/** Dónde está cada recorte: aún en su sitio sin número, encima del tablero con su cuenta, o montado con su peso. */
type Recorte = 'sin-mirar' | 'cuenta' | 'peso';

export interface Estado {
  readonly mira: Pieza | null;
  /** Cuántas aristas se han mirado ya, por el orden de `VERTICES`. */
  readonly aristas: 0 | 1 | 2 | 3;
  readonly recortes: Recorte;
  /** Si los postes se han levantado hasta la profundidad de cada vértice. */
  readonly hondo: boolean;
  /** Qué se ve en el píxel grande: nada, los pesos de la pantalla o los corregidos con la `w`. */
  readonly franjas: 'nada' | 'pantalla' | 'corregidas';
  /** Si las 48 teclas tienen ya su color. */
  readonly pintadas: boolean;
  /** Los recortes del píxel de fuera, que solo salen en su recorrido. */
  readonly deFuera: 0 | 1 | 2;
}

export const REPOSO: Estado = {
  mira: null,
  aristas: 3,
  recortes: 'peso',
  hondo: true,
  franjas: 'corregidas',
  pintadas: true,
  deFuera: 0,
};
const EMPIEZA: Estado = {
  ...REPOSO,
  recortes: 'cuenta',
  hondo: false,
  franjas: 'nada',
  pintadas: false,
};
export const estadoDelPaso = pasosDe<Estado>({
  'un-pixel-de-dentro': [
    { ...EMPIEZA, mira: 'enfrente-del-rojo', aristas: 1 },
    { ...EMPIEZA, mira: 'enfrente-del-verde', aristas: 2 },
    { ...EMPIEZA, mira: 'enfrente-del-azul', aristas: 3 },
    { ...EMPIEZA, mira: 'pesos', recortes: 'peso', franjas: 'pantalla' },
    { ...EMPIEZA, mira: 'profundidad', recortes: 'peso', franjas: 'pantalla', hondo: true },
    { ...REPOSO, mira: 'color' },
  ],
  'un-pixel-de-fuera': [
    { ...EMPIEZA, mira: 'enfrente-del-rojo', aristas: 1, recortes: 'sin-mirar', deFuera: 1 },
    { ...EMPIEZA, mira: 'enfrente-del-verde', aristas: 2, recortes: 'sin-mirar', deFuera: 2 },
    { ...EMPIEZA, mira: 'fuera', aristas: 2, recortes: 'sin-mirar', deFuera: 2 },
  ],
}) satisfies EstadoDelPaso<Estado>;

const conComa = (numero: number): string => numero.toFixed(2).replace('.', ',').replace('-', '−');

/** De la pantalla al tablero, con el centro en el medio y la y de la pantalla hacia el fondo. */
type Plano = readonly [x: number, z: number];
const enElTablero = (x: number, y: number): Plano => [x - LADO / 2, LADO / 2 - y];
const esquina = (cual: Vertice): Plano => enElTablero(ESQUINAS[cual].x, ESQUINAS[cual].y);
const centroDe = ([columna, fila]: readonly [number, number]): Plano =>
  enElTablero(columna + 0.5, fila + 0.5);

const TINTE: Readonly<Record<Vertice, { readonly material: Material; readonly tono: number }>> = {
  rojo: { material: 'cobre', tono: 0.1 },
  verde: { material: 'laca', tono: 1 },
  azul: { material: 'silicio', tono: 0.1 },
};
/** El silicio cambia de color según desde dónde se mira. Con estos tonos se ve azul desde la cámara de cada paso. */
const AZUL = { teclas: 0.44, tumbado: 0.1, inclinado: 0.39, grande: -0.3, grandeDeCerca: 0.17 } as const;
const tinte = (cual: Vertice, azul: number): { readonly material: Material; readonly tono: number } => ({
  ...TINTE[cual],
  ...(cual === 'azul' && { tono: azul }),
});

const CASILLA = 0.12;
const TECLA = 0.5;
const BASE = 0.8;

/** Los tres píxeles que tienen su pieza en la anatomía. */
const SENALADOS = {
  dentro: [7, 7],
  fuera: [10, 9],
  justo: [8, 11],
} as const;
type Senalado = keyof typeof SENALADOS;
const NOMBRES = ['dentro', 'fuera', 'justo'] as const satisfies readonly Senalado[];
const piezaDe = (columna: number, fila: number): string =>
  NOMBRES.find((cual) => SENALADOS[cual][0] === columna && SENALADOS[cual][1] === fila) ?? 'rejilla';

const reglas = (): readonly Solido[] =>
  [0, 5, 10, 15].flatMap((numero) => {
    const [x, z] = centroDe([numero, numero]);
    const ficha = (eje: string, en: V3): Solido =>
      caja(`regla/${eje}${String(numero)}`, 'rejilla', en, [1.8, 0.1, 1.5], 'papel', {
        impresos: [letra(String(numero), 1.2)],
      });
    return [ficha('x', [x, -0.1, 9.05]), ficha('y', [-9.2, -0.1, z])];
  });

const tablero = (): readonly Solido[] => [
  caja('tablero', 'rejilla', [-0.6, -BASE, 0.5], [19.4, BASE - 0.1, 19], 'carton'),
  {
    ...caja('casillas', 'rejilla', [-7.5, -0.1, -7.5], [0.92, CASILLA + 0.1, 0.92], 'ceramica', {
      tono: 0.2,
      canto: 0.02,
    }),
    copias: { cuantas: [LADO, 1, LADO], paso: [1, 1, 1] },
  },
  ...reglas(),
];

/** Una tecla por píxel de la caja. Se hunde en cuanto una de las cuentas miradas da negativo. */
function teclas({ aristas, mira }: Estado): readonly Solido[] {
  const miradas = VERTICES.slice(0, aristas);
  return EN_LA_CAJA.map(([columna, fila]) => {
    const cuentas = cuentasDe(columna, fila);
    const dePie = miradas.every((cual) => cuentas[cual] > 0);
    const [x, z] = centroDe([columna, fila]);
    const pieza = piezaDe(columna, fila);
    return caja(
      `tecla/${String(columna)}-${String(fila)}`,
      pieza,
      [x, dePie ? 0 : -0.55, z],
      [0.84, CASILLA + TECLA, 0.84],
      'papel',
      { canto: 0.05, luz: pieza === mira ? 0.6 : 0 },
    );
  });
}

/** Tres franjas, de atrás adelante, tan anchas como lo que pesa cada vértice. Juntas miden `lado`. */
function franjas(
  id: string,
  pieza: string,
  {
    x,
    y,
    z,
    lado,
    alto,
  }: { readonly x: number; readonly y: number; readonly z: number } & {
    readonly lado: number;
    readonly alto: number;
  },
  pesos: Fragmento['pesos'],
  azul: number,
  mas: (cual: Vertice) => Mas = () => ({}),
): readonly Solido[] {
  let desde = z - lado / 2;
  return VERTICES.map((cual) => {
    const fondo = pesos[cual] * lado;
    const centro = desde + fondo / 2;
    desde += fondo;
    const { material, tono } = tinte(cual, azul);
    return caja(`${id}/${cual}`, pieza, [x, y, centro], [lado, alto, fondo], material, {
      tono,
      canto: 0.02,
      ...mas(cual),
    });
  });
}

const colores = ({ pintadas }: Estado): readonly Solido[] =>
  FRAGMENTOS.flatMap(({ columna, fila, corregidos }) => {
    const [x, z] = centroDe([columna, fila]);
    const y = pintadas ? 0.02 : -0.62;
    return franjas(
      `color/${String(columna)}-${String(fila)}`,
      piezaDe(columna, fila),
      { x, y, z, lado: 0.88, alto: CASILLA + TECLA + 0.02 },
      corregidos,
      AZUL.teclas,
    );
  });

const ENCIMA = CASILLA + TECLA;
const HILO = ENCIMA + 0.2;

const bola = (
  id: string,
  pieza: string,
  [x, y, z]: V3,
  mide: number,
  cual: Vertice,
  mas: Mas = {},
): Solido => ({
  id,
  pieza,
  forma: 'esfera',
  en: [x, y, z],
  mide: [mide, mide, mide],
  ...TINTE[cual],
  ...mas,
});

/** Los vértices, y las tres aristas con la punta de flecha a mitad de camino. */
function triangulo(): readonly Solido[] {
  const aparte: V3 = [0, 3, 0];
  return VERTICES.flatMap((cual) => {
    const [x, z] = esquina(cual);
    const pieza = `enfrente-del-${cual}`;
    const [de, a] = ENFRENTE[cual].map(esquina);
    if (de === undefined || a === undefined) return [];
    const [vaX, vaZ] = [a[0] - de[0], a[1] - de[1]];
    const largo = Math.hypot(vaX, vaZ);
    const [ux, uz] = [vaX / largo, vaZ / largo];
    const punta = ([adelante, alLado]: Plano): Plano => [
      ux * adelante - uz * alLado,
      uz * adelante + ux * alLado,
    ];
    return [
      bola(`vertice/${cual}`, 'triangulo', [x, HILO - 0.5, z], 1, cual, { aparte }),
      {
        id: `${pieza}/hilo`,
        pieza,
        forma: 'hilo',
        en: [de[0], HILO, de[1]],
        hasta: [a[0], HILO, a[1]],
        radio: 0.1,
        ...TINTE[cual],
        aparte,
      },
      {
        id: `${pieza}/punta`,
        pieza,
        forma: 'hoja',
        en: [de[0] + vaX * 0.62, HILO - 0.06, de[1] + vaZ * 0.62],
        hoja: { contorno: [punta([-0.7, -0.55]), punta([0.8, 0]), punta([-0.7, 0.55])] },
        grosor: 0.12,
        ...TINTE[cual],
        aparte,
      },
    ] satisfies readonly Solido[];
  });
}

/** El recorte que forman un punto y la arista de enfrente de un vértice, con el punto en el origen. */
function recorte(cual: Vertice, punto: Plano): readonly Plano[] {
  const [de, a] = ENFRENTE[cual];
  const lados: readonly Plano[] = [esquina(a), esquina(de), punto].map(([x, z]) => [
    x - punto[0],
    z - punto[1],
  ]);
  const medio = [0, 1].map((eje) => lados.reduce((suma, lado) => suma + (lado[eje] ?? 0), 0) / 3);
  // Un poco más pequeño que su hueco, para que se vea la junta.
  return lados.map(([x, z]): Plano => [x + ((medio[0] ?? 0) - x) * 0.05, z + ((medio[1] ?? 0) - z) * 0.05]);
}

const DE_DENTRO = centroDe(SENALADOS.dentro);
const DE_FUERA = centroDe(SENALADOS.fuera);
const EN_EL_CENTRO = FRAGMENTOS.find(
  ({ columna, fila }) => columna === SENALADOS.dentro[0] && fila === SENALADOS.dentro[1],
);

/** Dónde cae la letra de cada recorte: en su parte más ancha, contando desde el píxel. */
const LETRA_EN: Readonly<Record<Vertice, Plano>> = {
  rojo: [0.2, 2.6],
  verde: [1.42, -0.1],
  azul: [-1.24, 0],
};

/** El modelo de los postes: el mismo triángulo, corrido a la derecha. */
const CORRIDO = 16.2;
const POR_HONDO = 6;
const TUMBADO = 0.12;

/** Lo que sube cada punto del plano que pasa por las tres profundidades: `h0 + m·x + n·z`, desde el píxel. */
const PLANO = (() => {
  const [r, v, a] = VERTICES.map((cual) => {
    const [x, z] = esquina(cual);
    return { x: x - DE_DENTRO[0], z: z - DE_DENTRO[1], h: ESQUINAS[cual].z * POR_HONDO };
  });
  if (r === undefined || v === undefined || a === undefined)
    throw new RangeError('Hacen falta tres vértices');
  const [x1, z1, h1] = [v.x - r.x, v.z - r.z, v.h - r.h];
  const [x2, z2, h2] = [a.x - r.x, a.z - r.z, a.h - r.h];
  const doble = x1 * z2 - x2 * z1;
  const m = (h1 * z2 - h2 * z1) / doble;
  const n = (x1 * h2 - x2 * h1) / doble;
  return { m, n, h0: r.h - m * r.x - n * r.z };
})();
/** El giro que tumba una hoja sobre ese plano: primero alrededor de x y luego de z. */
const EN_GRADOS = 180 / Math.PI;
const DE_LADO = Math.atan(PLANO.m);
const INCLINADO: V3 = [-Math.atan(PLANO.n * Math.cos(DE_LADO)) * EN_GRADOS, 0, DE_LADO * EN_GRADOS];

function recortes({ aristas, recortes: como, hondo }: Estado): readonly Solido[] {
  return VERTICES.map((cual, lugar): Solido => {
    const enElDeAqui = como === 'cuenta' && lugar < aristas;
    const montado = como === 'peso' && hondo;
    const [x, z] = DE_DENTRO;
    const { rojo, verde, azul } = cuentasDe(...SENALADOS.dentro);
    const cuenta = { rojo, verde, azul }[cual];
    const numero =
      como === 'peso' ? conComa(EN_EL_CENTRO?.pesos[cual] ?? 0) : enElDeAqui ? conComa(cuenta) : '';
    return {
      id: `recorte/${cual}`,
      pieza: 'pesos',
      forma: 'hoja',
      en: enElDeAqui ? [x, HILO + 0.2, z] : [x + CORRIDO, montado ? PLANO.h0 : TUMBADO, z],
      giro: montado ? INCLINADO : [0, 0, 0],
      hoja: {
        contorno: recorte(cual, DE_DENTRO),
        impresos: numero === '' ? [] : [letra(numero, como === 'peso' ? 0.88 : 0.66, LETRA_EN[cual])],
      },
      grosor: 0.1,
      ...tinte(cual, montado ? AZUL.inclinado : AZUL.tumbado),
      aparte: [0, 1.6, 0],
    };
  });
}

/** Los dos recortes del píxel de fuera. El segundo cae al otro lado de su arista, y por eso su cuenta es negativa. */
function deFuera({ deFuera: cuantos }: Estado): readonly Solido[] {
  const cuentas = cuentasDe(...SENALADOS.fuera);
  const [x, z] = DE_FUERA;
  return VERTICES.slice(0, cuantos).map((cual) => {
    const contorno = recorte(cual, DE_FUERA);
    return {
      id: `recorte-de-fuera/${cual}`,
      pieza: 'fuera',
      forma: 'hoja',
      en: [x, HILO + (cuentas[cual] < 0 ? 0.5 : 0.2), z],
      hoja: {
        // Al otro lado de la arista el papel queda del revés, y hay que recorrerlo al contrario.
        contorno: cuentas[cual] < 0 ? contorno.toReversed() : contorno,
        impresos: cual === 'rojo' ? [letra(conComa(cuentas[cual]), 0.8, [-1.2, 3.6])] : [],
      },
      grosor: 0.1,
      ...TINTE[cual],
    };
  });
}

/** Un letrero recostado que mira a quien lee. `en` es donde se apoya, que es su borde de abajo. */
const RECOSTADO = 56;
const EN_RADIANES = (RECOSTADO * Math.PI) / 180;
function cartel(
  id: string,
  pieza: string,
  [x, y, z]: V3,
  renglones: readonly string[],
  cuerpo: number,
  mas: Mas = {},
): Solido {
  const [ancho, fondo] = medidaDe({ renglones, cuerpo });
  return caja(
    id,
    pieza,
    [x, y + (Math.sin(EN_RADIANES) * fondo) / 2, z - (Math.cos(EN_RADIANES) * fondo) / 2],
    [ancho, 0.12, fondo],
    'papel',
    {
      giro: [RECOSTADO, 0, 0],
      impresos: renglones.map((texto, i) =>
        letra(texto, cuerpo, [0, (i - (renglones.length - 1) / 2) * 1.25 * cuerpo]),
      ),
      ...mas,
    },
  );
}

/** Un clavo en el centro de cada píxel señalado, y de él sale un hilo hasta su cartel, fuera del triángulo. */
const CARTELES: Readonly<Record<Senalado, { readonly en: Plano; readonly dice: readonly string[] }>> = {
  dentro: { en: [-6.2, 0.4], dice: ['7, 7'] },
  fuera: {
    en: [6.2, 0.6],
    dice: ['10, 9', conComa(cuentasDe(...SENALADOS.fuera).verde)],
  },
  justo: {
    en: [6.2, -4.4],
    dice: ['8, 11', conComa(cuentasDe(...SENALADOS.justo).verde)],
  },
};
/** El hilo se engancha en el canto del cartel que mira al clavo, a su misma altura si llega. */
function enganche([x, z]: Plano, dice: readonly string[], alto: number): V3 {
  const [ancho, fondo] = medidaDe({ renglones: dice, cuerpo: 0.9 });
  const sube = Math.min(alto - ENCIMA, Math.sin(EN_RADIANES) * fondo - 0.2);
  return [x - (Math.sign(x) * ancho) / 2, ENCIMA + sube, z - sube / Math.tan(EN_RADIANES)];
}
function clavos({ mira, deFuera: cuantos }: Estado): readonly Solido[] {
  // Se enciende el píxel del que se habla.
  const encendido = cuantos > 0 ? 'fuera' : mira?.startsWith('enfrente') === true ? 'dentro' : null;
  return NOMBRES.flatMap((cual) => {
    const [x, z] = centroDe(SENALADOS[cual]);
    const { en, dice } = CARTELES[cual];
    const alto = HILO + 1.5;
    const aparte: V3 = [0, 3.4, 0];
    const metal = { material: 'aluminio', aparte } as const;
    return [
      {
        id: `${cual}/clavo`,
        pieza: cual,
        forma: 'hilo',
        en: [x, 0, z],
        hasta: [x, alto, z],
        radio: 0.07,
        ...metal,
      },
      {
        id: `${cual}/cabeza`,
        pieza: cual,
        forma: 'esfera',
        en: [x, alto - 0.2, z],
        mide: [0.42, 0.42, 0.42],
        ...metal,
        luz: encendido === cual ? 0.6 : 0,
      },
      {
        id: `${cual}/hilo`,
        pieza: cual,
        forma: 'hilo',
        en: [x, alto, z],
        hasta: enganche(en, dice, alto),
        radio: 0.04,
        ...metal,
      },
      cartel(`${cual}/cartel`, cual, [en[0], ENCIMA, en[1]], dice, 0.9, { aparte }),
    ] satisfies readonly Solido[];
  });
}

/** Los carteles de los postes van por fuera del papel, para no taparlo. */
const A_UN_LADO: Readonly<Record<Vertice, number>> = { rojo: 0, verde: -1.9, azul: 1.9 };

/** Los tres postes, tan altos como la profundidad de su vértice, y la aguja que la lee en el píxel. */
function postes({ hondo, mira }: Estado): readonly Solido[] {
  const luz = mira === 'profundidad' ? 0.5 : 0;
  const pieza = 'profundidad';
  const suelo = caja('postes/base', pieza, [CORRIDO - 1.1, -BASE, 0], [10.6, BASE - 0.1, 15.4], 'carton', {
    tono: -0.05,
  });
  const cada = VERTICES.flatMap((cual): readonly Solido[] => {
    const [x, z] = esquina(cual);
    const alto = hondo ? ESQUINAS[cual].z * POR_HONDO : 0.1;
    return [
      {
        id: `poste/${cual}`,
        pieza,
        forma: 'cilindro',
        en: [x + CORRIDO, -0.2, z],
        mide: [0.5, alto + 0.2, 0.5],
        material: 'aluminio',
      },
      bola(`poste/${cual}/vertice`, pieza, [x + CORRIDO, alto - 0.2, z], 0.8, cual),
      ...(hondo
        ? [
            cartel(
              `poste/${cual}/cartel`,
              pieza,
              [x + CORRIDO + A_UN_LADO[cual], alto + (cual === 'rojo' ? 0.6 : -0.9), z],
              [conComa(ESQUINAS[cual].z)],
              0.9,
            ),
          ]
        : []),
    ];
  });
  const [x, z] = DE_DENTRO;
  // Sube más que los recortes, para no quedarse delante de sus números.
  const aparte: V3 = [0, 4.2, 0];
  return [
    suelo,
    ...cada,
    {
      id: 'aguja',
      pieza,
      forma: 'cilindro',
      en: [x + CORRIDO, -0.2, z],
      mide: [0.2, hondo ? PLANO.h0 + 1.4 : 0.3, 0.2],
      material: 'electrodo',
      luz,
      aparte,
    },
    // Sin levantar los postes no hay nada que leer.
    ...(hondo
      ? [
          cartel(
            'aguja/cartel',
            pieza,
            [x + CORRIDO, PLANO.h0 + 1.2, z + 0.1],
            [conComa(EN_EL_CENTRO?.z ?? 0)],
            1,
            { luz, aparte },
          ),
        ]
      : []),
  ];
}

/** El píxel (7, 7) en grande. Sus tres franjas miden lo que pesa cada color. */
const GRANDE = { x: 27, z: 4, lado: 6 } as const;
function pixelGrande({ franjas: cuales, mira }: Estado): readonly Solido[] {
  const { x, z, lado } = GRANDE;
  const pesos = cuales === 'pantalla' ? EN_EL_CENTRO?.pesos : EN_EL_CENTRO?.corregidos;
  const fuera = cuales !== 'nada';
  return [
    caja('grande/base', 'color', [x, -BASE, z], [lado + 1.2, BASE - 0.1, lado + 1.2], 'carton', {
      tono: -0.05,
    }),
    ...franjas(
      'grande',
      'color',
      { x, y: fuera ? -0.05 : -0.75, z, lado, alto: fuera ? 0.9 : 0.6 },
      pesos ?? { rojo: 1 / 3, verde: 1 / 3, azul: 1 / 3 },
      mira === 'color' ? AZUL.grandeDeCerca : AZUL.grande,
      (cual) => ({
        impresos: fuera ? [letra(conComa(pesos?.[cual] ?? 0), 1.15)] : [],
        aparte: [0, 1.5, 0],
      }),
    ),
  ];
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...tablero(),
  ...teclas(estado),
  ...colores(estado),
  ...triangulo(),
  ...clavos(estado),
  ...recortes(estado),
  ...deFuera(estado),
  ...postes(estado),
  ...pixelGrande(estado),
];
const { pose } = conCamara(solidosDe(REPOSO), { grados: -14, altura: 44 });

export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose, solidos: solidosDe(estado) });
