/**
 * El círculo de dieciséis números, visto como se recorre. Las claves de cada nodo son los peldaños por los que se sube
 * hasta él, así que se ve de quién es cada una. En el suelo hay un abanico con lo que cubre cada dedo del nodo que está
 * buscando, y gira cuando la pregunta pasa a otro, igual que la tabla de al lado. En oro va lo que falta hasta la clave.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, celdas, conCamara, flecha, letra, pasosDe, tarjeta } from '#dominio/montaje/formas.ts';
import type { Hoja, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

const POSICIONES = 16;
const NODOS = [0, 3, 5, 8, 11, 14] as const;
type Nodo = (typeof NODOS)[number];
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
const quienTiene = (posicion: number): Nodo =>
  NODOS.find((nodo) => nodo >= enElCirculo(posicion)) ?? NODOS[0];
const DUENO = quienTiene(CLAVE);
/** Los nodos que conoce uno: los de sus cuatro dedos, sin repetir. */
const conocidos = (nodo: Nodo): readonly Nodo[] =>
  NODOS.filter((otro) => otro !== nodo && DEDOS.some(({ lejos }) => quienTiene(nodo + lejos) === otro));

export interface Estado {
  /** Los nodos por los que ha pasado la pregunta. Está en el último. */
  readonly camino: readonly Nodo[];
  /** El dedo que va a seguir. */
  readonly elige?: Dedo;
  /** Se habla de lo que falta hasta la clave. */
  readonly distancia?: boolean;
  readonly sinDedos?: boolean;
}

export const REPOSO: Estado = { camino: [] };
const PASEO = [3, 5, 8, 11, 14, 0] as const;
export const estadoDelPaso = pasosDe<Estado>({
  'busca-la-15': [
    { camino: [3], distancia: true },
    { camino: [3], elige: 'ocho' },
    { camino: [3, 11], elige: 'dos' },
    { camino: [3, 11, 14], elige: 'uno' },
    { camino: [3, 11, 14, 0] },
  ],
  'sin-dedos': PASEO.map((nodo, i) => ({
    camino: PASEO.slice(0, i + 1),
    sinDedos: true,
    ...(nodo !== DUENO && { elige: 'uno' as const }),
  })),
}) satisfies EstadoDelPaso<Estado>;

const hallada = ({ camino }: Estado): boolean => camino.at(-1) === DUENO;
/** De quién son la tabla y el abanico: del último que ha tenido que mirarlos. */
const consulta = ({ camino }: Estado): Nodo => camino.findLast((nodo) => nodo !== DUENO) ?? BUSCA;
/** Las posiciones que quedan hasta la clave. */
const faltan = (estado: Estado): number =>
  hallada(estado) ? 0 : enElCirculo(CLAVE - (estado.camino.at(-1) ?? BUSCA));

const SUELO = 0.5;
const RADIO = 9.2;
const TORRE = 2;
const PELDANO = 0.5;
const ABANICO = { de: 2.3, a: 7.2, grosor: 0.35 } as const;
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
  return [x + (vaX / mide) * 1.25, y + TORRE, z + (vaZ / mide) * 1.25];
};
/** Lo que se levanta un hilo. Son cuerdas del círculo, así que casi nada, salvo la que pasa por encima del centro. */
const arcoDe = ([x, , z]: V3, [otraX, , otraZ]: V3): number => {
  const mide = Math.hypot(otraX - x, otraZ - z);
  return mide > 1.5 * RADIO ? 1 : 0.02 * mide;
};
const pieza = (nodo: Nodo): string => `circulo/n${String(nodo)}`;

/** Cuántas posiciones hay desde el nodo de delante: 1 es el primer peldaño de cada escalera. */
const peldanoDe = (posicion: number): number => {
  let cuantos = 1;
  while (!NODOS.some((nodo) => nodo === enElCirculo(posicion - cuantos))) cuantos += 1;
  return cuantos;
};

/** Las torres y sus hilos se levantan a la vez, para que ninguno se quede sin apoyo. */
const DEL_ANILLO = { aparte: [0, 0.8, 0], turno: 0.4 } as const;

function circulo(estado: Estado): readonly Solido[] {
  const ahora = estado.camino.at(-1);
  const esSuya = hallada(estado);
  const suyos = Array.from({ length: POSICIONES }, (_, posicion): Solido => {
    const nodo = quienTiene(posicion);
    const esNodo = nodo === posicion;
    const alto = esNodo ? TORRE : PELDANO * peldanoDe(posicion);
    const ancho = esNodo ? 3 : 2.5;
    return {
      id: `posicion-${String(posicion)}`,
      pieza: pieza(nodo),
      forma: 'cilindro',
      en: sitio(posicion),
      mide: [ancho, alto, ancho],
      material: esNodo ? 'aluminio' : 'papel',
      luz: (esNodo && ahora === nodo) || (esSuya && nodo === DUENO) ? 1 : 0,
      // Encima de la 15 está la clave, que lleva el número.
      impresos: posicion === CLAVE ? [] : [letra(String(posicion), esNodo ? 1.65 : 1.5)],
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
  const { distancia = false } = estado;
  const quedan = faltan(estado);
  const luz = distancia ? 1 : 0;
  const [x, y, z] = sitio(CLAVE);
  return [
    {
      id: 'la-clave',
      pieza: 'clave',
      forma: 'cilindro',
      en: [x, y + PELDANO, z],
      mide: [2.4, 0.8, 2.4],
      material: 'oro',
      luz: distancia || hallada(estado) ? 1 : 0,
      impresos: [letra(String(CLAVE), 1.5, [0, -0.12])],
      aparte: [0, 1.5, 0],
      turno: 0.4,
    },
    {
      id: 'lo-que-falta',
      pieza: 'clave',
      forma: 'cilindro',
      en: [0, SUELO, 0],
      mide: [4.6, 0.55, 4.6],
      material: 'oro',
      luz,
      impresos: [
        letra(String(quedan), 1.8, [0, -0.2]),
        letra(quedan === 1 ? 'falta' : 'faltan', 1.02, [0, 1.15], { letra: 'interfaz' }),
      ],
      aparte: [0, 1.9, 0],
      turno: 0.2,
    },
    ...Array.from({ length: enElCirculo(CLAVE - BUSCA) }, (_, i): Solido => {
      const posicion = CLAVE - i;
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
const ROTULO = [6.3, 6.1, 4.6, 5.8] as const;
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
    const rotulo = de === BUSCA && !sinDedos ? ROTULO[i] : elige === cual ? ROTULO_DEL_ELEGIDO : null;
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
              mide: [i === 0 ? 1.8 : 2.1, 0.12, i === 0 ? 1.8 : 2.1],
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
  const { camino, elige, sinDedos = false } = estado;
  const ahora = camino.at(-1);
  const deQuien = (suya: string): string =>
    ahora !== undefined && (sinDedos || hallada(estado)) ? pieza(ahora) : suya;
  const pasa = (de: Nodo, a: Nodo): boolean => camino.some((nodo, i) => nodo === de && camino[i + 1] === a);
  const vaA = (de: Nodo, a: Nodo): boolean =>
    ahora === de && DEDOS.some(({ cual, lejos }) => elige === cual && quienTiene(de + lejos) === a);
  const enCasa = camino.length < 2;
  const dedos = DEDOS.flatMap(({ cual, lejos }, i) => {
    const hasta = quienTiene(BUSCA + lejos);
    // Al 5 llevan dos dedos. Para ir a él vale el primero.
    const seguido = pasa(BUSCA, hasta) && cual !== 'dos';
    const porDentro = sinDedos ? 8 : ([0.6, 4][i] ?? 1);
    const [sale, llega] = [cabeza(BUSCA, hasta, porDentro), cabeza(hasta, BUSCA, porDentro)];
    return flecha(
      `dedo-${cual}`,
      seguido || sinDedos ? deQuien(`dedos/${cual}`) : `dedos/${cual}`,
      sale,
      llega,
      { arco: arcoDe(sale, llega), radio: 0.13, tendida: sinDedos ? cual === 'uno' : enCasa || seguido },
      { ...DEL_ANILLO, luz: seguido || (enCasa && elige === cual) ? 1 : 0 },
    );
  });
  const deLosDemas = NODOS.filter((nodo) => nodo !== BUSCA).flatMap((nodo) =>
    (sinDedos ? [quienTiene(nodo + 1)] : conocidos(nodo)).flatMap((otro) => {
      const seguido = pasa(nodo, otro);
      // Con el nodo del que viene la pregunta ya lo une el hilo por el que ha llegado.
      if (pasa(otro, nodo)) return [];
      const porDentro = otro === quienTiene(nodo + 1) ? 8 : 1;
      const [sale, llega] = [cabeza(nodo, otro, porDentro), cabeza(otro, nodo, porDentro)];
      return flecha(
        `salto-${String(nodo)}-${String(otro)}`,
        seguido ? deQuien(pieza(nodo)) : pieza(nodo),
        sale,
        llega,
        {
          arco: arcoDe(sale, llega),
          radio: 0.13,
          tendida: seguido || (ahora === nodo && nodo !== DUENO),
        },
        { ...DEL_ANILLO, luz: seguido || vaA(nodo, otro) ? 1 : 0 },
      );
    }),
  );
  return [...dedos, ...deLosDemas];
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
      en: [x + fueraX * 1.32, y + TORRE, z + fueraZ * 1.32],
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
  const { camino, elige, sinDedos = false } = estado;
  const de = consulta(estado);
  const alFinal = hallada(estado);
  const filas = DEDOS.flatMap(({ cual, lejos }, i) => {
    // Sin dedos solo apunta quién va detrás de él.
    if (alFinal || (sinDedos && i > 0)) return [];
    const pide = enElCirculo(de + lejos);
    const luz = elige === cual ? 1 : 0;
    return celdas(
      `fila-${cual}`,
      `dedos/${cual}`,
      {
        celdas: [
          { texto: `+${String(lejos)}`, material: 'carton', luz },
          { texto: String(pide), luz },
          { texto: String(quienTiene(pide)), material: 'aluminio', luz },
        ],
        centro: [TABLA.x, SUELO, TABLA.z + i * TABLA.fila],
        mide: [TABLA.celda - 0.1, 0.6, TABLA.fila - 0.2],
        cuerpo: 1.5,
        hueco: 0.1,
      },
      { aparte: [0, 0.4, 0.4 + i * 0.6], turno: 0.8 },
    );
  });
  const cuantosSaltos = tarjeta(
    'cuantos-saltos',
    'dedos',
    [TABLA.x, SUELO, TABLA.z + 1.5 * TABLA.fila],
    {
      renglones: [`${String(camino.length - 1)} saltos`],
      cuerpo: 1.9,
      ancho: 3 * TABLA.celda - 0.1,
      fondo: 3.4,
      material: 'oro',
      letra: 'interfaz',
    },
    { luz: 1 },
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
      renglones: [alFinal ? `la tiene el ${String(DUENO)}` : `tabla del ${String(de)}`],
      cuerpo: 1.25,
      ancho: 3 * TABLA.celda - 0.1,
      fondo: 1.9,
      grosor: 0.3,
      letra: 'interfaz',
    }),
    ...(alFinal ? [cuantosSaltos] : [...cabeceras, ...filas]),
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
