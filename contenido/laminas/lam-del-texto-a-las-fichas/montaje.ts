/**
 * La línea `    si p.y < 0.0 y p.vy < 0.0 {` pasa por una máquina de clasificar. Al fondo están los 57 estados del
 * autómata, y delante de ellos corre un carril con la cabeza que lee y la marca del último sitio bueno. En medio, los
 * 31 caracteres. Delante hay un surco por clase, en el orden de las reglas, y cada ficha cae en el suyo justo debajo de
 * sus letras. Las dos `y` acaban en el mismo surco, y por el camino han encendido el mismo estado.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { bandeja, caja, conCamara, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

const LINEA = '    si p.y < 0.0 y p.vy < 0.0 {';
const SURCOS = ['reservada', 'nombre', 'real', 'símbolo'] as const;
type Surco = (typeof SURCOS)[number];

/** Las trece fichas, con el carácter en el que empiezan. Es lo que saca `ejemplos/gramaticas/de-l` de esta línea. */
const FICHAS: readonly (readonly [desde: number, texto: string, clase: Surco, pieza?: string])[] = [
  [4, 'si', 'reservada', 'reservada-si'],
  [7, 'p', 'nombre'],
  [8, '.', 'símbolo', 'punto'],
  [9, 'y', 'nombre', 'campo-y'],
  [11, '<', 'símbolo'],
  [13, '0.0', 'real', 'real'],
  [17, 'y', 'nombre', 'operador-y'],
  [19, 'p', 'nombre'],
  [20, '.', 'símbolo'],
  [21, 'vy', 'nombre'],
  [24, '<', 'símbolo'],
  [26, '0.0', 'real'],
  [30, '{', 'símbolo'],
];
/** Los estados en los que lo leído todavía no es ninguna ficha. En los otros 47, sí. */
const NO_VALEN = new Set([0, 2, 3, 23, 24, 25, 26, 27, 45, 49]);
const ESTADOS = 57;

export interface Estado {
  /** Cuántos caracteres se han cortado ya. */
  readonly cortados: number;
  /** El carácter que tiene delante la cabeza. */
  readonly cabeza: number;
  /** Los estados por los que ha pasado con el trozo de ahora, con el número que llevan en el ejemplo. */
  readonly camino: readonly number[];
  /** Detrás de cuántos caracteres ha habido una ficha que valía. La última marca es la buena. */
  readonly marcas: readonly number[];
  readonly habla?: string;
  /** `si` también encaja como nombre, y pierde el empate. */
  readonly empate?: boolean;
  /** Lo que mirará la gramática: qué hay delante de cada `y`. */
  readonly delante?: boolean;
}

const ENTERA: Estado = { cortados: 31, cabeza: 30, camino: [], marcas: [31], delante: true };
export const REPOSO: Estado = ENTERA;
const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'cortar-la-linea': [
    { cortados: 4, cabeza: 4, camino: [0, 1], marcas: [4] },
    { cortados: 4, cabeza: 6, camino: [0, 20, 37], marcas: [6] },
    { cortados: 6, cabeza: 6, camino: [0, 20, 37], marcas: [6], habla: 'reservada-si', empate: true },
    { cortados: 10, cabeza: 10, camino: [0, 12], marcas: [10], habla: 'campo-y' },
    { cortados: 16, cabeza: 16, camino: [0, 9, 24, 39], marcas: [14, 16], habla: 'real' },
    { cortados: 18, cabeza: 18, camino: [0, 12], marcas: [18], habla: 'operador-y' },
    ENTERA,
  ],
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

const SUELO = 0.4;
/** Un carácter ocupa lo mismo en la línea y en su ficha, y así cada ficha queda debajo de sus letras. */
const PASO = 1.6;
/** Con menos, en un teléfono no se leería la línea entera. */
const CUERPO = 2.63;
const columna = (n: number): number => (n - (LINEA.length - 1) / 2) * PASO;
const ANCHO = LINEA.length * PASO;

function linea({ cortados, cabeza }: Estado): readonly Solido[] {
  const tejas = Array.from(LINEA, (signo, i): Solido => {
    const hueco = signo === ' ';
    const leido = i < cortados;
    // Lo cortado se hunde, y los espacios del todo: no dan ninguna ficha.
    const alto = leido ? (hueco ? 0.12 : 0.55) : 1.1;
    return caja(
      `letra-${String(i)}`,
      hueco ? 'huecos' : 'texto',
      [columna(i), SUELO, 0],
      [PASO - 0.1, alto, 2.7],
      hueco && leido ? 'carton' : 'papel',
      {
        tono: hueco && leido ? -0.35 : 0,
        luz: i === cabeza && !leido ? 1 : 0,
        impresos: hueco ? [] : [letra(signo, CUERPO)],
      },
    );
  });
  return [bandeja('bandeja-de-la-linea', 'texto', tejas, { margen: 0.35, grosor: SUELO }), ...tejas];
}

const COLUMNAS = 15;
/**
 * Los estados por los que pasa esta línea van cerca de las letras que llevan a ellos, y los últimos, en la fila de
 * delante, que es la que se ve en todos los pasos. Los demás llenan lo que queda, por su número: el sitio en el tablero
 * no quiere decir nada.
 */
const ELEGIDOS = new Map([
  [0, 3 * COLUMNAS + 3],
  [1, 2 * COLUMNAS + 2],
  [20, 2 * COLUMNAS + 3],
  [37, 3 * COLUMNAS + 2],
  [12, 3 * COLUMNAS + 4],
  [9, 2 * COLUMNAS + 4],
  [24, 2 * COLUMNAS + 6],
  [39, 3 * COLUMNAS + 5],
  [5, 3 * COLUMNAS + 13],
]);
const LIBRES = Array.from({ length: 4 * COLUMNAS }, (_, i) => i).filter(
  (i) => ![...ELEGIDOS.values()].includes(i),
);
const SITIOS = Array.from({ length: ESTADOS }, (_, estado) => estado).map(
  (estado, _, todos) =>
    ELEGIDOS.get(estado) ?? LIBRES[todos.filter((otro) => otro < estado && !ELEGIDOS.has(otro)).length] ?? 0,
);
const clavija = (estado: number): V3 => {
  const sitio = SITIOS[estado] ?? 0;
  return [
    ((sitio % COLUMNAS) - (COLUMNAS - 1) / 2) * 3.35,
    SUELO,
    -11.4 + Math.floor(sitio / COLUMNAS) * 2.55,
  ];
};

function automata({ camino, cabeza, marcas }: Estado): readonly Solido[] {
  const sube = { aparte: [0, 1.5, -2], turno: 0 } as const;
  const altoDe = (estado: number): number => (NO_VALEN.has(estado) ? 0.45 : 0.9);
  const clavijas = Array.from({ length: ESTADOS }, (_, estado): Solido => {
    const lugar = camino.indexOf(estado);
    return caja(
      `estado-${String(estado)}`,
      'automata',
      clavija(estado),
      [3.1, altoDe(estado), 2.15],
      lugar === -1 ? 'carton' : 'papel',
      {
        ...sube,
        luz: lugar === -1 ? 0 : lugar === camino.length - 1 ? 1 : 0.4,
        impresos: lugar === -1 ? [] : [letra(String(estado), 2.1)],
      },
    );
  });
  const enLaTapa = (estado: number, corre: number): V3 => {
    const [x, y, z] = clavija(estado);
    return [x + corre, y + altoDe(estado), z - 0.9];
  };
  const saltos = camino.slice(1).flatMap((estado, i) => {
    const antes = camino[i] ?? 0;
    const lado = Math.sign(clavija(estado)[0] - clavija(antes)[0]);
    return flecha(
      `salto-${String(i)}`,
      'automata',
      // En la misma columna va por la derecha, y no pasa por encima de ningún número.
      enLaTapa(antes, lado === 0 ? 1.3 : lado * 1.2),
      enLaTapa(estado, lado === 0 ? 1.3 : -lado * 1.2),
      { arco: 1.6 },
      sube,
    );
  });
  const carril = caja('carril', 'automata', [0, 0, -2.35], [ANCHO + 0.7, 0.7, 0.5], 'carton', {
    ...sube,
    tono: -0.3,
  });
  const cabezal = caja('cabezal', 'automata', [columna(cabeza), 0.7, -2.35], [1, 0.7, 0.9], 'papel', {
    ...sube,
    luz: camino.length > 0 ? 0.8 : 0,
  });
  return [
    bandeja('tablero', 'automata', clavijas, { margen: 0.35, grosor: SUELO }, sube),
    ...clavijas,
    ...saltos,
    carril,
    cabezal,
    ...marcas.map((detras, i) => {
      const buena = i === marcas.length - 1;
      return caja(
        `marca-${String(i)}`,
        'ultimo-bueno',
        [columna(detras) - PASO / 2, 0.7, -0.5],
        [0.2, buena ? 1.4 : 1.1, 4.2],
        'papel',
        { tono: -0.3, luz: buena && camino.length > 0 ? 1 : 0, aparte: [0, 2.5, 0], turno: 0.3 },
      );
    }),
  ];
}

const enZ = (clase: Surco): number => 4 + SURCOS.indexOf(clase) * 3.1;
/** Los surcos asoman por la izquierda para llevar su nombre, y así ninguna ficha le cae encima. */
const ASOMA = 5;
/** Lo que ocupa cada nombre, en cuerpos. Con esto empiezan todos en el mismo sitio. */
const ROTULOS: Readonly<Record<Surco, number>> = { reservada: 3.57, nombre: 2.75, real: 1.35, símbolo: 2.86 };

function surcos({ cortados, habla, empate = false, delante = false }: Estado): readonly Solido[] {
  const cae = { aparte: [0, 1.7, 1.3], turno: 0.6 } as const;
  const mide = (texto: string): number => texto.length * PASO - 0.2;
  const sitio = (desde: number, texto: string, clase: Surco): V3 => [
    columna(desde + (texto.length - 1) / 2),
    SUELO,
    enZ(clase),
  ];
  const suelos = SURCOS.map((clase) =>
    caja(
      `surco-${clase}`,
      'fichas',
      [-ASOMA / 2, 0, enZ(clase)],
      [ANCHO + 0.7 + ASOMA, SUELO, 2.9],
      'carton',
      {
        impresos: [
          letra(clase, CUERPO, [(ROTULOS[clase] * CUERPO - ANCHO - ASOMA) / 2 + 1.25, 0], {
            letra: 'interfaz',
          }),
        ],
      },
    ),
  );
  const fichas = FICHAS.filter(([desde, texto]) => desde + texto.length <= cortados).flatMap(
    ([desde, texto, clase, pieza = 'fichas']): readonly Solido[] => {
      const en = sitio(desde, texto, clase);
      const luz = habla === undefined ? (delante && pieza.endsWith('-y') ? 1 : 0) : habla === pieza ? 1 : 0;
      return [
        caja(`ficha-${String(desde)}`, pieza, en, [mide(texto), 0.8, 2.3], 'papel', {
          ...cae,
          luz,
          impresos: [letra(texto, CUERPO)],
        }),
        ...flecha(
          `caida-${String(desde)}`,
          pieza,
          [en[0], SUELO + 0.5, 1.2],
          [en[0], SUELO + 0.8, en[2] - 1.1],
          { arco: 0.6, tendida: habla === pieza },
          cae,
        ),
      ];
    },
  );
  const ladoDe = (cual: string): V3 => {
    const suya = FICHAS.find(([, , , pieza]) => pieza === cual);
    if (suya === undefined) return [0, 0, 0];
    const [desde, texto, clase] = suya;
    return sitio(desde, texto, clase);
  };
  /** De lo que hay delante de cada `y` a la `y`: un punto la hace campo, y una expresión, operador. */
  const mira = (de: string, a: string): readonly Solido[] => {
    const [x, y, z] = ladoDe(de);
    const [hastaX, hastaY, hastaZ] = ladoDe(a);
    return flecha(
      `mira-${a}`,
      a,
      [x, y + 0.8, z - 0.9],
      [hastaX, hastaY + 0.5, hastaZ + 1.3],
      { arco: 0.8, tendida: delante },
      cae,
    );
  };
  return [
    ...suelos,
    ...fichas,
    ...(empate
      ? [
          // Lo que habría salido con la otra regla, sin levantar.
          caja('empate', 'reservada-si', sitio(4, 'si', 'nombre'), [mide('si'), 0.1, 2.3], 'carton', {
            tono: -0.25,
            impresos: [letra('si', CUERPO)],
          }),
        ]
      : []),
    ...mira('punto', 'campo-y'),
    ...mira('real', 'operador-y'),
  ];
}

const todos = (estado: Estado): readonly Solido[] => [
  ...automata(estado),
  ...linea(estado),
  ...surcos(estado),
];
/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { pose: POSE } = conCamara(todos(REPOSO), { grados: -10, altura: 50 });
export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose: POSE, solidos: todos(estado) });
