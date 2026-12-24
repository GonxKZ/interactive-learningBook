/**
 * Los 16 bytes de la variante, y encima lo que se le va guardando, por capas. Cada valor espera al fondo, en una grada, y
 * al asignarse baja y se posa en sus bytes. El 9 solo tapa cuatro, así que del 1.5 queda la mitad a la vista: ahí se ve
 * que nadie ha barrido. Al separar las capas sale lo que había debajo.
 *
 * Los bytes los calcula `bytesDe` a partir de los tres valores, con el orden de un x86-64.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe, tarjeta } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

const PASO = 2.2;
const SUELO = 0.6;
const CAPA = 0.75;
const FONDO = 2.5;
const INDICE = 8;

type Cual = 'siete' | 'uno-y-medio' | 'nueve';

interface Guardado {
  readonly cual: Cual;
  readonly escrito: string;
  readonly alternativa: 0 | 1;
  readonly bytes: readonly string[];
}

function bytesDe(valor: number, tipo: 'int32' | 'double'): readonly string[] {
  const vista = new DataView(new ArrayBuffer(tipo === 'int32' ? 4 : 8));
  if (tipo === 'int32') vista.setInt32(0, valor, true);
  else vista.setFloat64(0, valor, true);
  return Array.from({ length: vista.byteLength }, (_, i) => vista.getUint8(i).toString(16).padStart(2, '0'));
}

const GUARDADOS: readonly Guardado[] = [
  { cual: 'siete', escrito: 'v = 7', alternativa: 0, bytes: bytesDe(7, 'int32') },
  { cual: 'uno-y-medio', escrito: 'v = 1.5', alternativa: 1, bytes: bytesDe(1.5, 'double') },
  { cual: 'nueve', escrito: 'v = 9', alternativa: 0, bytes: bytesDe(9, 'int32') },
];

export interface Estado {
  /** Cuántos valores se han escrito ya, y a cuántos les ha seguido su índice. */
  readonly valores: 0 | 1 | 2 | 3;
  readonly indices: 0 | 1 | 2 | 3;
  readonly enciende: 'valor' | 'indice' | 'siguientes' | null;
}

export const REPOSO: Estado = { valores: 3, indices: 3, enciende: null };

export const estadoDelPaso = pasosDe<Estado>({
  'tres-asignaciones': [
    { valores: 1, indices: 0, enciende: 'valor' },
    { valores: 1, indices: 1, enciende: 'indice' },
    { valores: 2, indices: 1, enciende: 'valor' },
    { valores: 2, indices: 2, enciende: 'siguientes' },
    { valores: 3, indices: 2, enciende: 'valor' },
    { valores: 3, indices: 2, enciende: 'siguientes' },
    { valores: 3, indices: 3, enciende: 'indice' },
  ],
}) satisfies EstadoDelPaso<Estado>;

const enX = (byte: number): number => (byte - 7.5) * PASO;
/** El centro de los bytes que van de uno a otro, los dos incluidos. */
const entre = (primero: number, ultimo: number): number => (enX(primero) + enX(ultimo)) / 2;
const anchoDe = (cuantos: number): number => cuantos * PASO - 0.12;

const TROZOS = [
  { id: 'primeros', de: 0, a: 3 },
  { id: 'siguientes', de: 4, a: 7 },
  { id: 'indice', de: INDICE, a: INDICE },
  { id: 'relleno', de: 9, a: 15 },
] as const;
const trozoDe = (byte: number): string =>
  `bytes/${TROZOS.find(({ de, a }) => byte >= de && byte <= a)?.id ?? 'relleno'}`;

/** La memoria: una losa por trozo, con el número del primer byte y el del último en el borde que asoma por delante. */
const MEMORIA: readonly Solido[] = [
  caja('losa', 'bytes', [0, 0, 0.7], [16 * PASO + 0.1, SUELO / 2, FONDO + 2.6], 'carton', { tono: -0.5 }),
  ...TROZOS.map(({ id, de, a }) =>
    caja(
      `losa-${id}`,
      `bytes/${id}`,
      [entre(de, a), SUELO / 2, 0.7],
      [anchoDe(a - de + 1), SUELO / 2, FONDO + 1.6],
      id === 'indice' ? 'cobre' : 'carton',
      {
        tono: id === 'relleno' ? -0.3 : 0.1,
        impresos: [...new Set([de, a])].map((byte) =>
          letra(String(byte), 1.7, [enX(byte) - entre(de, a), FONDO / 2 + 0.12]),
        ),
      },
    ),
  ),
];

/** La grada en la que espera cada valor. La que está delante es la del que se guarda primero. */
const grada = (turno: number): V3 => [0, 0.7 + turno * 1.1, -4.6 - turno * 3];

const GRADAS: readonly Solido[] = GUARDADOS.flatMap(({ cual, escrito, alternativa, bytes }, turno) => {
  const [, alto, z] = grada(turno);
  const aparte: V3 = [0, 0, -3.4];
  return [
    caja(`grada-${cual}`, `guarda/${cual}`, [0, 0, z], [16 * PASO + 0.1, alto, 2.9], 'carton', {
      tono: -0.2 + turno * 0.12,
      // Lo que lleva cada ficha está también escrito debajo, para que se pueda leer cuando la ficha ya ha bajado.
      impresos: [
        ...bytes.map((texto, i) => letra(texto, 1.42, [enX(i), 0])),
        letra(String(alternativa), 1.42, [enX(INDICE), 0]),
      ],
      aparte,
      turno: 0,
    }),
    tarjeta(
      `letrero-${cual}`,
      `guarda/${cual}`,
      [entre(9, 15), alto, z],
      { renglones: [escrito], cuerpo: 1.7, ancho: anchoDe(6.4), fondo: 2.4, grosor: 0.2 },
      { aparte, turno: 0 },
    ),
  ];
});

const esValor = (byte: number): boolean => byte !== INDICE;

/** Las fichas de un valor: arriba en su grada, o posadas en sus bytes sobre lo que ya hubiera. */
function fichasDe(turno: number, { valores, indices, enciende }: Estado): readonly Solido[] {
  const guardado = GUARDADOS[turno];
  if (guardado === undefined) return [];
  const { cual, bytes, alternativa } = guardado;
  const debajo = (byte: number): number =>
    GUARDADOS.slice(0, turno).filter((otro) => !esValor(byte) || byte < otro.bytes.length).length;
  const arribaDelTodo = (byte: number): boolean =>
    !GUARDADOS.slice(turno + 1, esValor(byte) ? valores : indices).some(
      (otro) => !esValor(byte) || byte < otro.bytes.length,
    );
  const ficha = (byte: number, texto: string): Solido => {
    const puesta = turno < (esValor(byte) ? valores : indices);
    const [, alto, z] = grada(turno);
    const capas = debajo(byte);
    const seVe = puesta && arribaDelTodo(byte);
    const ultimo = turno === valores - 1;
    const luce =
      seVe &&
      ((enciende === 'valor' && ultimo && esValor(byte)) ||
        (enciende === 'indice' && !esValor(byte)) ||
        (enciende === 'siguientes' && byte >= 4 && byte <= 7));
    return caja(
      `${cual}/${String(byte)}`,
      // Posada y a la vista es el byte; enterrada, esperando o recién escrita, es el valor.
      seVe && !(enciende === 'valor' && ultimo) ? trozoDe(byte) : `guarda/${cual}`,
      puesta ? [enX(byte), SUELO + capas * CAPA, 0] : [enX(byte), alto, z],
      [PASO - 0.12, CAPA - 0.05, FONDO - 0.1],
      byte === INDICE ? 'cobre' : 'papel',
      {
        impresos: [letra(texto, 1.55)],
        tono: byte === INDICE ? 0.2 : turno === 1 ? -0.35 : 0.3,
        luz: luce ? 1 : 0,
        aparte: puesta ? [0, 0.4 + capas * 2.3, 0] : [0, 0, -3.4],
        turno: puesta ? 0.4 : 0,
      },
    );
  };
  return [...bytes.map((texto, i) => ficha(i, texto)), ficha(INDICE, String(alternativa))];
}

/** Lo que se lee de los bytes con el índice que hay. Sin un índice que valga no se puede leer nada. */
function lectura({ valores, indices, enciende }: Estado): readonly Solido[] {
  const guardado = GUARDADOS[indices - 1];
  if (guardado === undefined || indices !== valores) return [];
  const { bytes, alternativa, escrito } = guardado;
  const z = FONDO / 2 + 3.9;
  const mide = bytes.length;
  const luce = enciende === 'indice' ? 0.45 : 0;
  return [
    // Justo del ancho de los bytes que se leen, ni más ni menos.
    caja('lectura', 'bytes/indice', [entre(0, mide - 1), 0, z], [anchoDe(mide), 0.35, 2.3], 'papel', {
      impresos: [letra(`${alternativa === 0 ? 'int32_t' : 'double'} ${escrito.slice('v = '.length)}`, 1.52)],
      luz: luce,
      aparte: [0, 0, 1.5],
      turno: 0.2,
    }),
    ...flecha(
      'como-se-lee',
      'bytes/indice',
      [enX(INDICE), SUELO, FONDO / 2 + 1.55],
      [enX(mide - 1) + 0.6, 0.4, z],
      { arco: 0.15 },
      { luz: enciende === 'indice' ? 1 : 0.2, aparte: [0, 0, 1.5], turno: 0.2 },
    ),
  ];
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...MEMORIA,
  ...GRADAS,
  ...GUARDADOS.flatMap((_, turno) => fichasDe(turno, estado)),
  ...lectura(estado),
];

const { metros, pose } = conCamara(solidosDe(REPOSO), { grados: -8, altura: 50 });

export const montaje = (estado: Estado): Montaje => ({ metros, pose, solidos: solidosDe(estado) });
