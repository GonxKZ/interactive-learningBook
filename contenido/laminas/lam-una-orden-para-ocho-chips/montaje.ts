/**
 * Una lectura en DDR3-1600, de la dirección a la línea entera: el controlador arriba, los ocho chips en medio y, delante,
 * lo que va llegando, un viaje por fila. Los bytes son los del programa de la portada (`2000` a `203f` de su ejecutable) y
 * los del noveno chip, los que da el código corrector del capítulo de la memoria (`ejemplos/dram/ecc/ecc.c`).
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { suPaso, suRecorrido } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, dePie, enCuesta, letra, tarjeta } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

export interface Estado {
  /** Lo que tiene el controlador delante: el número entero, o ya cortado. */
  readonly direccion: 'entera' | 'cortada';
  /** Lo que va por los cables de órdenes. */
  readonly orden: 'abrir' | 'leer' | null;
  /** Golpes de reloj desde que salió la primera orden, y `null` si aún no ha salido. */
  readonly golpe: number | null;
  /** Cuántos viajes han llegado, de 0 a 8. */
  readonly viajes: number;
  /** El quinto chip no contesta. */
  readonly mudo?: boolean;
  /** Solo hace falta la H. */
  readonly soloUno?: boolean;
  /** Hay un noveno chip. */
  readonly nueve?: boolean;
  /** Lo que llega donde iba la H, si alguno de sus bits ha cambiado. */
  readonly llega?: string;
  /** Lo que se saca de la cuenta del noveno chip, en su tarjeta. */
  readonly cuenta?: string;
  /** El chip que trajo el bit que señala la cuenta. */
  readonly senalado?: number;
  /** Ya se ha comprobado, y se ha hecho lo que se podía. */
  readonly comprobado?: 'arreglado' | 'avisa';
}

/** Un viaje por fila. Lo que se puede leer va como letra, y lo demás, en hexadecimal. */
const LINEA: readonly (readonly string[])[] = [
  ['01', '00', '02', '00', 'H', 'o', 'l', 'a'],
  [',', '␣', 'm', 'u', 'n', 'd', 'o', '00'],
  ['01', '1b', '03', '3b', '34', '00', '00', '00'],
  ['05', '00', '00', '00', '10', 'f0', 'ff', 'ff'],
  ['68', '00', '00', '00', '30', 'f0', 'ff', 'ff'],
  ['90', '00', '00', '00', '40', 'f0', 'ff', 'ff'],
  ['a8', '00', '00', '00', '50', 'f0', 'ff', 'ff'],
  ['50', '00', '00', '00', '39', 'f1', 'ff', 'ff'],
];
const COMPROBACION = ['61', '05', '10', 'ba', 'e5', 'b6', 'e9', 'a8'] as const;
/** Los bytes de la frase, con el 0 que la acaba. */
const esDeLaFrase = (viaje: number, chip: number): boolean => (viaje === 0 && chip >= 4) || viaje === 1;

const CHIPS = 8;
const QUINTO = 4;
const PASO = 4.7;
const xDe = (chip: number): number => (chip - (CHIPS - 1) / 2) * PASO;
const NOVENO = xDe(CHIPS) + 0.6;
const decimales = new Intl.NumberFormat('es', { maximumFractionDigits: 2 });
const GOLPE = 1.25;

/** Los cuatro trozos, y en qué orden viajan. El byte no va en ninguna. */
const TROZOS = [
  { nombre: 'fila', valor: '7935', ancho: 7.2, va: ['abrir'] },
  { nombre: 'banco', valor: '3', ancho: 7, va: ['abrir', 'leer'] },
  { nombre: 'columna', valor: '0', ancho: 9, va: ['leer'] },
  { nombre: 'byte', valor: '4', ancho: 6.6, va: [] },
] as const satisfies readonly {
  nombre: string;
  valor: string;
  ancho: number;
  va: readonly Estado['orden'][];
}[];
const HUECO = 0.8;
const CENTRO = -2.6;
const EN_CUESTA = 40;

function direccion({ direccion: como, soloUno = false, orden, viajes }: Estado): readonly Solido[] {
  const cortada = como === 'cortada';
  const hueco = cortada ? HUECO : 0;
  const total = TROZOS.reduce((suma, { ancho }) => suma + ancho + hueco, -hueco);
  let desde = CENTRO - total / 2;
  return TROZOS.map(({ nombre, valor, ancho, va }) => {
    const x = desde + ancho / 2;
    desde += ancho + hueco;
    const viaja = orden === null ? viajes === 0 : viajes === 0 && va.some((una) => una === orden);
    const encendido = cortada && (soloUno ? nombre === 'byte' && viajes === 0 : viaja);
    return enCuesta(
      tarjeta(
        `trozo/${nombre}`,
        'direccion',
        [x, 2.2, -13.2],
        { renglones: cortada ? [nombre, valor] : [], cuerpo: 1.74, ancho, fondo: 5.2, grosor: 0.35 },
        { luz: encendido ? 1 : 0 },
      ),
      EN_CUESTA,
    );
  });
}

/** El número entero va encima de las cuatro tarjetas mientras están juntas. Ya cortado, espera dentro del controlador. */
const entero = ({ direccion: como }: Estado): Solido => {
  const esta = como === 'entera';
  return enCuesta(
    caja(
      'numero',
      'direccion',
      esta ? [CENTRO, 3.4, -13.9] : [CENTRO, 0.2, -13.4],
      esta ? [22, 0.15, 3.3] : [22, 0.05, 1],
      'papel',
      { luz: esta ? 1 : 0, impresos: esta ? [letra('0x1EFF6004', 2.5)] : [] },
    ),
    esta ? EN_CUESTA : 0,
  );
};

function reloj({ golpe }: Estado): readonly Solido[] {
  const cuando = golpe === null ? 'en espera' : `${decimales.format(golpe * GOLPE)}\u202fns`;
  const cuenta = golpe === null ? '' : `golpe ${decimales.format(golpe)}`;
  return [
    dePie('reloj', 'reloj', [19.6, 0, -13.6], [11.4, 5.6, 0.5], 'resina', {
      renglones: cuenta === '' ? [cuando] : [cuando, cuenta],
      cuerpo: 1.78,
      echada: 25,
      tinta: 'claro',
      luz: 0,
    }),
    // La señal: un golpe es una subida y una bajada.
    {
      ...caja('pulsos', 'reloj', [15, 0, -11.1], [0.5, 0.7, 0.5], 'cobre'),
      copias: { cuantas: [9, 1, 1], paso: [1.15, 0, 0] },
    },
  ];
}

const ORDENES = { abrir: 'abre · banco 3 · fila 7935', leer: 'lee · banco 3 · columna 0' } as const;

function cables({ orden, viajes, nueve = false }: Estado): readonly Solido[] {
  const dada = orden !== null;
  /** La orden acaba de salir y aún no ha llegado ningún dato. */
  const luz = dada && viajes === 0 ? 1 : 0;
  const hasta = nueve ? NOVENO : xDe(CHIPS - 1);
  const desde = xDe(0);
  const chips = Array.from({ length: nueve ? CHIPS + 1 : CHIPS }, (_, i) => (i === CHIPS ? NOVENO : xDe(i)));
  return [
    caja(
      'bus',
      'cables-de-ordenes',
      [(desde + hasta) / 2, 0, -8.3],
      [hasta - desde + 0.8, 0.3, 0.7],
      'cobre',
      {
        luz: 0.6 * luz,
      },
    ),
    caja('bajada', 'cables-de-ordenes', [CENTRO, 0, -9.9], [0.8, 0.3, 3.2], 'cobre', { luz: 0.6 * luz }),
    ...chips.map((x, i) =>
      caja(`ramal/${String(i)}`, 'cables-de-ordenes', [x, 0, -7.2], [0.5, 0.3, 1.9], 'cobre', {
        luz: 0.6 * luz,
      }),
    ),
    enCuesta(
      tarjeta(
        'orden',
        'cables-de-ordenes',
        // Sin orden, espera dentro del controlador.
        dada ? [CENTRO, 0.5, -7.4] : [CENTRO, 0.2, -13],
        dada
          ? { renglones: [ORDENES[orden]], cuerpo: 1.74, ancho: 29.4, fondo: 2.8, grosor: 0.3 }
          : { renglones: [], ancho: 29.4, fondo: 1, grosor: 0.05 },
        { luz },
      ),
      dada ? 30 : 0,
    ),
  ];
}

const CHIP: V3 = [3.9, 0.9, 3.9];
const EN_CHIP = -4.2;

function chips(estado: Estado): readonly Solido[] {
  const { orden, viajes, mudo = false, nueve = false, llega, cuenta: sale, comprobado } = estado;
  const atienden = orden !== null && viajes === 0;
  const suyo = (i: number): string => (i === QUINTO ? 'quinto-chip' : 'chips');
  const puestos = Array.from({ length: CHIPS }, (_, i): Solido => {
    const calla = mudo && i === QUINTO;
    return caja(`chip/${String(i + 1)}`, suyo(i), [xDe(i), 0, EN_CHIP], CHIP, calla ? 'carton' : 'resina', {
      luz: calla ? 0 : atienden ? 0.5 : i === QUINTO && viajes > 0 ? 1 : 0,
      impresos: [letra(String(i + 1), 2.7, [0, 0], { tinta: calla ? 'tinta' : 'claro' })],
    });
  });
  // Donde iría el noveno, en un ordenador de casa solo está el dibujo de sus patas.
  const huella = caja('huella', 'noveno-chip', [NOVENO, 0, EN_CHIP], [CHIP[0], 0.12, CHIP[2]], 'carton', {
    impresos: nueve ? [] : [letra('9', 2.7)],
  });
  const puesto: V3 = nueve ? CHIP : [CHIP[0] - 0.4, 0.05, CHIP[2] - 0.4];
  const noveno = caja('chip/9', 'noveno-chip', [NOVENO, nueve ? 0.12 : 0.03, EN_CHIP], puesto, 'resina', {
    luz: sale !== undefined ? 1 : nueve && llega === undefined && comprobado === undefined ? 0.5 : 0,
    impresos: nueve ? [letra('9', 2.7, [0, 0], { tinta: 'claro' })] : [],
  });
  return [...puestos, huella, noveno];
}

/** Ocho cables por chip, de la pata al borde de la placa. */
function hilos({ viajes, mudo = false, nueve = false }: Estado): readonly Solido[] {
  const llegan = viajes > 0 && viajes < CHIPS;
  const manojo = (id: string, pieza: string, x: number, luz: number): Solido => ({
    ...caja(id, pieza, [x - 1.54, 0, -1.25], [0.2, 0.25, 1.9], 'cobre', { luz }),
    copias: { cuantas: [8, 1, 1], paso: [0.44, 0, 0] },
  });
  return [
    ...Array.from({ length: CHIPS }, (_, i) =>
      manojo(`hilos/${String(i)}`, 'cables-de-datos', xDe(i), llegan && !(mudo && i === QUINTO) ? 0.8 : 0),
    ),
    ...(nueve ? [manojo('hilos/8', 'noveno-chip', NOVENO, 0)] : []),
  ];
}

/** Las dos filas de la frase son más hondas y llevan la letra mayor: son las que se leen, y las que quedan más lejos. */
const DE_LA_FRASE = 2;
const HONDA = { frase: 3.2, resto: 2.3 } as const;
const ENTRE_FILAS = 0.18;
const hondaDe = (viaje: number): number => (viaje < DE_LA_FRASE ? HONDA.frase : HONDA.resto);
/** De la fila del fondo a la de delante la letra mengua, y así en la página se ven todas del mismo tamaño. */
const LETRAS = [2.6, 2.46, 2.2, 2.12, 2.03, 1.94, 1.86, 1.78] as const;
const letraDe = (viaje: number): number => LETRAS[viaje] ?? LETRAS[7];
const zDe = (viaje: number): number =>
  Array.from({ length: viaje }, (_, una) => hondaDe(una) + ENTRE_FILAS).reduce((suma, una) => suma + una, 0) +
  hondaDe(viaje) / 2 +
  0.1;
const celdaDe = (viaje: number, alta = 0.5): V3 => [4.3, alta, hondaDe(viaje)];

function llegado(estado: Estado): readonly Solido[] {
  const { viajes, mudo = false, soloUno = false, nueve = false, llega, cuenta: sale, senalado } = estado;
  const celdas = LINEA.flatMap((bytes, viaje) =>
    bytes.map((texto, chip): Solido => {
      const esLaH = viaje === 0 && chip === QUINTO;
      const ha = viaje < viajes;
      const perdido = mudo && chip === QUINTO;
      const dice = esLaH ? (llega ?? texto) : texto;
      const interesa = soloUno ? esLaH : esDeLaFrase(viaje, chip);
      const luz =
        !ha || perdido
          ? 0
          : esLaH || (viaje === 0 && chip === senalado)
            ? 1
            : interesa && viaje === viajes - 1
              ? 0.55
              : interesa
                ? 0.3
                : 0;
      return caja(
        `byte/${String(viaje)}/${String(chip)}`,
        'linea',
        [xDe(chip), 0, zDe(viaje)],
        celdaDe(viaje, ha ? 0.5 : 0.12),
        ha && !perdido ? 'papel' : 'carton',
        {
          luz,
          tono: ha && !interesa ? -0.14 : 0,
          impresos: ha && !perdido ? [letra(dice, letraDe(viaje))] : [],
        },
      );
    }),
  );
  const comprueba = nueve
    ? COMPROBACION.map((texto, viaje) =>
        caja(`comprueba/${String(viaje)}`, 'noveno-chip', [NOVENO, 0, zDe(viaje)], celdaDe(viaje), 'papel', {
          luz: sale !== undefined && viaje === 0 ? 1 : 0,
          tono: -0.14,
          impresos: [letra(texto, letraDe(viaje))],
        }),
      )
    : [];
  return [...celdas, ...comprueba];
}

/** Lo que sale de la cuenta: el sitio de un bit, cuántos unos han llegado o cuántos bits están mal. */
const cuenta = ({ cuenta: sale }: Estado): Solido => {
  const hay = sale !== undefined;
  return enCuesta(
    tarjeta(
      'cuenta',
      'noveno-chip',
      hay ? [NOVENO - 1.2, 0.6, -6.9] : [NOVENO, 0.02, EN_CHIP + 0.5],
      hay
        ? { renglones: [sale], cuerpo: 1.9, ancho: 8.4, fondo: 3, grosor: 0.3 }
        : { renglones: [], ancho: 1, fondo: 1, grosor: 0.05 },
      { luz: hay ? 1 : 0 },
    ),
    hay ? 30 : 0,
  );
};

function solidos(estado: Estado): readonly Solido[] {
  return [
    caja('controlador', 'controlador', [CENTRO, 0, -13.6], [35, 1.1, 5], 'resina', {
      luz: estado.direccion === 'entera' ? 0.5 : estado.comprobado === 'avisa' ? 1 : 0,
    }),
    ...direccion(estado),
    entero(estado),
    ...reloj(estado),
    ...cables(estado),
    ...chips(estado),
    ...hilos(estado),
    ...llegado(estado),
    cuenta(estado),
  ];
}

export const REPOSO: Estado = { direccion: 'cortada', orden: 'leer', golpe: 26, viajes: 8 };
/** La cámara no se mueve al llegar los datos ni al ponerse el noveno chip. */
const POSE = conCamara(solidos({ ...REPOSO, nueve: true }), { grados: -8, altura: 47 }).pose;

export const montaje = (estado: Estado): Montaje => ({ metros: 3e-3, pose: POSE, solidos: solidos(estado) });

const CORTADA = { direccion: 'cortada', orden: null, golpe: null, viajes: 0 } as const satisfies Estado;
const PASOS = {
  pedir: [
    { direccion: 'entera', orden: null, golpe: null, viajes: 0 },
    CORTADA,
    { direccion: 'cortada', orden: 'abrir', golpe: 0, viajes: 0 },
    { direccion: 'cortada', orden: 'leer', golpe: 11, viajes: 0 },
    { direccion: 'cortada', orden: 'leer', golpe: 22, viajes: 1 },
    { direccion: 'cortada', orden: 'leer', golpe: 22.5, viajes: 2 },
    REPOSO,
  ],
  'un-solo-byte': [
    { ...CORTADA, soloUno: true },
    { direccion: 'cortada', orden: 'leer', golpe: 22, viajes: 1, soloUno: true },
    { ...REPOSO, soloUno: true },
  ],
  'falta-uno': [
    { direccion: 'cortada', orden: 'abrir', golpe: 0, viajes: 0, mudo: true },
    { direccion: 'cortada', orden: 'leer', golpe: 22, viajes: 1, mudo: true },
    { ...REPOSO, mudo: true },
  ],
  'con-nueve': [
    { ...REPOSO, nueve: true },
    { ...REPOSO, nueve: true, llega: '@' },
    { ...REPOSO, nueve: true, llega: '@', cuenta: 'bit 42' },
    { ...REPOSO, nueve: true, comprobado: 'arreglado' },
  ],
  // Los dos vasos llenos de la H son los bits 42 y 45. 42 xor 45 es 7, que en el primer byte vale 8 y está bien.
  'dos-mal': [
    { ...REPOSO, nueve: true, llega: '00' },
    { ...REPOSO, nueve: true, llega: '00', cuenta: 'bit 7', senalado: 0 },
    { ...REPOSO, nueve: true, llega: '00', cuenta: '18 unos' },
    { ...REPOSO, nueve: true, llega: '00', cuenta: 'dos mal', comprobado: 'avisa' },
  ],
} satisfies Record<string, readonly Estado[]>;

export const estadoDelPaso = ((recorrido, paso) =>
  suPaso(PASOS[suRecorrido(PASOS, recorrido)], paso)) satisfies EstadoDelPaso<Estado>;
