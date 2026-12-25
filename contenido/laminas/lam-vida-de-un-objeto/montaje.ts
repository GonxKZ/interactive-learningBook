/**
 * El tiempo va de izquierda a derecha. Los bytes son una regleta con un carril por miembro, que empieza al pedirlos y
 * acaba al liberarlos. La partícula es el bloque de cobre que lleva encima, y se queda corta por los dos lados.
 *
 * Detrás están las cuatro operaciones, del material de lo que tratan: de aluminio las del sitio y de cobre las del
 * objeto. Delante, lo que se puede hacer con el puntero en cada tramo, que es la tabla del capítulo.
 *
 * Los letreros de las operaciones son los que escribe `cuatro-fases`. La dirección es el final de la que da ese programa
 * con la aleatorización apagada, y la siguiente petición de 8 bytes vuelve a dar la misma.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { bandeja, caja, conCamara, flecha, letra, pasosDe, tarjeta } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Impreso, Material, Montaje, Solido } from '#dominio/montaje/montaje.ts';

export interface Estado {
  /** Por dónde va el tiempo: las cuatro operaciones son impares, y lo que dejan, el par que les sigue. */
  readonly van: number;
  /** Con una masa que el constructor no admite, o con un sitio en el que nacen tres, una detrás de otra. */
  readonly caso?: 'lanza' | 'tres';
  /** De las tres, cuántas han nacido y cuántas han muerto. */
  readonly nacidas?: number;
  readonly muertas?: number;
  readonly mira?: string;
}

const [PEDIDA, ANTES, CONSTRUIDA, VIVA, DESTRUIDA, DESPUES, LIBERADA] = [1, 2, 3, 4, 5, 6, 7] as const;
export const REPOSO: Estado = { van: LIBERADA };
export const estadoDelPaso = pasosDe<Estado>({
  'una-vida': [
    { van: PEDIDA, mira: 'new/pedir' },
    { van: ANTES, mira: 'sitio/antes' },
    { van: CONSTRUIDA, mira: 'new/construir' },
    { van: VIVA, mira: 'sitio/vida' },
    { van: DESTRUIDA, mira: 'delete/destruir' },
    { van: DESPUES, mira: 'sitio/despues' },
    { van: LIBERADA, mira: 'delete/liberar' },
  ],
  'constructor-que-lanza': [
    { caso: 'lanza', van: PEDIDA, mira: 'new/pedir' },
    { caso: 'lanza', van: CONSTRUIDA, mira: 'new/construir' },
    { caso: 'lanza', van: VIVA, mira: 'new/lanza' },
    { caso: 'lanza', van: LIBERADA, mira: 'puntero/liberado' },
  ],
  'un-pool': [
    { caso: 'tres', van: ANTES, mira: 'new/pedir' },
    { caso: 'tres', van: VIVA, nacidas: 1, mira: 'new/construir' },
    { caso: 'tres', van: VIVA, nacidas: 1, muertas: 1, mira: 'delete/destruir' },
    { caso: 'tres', van: VIVA, nacidas: 2, muertas: 1, mira: 'sitio/despues' },
    { caso: 'tres', van: LIBERADA, nacidas: 3, muertas: 3, mira: 'delete/liberar' },
  ],
}) satisfies EstadoDelPaso<Estado>;

const SUELO = 0.4;
const CUERPO = 1.25;
/** Lo que se ve de lo que todavía no ha pasado. */
const HUELLA = 0.08;
const BORDE = { margen: 0.35, grosor: SUELO } as const;

/* El tiempo ---------------------------------------------------------------------------------------- */

const [EMPIEZA, TRAMO] = [-15.6, 9.9] as const;
/** Dónde cae cada operación. */
const corte = (cual: number): number => EMPIEZA + cual * TRAMO;
/** De dónde a dónde va lo que hay entre una operación y la siguiente, sin tocarlas. */
const entre = (cual: number): readonly [desde: number, hasta: number] => [
  corte(cual) + 0.3,
  corte(cual + 1) - 0.3,
];
const enMedio = ([desde, hasta]: readonly [number, number]): number => (desde + hasta) / 2;
const anchoDe = ([desde, hasta]: readonly [number, number]): number => hasta - desde;

/** Los rótulos de cada fila, a la izquierda de donde empieza el tiempo. */
const ROTULO = { x: -20.15, ancho: 7.7 } as const;

/* Las cuatro operaciones --------------------------------------------------------------------------- */

const Z_DE_LAS_OPERACIONES = { nombre: -11.2, fila: -7.4 } as const;
const DETRAS: Mas = { aparte: [0, 2, 0], turno: 0.1 };

interface Operacion {
  readonly pieza: string;
  readonly dice: string;
  readonly debajo: string;
  readonly material: Material;
}
const PIDE: Operacion = { pieza: 'new/pedir', dice: 'pide', debajo: '8 bytes', material: 'aluminio' };
const CONSTRUYE: Operacion = { pieza: 'new/construir', dice: 'construye', debajo: '', material: 'cobre' };
const DESTRUYE: Operacion = {
  pieza: 'delete/destruir',
  dice: 'destruye',
  debajo: '~Particula',
  material: 'cobre',
};
const LIBERA: Operacion = {
  pieza: 'delete/liberar',
  dice: 'libera',
  debajo: '8 bytes',
  material: 'aluminio',
};
const OPERACIONES = [PIDE, CONSTRUYE, DESTRUYE, LIBERA];
const HONDO_DE_OPERACION = 3.7;

function lasOperaciones(estado: Estado): readonly Solido[] {
  const { van, caso, mira } = estado;
  return OPERACIONES.flatMap(({ pieza, dice, debajo, material }, i): readonly Solido[] => {
    const luz = mira === pieza ? 1 : 0;
    // Si el constructor lanza, `delete` no llega a ejecutarse.
    const hecha = van >= 2 * i + 1 && (caso !== 'lanza' || i < 2);
    const x = corte(i);
    const partida = pieza === 'new/construir';
    const letrero = partida && caso === 'lanza' && van >= CONSTRUIDA ? 'masa_ <= 0' : dice;
    const cuantos = caso === 'lanza' && material === 'aluminio' ? '4 bytes' : debajo;
    const alto = (hecha ? 0.8 : 0.3) + 0.4 * luz;
    if (!partida) {
      return [
        caja(
          `operacion-${pieza}`,
          pieza,
          [x, SUELO, Z_DE_LAS_OPERACIONES.fila],
          [TRAMO - 0.4, alto, HONDO_DE_OPERACION],
          material,
          {
            luz,
            impresos: [letra(dice, 1.42, [0, -0.85]), letra(cuantos, 1.35, [0, 0.9])],
            ...DETRAS,
          },
        ),
      ];
    }
    // La de construir puede acabar de dos maneras, y la segunda ocupa la mitad de su sitio.
    const lanza = caso === 'lanza' && van >= VIVA;
    const suLuz = mira === 'new/lanza' ? 1 : 0;
    return [
      caja(
        `operacion-${pieza}`,
        pieza,
        [x, SUELO, Z_DE_LAS_OPERACIONES.fila - 0.95],
        [TRAMO - 0.4, alto, 1.8],
        material,
        { luz, impresos: [letra(letrero, 1.42)], ...DETRAS },
      ),
      caja(
        'si-lanza',
        'new/lanza',
        [x, SUELO, Z_DE_LAS_OPERACIONES.fila + 0.95],
        [TRAMO - 0.4, (lanza ? 0.7 : 0.3) + 0.2 * suLuz, 1.8],
        lanza ? 'aluminio' : 'resina',
        { luz: suLuz, impresos: [letra(lanza ? 'libera' : 'si lanza', 1.35)], ...DETRAS },
      ),
    ];
  });
}

/** Las dos palabras que las juntan. En un pool no se escribe ninguna de las dos. */
function lasPalabras({ caso, mira }: Estado): readonly Solido[] {
  const palabra = (pieza: 'new' | 'delete', texto: string, primera: number): Solido =>
    caja(
      `palabra-${pieza}`,
      pieza,
      [corte(primera) + TRAMO / 2, SUELO, Z_DE_LAS_OPERACIONES.nombre],
      [2 * TRAMO - 0.4, caso === 'tres' ? HUELLA : 0.7, 2.2],
      'resina',
      { luz: mira === pieza ? 1 : 0, impresos: caso === 'tres' ? [] : [letra(texto, 1.45)], ...DETRAS },
    );
  return [
    palabra('new', caso === 'lanza' ? 'new Particula{0}' : 'new Particula(1, 2)', 0),
    palabra('delete', 'delete p', 2),
  ];
}

/* El sitio ----------------------------------------------------------------------------------------- */

const ENTRE_CARRILES = 2.5;
const CARRILES = [
  { id: 'x', nombre: 'int x_', z: -3.35 },
  { id: 'v', nombre: 'int v_', z: -3.35 + ENTRE_CARRILES },
] as const;
const HONDO_DE_CARRIL = 2.3;
/** La regleta: los bytes, sin nada encima. */
const REGLETA = 0.4;
const ENCIMA = SUELO + REGLETA;
const BLOQUE = 1;
/** Lo que se guarda en cada una de las tres del pool. La primera es la de siempre. */
const VALORES = [
  ['1', '2'],
  ['3', '4'],
  ['5', '6'],
] as const;

/** Un trozo de la regleta, con una casilla por carril. */
function trozo(
  id: string,
  pieza: string,
  tramo: readonly [number, number],
  {
    dice,
    alto,
    material,
    cuerpo,
    luz,
    mas = {},
  }: {
    readonly dice: readonly string[];
    readonly alto: number;
    readonly material: Material;
    readonly cuerpo: number;
    readonly luz: number;
    readonly mas?: Mas;
  },
): readonly Solido[] {
  return dice.map((texto, i) => {
    const { id: carril, z } = CARRILES[i] ?? CARRILES[0];
    return caja(
      `${id}-${carril}`,
      pieza,
      [enMedio(tramo), ENCIMA, z],
      [anchoDe(tramo), alto, HONDO_DE_CARRIL],
      material,
      { luz, tono: i === 0 ? 0 : -0.12, impresos: [letra(texto, cuerpo)], ...mas },
    );
  });
}

/** Las tres del pool, con lo que hay entre ellas, repartidas en el tramo en el que en las otras hay una sola. */
const [PRINCIPIO, FINAL] = entre(1);
const SEPARACION = 1.7;
const LARGA = (FINAL - PRINCIPIO - 2 * SEPARACION) / 3;
const nace = (cual: number): number => PRINCIPIO + cual * (LARGA + SEPARACION);
const muere = (cual: number): number => nace(cual) + LARGA;

/** Hasta dónde llega lo pedido. Si el constructor lanza, se devuelve ahí mismo. */
function finDelSitio({ van, caso, nacidas = 0, muertas = 0 }: Estado): number {
  if (caso === 'lanza') return corte(1) - 0.15;
  if (caso === 'tres' && van === VIVA) return muertas < nacidas ? muere(nacidas - 1) : nace(nacidas) - 0.4;
  return corte(van >= DESTRUIDA ? 3 : van >= CONSTRUIDA ? 2 : 1) - 0.15;
}

function elSitio(estado: Estado): readonly Solido[] {
  const { van, caso, mira, nacidas = 1, muertas = 0 } = estado;
  const suyos = caso === 'lanza' ? CARRILES.slice(0, 1) : CARRILES;
  const desde = corte(0) + 0.15;
  const hasta = finDelSitio(estado);
  const luzDe = (pieza: string): number => (mira === pieza ? 1 : 0);
  const vacio = { alto: 0.12, material: 'carton', cuerpo: 1.5 } as const;
  const deCobre = {
    alto: van >= VIVA ? BLOQUE + 0.25 * luzDe('sitio/vida') : 0.5,
    material: 'cobre',
    cuerpo: 1.8,
    luz: Math.max(luzDe('sitio/vida'), van === CONSTRUIDA ? 0.5 : 0),
    mas: { aparte: [0, 1.8, 0], turno: 0.4 },
  } as const;
  const vidas = ((): readonly Solido[] => {
    if (caso === 'lanza' || van < CONSTRUIDA) return [];
    if (caso !== 'tres') return trozo('vida-0', 'sitio/vida', entre(1), { ...deCobre, dice: VALORES[0] });
    return VALORES.flatMap((dice, i): readonly Solido[] => [
      ...(i < nacidas
        ? trozo(`vida-${String(i)}`, 'sitio/vida', [nace(i), muere(i)], { ...deCobre, dice, cuerpo: 1.6 })
        : []),
      // Lo que hay entre una y la siguiente es sitio sin nadie.
      ...(i < muertas && i < 2
        ? trozo(`hueco-${String(i)}`, 'sitio/despues', [muere(i) + 0.4, nace(i + 1) - 0.4], {
            ...vacio,
            dice: ['', ''],
            luz: luzDe('sitio/despues'),
          })
        : []),
    ]);
  })();
  return [
    caja(
      'regleta',
      'sitio',
      [(desde + hasta) / 2, SUELO, CARRILES[0].z + ((suyos.length - 1) * ENTRE_CARRILES) / 2],
      [hasta - desde, REGLETA, suyos.length * ENTRE_CARRILES - 0.1],
      'aluminio',
      { luz: Math.max(luzDe('sitio'), luzDe('new/pedir') * 0.6) },
    ),
    ...(van >= ANTES
      ? trozo('antes', 'sitio/antes', entre(0), {
          ...vacio,
          dice: suyos.map(() => '?'),
          luz: luzDe('sitio/antes'),
        })
      : []),
    ...vidas,
    ...(caso !== 'lanza' && van >= DESPUES
      ? trozo('despues', 'sitio/despues', entre(2), {
          ...vacio,
          dice: caso === 'tres' ? VALORES[2] : VALORES[0],
          luz: luzDe('sitio/despues'),
        })
      : []),
  ];
}

const rotulo = (
  id: string,
  pieza: string,
  texto: string,
  z: number,
  fondo: number,
  mas: Mas & { cuerpo?: number; material?: Material; letra?: Impreso['letra'] } = {},
): Solido => {
  const { cuerpo = CUERPO, material = 'papel', letra: cual = 'codigo', ...resto } = mas;
  return caja(id, pieza, [ROTULO.x, SUELO, z], [ROTULO.ancho, 0.25, fondo], material, {
    impresos: texto === '' ? [] : [letra(texto, cuerpo, [0, 0], { letra: cual })],
    ...resto,
  });
};

const rotulosDelSitio = ({ caso, mira }: Estado): readonly Solido[] =>
  CARRILES.map(({ id, nombre, z }, i) =>
    rotulo(
      `rotulo-${id}`,
      'sitio',
      caso === 'lanza' ? (i === 0 ? 'int masa_' : '') : nombre,
      z,
      HONDO_DE_CARRIL,
      { cuerpo: 1.32, luz: mira === 'sitio' ? 1 : 0 },
    ),
  );

/** El filo de cada operación, que separa lo de antes de lo de después. */
function losFilos({ van, caso, mira, nacidas = 0, muertas = 0 }: Estado): readonly Solido[] {
  const filo = (id: string, { pieza, material }: Operacion, x: number, enElBorde = false): Solido =>
    caja(id, pieza, [x, enElBorde ? SUELO : ENCIMA, -2.1], [0.24, enElBorde ? 1.2 : 0.8, 4.9], material, {
      luz: mira === pieza ? 1 : 0,
    });
  // Cada una de las tres se construye y se destruye. La primera y la última comparten los filos de siempre.
  const entreLasTres =
    caso === 'tres'
      ? [1, 2].flatMap((cual) => [
          ...(muertas >= cual ? [filo(`muere-${String(cual)}`, DESTRUYE, muere(cual - 1) + 0.2)] : []),
          ...(nacidas > cual ? [filo(`nace-${String(cual)}`, CONSTRUYE, nace(cual) - 0.2)] : []),
        ])
      : [];
  return [
    ...OPERACIONES.flatMap((una, i): readonly Solido[] => {
      const { pieza, material } = una;
      const hecha = van >= 2 * i + 1 && (caso !== 'lanza' || i < 2);
      if (!hecha) return [];
      return [
        filo(`filo-${pieza}`, una, corte(i), i === 0 || i === 3 || (caso === 'lanza' && i === 1)),
        caja(`raya-${pieza}`, pieza, [corte(i), SUELO, Z_DE_LA_TABLA.medio], [0.24, 0.1, 8.3], material, {
          luz: mira === pieza ? 1 : 0,
        }),
      ];
    }),
    ...entreLasTres,
    // Pegado al de construir va el que libera, y ahí se acaba el sitio.
    ...(caso === 'lanza' && van >= VIVA
      ? [filo('filo-lanza', { ...LIBERA, pieza: 'new/lanza' }, corte(1) + 0.32, true)]
      : []),
  ];
}

/* El puntero --------------------------------------------------------------------------------------- */

const FILAS = [
  { id: 'direccion', rotulo: 'dirección' },
  { id: 'construir', rotulo: 'construir' },
  { id: 'preguntar', rotulo: 'p->x()' },
  { id: 'borrar', rotulo: 'delete p' },
] as const;
const ENTRE_FILAS = 2.1;
const PRIMERA_FILA = 2.2;
const Z_DE_LA_TABLA = { medio: PRIMERA_FILA + 1.5 * ENTRE_FILAS } as const;
const zDeFila = (cual: number): number => PRIMERA_FILA + cual * ENTRE_FILAS;

type Tramo = 'antes' | 'vida' | 'despues' | 'liberado';
const PIEZA: Readonly<Record<Tramo, string>> = {
  antes: 'puntero/vacio',
  vida: 'puntero/vivo',
  despues: 'puntero/vacio',
  liberado: 'puntero/liberado',
};
/** Lo que se puede hacer con la dirección: construir ahí, llamar a una función suya y dársela a `delete`. */
const PUEDE: Readonly<Record<Tramo, readonly [string, string, string]>> = {
  antes: ['sí', '', ''],
  vida: ['sí', 'da 1', 'sí'],
  despues: ['sí', '', ''],
  liberado: ['', '', ''],
};

/** Los tramos que ya han llegado y dónde cae cada uno. */
function tramosDe({ van, caso }: Estado): readonly (readonly [Tramo, number])[] {
  if (caso === 'lanza')
    return [
      ...(van >= CONSTRUIDA ? [['antes', 0] as const] : []),
      ...(van >= LIBERADA ? [['liberado', 1] as const] : []),
    ];
  const todos = [
    ['antes', ANTES],
    ['vida', VIVA],
    ['despues', DESPUES],
    ['liberado', LIBERADA],
  ] as const;
  return todos.flatMap(([tramo, llega], i) => (van >= llega ? [[tramo, i] as const] : []));
}

/** El último llega hasta el borde, que es donde acaba el dibujo. */
const FIN = 24;
const huecoDe = (cual: number): readonly [number, number] =>
  cual === 3 ? [corte(3) + 0.3, FIN] : entre(cual);

function elPuntero(estado: Estado): readonly Solido[] {
  const { caso, mira } = estado;
  return tramosDe(estado).flatMap(([tramo, cual]): readonly Solido[] => {
    const pieza = PIEZA[tramo];
    const luz = mira === pieza ? 1 : 0;
    // Si el constructor lanza, la dirección no llega a la variable.
    const nadie = caso === 'lanza' && tramo === 'liberado';
    const [desde, hasta] = huecoDe(cual);
    const sitio = [desde + (nadie ? 0.25 : 0), hasta] as const;
    const [x, ancho] = [enMedio(sitio), anchoDe(sitio)];
    const hilo = sitio[0] + 1.4;
    const alto = tramo === 'vida' ? ENCIMA + BLOQUE : tramo === 'liberado' ? SUELO + 0.15 : ENCIMA + 0.12;
    return [
      caja(`direccion-${tramo}`, pieza, [x, SUELO, zDeFila(0)], [ancho, 0.3, 1.9], 'papel', {
        luz,
        impresos: [letra(nadie ? 'nadie lo tiene' : '…c030', nadie ? 1.1 : CUERPO)],
      }),
      ...PUEDE[tramo].map((dice, i) => {
        // A lo que se ha construido en un sitio ajeno no se le pone un `delete`.
        const puede = caso === 'tres' && i === 2 ? '' : caso === 'tres' && dice === 'da 1' ? 'sí' : dice;
        return caja(
          `puede-${tramo}-${String(i)}`,
          pieza,
          [x, SUELO, zDeFila(i + 1)],
          [ancho, puede === '' ? HUELLA : 0.55, 1.9],
          puede === '' ? 'carton' : 'oro',
          {
            luz,
            tono: puede === '' ? -0.15 : 0,
            impresos: [letra(puede === '' ? 'no' : puede, CUERPO, [0, 0], { letra: 'interfaz' })],
          },
        );
      }),
      ...(tramo === 'liberado'
        ? [
            tarjeta(
              'de-otro',
              pieza,
              [x, SUELO, -2.1],
              {
                renglones: ['puede ser', 'de otro'],
                cuerpo: 1.32,
                ancho,
                fondo: 4.8,
                grosor: 0.15,
                material: 'carton',
                letra: 'interfaz',
              },
              { luz },
            ),
          ]
        : []),
      ...(nadie
        ? []
        : flecha(
            `apunta-${tramo}`,
            pieza,
            [hilo, SUELO + 0.3, zDeFila(0) - 0.5],
            [hilo, alto, caso === 'lanza' ? CARRILES[0].z + 1 : 0.1],
            { arco: 0.6, radio: 0.11 },
            { luz: Math.max(luz, 0.3) },
          )),
    ];
  });
}

const rotulosDelPuntero = ({ mira }: Estado): readonly Solido[] =>
  FILAS.map(({ id, rotulo: texto }, i) =>
    rotulo(`fila-${id}`, 'puntero', texto, zDeFila(i), 1.9, { luz: mira === 'puntero' ? 1 : 0 }),
  );

/* Todo junto --------------------------------------------------------------------------------------- */

const partes = (estado: Estado) => ({
  operaciones: lasOperaciones(estado),
  palabras: lasPalabras(estado),
  sitio: elSitio(estado),
  rotulosDelSitio: rotulosDelSitio(estado),
  filos: losFilos(estado),
  puntero: elPuntero(estado),
  rotulosDelPuntero: rotulosDelPuntero(estado),
});

/** Los suelos se miden en reposo, y así no cambian en ningún paso. */
const enReposo = partes(REPOSO);
const deLa = (palabra: 'new' | 'delete'): readonly Solido[] =>
  [...enReposo.operaciones, ...enReposo.palabras].filter(({ pieza = '' }) => pieza.startsWith(palabra));
const enElSuelo = (solidos: readonly Solido[]): readonly Solido[] =>
  solidos.filter(({ forma }) => forma === 'caja');
const SUELOS = [
  bandeja('suelo-de-new', 'new', deLa('new'), { ...BORDE, margen: 0.15 }),
  bandeja('suelo-de-delete', 'delete', deLa('delete'), { ...BORDE, margen: 0.15 }),
  caja('suelo-del-sitio', 'sitio', [0, 0, -2.1], [48.7, SUELO, 5.4], 'carton'),
  caja('suelo-del-puntero', 'puntero', [0, 0, Z_DE_LA_TABLA.medio], [48.7, SUELO, 8.7], 'carton'),
];

const todo = (estado: Estado): readonly Solido[] => [...SUELOS, ...Object.values(partes(estado)).flat()];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { metros, pose } = conCamara(enElSuelo(todo(REPOSO)), { grados: -8, altura: 54 });

export const montaje = (estado: Estado): Montaje => ({ metros, pose, solidos: todo(estado) });
