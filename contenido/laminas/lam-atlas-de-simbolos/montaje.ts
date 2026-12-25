/**
 * La caja de un tipógrafo. Cada símbolo tiene su cajón, y en cada hueco hay un tipo con uno de sus oficios, escrito como se
 * ve en un programa. Delante está el componedor, que es donde se junta una línea: el tipo del que se habla sale de su hueco
 * y ocupa su sitio en ella.
 *
 * El segundo recorrido va por años. Los oficios que todavía no se habían inventado son huecos vacíos, y la caja se llena.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido } from '#dominio/montaje/montaje.ts';

/** Un trozo de la línea, y el oficio que hace en ella. Lo que no es de ningún símbolo va sin pieza. */
interface Trozo {
  readonly texto: string;
  readonly pieza?: string;
}

export interface Estado {
  readonly linea: readonly Trozo[];
  /** El oficio del que se habla. */
  readonly oficio: string | null;
  /** Hasta qué edición se ha llenado la caja. */
  readonly hasta: number;
}

/** Las ediciones, por el año que las nombra. Lo de C ya estaba cuando empezó C++. */
const C = 0;
const ULTIMA = 2026;

const LINEA_EN_REPOSO: readonly Trozo[] = [
  { texto: 'auto sumar = ' },
  { texto: '[&]', pieza: 'ampersand/captura' },
  { texto: '(int m)', pieza: 'parentesis/declarar' },
  { texto: ' { n += m; }', pieza: 'llaves/funcion' },
  { texto: ';' },
];

export const REPOSO: Estado = { linea: LINEA_EN_REPOSO, oficio: null, hasta: ULTIMA };

/** Una línea con un oficio dentro. Todo es de él: es su ejemplo. */
const alHablarDe = (
  oficio: string,
  [antes, simbolo, despues]: readonly [string, string, string],
  hasta: number = ULTIMA,
): Estado => ({
  linea: [antes, simbolo, despues].map((texto) => ({ texto, pieza: oficio })),
  oficio,
  hasta,
});

export const estadoDelPaso = pasosDe<Estado>({
  'declarar-o-usar': [
    alHablarDe('asterisco/puntero', ['int', '*', ' p = &n;']),
    alHablarDe('asterisco/indireccion', ['', '*', 'p = 5;']),
    alHablarDe('ampersand/referencia', ['int', '&', ' r = n;']),
    alHablarDe('ampersand/direccion', ['p = ', '&', 'n;']),
    alHablarDe('corchetes/array', ['int notas', '[3]', ';']),
    alHablarDe('corchetes/indice', ['notas', '[1]', '']),
    alHablarDe('parentesis/declarar', ['int triple', '(int n)', ';']),
    alHablarDe('parentesis/llamar', ['triple', '(a)', '']),
  ],
  'lo-que-llego-despues': [
    alHablarDe('corchetes/lambda', ['auto sumar = ', '[]', '(int a, int b) { … };'], 2011),
    alHablarDe('corchetes/ligadura', ['auto ', '[clave, valor]', ' = par;'], 2017),
    alHablarDe('flecha/requisito', ['{ t.size() } ', '->', ' std::integral;'], 2020),
    alHablarDe('corchetes/varios-indices', ['tablero', '[1, 2]', ' = 7;'], 2023),
    alHablarDe('puntos/indexar', ['Ts', '...[0]', ''], 2026),
  ],
}) satisfies EstadoDelPaso<Estado>;

type Oficio = readonly [id: string, texto: string, desde: number];
interface Cajon {
  readonly id: string;
  readonly simbolo: string;
  readonly filas: readonly (readonly Oficio[])[];
}

const CAJONES: readonly Cajon[] = [
  {
    id: 'asterisco',
    simbolo: '*',
    filas: [
      [
        ['puntero', 'int* p', C],
        ['indireccion', '*p = 5', C],
        ['producto', 'a * b', C],
        ['sobrecargado', 'operator*', 1998],
        ['this', '*this', 1998],
      ],
    ],
  },
  {
    id: 'ampersand',
    simbolo: '&',
    filas: [
      [
        ['referencia', 'int& r', 1998],
        ['direccion', '&n', C],
        ['bits', 'a & b', C],
        ['logico', 'a && b', C],
        ['rvalue', 'int&&', 2011],
        ['reenvio', 'T&&', 2011],
        ['calificador', 'f() &', 2011],
        ['captura', '[&]', 2011],
      ],
    ],
  },
  {
    id: 'angulos',
    simbolo: '< >',
    filas: [
      [
        ['comparar', 'a < b', C],
        ['desplazar', 'a >> 2', C],
        ['argumentos', 'Par<int>', 1998],
        ['parametros', '<class T>', 1998],
        ['con-template', '.template', 1998],
      ],
    ],
  },
  {
    id: 'corchetes',
    simbolo: '[ ]',
    filas: [
      [
        ['array', 'int v[3]', C],
        ['indice', 'v[1]', C],
        ['varios-indices', 't[1, 2]', 2023],
        ['lambda', '[](int a)', 2011],
      ],
      [
        ['atributo', '[[noreturn]]', 2011],
        ['ligadura', 'auto [a, b]', 2017],
        ['new', 'new int[4]', 1998],
      ],
    ],
  },
  {
    id: 'parentesis',
    simbolo: '( )',
    filas: [
      [
        ['llamar', 'f(a)', C],
        ['agrupar', '(a + 1)', C],
        ['declarar', 'int f(int)', C],
        ['inicializar', 'int a(2)', 1998],
      ],
      [
        ['molde', '(int)3.9', C],
        ['decltype', 'decltype((a))', 2011],
        ['requires', 'requires(T a)', 2020],
      ],
    ],
  },
  {
    id: 'llaves',
    simbolo: '{ }',
    filas: [
      [
        ['bloque', '{ … }', C],
        ['inicializar', 'v{1}', 2011],
        ['clase', 'struct {}', C],
        ['funcion', 'f() {}', C],
        ['espacio', 'namespace {}', 1998],
        ['requisitos', 'requires {}', 2020],
      ],
    ],
  },
  {
    id: 'dos-puntos',
    simbolo: '::',
    filas: [
      [
        ['calificar', 'std::string', 1998],
        ['global', '::turno', 1998],
        ['herencia', 'Peon : Pieza', 1998],
        ['miembros', ': fila{f}', 1998],
      ],
      [
        ['bits', 'movido : 1', C],
        ['etiqueta', 'case 1:', C],
        ['acceso', 'public:', 1998],
        ['recorrer', 'for (int x : v)', 2011],
        ['condicional', 'c ? a : b', C],
      ],
    ],
  },
  {
    id: 'flecha',
    simbolo: '->',
    filas: [
      [
        ['miembro', 'p->x', C],
        ['sobrecargada', 'operator->', 1998],
        ['retorno', '-> double', 2011],
        ['guia', '-> Par<T>', 2017],
        ['requisito', '{e} -> C', 2020],
      ],
    ],
  },
  {
    id: 'puntos',
    simbolo: '...',
    filas: [
      [
        ['como-en-c', '(int, ...)', C],
        ['catch', 'catch(...)', 1998],
        ['paquete', '...Ts', 2011],
        ['expandir', 'xs...', 2011],
        ['plegar', '(x + ...)', 2017],
        ['indexar', 'Ts...[0]', 2026],
      ],
    ],
  },
];

const ANCHO = 42;
const DEL_SIMBOLO = 4;
const HUECO = 0.12;
const FONDO = 1.9;
const TIPO = 0.6;
/** Lo que mide de ancho una letra, en veces su cuerpo. */
const POR_LETRA = 0.62;
/** El aire a los lados de la letra de cada tipo, entre los dos. */
const AIRE = 0.55;
const LO_MAS_GRANDE = 1.6;

const largoDe = (texto: string): number => Array.from(texto).length;

interface Tipo {
  readonly x: number;
  readonly ancho: number;
}

/** En cada fila, la letra más grande con la que cabe todo. Lo que sobra se reparte. */
function repartir(fila: readonly Oficio[]): { readonly cuerpo: number; readonly tipos: readonly Tipo[] } {
  const sitio = ANCHO - DEL_SIMBOLO - fila.length * HUECO;
  const letras = fila.reduce((suma, [, texto]) => suma + largoDe(texto), 0);
  const cuerpo = Math.min(LO_MAS_GRANDE, (sitio - fila.length * AIRE) / (letras * POR_LETRA));
  const justos = fila.map(([, texto]) => largoDe(texto) * POR_LETRA * cuerpo + AIRE);
  const sobra = (sitio - justos.reduce((suma, uno) => suma + uno, 0)) / fila.length;
  const anchos = justos.map((uno) => uno + sobra);
  const tipos = anchos.map((ancho, k): Tipo => {
    const antes = anchos.slice(0, k).reduce((suma, uno) => suma + uno + HUECO, 0);
    return { x: -ANCHO / 2 + DEL_SIMBOLO + antes + ancho / 2, ancho };
  });
  return { cuerpo, tipos };
}

/** A lo ancho, el centro del tipo del que se habla. */
const dondeCae = (oficio: string | null): number =>
  CAJONES.flatMap(({ id, filas }) =>
    filas.flatMap((fila) => {
      const cual = fila.findIndex(([suyo]) => `${id}/${suyo}` === oficio);
      return repartir(fila).tipos[cual]?.x ?? [];
    }),
  )[0] ?? 0;

const FILAS = CAJONES.reduce((suma, { filas }) => suma + filas.length, 0);
const PASO = FONDO + HUECO;
/** La fila de más atrás. El componedor queda delante de la última. */
const PRIMERA = -((FILAS - 1) * PASO) / 2 - 1.4;
const COMPONEDOR = { z: PRIMERA + FILAS * PASO + 1.1, fondo: 2.7, cuerpo: 1.35 } as const;

function cajon({ id, simbolo, filas }: Cajon, primera: number, { oficio, hasta }: Estado): readonly Solido[] {
  const zDe = (fila: number): number => PRIMERA + (primera + fila) * PASO;
  const centro = (zDe(0) + zDe(filas.length - 1)) / 2;
  const fondo = filas.length * PASO - HUECO;
  const suyo = oficio?.startsWith(`${id}/`) === true;
  const mas: Mas = { aparte: [0, 0.4, (centro - COMPONEDOR.z) / 9], turno: 0.3 };
  return [
    caja(
      `${id}/simbolo`,
      id,
      [(DEL_SIMBOLO - ANCHO) / 2 - HUECO / 2, 0, centro],
      [DEL_SIMBOLO - HUECO, 0.9, fondo],
      'carton',
      {
        tono: -0.1,
        luz: suyo ? 0.45 : 0,
        impresos: [letra(simbolo, simbolo.length > 1 ? 1.6 : 2)],
        ...mas,
      },
    ),
    caja(`${id}/cajon`, id, [DEL_SIMBOLO / 2, 0, centro], [ANCHO - DEL_SIMBOLO, 0.2, fondo], 'carton', {
      tono: -0.55,
      ...mas,
    }),
    ...filas.flatMap((fila, i): readonly Solido[] => {
      const { cuerpo, tipos } = repartir(fila);
      return fila.flatMap(([cual, texto, desde], k): readonly Solido[] => {
        if (desde > hasta) return [];
        const { x, ancho } = tipos[k] ?? { x: 0, ancho: 0 };
        const pieza = `${id}/${cual}`;
        const sale = oficio === pieza;
        return [
          caja(pieza, pieza, [x, sale ? 0.55 : 0.2, zDe(i)], [ancho, TIPO, FONDO], 'papel', {
            luz: sale ? 0.9 : 0,
            tono: (k + i) % 2 === 0 ? 0 : -0.1,
            impresos: [letra(texto, cuerpo)],
            ...mas,
            turno: 0.5,
          }),
        ];
      });
    }),
  ];
}

/** Los trozos de la línea, uno detrás de otro y debajo del tipo que ha salido. El símbolo del que se habla sobresale. */
function componedor({ linea, oficio }: Estado): readonly Solido[] {
  const { z, fondo, cuerpo } = COMPONEDOR;
  const mas: Mas = { aparte: [0, 0.2, 1.4], turno: 0.7 };
  const trozos = linea.filter(({ texto }) => texto !== '');
  const anchos = trozos.map(({ texto }) => largoDe(texto) * POR_LETRA * cuerpo + 0.25);
  const total = anchos.reduce((suma, uno) => suma + uno + 0.05, 0);
  const corre = Math.max(0, (ANCHO - total) / 2 - 0.6);
  const empieza = Math.min(corre, Math.max(-corre, dondeCae(oficio))) - total / 2;
  return [
    caja('componedor', null, [0, 0, z], [ANCHO, 0.35, fondo], 'estaño', { tono: -0.2, ...mas }),
    caja('componedor/canto', null, [0, 0.35, z - fondo / 2 + 0.15], [ANCHO, 0.6, 0.3], 'estaño', mas),
    ...trozos.map(({ texto, pieza }, i): Solido => {
      const antes = anchos.slice(0, i).reduce((suma, uno) => suma + uno + 0.05, 0);
      const ancho = anchos[i] ?? 0;
      const esElSimbolo = oficio !== null && linea[1]?.texto === texto;
      return caja(
        `componedor/${String(i)}`,
        pieza ?? null,
        [empieza + antes + ancho / 2, 0.35, z + 0.2],
        [ancho, esElSimbolo ? 0.9 : 0.5, 1.95],
        esElSimbolo ? 'oro' : 'papel',
        { luz: esElSimbolo ? 0.9 : 0, impresos: [letra(texto.trim(), cuerpo)], ...mas },
      );
    }),
  ];
}

const filasAntesDe = (cual: number): number =>
  CAJONES.slice(0, cual).reduce((suma, { filas }) => suma + filas.length, 0);

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...CAJONES.flatMap((uno, i) => cajon(uno, filasAntesDe(i), estado)),
  ...componedor(estado),
];

const { metros, pose } = conCamara(solidosDe(REPOSO), { grados: -6, altura: 48 });

export const montaje = (estado: Estado): Montaje => ({ metros, pose, solidos: solidosDe(estado) });
