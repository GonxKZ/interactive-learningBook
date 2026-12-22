/**
 * Las instrucciones que entiende el diagrama de ciclos y lo que calcula un programa hecho con ellas.
 *
 * El resultado se calcula con letras en vez de con números: `lw t0, 8(a0)` deja en `t0` el texto
 * «[a0 + 8]». Así, dos programas con las instrucciones en distinto orden son iguales si acaban en la
 * misma cuenta, sin depender de con qué números se prueben.
 */

export const REGISTROS = [
  'zero',
  'a0',
  'a1',
  'a2',
  'a3',
  'a4',
  'a5',
  't0',
  't1',
  't2',
  't3',
  't4',
  't5',
  't6',
] as const;
export type Registro = (typeof REGISTROS)[number];

export type Operacion = 'add' | 'sub' | 'xor' | 'addi' | 'lw' | 'sw';

export interface Instruccion {
  readonly operacion: Operacion;
  /** Donde deja el resultado; `null` si no escribe ningún registro. */
  readonly rd: Registro | null;
  readonly rs1: Registro;
  readonly rs2: Registro | null;
  readonly inmediato: number;
}

export const esRegistro = (texto: string): texto is Registro =>
  REGISTROS.some((registro) => registro === texto);

/** El número de una `addi`, una `lw` o una `sw` tiene 12 bits, y uno es el signo. */
const INMEDIATO_MENOR = -2048;
const INMEDIATO_MAYOR = 2047;
const cabe = (inmediato: number): boolean => inmediato >= INMEDIATO_MENOR && inmediato <= INMEDIATO_MAYOR;

const registroDe = (texto: string | undefined): Registro | null =>
  texto !== undefined && esRegistro(texto) ? texto : null;

const DE_TRES = /^(?<operacion>add|sub|xor)\s+(?<rd>\w+),\s*(?<rs1>\w+),\s*(?<rs2>\w+)$/u;
const CON_INMEDIATO = /^addi\s+(?<rd>\w+),\s*(?<rs1>\w+),\s*(?<inmediato>-?\d+)$/u;
const DE_MEMORIA = /^(?<operacion>lw|sw)\s+(?<dato>\w+),\s*(?<inmediato>-?\d+)\((?<rs1>\w+)\)$/u;

function leerDeTres(texto: string): Instruccion | null {
  const partes = DE_TRES.exec(texto)?.groups;
  const operacion = (['add', 'sub', 'xor'] as const).find((nombre) => nombre === partes?.['operacion']);
  const rd = registroDe(partes?.['rd']);
  const rs1 = registroDe(partes?.['rs1']);
  const rs2 = registroDe(partes?.['rs2']);
  if (operacion === undefined || rd === null || rs1 === null || rs2 === null) return null;
  return { operacion, rd, rs1, rs2, inmediato: 0 };
}

function leerConInmediato(texto: string): Instruccion | null {
  const partes = CON_INMEDIATO.exec(texto)?.groups;
  const rd = registroDe(partes?.['rd']);
  const rs1 = registroDe(partes?.['rs1']);
  const inmediato = Number(partes?.['inmediato']);
  if (rd === null || rs1 === null || !cabe(inmediato)) return null;
  return { operacion: 'addi', rd, rs1, rs2: null, inmediato };
}

function leerDeMemoria(texto: string): Instruccion | null {
  const partes = DE_MEMORIA.exec(texto)?.groups;
  const dato = registroDe(partes?.['dato']);
  const rs1 = registroDe(partes?.['rs1']);
  const inmediato = Number(partes?.['inmediato']);
  if (dato === null || rs1 === null || !cabe(inmediato)) return null;
  return partes?.['operacion'] === 'lw'
    ? { operacion: 'lw', rd: dato, rs1, rs2: null, inmediato }
    : { operacion: 'sw', rd: null, rs1, rs2: dato, inmediato };
}

/** Lee una línea de ensamblador. Da `null` si no es una de las seis instrucciones, bien escrita. */
export const leerInstruccion = (texto: string): Instruccion | null =>
  leerDeTres(texto) ?? leerConInmediato(texto) ?? leerDeMemoria(texto);

export function escribirInstruccion({ operacion, rd, rs1, rs2, inmediato }: Instruccion): string {
  if (operacion === 'lw') return `lw ${String(rd)}, ${String(inmediato)}(${rs1})`;
  if (operacion === 'sw') return `sw ${String(rs2)}, ${String(inmediato)}(${rs1})`;
  return `${operacion} ${String(rd)}, ${rs1}, ${rs2 ?? String(inmediato)}`;
}

/** Los registros que lee, sin repetir y sin `zero`, que siempre vale 0 y no espera a nadie. */
export const registrosQueLee = ({ rs1, rs2 }: Instruccion): readonly Registro[] =>
  [...new Set([rs1, rs2])].filter((registro) => registro !== null && registro !== 'zero');

/**
 * Una cuenta con letras, más un número suelto: así «a0 + 4» más 4 es «a0 + 8». La `cuenta` va como la escribió el
 * programa, que es como se lee. La `clave` es la misma con los operandos de cada suma y de cada O exclusiva en
 * orden alfabético, que es como se compara, porque cambiarlos de sitio no cambia el resultado.
 */
interface Valor {
  readonly cuenta: string;
  readonly clave: string;
  readonly suelto: number;
}

const esUnaPieza = (texto: string): boolean => /^(?:\w+|\[[^[\]]*\])$/u.test(texto);
const entreParentesis = (texto: string): string => (esUnaPieza(texto) ? texto : `(${texto})`);

function conSuelto(cuenta: string, suelto: number): string {
  if (cuenta === '') return String(suelto);
  if (suelto === 0) return cuenta;
  const base = entreParentesis(cuenta);
  return suelto > 0 ? `${base} + ${String(suelto)}` : `${base} - ${String(-suelto)}`;
}
const seLee = ({ cuenta, suelto }: Valor): string => conSuelto(cuenta, suelto);
const seCompara = ({ clave, suelto }: Valor): string => conSuelto(clave, suelto);

const numero = (suelto: number): Valor => ({ cuenta: '', clave: '', suelto });
/** Algo que no se puede partir más: un registro del principio o lo que hay en una dirección. */
const pieza = (cuenta: string, clave = cuenta): Valor => ({ cuenta, clave, suelto: 0 });

const SIGNO = { add: '+', sub: '-', xor: '^' } as const;

function operar(operacion: keyof typeof SIGNO, uno: Valor, otro: Valor): Valor {
  const unir = (lados: readonly string[]): string => lados.map(entreParentesis).join(` ${SIGNO[operacion]} `);
  const claves = [seCompara(uno), seCompara(otro)];
  return pieza(unir([seLee(uno), seLee(otro)]), unir(operacion === 'sub' ? claves : claves.toSorted()));
}

/** Lo que queda al acabar. Las direcciones se buscan por su clave y se enseñan como se escribieron. */
interface Huella {
  readonly registros: ReadonlyMap<Registro, Valor>;
  readonly memoria: ReadonlyMap<string, { readonly direccion: Valor; readonly valor: Valor }>;
  readonly bases: ReadonlyMap<string, string>;
}

function ejecutar(programa: readonly Instruccion[]): Huella {
  const registros = new Map<Registro, Valor>();
  const memoria = new Map<string, { readonly direccion: Valor; readonly valor: Valor }>();
  const bases = new Map<string, string>();
  const valorDe = (registro: Registro): Valor =>
    registro === 'zero' ? numero(0) : (registros.get(registro) ?? pieza(registro));
  const guardar = (rd: Registro, valor: Valor): void => {
    if (rd !== 'zero') registros.set(rd, valor);
  };

  for (const { operacion, rd, rs1, rs2, inmediato } of programa) {
    const primero = valorDe(rs1);
    const segundo = valorDe(rs2 ?? 'zero');
    if (operacion === 'add' || operacion === 'sub' || operacion === 'xor') {
      guardar(rd ?? 'zero', operar(operacion, primero, segundo));
      continue;
    }
    const conInmediato: Valor = { ...primero, suelto: primero.suelto + inmediato };
    if (operacion === 'addi') {
      guardar(rd ?? 'zero', conInmediato);
      continue;
    }
    bases.set(primero.clave, primero.cuenta);
    const donde = seCompara(conInmediato);
    if (operacion === 'sw') memoria.set(donde, { direccion: conInmediato, valor: segundo });
    else guardar(rd ?? 'zero', memoria.get(donde)?.valor ?? pieza(`[${seLee(conInmediato)}]`, `[${donde}]`));
  }
  return { registros, memoria, bases };
}

export interface Calculo {
  /** Qué queda en cada registro que el programa ha escrito. */
  readonly registros: Readonly<Partial<Record<Registro, string>>>;
  /** Qué queda en cada dirección que el programa ha escrito. */
  readonly memoria: Readonly<Record<string, string>>;
  /** De qué valor parten las direcciones que usa. Con letras no se sabe si dos distintos son el mismo. */
  readonly bases: readonly string[];
}

export function loQueCalcula(programa: readonly Instruccion[]): Calculo {
  const { registros, memoria, bases } = ejecutar(programa);
  return {
    registros: Object.fromEntries([...registros].map(([registro, valor]) => [registro, seLee(valor)])),
    memoria: Object.fromEntries(
      [...memoria.values()].map(({ direccion, valor }) => [seLee(direccion), seLee(valor)]),
    ),
    bases: [...bases.values()],
  };
}

/** Lo que hay en un registro al acabar. Si nadie lo ha escrito, lo que había. */
export const quedaEn = ({ registros }: Calculo, registro: Registro): string =>
  registros[registro] ?? registro;

/** Si los dos dejan lo mismo en la memoria y en los registros que importan al acabar. */
export function calculaLoMismo(
  original: readonly Instruccion[],
  otro: readonly Instruccion[],
  salidas: readonly Registro[],
): boolean {
  const uno = ejecutar(original);
  const dos = ejecutar(otro);
  const enRegistro = ({ registros }: Huella, registro: Registro): string =>
    seCompara(registros.get(registro) ?? pieza(registro));
  const enMemoria = ({ memoria }: Huella, donde: string): string | null => {
    const guardado = memoria.get(donde);
    return guardado === undefined ? null : seCompara(guardado.valor);
  };
  return (
    uno.memoria.size === dos.memoria.size &&
    [...uno.memoria.keys()].every((donde) => enMemoria(uno, donde) === enMemoria(dos, donde)) &&
    salidas.every((registro) => enRegistro(uno, registro) === enRegistro(dos, registro))
  );
}
