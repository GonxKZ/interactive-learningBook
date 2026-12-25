/**
 * El ordenador de la mesa: pantalla, teclado y una caja tumbada con la tapa que se levanta. Centímetros.
 *
 * El teclado es español, de 105 teclas y 19,05 mm entre centros. La caja, una de sobremesa en la que cabe una
 * placa de 244 × 244 mm.
 */
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import { caja, cilindro, enFila, esfera, limitar, recordando } from './utiles.ts';

export interface EstadoDelOrdenador {
  /** Las líneas que hay en la pantalla, de arriba abajo. */
  readonly pantalla: readonly Linea[];
  /** Cuánto está hundida cada tecla, de 0 a 1. Las que no salen, arriba. */
  readonly teclas: ReadonlyMap<string, number>;
  /** Si se ve la luz por debajo de Intro. */
  readonly rendija: boolean;
  /** Por dónde va la luz del cable: 0, en el teclado; 1, dentro de la caja. `null` si no hay. */
  readonly senal: number | null;
  /** De 0, cerrada, a 1, apartada. */
  readonly tapa: number;
}
export interface Linea {
  readonly texto: string;
  readonly encendida: boolean;
  /** Renglón y columna en los que empieza. */
  readonly en: readonly [renglon: number, columna: number];
}

export const CAJA = { x: 0, z: -9, ancho: 36, fondo: 34, alto: 10 } as const;
/** Dónde se apoya la placa base dentro de la caja. */
export const ASIENTO: V3 = [CAJA.x + 4.6, 1.4, CAJA.z];
const TECLADO = { x: -3, z: 24 } as const;
const PASO = 1.905;
const PANTALLA = { x: 0, y: 19.5, z: -9, ancho: 53, alto: 31 } as const;

type Fila = readonly (readonly [tecla: string, ancho: number])[];
const sueltas = (texto: string): Fila => texto.split(' ').map((tecla) => [tecla, 1]);
const FILAS: readonly Fila[] = [
  [...sueltas("º 1 2 3 4 5 6 7 8 9 0 ' ¡"), ['borrar', 2]],
  [['tab', 1.5], ...sueltas('q w e r t y u i o p ` +')],
  [['bloq', 1.75], ...sueltas('a s d f g h j k l ñ ´ ç')],
  [['mayus', 1.25], ...sueltas('< z x c v b n m , . -'), ['mayus-derecha', 2.75]],
  [
    ['ctrl', 1.25],
    ['win', 1.25],
    ['alt', 1.25],
    ['espacio', 6.25],
    ['altgr', 1.25],
    ['win-derecha', 1.25],
    ['menu', 1.25],
    ['ctrl-derecha', 1.25],
  ],
];

/** Dónde está una tecla y lo que mide. */
interface SitioDeTecla {
  readonly x: number;
  readonly z: number;
  readonly ancho: number;
  readonly fondo: number;
}
const TECLAS: ReadonlyMap<string, SitioDeTecla> = (() => {
  const sitios = new Map<string, SitioDeTecla>();
  const x0 = TECLADO.x - 21.2,
    z0 = TECLADO.z - 2.9;
  for (const [f, fila] of FILAS.entries()) {
    let x = x0;
    for (const [tecla, ancho] of fila) {
      sitios.set(tecla, {
        x: x + (ancho * PASO) / 2,
        z: z0 + (f + 0.5) * PASO,
        ancho: ancho * PASO - 0.28,
        fondo: PASO - 0.28,
      });
      x += ancho * PASO;
    }
  }
  // Intro ocupa dos filas.
  sitios.set('intro', {
    x: x0 + 14.375 * PASO,
    z: z0 + 2 * PASO,
    ancho: 1.25 * PASO - 0.28,
    fondo: 2 * PASO - 0.28,
  });
  const funciones = [
    'esc',
    '',
    'f1',
    'f2',
    'f3',
    'f4',
    '',
    'f5',
    'f6',
    'f7',
    'f8',
    '',
    'f9',
    'f10',
    'f11',
    'f12',
  ];
  for (const [i, tecla] of funciones.entries())
    if (tecla !== '')
      sitios.set(tecla, {
        x: x0 + (i + 0.5) * PASO * (15 / 16),
        z: z0 - 1.5,
        ancho: PASO - 0.32,
        fondo: PASO - 0.4,
      });
  for (const [i, tecla] of ['←', '↓', '→'].entries())
    sitios.set(tecla, {
      x: x0 + (15.75 + i) * PASO,
      z: z0 + 4.5 * PASO,
      ancho: PASO - 0.28,
      fondo: PASO - 0.28,
    });
  sitios.set('↑', { x: x0 + 16.75 * PASO, z: z0 + 3.5 * PASO, ancho: PASO - 0.28, fondo: PASO - 0.28 });
  for (let i = 0; i < 6; i += 1)
    sitios.set(`edicion-${i}`, {
      x: x0 + (15.75 + (i % 3)) * PASO,
      z: z0 + (0.5 + Math.floor(i / 3)) * PASO,
      ancho: PASO - 0.28,
      fondo: PASO - 0.28,
    });
  for (let i = 0; i < 17; i += 1) {
    const f = Math.floor(i / 4),
      c = i % 4;
    if (f === 4 && c > 0) break;
    sitios.set(`numero-${i}`, {
      x: x0 + (19.2 + c) * PASO,
      z: z0 + (f + 0.5) * PASO,
      ancho: PASO - 0.28,
      fondo: PASO - 0.28,
    });
  }
  return sitios;
})();

const intro = TECLAS.get('intro');
/** El centro de la tecla Intro: de ahí sale todo. */
export const INTRO: V3 = [intro?.x ?? 0, 2.4, intro?.z ?? 0];
/** Las cuatro esquinas de su cara de arriba, en reposo. */
export const ESQUINAS_DE_INTRO: readonly V3[] = (
  [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ] as const
).map(([x, z]) => [
  INTRO[0] + (x * (intro?.ancho ?? 0)) / 2,
  INTRO[1],
  INTRO[2] + (z * (intro?.fondo ?? 0)) / 2,
]);
/** Qué tecla se pulsa para cada carácter. */
export const teclaDe = (letra: string): readonly string[] => {
  const especiales: Readonly<Record<string, readonly string[]>> = {
    ' ': ['espacio'],
    '(': ['mayus-derecha', '8'],
    ')': ['mayus-derecha', '9'],
    '"': ['mayus-derecha', '2'],
    ';': ['mayus-derecha', ','],
    ',': [','],
  };
  return especiales[letra] ?? (/[A-Z]/u.test(letra) ? ['mayus', letra.toLowerCase()] : [letra]);
};

/** El cable, del teclado a la trasera de la caja, en tramos rectos que se notan poco. */
const CABLE: readonly V3[] = (() => {
  const a: V3 = [TECLADO.x + 4, 1, TECLADO.z - 7.4],
    b: V3 = [21, 0.4, 14],
    c: V3 = [26, 0.4, -6],
    d: V3 = [18, 3.4, -13];
  return Array.from({ length: 25 }, (_, i): V3 => {
    const t = i / 24,
      u = 1 - t;
    const eje = (k: 0 | 1 | 2): number =>
      u ** 3 * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t ** 3 * d[k];
    return [eje(0), eje(1), eje(2)];
  });
})();

/** Un punto del cable, de 0 a 1. La cámara lo usa para seguir a la luz. */
export function porElCable(f: number): V3 {
  const s = limitar(f) * (CABLE.length - 1),
    i = Math.min(CABLE.length - 2, Math.floor(s)),
    r = s - i;
  const a = CABLE[i] ?? [0, 0, 0],
    b = CABLE[i + 1] ?? a;
  return [a[0] + (b[0] - a[0]) * r, a[1] + (b[1] - a[1]) * r, a[2] + (b[2] - a[2]) * r];
}

/** Cómo imprime el motor una letra: a esta parte del cuerpo que se le pide, y con el pie a esta parte de su alto. */
const DEL_MOTOR = { cuerpo: 0.86, pie: 0.79 } as const;
const CUERPO = 2.8;
/** La letra de la pantalla, en centímetros. La de código avanza justo medio cuerpo; `pie` es lo que baja del centro. */
export const LETRA = {
  cuerpo: CUERPO,
  delMotor: CUERPO / DEL_MOTOR.cuerpo,
  ancho: CUERPO / 2,
  pie: ((DEL_MOTOR.pie - 0.5) * CUERPO) / DEL_MOTOR.cuerpo,
  renglon: 3.6,
} as const;
/** Sitio de un carácter en el cristal, desde su centro: a la derecha y hacia abajo. */
const enElCristal = (renglon: number, columna: number): readonly [x: number, z: number] => [
  -PANTALLA.ancho / 2 + 3.4 + columna * LETRA.ancho,
  -PANTALLA.alto / 2 + 3.2 + renglon * LETRA.renglon,
];

/** Lo que mide el cristal, y el pie de un carácter contado desde su esquina de arriba a la izquierda. */
export const CRISTAL = { ancho: PANTALLA.ancho, alto: PANTALLA.alto } as const;
export function pieEnElCristal(renglon: number, columna: number): readonly [x: number, y: number] {
  const [x, z] = enElCristal(renglon, columna);
  return [x + CRISTAL.ancho / 2, z + CRISTAL.alto / 2 + LETRA.pie];
}

/** Lo mismo, en el espacio: el punto de la pantalla en el que va el centro de ese carácter. */
export function enLaPantalla(renglon: number, columna: number): V3 {
  const [x, z] = enElCristal(renglon, columna);
  return [
    PANTALLA.x + x + LETRA.ancho / 2,
    PANTALLA.y + 1.2 + PANTALLA.alto / 2 - z,
    PANTALLA.z + 1.18 + 0.12,
  ];
}

/** Las cuatro esquinas del cristal, desde la de arriba a la izquierda. */
export const ESQUINAS_DE_LA_PANTALLA: readonly V3[] = (
  [
    [-1, 1],
    [1, 1],
    [1, 0],
    [-1, 0],
  ] as const
).map(([x, y]) => [
  PANTALLA.x + (x * PANTALLA.ancho) / 2,
  PANTALLA.y + 1.2 + y * PANTALLA.alto,
  PANTALLA.z + 1.24,
]);

/** El asa de la taza, en cinco tramos. */
const ASA: readonly Solido[] = Array.from({ length: 5 }, (_, i): Solido => {
  const punto = (n: number): V3 => {
    const giro = ((n / 5) * 200 - 100) * (Math.PI / 180);
    return [-37.1 + Math.cos(giro) * 2.9, 5.5 + Math.sin(giro) * 2.7, -4];
  };
  return {
    id: `asa-${i}`,
    pieza: 'taza',
    forma: 'hilo',
    en: punto(i),
    hasta: punto(i + 1),
    radio: 0.42,
    material: 'ceramica',
  };
});

const FIJOS: readonly Solido[] = [
  // Caja sin tapa: fondo, cuatro lados, y dentro la fuente y el disco.
  caja('caja-fondo', [CAJA.x, 0.6, CAJA.z], [CAJA.ancho, 0.3, CAJA.fondo], 'aluminio', {
    pieza: 'caja',
    tono: -0.2,
  }),
  caja(
    'caja-izquierda',
    [CAJA.x - CAJA.ancho / 2 + 0.1, 0.9, CAJA.z],
    [0.2, CAJA.alto - 1.2, CAJA.fondo],
    'aluminio',
    { pieza: 'caja' },
  ),
  caja(
    'caja-derecha',
    [CAJA.x + CAJA.ancho / 2 - 0.1, 0.9, CAJA.z],
    [0.2, CAJA.alto - 1.2, CAJA.fondo],
    'aluminio',
    { pieza: 'caja' },
  ),
  caja(
    'caja-trasera',
    [CAJA.x, 0.9, CAJA.z - CAJA.fondo / 2 + 0.1],
    [CAJA.ancho, CAJA.alto - 1.2, 0.2],
    'aluminio',
    { pieza: 'caja' },
  ),
  caja(
    'caja-frente',
    [CAJA.x, 0.6, CAJA.z + CAJA.fondo / 2 + 0.3],
    [CAJA.ancho, CAJA.alto - 0.6, 0.9],
    'plastico',
    { pieza: 'caja', tono: -0.6 },
  ),
  caja('caja-ranuras', [CAJA.x - 14.5, 2.2, CAJA.z + CAJA.fondo / 2 + 0.8], [0.35, 5.4, 0.16], 'plastico', {
    pieza: 'caja',
    tono: -1,
    copias: enFila([18, 1, 1], [0.75, 0, 0]),
  }),
  cilindro('caja-boton', [CAJA.x + 14.6, 4.6, CAJA.z + CAJA.fondo / 2 + 0.7], [1.5, 0.4, 1.5], 'aluminio', {
    pieza: 'caja',
    giro: [90, 0, 0],
  }),
  caja('caja-pies', [CAJA.x - 15, 0, CAJA.z - 14], [2, 0.6, 2], 'plastico', {
    pieza: 'caja',
    tono: -0.9,
    copias: enFila([2, 1, 2], [30, 0, 28]),
  }),
  caja('fuente', [CAJA.x - 13.4, 0.9, CAJA.z - 9.6], [8.4, 7, 14], 'aluminio', {
    tono: -0.35,
    pieza: 'fuente',
  }),
  cilindro('fuente-rejilla', [CAJA.x - 13.4, 7.9, CAJA.z - 9.6], [6.4, 0.12, 6.4], 'plastico', {
    pieza: 'fuente',
    tono: -0.9,
  }),
  caja('disco', [CAJA.x - 13.4, 0.9, CAJA.z + 10], [7, 2.6, 10.1], 'aluminio', { tono: 0.1, pieza: 'disco' }),
  caja('disco-etiqueta', [CAJA.x - 13.4, 3.5, CAJA.z + 10], [5.8, 0.02, 7], 'papel', { pieza: 'disco' }),
  // Teclado.
  caja('teclado', [TECLADO.x, 0, TECLADO.z], [44.6, 1.5, 14.6], 'plastico', {
    pieza: 'teclado',
    tono: -0.45,
    canto: 0.5,
  }),
  caja('teclado-cama', [TECLADO.x, 1.3, TECLADO.z + 0.2], [43.4, 0.25, 13.2], 'plastico', {
    pieza: 'teclado',
    tono: -0.9,
  }),
  // Ratón, taza, cuaderno y lápiz.
  caja('raton', [31, 0, 23], [6, 3.2, 10.6], 'plastico', { pieza: 'raton', tono: 0.35, canto: 1.5 }),
  caja('raton-rueda', [31, 2.4, 19.9], [0.7, 1.1, 1.8], 'plastico', {
    pieza: 'raton',
    tono: -0.8,
    canto: 0.3,
  }),
  cilindro('platillo', [-41, 0, -4], [14.5, 0.9, 14.5], 'ceramica', { pieza: 'taza', canto: 0.4 }),
  {
    id: 'taza',
    pieza: 'taza',
    forma: 'vaso',
    en: [-41, 0.9, -4],
    mide: [8.4, 9, 8.4],
    pared: 0.35,
    material: 'ceramica',
  },
  ...ASA,
  cilindro('cafe', [-41, 7.2, -4], [7.6, 0.3, 7.6], 'resina', { pieza: 'taza', tono: -0.3 }),
  caja('cuaderno', [-43, 0, 23], [21, 0.9, 29.7], 'papel', { pieza: 'cuaderno', giro: [0, 7, 0] }),
  caja('cuaderno-renglones', [-43, 0.9, 11.5], [17, 0.01, 0.05], 'carton', {
    pieza: 'cuaderno',
    tono: -0.5,
    giro: [0, 7, 0],
    copias: enFila([1, 1, 26], [0.11, 0, 0.9]),
  }),
  cilindro('lapiz', [-31, 0.35, 16], [0.7, 17, 0.7], 'laca', {
    pieza: 'lapiz',
    giro: [90, 24, 0],
    tono: 0.3,
  }),
];

function pantalla(lineas: readonly Linea[]): readonly Solido[] {
  const { x, y, z, ancho, alto } = PANTALLA;
  return [
    // Se apoya en la tapa de la caja y sube con ella.
    caja('pantalla', [x, y, z], [ancho + 2.4, alto + 2.4, 2.4], 'plastico', {
      pieza: 'pantalla',
      tono: -0.7,
      canto: 0.5,
    }),
    // Tumbado y puesto de pie: así su cara de arriba, que es la que se imprime, mira a quien lee.
    caja('pantalla-cristal', [x, y + 1.2 + alto / 2, z + 1.18], [ancho, 0.12, alto], 'vidrio', {
      pieza: 'pantalla',
      tono: -1,
      giro: [90, 0, 0],
      impresos: lineas
        .filter(({ texto }) => texto !== '')
        .map(({ texto, encendida, en: [renglon, columna] }) => {
          const [ex, ez] = enElCristal(renglon, columna);
          return {
            texto,
            en: [ex + (texto.length * LETRA.ancho) / 2, ez],
            cuerpo: LETRA.delMotor,
            letra: 'codigo',
            tinta: encendida ? 'acento' : 'claro',
          };
        }),
    }),
    caja('pantalla-cuello', [x, CAJA.alto + 1, z - 1.6], [7, 10, 2], 'plastico', {
      pieza: 'pantalla',
      tono: -0.6,
    }),
    caja('pantalla-base', [x, CAJA.alto, z], [25, 1, 19], 'plastico', {
      pieza: 'pantalla',
      tono: -0.6,
      canto: 0.4,
    }),
  ];
}

function tecla(cual: string, { x, z, ancho, fondo }: SitioDeTecla, hundida: number): Solido {
  return caja(`tecla-${cual}`, [x, 1.55 - hundida * 0.36, z], [ancho, 0.85, fondo], 'plastico', {
    pieza: cual === 'intro' ? 'intro' : 'teclado',
    tono: cual === 'intro' ? 0.5 : -0.25,
    canto: 0.18,
    ...(cual.length === 1 && {
      impresos: [
        { texto: cual.toUpperCase(), en: [-ancho * 0.18, -fondo * 0.16], cuerpo: 0.52, tinta: 'claro' },
      ],
    }),
  });
}

/** Las que están arriba son siempre los mismos objetos: así el motor sabe sin mirarlas que no han cambiado. */
const ARRIBA: ReadonlyMap<string, Solido> = new Map(
  [...TECLAS].map(([cual, sitio]) => [cual, tecla(cual, sitio, 0)]),
);

function teclas(hundidas: ReadonlyMap<string, number>): readonly Solido[] {
  return [...ARRIBA].map(([cual, quieta]) => {
    const hundida = hundidas.get(cual) ?? 0;
    const sitio = TECLAS.get(cual);
    return hundida === 0 || sitio === undefined ? quieta : tecla(cual, sitio, hundida);
  });
}

/** La tapa se va hacia arriba con la pantalla encima. */
function subir(solidos: readonly Solido[], cuanto: number): readonly Solido[] {
  return cuanto === 0
    ? solidos
    : solidos.map((s): Solido => ({ ...s, en: [s.en[0], s.en[1] + cuanto, s.en[2]] }));
}

function armar(estado: EstadoDelOrdenador): readonly Solido[] {
  const tramos = CABLE.slice(1).map((b, i): Solido => {
    const a = CABLE[i] ?? b;
    const f = i / (CABLE.length - 1);
    const luz = estado.senal === null ? 0 : limitar(1 - Math.abs(estado.senal - f) * 9);
    return {
      id: `cable-${i}`,
      forma: 'hilo',
      en: a,
      hasta: b,
      radio: 0.24,
      material: 'plastico',
      tono: -0.8,
      luz,
      pieza: 'cable',
    };
  });
  const tapa: Solido[] = [
    caja(
      'caja-tapa',
      [CAJA.x, CAJA.alto - 0.3, CAJA.z],
      [CAJA.ancho + 0.2, 0.3, CAJA.fondo + 0.2],
      'aluminio',
      { pieza: 'caja', tono: 0.1 },
    ),
    ...pantalla(estado.pantalla),
  ];
  return [
    // La luz sale por debajo de Intro, por la rendija que queda. Lo que es de dato alumbra aunque esté tapado, así
    // que solo se pone mientras se mira el teclado.
    ...(estado.rendija
      ? [caja('luz-de-intro', [INTRO[0], 1.56, INTRO[2]], [2.75, 0.2, 4.0], 'dato', { pieza: 'intro' })]
      : []),
    ...FIJOS,
    ...teclas(estado.teclas),
    ...tramos,
    esfera('piloto', [CAJA.x + 14.6, 7.4, CAJA.z + CAJA.fondo / 2 + 0.75], [0.5, 0.5, 0.5], 'vidrio', {
      pieza: 'caja',
    }),
    ...subir(tapa, estado.tapa * 62),
  ];
}

const solidosDe = recordando(
  ({ teclas: hundidas, ...estado }: EstadoDelOrdenador) => JSON.stringify([estado, [...hundidas]]),
  armar,
);

export const ordenador = (estado: EstadoDelOrdenador, placa?: Montaje): Montaje => ({
  metros: 1e-2,
  pose: { mira: [0, 18, 4], distancia: 120, grados: -20, altura: 20 },
  solidos: solidosDe(estado),
  ...(placa !== undefined && { dentro: { pieza: 'caja', en: ASIENTO, montaje: placa } }),
});
