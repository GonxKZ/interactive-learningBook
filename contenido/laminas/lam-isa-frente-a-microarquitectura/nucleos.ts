/**
 * Un programa de ocho instrucciones y dos maneras de ejecutarlo.
 *
 * Los resultados los da la máquina de `ins-paso-a-paso`, que solo sabe de la ISA. Cuándo sale cada uno lo dice un
 * planificador con tres etapas: descifrar, calcular y apuntar. Los dos núcleos usan el mismo, con otros números.
 */
import { mesaDePasoAPaso } from '#dominio/instrumentos/ins-paso-a-paso/instrumento.ts';
import { valorDe } from '#dominio/instrumentos/ins-paso-a-paso/maquina.ts';

export interface Instruccion {
  readonly texto: string;
  /** Números de registro, de 0 (rax) a 15 (r15). */
  readonly lee: readonly number[];
  readonly escribe: number;
}

export const PROGRAMA: readonly Instruccion[] = [
  { texto: 'movq $3, %rax', lee: [], escribe: 0 },
  { texto: 'movq $5, %rcx', lee: [], escribe: 1 },
  { texto: 'movq $7, %rdx', lee: [], escribe: 2 },
  { texto: 'movq $9, %rsi', lee: [], escribe: 6 },
  { texto: 'addq %rcx, %rax', lee: [1, 0], escribe: 0 },
  { texto: 'addq %rsi, %rdx', lee: [6, 2], escribe: 2 },
  { texto: 'addq %rdx, %rax', lee: [2, 0], escribe: 0 },
  { texto: 'addq %rax, %rcx', lee: [0, 1], escribe: 1 },
];

/** Los dieciséis registros del programa después de tantas instrucciones, según la ISA. */
export const TRAS: readonly (readonly bigint[])[] = ((): readonly (readonly bigint[])[] => {
  const { motor } = mesaDePasoAPaso;
  const texto = PROGRAMA.map((una) => una.texto).join('\n');
  let estado = motor.iniciar({ programa: texto, registros: [], v: [] });
  const leer = (): readonly bigint[] =>
    Array.from({ length: 16 }, (_, cual) => valorDe(estado.maquina, cual));
  const tras = [leer()];
  for (const _ of PROGRAMA) {
    estado = motor.reducir(estado, { tipo: 'ejecutar' }).estado;
    tras.push(leer());
  }
  return tras;
})();

export interface Nucleo {
  /** Cuántas instrucciones descifra por ciclo. */
  readonly ancho: number;
  readonly alus: number;
  /** Cuántas casillas tiene para guardar valores. Con 16, cada registro tiene la suya y no se mueve. */
  readonly casillas: number;
}
export const SENCILLO: Nucleo = { ancho: 1, alus: 1, casillas: 16 };
export const ZEN_4: Nucleo = { ancho: 4, alus: 4, casillas: 224 };

/** En qué ciclo hace una instrucción cada cosa. El primer ciclo es el 1. */
export interface Viaje {
  readonly entra: number;
  readonly calcula: number;
  readonly alu: number;
  readonly acaba: number;
}

/** De qué instrucción anterior sale cada dato que lee esta. */
const espera = (cual: number): readonly number[] =>
  (PROGRAMA[cual]?.lee ?? []).flatMap((registro) => {
    const quien = PROGRAMA.slice(0, cual).findLastIndex(({ escribe }) => escribe === registro);
    return quien === -1 ? [] : [quien];
  });

/** Descifra por orden, calcula en cuanto están los datos y hay una ALU libre, y apunta por orden. */
export function planificar({ ancho, alus }: Nucleo): readonly Viaje[] {
  const viajes: Viaje[] = [];
  for (const cual of PROGRAMA.keys()) {
    const entra = Math.floor(cual / ancho) + 1;
    const conDatos = Math.max(entra, ...espera(cual).map((otra) => viajes[otra]?.calcula ?? 0)) + 1;
    let calcula = conDatos;
    const ocupadas = (ciclo: number): number => viajes.filter((otro) => otro.calcula === ciclo).length;
    while (ocupadas(calcula) >= alus) calcula += 1;
    const acaba = Math.max(calcula + 1, viajes.at(-1)?.acaba ?? 0);
    viajes.push({ entra, calcula, alu: ocupadas(calcula), acaba });
  }
  return viajes;
}

/** Cuántas instrucciones cuentan ya para el programa. */
export const acabadas = (viajes: readonly Viaje[], ciclo: number): number =>
  viajes.filter(({ acaba }) => acaba <= ciclo).length;

/**
 * Qué casillas guardan algún valor que hace falta. Al entrar, cada instrucción pide una para su resultado. Al acabar,
 * suelta la que tenía el valor anterior del mismo registro, que ya no puede pedir nadie.
 */
export function casillasEnUso(
  { casillas }: Nucleo,
  viajes: readonly Viaje[],
  ciclo: number,
): ReadonlySet<number> {
  const enUso = new Set(Array.from({ length: 16 }, (_, registro) => registro));
  if (casillas === 16) return enUso;
  const donde = new Map(Array.from({ length: 16 }, (_, registro) => [registro, registro]));
  for (const [cual, { escribe }] of PROGRAMA.entries()) {
    const viaje = viajes[cual];
    if (viaje === undefined || viaje.entra > ciclo) break;
    const anterior = donde.get(escribe) ?? escribe;
    const nueva = 16 + cual;
    enUso.add(nueva);
    donde.set(escribe, nueva);
    if (viaje.acaba <= ciclo) enUso.delete(anterior);
  }
  return enUso;
}
