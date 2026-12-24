/**
 * El valor, en medio. A la izquierda, lo que su dueña puede hacer con él, y en cada camino una barrera que baja mientras
 * el préstamo no lo permite, con el error que da rustc. A la derecha, los préstamos, enchufados o no. Delante, el
 * programa: el tramo de cobre es lo que dura el préstamo, y el peón, el punto en el que estamos.
 *
 * Los códigos son los que da rustc 1.98 con esas tres órdenes entre `r = …` y el último uso de `r`.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { bandeja, caja, conCamara, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Impreso, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

type Accion = 'usar' | 'cambiar' | 'mover-o-destruir';

export interface Estado {
  /** El préstamo es un `&mut`. Si no, son dos `&`. */
  readonly exclusivo: boolean;
  /** Ya ha pasado su último uso. */
  readonly acabado: boolean;
  readonly mira?: Accion | 'prestamo' | 'tramo';
}

const MIRANDO: Estado = { exclusivo: false, acabado: false };
const CAMBIANDO: Estado = { exclusivo: true, acabado: false };
export const REPOSO: Estado = MIRANDO;

const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'con-gente-mirando': [
    { ...MIRANDO, mira: 'prestamo' },
    { ...MIRANDO, mira: 'usar' },
    { ...MIRANDO, mira: 'cambiar' },
    { ...MIRANDO, mira: 'mover-o-destruir' },
    { ...MIRANDO, acabado: true, mira: 'tramo' },
  ],
  'con-alguien-cambiando': [
    { ...CAMBIANDO, mira: 'prestamo' },
    { ...CAMBIANDO, mira: 'usar' },
    { ...CAMBIANDO, acabado: true, mira: 'tramo' },
  ],
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

const SUELO = 0.4;
/** Las tres filas de arriba. En cada una hay un camino de la dueña, y por el otro lado, un préstamo. */
const FILAS = [-6.6, -3.1, 0.4] as const;
const FONDO = 2.5;
const X = { orden: -9.9, error: -3.75, barrera: -1.3, valor: 1.65, prestamo: 9.7 } as const;
const ANCHO = { orden: 8.9, error: 3.3, valor: 4.4, prestamo: 6.8 } as const;
const DEL_VALOR = [X.valor - ANCHO.valor / 2, X.valor + ANCHO.valor / 2] as const;

const enClaro = (texto: string, cuerpo: number): Impreso => letra(texto, cuerpo, [0, 0], { tinta: 'claro' });

const NUMEROS = [7, 8, 9] as const;

function elValor({ mira }: Estado): readonly Solido[] {
  const nombre = caja('valor-nombre', 'valor', [X.valor, SUELO, -7.2], [ANCHO.valor, 0.35, 1.9], 'cobre', {
    impresos: [letra('notas', 1.1)],
    aparte: [0, 1.5, 0],
    turno: 0.2,
  });
  const numeros = NUMEROS.map((n, i) =>
    caja(
      `valor-${String(n)}`,
      'valor',
      [X.valor, SUELO, -4.75 + i * 2.55],
      [ANCHO.valor, 0.9, 2.45],
      'papel',
      { impresos: [letra(String(n), 1.6)], luz: mira === 'usar' ? 0.25 : 0, aparte: [0, 1.5, 0], turno: 0.2 },
    ),
  );
  return [
    bandeja('valor-bandeja', 'valor', [nombre, ...numeros], { margen: 0.35, grosor: SUELO }),
    nombre,
    ...numeros,
  ];
}

/** Lo que dice rustc de cada cosa que intenta la dueña. Nada, si puede. */
const ORDENES: Readonly<
  Record<Accion, { readonly dice: string; readonly conRef: string; readonly conMut: string }>
> = {
  usar: { dice: 'notas.len()', conRef: '', conMut: 'E0502' },
  cambiar: { dice: 'notas.push(10)', conRef: 'E0502', conMut: 'E0499' },
  'mover-o-destruir': { dice: 'drop(notas)', conRef: 'E0505', conMut: 'E0505' },
};
const ACCIONES: readonly Accion[] = ['usar', 'cambiar', 'mover-o-destruir'];

/** Una orden de la dueña, su camino y su barrera. Lo que no puede hacer se queda en la barrera. */
function camino(accion: Accion, { exclusivo, acabado, mira }: Estado): readonly Solido[] {
  const z = FILAS[ACCIONES.indexOf(accion)] ?? 0;
  const { dice, conRef, conMut } = ORDENES[accion];
  const error = acabado ? '' : exclusivo ? conMut : conRef;
  const cerrado = error !== '';
  const viva = mira === accion;
  const largo = DEL_VALOR[0] - 0.4 - (X.orden - ANCHO.orden / 2);
  return [
    caja(
      `${accion}-camino`,
      accion,
      [X.orden - ANCHO.orden / 2 + largo / 2, 0, z],
      [largo, SUELO, FONDO + 0.4],
      'carton',
      { tono: -0.1 },
    ),
    caja(`${accion}-orden`, accion, [X.orden, SUELO, z], [ANCHO.orden, 0.7, FONDO], 'papel', {
      impresos: [letra(dice, 0.95)],
      luz: viva ? 1 : 0,
      aparte: [0, 1.2, 0],
      turno: 0.5,
    }),
    caja(
      `${accion}-error`,
      accion,
      [X.error, SUELO, z + 0.45],
      [ANCHO.error, cerrado ? 0.3 : 0.05, FONDO - 0.9],
      cerrado ? 'papel' : 'carton',
      {
        impresos: cerrado ? [letra(error, 1)] : [],
        luz: viva && cerrado ? 0.6 : 0,
        aparte: [0.3, 0.7, 0],
        turno: 0.6,
      },
    ),
    caja(`${accion}-poste`, accion, [X.barrera, SUELO, z - FONDO / 2], [0.6, 1.2, 0.6], 'resina'),
    // Subida es una caja de pie, y bajada, la misma, tumbada hacia quien mira.
    caja(
      `${accion}-barrera`,
      accion,
      [X.barrera, SUELO + 0.95, z - FONDO / 2],
      [0.5, FONDO + 0.2, 0.4],
      'cobre',
      { giro: [cerrado ? 90 : 12, 0, 0], luz: viva && cerrado ? 1 : 0 },
    ),
    ...flecha(
      `${accion}-va`,
      accion,
      [X.orden + ANCHO.orden / 2 - 0.4, SUELO + 0.7, z - 0.8],
      cerrado ? [X.barrera - 0.35, SUELO + 1.1, z - 0.8] : [DEL_VALOR[0] + 0.3, SUELO + 0.9, z - 0.8],
      { tendida: viva, arco: 0.8, radio: 0.12 },
    ),
  ];
}

/** Un préstamo, enchufado al valor o apartado. */
function prestamo(
  id: string,
  pieza: 'compartidos' | 'exclusivo',
  fila: number,
  { puesto, luz }: { readonly puesto: boolean; readonly luz: number },
): readonly Solido[] {
  const z = FILAS[fila] ?? 0;
  const mut = pieza === 'exclusivo';
  const x = X.prestamo + (puesto ? 0 : 0.7);
  const alto = puesto ? 0.7 : 0.25;
  return [
    caja(id, pieza, [x, SUELO, z], [ANCHO.prestamo, alto, FONDO], mut ? 'resina' : 'papel', {
      impresos: [mut ? enClaro('&mut notas', 0.98) : letra('&notas', 1.1)],
      luz,
      aparte: [0.6, 1.2, 0],
      turno: 0.4,
    }),
    ...flecha(
      `${id}-enchufe`,
      pieza,
      [x - ANCHO.prestamo / 2 + 0.15, SUELO + alto, z],
      [DEL_VALOR[1] - 0.5, SUELO + 0.9, z * 0.72 - 0.6],
      { tendida: puesto, arco: 1.1, radio: mut ? 0.2 : 0.11 },
      { luz: puesto ? Math.max(luz, 0.3) : 0 },
    ),
  ];
}

function losPrestamos({ exclusivo, acabado, mira }: Estado): readonly Solido[] {
  const luz = mira === 'prestamo' ? 1 : 0;
  const deRef = { puesto: !exclusivo && !acabado, luz: exclusivo ? 0 : luz };
  const suyos = [
    ...prestamo('ref-1', 'compartidos', 0, deRef),
    ...prestamo('ref-2', 'compartidos', 1, deRef),
    ...prestamo('mut', 'exclusivo', 2, { puesto: exclusivo && !acabado, luz: exclusivo ? luz : 0 }),
  ];
  return [
    caja(
      'prestamos-suelo',
      'prestamos',
      [X.prestamo + 0.35, 0, FILAS[1]],
      [ANCHO.prestamo + 1.5, SUELO, FILAS[2] - FILAS[0] + FONDO + 0.7],
      'carton',
    ),
    ...suyos,
  ];
}

/** El programa. El peón está entre el préstamo y su último uso, o ya detrás. */
const LINEA = {
  z: 4.9,
  desde: X.orden - ANCHO.orden / 2,
  hasta: X.prestamo + 0.35 + (ANCHO.prestamo + 1.5) / 2,
} as const;
const PRESTA = { x: LINEA.desde + 5.6, ancho: 10.6 } as const;
const USA = { x: 2.6, ancho: 7.1 } as const;
const FIN_DEL_TRAMO = USA.x + USA.ancho / 2 + 0.25;
const PEON = { antes: (PRESTA.x + PRESTA.ancho / 2 + USA.x - USA.ancho / 2) / 2, despues: 9 } as const;

function elPrograma({ exclusivo, acabado, mira }: Estado): readonly Solido[] {
  const luz = mira === 'tramo' ? 1 : 0;
  const x = acabado ? PEON.despues : PEON.antes;
  const y = SUELO + 0.12;
  const linea = (id: string, en: V3, ancho: number, dice: string, luzDeEsta = 0): Solido =>
    caja(`linea-${id}`, 'hasta-cuando', en, [ancho, 0.5, FONDO], 'papel', {
      impresos: [letra(dice, 1.17)],
      luz: luzDeEsta,
      aparte: [0, 1, 0.6],
      turno: 0.7,
    });
  return [
    caja(
      'programa-suelo',
      'hasta-cuando',
      [(LINEA.desde + LINEA.hasta) / 2, 0, LINEA.z],
      [LINEA.hasta - LINEA.desde, SUELO, FONDO + 0.9],
      'carton',
    ),
    caja(
      'programa-tramo',
      'hasta-cuando',
      [(LINEA.desde + FIN_DEL_TRAMO) / 2, SUELO, LINEA.z],
      [FIN_DEL_TRAMO - LINEA.desde, 0.12, FONDO + 0.5],
      'cobre',
      { luz: acabado ? 0 : luz * 0.6 },
    ),
    linea('presta', [PRESTA.x, y, LINEA.z], PRESTA.ancho, exclusivo ? 'r = &mut notas' : 'r = &notas'),
    linea('usa', [USA.x, y, LINEA.z], USA.ancho, exclusivo ? 'r.push(4)' : 'r.len()', luz),
    linea('llave', [LINEA.hasta - 1.4, SUELO, LINEA.z], 2, '}'),
    {
      id: 'peon-base',
      pieza: 'hasta-cuando',
      forma: 'cilindro',
      en: [x, y, LINEA.z],
      mide: [1.3, 0.9, 1.3],
      material: 'laca',
      luz,
    },
    {
      id: 'peon-cabeza',
      pieza: 'hasta-cuando',
      forma: 'esfera',
      en: [x, y + 0.85, LINEA.z],
      mide: [1, 1, 1],
      material: 'laca',
      luz,
    },
  ];
}

const todo = (estado: Estado): readonly Solido[] => [
  ...elValor(estado),
  ...ACCIONES.flatMap((accion) => camino(accion, estado)),
  ...losPrestamos(estado),
  ...elPrograma(estado),
];

const { pose: POSE } = conCamara(todo(REPOSO), { grados: -8, altura: 52 });

export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose: POSE, solidos: todo(estado) });
