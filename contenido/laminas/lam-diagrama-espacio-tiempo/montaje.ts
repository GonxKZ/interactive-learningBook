/**
 * Las tres máquinas suben por la misma escalera, cada una por su alfombra y con su pasamanos. Un suceso está en el
 * peldaño de su marca de Lamport, que es el más bajo que deja por debajo todo lo que ocurrió antes que él: siguiendo los
 * hilos siempre se sube. Al lado de su nombre está su vector, con una columna por máquina.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe, tarjeta } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

const MAQUINAS = ['norte', 'sur', 'este'] as const;
type Maquina = (typeof MAQUINAS)[number];
interface Suceso {
  readonly id: string;
  readonly en: Maquina;
  readonly nombre: string;
  readonly marca: number;
  readonly vector: readonly [number, number, number];
}

/** Lo que imprime `ver.py tabla`. */
const SUCESOS = [
  { id: 'norte/pregunta', en: 'norte', nombre: 'pregunta', marca: 1, vector: [1, 0, 0] },
  { id: 'norte/envio', en: 'norte', nombre: 'sale', marca: 2, vector: [2, 0, 0] },
  { id: 'norte/errata', en: 'norte', nombre: 'errata', marca: 3, vector: [3, 0, 0] },
  { id: 'sur/llegada', en: 'sur', nombre: 'llega', marca: 3, vector: [2, 1, 0] },
  { id: 'sur/respuesta', en: 'sur', nombre: 'contesta', marca: 4, vector: [2, 2, 0] },
  { id: 'sur/envio', en: 'sur', nombre: 'sale', marca: 5, vector: [2, 3, 0] },
  { id: 'este/foto', en: 'este', nombre: 'foto', marca: 1, vector: [0, 0, 1] },
  { id: 'este/llegada', en: 'este', nombre: 'llega', marca: 6, vector: [2, 3, 2] },
  { id: 'este/gracias', en: 'este', nombre: 'gracias', marca: 7, vector: [2, 3, 3] },
] as const satisfies readonly Suceso[];
type Cual = (typeof SUCESOS)[number]['id'];
/** El último peldaño es el de la marca mayor. */
const PELDANOS = Math.max(...SUCESOS.map(({ marca }) => marca));
/** De qué suceso a cuál se puede ir de un paso: el siguiente de la misma máquina, o la llegada de lo que se manda. */
const PASOS: readonly (readonly [de: Cual, a: Cual])[] = [
  ['norte/pregunta', 'norte/envio'],
  ['norte/envio', 'norte/errata'],
  ['norte/envio', 'sur/llegada'],
  ['sur/llegada', 'sur/respuesta'],
  ['sur/respuesta', 'sur/envio'],
  ['sur/envio', 'este/llegada'],
  ['este/foto', 'este/llegada'],
  ['este/llegada', 'este/gracias'],
];

export interface Estado {
  /** Los sucesos encendidos, por el orden en que se pasa por ellos. */
  readonly vistos: readonly Cual[];
  /** Dónde está la bola que sigue el camino. */
  readonly aqui: Cual | null;
  /** Dos vectores que se comparan, casilla a casilla. */
  readonly compara?: readonly [Cual, Cual];
}

export const REPOSO: Estado = { vistos: [], aqui: null };
const CAMINO = [
  'norte/pregunta',
  'norte/envio',
  'sur/llegada',
  'sur/respuesta',
  'sur/envio',
  'este/llegada',
  'este/gracias',
] as const;
const hasta = (aqui: (typeof CAMINO)[number]): Estado => ({
  aqui,
  vistos: CAMINO.slice(0, CAMINO.indexOf(aqui) + 1),
});
export const estadoDelPaso = pasosDe<Estado>({
  'de-la-pregunta-a-las-gracias': [
    hasta('norte/pregunta'),
    hasta('norte/envio'),
    hasta('sur/llegada'),
    hasta('sur/envio'),
    hasta('este/llegada'),
    hasta('este/gracias'),
  ],
  'la-errata-se-queda-sola': [
    { aqui: 'norte/errata', vistos: ['norte/errata'] },
    { aqui: 'norte/errata', vistos: ['norte/errata', 'norte/envio', 'sur/llegada'] },
    { aqui: null, vistos: [], compara: ['norte/errata', 'sur/respuesta'] },
  ],
}) satisfies EstadoDelPaso<Estado>;

const FONDO = 2.45;
const ALTO = 1.1;
const CARRIL = 15.9;
const ANCHO = 14.1;
/** El pasamanos de cada máquina sube por la izquierda de su alfombra, y los mensajes salen por la derecha. */
const PASAMANOS = -ANCHO / 2 + 0.7;
const SALIDA = ANCHO / 2 - 0.35;
/** A qué altura sobre el peldaño va el pasamanos: tiene que pasar por encima del canto de los que sube. */
const POSTE = 0.95;
/** Lo que sobresale la escalera por la izquierda, donde van los números. */
const NUMEROS = 2.8;
const IZQUIERDA = -CARRIL - ANCHO / 2 - NUMEROS;
const DERECHA = CARRIL + ANCHO / 2 + 0.8;
const ALFOMBRA = 0.07;
/** El nombre va en un letrero echado hacia atrás, para que se lea de frente. */
const LETRERO = { ancho: 7.1, fondo: 2, echado: 24, x: -2.3 } as const;
/** Una columna del vector. Mide lo que cuenta, y con un cero no levanta nada. */
const COLUMNA = { ancho: 1.55, fondo: 1.8, desde: 2.2, paso: 1.68, porUno: 0.25, suelo: 0.1 } as const;

const enX = (maquina: Maquina): number => (MAQUINAS.indexOf(maquina) - 1) * CARRIL;
const enZ = (peldano: number): number => ((PELDANOS + 1) / 2 - peldano) * FONDO;
const enY = (peldano: number): number => peldano * ALTO;

const peldanos = (): readonly Solido[] =>
  Array.from({ length: PELDANOS }, (_, i) => {
    const peldano = i + 1;
    const medio = (IZQUIERDA + DERECHA) / 2;
    return caja(
      `peldano-${String(peldano)}`,
      'escalera',
      [medio, 0, enZ(peldano)],
      [DERECHA - IZQUIERDA, enY(peldano), FONDO],
      'papel',
      { impresos: [letra(String(peldano), 1.9, [IZQUIERDA + NUMEROS / 2 - medio, 0])] },
    );
  });

/** Una alfombra que sube por la escalera, y al pie, el nombre de su máquina. */
function alfombra(maquina: Maquina): readonly Solido[] {
  const x = enX(maquina);
  return [
    ...Array.from({ length: PELDANOS }, (_, i) => {
      const peldano = i + 1;
      return [
        caja(
          `alfombra-${maquina}-${String(peldano)}`,
          maquina,
          [x, enY(peldano), enZ(peldano)],
          [ANCHO, ALFOMBRA, FONDO],
          'carton',
        ),
        caja(
          `caida-${maquina}-${String(peldano)}`,
          maquina,
          [x, enY(peldano - 1), enZ(peldano) + (FONDO + ALFOMBRA) / 2],
          [ANCHO, ALTO, ALFOMBRA],
          'carton',
        ),
      ];
    }).flat(),
    tarjeta(
      `nombre-${maquina}`,
      maquina,
      [x, 0.45, enZ(1) + FONDO / 2 + 1.25],
      { renglones: [maquina], cuerpo: 1.7, ancho: ANCHO, fondo: 2.1, grosor: 0.2, letra: 'interfaz' },
      { giro: [LETRERO.echado, 0, 0] },
    ),
  ];
}

const SE_LEVANTA = { aparte: [0, 1, 0], turno: 0.6 } as const;

/** El letrero con el nombre a la izquierda y el vector a la derecha. */
function suceso(
  { id, en, nombre, marca, vector }: Suceso,
  { vistos, aqui, compara }: Estado,
): readonly Solido[] {
  const [x, y, z] = [enX(en), enY(marca) + ALFOMBRA, enZ(marca)];
  const esUno = (cual: Cual): boolean => cual === id;
  const seCompara = compara?.some(esUno) === true;
  const otro = SUCESOS.find((uno) => seCompara && compara.includes(uno.id) && uno.id !== id);
  const seEstaAqui = aqui === id;
  return [
    caja(`letrero-${id}`, id, [x + LETRERO.x, y + 0.42, z], [LETRERO.ancho, 0.2, LETRERO.fondo], 'papel', {
      ...SE_LEVANTA,
      giro: [LETRERO.echado, 0, 0],
      luz: seEstaAqui ? 1 : seCompara || vistos.some(esUno) ? 0.35 : 0,
      impresos: [letra(nombre, 1.4, [0, 0], { letra: 'interfaz' })],
    }),
    ...vector.map((cuantos, i) =>
      caja(
        `vector-${id}/${String(i)}`,
        id,
        [x + COLUMNA.desde + i * COLUMNA.paso, y, z],
        [COLUMNA.ancho, COLUMNA.suelo + cuantos * COLUMNA.porUno, COLUMNA.fondo],
        cuantos === 0 ? 'papel' : 'aluminio',
        {
          ...SE_LEVANTA,
          // Al comparar se enciende la casilla en la que gana cada uno.
          luz: seCompara ? (cuantos > (otro?.vector[i] ?? 0) ? 1 : 0) : seEstaAqui ? 1 : 0,
          impresos: [letra(String(cuantos), 1.65)],
        },
      ),
    ),
    poste(`poste-${id}`, id, [x + PASAMANOS, y, z]),
  ];
}

const poste = (id: string, pieza: string, en: V3): Solido => ({
  id,
  pieza,
  forma: 'cilindro',
  en,
  mide: [0.28, POSTE - ALFOMBRA, 0.28],
  material: 'cobre',
  ...SE_LEVANTA,
});

const buscar = (cual: Cual): Suceso | undefined => SUCESOS.find(({ id }) => id === cual);
/** Donde está un suceso en el pasamanos de su máquina. */
const enElPasamanos = ({ en, marca }: Suceso, x: number = PASAMANOS): V3 => [
  enX(en) + x,
  enY(marca) + POSTE,
  enZ(marca),
];

/** Los hilos que unen cada suceso con el siguiente. Los que se han seguido son del suceso al que han llevado. */
const hilos = ({ vistos, aqui }: Estado): readonly Solido[] =>
  PASOS.flatMap(([de, a]) => {
    const [uno, otro] = [buscar(de), buscar(a)];
    if (uno === undefined || otro === undefined) return [];
    const esMensaje = uno.en !== otro.en;
    const seguido = vistos.includes(de) && vistos.includes(a);
    const suya = seguido && aqui !== null ? aqui : esMensaje ? de : uno.en;
    const sale = enElPasamanos(uno, esMensaje ? SALIDA : PASAMANOS);
    return [
      ...(esMensaje ? [poste(`salida-${de}`, de, [sale[0], sale[1] - POSTE + ALFOMBRA, sale[2]])] : []),
      ...flecha(
        `hilo-${de}-${a}`,
        suya,
        sale,
        enElPasamanos(otro),
        { arco: esMensaje ? 0.9 : 0, radio: esMensaje ? 0.17 : 0.14 },
        { ...SE_LEVANTA, luz: seguido ? 1 : 0 },
      ),
    ];
  });

/** La bola que sigue el camino, sobre el pasamanos. */
function bola({ aqui }: Estado): readonly Solido[] {
  const donde = aqui === null ? undefined : buscar(aqui);
  if (donde === undefined) return [];
  const [x, y, z] = enElPasamanos(donde);
  return [
    {
      id: 'la-bola',
      forma: 'esfera',
      en: [x, y - 0.5, z],
      mide: [1.1, 1.1, 1.1],
      material: 'dato',
      luz: 1,
      ...SE_LEVANTA,
    },
  ];
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...peldanos(),
  ...MAQUINAS.flatMap(alfombra),
  ...SUCESOS.flatMap((uno) => suceso(uno, estado)),
  ...hilos(estado),
  ...bola(estado),
];

const MIRAR = { grados: -10, altura: 49 } as const;
/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { pose: POSE } = conCamara(solidosDe(REPOSO), MIRAR);

export function montaje(estado: Estado): Montaje {
  return { ...conCamara(solidosDe(estado), MIRAR), pose: POSE };
}
