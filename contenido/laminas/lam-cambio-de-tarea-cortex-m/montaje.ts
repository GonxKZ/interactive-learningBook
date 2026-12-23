/**
 * Un cambio de tarea, palabra a palabra.
 *
 * El procesador y la SRAM son dos trozos de silicio. Cada palabra de una tarea es una ficha con luz que conserva su
 * identificador, así que se la ve salir de su registro y posarse en la pila, y al revés. Las pilas crecen hacia
 * quien mira, y las direcciones más bajas son las de delante.
 *
 * Al copiar un registro en la memoria su valor sigue también en el registro, hasta que alguien escriba encima. Aquí
 * se dibuja solo la copia que cuenta, la que sobrevive.
 */
import { suNumero, suRecorrido } from '#dominio/montaje/contrato.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import type { Impreso, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

export interface Estado {
  readonly recorrido: 'tercer-tic' | 'sin-cambio';
  /** Paso del recorrido de la lámina en el que se está. `null` en reposo. */
  readonly paso: number | null;
}

export const REPOSO: Estado = { recorrido: 'tercer-tic', paso: null };

/** Cada paso de los recorridos de la lámina, contado desde 0. */
export const estadoDelPaso = ((recorrido, paso) => {
  const suyo = suRecorrido(FOTOS, recorrido);
  return { recorrido: suyo, paso: suNumero(FOTOS[suyo], paso) };
}) satisfies EstadoDelPaso<Estado>;

type Letra = 'a' | 'b';
type Grupo = 'procesador' | 'rtos';

interface Palabra {
  readonly registro: string;
  readonly valor: string;
}

const LETRAS = ['a', 'b'] as const;
const MARCA = { a: 'aaaa00', b: 'bbbb00' } as const;
const R1 = { a: '0000012b', b: '000000f1' } as const;
const PC = { a: '08000172', b: '08000182' } as const;
const EXC_RETURN = 8;

/** De la dirección más baja a la más alta. Son los valores de `ejemplos/rtos-por-dentro/pendsv/traza.txt`. */
const palabrasDe = (letra: Letra): Readonly<Record<Grupo, readonly Palabra[]>> => ({
  rtos: [
    ...[4, 5, 6, 7, 8, 9, 10, 11].map((numero) => ({
      registro: `R${String(numero)}`,
      valor: `${MARCA[letra]}${numero.toString(16).padStart(2, '0')}`,
    })),
    { registro: 'EXC_RETURN', valor: 'fffffffd' },
  ],
  procesador: [
    { registro: 'R0', valor: '20000218' },
    { registro: 'R1', valor: R1[letra] },
    { registro: 'R2', valor: '00000000' },
    { registro: 'R3', valor: '00000000' },
    { registro: 'R12', valor: '00000000' },
    { registro: 'LR', valor: '00000000' },
    { registro: 'PC', valor: PC[letra] },
    { registro: 'xPSR', valor: '01000000' },
  ],
});

/** Dónde está cada cosa en un momento dado. */
interface Foto {
  /** Qué palabras de cada tarea están en los registros. Las demás están en su pila. */
  readonly enRegistros: Readonly<Record<Letra, readonly Grupo[]>>;
  /** De quién es el `EXC_RETURN` que hay en LR. Mientras corre una tarea no hay ninguno. */
  readonly enLr: Letra | null;
  readonly psp: { readonly letra: Letra; readonly palabra: number };
  readonly actual: Letra;
  /** Las tareas aparcadas, cuya ficha dice la verdad. */
  readonly aparcadas: readonly Letra[];
  /** El bloque que trabaja. `otro` es el manejador de una interrupción cualquiera, que no cambia de tarea. */
  readonly activo: 'apilado' | 'systick' | 'pendsv' | 'elegir' | 'otro' | null;
  /** Las palabras que se acaban de mover. */
  readonly recien: readonly `${Letra}-${Grupo}`[];
}

const CORRE_A: Foto = {
  enRegistros: { a: ['procesador', 'rtos'], b: [] },
  enLr: null,
  psp: { letra: 'a', palabra: 17 },
  actual: 'a',
  aparcadas: ['b'],
  activo: null,
  recien: [],
};
const DENTRO: Foto = {
  ...CORRE_A,
  enRegistros: { a: ['rtos'], b: [] },
  enLr: 'a',
  psp: { letra: 'a', palabra: 9 },
};
const GUARDADA: Foto = {
  ...DENTRO,
  enRegistros: { a: [], b: [] },
  enLr: null,
  activo: 'pendsv',
};
const CARGADA: Foto = {
  ...GUARDADA,
  enRegistros: { a: [], b: ['rtos'] },
  enLr: 'b',
  actual: 'b',
  aparcadas: ['a', 'b'],
};
const CORRE_B: Foto = {
  enRegistros: { a: [], b: ['procesador', 'rtos'] },
  enLr: null,
  psp: { letra: 'b', palabra: 17 },
  actual: 'b',
  aparcadas: ['a'],
  activo: null,
  recien: [],
};

/** Una por cada paso de los recorridos de la lámina. */
export const FOTOS: Readonly<Record<Estado['recorrido'], readonly Foto[]>> = {
  'tercer-tic': [
    CORRE_A,
    { ...DENTRO, activo: 'apilado', recien: ['a-procesador'] },
    { ...DENTRO, recien: ['a-procesador'] },
    { ...DENTRO, activo: 'systick' },
    { ...DENTRO, activo: 'pendsv' },
    { ...GUARDADA, recien: ['a-rtos'] },
    { ...GUARDADA, aparcadas: ['a', 'b'] },
    { ...GUARDADA, aparcadas: ['a', 'b'], actual: 'b', activo: 'elegir' },
    { ...GUARDADA, aparcadas: ['a', 'b'], actual: 'b' },
    { ...CARGADA, recien: ['b-rtos'] },
    { ...CARGADA, psp: { letra: 'b', palabra: 9 } },
    { ...CORRE_B, activo: 'apilado', recien: ['b-procesador'] },
    CORRE_B,
  ],
  'sin-cambio': [
    CORRE_A,
    { ...DENTRO, activo: 'apilado', recien: ['a-procesador'] },
    { ...DENTRO, activo: 'otro' },
    DENTRO,
    { ...CORRE_A, recien: ['a-procesador'] },
  ],
};

const SUELO = 0.5;
const FICHA: V3 = [5.4, 0.35, 0.95];
const HUECO = 0.1;

const NUCLEO_X = -12.2;
const COLUMNA: Readonly<Record<Grupo, number>> = {
  rtos: -17.6,
  procesador: -11.6,
};
const FILA = 1.9;
const enRegistro = (grupo: Grupo, fila: number): V3 => [
  COLUMNA[grupo],
  SUELO + HUECO,
  (fila - 3.5) * FILA + 0.6,
];
const LR = enRegistro('procesador', 5);

const PILA_X: Readonly<Record<Letra, number>> = { a: 11.2, b: 17.9 };
const PISO: Readonly<Record<'pila' | 'grupo' | 'hueco' | 'ficha', number>> = {
  pila: SUELO,
  grupo: SUELO + 0.25,
  hueco: SUELO + 0.45,
  ficha: SUELO + 0.45 + HUECO,
};
/** `palabra` cuenta desde la dirección más baja. Las de detrás son las que guarda el procesador. */
const zEnPila = (palabra: number): number => 8.2 - palabra * 1.05 - (palabra > EXC_RETURN ? 0.3 : 0);

const idDe = (letra: Letra, { registro }: Palabra): string =>
  `${letra}-${registro.toLowerCase().replace('_', '-')}`;

const rotulo = (texto: string, cuerpo: number, z = 0): readonly Impreso[] => [
  { texto, en: [0, z], cuerpo, letra: 'codigo' },
];

/** Las casillas del chip. Lo que va dentro se mueve, y la casilla se queda. */
const CASILLAS: readonly Solido[] = (['rtos', 'procesador'] as const).flatMap((grupo) => {
  const ocho = palabrasDe('a')[grupo].slice(0, 8);
  return ocho.map(({ registro }, fila): Solido => {
    const [x, , z] = enRegistro(grupo, fila);
    const pieza =
      grupo === 'rtos'
        ? 'preservados'
        : registro === 'PC'
          ? 'pc'
          : registro === 'LR' || registro === 'xPSR'
            ? 'nucleo'
            : 'comunes';
    return {
      id: `casilla-${registro.toLowerCase()}`,
      pieza,
      forma: 'caja',
      en: [x, SUELO, z],
      mide: [5.7, HUECO, 1.5],
      material: 'oxido',
      aparte: [0, 1.5, 0],
      turno: 0.5,
      impresos: rotulo(registro, 0.7),
    };
  });
});

const bloque = (id: string, pieza: string, en: V3, mide: V3, texto: string, activo = false): Solido => ({
  id,
  pieza,
  forma: 'caja',
  en,
  mide: activo ? [mide[0], mide[1] * 2, mide[2]] : mide,
  material: 'papel',
  ...(activo ? { tono: 0.3 } : {}),
  aparte: [0, 2.4, 0],
  turno: 0.6,
  impresos: rotulo(texto, 0.75),
});

function procesador({ activo }: Foto): readonly Solido[] {
  return [
    {
      id: 'nucleo',
      pieza: 'nucleo',
      forma: 'caja',
      en: [NUCLEO_X, 0, 0],
      mide: [18, SUELO, 18.4],
      material: 'silicio',
    },
    ...CASILLAS,
    bloque('psp', 'psp', [-5.9, SUELO, -4.6], [4.2, 0.4, 2.4], 'PSP'),
    bloque('msp', 'msp', [-5.9, SUELO, -0.8], [4.2, 0.4, 2.4], 'MSP'),
    {
      id: 'apilado',
      pieza: 'apilado',
      forma: 'caja',
      en: [-5.9, SUELO, 4.6],
      mide: [4.2, activo === 'apilado' ? 1.4 : 0.7, 5],
      material: 'tungsteno',
      tono: activo === 'apilado' ? 0.4 : 0,
      aparte: [0, 2.4, 0],
      turno: 0.55,
      impresos: [
        {
          texto: 'apilado',
          en: [0, 0],
          cuerpo: 0.75,
          letra: 'interfaz',
          tinta: 'claro',
        },
      ],
    },
    {
      id: 'manejadores',
      pieza: 'manejadores',
      forma: 'caja',
      en: [NUCLEO_X, 0, -13.2],
      mide: [18, 0.3, 4.4],
      material: 'carton',
    },
    bloque('systick', 'systick', [-18.95, 0.3, -13.2], [4.1, 0.4, 2.8], 'SysTick', activo === 'systick'),
    bloque('pendsv', 'pendsv', [-14.45, 0.3, -13.2], [4.1, 0.4, 2.8], 'PendSV', activo === 'pendsv'),
    bloque('elegir', 'manejadores', [-9.95, 0.3, -13.2], [4.1, 0.4, 2.8], 'elegir', activo === 'elegir'),
    bloque('otro', 'manejadores', [-5.45, 0.3, -13.2], [4.1, 0.4, 2.8], 'otro', activo === 'otro'),
  ];
}

function memoria(foto: Foto): readonly Solido[] {
  return [
    {
      id: 'memoria',
      pieza: 'memoria',
      forma: 'caja',
      en: [12, 0, -0.8],
      mide: [19.6, SUELO, 21.4],
      material: 'silicio',
      tono: 0.12,
    },
    bloque('actual', 'actual', [5, SUELO, -6.4], [4.4, 0.4, 2.4], 'actual'),
    bloque('ficha-a', 'ficha-a', [5, SUELO, -0.6], [4.4, 0.4, 2.4], 'ficha a'),
    bloque('ficha-b', 'ficha-b', [5, SUELO, 4.2], [4.4, 0.4, 2.4], 'ficha b'),
    ...LETRAS.flatMap((letra) => laPila(foto, letra)),
  ];
}

function laPila(foto: Foto, letra: Letra): readonly Solido[] {
  const x = PILA_X[letra];
  const { rtos, procesador: hechas } = palabrasDe(letra);
  const bandeja = (grupo: Grupo, desde: number, hasta: number): Solido => {
    const [delante, detras] = [zEnPila(desde) + 0.55, zEnPila(hasta) - 0.55];
    return {
      id: `bandeja-${letra}-${grupo}`,
      pieza: `${letra}-${grupo}`,
      forma: 'caja',
      en: [x, PISO.grupo, (delante + detras) / 2],
      mide: [6, 0.2, delante - detras],
      material: grupo === 'rtos' ? 'papel' : 'tungsteno',
      aparte: [0, 0.8, 0],
      turno: 0.4,
    };
  };
  return [
    {
      id: `pila-${letra}`,
      pieza: `pila-${letra}`,
      forma: 'caja',
      en: [x, PISO.pila, -0.8],
      mide: [6.3, 0.25, 20.6],
      material: 'carton',
      impresos: rotulo(`pila de tarea_${letra}`, 0.6, -9.7),
    },
    bandeja('rtos', 0, EXC_RETURN),
    bandeja('procesador', EXC_RETURN + 1, 16),
    ...[...rtos, ...hechas].flatMap((palabra, cual) => laPalabra(foto, letra, palabra, cual)),
  ];
}

/** El hueco de una palabra en la pila, que está siempre, y la palabra, que va y viene. */
function laPalabra(foto: Foto, letra: Letra, palabra: Palabra, cual: number): readonly Solido[] {
  const id = idDe(letra, palabra);
  const x = PILA_X[letra];
  const grupo: Grupo = cual <= EXC_RETURN ? 'rtos' : 'procesador';
  const hueco: Solido = {
    id: `hueco-${id}`,
    pieza: id,
    forma: 'caja',
    en: [x, PISO.hueco, zEnPila(cual)],
    mide: [5.7, HUECO, 1],
    material: 'oxido',
    aparte: [0, 1.2, 0],
    turno: 0.3,
  };
  const dentro = foto.enRegistros[letra].includes(grupo);
  const esElRegreso = cual === EXC_RETURN;
  // Mientras corre su tarea, el `EXC_RETURN` no existe. Lo pone el procesador en LR al entrar en la excepción.
  if (esElRegreso && dentro && foto.enLr !== letra) return [hueco];
  const fila = cual <= EXC_RETURN ? cual : cual - EXC_RETURN - 1;
  return [
    hueco,
    {
      id,
      pieza: id,
      forma: 'caja',
      en: !dentro ? [x, PISO.ficha, zEnPila(cual)] : esElRegreso ? LR : enRegistro(grupo, fila),
      mide: FICHA,
      material: 'dato',
      luz: foto.recien.includes(`${letra}-${grupo}`) ? 1 : 0.35,
      aparte: [0, 2.6, 0],
      turno: 0.02 * cual,
      impresos: rotulo(`${palabra.registro} ${palabra.valor}`, esElRegreso ? 0.465 : 0.55),
    },
  ];
}

function punteros({ psp, actual, aparcadas }: Foto): readonly Solido[] {
  const hilo = (id: string, pieza: string, en: V3, hasta: V3, arco: number): Solido => ({
    id: `hilo-${id}`,
    pieza,
    forma: 'hilo',
    en,
    hasta,
    radio: 0.09,
    arco,
    material: 'cobre',
    // Suben con el bloque del que salen.
    aparte: [0, 2.4, 0],
    turno: 0.6,
  });
  const zFicha = { a: -0.6, b: 4.2 } as const;
  return [
    hilo('psp', 'psp', [-3.8, 0.8, -4.6], [PILA_X[psp.letra] - 3, PISO.ficha, zEnPila(psp.palabra) + 0.5], 4),
    hilo('actual', 'actual', [2.8, 0.8, -6.4], [2.8, 0.8, zFicha[actual]], 1.6),
    ...aparcadas.map((letra) =>
      hilo(
        `ficha-${letra}`,
        `ficha-${letra}`,
        [7.2, 0.8, zFicha[letra]],
        [PILA_X[letra] - 2.9, PISO.ficha, zEnPila(0)],
        letra === 'a' ? 1.4 : 3,
      ),
    ),
  ];
}

export function montaje({ recorrido, paso }: Estado): Montaje {
  const foto = (paso === null ? undefined : FOTOS[recorrido][paso]) ?? CORRE_A;
  return {
    metros: 0.01,
    pose: { mira: [0, 0.4, -1.8], distancia: 88, grados: -6, altura: 54 },
    solidos: [...procesador(foto), ...memoria(foto), ...punteros(foto)],
  };
}
