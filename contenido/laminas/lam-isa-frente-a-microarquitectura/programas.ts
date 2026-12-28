/**
 * Los programas que entran en los dos núcleos, y lo que dice la ISA que tiene que pasar con ellos.
 *
 * Los resultados los da la máquina de `ins-paso-a-paso`, que ejecuta las instrucciones de una en una y no sabe nada de
 * ningún núcleo. Lo que se vea en la lámina no puede contradecirla.
 */
import { mesaDePasoAPaso } from '#dominio/instrumentos/ins-paso-a-paso/instrumento.ts';
import { valorDe } from '#dominio/instrumentos/ins-paso-a-paso/maquina.ts';

/** Dónde dejan su resultado las comparaciones. Detrás de los dieciséis registros, que van de 0 a 15. */
export const BANDERAS = 16;

export interface Instruccion {
  readonly texto: string;
  /** Números de registro, de 0 (rax) a 15 (r15). */
  readonly lee: readonly number[];
  readonly escribe: number | null;
  /**
   * Quién la hace: una ALU, una de las que calculan direcciones o la que comprueba los saltos. Copiar un registro en otro
   * va aparte, porque hay núcleos en los que no lo hace nadie.
   */
  readonly usa: 'alu' | 'agu' | 'saltos' | 'copia';
  /** El nombre del sitio al que se puede saltar para llegar a ella. */
  readonly etiqueta?: string;
  /** Una instrucción que se añadió después a la ISA, y otra de las de siempre que deja lo mismo. */
  readonly nueva?: string;
}
export interface Programa {
  readonly instrucciones: readonly Instruccion[];
  /** Unos números en la memoria. `rdi` empieza con la dirección del primero. */
  readonly lista: readonly number[];
}

/** Lo que manda la ISA: qué instrucciones cuentan, en qué orden, y cómo quedan los registros detrás de cada una. */
export interface SegunLaIsa {
  readonly cuentan: readonly number[];
  readonly registros: readonly (readonly bigint[])[];
  /** La que no se puede hacer, si hay alguna. Con ella se acaba el programa. */
  readonly falla: number | null;
}

const [RAX, RCX, RDX, RSI, RDI] = [0, 1, 2, 6, 7];
const REGISTROS = ['rax', 'rcx', 'rdx', 'rbx', 'rsp', 'rbp', 'rsi', 'rdi', 'r8', 'r9'];
const nombre = (registro: number): string => `%${REGISTROS[registro] ?? 'rax'}`;

const pon = (valor: number, en: number): Instruccion => ({
  texto: `movq $${valor}, ${nombre(en)}`,
  lee: [],
  escribe: en,
  usa: 'alu',
});
const suma = (que: number, en: number): Instruccion => ({
  texto: `addq ${nombre(que)}, ${nombre(en)}`,
  lee: [que, en],
  escribe: en,
  usa: 'alu',
});
const copia = (de: number, en: number): Instruccion => ({
  texto: `movq ${nombre(de)}, ${nombre(en)}`,
  lee: [de],
  escribe: en,
  usa: 'copia',
});
const trae = (desde: number, base: number, en: number): Instruccion => ({
  texto: `movq ${desde === 0 ? '' : desde}(${nombre(base)}), ${nombre(en)}`,
  lee: [base],
  escribe: en,
  usa: 'agu',
});
const con = (...instrucciones: readonly Instruccion[]): Programa => ({ instrucciones, lista: [] });

export const PROGRAMAS = {
  ocho: con(
    pon(3, RAX),
    pon(5, RCX),
    pon(7, RDX),
    pon(9, RSI),
    suma(RCX, RAX),
    suma(RSI, RDX),
    suma(RDX, RAX),
    suma(RAX, RCX),
  ),
  /** Ninguna necesita a otra. */
  sueltas: con(...[RAX, RCX, RDX, RSI, RDI, 8, 9, 3].map((registro, i) => pon(i + 1, registro))),
  /** Cada una necesita a la de antes. */
  cadena: con(pon(1, RAX), ...Array.from({ length: 7 }, () => suma(RAX, RAX))),
  /** Cuatro parejas que usan el mismo registro de paso y no se piden nada unas a otras. */
  parejas: con(...[RCX, RDX, RSI, RDI].flatMap((donde, i) => [pon(3 + 2 * i, RAX), suma(RAX, donde)])),
  /** Un número y siete copias. */
  copias: con(pon(7, RAX), ...[RCX, RDX, 3, RSI, RDI, 8, 9].map((donde) => copia(RAX, donde))),
  lecturas: {
    instrucciones: [trae(0, RDI, RAX), trae(8, RDI, RCX), trae(16, RDI, RDX), suma(RCX, RAX)],
    lista: [5, 7, 9],
  },
  /** La segunda lee en la dirección 0, donde no hay nada. */
  nulo: con(pon(0, RAX), trae(0, RAX, RCX), pon(9, RDX), suma(RDX, RDX)),
  salto: con(
    pon(3, RAX),
    { texto: 'cmpq $3, %rax', lee: [RAX], escribe: BANDERAS, usa: 'alu' },
    { texto: 'je otra', lee: [BANDERAS], escribe: null, usa: 'saltos' },
    pon(1, RCX),
    pon(2, RDX),
    pon(4, RSI),
    { ...pon(9, RDI), etiqueta: 'otra' },
    suma(RDI, RAX),
  ),
  /** `popcnt` cuenta los unos que hay en un número. El 7 es `111`. */
  nueva: con(
    pon(7, RAX),
    { texto: 'popcntq %rax, %rcx', lee: [RAX], escribe: RCX, usa: 'alu', nueva: 'movq $3, %rcx' },
    suma(RAX, RCX),
    pon(1, RDX),
  ),
} as const satisfies Readonly<Record<string, Programa>>;
export type NombreDePrograma = keyof typeof PROGRAMAS;

/** Ejecuta el programa de principio a fin, instrucción a instrucción. */
export function segunLaIsa({ instrucciones, lista }: Programa): SegunLaIsa {
  const { motor } = mesaDePasoAPaso;
  const renglones = instrucciones.flatMap(({ texto, etiqueta, nueva }, cual) => [
    ...(etiqueta === undefined ? [] : [{ texto: `${etiqueta}:`, cual: null }]),
    { texto: nueva ?? texto, cual },
  ]);
  let estado = motor.iniciar({
    programa: renglones.map(({ texto }) => texto).join('\n'),
    registros: lista.length === 0 ? [] : [{ registro: 'rdi', valor: 'v' }],
    v: lista,
  });
  const leer = (): readonly bigint[] =>
    Array.from({ length: 16 }, (_, registro) => valorDe(estado.maquina, registro));
  const cuentan: number[] = [];
  const registros = [leer()];
  for (const _ of instrucciones) {
    estado = motor.reducir(estado, { tipo: 'ejecutar' }).estado;
    const cual = renglones[(estado.ultima ?? 0) - 1]?.cual ?? null;
    // Cuando ya no quedan instrucciones, la máquina se para sin haber ejecutado ninguna.
    if (cual === null || cual === cuentan.at(-1)) break;
    if (estado.maquina.final !== null) return { cuentan, registros, falla: cual };
    cuentan.push(cual);
    registros.push(leer());
  }
  return { cuentan, registros, falla: null };
}
