/** Lo que el resto del libro usa de L. Lo demás son piezas internas y pueden cambiar. */
export { analizar, type Analisis, type ProgramaComprobado } from './analisis.ts';
export * from './arbol.ts';
export * from './ast.ts';
export {
  comprobarTipos,
  seSostiene,
  type Juicio,
  type Premisa,
  type SucesoDeTipos,
  type TiposComprobados,
} from './comprobador.ts';
export {
  ETAPAS,
  aplicarArreglo,
  escribirError,
  type Arreglo,
  type Cambio,
  type ErrorDeL,
  type Etapa,
} from './errores.ts';
export {
  PALABRAS_BLANDAS,
  PALABRAS_RESERVADAS,
  SIMBOLOS,
  type ClaseDeFicha,
  type Ficha,
  type ReglaLexica,
} from './fichas.ts';
export * from './gramatica.ts';
export type { AccionDeGuion, EstadoDeGuion, MotorDeL } from './guion.ts';
export { escribirExpresion, escribirPrograma, escribirSentencia, escribirTipo } from './impresor.ts';
export { candidatas, partirEnFichas, type Candidata, type ResultadoLexico } from './lexico.ts';
export { motorDeNombres, type VistaDeNombres } from './motor-de-nombres.ts';
export { motorDeTipos, type JuicioEscrito, type VistaDeTipos } from './motor-de-tipos.ts';
export { motorLexico, type EstadoLexico } from './motor-lexico.ts';
export { motorDescensoRecursivo, motorPratt, type VistaDeLectura } from './motor-sintactico.ts';
export { contiene, decirPosicion, trozoDe, type Posicion, type Tramo } from './posicion.ts';
export { FUERZAS_DE_L, type TablaDeFuerzas } from './pratt.ts';
export * as PROGRAMAS from './programas.ts';
export { REGLAS_DE_TIPO, type NombreDeRegla, type ReglaDeTipo } from './reglas-de-tipo.ts';
export { resolverNombres, type NombresResueltos, type Simbolo, type SucesoDeNombres } from './resolutor.ts';
export { analizarExpresion, analizarSintaxis, type SucesoSintactico } from './sintactico.ts';
export { escribirTipoDeL, type TipoDeL } from './tipos.ts';
