/**
 * La máquina de referencia: ejecuta el programa de una instrucción en una, en orden, y cada una termina
 * antes de que empiece la siguiente. Es lo que promete la arquitectura, y las mesas del laboratorio la
 * usan como vara de medir: una tubería o un núcleo fuera de orden tienen que dejar los registros y la
 * memoria igual que ella.
 *
 * Un fallo detiene la máquina en la instrucción que lo provoca, sin que esa instrucción escriba nada:
 * una carga o un almacenamiento desalineados o fuera de la memoria de datos, y un salto tomado a una
 * dirección que no es múltiplo de 4 (riscv-2026-isa-spec, apartado 2.1.5, pág. 33). Saltar fuera del
 * código también la detiene, en la dirección de destino, porque allí no hay instrucción que leer. Llegar
 * justo detrás de la última instrucción es el final normal del programa.
 */
import { DIRECCION_DEL_CODIGO } from './ensamblador.ts';
import type { Programa } from './ensamblador.ts';
import { bancosDe, destinoDe } from './instrucciones.ts';
import type { Registro } from './instrucciones.ts';
import { DIRECCION_DE_LOS_DATOS, crearMemoria, escribir, falloDeAcceso, leer } from './memoria.ts';
import type { Memoria } from './memoria.ts';
import { calcular } from './semantica.ts';
import type { Efecto } from './semantica.ts';

export type CausaDeParada =
  | 'fin'
  | 'salto-desalineado'
  | 'fuera-del-codigo'
  | 'carga-desalineada'
  | 'carga-fuera-de-memoria'
  | 'almacenamiento-desalineado'
  | 'almacenamiento-fuera-de-memoria';

/** La parada que provoca cada acceso a la memoria que no se puede hacer. */
export const CAUSA_DEL_FALLO = {
  carga: { desalineado: 'carga-desalineada', fuera: 'carga-fuera-de-memoria' },
  almacenamiento: { desalineado: 'almacenamiento-desalineado', fuera: 'almacenamiento-fuera-de-memoria' },
} as const;

/** Por qué se paró la máquina, en qué instrucción y con qué dirección. */
export interface Parada {
  readonly causa: CausaDeParada;
  readonly pc: number;
  readonly direccion: number;
}

export interface EstadoDeMaquina {
  readonly pc: number;
  readonly x: readonly number[];
  readonly f: readonly number[];
  readonly memoria: Memoria;
  /** Instrucciones terminadas. */
  readonly retiradas: number;
  readonly parada: Parada | null;
}

export interface ValorInicial extends Registro {
  readonly valor: number;
}

export interface OpcionesDeMaquina {
  /** Tamaño de la memoria de datos; 4 KiB si no se dice. */
  readonly bytesDeDatos?: number;
  /** Las primeras palabras de la memoria de datos. */
  readonly datos?: readonly number[];
  readonly registros?: readonly ValorInicial[];
}

/** Lo que hizo una instrucción: de dónde a dónde fue el contador de programa y qué escribió. */
export interface Ejecucion {
  readonly indice: number;
  readonly pc: number;
  readonly siguiente: number;
  readonly efecto: Efecto;
  readonly escritura: (Registro & { readonly valor: number }) | null;
}

export const BYTES_DE_DATOS = 4096;

const fin = (programa: Programa): number => DIRECCION_DEL_CODIGO + 4 * programa.instrucciones.length;

/** La parada que provoca llegar a `pc`: el final, fuera del código o ninguna. */
export function paradaAlLlegar(programa: Programa, pc: number): Parada | null {
  if (pc === fin(programa)) return { causa: 'fin', pc, direccion: pc };
  if (pc < DIRECCION_DEL_CODIGO || pc > fin(programa))
    return { causa: 'fuera-del-codigo', pc, direccion: pc };
  return null;
}

export function crearMaquina(programa: Programa, opciones: OpcionesDeMaquina = {}): EstadoDeMaquina {
  const memoria = crearMemoria(opciones.bytesDeDatos ?? BYTES_DE_DATOS, opciones.datos);
  const x = Array.from({ length: 32 }, () => 0);
  const f = Array.from({ length: 32 }, () => 0);
  x[2] = DIRECCION_DE_LOS_DATOS + memoria.bytes;
  for (const { banco, numero, valor } of opciones.registros ?? []) {
    if (banco === 'f') f[numero] = valor | 0;
    else if (numero !== 0) x[numero] = valor | 0;
  }
  const pc = DIRECCION_DEL_CODIGO;
  return { pc, x, f, memoria, retiradas: 0, parada: paradaAlLlegar(programa, pc) };
}

const conCambio = (lista: readonly number[], indice: number, valor: number): number[] =>
  lista.map((anterior, posicion) => (posicion === indice ? valor : anterior));

/** Lee el valor de los dos registros fuente de una instrucción; un campo sin usar vale 0. */
export function operandos(
  maquina: Pick<EstadoDeMaquina, 'x' | 'f'>,
  {
    operacion,
    rs1,
    rs2,
  }: { readonly operacion: Parameters<typeof bancosDe>[0]; readonly rs1: number; readonly rs2: number },
): readonly [number, number] {
  const [, banco1, banco2] = bancosDe(operacion);
  const leerDe = (banco: typeof banco1, numero: number): number =>
    banco === null ? 0 : ((banco === 'x' ? maquina.x : maquina.f)[numero] ?? 0);
  return [leerDe(banco1, rs1), leerDe(banco2, rs2)];
}

const parar = (maquina: EstadoDeMaquina, causa: CausaDeParada, pc: number, direccion: number) => ({
  maquina: { ...maquina, parada: { causa, pc, direccion } },
  ejecucion: null,
});

/** Ejecuta una instrucción. Si la máquina ya está parada, no hace nada. */
export function paso(
  programa: Programa,
  maquina: EstadoDeMaquina,
): { readonly maquina: EstadoDeMaquina; readonly ejecucion: Ejecucion | null } {
  if (maquina.parada !== null) return { maquina, ejecucion: null };
  const { pc } = maquina;
  const indice = (pc - DIRECCION_DEL_CODIGO) / 4;
  const ensamblada = programa.instrucciones[indice];
  if (ensamblada === undefined) return parar(maquina, 'fuera-del-codigo', pc, pc);
  const { instruccion } = ensamblada;
  const [a, b] = operandos(maquina, instruccion);
  const efecto = calcular(instruccion, a, b, pc);
  let siguiente = pc + 4;
  let resultado: number | null = null;
  let memoria = maquina.memoria;
  switch (efecto.tipo) {
    case 'valor':
      resultado = efecto.valor;
      break;
    case 'salto':
    case 'bifurcacion':
      if (efecto.tipo === 'salto' || efecto.tomada) {
        if (efecto.destino % 4 !== 0) return parar(maquina, 'salto-desalineado', pc, efecto.destino);
        siguiente = efecto.destino;
      }
      if (efecto.tipo === 'salto') resultado = efecto.valor;
      break;
    case 'carga': {
      const fallo = falloDeAcceso(memoria, efecto.direccion, efecto.ancho);
      if (fallo !== null) return parar(maquina, CAUSA_DEL_FALLO.carga[fallo], pc, efecto.direccion);
      resultado = leer(memoria, efecto.direccion, efecto.ancho, efecto.conSigno);
      break;
    }
    case 'almacenamiento': {
      const fallo = falloDeAcceso(memoria, efecto.direccion, efecto.ancho);
      if (fallo !== null) return parar(maquina, CAUSA_DEL_FALLO.almacenamiento[fallo], pc, efecto.direccion);
      memoria = escribir(memoria, efecto.direccion, efecto.ancho, efecto.valor);
      break;
    }
  }
  const destino = destinoDe(instruccion);
  const escritura = destino === null || resultado === null ? null : { ...destino, valor: resultado };
  const x = escritura?.banco === 'x' ? conCambio(maquina.x, escritura.numero, escritura.valor) : maquina.x;
  const f = escritura?.banco === 'f' ? conCambio(maquina.f, escritura.numero, escritura.valor) : maquina.f;
  return {
    maquina: {
      pc: siguiente,
      x,
      f,
      memoria,
      retiradas: maquina.retiradas + 1,
      parada: paradaAlLlegar(programa, siguiente),
    },
    ejecucion: { indice, pc, siguiente, efecto, escritura },
  };
}

/** Ejecuta hasta que la máquina se pare o hasta `limite` instrucciones. */
export function ejecutar(programa: Programa, maquina: EstadoDeMaquina, limite: number): EstadoDeMaquina {
  let actual = maquina;
  for (let vuelta = 0; vuelta < limite && actual.parada === null; vuelta += 1)
    actual = paso(programa, actual).maquina;
  return actual;
}
