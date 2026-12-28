/**
 * Al fondo, la memoria, con cinco variables de cuatro bytes. `nota` es la última, y su tapa solo se abre a quien tenga el
 * cordón. Un puntero son dos cosas, una dirección escrita y un permiso, que es una argolla de la que sale el cordón. El
 * número se lleva la dirección y nada más. Con él se puede hacer un puntero sin argolla, que deja la caja cerrada, o partir
 * del primero y hacer otro atado a su mismo cordón.
 *
 * La dirección es la que da Miri en `ejemplos/unsafe-rust/puntero`. Las de las otras cuatro van de cuatro en cuatro.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

type Cual = 'puntero' | 'numero' | 'hecho-con-el-numero' | 'con-otra-direccion';

export interface Estado {
  /** Los que ya están hechos. */
  readonly hechos: readonly Cual[];
  readonly mira?: Cual;
  /** Quien se mira puede abrir la caja. */
  readonly abierta: boolean;
}

const TODOS: readonly Cual[] = ['puntero', 'numero', 'hecho-con-el-numero', 'con-otra-direccion'];
export const REPOSO: Estado = { hechos: TODOS, abierta: true };

const hasta = (cual: Cual, abierta: boolean): Estado => ({
  hechos: TODOS.slice(0, TODOS.indexOf(cual) + 1),
  mira: cual,
  abierta,
});
const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'ida-y-vuelta': [
    hasta('puntero', true),
    hasta('numero', false),
    hasta('hecho-con-el-numero', false),
    hasta('con-otra-direccion', true),
  ],
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

const SUELO = 0.4;
const DIRECCION = '0x211e8';
/** Lo que mide un puntero: la dirección y, al lado, el permiso. */
const PUNTERO = { ancho: 12.6, direccion: 6.4, permiso: 6, fondo: 2.3 } as const;
/** Las dos columnas. A la derecha, la cadena entera: la caja, el puntero que salió de ella y el que se hace con él. */
const X = { izquierda: -7.4, derecha: 7.4 } as const;
/** La fila de las casillas de cada uno. El nombre va delante. */
const Z = { cajas: -6.7, direcciones: -4.5, arriba: -1.4, abajo: 3.7 } as const;
const NOMBRE = { fondo: 1.7, delante: 2.05 } as const;

const CAJA = { ancho: 5.2, paso: 5.6, alto: 1.2, fondo: 2.6, pared: 0.3 } as const;
/** Las argollas de la derecha y la caja caen en la misma línea, y los cordones van rectos. */
const ARGOLLA_X = X.derecha + PUNTERO.ancho / 2 - 0.8;
const xDeCaja = (i: number): number => X.derecha + PUNTERO.ancho / 2 - CAJA.ancho / 2 - (4 - i) * CAJA.paso;

/** La caja de `nota`, sin tapa: el fondo y cuatro paredes. */
function paredes(x: number): readonly Solido[] {
  const { ancho, alto, fondo, pared } = CAJA;
  const una = (id: string, [dx, dz]: readonly [number, number], mide: V3): Solido =>
    caja(`nota-${id}`, 'nota', [x + dx, SUELO, Z.cajas + dz], mide, 'ceramica');
  const [aUnLado, haciaAtras] = [(ancho - pared) / 2, (fondo - pared) / 2];
  return [
    una('fondo', [0, 0], [ancho - 2 * pared, 0.3, fondo - 2 * pared]),
    una('pared-de-atras', [0, -haciaAtras], [ancho, alto, pared]),
    una('pared-de-delante', [0, haciaAtras], [ancho, alto, pared]),
    una('pared-izquierda', [-aUnLado, 0], [pared, alto, fondo - 2 * pared]),
    una('pared-derecha', [aUnLado, 0], [pared, alto, fondo - 2 * pared]),
  ];
}

/** Cuatro variables de otros, cerradas, y `nota`. */
function laMemoria({ abierta, mira }: Estado): readonly Solido[] {
  const x = xDeCaja(4);
  const vecinas = [0x211d8, 0x211dc, 0x211e0, 0x211e4].flatMap((direccion, i) => [
    caja(
      `vecina-${String(i)}`,
      null,
      [xDeCaja(i), SUELO, Z.cajas],
      [CAJA.ancho, CAJA.alto, CAJA.fondo],
      'ceramica',
    ),
    caja(
      `vecina-${String(i)}-tapa`,
      null,
      [xDeCaja(i), SUELO + CAJA.alto, Z.cajas],
      [CAJA.ancho - 0.1, 0.25, CAJA.fondo - 0.1],
      'laca',
    ),
    caja(
      `vecina-${String(i)}-direccion`,
      null,
      [xDeCaja(i), SUELO, Z.direcciones],
      [CAJA.ancho, 0.06, 1.5],
      'carton',
      { impresos: [letra(`0x${direccion.toString(16)}`, 1)] },
    ),
  ]);
  return [
    caja(
      'memoria-suelo',
      null,
      [(xDeCaja(0) + x) / 2, 0, (Z.cajas - CAJA.fondo / 2 + Z.direcciones + 0.75) / 2],
      [x - xDeCaja(0) + CAJA.ancho + 0.6, SUELO, Z.direcciones + 0.75 - Z.cajas + CAJA.fondo / 2 + 0.5],
      'carton',
    ),
    ...vecinas,
    ...paredes(x),
    caja(
      'nota-valor',
      'nota',
      [x, SUELO + 0.75, Z.cajas],
      [CAJA.ancho - 0.8, 0.35, CAJA.fondo - 0.8],
      'papel',
      {
        impresos: [letra('7', 1.6)],
        luz: mira === 'con-otra-direccion' ? 1 : 0,
        aparte: [0, 1.2, 0],
        turno: 0.5,
      },
    ),
    // De pie, abierta. Cerrada es la misma, tumbada hacia quien mira.
    caja(
      'nota-tapa',
      'nota',
      [x, SUELO + CAJA.alto, Z.cajas - CAJA.fondo / 2 + 0.1],
      [CAJA.ancho - 0.1, CAJA.fondo - 0.1, 0.25],
      'laca',
      { giro: [abierta ? -28 : 90, 0, 0] },
    ),
    caja('nota-direccion', 'nota', [x, SUELO, Z.direcciones], [CAJA.ancho, 0.3, 1.5], 'papel', {
      impresos: [letra(DIRECCION, 1.05, [-0.5, 0])],
      luz: mira === 'puntero' ? 0.4 : 0,
    }),
  ];
}

interface Hecho {
  readonly cual: Cual;
  readonly x: number;
  readonly z: number;
  readonly nombre: string;
  /** De qué pieza son la dirección y el permiso, si no son de la misma. */
  readonly direccion?: string;
  readonly permiso?: string;
  /** Un número no tiene ni el sitio del permiso. */
  readonly lleva: 'permiso' | 'hueco' | 'nada';
}

/** Un puntero o un número. Hasta que se hace, su sitio está marcado en el suelo. */
function hecho(
  { cual, x, z, nombre, direccion = cual, permiso = cual, lleva }: Hecho,
  estado: Estado,
): readonly Solido[] {
  const ya = estado.hechos.includes(cual);
  const luz = estado.mira === cual ? 1 : 0;
  const alto = ya ? 0.8 : 0.06;
  const ancho = lleva === 'nada' ? PUNTERO.direccion : PUNTERO.ancho;
  const xDireccion = x - ancho / 2 + PUNTERO.direccion / 2;
  const xPermiso = x + ancho / 2 - PUNTERO.permiso / 2;
  const conPermiso = lleva === 'permiso' && ya;
  return [
    caja(
      `${cual}-suelo`,
      cual,
      [x, 0, z + NOMBRE.delante / 2],
      [ancho + 0.6, SUELO, PUNTERO.fondo + NOMBRE.fondo + 0.8],
      'carton',
    ),
    caja(
      `${cual}-direccion`,
      direccion,
      [xDireccion, SUELO, z],
      [PUNTERO.direccion, alto, PUNTERO.fondo],
      ya ? 'papel' : 'carton',
      {
        impresos: ya ? [letra(DIRECCION, 1.2)] : [],
        luz,
        // Se separa del permiso, que se queda con su argolla.
        aparte: [-0.6, 0.5, 0],
        turno: 0.3,
      },
    ),
    ...(lleva === 'nada'
      ? []
      : [
          caja(
            `${cual}-permiso`,
            permiso,
            [xPermiso, SUELO, z],
            [PUNTERO.permiso, conPermiso ? 0.8 : 0.06, PUNTERO.fondo],
            conPermiso ? 'cobre' : 'carton',
            {
              tono: conPermiso ? 0 : -0.35,
              impresos: conPermiso ? [letra('permiso', 1.05, [-0.75, 0], { letra: 'interfaz' })] : [],
              luz: conPermiso ? luz : 0,
            },
          ),
        ]),
    caja(
      `${cual}-nombre`,
      cual,
      [x, SUELO, z + NOMBRE.delante],
      [ancho, ya ? 0.3 : 0.06, NOMBRE.fondo],
      ya ? 'resina' : 'carton',
      {
        impresos: ya ? [letra(nombre, 0.95, [lleva === 'nada' ? 0 : -0.5, 0], { tinta: 'claro' })] : [],
        luz: luz * 0.4,
      },
    ),
  ];
}

const HECHOS: readonly Hecho[] = [
  {
    cual: 'puntero',
    x: X.derecha,
    z: Z.arriba,
    nombre: 'p = &raw const nota',
    direccion: 'direccion',
    permiso: 'procedencia',
    lleva: 'permiso',
  },
  { cual: 'numero', x: X.izquierda, z: Z.arriba, nombre: 'n = p.addr()', lleva: 'nada' },
  {
    cual: 'hecho-con-el-numero',
    x: X.izquierda,
    z: Z.abajo,
    nombre: 'without_provenance(n)',
    lleva: 'hueco',
  },
  { cual: 'con-otra-direccion', x: X.derecha, z: Z.abajo, nombre: 'p.with_addr(n)', lleva: 'permiso' },
];

/** Una argolla con su cordón, que lleva a otra o a la caja. */
function cordon(
  id: string,
  pieza: string,
  { de, a, puesto, luz }: { readonly de: V3; readonly a: V3; readonly puesto: boolean; readonly luz: number },
): readonly Solido[] {
  return [
    {
      id: `${id}-argolla`,
      pieza,
      forma: 'cilindro',
      en: [de[0], puesto ? de[1] : SUELO, de[2]],
      mide: puesto ? [1.1, 0.5, 1.1] : [0.1, 0.05, 0.1],
      material: 'oro',
      luz: luz * 0.6,
    },
    ...flecha(
      `${id}-cordon`,
      pieza,
      [de[0], de[1] + 0.3, de[2]],
      a,
      { tendida: puesto, arco: 0.9, radio: 0.17, material: 'oro' },
      { luz },
    ),
  ];
}

function cordones({ hechos, mira }: Estado): readonly Solido[] {
  const alto = SUELO + 0.8;
  const conOtro = mira === 'con-otra-direccion';
  const [enP, enOtro]: readonly [V3, V3] = [
    [ARGOLLA_X, alto, Z.arriba],
    [ARGOLLA_X, alto, Z.abajo],
  ];
  return [
    ...cordon('procedencia', 'procedencia', {
      de: enP,
      a: [ARGOLLA_X, SUELO + CAJA.alto, Z.cajas + CAJA.fondo / 2 - 0.15],
      puesto: true,
      luz: mira === 'puntero' || conOtro ? 1 : 0.2,
    }),
    ...cordon('con-otra-direccion', 'con-otra-direccion', {
      de: enOtro,
      a: [ARGOLLA_X, alto + 0.5, Z.arriba + 0.25],
      puesto: hechos.includes('con-otra-direccion'),
      luz: conOtro ? 1 : 0.2,
    }),
  ];
}

/** Por dónde pasa el número: sale del puntero y entra en los otros dos. */
function pasa({ hechos, mira }: Estado): readonly Solido[] {
  const alto = SUELO + 0.8;
  const delNombre = Z.arriba + NOMBRE.delante + 0.5;
  const va = (cual: Cual, de: V3, a: V3): readonly Solido[] =>
    flecha(
      `pasa-a-${cual}`,
      cual,
      de,
      a,
      { tendida: hechos.includes(cual), arco: 0.8, radio: 0.1 },
      { luz: mira === cual ? 1 : 0.15 },
    );
  return [
    ...va(
      'numero',
      [X.derecha - PUNTERO.ancho / 2 + 0.5, alto, Z.arriba],
      [X.izquierda + PUNTERO.direccion / 2 - 0.5, alto, Z.arriba],
    ),
    ...va(
      'hecho-con-el-numero',
      [X.izquierda - 2.8, SUELO + 0.3, delNombre],
      [X.izquierda - 2.8, alto, Z.abajo - 0.98],
    ),
    ...va(
      'con-otra-direccion',
      [X.izquierda + 3.4, SUELO + 0.3, delNombre],
      [X.derecha - PUNTERO.ancho / 2 + 0.6, alto, Z.abajo - 0.5],
    ),
  ];
}

const todo = (estado: Estado): readonly Solido[] => [
  ...laMemoria(estado),
  ...HECHOS.flatMap((uno) => hecho(uno, estado)),
  ...cordones(estado),
  ...pasa(estado),
];

const { pose: POSE } = conCamara(todo(REPOSO), { grados: -8, altura: 50 });

export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose: POSE, solidos: todo(estado) });
