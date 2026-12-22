/**
 * Las partículas en tres objetos.
 *
 * A la izquierda están los circuitos que avisan, que son cosas de verdad y van de resina y silicio. Lo demás son
 * papeles: tres bandejas, una por objeto, cada una con su cola de ocho sitios. Nada une una bandeja con otra. Lo
 * único que pasa de una a otra son las fichas de los eventos, que van con luz. A la derecha, una lengüeta señala a
 * quién se está atendiendo.
 */
import type { Impreso, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

export interface Estado {
  readonly recorrido: 'una-inclinacion' | 'dos-a-la-vez';
  /** Paso del recorrido de la lámina en el que se está. `null` en reposo. */
  readonly paso: number | null;
}

export const INICIAL: Estado = { recorrido: 'una-inclinacion', paso: null };

type Quien = 'sensor' | 'integrador' | 'radio';
type Circuito = 'un-milisegundo' | 'conversion-lista' | 'letra-enviada';

interface Evento {
  /** El mismo `id` en dos pasos es el mismo recado, que va de un sitio a otro. */
  readonly id: string;
  readonly nombre: string;
  readonly esta: { readonly cola: Quien } | { readonly circuito: Circuito };
}

/** Lo que hay sobre la mesa en un paso. */
interface Instante {
  readonly eventos: readonly Evento[];
  readonly atiende: Quien | null;
  /** Si el integrador tiene ya apuntada la inclinación nueva. */
  readonly inclinado?: boolean;
  /** Si ya ha dado el paso. */
  readonly movidas?: boolean;
  readonly radio: 'libre' | 'enviando';
}

const NADA: Instante = { eventos: [], atiende: null, radio: 'libre' };
const en = (cola: Quien, id: string, nombre: string): Evento => ({ id, nombre, esta: { cola } });
const sale = (circuito: Circuito, id: string, nombre: string): Evento => ({ id, nombre, esta: { circuito } });
const LUEGO = { ...NADA, inclinado: true, movidas: true };

const UNA_MEDIDA = 'medida';
const UNA_LETRA = 'letra';

/** Uno por paso, en el orden de los recorridos de la lámina. */
const INSTANTES: Readonly<Record<Estado['recorrido'], readonly Instante[]>> = {
  'una-inclinacion': [
    { ...NADA, eventos: [en('sensor', 'despierta', 'TIEMPO')] },
    { ...NADA, atiende: 'sensor' },
    NADA,
    { ...NADA, eventos: [en('sensor', UNA_MEDIDA, 'CONVERTIDO')] },
    { ...NADA, eventos: [en('integrador', UNA_MEDIDA, 'INCLINACION')], atiende: 'sensor' },
    { ...NADA, atiende: 'integrador', inclinado: true },
    { ...LUEGO, atiende: 'integrador' },
    { ...LUEGO, eventos: [en('radio', 'foto', 'FOTO')], atiende: 'integrador' },
    { ...LUEGO, atiende: 'radio', radio: 'enviando' },
    { ...LUEGO, eventos: [en('radio', UNA_LETRA, 'ENVIADO')], radio: 'enviando' },
    { ...LUEGO, atiende: 'radio' },
  ],
  'dos-a-la-vez': [
    {
      ...NADA,
      eventos: [
        sale('conversion-lista', UNA_MEDIDA, 'CONVERTIDO'),
        sale('letra-enviada', UNA_LETRA, 'ENVIADO'),
      ],
      radio: 'enviando',
    },
    {
      ...NADA,
      eventos: [en('sensor', UNA_MEDIDA, 'CONVERTIDO'), sale('letra-enviada', UNA_LETRA, 'ENVIADO')],
      radio: 'enviando',
    },
    {
      ...NADA,
      eventos: [en('sensor', UNA_MEDIDA, 'CONVERTIDO'), en('radio', UNA_LETRA, 'ENVIADO')],
      radio: 'enviando',
    },
    {
      ...NADA,
      eventos: [en('sensor', UNA_MEDIDA, 'CONVERTIDO'), en('radio', UNA_LETRA, 'ENVIADO')],
      atiende: 'sensor',
      radio: 'enviando',
    },
    {
      ...NADA,
      eventos: [en('integrador', UNA_MEDIDA, 'INCLINACION'), en('radio', UNA_LETRA, 'ENVIADO')],
      atiende: 'sensor',
      radio: 'enviando',
    },
    {
      ...NADA,
      eventos: [en('radio', UNA_LETRA, 'ENVIADO')],
      atiende: 'integrador',
      inclinado: true,
      radio: 'enviando',
    },
    { ...NADA, atiende: 'radio', inclinado: true, radio: 'enviando' },
  ],
};

const FILA: Readonly<Record<Quien, number>> = { sensor: -7.5, integrador: 0, radio: 7.5 };
const NOMBRE: Readonly<Record<Quien, string>> = {
  sensor: 'el sensor',
  integrador: 'el integrador',
  radio: 'la radio',
};
const COLA_DE: Readonly<Record<Quien, string>> = {
  sensor: 'cola-del-sensor',
  integrador: 'cola-del-integrador',
  radio: 'cola-de-la-radio',
};
const QUIENES = ['sensor', 'integrador', 'radio'] as const;

const SUELO = 0.3;
const SITIOS = 8;
const HUECO = 1.5;
const COLA_X = -3.4;
const PRIMER_HUECO = COLA_X - ((SITIOS - 1) * HUECO) / 2;
const DENTRO_X = 9;

const impreso = (
  texto: string,
  cuerpo: number,
  letra: 'interfaz' | 'codigo' = 'interfaz',
): readonly Impreso[] => [{ texto, en: [0, 0], cuerpo, letra }];

const ficha = (id: string, pieza: string, texto: string, sitio: V3, ancho: number): Solido => ({
  id,
  pieza,
  forma: 'caja',
  en: sitio,
  mide: [ancho, 0.16, 1.5],
  material: 'papel',
  aparte: [0, 3, 0],
  turno: 0.3,
  impresos: impreso(texto, 0.8),
});

const OBJETOS: readonly Solido[] = QUIENES.flatMap((quien): readonly Solido[] => {
  const z = FILA[quien];
  const nombre = NOMBRE[quien];
  return [
    {
      id: `bandeja-${quien}`,
      pieza: quien,
      forma: 'vaso',
      en: [2, 0, z],
      mide: [25, 1, 5.4],
      pared: SUELO,
      material: 'carton',
    },
    {
      id: `nombre-${quien}`,
      pieza: quien,
      forma: 'caja',
      en: [-6, 0, z + 3.3],
      mide: [nombre.length * 0.55 + 1, 0.14, 1.2],
      material: 'papel',
      impresos: impreso(nombre, 0.9),
    },
    {
      id: `cola-${quien}`,
      pieza: COLA_DE[quien],
      forma: 'vaso',
      en: [PRIMER_HUECO, SUELO, z],
      mide: [1.4, 0.7, 2.6],
      pared: 0.12,
      material: 'papel',
      copias: { cuantas: [SITIOS, 1, 1], paso: [HUECO, 0, 0] },
      aparte: [0, 3, 0],
      turno: 0.5,
    },
  ];
});

const CIRCUITOS: Readonly<Record<Circuito, { readonly z: number; readonly texto: string }>> = {
  'un-milisegundo': { z: -7.5, texto: '1 ms' },
  'conversion-lista': { z: 0, texto: 'medida' },
  'letra-enviada': { z: 7.5, texto: 'letra' },
};
const CIRCUITOS_X = -18.5;

const PLACA: readonly Solido[] = [
  {
    id: 'placa',
    pieza: 'interrupciones',
    forma: 'caja',
    en: [CIRCUITOS_X, 0, 0],
    mide: [7.5, 0.5, 22],
    material: 'resina',
  },
  ...(['un-milisegundo', 'conversion-lista', 'letra-enviada'] as const).map((cual): Solido => ({
    id: `circuito-${cual}`,
    pieza: cual,
    forma: 'caja',
    en: [CIRCUITOS_X, 0.5, CIRCUITOS[cual].z],
    mide: [5, 1, 4.2],
    material: 'silicio',
    aparte: [0, 2.4, 0],
    turno: 0.8,
    impresos: [{ texto: CIRCUITOS[cual].texto, en: [0, 1.2], cuerpo: 1, tinta: 'claro' }],
  })),
];

/** Lo que solo toca el integrador: la inclinación que ha apuntado y dónde está cada partícula. */
const delIntegrador = ({ inclinado, movidas }: Instante): readonly Solido[] => [
  {
    ...ficha(
      'inclinacion',
      'ultima-inclinacion',
      inclinado === true ? '+3' : '0',
      [DENTRO_X - 3.6, SUELO, 0],
      2.6,
    ),
    ...(inclinado === true ? { luz: 0.6 } : {}),
  },
  {
    id: 'carril',
    pieza: 'posiciones',
    forma: 'caja',
    en: [DENTRO_X + 1.6, SUELO, 0],
    mide: [6.8, 0.14, 4],
    material: 'papel',
    aparte: [0, 3, 0],
    turno: 0.3,
  },
  ...[0, 1, 2, 3].map((cual): Solido => ({
    id: `particula-${String(cual)}`,
    pieza: 'posiciones',
    forma: 'esfera',
    en: [DENTRO_X - 1 + cual * 1.4 + (movidas === true ? 0.9 : 0), SUELO + 0.14, -1.2 + cual * 0.8],
    mide: [0.7, 0.7, 0.7],
    material: 'dato',
    luz: 0.8,
    aparte: [0, 4, 0],
    turno: 0.2,
  })),
];

/** Los dos estados de la radio. Está levantado el que toca. */
const deLaRadio = ({ radio }: Instante): readonly Solido[] =>
  (
    [
      ['libre', 'libre', DENTRO_X - 2.6],
      ['enviando', 'enviando', DENTRO_X + 2.4],
    ] as const
  ).map(([cual, texto, x]): Solido => ({
    ...ficha(`estado-${cual}`, cual, texto, [x, SUELO, FILA.radio], 4.6),
    mide: [4.6, radio === cual ? 1.1 : 0.16, 2.4],
    tono: radio === cual ? 0.2 : -0.2,
  }));

const delSensor: Solido = ficha('pide-medida', 'sensor', 'cada 10 ms', [DENTRO_X, SUELO, FILA.sensor], 6);

const REPARTIDOR_X = 18.5;

const repartidor = ({ atiende }: Instante): readonly Solido[] => [
  {
    id: 'guia',
    pieza: 'repartidor',
    forma: 'caja',
    en: [REPARTIDOR_X, 0, 0],
    mide: [4.4, 0.3, 21],
    material: 'carton',
    tono: 0.2,
  },
  {
    // Sin nadie a quien atender se queda arriba, que es por donde empieza a mirar.
    id: 'lengueta',
    pieza: 'repartidor',
    forma: 'caja',
    en: [REPARTIDOR_X - 1, 0.3, atiende === null ? -11.5 : FILA[atiende]],
    mide: [5.4, 0.5, 2.6],
    material: 'papel',
    aparte: [0, 2, 0],
    turno: 0.9,
    impresos: impreso(atiende === null ? 'mira' : 'atiende', 0.95),
  },
];

const sitioDe = ({ esta }: Evento): V3 =>
  'cola' in esta
    ? [PRIMER_HUECO, SUELO + 0.75, FILA[esta.cola]]
    : [CIRCUITOS_X, 1.6, CIRCUITOS[esta.circuito].z - 0.8];

const evento = (cual: Evento): Solido => {
  const [x, y, z] = sitioDe(cual);
  const ancho = cual.nombre.length * 0.62 + 0.8;
  const enCola = 'cola' in cual.esta;
  return {
    id: `evento-${cual.id}`,
    pieza: enCola && 'cola' in cual.esta ? COLA_DE[cual.esta.cola] : 'interrupciones',
    forma: 'caja',
    // En la cola asoma hacia la derecha desde su hueco, para que se lea entero.
    en: [enCola ? x + ancho / 2 - 0.7 : x, y, z],
    mide: [ancho, 0.2, 1.4],
    material: 'dato',
    luz: 1,
    aparte: [0, 5, 0],
    turno: 0,
    impresos: impreso(cual.nombre, 0.85, 'codigo'),
  };
};

export function montaje({ recorrido, paso }: Estado): Montaje {
  const ahora = (paso === null ? undefined : INSTANTES[recorrido][paso]) ?? NADA;
  return {
    metros: 0.01,
    pose: { mira: [0, 0.5, 0], distancia: 84, grados: -8, altura: 56 },
    solidos: [
      ...PLACA,
      ...OBJETOS,
      delSensor,
      ...delIntegrador(ahora),
      ...deLaRadio(ahora),
      ...repartidor(ahora),
      ...ahora.eventos.map(evento),
    ],
  };
}
