/**
 * Las tres versiones de Euclides en un biombo de tres hojas, cada una con los números debajo. A la izquierda, la receta
 * en tiras de papel y la hoja en la que se hacen las cuentas. En el centro, la burbuja con sus flechas. A la derecha, el
 * programa, con el `while` recortado como una pinza que abraza las órdenes que repite, y los sitios de la memoria.
 *
 * Al elegir una pieza se encienden las que hacen lo mismo en las otras dos hojas, con un hilo entre ellas. Cuáles
 * son lo dicen las relaciones de la lámina, así que el dibujo y la leyenda no se pueden contradecir.
 *
 * En la memoria cada número va en su ficha: al cambiar de sitio se la ve pasar. En la hoja no se mueve nada, porque lo
 * escrito se queda escrito y la pareja nueva va en otra fila.
 *
 * Ejes del motor: x a la derecha, y hacia arriba, z hacia quien mira. Una unidad es un centímetro de papel. Los
 * sitios de cada hoja se dan en su propio plano, desde el centro de su borde de abajo, y `enLaHoja` los coloca.
 */
import { anchoDeLetra } from '#dominio/montaje/camara.ts';
import { suPaso, suRecorrido } from '#dominio/montaje/contrato.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import type { Impreso, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import { CASOS, EN_EL_PAPEL } from './casos.ts';
import type { Estado, Fila, Guardado } from './casos.ts';
import lamina from './lamina.ts';

export { CONTAR } from './casos.ts';
export const REPOSO: Estado = EN_EL_PAPEL;

/** Al tocar una pieza se encienden las que hacen lo mismo, con los números del papel. */
export const alMirar = (pieza: string): Estado => ({ ...EN_EL_PAPEL, pieza });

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

type Cual = 'palabras' | 'dibujo' | 'programa';

const ALTO = 18.6;
const ANCHOS: Readonly<Record<Cual, number>> = { palabras: 11.6, dibujo: 14.6, programa: 11.6 };
/** Lo que se cierra cada hoja de los lados hacia quien mira. */
const GRADOS = 26;

const HOJAS: Readonly<Record<Cual, { readonly en: V3; readonly giro: number }>> = (() => {
  const vuelta = (GRADOS * Math.PI) / 180;
  const lejos = ANCHOS.dibujo / 2 + 0.25 + (ANCHOS.palabras / 2) * Math.cos(vuelta);
  const cerca = (ANCHOS.palabras / 2) * Math.sin(vuelta);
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
  'palabras/empieza': ['palabras', 0, 15.55],
  'palabras/divide': ['palabras', 0, 13.05],
  'palabras/para': ['palabras', 0, 10.55],
  'palabras/respuesta': ['palabras', 0.9, 8.6],
  'palabras/repite': ['palabras', 0, 6.12],
  'palabras/cuenta': ['palabras', 0, 2.6],
  'dibujo/inicio': ['dibujo', -5.6, 9.4],
  // Un poco a la izquierda: lo que se escribe al lado de la flecha que vuelve es más largo por la derecha.
  'dibujo/burbuja': ['dibujo', -0.5, 8.8],
  'dibujo/vuelta': ['dibujo', -0.5, 15.3],
  'dibujo/vuelta/guarda': ['dibujo', -4.75, 13.6],
  'dibujo/vuelta/accion': ['dibujo', 4.45, 13.6],
  'dibujo/salida': ['dibujo', 2.3, 4.95],
  'dibujo/final': ['dibujo', -0.5, 2.3],
  'programa/parametros': ['programa', 0, 15.55],
  'programa/mientras': ['programa', 0, 13.5],
  'programa/resto': ['programa', 0.75, 11.7],
  'programa/pasar': ['programa', 0.75, 9.65],
  'programa/devolver': ['programa', 0, 6.1],
  'programa/sitios': ['programa', 0, 2.6],
};

interface Recorte {
  readonly id: string;
  /** La pieza que es, si no se llama igual. */
  readonly pieza?: string;
  /** Dónde va, si no es en el sitio de su pieza. */
  readonly en?: readonly [Cual, number, number];
  readonly contorno: Puntos;
  readonly impresos?: readonly Impreso[];
  readonly sale?: number;
  readonly turno: number;
}

/** Un recorte de papel pegado a su hoja, un poco despegado para que haga sombra. */
function recorte(
  { id, pieza = id, en = SITIOS[pieza], contorno, impresos = [], sale = 0.35, turno }: Recorte,
  luces: ReadonlySet<string>,
): Solido {
  if (en === undefined) throw new RangeError(`«${id}» no tiene sitio en el biombo`);
  const [cual, x, y] = en;
  return {
    id,
    pieza,
    forma: 'hoja',
    en: enLaHoja(cual, [x, y], sale),
    giro: [90, HOJAS[cual].giro, 0],
    hoja: { contorno, impresos },
    grosor: 0.1,
    material: 'papel',
    tono: 0.25,
    luz: luces.has(pieza) ? 1 : 0,
    aparte: deFrente(cual, 4 + turno * 3),
    turno,
  };
}

/** En los papeles pequeños los números van con las cifras juntas, como salen en la pantalla. */
const cifras = (numero: number): string => String(numero).replace('-', '−');

/** De aquí en adelante, un número no cabe al lado de otra cosa. */
const LARGO = 5;

/** Lo que vale una variable. Si el número es largo, va en otro renglón. */
const loQueVale = (nombre: string, numero: number): readonly string[] =>
  cifras(numero).length > LARGO ? [`${nombre} =`, cifras(numero)] : [`${nombre} = ${cifras(numero)}`];

/** El cuerpo de letra con el que algo cabe en un ancho, sin pasar de uno. */
const cuerpoPara = (texto: string, ancho: number, comoMucho: number): number =>
  Math.min(comoMucho, ancho / anchoDeLetra(texto, 1));

/** Lo que va de un renglón al siguiente en una tira, y lo que mide la letra. Más pequeña no se leería con el biombo entero a la vista. */
const RENGLON = 0.98;
const CUERPO = 0.87;
/** Lo que ocupa a lo ancho una tira de las hojas de los lados. */
const DE_LADO_A_LADO = 11.3;

type Renglon = string | Omit<Impreso, 'en'>;

function tira(
  id: string,
  ancho: number,
  turno: number,
  renglones: readonly Renglon[],
  letra: NonNullable<Impreso['letra']>,
): Recorte {
  // Todos sus renglones, con la misma letra: la del más largo.
  const fijos = renglones.filter((renglon) => typeof renglon === 'string');
  const cuerpo = Math.min(...fijos.map((renglon) => cuerpoPara(renglon, ancho - 0.3, CUERPO)));
  return {
    id,
    turno,
    contorno: rectangulo(ancho, 0.42 + renglones.length * RENGLON),
    impresos: renglones.map((renglon, i) => ({
      ...(typeof renglon === 'string' ? { texto: renglon, cuerpo } : renglon),
      en: [0, (i - (renglones.length - 1) / 2) * RENGLON],
      letra,
    })),
  };
}

/** Lo que sale en este momento al llegar a una orden del programa, al final de su renglón y con la otra tinta. */
const alFinal = (texto: string | undefined, x: number, ancho: number): readonly Impreso[] =>
  texto === undefined
    ? []
    : [
        {
          texto,
          en: [x, 0],
          cuerpo: cuerpoPara(texto, ancho, CUERPO),
          letra: 'codigo',
          tinta: 'acento',
        },
      ];

/** La pinza del `while`: la orden arriba, la llave que cierra abajo y un brazo que las une. */
const PINZA: Puntos = [
  [-DE_LADO_A_LADO / 2, -0.8],
  [DE_LADO_A_LADO / 2, -0.8],
  [DE_LADO_A_LADO / 2, 0.8],
  [-4.4, 0.8],
  [-4.4, 5.3],
  [-2.7, 5.3],
  [-2.7, 6.3],
  [-DE_LADO_A_LADO / 2, 6.3],
];

/** Los renglones de un círculo, uno encima de otro. */
const enUnCirculo = (renglones: readonly string[], ancho: number, comoMucho: number): readonly Impreso[] =>
  renglones.map((texto, i) => ({
    texto,
    en: [0, (i - (renglones.length - 1) / 2) * 1.15],
    cuerpo: cuerpoPara(texto, ancho, comoMucho),
    letra: 'codigo',
  }));

/** Todo lo que va recortado en papel. Junto a lo que vale siempre va, con otra tinta, lo que vale en este momento. */
function recortes(estado: Estado): readonly Recorte[] {
  const { pareja, vueltaDada, respuesta, devuelve, otraVuelta, comparten, escrito = {} } = estado;
  const [a, b] = pareja;
  /** La flecha lleva escrita la vuelta que se acaba de dar. Al principio, y al mirar otra vez `b`, lleva la que toca. */
  const [mirado, quedan] =
    vueltaDada === true && otraVuelta === undefined
      ? [a, [a, b]]
      : [b, b === 0 ? undefined : [b, (a % b) + 0]];
  /** Si en el dibujo ya se ha ido por la flecha de abajo. */
  const seSale = b === 0 && (otraVuelta === false || respuesta !== undefined);
  const ahora = (texto: string, ancho: number): Renglon => ({
    texto,
    cuerpo: cuerpoPara(texto, ancho, CUERPO),
    tinta: 'acento',
  });
  const [mientras = ''] = escrito['programa/mientras'] ?? ['while (b != 0) {'];
  const devolver = tira('programa/devolver', DE_LADO_A_LADO, 0.3, ['return a;'], 'codigo');
  return [
    tira('palabras/empieza', DE_LADO_A_LADO, 0.3, ['Toma los dos números.'], 'interfaz'),
    tira(
      'palabras/divide',
      DE_LADO_A_LADO,
      0.3,
      ['Divide el primero', 'entre el segundo y', 'quédate con el resto.'],
      'interfaz',
    ),
    tira('palabras/para', DE_LADO_A_LADO, 0.3, ['Si el resto es cero,'], 'interfaz'),
    tira('palabras/respuesta', 9.5, 0.3, ['la respuesta es', 'el segundo.'], 'interfaz'),
    tira(
      'palabras/repite',
      DE_LADO_A_LADO,
      0.3,
      escrito['palabras/repite'] ?? ['Si no, repite con', 'el segundo y el resto.'],
      'interfaz',
    ),
    {
      id: 'dibujo/burbuja',
      contorno: circulo(2.9),
      impresos: enUnCirculo([...loQueVale('a', a), ...loQueVale('b', b)], 5, 0.95),
      turno: 0.5,
    },
    tira(
      'dibujo/vuelta/guarda',
      4.9,
      0.8,
      ['b ≠ 0', ahora(`${cifras(mirado)} ≠ 0`, 4.6), ahora(mirado === 0 ? 'no' : 'sí', 4.6)],
      'codigo',
    ),
    tira(
      'dibujo/vuelta/accion',
      5.5,
      0.8,
      ['a, b :=', 'b, a mod b', quedan === undefined ? '' : ahora(quedan.map(cifras).join(', '), 5.25)],
      'codigo',
    ),
    tira('dibujo/salida', 3, 0.8, seSale ? ['b = 0', ahora('sí', 2.7)] : ['b = 0'], 'codigo'),
    {
      id: 'dibujo/final',
      contorno: circulo(1.75),
      impresos: enUnCirculo(respuesta === undefined ? ['a'] : ['a', cifras(respuesta)], 2.9, 0.95),
      turno: 0.5,
    },
    ...(comparten === undefined
      ? []
      : [
          {
            ...tira(
              'comparten',
              4.75,
              0.9,
              [
                'Dividen',
                'a los dos',
                ahora(`${comparten.slice(0, 2).join(', ')},`, 4.5),
                ahora(comparten.slice(2).join(' y '), 4.5),
              ],
              'interfaz',
            ),
            pieza: 'dibujo/burbuja',
            en: ['dibujo', -4.8, 3.3],
          } satisfies Recorte,
        ]),
    tira('programa/parametros', DE_LADO_A_LADO, 0.3, ['int mcd(int a, int b)'], 'codigo'),
    {
      id: 'programa/mientras',
      contorno: PINZA,
      impresos: [
        { texto: mientras, en: [-0.9, 0], cuerpo: CUERPO, letra: 'codigo' },
        ...alFinal(otraVuelta === undefined ? undefined : otraVuelta ? 'sí' : 'no', 4.5, 2),
        { texto: '}', en: [-5, 5.8], cuerpo: CUERPO, letra: 'codigo' },
      ],
      turno: 0.3,
    },
    { ...tira('programa/resto', 8.9, 0.8, ['int resto = a % b;'], 'codigo'), sale: 0.7 },
    {
      ...tira('programa/pasar', 8.9, 0.8, escrito['programa/pasar'] ?? ['a = b;', 'b = resto;'], 'codigo'),
      sale: 0.7,
    },
    {
      ...devolver,
      impresos: [
        ...(devolver.impresos ?? []),
        ...alFinal(devuelve === undefined ? undefined : cifras(devuelve), 3.95, 3),
      ],
    },
  ];
}

/** Una orden que se quita del programa cae al pie de su hoja, y se queda apoyada en ella. */
const caida = (solido: Solido): Solido => ({
  ...solido,
  en: enLaHoja('programa', [0.75, 0.62], 0.6),
  giro: [60, HOJAS.programa.giro, 0],
});

/** Las columnas de la hoja de cuentas: dónde está el medio de cada una y lo ancha que es. */
type Columnas = readonly (readonly [nombre: string, x: number, ancho: number])[];
const COLUMNAS: Columnas = [
  ['primero', -3.75, 3.7],
  ['segundo', 0, 3.7],
  ['resto', 3.75, 3.7],
];
/** Con un número largo en la primera, las otras dos se estrechan para hacerle sitio. */
const CON_UNO_LARGO: Columnas = [
  ['primero', -3, 4.8],
  ['segundo', 1.25, 3.6],
  ['resto', 4.25, 2.5],
];
const columnasDe = (filas: readonly Fila[]): Columnas =>
  filas.some(({ primero }) => cifras(primero).length > LARGO) ? CON_UNO_LARGO : COLUMNAS;
/** Las filas que se ven a la vez. Si hay más, las primeras se van por arriba. */
const SE_VEN = 3;
const DE_FILA = 1.12;

/** La hoja en la que se hacen las cuentas, con una tira por vuelta. */
function laCuenta({ filas, respuesta }: Estado, luces: ReadonlySet<string>): readonly Solido[] {
  const pieza = 'palabras/cuenta';
  const [, , medio] = SITIOS[pieza] ?? ['palabras', 0, 0];
  const numeros = ({ primero, segundo, division }: Fila): readonly string[] => [
    cifras(primero),
    cifras(segundo),
    ...(division === undefined ? [] : [division === 'no se puede' ? '?' : cifras(division.sobra)]),
  ];
  const primera = Math.max(0, filas.length - SE_VEN);
  const columnas = columnasDe(filas);
  // Los tres nombres, con la misma letra: la del que más apretado va.
  const deLosNombres = Math.min(...columnas.map(([texto, , ancho]) => cuerpoPara(texto, ancho, 0.92)));
  return [
    recorte(
      {
        id: pieza,
        contorno: rectangulo(DE_LADO_A_LADO, 4.5),
        impresos: columnas.map(([texto, x]) => ({
          texto,
          en: [x, -1.72],
          cuerpo: deLosNombres,
          letra: 'interfaz',
        })),
        sale: 0.2,
        turno: 0.3,
      },
      luces,
    ),
    ...filas.slice(primera).map((fila, i) => {
      const esLaUltima = i + primera === filas.length - 1;
      return recorte(
        {
          id: `fila-${String(i + primera)}`,
          pieza,
          en: ['palabras', 0, medio + 0.65 - i * DE_FILA],
          contorno: rectangulo(DE_LADO_A_LADO - 0.4, 1),
          impresos: numeros(fila).map((texto, columna) => {
            const [, x = 0, ancho = 0] = columnas[columna] ?? [];
            return {
              texto,
              en: [x, 0],
              cuerpo: cuerpoPara(texto, ancho, CUERPO),
              letra: 'codigo',
              // La respuesta de la receta es el segundo número de la última división, si se ha podido hacer.
              ...(respuesta !== undefined &&
                esLaUltima &&
                columna === 1 &&
                fila.division !== 'no se puede' && { tinta: 'acento' }),
            };
          }),
          sale: 0.42,
          turno: 0.5,
        },
        luces,
      );
    }),
  ];
}

/** Dónde está el medio de cada sitio de la memoria. */
const CASILLAS = [
  ['a', -3.7],
  ['b', 0],
  ['resto', 3.7],
] as const;

/** Los sitios de la memoria, cada uno con su nombre encima y una ficha dentro. El de `resto` no está siempre. */
function laMemoria({ memoria }: Estado, luces: ReadonlySet<string>): readonly Solido[] {
  const pieza = 'programa/sitios';
  const luz = luces.has(pieza) ? 1 : 0;
  const [, , y] = SITIOS[pieza] ?? ['programa', 0, 0];
  const giro: V3 = [90, HOJAS.programa.giro, 0];
  const ficha = ({ vale, ficha: id }: Guardado, x: number): Solido => ({
    id,
    pieza,
    forma: 'caja',
    en: enLaHoja('programa', [x, y], 0.3),
    giro,
    mide: [2.95, 0.14, 1.5],
    material: 'papel',
    tono: 0.25,
    luz,
    aparte: deFrente('programa', 8.5),
    turno: 0.8,
    impresos: [
      { texto: cifras(vale), en: [0, 0], cuerpo: cuerpoPara(cifras(vale), 2.8, 0.95), letra: 'codigo' },
    ],
  });
  return CASILLAS.flatMap(([nombre, x]) => {
    const guardado = memoria[nombre];
    if (nombre === 'resto' && guardado === undefined) return [];
    return [
      {
        id: `sitio-${nombre}`,
        pieza,
        forma: 'hoja',
        en: enLaHoja('programa', [x, y], 0.12),
        giro,
        hoja: { contorno: rectangulo(3.5, 2.1), huecos: [rectangulo(3.1, 1.7)] },
        grosor: 0.4,
        material: 'aluminio',
        luz,
        aparte: deFrente('programa', 5),
        turno: 0.4,
      } satisfies Solido,
      recorte(
        {
          id: `nombre-${nombre}`,
          pieza,
          en: ['programa', x, y + 1.75],
          contorno: rectangulo(nombre === 'resto' ? 3 : 1.4, 1.05),
          impresos: [{ texto: nombre, en: [0, 0], cuerpo: CUERPO, letra: 'codigo' }],
          sale: 0.2,
          turno: 0.4,
        },
        luces,
      ),
      ...(guardado === undefined || guardado === null ? [] : [ficha(guardado, x)]),
    ];
  });
}

interface Flecha {
  readonly pieza: string;
  readonly desde: readonly [number, number];
  readonly hasta: readonly [number, number];
  readonly arco: number;
}

/** Las tres flechas del dibujo. La que vuelve sale de la burbuja y regresa a ella por arriba. */
const FLECHAS: readonly Flecha[] = [
  { pieza: 'dibujo/inicio', desde: [-7.1, 9.6], hasta: [-3.7, 9], arco: 0.5 },
  { pieza: 'dibujo/vuelta', desde: [1.4, 11], hasta: [-1.9, 11.4], arco: 4.1 },
  { pieza: 'dibujo/salida', desde: [-0.5, 5.9], hasta: [-0.5, 4.4], arco: 0 },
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

/** Cortos, para que se lean también en un teléfono con el biombo entero a la vista. */
const TITULOS: Readonly<Record<Cual, string>> = {
  palabras: 'Palabras',
  dibujo: 'Dibujo',
  programa: 'Programa',
};

const BIOMBO: readonly Solido[] = (['palabras', 'dibujo', 'programa'] as const).map((cual) => ({
  id: cual,
  pieza: cual,
  forma: 'hoja',
  en: HOJAS[cual].en,
  giro: [90, HOJAS[cual].giro, 0],
  hoja: {
    contorno: rectangulo(ANCHOS[cual], ALTO).map(([x, z]) => [x, z - ALTO / 2] as const),
    impresos: [{ texto: TITULOS[cual], en: [0, -ALTO + 1.28], cuerpo: 1.72 }],
  },
  grosor: 0.25,
  material: 'carton',
  aparte: deFrente(cual, 0),
  turno: 0.1,
}));

/** Lo que hay del centro de una pieza a su borde. Las flechas no tienen recorte, y se les ata por la cola o la punta. */
const medioAncho = (id: string, suyos: readonly Recorte[]): number => {
  if (id === 'palabras/cuenta' || id === 'programa/sitios') return DE_LADO_A_LADO / 2;
  const suyo = suyos.find((uno) => uno.id === id)?.contorno ?? [[1.6, 0]];
  return Math.max(...suyo.map(([x]) => Math.abs(x)));
};

const ORDEN = ['palabras', 'dibujo', 'programa'] as const;

/** Un trozo de hilo, y la hoja en la que está. */
interface Trozo {
  readonly cual: Cual;
  readonly desde: readonly [number, number];
  readonly hasta: readonly [number, number];
}

/** El camino recto de un punto de una hoja a otro de otra, por el papel: un trozo en cada hoja por la que pasa. */
function porElPapel(
  [deCual, x0, y0]: readonly [Cual, number, number],
  [aCual, x1, y1]: readonly [Cual, number, number],
): readonly Trozo[] {
  const [primera, ultima] = [ORDEN.indexOf(deCual), ORDEN.indexOf(aCual)];
  /** Lo que hay por el papel desde el borde izquierdo del biombo hasta un punto de una hoja. */
  const andado = (cual: Cual, x: number): number =>
    ORDEN.slice(0, ORDEN.indexOf(cual)).reduce((suma, una) => suma + ANCHOS[una], ANCHOS[cual] / 2 + x);
  const [sale, llega] = [andado(deCual, x0), andado(aCual, x1)];
  const altura = (cual: Cual, x: number): number =>
    y0 + ((y1 - y0) * (andado(cual, x) - sale)) / (llega - sale);
  return ORDEN.slice(primera, ultima + 1).map((cual) => {
    const [izquierda, derecha] = [
      cual === deCual ? x0 : -ANCHOS[cual] / 2,
      cual === aCual ? x1 : ANCHOS[cual] / 2,
    ];
    return { cual, desde: [izquierda, altura(cual, izquierda)], hasta: [derecha, altura(cual, derecha)] };
  });
}

/**
 * Un hilo entre cada dos piezas encendidas que hacen lo mismo. Va de borde a borde pegado a la hoja, por debajo de los
 * recortes, así que lo que haya en medio lo tapa y se sigue leyendo.
 */
const hilosEntreIguales = (luces: ReadonlySet<string>, suyos: readonly Recorte[]): readonly Solido[] =>
  PAREJAS.flatMap(({ desde, hacia }) => {
    const [de, a] = [SITIOS[desde], SITIOS[hacia]];
    if (de === undefined || a === undefined || !luces.has(desde) || !luces.has(hacia)) return [];
    const trozos = porElPapel(
      [de[0], de[1] + medioAncho(desde, suyos), de[2]],
      [a[0], a[1] - medioAncho(hacia, suyos), a[2]],
    );
    return trozos.map((trozo): Solido => ({
      id: `igual-${desde}-${hacia}-${trozo.cual}`,
      forma: 'hilo',
      en: enLaHoja(trozo.cual, trozo.desde, 0.2),
      hasta: enLaHoja(trozo.cual, trozo.hasta, 0.2),
      radio: 0.08,
      material: 'papel',
      tono: -0.4,
      luz: 1,
      aparte: deFrente(trozo.cual, 0),
      turno: 0.1,
    }));
  });

export function montaje(estado: Estado): Montaje {
  const luces = estado.encendidas === undefined ? igualesA(estado.pieza) : new Set(estado.encendidas);
  const suyos = recortes(estado);
  return {
    metros: 0.01,
    pose: { mira: [0, 9, 2], distancia: 82, grados: 0, altura: 12 },
    solidos: [
      ...BIOMBO,
      ...suyos.map((uno) => {
        const hecho = recorte(uno, luces);
        return uno.id === estado.quitada ? caida(hecho) : hecho;
      }),
      ...laCuenta(estado, luces),
      ...laMemoria(estado, luces),
      ...FLECHAS.flatMap((una) => flecha(una, luces)),
      ...hilosEntreIguales(luces, suyos),
    ],
  };
}

export const estadoDelPaso = ((recorrido, paso) =>
  suPaso(CASOS[suRecorrido(CASOS, recorrido)].pasos, paso).estado) satisfies EstadoDelPaso<Estado>;
