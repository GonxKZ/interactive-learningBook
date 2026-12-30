/**
 * Los hilos de cobre: lo que señala cada registro, las tablas que usa cada procesador, a quién espera `main` y por dónde
 * va lo que se lee o se escribe en un paso. Van por la zanja y por los pasillos, sin cruzar ninguna letra.
 */
import type { Solido, V3 } from '#dominio/montaje/montaje.ts';
import {
  conCodos,
  EN_EL_TABLERO,
  EN_LA_TARJETA,
  ESCALON,
  hilo,
  siEsta,
} from '../lam-anatomia-de-un-proceso/solidos.ts';
import type { Estado, Procesador, Quien, Sitio } from './casos.ts';
import { cimaDeLaPila, DE_QUE_PIEZA, DELANTE_DEL_VALOR } from './memoria.ts';
import {
  AL_PIE_DE_LAS_HOJAS,
  COLUMNAS,
  COMUN,
  COMUNES,
  DE_LO_COMUN,
  DE_UN_VALOR,
  DELANTE,
  DETRAS,
  enLaPila,
  enLoPropio,
  ENTRE_HILERAS,
  FICHA,
  HOJA,
  PASILLO,
  PROCESADOR,
  PUNTERO,
  QUIENES,
  xDelRegistro,
  zDeLaFila,
  ZANJA,
} from './planos.ts';
import { PROCESADORES, quienEsta, TABLAS_DE_HOLA } from './procesadores.ts';

/** De qué lado de la pila sube el que señala su cima: pegado a la derecha, para no pasar por encima de su nombre. */
const SUBE_POR = { a: 1.8, b: 1.8, main: 4.45 } as const satisfies Readonly<Record<Quien, number>>;

/** El borde de atrás del papel de un registro, que es de donde sale su hilo. */
const saleDe = (procesador: Procesador, fila: number): V3 => [
  xDelRegistro(procesador, fila),
  PROCESADOR.alto + 0.3,
  DE_UN_VALOR.enElProcesador - DE_UN_VALOR.fondo / 2,
];

/** Los que van a la columna de otro doblan en la zanja. */
const porLaZanja = ([x, , z]: V3, hasta: number, alto: number, dz: number): readonly V3[] =>
  x === hasta
    ? []
    : [
        [x, alto, Math.min(z - 0.1, ZANJA + dz)],
        [hasta, alto, ZANJA + dz],
      ];

/** De la cima de la pila a la última hoja, y del registro de lo propio al bloque de ese hilo. */
function losDelHilo(estado: Estado, procesador: Procesador): readonly Solido[] {
  const quien = quienEsta(estado, procesador);
  const hiloDe = quien === null ? null : estado[quien];
  const esta = estado.memoria && hiloDe !== null;
  const { pilaDe } = hiloDe ?? { pilaDe: procesador };
  const haciaLaCima = (): readonly V3[] => {
    if (hiloDe === null) return [];
    const suya = estado[pilaDe];
    const [x, y, z] = cimaDeLaPila(pilaDe, suya);
    const sale = saleDe(procesador, 2);
    const sube = COLUMNAS[pilaDe].x + SUBE_POR[pilaDe];
    const alto = ESCALON + 0.45;
    return [
      sale,
      ...porLaZanja(sale, sube, alto, 0.2),
      [sube, alto, AL_PIE_DE_LAS_HOJAS],
      [x + 0.6, alto, AL_PIE_DE_LAS_HOJAS],
      [x + 0.6, y + 0.35, z + HOJA.fondo / 2 - 0.2],
    ];
  };
  const haciaLoPropio = (): readonly V3[] => {
    const sale = saleDe(procesador, 3);
    const [x, y, z] = enLoPropio(pilaDe, DELANTE.fondo / 2 - 0.25);
    const llega = pilaDe === procesador ? sale[0] : x;
    return [sale, ...porLaZanja(sale, llega, ESCALON + 0.75, -0.2), [llega, y + 0.1, z]];
  };
  const { pila, propio } = DE_QUE_PIEZA[pilaDe];
  return [
    ...conCodos(`hilo-rsp-${procesador}`, pila, esta ? haciaLaCima() : [], 5),
    ...conCodos(`hilo-fs-${procesador}`, propio, esta ? haciaLoPropio() : [], 3),
  ];
}

/** Las tablas con las que traduce cada procesador. */
function haciaLasTablas(estado: Estado, procesador: Procesador): readonly Solido[] {
  const alto = 1.3;
  const deOtro = procesador === 'a' && estado.tablas === 'de-hola';
  const conOtras = estado.conOtro === procesador;
  const nadie = !estado.memoria || conOtras || (procesador === 'b' && estado.procesadores === 1);
  const [lado, porDonde] = procesador === 'a' ? [-4.75, -4.97] : [-5.55, -5.33];
  const alComun: readonly V3[] = [
    [lado, alto, 0.6],
    [porDonde, alto, 0.6],
    [porDonde, alto, DE_LO_COMUN.z - DE_LO_COMUN.fondo / 2 - 0.2],
    [porDonde, EN_LA_TARJETA + 0.1, DE_LO_COMUN.z - DE_LO_COMUN.fondo / 2 + 0.3],
  ];
  const aLasDeHola: readonly V3[] = [
    [-lado, alto, TABLAS_DE_HOLA.z],
    [TABLAS_DE_HOLA.x - 1.6, alto, TABLAS_DE_HOLA.z],
  ];
  const puntos = deOtro ? aLasDeHola : alComun;
  return conCodos(`hilo-de-las-tablas-${procesador}`, 'comun/tablas', nadie ? [] : puntos, 3);
}

/** El hilo es de lo que se lee o se escribe, para que al ir a verlo se vea también de dónde viene. */
const ES_DE = {
  global: 'memoria/contador',
  i: 'memoria/pila-a',
  'fila-3': 'comun/descriptores',
} as const satisfies Readonly<Record<Sitio, string>>;
/** Por dónde va lo que se lee o se escribe: sale de `eax`, dobla en la zanja y sigue por el pasillo entre B y A. */
function elAcceso({ acceso, a }: Estado): readonly Solido[] {
  const caminoHacia = (hacia: Sitio): readonly V3[] => {
    if (hacia === 'global')
      return [
        [-PASILLO, ESCALON + 0.5, DELANTE.z + DELANTE.fondo / 2],
        [-PASILLO, ESCALON + 0.95, DELANTE_DEL_VALOR + 0.1],
      ];
    if (hacia === 'i') {
      const [x, y, z] = enLaPila('a', a.marcos.length - 1);
      const porEncima = ESCALON + 1.45;
      return [
        [-PASILLO, porEncima, DELANTE.z + DELANTE.fondo / 2],
        [-PASILLO, porEncima, AL_PIE_DE_LAS_HOJAS],
        [x - 0.4, porEncima, AL_PIE_DE_LAS_HOJAS],
        [x - 0.4, y + 0.4, z + HOJA.fondo / 2 - 0.2],
      ];
    }
    const [x, ancho] = COMUNES.descriptores;
    const borde = x - ancho / 2;
    const detras = COMUN.z - COMUN.fondo / 2 - 0.25;
    return [
      [-PASILLO, 1.7, detras],
      [borde - 0.15, 1.7, detras],
      [borde - 0.15, 1.7, zDeLaFila(3)],
      [borde + 0.3, EN_LA_TARJETA + 0.35, zDeLaFila(3)],
    ];
  };
  const puntos = ({ de, hacia }: NonNullable<Estado['acceso']>): readonly V3[] => {
    const sale = saleDe(de, 1);
    return [sale, [sale[0], ESCALON - 0.5, ZANJA], [-PASILLO, ESCALON - 0.5, ZANJA], ...caminoHacia(hacia)];
  };
  const pieza = acceso === null ? null : ES_DE[acceso.hacia];
  return conCodos('hilo-del-acceso', pieza, acceso === null ? [] : puntos(acceso), 6, {
    radio: 0.13,
    luz: 0.6,
  });
}

/** De la llamada en la que duerme `main` a la casilla que está mirando. */
function laEspera({ main, memoria, a, b }: Estado): readonly Solido[] {
  const aQuien: 'a' | 'b' = main.siguiente === 'join B' ? 'b' : 'a';
  const dormido = main.estado === 'espera' && main.marcos.at(-1)?.nombre === 'join';
  const esta = memoria && dormido && { a, b }[aQuien].tiene.propio;
  const [x, y, z] = enLaPila('main', main.marcos.length - 1);
  const [suya, alto, borde] = enLoPropio(aQuien, -DELANTE.fondo / 2 + 0.2);
  const porArriba = ESCALON + 0.95;
  return conCodos(
    'hilo-de-la-espera',
    DE_QUE_PIEZA[aQuien].propio,
    esta
      ? [
          [x, y + 0.3, z - HOJA.fondo / 2 + 0.1],
          [x, porArriba, ENTRE_HILERAS.cerca],
          [suya, porArriba, ENTRE_HILERAS.cerca],
          [suya, alto + 0.1, borde],
        ]
      : [],
    3,
  );
}

/** De `p` a la variable cuya dirección guarda. */
function loQueApunta({ puntero, memoria }: Estado): readonly Solido[] {
  const [x, y, z] = enLaPila('a', 0);
  const alto = ESCALON + 1.3;
  return conCodos(
    'hilo-del-puntero',
    'memoria/pila-a',
    puntero && memoria
      ? [
          [PUNTERO.x, ESCALON + 0.6, DETRAS.z + DETRAS.fondo / 2 - 0.3],
          [PUNTERO.x, alto, ENTRE_HILERAS.lejos],
          [x, alto, ENTRE_HILERAS.lejos],
          [x, y + 0.35, z - HOJA.fondo / 2 + 0.05],
        ]
      : [],
    3,
  );
}

/** Las fichas llevan todas a lo mismo. */
const aLoComun = (estado: Estado): readonly Solido[] =>
  QUIENES.map((quien) => {
    const x = COLUMNAS[quien].x + 3.9;
    const desde: V3 = [x, EN_EL_TABLERO, FICHA.z + FICHA.fondo / 2 - 0.1];
    const hasta: V3 = [x, EN_EL_TABLERO, COMUN.z - COMUN.fondo / 2 + 0.2];
    return siEsta(
      estado[quien].tiene.ficha,
      hilo(`hilo-a-lo-comun-${quien}`, 'fichas', desde, hasta, { arco: 0.5, radio: 0.14 }),
      desde,
    );
  });

export const losHilosDeCobre = (estado: Estado): readonly Solido[] => [
  ...PROCESADORES.flatMap((procesador) => [
    ...losDelHilo(estado, procesador),
    ...haciaLasTablas(estado, procesador),
  ]),
  ...elAcceso(estado),
  ...laEspera(estado),
  ...loQueApunta(estado),
  ...aLoComun(estado),
];
