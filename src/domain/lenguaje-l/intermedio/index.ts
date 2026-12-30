/** La representación intermedia de L y todo lo que se hace con ella: SSA, análisis, pases, registros y x86-64. */
export {
  constantes,
  definiciones,
  disponibles,
  signos,
  vivas,
  type Constancia,
  type Signo,
} from './analisis-de-flujo.ts';
export { bajar } from './bajar.ts';
export { calcularDominancia, domina, postordenInverso, type Dominancia } from './dominancia.ts';
export { ejecutarIr } from './ejecutar-ir.ts';
export {
  ESTRATEGIAS,
  ORDENES,
  resolverFlujo,
  type AnalisisDeFlujo,
  type Estrategia,
  type OrdenDeBloques,
  type Solucion,
} from './flujo.ts';
export { glosar } from './glosas.ts';
export { glosarX86 } from './glosas-x86.ts';
export {
  escribirFinal,
  escribirFuncionIr,
  escribirInstruccion,
  escribirProgramaIr,
  nombreDeBloque,
  nombreDeRegistro,
  predecesoresDe,
  sucesoresDe,
  type Bloque,
  type Final,
  type FuncionIr,
  type Instruccion,
  type Operacion,
  type Operando,
  type ProgramaIr,
} from './ir.ts';
export {
  ANALISIS,
  NOMBRES_DE_ANALISIS,
  motorDeFlujo,
  type ConfiguracionDeFlujo,
  type NombreDeAnalisis,
  type VistaDeFlujo,
} from './motor-de-flujo.ts';
export {
  FICHAS_DE_PASES,
  motorDeOptimizador,
  type ConfiguracionDeOptimizador,
  type VistaDeOptimizador,
} from './motor-de-optimizador.ts';
export {
  motorDeRegistros,
  type ConfiguracionDeRegistros,
  type VistaDeRegistros,
} from './motor-de-registros.ts';
export { motorDeSsa, type ConfiguracionDeSsa, type VistaDeSsa } from './motor-de-ssa.ts';
export { motorDeX86, type ConfiguracionDeX86, type VistaDeX86 } from './motor-de-x86.ts';
export { NOMBRES_DE_PASES, buclesDe, enSsa, optimizar, type Bucle, type NombreDePase } from './pases.ts';
export {
  conFisicos,
  derramesDe,
  interferenciasDe,
  intervalosDe,
  repartir,
  type OpcionesDeReparto,
  type Reparto,
} from './registros.ts';
export { quitarPhis } from './sin-ssa.ts';
export { construirSsaDeBraun } from './ssa-de-braun.ts';
export { FORMAS_DE_SSA, construirSsa, type FormaDeSsa } from './ssa.ts';
export { escribirFuncionX86, escribirModuloX86, generarX86, type FuncionX86, type ModuloX86 } from './x86.ts';
export * as PROGRAMAS_DE_EJEMPLO from './programas-de-ejemplo.ts';
