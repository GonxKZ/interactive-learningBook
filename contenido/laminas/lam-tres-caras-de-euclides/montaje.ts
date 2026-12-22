/**
 * Las tres versiones de Euclides en un biombo de tres hojas. A la izquierda, la receta en tiras de papel. En el
 * centro, la burbuja con sus flechas. A la derecha, el programa, con el `while` recortado como una pinza que abraza
 * las órdenes que repite.
 *
 * Al elegir una pieza se encienden las que hacen lo mismo en las otras dos hojas, con un hilo entre ellas. Cuáles
 * son lo dicen las relaciones de la lámina, así que el dibujo y la leyenda no se pueden contradecir.
 *
 * Ejes del motor: x a la derecha, y hacia arriba, z hacia quien mira. Una unidad es un centímetro de papel. Los
 * sitios de cada hoja se dan en su propio plano, desde el centro de su borde de abajo, y `enLaHoja` los coloca.
 */
import type { Impreso, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import lamina from './lamina.ts';

export interface Estado {
  /** La pieza que ha tocado el lector, o `null` si no ha tocado ninguna. */
  readonly pieza: string | null;
  /** En un recorrido, las que ya se han contado de entre las que hacen lo mismo. Se encienden una a una. */
  readonly contadas?: readonly string[];
  /** Cuánto valen `a` y `b`. Sin ellos, el dibujo enseña solo los nombres. */
  readonly pareja?: Pareja;
}

type Pareja = readonly [a: number, b: number];

export const REPOSO: Estado = { pieza: null };

const PAREJAS = lamina.relaciones.filter(({ tipo }) => tipo === 'equivale');

/** Las piezas que hacen lo mismo que esta, con ella incluida. Vacía si no hay ninguna otra. */
export function igualesA(pieza: string | null): ReadonlySet<string> {
  const iguales = new Set<string>();
  const porMirar = pieza === null ? [] : [pieza];
  for (let una = porMirar.pop(); una !== undefined; una = porMirar.pop()) {
    if (iguales.has(una)) continue;
    iguales.add(una);
    for (const { desde, hacia } of PAREJAS) {
      if (desde === una) porMirar.push(hacia);
      if (hacia === una) porMirar.push(desde);
    }
  }
  return iguales.size > 1 ? iguales : new Set();
}

const ANCHO = 12.6;
const ALTO = 17;
/** Lo que se cierra cada hoja de los lados hacia quien mira. */
const GRADOS = 26;

type Cual = 'palabras' | 'dibujo' | 'programa';

const HOJAS: Readonly<Record<Cual, { readonly en: V3; readonly giro: number }>> = (() => {
  const vuelta = (GRADOS * Math.PI) / 180;
  const lejos = ANCHO / 2 + 0.25 + (ANCHO / 2) * Math.cos(vuelta);
  const cerca = (ANCHO / 2) * Math.sin(vuelta);
  return {
    palabras: { en: [-lejos, 0, cerca], giro: GRADOS },
    dibujo: { en: [0, 0, 0], giro: 0 },
    programa: { en: [lejos, 0, cerca], giro: -GRADOS },
  };
})();

/** Un punto de una hoja, dado en su plano. `sale` es cuánto se despega de ella. */
function enLaHoja(cual: Cual, [x, y]: readonly [number, number], sale = 0): V3 {
  const { en, giro } = HOJAS[cual];
  const vuelta = (giro * Math.PI) / 180;
  return [
    en[0] + x * Math.cos(vuelta) + sale * Math.sin(vuelta),
    en[1] + y,
    en[2] - x * Math.sin(vuelta) + sale * Math.cos(vuelta),
  ];
}

/** Lo que se aparta algo que sale de frente de su hoja. */
function deFrente(cual: Cual, cuanto: number): V3 {
  const vuelta = (HOJAS[cual].giro * Math.PI) / 180;
  const lado = cual === 'palabras' ? -3 : cual === 'programa' ? 3 : 0;
  return [lado + cuanto * Math.sin(vuelta), 0, cuanto * Math.cos(vuelta)];
}

type Puntos = readonly (readonly [x: number, z: number])[];

const rectangulo = (ancho: number, alto: number): Puntos => [
  [-ancho / 2, -alto / 2],
  [ancho / 2, -alto / 2],
  [ancho / 2, alto / 2],
  [-ancho / 2, alto / 2],
];

const circulo = (radio: number): Puntos =>
  Array.from({ length: 40 }, (_, i) => {
    const vuelta = (i / 40) * 2 * Math.PI;
    return [radio * Math.cos(vuelta), radio * Math.sin(vuelta)] as const;
  });

/** Dónde está el centro de cada pieza, en el plano de su hoja. De aquí salen los sitios y los hilos. */
const SITIOS: Readonly<Record<string, readonly [Cual, number, number]>> = {
  'palabras/empieza': ['palabras', 0, 12.9],
  'palabras/divide': ['palabras', 0, 10.1],
  'palabras/para': ['palabras', 0, 7.3],
  'palabras/respuesta': ['palabras', 0.6, 5.1],
  'palabras/repite': ['palabras', 0, 2.6],
  'dibujo/inicio': ['dibujo', -4.5, 8.7],
  'dibujo/burbuja': ['dibujo', 0, 8.4],
  'dibujo/vuelta': ['dibujo', 0, 14.6],
  'dibujo/vuelta/guarda': ['dibujo', -4.3, 12.4],
  'dibujo/vuelta/accion': ['dibujo', 4, 12.2],
  'dibujo/salida': ['dibujo', 2.6, 5.2],
  'dibujo/final': ['dibujo', 0, 2.5],
  'programa/parametros': ['programa', 0, 12.7],
  'programa/mientras': ['programa', 0, 9.9],
  'programa/resto': ['programa', 0.8, 7.9],
  'programa/pasar': ['programa', 0.8, 5.7],
  'programa/devolver': ['programa', 0, 2.2],
};

interface Recorte {
  readonly id: string;
  readonly contorno: Puntos;
  readonly impresos?: readonly Impreso[];
  readonly sale?: number;
  readonly turno: number;
}

/** Un recorte de papel pegado a su hoja, un poco despegado para que haga sombra. */
function recorte(
  { id, contorno, impresos = [], sale = 0.35, turno }: Recorte,
  luces: ReadonlySet<string>,
): Solido {
  const [cual, x, y] = SITIOS[id] ?? ['dibujo', 0, 0];
  return {
    id,
    pieza: id,
    forma: 'hoja',
    en: enLaHoja(cual, [x, y], sale),
    giro: [90, HOJAS[cual].giro, 0],
    hoja: { contorno, impresos },
    grosor: 0.1,
    material: 'papel',
    tono: 0.25,
    luz: luces.has(id) ? 1 : 0,
    aparte: deFrente(cual, 4 + turno * 3),
    turno,
  };
}

const tira = (
  id: string,
  ancho: number,
  turno: number,
  renglones: readonly string[],
  letra: Impreso['letra'],
): Recorte => ({
  id,
  turno,
  contorno: rectangulo(ancho, 0.75 + renglones.length * 0.85),
  impresos: renglones.map((texto, renglon) => ({
    texto,
    en: [0, (renglon - (renglones.length - 1) / 2) * 0.85] as const,
    cuerpo: 0.62,
    ...(letra === undefined ? {} : { letra }),
  })),
});

/** La pinza del `while`: la orden arriba, la llave que cierra abajo y un brazo que las une. */
const PINZA: Puntos = [
  [-5.5, -0.85],
  [5.5, -0.85],
  [5.5, 0.85],
  [-4.3, 0.85],
  [-4.3, 5.6],
  [-2.5, 5.6],
  [-2.5, 6.6],
  [-5.5, 6.6],
];

/** Los dos círculos del dibujo dicen los nombres y, mientras se cuenta la cuenta, también lo que valen. */
function conSusValores({ pieza, pareja }: Estado, uno: Recorte): Recorte {
  if (pareja === undefined) return uno;
  const dice = (nombre: string, vale: string): Recorte => ({
    ...uno,
    impresos: [
      { texto: nombre, en: [0, -0.55], cuerpo: 0.75, letra: 'codigo' },
      { texto: vale, en: [0, 0.5], cuerpo: 0.8, letra: 'codigo' },
    ],
  });
  const [a, b] = pareja;
  if (uno.id === 'dibujo/burbuja') return dice('a, b', `${String(a)}, ${String(b)}`);
  return uno.id === 'dibujo/final' && pieza === uno.id ? dice('a', String(a)) : uno;
}

const RECORTES: readonly Recorte[] = [
  tira('palabras/empieza', 11, 0.3, ['Toma los dos números.'], 'interfaz'),
  tira(
    'palabras/divide',
    11,
    0.3,
    ['Divide el primero entre', 'el segundo y quédate', 'con el resto.'],
    'interfaz',
  ),
  tira('palabras/para', 11, 0.3, ['Si el resto es cero,'], 'interfaz'),
  tira('palabras/respuesta', 9.8, 0.3, ['la respuesta es', 'el segundo.'], 'interfaz'),
  tira('palabras/repite', 11, 0.3, ['Si no, repite con', 'el segundo y el resto.'], 'interfaz'),
  {
    id: 'dibujo/burbuja',
    contorno: circulo(2.3),
    impresos: [{ texto: 'a, b', en: [0, 0], cuerpo: 1.1, letra: 'codigo' }],
    turno: 0.5,
  },
  tira('dibujo/vuelta/guarda', 3.2, 0.8, ['b ≠ 0'], 'codigo'),
  tira('dibujo/vuelta/accion', 4.3, 0.8, ['a, b :=', 'b, a mod b'], 'codigo'),
  tira('dibujo/salida', 3.2, 0.8, ['b = 0'], 'codigo'),
  {
    id: 'dibujo/final',
    contorno: circulo(1.45),
    impresos: [{ texto: 'a', en: [0, 0], cuerpo: 1.2, letra: 'codigo' }],
    turno: 0.5,
  },
  tira('programa/parametros', 11, 0.3, ['int mcd(int a, int b)'], 'codigo'),
  {
    id: 'programa/mientras',
    contorno: PINZA,
    impresos: [
      { texto: 'while (b != 0) {', en: [-1, 0], cuerpo: 0.62, letra: 'codigo' },
      { texto: '}', en: [-4.8, 6.1], cuerpo: 0.62, letra: 'codigo' },
    ],
    turno: 0.3,
  },
  { ...tira('programa/resto', 8.6, 0.8, ['int resto = a % b;'], 'codigo'), sale: 0.7 },
  { ...tira('programa/pasar', 8.6, 0.8, ['a = b;', 'b = resto;'], 'codigo'), sale: 0.7 },
  tira('programa/devolver', 11, 0.3, ['return a;'], 'codigo'),
];

interface Flecha {
  readonly pieza: string;
  readonly desde: readonly [number, number];
  readonly hasta: readonly [number, number];
  readonly arco: number;
}

/** Las tres flechas del dibujo. La que vuelve sale de la burbuja y regresa a ella por arriba. */
const FLECHAS: readonly Flecha[] = [
  { pieza: 'dibujo/inicio', desde: [-6, 9], hasta: [-2.7, 8.4], arco: 0.5 },
  { pieza: 'dibujo/vuelta', desde: [1.9, 9.9], hasta: [-1.9, 10.1], arco: 4.6 },
  { pieza: 'dibujo/salida', desde: [0, 6.1], hasta: [0, 4.3], arco: 0 },
];

function flecha({ pieza, desde, hasta, arco }: Flecha, luces: ReadonlySet<string>): readonly Solido[] {
  const [dx, dy] = [hasta[0] - desde[0], hasta[1] - desde[1] - 4 * arco];
  const luz = luces.has(pieza) ? 1 : 0;
  const comun = {
    pieza,
    material: 'papel',
    tono: -0.7,
    luz,
    aparte: deFrente('dibujo', 7),
    turno: 0.7,
  } as const;
  return [
    {
      ...comun,
      id: `hilo-${pieza}`,
      forma: 'hilo',
      en: enLaHoja('dibujo', desde, 0.5),
      hasta: enLaHoja('dibujo', hasta, 0.5),
      radio: 0.12,
      arco,
    },
    {
      ...comun,
      id: `punta-${pieza}`,
      forma: 'hoja',
      en: enLaHoja('dibujo', hasta, 0.45),
      giro: [90, 0, (Math.atan2(dy, dx) * 180) / Math.PI],
      hoja: {
        contorno: [
          [0.35, 0],
          [-1, 0.55],
          [-0.65, 0],
          [-1, -0.55],
        ],
      },
      grosor: 0.1,
    },
  ];
}

const TITULOS: Readonly<Record<Cual, string>> = {
  palabras: 'Con palabras',
  dibujo: 'Con un dibujo',
  programa: 'Con un programa',
};

const BIOMBO: readonly Solido[] = (['palabras', 'dibujo', 'programa'] as const).map((cual) => ({
  id: cual,
  pieza: cual,
  forma: 'hoja',
  en: HOJAS[cual].en,
  giro: [90, HOJAS[cual].giro, 0],
  hoja: {
    contorno: rectangulo(ANCHO, ALTO).map(([x, z]) => [x, z - ALTO / 2] as const),
    impresos: [{ texto: TITULOS[cual], en: [0, -ALTO + 1.5], cuerpo: 1 }],
  },
  grosor: 0.25,
  material: 'carton',
  aparte: deFrente(cual, 0),
  turno: 0.1,
}));

/** Lo que hay del centro de una pieza a su borde. Las flechas no tienen recorte, y se les ata por la cola o la punta. */
const medioAncho = (id: string): number => {
  const suyo = RECORTES.find((uno) => uno.id === id)?.contorno ?? [[1.6, 0]];
  return Math.max(...suyo.map(([x]) => Math.abs(x)));
};

/**
 * Un hilo entre cada dos piezas encendidas que hacen lo mismo. Va de borde a borde pegado a la hoja, por debajo de los
 * recortes, así que lo que haya en medio lo tapa y se sigue leyendo.
 */
const hilosEntreIguales = (luces: ReadonlySet<string>): readonly Solido[] =>
  PAREJAS.flatMap(({ desde, hacia }) => {
    const [de, a] = [SITIOS[desde], SITIOS[hacia]];
    if (de === undefined || a === undefined || !luces.has(desde) || !luces.has(hacia)) return [];
    return [
      {
        id: `igual-${desde}-${hacia}`,
        forma: 'hilo',
        en: enLaHoja(de[0], [de[1] + medioAncho(desde), de[2]], 0.2),
        hasta: enLaHoja(a[0], [a[1] - medioAncho(hacia), a[2]], 0.2),
        radio: 0.08,
        arco: -1.8,
        material: 'papel',
        tono: -0.4,
        luz: 1,
        aparte: [0, 0, 5],
        turno: 0.5,
      },
    ];
  });

export function montaje(estado: Estado): Montaje {
  const luces = estado.contadas === undefined ? igualesA(estado.pieza) : new Set(estado.contadas);
  return {
    metros: 0.01,
    pose: { mira: [0, 8.2, 2], distancia: 78, grados: 0, altura: 12 },
    solidos: [
      ...BIOMBO,
      ...RECORTES.map((uno) => recorte(conSusValores(estado, uno), luces)),
      ...FLECHAS.flatMap((una) => flecha(una, luces)),
      ...hilosEntreIguales(luces),
    ],
  };
}

/** Lo que valen `a` y `b` en cada paso de la cuenta de 1071 y 462. */
const LA_CUENTA: readonly Pareja[] = [
  [1071, 462],
  [1071, 462],
  [462, 147],
  [462, 147],
  [147, 21],
  [21, 0],
  [21, 0],
  [21, 0],
];

/** En cada paso se enciende su pieza, junto a las que ya se han contado de entre las que hacen lo mismo. */
export function estadoDelPaso(recorrido: string, paso: number): Estado {
  const pasos = lamina.recorridos.find(({ id }) => id === recorrido)?.pasos ?? [];
  const pieza = pasos[paso]?.pieza;
  if (pieza === undefined)
    throw new RangeError(`El montaje no conoce el paso ${String(paso + 1)} de «${recorrido}»`);
  const iguales = igualesA(pieza);
  const contadas = pasos
    .slice(0, paso + 1)
    .map((uno) => uno.pieza)
    .filter((una) => una === pieza || iguales.has(una));
  const pareja = recorrido === 'tres-vueltas' ? LA_CUENTA[paso] : undefined;
  return { pieza, contadas, ...(pareja !== undefined && { pareja }) };
}
