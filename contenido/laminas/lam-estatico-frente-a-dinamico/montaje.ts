/**
 * Las mismas cuatro figuras, guardadas de tres maneras y con los bytes a escala: ocho miden siempre lo mismo. A la
 * izquierda, quien las suma. Con `virtual` hay que ir a buscar cada una; con `variant` van en la propia lista, en huecos
 * iguales; con la plantilla hay una lista de cada clase, y no hace falta apuntar qué es ninguna.
 *
 * Los tamaños son los de las clases de `medir`: 8, 16 y 16 bytes de datos, 8 del puntero oculto y 8 del número de
 * `variant`, con su relleno.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe, tarjeta } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

type Mira =
  | 'dinamico/lista'
  | 'dinamico/objeto'
  | 'dinamico/funcion'
  | 'variante/hueco'
  | 'variante/funcion'
  | 'estatico/listas'
  | 'estatico/funciones'
  | 'nueva';

export interface Estado {
  /** Lo que se lee para sumar el primer círculo, o lo que se ha escrito para la figura nueva. */
  readonly mira: Mira | null;
  /** Lo que ya se ha hecho por el trapecio: clase, rama, huecos mayores, lista y función. */
  readonly nueva: 0 | 1 | 2 | 3 | 4 | 5;
}

export const REPOSO: Estado = { mira: null, nueva: 0 };
export const estadoDelPaso = pasosDe<Estado>({
  'una-figura': [
    { mira: 'dinamico/lista', nueva: 0 },
    { mira: 'dinamico/objeto', nueva: 0 },
    { mira: 'dinamico/funcion', nueva: 0 },
    { mira: 'variante/hueco', nueva: 0 },
    { mira: 'variante/funcion', nueva: 0 },
    { mira: 'estatico/listas', nueva: 0 },
    { mira: 'estatico/funciones', nueva: 0 },
  ],
  'un-tipo-mas': [
    { mira: 'nueva', nueva: 1 },
    { mira: null, nueva: 1 },
    { mira: 'nueva', nueva: 2 },
    { mira: 'nueva', nueva: 3 },
    { mira: 'nueva', nueva: 4 },
    { mira: 'nueva', nueva: 5 },
  ],
}) satisfies EstadoDelPaso<Estado>;

const SUELO = 0.4;
const PALABRA = 2.7;
const JUNTA = 0.06;
const FONDO = 2.6;
const ALTO = 0.7;

type Figura = 'circulo' | 'rectangulo' | 'triangulo' | 'trapecio';
const TIPOS = ['circulo', 'rectangulo', 'triangulo', 'trapecio'] as const;
/** Cuántas palabras de ocho bytes ocupan los datos de cada una. */
const DATOS = { circulo: 1, rectangulo: 2, triangulo: 2, trapecio: 3 } as const satisfies Record<
  Figura,
  number
>;

/**
 * Por orden de llegada, y dónde ha puesto `new` cada una. Las que más ocupan van al final, y así los cuatro `vptr` caben
 * a la vez en un teléfono. La última no está hasta que llega.
 */
const LLEGAN = [
  { figura: 'rectangulo', x: -8.65 },
  { figura: 'circulo', x: -21.05 },
  { figura: 'triangulo', x: 0.25 },
  { figura: 'circulo', x: -14.85 },
  { figura: 'trapecio', x: 10.3 },
] as const satisfies readonly { figura: Figura; x: number }[];
/** Dónde espera la última: debajo de las otras, y con su borde en el de la que está más a la derecha. */
const ESPERA = LLEGAN[2].x - PALABRA;
/** La que se sigue en el primer recorrido. Es un círculo, y en el `variant` le sobra sitio. */
const SEGUIDA = 1;

/** A la izquierda, las funciones. Desde `MEMORIA`, los datos. */
const FUNCIONES = { x: -16.45, ancho: 9.2 } as const;
const MEMORIA = -11.35;
const PUNTEROS = -6.5;
const Z = {
  dinamico: { titulo: -9.6, fila: -7.1, objetos: -3.2 },
  variante: { titulo: -0.25, fila: 2.55 },
  estatico: { titulo: 5.85, fila: 8.45 },
} as const;
type Manera = keyof typeof Z;

/**
 * Lo que todavía no se ha escrito está metido en el grueso de su bandeja, aplastado, y no se ve. Al escribirlo sale de
 * ahí. Espera debajo de lo que ya hay, para que mientras tanto nadie enfoque un sitio vacío.
 */
const ESCONDIDO = { y: 0.1, alto: 0.02 } as const;

/** Una figura recortada, para reconocerla sin leer nada. */
const GRUESO = 0.45;
const CONTORNOS = {
  rectangulo: [
    [-1, -0.6],
    [1, -0.6],
    [1, 0.6],
    [-1, 0.6],
  ],
  triangulo: [
    [0, -0.85],
    [1, 0.75],
    [-1, 0.75],
  ],
  trapecio: [
    [-0.55, -0.65],
    [0.55, -0.65],
    [1.1, 0.65],
    [-1.1, 0.65],
  ],
} as const;
function recorte(id: string, pieza: string, figura: Figura, en: V3, hay: boolean, mas: Mas): Solido {
  const material: Material = 'papel';
  const comun = { id, pieza, en, material, ...mas };
  const grosor = hay ? GRUESO : ESCONDIDO.alto;
  return figura === 'circulo'
    ? { ...comun, forma: 'cilindro', mide: [1.6, grosor, 1.6] }
    : { ...comun, forma: 'hoja', grosor, hoja: { contorno: CONTORNOS[figura] } };
}

interface Trozo {
  readonly id: string;
  readonly pieza: string;
  readonly figura: Figura;
  /** Dónde empieza, y a qué altura está lo que tiene debajo. */
  readonly en: V3;
  readonly hay?: boolean;
  readonly mas: Mas;
}

/** Los datos de una figura, una caja por palabra, con su recorte encima. */
function datosDe({ id, pieza, figura, en: [x, y, z], hay = true, mas }: Trozo): readonly Solido[] {
  const datos = DATOS[figura];
  const alto = hay ? ALTO : ESCONDIDO.alto;
  const apoyo = hay ? y : ESCONDIDO.y;
  return [
    ...Array.from({ length: datos }, (_, i) =>
      caja(
        `${id}-dato-${String(i)}`,
        pieza,
        [x + (i + 0.5) * PALABRA, apoyo, z],
        [PALABRA - JUNTA, alto, FONDO],
        'ceramica',
        { tono: i % 2 === 0 ? 0 : -0.12, ...mas },
      ),
    ),
    recorte(`${id}-figura`, pieza, figura, [x + (datos * PALABRA) / 2, apoyo + alto, z], hay, mas),
  ];
}

const xDelPuntero = (i: number): number => PUNTEROS + (i + 0.5) * PALABRA;

/** Con `virtual`: una lista de direcciones, y cada figura donde la haya puesto `new`, con su puntero oculto delante. */
function dinamico({ mira, nueva }: Estado): readonly Solido[] {
  return LLEGAN.flatMap(({ figura, x: suSitio }, i) => {
    const esNueva = figura === 'trapecio';
    const hay = !esNueva || nueva >= 1;
    const x = hay ? suSitio : ESPERA;
    const y = hay ? SUELO : ESCONDIDO.y;
    const alto = hay ? ALTO : ESCONDIDO.alto;
    const llega = esNueva && mira === 'nueva' && nueva === 1;
    const luzDe = (cual: Mira): number => (llega || (i === SEGUIDA && mira === cual) ? 1 : 0);
    // Suben lo mismo que los objetos, para que cada hilo siga tocando sus dos extremos.
    const deLaLista: Mas = { luz: luzDe('dinamico/lista'), ...(hay && { aparte: [0, 1.4, 0] }), turno: 0.1 };
    const objeto = mira === 'nueva' && nueva === 1 && !esNueva ? 'dinamico' : 'dinamico/objeto';
    const suelto: Mas = { luz: luzDe('dinamico/objeto'), ...(hay && { aparte: [0, 1.4, 0] }), turno: 0.3 };
    return [
      caja(
        `puntero-${String(i)}`,
        'dinamico/lista',
        [xDelPuntero(i), y, Z.dinamico.fila],
        [PALABRA - JUNTA, alto, FONDO],
        'papel',
        { tono: i % 2 === 0 ? 0 : -0.12, ...deLaLista },
      ),
      ...flecha(
        `hacia-${String(i)}`,
        'dinamico/lista',
        [xDelPuntero(i), y + alto, Z.dinamico.fila + 0.4],
        [x + PALABRA / 2, y + alto, Z.dinamico.objetos - 0.7],
        { radio: 0.11, arco: 0.7, tendida: hay },
        { ...deLaLista, luz: hay ? luzDe('dinamico/lista') : 0 },
      ),
      caja(
        `vptr-${String(i)}`,
        objeto,
        [x + PALABRA / 2, y, Z.dinamico.objetos],
        [PALABRA - JUNTA, alto, FONDO],
        'aluminio',
        { impresos: hay ? [letra('vptr', 1.06, [0, 0.4])] : [], ...suelto },
      ),
      ...datosDe({
        id: `objeto-${String(i)}`,
        pieza: objeto,
        figura,
        en: [x + PALABRA, y, Z.dinamico.objetos],
        hay,
        mas: suelto,
      }),
    ];
  });
}

/** Con `variant`: cuatro huecos iguales, en los que cabe la mayor, y detrás el número que dice cuál hay. */
const HUECO = 0.25;
const cabenEnElHueco = (nueva: number): number => (nueva >= 3 ? DATOS.trapecio : DATOS.rectangulo);
function variante({ mira, nueva }: Estado): readonly Solido[] {
  const palabras = cabenEnElHueco(nueva) + 1;
  const crece = mira === 'nueva' && nueva === 3;
  return LLEGAN.slice(0, 4).flatMap(({ figura }, i) => {
    const x = MEMORIA + i * palabras * PALABRA;
    const mas: Mas = {
      luz: mira === 'variante/hueco' && i === SEGUIDA ? 1 : 0,
      aparte: [0, 1.4, 0],
      turno: 0.5,
    };
    return [
      caja(
        `hueco-${String(i)}`,
        'variante/hueco',
        [x + (palabras * PALABRA) / 2, SUELO, Z.variante.fila],
        [palabras * PALABRA - JUNTA, HUECO, FONDO + 0.2],
        'aluminio',
        { tono: i % 2 === 0 ? 0 : -0.35, ...mas, ...(crece && { luz: 1 }) },
      ),
      ...datosDe({
        id: `guardada-${String(i)}`,
        pieza: 'variante/hueco',
        figura,
        en: [x, SUELO + HUECO, Z.variante.fila],
        mas,
      }),
      caja(
        `numero-${String(i)}`,
        'variante/hueco',
        [x + (palabras - 0.5) * PALABRA, SUELO + HUECO, Z.variante.fila],
        [PALABRA - JUNTA, ALTO, FONDO],
        'papel',
        { impresos: [letra(String(TIPOS.indexOf(figura)), 1.5, [0, -0.35])], ...mas },
      ),
    ];
  });
}

/** Con la plantilla: una lista por clase, y en cada una solo los datos. */
const xDeLaLista = (figura: Figura): number => MEMORIA + TIPOS.indexOf(figura) * (2 * PALABRA + 1.1);
function estatico({ mira, nueva }: Estado): readonly Solido[] {
  return TIPOS.flatMap((figura) => {
    const cuantas = LLEGAN.filter((una) => una.figura === figura).length;
    const hay = figura !== 'trapecio' || nueva >= 4;
    const llega = figura === 'trapecio' && mira === 'nueva' && nueva === 4;
    const largo = DATOS[figura] * PALABRA;
    const x = hay ? xDeLaLista(figura) : xDeLaLista('triangulo') - PALABRA;
    const mas: Mas = { ...(hay && { aparte: [0, 1.4, 0] }), turno: 0.7 };
    const lista = mira === 'nueva' && nueva === 4 && !llega ? 'estatico' : 'estatico/listas';
    return [
      ...Array.from({ length: cuantas }, (_, i) =>
        datosDe({
          id: `en-lista-${figura}-${String(i)}`,
          pieza: lista,
          figura,
          en: [x + i * largo, SUELO + HUECO, Z.estatico.fila],
          hay,
          mas: {
            ...mas,
            luz: llega || (mira === 'estatico/listas' && figura === 'circulo' && i === 0) ? 1 : 0,
          },
        }),
      ).flat(),
      caja(
        `lista-${figura}`,
        lista,
        [x + (cuantas * largo) / 2, hay ? SUELO : ESCONDIDO.y, Z.estatico.fila],
        [cuantas * largo + 0.2, hay ? HUECO : ESCONDIDO.alto, FONDO + 0.2],
        'aluminio',
        { ...mas, luz: llega ? 1 : 0 },
      ),
    ];
  });
}

/** Las que tienen algo escrito para cada clase. En la del `variant` son ramas de una; en la plantilla, van sueltas. */
const POR_CLASE = {
  variante: { pieza: 'variante/funcion', desde: 2, apoyo: SUELO + 0.3, alto: 0.5, turno: 0.5 },
  estatico: { pieza: 'estatico/funciones', desde: 5, apoyo: SUELO, alto: 0.8, turno: 0.7 },
} as const;
function porClase(manera: keyof typeof POR_CLASE, { mira, nueva }: Estado): readonly Solido[] {
  const { pieza, desde, apoyo, alto, turno } = POR_CLASE[manera];
  const cuantas = nueva >= desde ? 4 : 3;
  const paso = FUNCIONES.ancho / cuantas;
  return TIPOS.flatMap((figura, i) => {
    const hay = i < cuantas;
    const suyo = hay ? alto : ESCONDIDO.alto;
    const llega = figura === 'trapecio' && mira === 'nueva' && nueva === desde;
    const en: V3 = [
      FUNCIONES.x - FUNCIONES.ancho / 2 + (Math.min(i, cuantas - 1) + 0.5) * paso,
      hay ? apoyo : ESCONDIDO.y,
      Z[manera].fila,
    ];
    const mas: Mas = {
      luz: llega || (mira === pieza && figura === 'circulo') ? 1 : 0,
      ...(hay && { aparte: [0, 1.4, 0] }),
      turno,
    };
    return [
      caja(`${manera}-${figura}`, pieza, en, [paso - 0.3, suyo, FONDO - 0.3], 'laca', mas),
      recorte(`${manera}-${figura}-figura`, pieza, figura, [en[0], en[1] + suyo, en[2]], hay, mas),
    ];
  });
}

const funciones = (estado: Estado): readonly Solido[] => [
  caja(
    'sumar-dinamico',
    'dinamico/funcion',
    [FUNCIONES.x, SUELO, Z.dinamico.fila],
    [FUNCIONES.ancho, 0.7, FONDO],
    'laca',
    {
      impresos: [letra('f->area()', 1.35, [0, 0], { tinta: 'claro' })],
      luz: estado.mira === 'dinamico/funcion' ? 1 : 0,
      aparte: [0, 1.4, 0],
      turno: 0.3,
    },
  ),
  caja(
    'sumar-variante',
    'variante/funcion',
    [FUNCIONES.x, SUELO, Z.variante.fila],
    [FUNCIONES.ancho, 0.3, FONDO + 0.1],
    'resina',
    { aparte: [0, 1.4, 0], turno: 0.5 },
  ),
  ...porClase('variante', estado),
  ...porClase('estatico', estado),
];

const TITULOS = {
  dinamico: { datos: 'con virtual', funcion: 'una función', pieza: 'dinamico/funcion', turno: 0.3 },
  variante: { datos: 'con std::variant', funcion: 'con ramas', pieza: 'variante/funcion', turno: 0.5 },
  estatico: { datos: 'con una plantilla', funcion: 'una por tipo', pieza: 'estatico/funciones', turno: 0.7 },
} as const satisfies Record<Manera, { datos: string; funcion: string; pieza: string; turno: number }>;
function titulos(manera: Manera): readonly Solido[] {
  const { datos, funcion, pieza, turno } = TITULOS[manera];
  const z = Z[manera].titulo;
  // Al despiezar suben más que lo que tienen delante, que si no los taparía.
  const mas = { aparte: [0, 2.6, 0], turno } as const;
  return [
    tarjeta(
      `titulo-de-${manera}`,
      manera,
      [MEMORIA + 7.7, SUELO, z],
      { renglones: [datos], cuerpo: 1.3, ancho: 15.4, grosor: 0.2, letra: 'interfaz' },
      mas,
    ),
    caja(
      `titulo-de-la-funcion-${manera}`,
      pieza,
      [FUNCIONES.x, SUELO, z],
      [FUNCIONES.ancho, 0.2, 2.2],
      'carton',
      { impresos: [letra(funcion, 1.2, [0, 0], { letra: 'interfaz' })], ...mas },
    ),
  ];
}

/** De lo que se ha leído a la función. Solo se ve cuando se llega a ella. */
const caminos = ({ mira }: Estado): readonly Solido[] => {
  const camino = (id: string, pieza: Mira, de: V3, a: V3): readonly Solido[] =>
    flecha(id, pieza, de, a, { radio: 0.12, arco: 0.4, tendida: mira === pieza });
  const izquierda = FUNCIONES.x - FUNCIONES.ancho / 2;
  return [
    ...camino(
      'del-objeto-a-sumar',
      'dinamico/funcion',
      [LLEGAN[SEGUIDA].x + PALABRA / 2, SUELO + ALTO, Z.dinamico.objetos - 0.8],
      [izquierda + 1.6, SUELO + 0.7, Z.dinamico.fila + 0.9],
    ),
    ...camino(
      'del-numero-a-su-rama',
      'variante/funcion',
      [MEMORIA + 5.5 * PALABRA, SUELO + HUECO + ALTO, Z.variante.fila + 1],
      [izquierda + 2.6, SUELO + 0.8, Z.variante.fila + 0.95],
    ),
    ...camino(
      'de-la-lista-a-su-funcion',
      'estatico/funciones',
      [MEMORIA + 0.4, SUELO + HUECO + ALTO, Z.estatico.fila + 1],
      [izquierda + 2.6, SUELO + 0.8, Z.estatico.fila + 0.95],
    ),
  ];
};

/** Cada manera, en su bandeja. Las tres miden lo mismo, y la del `variant` crece con sus huecos. */
const BORDES = [-21.45, 21.45] as const;
function suelo(manera: Manera, [desde, hasta]: readonly [number, number], derecha: number): Solido {
  const [izquierda] = BORDES;
  return caja(
    `suelo-de-${manera}`,
    manera,
    [(izquierda + derecha) / 2, 0, (desde + hasta) / 2],
    [derecha - izquierda, SUELO, hasta - desde],
    'carton',
  );
}
const suelos = ({ nueva }: Estado): readonly Solido[] => [
  suelo('dinamico', [-11.1, -1.6], BORDES[1]),
  suelo(
    'variante',
    [-1.4, 4.3],
    Math.max(BORDES[1], MEMORIA + 4 * (cabenEnElHueco(nueva) + 1) * PALABRA + 0.3),
  ),
  suelo('estatico', [4.5, 10.2], BORDES[1]),
];

const todo = (estado: Estado): readonly Solido[] => [
  ...suelos(estado),
  ...titulos('dinamico'),
  ...titulos('variante'),
  ...titulos('estatico'),
  ...dinamico(estado),
  ...variante(estado),
  ...estatico(estado),
  ...funciones(estado),
  ...caminos(estado),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { pose: POSE } = conCamara(todo(REPOSO), { grados: -7, altura: 54 });

export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose: POSE, solidos: todo(estado) });
