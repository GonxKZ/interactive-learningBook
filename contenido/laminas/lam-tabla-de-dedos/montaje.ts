/**
 * El círculo de dieciséis números, visto como se recorre. Las claves de cada nodo son los peldaños por los que se sube
 * hasta él, así que se ve de quién es cada una. En el suelo hay un abanico con lo que cubre cada dedo del nodo que está
 * buscando, y gira cuando la pregunta pasa a otro, igual que la tabla de al lado. En oro va lo que falta hasta la clave.
 * El nodo que se apaga se queda de cartón, con sus claves.
 *
 * Los caminos son los que da `busca`, de `ejemplos/repartir-datos/chord`, con cada clave y con cada nodo de menos.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, celdas, conCamara, flecha, letra, pasosDe, tarjeta } from '#dominio/montaje/formas.ts';
import type { Hoja, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

const POSICIONES = 16;
const NODOS = [0, 3, 5, 8, 11, 14] as const;
/** El que entra en uno de los recorridos. */
const NUEVO = 13;
type Nodo = (typeof NODOS)[number] | typeof NUEVO;
const CON_EL_NUEVO: readonly Nodo[] = [0, 3, 5, 8, 11, NUEVO, 14];
const DEDOS = [
  { cual: 'uno', lejos: 1 },
  { cual: 'dos', lejos: 2 },
  { cual: 'cuatro', lejos: 4 },
  { cual: 'ocho', lejos: 8 },
] as const;
type Dedo = (typeof DEDOS)[number]['cual'];
const BUSCA: Nodo = 3;
const CLAVE = 15;

const enElCirculo = (n: number): number => ((n % POSICIONES) + POSICIONES) % POSICIONES;
/** El primer nodo que hay desde esa posición, contándola a ella. */
const quienTiene = (posicion: number, nodos: readonly Nodo[] = NODOS): Nodo =>
  nodos.find((nodo) => nodo >= enElCirculo(posicion)) ?? NODOS[0];

export interface Estado {
  /** Los nodos por los que ha pasado la pregunta. Está en el último. */
  readonly camino: readonly Nodo[];
  /** La clave que se busca. Sin decirla, la 15. */
  readonly clave?: number;
  /** El dedo que va a seguir. */
  readonly elige?: Dedo;
  /** Los dedos con los que ya no se cuenta. */
  readonly descarta?: readonly Dedo[];
  /** Se habla de lo que falta hasta la clave. */
  readonly distancia?: boolean;
  readonly sinDedos?: boolean;
  /** El que no contesta. Los demás siguen teniéndolo en su tabla. */
  readonly apagado?: Nodo;
  /** El 3 mira su lista de los que van detrás. */
  readonly lista?: boolean;
  /** Ha entrado el 13. Solo lo tiene en su tabla el nodo de delante, cuando se entera. */
  readonly entra?: 'nadie lo sabe' | 'lo sabe el 11';
  /** La búsqueda ha acabado aunque no esté en el dueño, y lo que se ha averiguado. */
  readonly averigua?: string;
}

export const REPOSO: Estado = { camino: [] };
const PASEO = [3, 5, 8, 11, 14, 0] as const;
export const estadoDelPaso = pasosDe<Estado>({
  'busca-la-15': [
    { camino: [3], distancia: true },
    { camino: [3], elige: 'ocho', descarta: ['uno', 'dos', 'cuatro'] },
    { camino: [3, 11], elige: 'dos' },
    { camino: [3, 11, 14], elige: 'uno' },
    { camino: [3, 11, 14, 0] },
  ],
  'sin-dedos': PASEO.map((nodo, i) => ({
    camino: PASEO.slice(0, i + 1),
    sinDedos: true,
    ...(nodo !== quienTiene(CLAVE) && { elige: 'uno' as const }),
  })),
  'busca-la-10': [
    { camino: [3], clave: 10, distancia: true },
    { camino: [3], clave: 10, elige: 'cuatro', descarta: ['ocho'] },
    { camino: [3, 8], clave: 10, elige: 'uno' },
    { camino: [3, 8, 11], clave: 10 },
  ],
  'busca-la-2': [
    { camino: [3], clave: 2, distancia: true },
    { camino: [3, 11], clave: 2, elige: 'cuatro' },
    { camino: [3, 11, 0], clave: 2, elige: 'uno' },
    { camino: [3, 11, 0, 3], clave: 2 },
  ],
  'se-apaga-el-11': [
    { camino: [3], elige: 'ocho', apagado: 11 },
    { camino: [3, 8], elige: 'cuatro', apagado: 11 },
    { camino: [3, 8, 14], elige: 'uno', apagado: 11 },
    { camino: [3, 8, 14, 0], apagado: 11 },
  ],
  'se-apaga-el-5': [
    { camino: [3], clave: 4, elige: 'uno', apagado: 5 },
    { camino: [3], clave: 4, elige: 'cuatro', descarta: ['uno', 'dos'], apagado: 5 },
    { camino: [3, 8], clave: 4, lista: true, apagado: 5 },
  ],
  'entra-el-13': [
    { camino: [3, 11, 14], clave: 13, entra: 'nadie lo sabe', averigua: 'detrás va el 14' },
    { camino: [3, 11], clave: 12, elige: 'uno', entra: 'nadie lo sabe' },
    { camino: [3, 11], clave: 12, elige: 'uno', entra: 'lo sabe el 11' },
    { camino: [3, 11, 13], clave: 12, entra: 'lo sabe el 11' },
  ],
}) satisfies EstadoDelPaso<Estado>;

/** Los que hay en el círculo, encendidos o no. */
const losQueHay = ({ entra }: Estado): readonly Nodo[] => (entra === undefined ? NODOS : CON_EL_NUEVO);
/** De quién es ahora mismo la clave. */
const duenoDe = (estado: Estado): Nodo =>
  quienTiene(
    estado.clave ?? CLAVE,
    losQueHay(estado).filter((nodo) => nodo !== estado.apagado),
  );
const hallada = (estado: Estado): boolean =>
  estado.averigua !== undefined || (estado.camino.length > 1 && estado.camino.at(-1) === duenoDe(estado));
/** Lo que pone en una fila de la tabla de un nodo. Al entrar el 13 se arregla primero la de quién va detrás. */
const dedoDe = (nodo: Nodo, lejos: number, { entra }: Estado): Nodo =>
  nodo === 11 && lejos === 1 && entra === 'lo sabe el 11' ? NUEVO : quienTiene(nodo + lejos);
/** Los nodos que conoce uno: los de sus cuatro dedos, sin repetir. */
const conocidos = (nodo: Nodo, estado: Estado): readonly Nodo[] =>
  CON_EL_NUEVO.filter(
    (otro) => otro !== nodo && DEDOS.some(({ lejos }) => dedoDe(nodo, lejos, estado) === otro),
  );
/** De quién son la tabla y el abanico: del último que ha tenido que mirarlos. */
const consulta = (estado: Estado): Nodo =>
  (hallada(estado) ? estado.camino.at(-2) : estado.camino.at(-1)) ?? BUSCA;
/** Las posiciones que quedan hasta la clave. */
const faltan = (estado: Estado): number =>
  hallada(estado) ? 0 : enElCirculo((estado.clave ?? CLAVE) - (estado.camino.at(-1) ?? BUSCA));

const SUELO = 0.5;
const RADIO = 9.2;
const TORRE = 1.75;
const PELDANO = 0.45;
const ABANICO = { de: 2.3, a: 7.2, grosor: 0.35 } as const;
/** Lo que sobresalen del abanico la cuenta del centro y el rótulo del sector elegido: más que lo que cuelga un hilo. */
const POR_ENCIMA = 1.1;
/** Donde se cuenta lo que falta, por fuera de las torres. */
const BORDE = 10.95;

const VUELTA = 2 * Math.PI;
const anguloDe = (posicion: number): number => (VUELTA * posicion) / POSICIONES;
const polar = (radio: number, posicion: number): readonly [x: number, z: number] => [
  radio * Math.sin(anguloDe(posicion)),
  -radio * Math.cos(anguloDe(posicion)),
];
const sitio = (posicion: number, radio = RADIO, y = SUELO): V3 => {
  const [x, z] = polar(radio, posicion);
  return [x, y, z];
};
/** Lo que hay que girar algo que está en el 0 para llevarlo a otra posición. */
const giroHasta = (posicion: number): V3 => [0, (-360 * posicion) / POSICIONES, 0];
/**
 * El borde de la cabeza de una torre, del lado en que está otra. `porDentro` lo corre hacia el centro del círculo, para
 * que el hilo entre dos vecinos no pase por encima de las claves que hay en medio.
 */
const cabeza = (nodo: Nodo, hacia: Nodo, porDentro = 1): V3 => {
  const [x, y, z] = sitio(nodo);
  const [otraX, , otraZ] = sitio(hacia);
  const lejos = Math.hypot(otraX - x, otraZ - z);
  const [vaX, vaZ] = [
    (otraX - x) / lejos - (x / RADIO) * porDentro,
    (otraZ - z) / lejos - (z / RADIO) * porDentro,
  ];
  const mide = Math.hypot(vaX, vaZ);
  return [x + (vaX / mide) * 1.42, y + TORRE, z + (vaZ / mide) * 1.42];
};
/** Lo que cuelga un hilo entre dos torres. Así pasa por debajo de los números que hay en medio, y no por encima. */
const cuelga = ([x, , z]: V3, [otraX, , otraZ]: V3): number =>
  -Math.min(1.1, 0.14 * Math.hypot(otraX - x, otraZ - z));
/** El número de una posición, un poco hacia fuera, que por dentro llegan los hilos. */
const haciaFuera = (posicion: number): readonly [x: number, z: number] => polar(0.2, posicion);
const pieza = (nodo: Nodo): string => (nodo === NUEVO ? 'circulo' : `circulo/n${String(nodo)}`);

/** Lo que mide lo que hay en una posición: una torre si es un nodo, y si no, un peldaño más que la de delante. */
function altoDe(posicion: number, nodos: readonly Nodo[]): number {
  const hayNodo = (donde: number): boolean => nodos.some((nodo) => nodo === enElCirculo(donde));
  if (hayNodo(posicion)) return TORRE;
  let cuantos = 1;
  while (!hayNodo(posicion - cuantos)) cuantos += 1;
  return PELDANO * cuantos;
}

/** Las torres y sus hilos se levantan a la vez, para que ninguno se quede sin apoyo. */
const DEL_ANILLO = { aparte: [0, 0.8, 0], turno: 0.4 } as const;

function circulo(estado: Estado): readonly Solido[] {
  const { clave: cual = CLAVE, apagado, camino } = estado;
  const ahora = camino.at(-1);
  const dueno = duenoDe(estado);
  const esSuya = hallada(estado);
  const nodos = losQueHay(estado);
  const suyos = Array.from({ length: POSICIONES }, (_, posicion): Solido => {
    const nodo = quienTiene(posicion, nodos);
    const esNodo = nodo === posicion;
    const seApago = nodo === apagado;
    const ancho = esNodo ? 3 : 2.5;
    return {
      id: `posicion-${String(posicion)}`,
      pieza: pieza(nodo),
      forma: 'cilindro',
      en: sitio(posicion),
      mide: [ancho, altoDe(posicion, nodos), ancho],
      material: seApago ? 'carton' : esNodo ? 'aluminio' : 'papel',
      ...(seApago && { tono: -0.3 }),
      luz: !seApago && ((esNodo && ahora === nodo) || (esSuya && nodo === dueno)) ? 1 : 0,
      // Encima de la que se busca está la clave, que lleva el número.
      impresos: posicion === cual ? [] : [letra(String(posicion), esNodo ? 1.65 : 1.5, haciaFuera(posicion))],
      ...DEL_ANILLO,
    };
  });
  return [
    {
      id: 'suelo-del-circulo',
      pieza: 'circulo',
      forma: 'cilindro',
      en: [0, 0, 0],
      mide: [2 * BORDE + 1.2, SUELO, 2 * BORDE + 1.2],
      material: 'carton',
    },
    ...suyos,
  ];
}

/** La clave, y en oro también las posiciones que faltan para llegar a ella. */
function clave(estado: Estado): readonly Solido[] {
  const { distancia = false, clave: cual = CLAVE } = estado;
  const quedan = faltan(estado);
  const luz = distancia ? 1 : 0;
  const [x, y, z] = sitio(cual);
  return [
    {
      id: 'la-clave',
      pieza: 'clave',
      forma: 'cilindro',
      en: [x, y + altoDe(cual, losQueHay(estado)), z],
      mide: [2.4, 0.8, 2.4],
      material: 'oro',
      luz: distancia || hallada(estado) ? 1 : 0,
      impresos: [letra(String(cual), 1.5, [0, -0.12])],
      aparte: [0, 1.5, 0],
      turno: 0.4,
    },
    {
      id: 'lo-que-falta',
      pieza: 'clave',
      forma: 'cilindro',
      en: [0, SUELO, 0],
      mide: [4.6, ABANICO.grosor + POR_ENCIMA, 4.6],
      material: 'oro',
      luz,
      impresos: [
        letra(String(quedan), 1.8, [0, -0.2]),
        letra(quedan === 1 ? 'falta' : 'faltan', 1.02, [0, 1.15], { letra: 'interfaz' }),
      ],
      aparte: [0, 1.9, 0],
      turno: 0.2,
    },
    ...Array.from({ length: enElCirculo(cual - BUSCA) }, (_, i): Solido => {
      const posicion = enElCirculo(cual - i);
      const cuenta = i < quedan;
      return caja(
        `falta-${String(posicion)}`,
        'clave',
        sitio(posicion, BORDE),
        cuenta ? [2.6, 0.4, 0.5] : [0.4, 0.03, 0.3],
        'oro',
        { giro: giroHasta(posicion), luz: cuenta ? luz : 0, aparte: [0, 0.8, 0], turno: 0.2 },
      );
    }),
  ];
}

/** Lo que cubre un dedo, puesto desde el 0: de su distancia a la del siguiente. */
function sector(lejos: number): Hoja {
  const [de, a] = [lejos - 0.5, 2 * lejos - 0.5];
  const junta = (radio: number): number => (0.12 / radio) * (POSICIONES / VUELTA);
  const puntos = 4 + lejos * 2;
  const borde = (radio: number, haciaDelante: boolean): readonly (readonly [number, number])[] =>
    Array.from({ length: puntos + 1 }, (_, i) => {
      const parte = (haciaDelante ? i : puntos - i) / puntos;
      return polar(radio, de + junta(radio) + parte * (a - de - 2 * junta(radio)));
    });
  return { contorno: [...borde(ABANICO.a, true), ...borde(ABANICO.de, false)] };
}
const SECTORES: Readonly<Record<Dedo, Hoja>> = {
  uno: sector(1),
  dos: sector(2),
  cuatro: sector(4),
  ocho: sector(8),
};

/** A qué distancia del centro va el rótulo de cada sector del 3: donde no lo cruza ningún hilo. */
const ROTULO = [6.5, 6.1, 4.6, 5.8] as const;
/** En los demás solo se rotula el sector elegido. */
const ROTULO_DEL_ELEGIDO = 4.3;

/** Un abanico con un sector por dedo. Cada uno es tan ancho como todos los anteriores juntos, y uno más. */
function abanico(estado: Estado): readonly Solido[] {
  const { elige, sinDedos = false } = estado;
  const de = consulta(estado);
  return DEDOS.flatMap(({ cual, lejos }, i): readonly Solido[] => {
    if (sinDedos && i > 0) return [];
    const comun = {
      pieza: `dedos/${cual}`,
      luz: elige === cual ? 1 : 0,
      aparte: [0, (DEDOS.length - i) * 0.4, 0],
      turno: 0.2,
    } as const;
    const enMedio = de + (3 * lejos - 1) / 2;
    const esDelTres = de === BUSCA && !sinDedos;
    const rotulo = esDelTres ? ROTULO[i] : elige === cual ? ROTULO_DEL_ELEGIDO : null;
    return [
      {
        ...comun,
        id: `sector-${cual}`,
        forma: 'hoja',
        en: [0, SUELO, 0],
        giro: giroHasta(de),
        hoja: SECTORES[cual],
        grosor: ABANICO.grosor,
        material: 'papel',
        tono: 0.1 - i * 0.16,
      },
      ...(rotulo === null
        ? []
        : [
            {
              ...comun,
              id: `rotulo-${cual}`,
              forma: 'cilindro',
              en: sitio(enMedio, rotulo, SUELO + ABANICO.grosor),
              mide: [i === 0 ? 1.8 : 2.1, esDelTres ? 0.12 : POR_ENCIMA, i === 0 ? 1.8 : 2.1],
              material: 'papel',
              impresos: [letra(`+${String(lejos)}`, i === 0 ? 1.25 : 1.42)],
            } as const,
          ]),
    ];
  });
}

/**
 * Los cuatro dedos del 3, y los de los demás cuando les llega la pregunta. Al ir de nodo en nodo, y al llegar, el camino
 * es del nodo en que se está: es por donde se ha llegado a él.
 */
function saltos(estado: Estado): readonly Solido[] {
  const { camino, elige, descarta = [], sinDedos = false, lista = false } = estado;
  const ahora = camino.at(-1);
  const deQuien = (suya: string): string =>
    ahora !== undefined && (sinDedos || hallada(estado)) ? pieza(ahora) : suya;
  const pasa = (de: Nodo, a: Nodo): boolean =>
    !(lista && de === BUSCA) && camino.some((nodo, i) => nodo === de && camino[i + 1] === a);
  const vaA = (de: Nodo, a: Nodo): boolean =>
    ahora === de && DEDOS.some(({ cual, lejos }) => elige === cual && dedoDe(de, lejos, estado) === a);
  const enCasa = camino.length < 2;
  const dedos = DEDOS.flatMap(({ cual, lejos }, i) => {
    const hasta = quienTiene(BUSCA + lejos);
    // Al 5 llevan dos dedos. Para ir a él vale el primero.
    const seguido = pasa(BUSCA, hasta) && cual !== 'dos';
    const porDentro = sinDedos ? 8 : ([0.3, 2.5][i] ?? 1);
    const [sale, llega] = [cabeza(BUSCA, hasta, porDentro), cabeza(hasta, BUSCA, porDentro)];
    const sigueAhi = enCasa && !descarta.includes(cual);
    return flecha(
      `dedo-${cual}`,
      seguido || sinDedos ? deQuien(`dedos/${cual}`) : `dedos/${cual}`,
      sale,
      llega,
      { arco: cuelga(sale, llega), radio: 0.13, tendida: sinDedos ? cual === 'uno' : sigueAhi || seguido },
      { ...DEL_ANILLO, luz: seguido || (enCasa && elige === cual) ? 1 : 0 },
    );
  });
  const entreDos = (id: string, suya: string, de: Nodo, a: Nodo, tendida: boolean, luz: 0 | 1) => {
    const porDentro = a === quienTiene(de + 1, losQueHay(estado)) ? 8 : 1;
    const [sale, llega] = [cabeza(de, a, porDentro), cabeza(a, de, porDentro)];
    return flecha(
      id,
      suya,
      sale,
      llega,
      { arco: cuelga(sale, llega), radio: 0.13, tendida },
      { ...DEL_ANILLO, luz },
    );
  };
  const deLosDemas = losQueHay(estado)
    .filter((nodo) => nodo !== BUSCA)
    .flatMap((nodo) =>
      (sinDedos || nodo === NUEVO ? [quienTiene(nodo + 1)] : conocidos(nodo, estado)).flatMap((otro) => {
        const seguido = pasa(nodo, otro);
        // Con el nodo del que viene la pregunta ya lo une el hilo por el que ha llegado.
        if (pasa(otro, nodo)) return [];
        return entreDos(
          `salto-${String(nodo)}-${String(otro)}`,
          seguido ? deQuien(pieza(nodo)) : pieza(nodo),
          nodo,
          otro,
          seguido || nodo === NUEVO || (ahora === nodo && !hallada(estado)),
          seguido || vaA(nodo, otro) ? 1 : 0,
        );
      }),
    );
  return [
    ...dedos,
    ...deLosDemas,
    ...(lista ? entreDos('por-la-lista', 'dedos/uno', BUSCA, 8, true, 1) : []),
  ];
}

/** La pregunta, que va de nodo en nodo. Se pone hacia fuera del número y, donde así lo taparía, a un lado o detrás. */
function pregunta({ camino }: Estado): readonly Solido[] {
  const donde = camino.at(-1);
  if (donde === undefined) return [];
  const [x, y, z] = sitio(donde);
  const [fueraX, fueraZ] =
    z <= 0 ? [x / RADIO, z / RADIO] : Math.abs(x) > RADIO / 2 ? [Math.sign(x), 0] : [0, -1];
  return [
    {
      id: 'la-pregunta',
      forma: 'esfera',
      en: [x + fueraX * 1.55, y + TORRE, z + fueraZ * 1.55],
      mide: [0.7, 0.7, 0.7],
      material: 'dato',
      luz: 1,
      ...DEL_ANILLO,
    },
  ];
}

const TABLA = { x: 20, z: -2.2, fila: 2.5, celda: 3.9 } as const;
const COLUMNAS = ['salto', 'pide', 'nodo'] as const;

/** La tabla del nodo que tiene la pregunta y, cuando se ha llegado, quién tenía la clave y cuántos saltos ha costado. */
function tabla(estado: Estado): readonly Solido[] {
  const { camino, elige, sinDedos = false, apagado, lista = false, averigua } = estado;
  const de = consulta(estado);
  const alFinal = hallada(estado);
  // La casilla de uno que está apagado se queda del color del que no contesta.
  const casilla = (nodo: Nodo, luz: 0 | 1) =>
    nodo === apagado
      ? ({ texto: String(nodo), material: 'carton', tono: -0.3 } as const)
      : ({ texto: String(nodo), material: 'aluminio', luz } as const);
  const deUnaFila = { mide: [TABLA.celda - 0.1, 0.6, TABLA.fila - 0.2], cuerpo: 1.5, hueco: 0.1 } as const;
  const filas = DEDOS.flatMap(({ cual, lejos }, i) => {
    // Sin dedos solo apunta quién va detrás de él.
    if (alFinal || (sinDedos && i > 0)) return [];
    const luz = elige === cual ? 1 : 0;
    return celdas(
      `fila-${cual}`,
      `dedos/${cual}`,
      {
        celdas: [
          { texto: `+${String(lejos)}`, material: 'carton', luz },
          { texto: String(enElCirculo(de + lejos)), luz },
          casilla(dedoDe(de, lejos, estado), luz),
        ],
        centro: [TABLA.x, SUELO, TABLA.z + i * TABLA.fila],
        ...deUnaFila,
      },
      { aparte: [0, 0.4, 0.4 + i * 0.6], turno: 0.8 },
    );
  });
  const cuantos = camino.length - 1;
  const cuantosSaltos = tarjeta(
    'cuantos-saltos',
    'dedos',
    [TABLA.x, SUELO, TABLA.z + 1.5 * TABLA.fila],
    {
      renglones: [`${String(cuantos)} ${cuantos === 1 ? 'salto' : 'saltos'}`],
      cuerpo: 1.9,
      ancho: 3 * TABLA.celda - 0.1,
      fondo: 3.4,
      material: 'oro',
      letra: 'interfaz',
    },
    { luz: 1 },
  );
  // Los tres que van detrás del 3, por orden. Vale el primero que conteste.
  const losDeDetras = celdas(
    'los-de-detras',
    'dedos/uno',
    {
      celdas: [casilla(5, 0), casilla(8, 1), casilla(11, 0)],
      centro: [TABLA.x, SUELO, TABLA.z + 1.5 * TABLA.fila],
      ...deUnaFila,
    },
    { aparte: [0, 0.4, 0.4], turno: 0.8 },
  );
  const cabeceras = COLUMNAS.map((texto, i) =>
    caja(
      `cabecera-${texto}`,
      'dedos',
      [TABLA.x + (i - 1) * TABLA.celda, SUELO, TABLA.z - 2.4],
      [TABLA.celda - 0.1, 0.12, 1.6],
      'papel',
      { impresos: [letra(texto, 1.24, [0, 0], { letra: 'interfaz' })] },
    ),
  );
  const alFondo = TABLA.z - 5.75;
  const fondo = 5.75 + (DEDOS.length - 0.5) * TABLA.fila + 0.4;
  const [x, y, z] = sitio(BUSCA);
  return [
    caja(
      'bandeja-de-los-dedos',
      'dedos',
      [TABLA.x, 0, alFondo + fondo / 2],
      [3 * TABLA.celda + 1, SUELO, fondo],
      'carton',
    ),
    tarjeta('titulo-de-la-tabla', 'dedos', [TABLA.x, SUELO, alFondo + 1.4], {
      renglones: [
        averigua ??
          (lista
            ? `detrás del ${String(de)}`
            : alFinal
              ? `la tiene el ${String(duenoDe(estado))}`
              : `tabla del ${String(de)}`),
      ],
      cuerpo: 1.25,
      ancho: 3 * TABLA.celda - 0.1,
      fondo: 1.9,
      grosor: 0.3,
      letra: 'interfaz',
    }),
    ...(lista ? losDeDetras : alFinal ? [cuantosSaltos] : [...cabeceras, ...filas]),
    // De quién es, mientras es del 3. Los demás no la tienen al lado, y lo dice el título.
    ...flecha(
      'es-del-3',
      'dedos',
      [x + 1.45, y + TORRE / 2, z],
      [TABLA.x - 1.5 * TABLA.celda - 0.4, SUELO, z - 0.4],
      { arco: 0.4, radio: 0.13, tendida: de === BUSCA },
      { luz: 0 },
    ),
  ];
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...circulo(estado),
  ...abanico(estado),
  ...clave(estado),
  ...saltos(estado),
  ...pregunta(estado),
  ...tabla(estado),
];

const MIRAR = { grados: -10, altura: 51 } as const;
/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { pose: POSE } = conCamara(solidosDe(REPOSO), MIRAR);

export function montaje(estado: Estado): Montaje {
  return { ...conCamara(solidosDe(estado), MIRAR), pose: POSE };
}
