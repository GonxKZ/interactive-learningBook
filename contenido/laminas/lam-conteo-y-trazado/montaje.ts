/**
 * Los doce objetos del reproductor, con las flechas de `ejemplos/recolectar-basura/reproductor`. Cada uno lleva en una
 * ficha su cuenta, que es la de las flechas que le llegan. El recorrido pone una peana de cobre debajo de los que visita, y
 * una de aluminio debajo de los que tiene pendientes. Los que se han ido son una mancha en el suelo.
 *
 * Los tres de delante tienen un 1 y no tienen peana: ahí se ve en qué no coinciden los dos métodos.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

const COLUMNAS = [-10, -2.4, 5.2, 12.8] as const;
const MIDE = { ancho: 6, alto: 0.7, fondo: 2.5 } as const;
const SUELO = 0.4;

interface Objeto {
  readonly pieza: string;
  readonly nombre: readonly string[];
  readonly columna: 0 | 1 | 2 | 3;
  readonly z: number;
}

const OBJETOS = {
  ventana: { pieza: 'raices/ventana', nombre: ['ventana'], columna: 0, z: -6 },
  cola: { pieza: 'raices/cola', nombre: ['cola'], columna: 0, z: -0.3 },
  panel: { pieza: 'quedan/panel', nombre: ['panel'], columna: 1, z: -6 },
  lunes: { pieza: 'quedan/lunes', nombre: ['lunes'], columna: 1, z: -2.2 },
  martes: { pieza: 'quedan/martes', nombre: ['martes'], columna: 1, z: 1.6 },
  'disco azul': { pieza: 'quedan/disco', nombre: ['disco', 'azul'], columna: 2, z: -0.3 },
  'portada azul': { pieza: 'quedan/portada', nombre: ['portada', 'azul'], columna: 2, z: -6 },
  jueves: { pieza: 'isla/jueves', nombre: ['jueves'], columna: 1, z: 6.1 },
  'disco rojo': { pieza: 'isla/disco', nombre: ['disco', 'rojo'], columna: 2, z: 6.1 },
  'portada roja': { pieza: 'isla/portada', nombre: ['portada', 'roja'], columna: 3, z: 6.1 },
  aviso: { pieza: 'sueltos/aviso', nombre: ['aviso'], columna: 3, z: -6 },
  texto: { pieza: 'sueltos/texto', nombre: ['texto'], columna: 3, z: -2.2 },
} as const satisfies Readonly<Record<string, Objeto>>;
type Nombre = keyof typeof OBJETOS;
const NOMBRES: readonly Nombre[] = [
  'ventana',
  'cola',
  'panel',
  'lunes',
  'martes',
  'disco azul',
  'portada azul',
  'jueves',
  'disco rojo',
  'portada roja',
  'aviso',
  'texto',
];

/** A quién apunta cada uno, con `jueves` ya fuera de la cola. */
const APUNTA_A: Readonly<Partial<Record<Nombre, readonly Nombre[]>>> = {
  ventana: ['panel'],
  panel: ['portada azul'],
  cola: ['lunes', 'martes'],
  lunes: ['disco azul'],
  martes: ['disco azul'],
  jueves: ['disco rojo'],
  'disco azul': ['lunes', 'martes', 'portada azul'],
  'disco rojo': ['jueves', 'portada roja'],
  aviso: ['texto'],
};

export interface Estado {
  /** Los que el contador ya ha soltado. */
  readonly idos: readonly Nombre[];
  /** La variable del aviso, y la flecha de la cola a `jueves`. */
  readonly conAviso: boolean;
  readonly juevesEnLaCola: boolean;
  /** La cola lo ha soltado y todavía no se le ha restado. */
  readonly sinRestar: boolean;
  readonly visitados: readonly Nombre[];
  readonly pendientes: readonly Nombre[];
  readonly mira?: Nombre;
}

const ACABADO: Estado = {
  idos: ['aviso', 'texto'],
  conAviso: false,
  juevesEnLaCola: false,
  sinRestar: false,
  visitados: [],
  pendientes: [],
};

/** El recorrido de `marcar.py`: se coge el último pendiente y se apuntan sus vecinos que no se hayan visto. */
function recorrer(): readonly Estado[] {
  const pasos: Estado[] = [];
  let pendientes: readonly Nombre[] = ['ventana', 'cola'];
  let visitados: readonly Nombre[] = [];
  for (let mira = pendientes.at(-1); mira !== undefined; mira = pendientes.at(-1)) {
    const vistos = [...visitados, ...pendientes];
    const nuevos = (APUNTA_A[mira] ?? []).filter((uno) => !vistos.includes(uno));
    pendientes = [...pendientes.slice(0, -1), ...nuevos];
    visitados = [...visitados, mira];
    pasos.push({ ...ACABADO, visitados, pendientes, mira });
  }
  return pasos;
}
const RECORRIDO = recorrer();
export const REPOSO: Estado = { ...ACABADO, visitados: RECORRIDO.at(-1)?.visitados ?? [] };

const ANTES: Estado = { ...ACABADO, idos: [], juevesEnLaCola: true };
const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  contar: [
    { ...ANTES, mira: 'aviso' },
    { ...ANTES, idos: ['aviso'], mira: 'texto' },
    { ...ANTES, idos: ['aviso', 'texto'], juevesEnLaCola: false, sinRestar: true, mira: 'cola' },
    { ...ACABADO, mira: 'jueves' },
  ],
  recorrer: RECORRIDO,
  'la-diferencia': [
    { ...REPOSO, mira: 'jueves' },
    { ...REPOSO, mira: 'disco rojo' },
    { ...REPOSO, mira: 'portada roja' },
  ],
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

/** Las flechas que le llegan a uno, contando la de su variable. */
function cuentaDe(uno: Nombre, { idos, conAviso, juevesEnLaCola, sinRestar }: Estado): number {
  const deOtros = NOMBRES.filter((otro) => !idos.includes(otro) && APUNTA_A[otro]?.includes(uno) === true);
  const deVariable = uno === 'ventana' || uno === 'cola' || (uno === 'aviso' && conAviso) ? 1 : 0;
  return deOtros.length + deVariable + (uno === 'jueves' && (juevesEnLaCola || sinRestar) ? 1 : 0);
}

const PEANA = 0.55;
/** A qué altura queda el suelo de cada uno: encima de su peana, si la tiene. */
const pisoDe = (uno: Nombre, { visitados, pendientes }: Estado): number =>
  SUELO + (visitados.includes(uno) ? PEANA : pendientes.includes(uno) ? PEANA / 2 : 0);
const sitioDe = (uno: Nombre): readonly [x: number, z: number] => [
  COLUMNAS[OBJETOS[uno].columna],
  OBJETOS[uno].z,
];

function objeto(uno: Nombre, estado: Estado): readonly Solido[] {
  const { idos, visitados, pendientes, mira } = estado;
  const { pieza, nombre } = OBJETOS[uno];
  const [x, z] = sitioDe(uno);
  const ido = idos.includes(uno);
  const visto = visitados.includes(uno);
  const espera = pendientes.includes(uno);
  const luz = mira === uno ? 1 : 0;
  const piso = pisoDe(uno, estado);
  const alto = ido ? 0.05 : MIDE.alto;
  return [
    caja(
      `${uno}-peana`,
      pieza,
      [x, SUELO, z],
      [MIDE.ancho + 0.5, visto ? PEANA : espera ? PEANA / 2 : 0.02, MIDE.fondo + 0.5],
      visto ? 'cobre' : espera ? 'aluminio' : 'carton',
      { luz: visto ? luz * 0.6 : 0 },
    ),
    caja(uno, pieza, [x, piso, z], [MIDE.ancho, alto, MIDE.fondo], ido ? 'carton' : 'papel', {
      tono: ido ? -0.15 : 0,
      impresos: nombre.map((texto, i) =>
        letra(texto, 0.98, [-0.82, (i - (nombre.length - 1) / 2) * 1.1], { letra: 'interfaz' }),
      ),
      luz,
      aparte: [0, 1, 0],
      turno: 0.4,
    }),
    // La ficha de la cuenta, encima de su objeto.
    {
      id: `${uno}-cuenta`,
      pieza,
      forma: 'cilindro',
      en: [x + MIDE.ancho / 2 - 0.85, piso + alto, z],
      mide: [1.45, ido ? 0.05 : 0.3, 1.45],
      material: 'resina',
      impresos: [letra(String(cuentaDe(uno, estado)), 1.15, [0, 0], { tinta: 'claro' })],
      luz,
      aparte: [0, 1.8, 0],
      turno: 0.5,
    },
  ];
}

/** Por dónde sale una flecha y por dónde entra, según hacia qué lado tenga al otro. */
function entre(de: Nombre, a: Nombre, estado: Estado): readonly [V3, V3] {
  const [[x0, z0], [x1, z1]] = [sitioDe(de), sitioDe(a)];
  const [y0, y1] = [pisoDe(de, estado) + MIDE.alto, pisoDe(a, estado) + MIDE.alto];
  if (x0 === x1) {
    const hacia = Math.sign(z1 - z0);
    return [
      [x0 - 2.65, y0, z0 + hacia * (MIDE.fondo / 2 - 0.3)],
      [x1 - 2.65, y1, z1 - hacia * (MIDE.fondo / 2 - 0.25)],
    ];
  }
  // Si las dos se apuntan, van una al lado de la otra.
  const mutuas = APUNTA_A[a]?.includes(de) === true;
  const hacia = Math.sign(x1 - x0);
  const lado = mutuas ? hacia * -0.5 : 0;
  const sube = Math.sign(z1 - z0);
  return [
    [x0 + hacia * (MIDE.ancho / 2 - 0.25), y0, z0 + lado + sube * 0.45],
    [x1 - hacia * MIDE.ancho * 0.5, y1, z1 + lado - sube * 0.45],
  ];
}

function lasFlechas(estado: Estado): readonly Solido[] {
  const { idos, juevesEnLaCola, mira, visitados } = estado;
  const una = (de: Nombre, a: Nombre, tendida: boolean): readonly Solido[] =>
    flecha(
      `${de}-a-${a}`,
      OBJETOS[de].pieza,
      ...entre(de, a, estado),
      { tendida, arco: 0.6, radio: 0.1, material: visitados.includes(de) ? 'cobre' : 'electrodo' },
      { luz: mira === de ? 1 : 0 },
    );
  return [
    ...NOMBRES.flatMap((de) => (APUNTA_A[de] ?? []).flatMap((a) => una(de, a, !idos.includes(de)))),
    ...una('cola', 'jueves', juevesEnLaCola),
  ];
}

/** Las variables son clavos, y de cada uno sale la flecha a lo que guarda. */
function variables({ conAviso, mira }: Estado): readonly Solido[] {
  const alto = SUELO + 0.9;
  const clavo = (id: string, pieza: string, [x, z]: readonly [number, number], puesto: boolean): Solido => ({
    id,
    pieza,
    forma: 'cilindro',
    en: [x, SUELO, z],
    mide: puesto ? [1, 0.9, 1] : [1, 0.05, 1],
    material: 'laca',
  });
  const [izquierda, derecha] = [COLUMNAS[0] - MIDE.ancho / 2, COLUMNAS[3] + MIDE.ancho / 2];
  return [
    ...(['ventana', 'cola'] as const).flatMap((uno) => [
      clavo(`variable-${uno}`, 'raices', [izquierda - 1.9, OBJETOS[uno].z], true),
      ...flecha(
        `variable-${uno}-guarda`,
        'raices',
        [izquierda - 1.9, alto, OBJETOS[uno].z],
        [izquierda, SUELO + PEANA + MIDE.alto, OBJETOS[uno].z],
        { arco: 0.5, radio: 0.12 },
        { luz: mira === uno ? 1 : 0.2 },
      ),
    ]),
    clavo('variable-aviso', 'sueltos/aviso', [derecha + 1.5, OBJETOS.aviso.z], conAviso),
    ...flecha(
      'variable-aviso-guarda',
      'sueltos/aviso',
      [derecha + 1.5, alto, OBJETOS.aviso.z],
      [derecha, SUELO + MIDE.alto, OBJETOS.aviso.z],
      { tendida: conAviso, arco: 0.5, radio: 0.12 },
    ),
  ];
}

function losSuelos(): readonly Solido[] {
  const suelo = (
    pieza: string,
    [x0, x1]: readonly [number, number],
    [z0, z1]: readonly [number, number],
    tono: number,
  ): Solido =>
    caja(`${pieza}-suelo`, pieza, [(x0 + x1) / 2, 0, (z0 + z1) / 2], [x1 - x0, SUELO, z1 - z0], 'carton', {
      tono,
    });
  return [
    suelo('raices', [-15.7, -6.3], [-7.8, 1.5], -0.12),
    suelo('quedan', [-5.9, 8.7], [-7.8, 3.4], 0),
    suelo('sueltos', [9.1, 17.9], [-7.8, -0.4], -0.12),
    suelo('isla', [-5.9, 16.3], [4.3, 7.9], -0.2),
  ];
}

const todo = (estado: Estado): readonly Solido[] => [
  ...losSuelos(),
  ...NOMBRES.flatMap((uno) => objeto(uno, estado)),
  ...lasFlechas(estado),
  ...variables(estado),
];

const { pose: POSE } = conCamara(todo(REPOSO), { grados: -6, altura: 50 });

export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose: POSE, solidos: todo(estado) });
