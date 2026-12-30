/** Lo que el resto del libro usa de L. Lo demás son piezas internas y pueden cambiar. */
export { BYTES_MAXIMOS, analizar, type Analisis, type ProgramaComprobado } from './analisis.ts';
export {
  CONDICIONES,
  NIVELES_ABIERTOS,
  PRESUPUESTO,
  ejecutar,
  moverParticulas,
  type Caja,
  type Condiciones,
  type Implementacion,
  type Limites,
  type Particula,
  type PasoDeParticulas,
  type ProgramaCargado,
  type ReglaCargada,
  type ReglaFallida,
  type Resultado,
} from './anfitrion.ts';
export * from './arbol.ts';
export * from './ast.ts';
export {
  INSTRUCCIONES,
  desensamblar,
  escribirCodigo,
  escribirModulo,
  glosar,
  type ClaseDeOperando,
  type Constante,
  type FuncionCompilada,
  type InstruccionLeida,
  type Modulo,
  type NombreDeInstruccion,
} from './bytecode.ts';
export { compilar } from './compilador.ts';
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
export { bytesDeEstructura, emitirIr, tipoDeIr, type SucesoDeIr } from './emisor-llvm.ts';
export { CLASES_DE_FALLO, EXPLICACION_DE_FALLO, type ClaseDeFallo, type FalloSituado } from './fallos.ts';
export {
  REGLAS_LEXICAS,
  PALABRAS_BLANDAS,
  PALABRAS_RESERVADAS,
  SIMBOLOS,
  type ClaseDeFicha,
  type Ficha,
  type ReglaLexica,
} from './fichas.ts';
export * from './gramatica.ts';
export type { AccionDeGuion, Acabado, EstadoDeGuion, MotorDeL } from './guion.ts';
export { escribirExpresion, escribirPrograma, escribirSentencia, escribirTipo } from './impresor.ts';
export { interpretar } from './interprete.ts';
export {
  escribirFuncionDeIr,
  escribirModuloDeIr,
  type BloqueDeIr,
  type FuncionDeIr,
  type InstruccionDeIr,
  type ModuloDeIr,
} from './ir-llvm.ts';
export type { EstadoDeInterprete, Tarea, Variable } from './interprete-a-pasos.ts';
export { candidatas, partirEnFichas, type Candidata, type ResultadoLexico } from './lexico.ts';
export { ejecutarEnMaquina, type Celda, type MarcoDeMaquina, type Maquina } from './maquina-virtual.ts';
export type {
  AccionDeEjecucion,
  ConfiguracionDeEjecucion,
  Encargo,
  EstadoDeEjecucion,
  SucesoDeEjecucion,
} from './motor-de-ejecucion.ts';
export { motorDeInterprete, type DetalleDeTarea } from './motor-de-interprete.ts';
export { motorDeLlvm, type SucesoDeEmision, type VistaDeIr } from './motor-de-llvm.ts';
export {
  huecosDe,
  motorDeMaquina,
  nombreDelOperando,
  type DetalleDeInstruccion,
  type Hueco,
  type Nombrado,
} from './motor-de-maquina.ts';
export { preparar, type ProgramaPreparado } from './preparar.ts';
export {
  motorDeNombres,
  type AmbitoConNombres,
  type Busqueda,
  type SucesoDeBusqueda,
  type VistaDeNombres,
} from './motor-de-nombres.ts';
export {
  motorDeTipos,
  type JuicioEscrito,
  type SucesoDeComprobacion,
  type VistaDeTipos,
} from './motor-de-tipos.ts';
export { motorLexico, type EstadoLexico, type SucesoLexico } from './motor-lexico.ts';
export {
  LO_QUE_LEE,
  motorDescensoRecursivo,
  motorPratt,
  type Comparacion,
  type ConfiguracionDePratt,
  type ReglaAbierta,
  type SucesoDeLectura,
  type VistaDeLectura,
} from './motor-sintactico.ts';
export { contiene, decirPosicion, trozoDe, type Posicion, type Tramo } from './posicion.ts';
export { FUERZAS_DE_L, type TablaDeFuerzas } from './pratt.ts';
export { PRELUDIO_DE_IR } from './preludio-llvm.ts';
export * as PROGRAMAS from './programas.ts';
export { REGLAS_DE_TIPO, type NombreDeRegla, type ReglaDeTipo } from './reglas-de-tipo.ts';
export { resolverNombres, type NombresResueltos, type Simbolo, type SucesoDeNombres } from './resolutor.ts';
export { analizarExpresion, analizarSintaxis, type SucesoSintactico } from './sintactico.ts';
export { escribirTipoDeL, type TipoDeL } from './tipos.ts';
export { mismoValor, mostrarValor, type Valor } from './valores.ts';
