/** De dónde sale la tira de saltos: de ejecutar un programa, de lo que escribe el lector o de sus decisiones. */
import { DIRECCION_DEL_CODIGO, ensamblar } from '../comun/riscv/ensamblador.ts';
import type { ErrorDeEnsamblado, Programa } from '../comun/riscv/ensamblador.ts';
import { claseDe } from '../comun/riscv/instrucciones.ts';
import type { Instruccion } from '../comun/riscv/instrucciones.ts';
import { crearMaquina, paso } from '../comun/riscv/maquina.ts';
import type { ClaseDeSalto, Salto, Sitio, Tira } from './tipos.ts';

export const SALTOS_COMO_MUCHO = 2000;
/** Cuántos saltos se pasan de golpe cuando se piden `cuantos`: al menos uno. */
export const saltosDeGolpe = (cuantos: number): number =>
  Number.isNaN(cuantos) ? 1 : Math.min(Math.max(Math.floor(cuantos), 1), SALTOS_COMO_MUCHO);
const INSTRUCCIONES_COMO_MUCHO = 40_000;

export interface Grabacion {
  readonly sitios: readonly Sitio[];
  readonly tira: readonly Salto[];
  readonly errores: readonly ErrorDeEnsamblado[];
  readonly cortada: boolean;
}

const LECTOR: Sitio = { pc: DIRECCION_DEL_CODIGO + 16, clase: 'condicional', texto: 'tu salto' };

const conError = (linea: number, mensaje: string): Grabacion => ({
  sitios: [],
  tira: [],
  errores: [{ linea, mensaje }],
  cortada: false,
});

/**
 * `ra` y `t0` son los registros de enlace: la especificación dice con ellos qué saltos apilan una dirección
 * de vuelta y cuáles la sacan (riscv-2026-isa-spec, pág. 35). Falta el que hace las dos cosas a la vez, que
 * aquí solo apila.
 */
const esDeEnlace = (registro: number): boolean => registro === 1 || registro === 5;

/** `call` son dos instrucciones, `auipc` y `jalr`, y entre las dos llevan escrito el destino. */
const esElFinalDeUnCall = ({ rd, rs1 }: Instruccion, anterior: Instruccion | undefined): boolean =>
  anterior?.operacion === 'auipc' && anterior.rd === rs1 && rs1 === rd;

/** Qué clase de salto es, o `null` si no hay nada que apostar: no salta o su destino no cambia nunca. */
function claseDelSalto({ instrucciones }: Programa, indice: number): ClaseDeSalto | null {
  const instruccion = instrucciones[indice]?.instruccion;
  if (instruccion === undefined) return null;
  const { operacion, rd, rs1 } = instruccion;
  if (claseDe(operacion) === 'bifurcacion') return 'condicional';
  if (operacion === 'jal') return esDeEnlace(rd) ? 'llamada' : null;
  if (operacion !== 'jalr') return null;
  if (esDeEnlace(rd))
    return esElFinalDeUnCall(instruccion, instrucciones[indice - 1]?.instruccion)
      ? 'llamada'
      : 'llamada-indirecta';
  return esDeEnlace(rs1) ? 'vuelta' : 'indirecto';
}

function grabarPrograma(
  programa: Programa,
  { datos, registros }: Tira & { readonly tipo: 'programa' },
): Grabacion {
  let maquina = crearMaquina(programa, {
    ...(datos === undefined ? {} : { datos }),
    ...(registros === undefined ? {} : { registros }),
  });
  const pasos: { readonly indice: number; readonly tomado: boolean; readonly destino: number }[] = [];
  while (
    maquina.parada === null &&
    maquina.retiradas < INSTRUCCIONES_COMO_MUCHO &&
    pasos.length < SALTOS_COMO_MUCHO
  ) {
    const { maquina: despues, ejecucion } = paso(programa, maquina);
    maquina = despues;
    if (ejecucion === null) continue;
    const { indice, efecto, siguiente } = ejecucion;
    if (claseDelSalto(programa, indice) === null) continue;
    if (efecto.tipo === 'bifurcacion') pasos.push({ indice, tomado: efecto.tomada, destino: efecto.destino });
    else pasos.push({ indice, tomado: true, destino: siguiente });
  }
  const indices = [...new Set(pasos.map(({ indice }) => indice))].toSorted((a, b) => a - b);
  return {
    sitios: indices.flatMap((indice) => {
      const ensamblada = programa.instrucciones[indice];
      const clase = claseDelSalto(programa, indice);
      return ensamblada === undefined || clase === null
        ? []
        : [{ pc: ensamblada.direccion, clase, texto: ensamblada.escrito }];
    }),
    tira: pasos.map(({ indice, tomado, destino }) => ({ sitio: indices.indexOf(indice), tomado, destino })),
    errores: [],
    cortada: maquina.parada === null,
  };
}

function leerEscrita(filas: string, repeticiones: number): Grabacion {
  const leidas: string[] = [];
  for (const [orden, fila] of filas.split('\n').entries()) {
    const letras = fila.replace(/\s/gu, '').toUpperCase();
    const extrana = /[^SN]/u.exec(letras);
    if (extrana !== null)
      return conError(
        orden + 1,
        `Aquí solo valen S, si el salto se toma, y N, si no. Hay una «${extrana[0]}».`,
      );
    if (letras !== '') leidas.push(letras);
  }
  if (leidas.length === 0)
    return conError(
      1,
      'La tira está vacía. Escribe una S por cada vez que se toma el salto y una N por cada vez que no.',
    );
  const sitios = leidas.map((_, orden): Sitio => ({
    pc: DIRECCION_DEL_CODIGO + 4 * orden,
    clase: 'condicional',
    texto: `salto ${String.fromCodePoint(65 + (orden % 26))}`,
  }));
  const largo = Math.max(...leidas.map(({ length }) => length));
  const vuelta = Array.from({ length: largo }, (_, columna) =>
    leidas.flatMap((letras, sitio): Salto[] => {
      const letra = letras[columna];
      return letra === undefined ? [] : [{ sitio, tomado: letra === 'S', destino: DIRECCION_DEL_CODIGO }];
    }),
  ).flat();
  const pedidas = Number.isNaN(repeticiones) ? 1 : Math.max(Math.floor(repeticiones), 1);
  const caben = Math.min(pedidas, Math.ceil(SALTOS_COMO_MUCHO / vuelta.length));
  const tira = Array.from({ length: caben }, () => vuelta).flat();
  return {
    sitios,
    tira: tira.slice(0, SALTOS_COMO_MUCHO),
    errores: [],
    cortada: pedidas > caben || tira.length > SALTOS_COMO_MUCHO,
  };
}

export function grabar(origen: Tira): Grabacion {
  switch (origen.tipo) {
    case 'lector':
      return { sitios: [LECTOR], tira: [], errores: [], cortada: false };
    case 'escrita':
      return leerEscrita(origen.filas, origen.repeticiones);
    case 'programa': {
      const ensamblado = ensamblar(origen.programa);
      return ensamblado.correcto
        ? grabarPrograma(ensamblado.programa, origen)
        : { sitios: [], tira: [], errores: ensamblado.errores, cortada: false };
    }
  }
}
