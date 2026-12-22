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
  if (rd === null || rs1 === null) return null;
  return { operacion: 'addi', rd, rs1, rs2: null, inmediato: Number(partes?.['inmediato']) };
}

function leerDeMemoria(texto: string): Instruccion | null {
  const partes = DE_MEMORIA.exec(texto)?.groups;
  const dato = registroDe(partes?.['dato']);
  const rs1 = registroDe(partes?.['rs1']);
  if (dato === null || rs1 === null) return null;
  const inmediato = Number(partes?.['inmediato']);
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

/** Una cuenta con letras, más un número suelto: así «a0 + 4» más 4 es «a0 + 8». */
interface Valor {
  readonly cuenta: string;
  readonly suelto: number;
}

function escribirValor({ cuenta, suelto }: Valor): string {
  if (cuenta === '') return String(suelto);
  if (suelto === 0) return cuenta;
  return suelto > 0 ? `${cuenta} + ${String(suelto)}` : `${cuenta} - ${String(-suelto)}`;
}

const esUnaPieza = (texto: string): boolean => /^(?:\w+|\[[^[\]]*\])$/u.test(texto);
const entreParentesis = (texto: string): string => (esUnaPieza(texto) ? texto : `(${texto})`);

const SIGNO = { add: '+', sub: '-', xor: '^' } as const;

export interface Calculo {
  /** Qué queda en cada registro que el programa ha escrito. */
  readonly registros: Readonly<Partial<Record<Registro, string>>>;
  /** Qué queda en cada dirección que el programa ha escrito. */
  readonly memoria: Readonly<Record<string, string>>;
}

export function loQueCalcula(programa: readonly Instruccion[]): Calculo {
  const registros = new Map<Registro, Valor>();
  const memoria = new Map<string, Valor>();
  const valorDe = (registro: Registro): Valor =>
    registro === 'zero'
      ? { cuenta: '', suelto: 0 }
      : (registros.get(registro) ?? { cuenta: registro, suelto: 0 });

  const resultadoDe = ({ operacion, rs1, rs2, inmediato }: Instruccion): Valor => {
    const primero = valorDe(rs1);
    if (operacion === 'addi') {
      const cuenta = primero.cuenta === '' ? '' : entreParentesis(primero.cuenta);
      return { cuenta, suelto: primero.suelto + inmediato };
    }
    if (operacion === 'lw' || operacion === 'sw') {
      const direccion = escribirValor({ ...primero, suelto: primero.suelto + inmediato });
      return operacion === 'lw'
        ? (memoria.get(direccion) ?? { cuenta: `[${direccion}]`, suelto: 0 })
        : { cuenta: direccion, suelto: 0 };
    }
    const izquierda = entreParentesis(escribirValor(primero));
    const derecha = entreParentesis(escribirValor(valorDe(rs2 ?? 'zero')));
    return { cuenta: `${izquierda} ${SIGNO[operacion]} ${derecha}`, suelto: 0 };
  };

  for (const instruccion of programa) {
    const resultado = resultadoDe(instruccion);
    if (instruccion.rd === null) memoria.set(resultado.cuenta, valorDe(instruccion.rs2 ?? 'zero'));
    else if (instruccion.rd !== 'zero') registros.set(instruccion.rd, resultado);
  }
  const escritos = <Clave extends string>(valores: ReadonlyMap<Clave, Valor>) =>
    [...valores].map(([clave, valor]) => [clave, escribirValor(valor)] as const);
  return {
    registros: Object.fromEntries(escritos(registros)),
    memoria: Object.fromEntries(escritos(memoria)),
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
  const uno = loQueCalcula(original);
  const dos = loQueCalcula(otro);
  const direcciones = Object.keys(uno.memoria);
  return (
    direcciones.length === Object.keys(dos.memoria).length &&
    direcciones.every((direccion) => uno.memoria[direccion] === dos.memoria[direccion]) &&
    salidas.every((registro) => quedaEn(uno, registro) === quedaEn(dos, registro))
  );
}
