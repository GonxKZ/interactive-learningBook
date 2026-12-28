/**
 * Cuatro escalones, uno por cada combinación. A la derecha de los nombres hay una puerta y una ventana. Por la puerta sale el
 * valor hacia otro hilo, que es `Send`. Por la ventana lo miran varios a la vez, que es `Sync`. Las que están en verde se
 * abren, y las negras no. Cerradas se distinguen porque la puerta tiene pomo y llega al suelo, y la ventana es una persiana
 * con un trozo de pared debajo.
 *
 * Delante se va montando un contador para varios hilos. Cada tipo que se le pone por fuera le cambia las dos.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, enCuesta, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

/* ---- Los tipos y los pasos ---- */

interface Fila {
  readonly id: 'las-dos' | 'solo-mandar' | 'solo-compartir' | 'ninguna';
  readonly send: boolean;
  readonly sync: boolean;
  readonly tipos: readonly (readonly [pieza: string, dice: string])[];
}
const FILAS: readonly Fila[] = [
  {
    id: 'las-dos',
    send: true,
    sync: true,
    tipos: [
      ['numero', 'i32'],
      ['arc', 'Arc<T>'],
      ['mutex', 'Mutex<T>'],
    ],
  },
  { id: 'solo-mandar', send: true, sync: false, tipos: [['cell', 'Cell<T>']] },
  { id: 'solo-compartir', send: false, sync: true, tipos: [['guardian', 'MutexGuard<T>']] },
  {
    id: 'ninguna',
    send: false,
    sync: false,
    tipos: [
      ['rc', 'Rc<T>'],
      ['crudo', '*const T'],
    ],
  },
];
/** El contador del recorrido, según se le van poniendo tipos por fuera. */
const MONTADO = {
  cell: { dice: 'Cell<T>', send: true, sync: false },
  mutex: { dice: 'Mutex<Cell<T>>', send: true, sync: true },
  rc: { dice: 'Rc<Mutex<Cell<T>>>', send: false, sync: false },
  arc: { dice: 'Arc<Mutex<Cell<T>>>', send: true, sync: true },
} as const;
export interface Estado {
  readonly toca: keyof typeof MONTADO | null;
}
export const REPOSO: Estado = { toca: null };
export const estadoDelPaso = pasosDe<Estado>({
  'compartir-un-contador': [{ toca: 'cell' }, { toca: 'mutex' }, { toca: 'rc' }, { toca: 'arc' }],
}) satisfies EstadoDelPaso<Estado>;

/* ---- Los escalones ---- */

const ANCHO = 26;
const IZQUIERDA = -12.8;
const [CABECERA, FONDO, BAJA, PIE] = [2.6, 2.6, 0.55, 4] as const;
const CUANTAS = FILAS.length + 1;
const DETRAS = -(CABECERA + CUANTAS * FONDO) / 2;
/** Un punto de un escalón: el 0 es el de los rótulos, y el último, el del contador. */
const enElEscalon = (cual: number, x: number, atras = 0.2): V3 => [
  x,
  PIE - cual * BAJA,
  DETRAS + CABECERA + cual * FONDO - atras,
];
const losEscalones: readonly Solido[] = Array.from({ length: CUANTAS + 1 }, (_, cual) => {
  const fondo = cual === 0 ? CABECERA : FONDO;
  const [x, y, z] = enElEscalon(cual, 0, fondo / 2);
  const suya = FILAS[cual - 1]?.id ?? null;
  return caja(
    `escalon/${String(cual)}`,
    suya,
    [x, 0, z],
    [ANCHO, y, fondo],
    cual === CUANTAS ? 'plastico' : 'carton',
    { tono: cual % 2 === 0 ? 0.1 : -0.2 },
  );
});

/* ---- Lo que se lee ---- */

const CUERPO = 1.3;
const ALTO = 1.6;
const paraLeer = (texto: string, veces = 1): number =>
  (Array.from(texto).length * 0.62 * CUERPO + 0.35) * veces;
const SUBE: Mas = { aparte: [0, 1.3, 0] };
/** Una ficha en cuesta. `izquierda` es su esquina de delante. */
const ficha = (
  id: string,
  pieza: string,
  [izquierda, y, z]: V3,
  { dice, veces = 1, luz }: { readonly dice: string; readonly veces?: number; readonly luz: number },
): Solido =>
  enCuesta(
    caja(
      id,
      pieza,
      [izquierda + paraLeer(dice, veces) / 2, y, z],
      [paraLeer(dice, veces) - 0.05, 0.25, ALTO * veces],
      'papel',
      { impresos: [letra(dice, CUERPO * veces)], luz, ...SUBE },
    ),
  );

/* ---- La puerta y la ventana ---- */

const EN_X = { send: 5.7, sync: 10.6 } as const;
type Que = keyof typeof EN_X;
/** El hueco, el grueso del marco y lo que mide la hoja de fondo. */
const HUECO = { ancho: 2.8, alto: 1.75, marco: 0.28, hoja: 0.14 } as const;
/** La ventana no llega al suelo. Debajo tiene un trozo de pared. */
const PARED = 0.6;
/** Lo que gira la hoja al abrirse, sobre su bisagra, que está a la izquierda. */
const ABIERTA = 68;
const LISTONES = 4;
function paso(
  que: Que,
  fila: string,
  pieza: string,
  cual: number,
  abierto: boolean,
  luz: number,
): readonly Solido[] {
  const material: Material = abierto ? 'laca' : 'resina';
  const [x, y, z] = enElEscalon(cual, EN_X[que], 1.05);
  const { ancho, alto, marco, hoja } = HUECO;
  const mas: Mas = { luz, ...SUBE };
  const suelo = que === 'sync' ? PARED : 0;
  const parte = (cualParte: string, en: V3, mide: V3, otras: Mas = {}, deQue: Material = material): Solido =>
    caja(`${que}/${fila}/${cualParte}`, pieza, en, mide, deQue, { ...mas, ...otras });
  const poste = (lado: -1 | 1): Solido =>
    parte(
      lado === -1 ? 'izquierda' : 'derecha',
      [x + (lado * (ancho + marco)) / 2, y + suelo, z],
      [marco, alto - suelo, marco],
    );
  const [anchoDeHoja, altoDeHoja] = [ancho - 0.06, alto - suelo - 0.04];
  const grados = abierto ? ABIERTA : 0;
  const angulo = (grados * Math.PI) / 180;
  /** Un punto de la hoja: a qué distancia de la bisagra, a qué altura y cuánto sale hacia quien mira. */
  const enLaHoja = (lejos: number, arriba: number, sale: number): V3 => [
    x - ancho / 2 + lejos * Math.cos(angulo) - sale * Math.sin(angulo),
    y + suelo + arriba,
    z + lejos * Math.sin(angulo) + sale * Math.cos(angulo),
  ];
  const giro: Mas = { giro: [0, abierto ? -grados : 0, 0] };
  const deLaPuerta = (): readonly Solido[] => [
    parte('pomo', enLaHoja(anchoDeHoja * 0.84, altoDeHoja * 0.42, 0.22), [0.36, 0.36, 0.3], giro, 'oro'),
  ];
  const deLaVentana = (): readonly Solido[] => [
    parte('pared', [x, y, z], [ancho + 2 * marco, PARED, marco], { luz: 0 }, 'papel'),
    parte('alfeizar', [x, y + PARED - 0.12, z + 0.16], [ancho + 2 * marco + 0.4, 0.14, marco + 0.36]),
    ...Array.from({ length: LISTONES }, (_, i) =>
      parte(
        `liston/${String(i)}`,
        enLaHoja(anchoDeHoja / 2, ((i + 0.62) * altoDeHoja) / LISTONES, 0.12),
        [anchoDeHoja - 0.5, 0.1, 0.12],
        { ...giro, tono: 0.7 },
      ),
    ),
  ];
  return [
    poste(-1),
    poste(1),
    parte('dintel', [x, y + alto, z], [ancho + 2 * marco, marco, marco]),
    parte('hoja', enLaHoja(anchoDeHoja / 2 + 0.03, 0, 0), [anchoDeHoja, altoDeHoja, hoja], giro),
    ...(que === 'send' ? deLaPuerta() : deLaVentana()),
  ];
}

/* ---- Todo junto ---- */

const losRotulos = (['send', 'sync'] as const).map((que) => {
  const dice = que === 'send' ? 'Send' : 'Sync';
  return ficha(que, que, enElEscalon(0, EN_X[que] - paraLeer(dice, 1.1) / 2, 0.95), {
    dice,
    veces: 1.1,
    luz: 0,
  });
});
const lasFilas = ({ toca }: Estado): readonly Solido[] =>
  FILAS.flatMap(({ id, send, sync, tipos }, i) => {
    let izquierda = IZQUIERDA;
    const suya = tipos.some(([pieza]) => pieza === toca) ? 0.35 : 0;
    return [
      ...tipos.map(([pieza, dice]) => {
        const tipo = ficha(pieza, pieza, enElEscalon(i + 1, izquierda), {
          dice,
          luz: pieza === toca ? 1 : 0,
        });
        izquierda += paraLeer(dice) + 0.35;
        return tipo;
      }),
      ...paso('send', id, id, i + 1, send, suya),
      ...paso('sync', id, id, i + 1, sync, suya),
    ];
  });
function elContador({ toca }: Estado): readonly Solido[] {
  const pieza = toca ?? 'arc';
  const { dice, send, sync } = MONTADO[pieza];
  const luz = toca === null ? 0 : 1;
  return [
    ficha('montado', pieza, enElEscalon(CUANTAS, IZQUIERDA), { dice, luz }),
    ...paso('send', 'montado', pieza, CUANTAS, send, luz * 0.35),
    ...paso('sync', 'montado', pieza, CUANTAS, sync, luz * 0.35),
  ];
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...losEscalones,
  ...losRotulos,
  ...lasFilas(estado),
  ...elContador(estado),
];

const { pose } = conCamara(solidosDe(REPOSO), { grados: -10, altura: 44 });
export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose, solidos: solidosDe(estado) });
