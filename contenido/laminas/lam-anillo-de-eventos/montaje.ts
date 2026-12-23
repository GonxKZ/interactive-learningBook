/**
 * Un anillo de ocho sitios, como la esfera de un reloj.
 *
 * Cada sitio es un sector con su hueco, y cada petición, una ficha con su número. Los sitios se cuentan como las horas,
 * y entre el 7 y el 0, al fondo, está la placa del resto. La cabeza y la cola son dos agujas. La de la cabeza es maciza,
 * porque donde señala hay una petición. La de la cola termina en un aro vacío, porque ahí todavía no la hay.
 *
 * En el papel han pasado once peticiones. Al contarlo se empieza antes de que entre la 9.
 *
 * Una unidad es un centímetro de papel.
 */
import { pasosDe, suNumero, suRecorrido } from '#dominio/montaje/contrato.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import type { Hoja, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import lamina from './lamina.ts';

export interface Estado {
  /** Paso de `una-vuelta` en el que se está. `null` en reposo. */
  readonly paso: number | null;
}

export const REPOSO: Estado = { paso: null };

export const estadoDelPaso = ((recorrido, paso) => {
  const cual = suRecorrido(
    lamina.recorridos.map(({ id }) => id),
    recorrido,
  );
  return { paso: suNumero(pasosDe(lamina, cual), paso) };
}) satisfies EstadoDelPaso<Estado>;

export const SITIOS = 8;
/** La última petición que ya se ha sacado. */
export const SACADAS = 6;

/** Todas las que se piden en esta historia. */
export const PEDIDAS = 11;

/** Las que se han puesto y las que se ven venir, al llegar a cada paso. */
export interface Instante {
  readonly puestas: number;
  /** Las que ya han pasado por la placa del resto, estén dentro o a punto de entrar. */
  readonly conSitio: number;
}

const ANTES: Instante = { puestas: SITIOS, conSitio: SITIOS };
const DESPUES: Instante = { puestas: PEDIDAS, conSitio: PEDIDAS };
const HISTORIA: readonly Instante[] = [
  ANTES,
  ANTES,
  { ...ANTES, conSitio: SITIOS + 1 },
  DESPUES,
  DESPUES,
  DESPUES,
];

export const instanteDe = ({ paso }: Estado): Instante =>
  (paso === null ? undefined : HISTORIA[paso]) ?? DESPUES;

/** Dónde se guarda cada petición, contadas desde la 1. */
export const sitioDe = (peticion: number): number => (peticion - 1) % SITIOS;

/** Las que tienen los sitios: las ocho últimas que se han puesto. */
export const enElAnillo = ({ puestas }: Instante): readonly number[] =>
  Array.from({ length: SITIOS }, (_, lugar) => puestas - SITIOS + 1 + lugar);

const BASE = 0.6;
const ARO = { de: 5.5, a: 12.7, grosor: 0.4 } as const;
const FICHA = { radio: 2.2, desde: 9.8, alto: 0.8 } as const;
/** Lo que queda sin papel entre dos sectores. */
const JUNTA = 0.24;
/** Por dentro, donde acaban las agujas. */
const NUMERO_DEL_SITIO = 6.5;
/** Dónde espera, por fuera, la ficha que aún no ha entrado. */
const POR_FUERA = 15.6;

const VUELTA = 2 * Math.PI;
/** El ángulo del centro de un sitio. Cero es el fondo, donde se juntan el 7 y el 0, y crece como en un reloj. */
const anguloDe = (sitio: number): number => (VUELTA * (sitio + 0.5)) / SITIOS;
const polar = (radio: number, angulo: number): readonly [x: number, z: number] => [
  radio * Math.sin(angulo),
  -radio * Math.cos(angulo),
];
const alFondo = (radio: number, angulo: number, y: number): V3 => {
  const [x, z] = polar(radio, angulo);
  return [x, y, z];
};

/** Puntos de un círculo, en el sentido del reloj. */
const circulo = (
  radio: number,
  [x, z]: readonly [number, number] = [0, 0],
  puntos = 40,
): readonly (readonly [number, number])[] =>
  Array.from({ length: puntos }, (_, lugar) => {
    const [a, b] = polar(radio, (VUELTA * lugar) / puntos);
    return [x + a, z + b] as const;
  });

/** Un octavo de aro, con un hueco redondo para la ficha y su número impreso junto al borde de dentro. */
function sector(sitio: number): Hoja {
  const centro = anguloDe(sitio);
  const borde = (radio: number, haciaDelante: boolean) =>
    Array.from({ length: 9 }, (_, lugar) => {
      const medio = VUELTA / SITIOS / 2 - JUNTA / 2 / radio;
      const parte = (haciaDelante ? lugar : 8 - lugar) / 4 - 1;
      return polar(radio, centro + parte * medio);
    });
  return {
    contorno: [...borde(ARO.a, true), ...borde(ARO.de, false)],
    huecos: [circulo(FICHA.radio + 0.2, polar(FICHA.desde, centro), 28)],
    impresos: [{ texto: String(sitio), en: polar(NUMERO_DEL_SITIO, centro), cuerpo: 1.5, letra: 'codigo' }],
  };
}

const ANILLO: readonly Solido[] = [
  {
    id: 'mesa',
    pieza: 'sitios',
    forma: 'hoja',
    en: [0, 0, 0],
    hoja: { contorno: circulo(ARO.a + 0.5, [0, 0], 64) },
    grosor: BASE,
    material: 'carton',
    turno: 0,
  },
  ...Array.from({ length: SITIOS }, (_, sitio): Solido => ({
    id: `sitio-${sitio}`,
    pieza: 'sitios',
    forma: 'hoja',
    en: [0, BASE, 0],
    hoja: sector(sitio),
    grosor: ARO.grosor,
    material: 'papel',
    tono: sitio % 2 === 0 ? 0.2 : -0.05,
    aparte: alFondo(1.6, anguloDe(sitio), 0.9),
    turno: 0.1 + sitio * 0.02,
  })),
];

/** De qué pieza es cada petición. Las tres primeras ya no están en el papel. */
function piezaDe(peticion: number): string {
  if (peticion <= SACADAS - 3) return 'sitios';
  if (peticion <= SACADAS) return 'sitios/atendidas';
  if (peticion <= SITIOS) return 'sitios/antiguas';
  return 'sitios/nuevas';
}

/** El centro de la base de una ficha, esté en su sitio, a punto de entrar o esperando a que le digan cuál es. */
function dondeEsta(peticion: number, { puestas, conSitio }: Instante): V3 {
  if (peticion <= puestas) return alFondo(FICHA.desde, anguloDe(sitioDe(peticion)), BASE);
  if (peticion <= conSitio) return alFondo(POR_FUERA, anguloDe(sitioDe(peticion)), 0);
  // Las que esperan van detrás del 7, en fila hacia atrás.
  return alFondo(POR_FUERA, anguloDe(SITIOS - 1) - (peticion - conSitio - 1) * 0.36, 0);
}

function ficha(peticion: number, instante: Instante): Solido {
  const sacada = peticion <= SACADAS;
  const dentro = peticion <= instante.puestas;
  const [x, , z] = alFondo(1.6, anguloDe(sitioDe(peticion)), 0);
  return {
    id: `peticion-${peticion}`,
    pieza: piezaDe(peticion),
    forma: 'cilindro',
    en: dondeEsta(peticion, instante),
    // La que ya se ha sacado queda a ras del papel. La que espera sobresale.
    mide: [2 * FICHA.radio, sacada ? ARO.grosor : FICHA.alto, 2 * FICHA.radio],
    material: sacada ? 'carton' : 'resina',
    tono: sacada ? -0.35 : 0.35,
    luz: sacada ? 0 : 0.3,
    aparte: dentro ? [x, sacada ? 1.8 : 3.4, z] : [0, 0, 0],
    turno: 0.4 + sitioDe(peticion) * 0.03,
    impresos: [{ texto: String(peticion), en: [0, 0], cuerpo: 2.3, letra: 'interfaz' }],
  };
}

/** Las dos agujas apuntan al fondo, y se giran hasta su sitio. */
const AGUJA_MACIZA: Hoja = {
  contorno: [
    [-0.45, 1.5],
    [-0.45, -3.4],
    [-1.25, -3.4],
    [0, -5.35],
    [1.25, -3.4],
    [0.45, -3.4],
    [0.45, 1.5],
  ],
};
const ARO_DE_LA_COLA = { radio: 1.3, en: [0, -4.05] } as const;
const AGUJA_CON_ARO: Hoja = {
  // El mango se junta con el aro justo donde lo corta.
  contorno: [
    [-0.45, 1.5],
    ...circulo(ARO_DE_LA_COLA.radio, ARO_DE_LA_COLA.en)
      .toSorted((a, b) => giroDesdeElMango(a) - giroDesdeElMango(b))
      .filter(([x, z]) => !(Math.abs(x) < 0.45 && z > ARO_DE_LA_COLA.en[1])),
    [0.45, 1.5],
  ],
  huecos: [circulo(ARO_DE_LA_COLA.radio - 0.5, ARO_DE_LA_COLA.en, 24)],
};
/** Vuelta que ha dado un punto del aro, contada desde donde nace el mango. */
function giroDesdeElMango([x, z]: readonly [number, number]): number {
  return (Math.atan2(-x, z - ARO_DE_LA_COLA.en[1]) + VUELTA) % VUELTA;
}

const enGrados = (sitio: number): number => (-anguloDe(sitio) * 360) / VUELTA;

const agujas = ({ puestas }: Instante): readonly Solido[] => [
  {
    id: 'eje',
    forma: 'cilindro',
    en: [0, BASE, 0],
    mide: [1.9, 1.7, 1.9],
    material: 'carton',
    tono: -0.3,
    turno: 0.7,
  },
  {
    id: 'aguja-de-la-cola',
    pieza: 'cola',
    forma: 'hoja',
    en: [0, BASE + 0.5, 0],
    giro: [0, enGrados(puestas % SITIOS), 0],
    hoja: AGUJA_CON_ARO,
    grosor: 0.3,
    material: 'cobre',
    aparte: [0, 2.2, 0],
    turno: 0.75,
  },
  {
    id: 'aguja-de-la-cabeza',
    pieza: 'cabeza',
    forma: 'hoja',
    en: [0, BASE + 1, 0],
    giro: [0, enGrados(SACADAS % SITIOS), 0],
    hoja: AGUJA_MACIZA,
    grosor: 0.3,
    material: 'laca',
    aparte: [0, 4.2, 0],
    turno: 0.8,
  },
];

const RESTO: readonly Solido[] = [
  {
    id: 'placa-del-resto',
    pieza: 'resto',
    forma: 'caja',
    en: [0, 0, -POR_FUERA],
    mide: [6.2, 0.6, 3],
    material: 'papel',
    tono: 0.4,
    aparte: [0, 0.6, -1.2],
    turno: 0.9,
    impresos: [{ texto: '8 → 0', en: [0, 0], cuerpo: 2, letra: 'codigo' }],
  },
  {
    id: 'salto-del-resto',
    pieza: 'resto',
    forma: 'hilo',
    en: [-1.9, BASE + ARO.grosor, -ARO.a + 0.6],
    hasta: [1.9, BASE + ARO.grosor, -ARO.a + 0.6],
    radio: 0.16,
    arco: 1.5,
    material: 'oro',
    aparte: [0, 0.6, -1.2],
    turno: 0.92,
  },
];

/** Lo que se enciende con la pieza de la que se habla: el sitio que señala una aguja, y los dos que quedan por usar. */
function luces({ paso }: Estado): (solido: Solido) => number | undefined {
  const pieza = paso === null ? undefined : lamina.recorridos[0]?.pasos[paso]?.pieza;
  const senalado = new Map([
    ['cabeza', `sitio-${SACADAS % SITIOS}`],
    ['cola', `sitio-${PEDIDAS % SITIOS}`],
  ]).get(pieza ?? '');
  const sinUsar = `peticion-${SACADAS}`;
  return (solido) => {
    if (solido.id === senalado) return 0.4;
    return pieza !== undefined && solido.pieza === pieza && solido.id !== sinUsar ? 1 : undefined;
  };
}

export function montaje(estado: Estado): Montaje {
  const instante = instanteDe(estado);
  const luz = luces(estado);
  const conLuz = (solido: Solido): Solido => {
    const cuanta = luz(solido);
    return cuanta === undefined ? solido : { ...solido, luz: cuanta };
  };
  const fuera = Array.from(
    { length: PEDIDAS - instante.puestas },
    (_, lugar) => instante.puestas + 1 + lugar,
  );
  return {
    metros: 0.01,
    pose: { mira: [0, 0, -1.4], distancia: 54, grados: 0, altura: 54 },
    solidos: [
      ...ANILLO,
      ...[...enElAnillo(instante), ...fuera].map((peticion) => ficha(peticion, instante)),
      ...agujas(instante),
      ...RESTO,
    ].map(conLuz),
  };
}
