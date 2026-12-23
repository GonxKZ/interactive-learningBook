/**
 * Traduce el árbol de L al código de la máquina virtual.
 *
 * Recorre cada función una vez y escribe primero los operandos y después la operación, que es el orden en que
 * los necesita una máquina de pila. Las variables locales no se mueven a ninguna parte: el valor con el que se
 * declaran se queda en la pila, y ese es su sitio. Por eso la ranura que dio el resolutor es también la altura
 * de la pila en ese punto.
 */
import type { ProgramaComprobado } from './analisis.ts';
import { funcionesDe } from './arbol.ts';
import type {
  Bloque,
  Expresion,
  ExpresionBinaria,
  ExpresionLlamada,
  FuncionConCuerpo,
  Inicializador,
  Sentencia,
  SentenciaLigadura,
  SentenciaPara,
  SentenciaSi,
} from './ast.ts';
import {
  Codigo,
  NATIVAS_POR_NUMERO,
  type Constante,
  type FuncionCompilada,
  type Modulo,
  type NombreDeInstruccion,
  type VariableDeCodigo,
} from './bytecode.ts';
import { sitioDe, type Sitio } from './fallos.ts';
import { simboloDe } from './memoria.ts';
import { operacionDe, operacionUnariaDe } from './operaciones.ts';
import { buscar } from './tablas.ts';
import { estructuraDe, lugarDeCampo, type TipoDeEstructura, type TipoDeL } from './tipos.ts';

/** Una variable que está ahora en la pila. */
interface EnLaPila {
  readonly nombre: string;
  readonly oculta: boolean;
  readonly capturada: boolean;
  /** Por qué byte iba el código cuando se declaró. */
  readonly desde: number;
}

class CompiladorDeFuncion {
  private readonly comprobado: ProgramaComprobado;
  private readonly codigo = new Codigo();
  private readonly constantes: Constante[] = [];
  /** Las variables que están ahora en la pila, desde la primera ranura. */
  private readonly variables: EnLaPila[] = [];
  private readonly cerradas: VariableDeCodigo[] = [];

  constructor(comprobado: ProgramaComprobado) {
    this.comprobado = comprobado;
  }

  /** El código que calcula el valor de una declaración del programa. */
  declaracion({ id, nombre, valor }: SentenciaLigadura): FuncionCompilada {
    this.expresion(valor);
    this.escribir('DEVUELVE', valor);
    return this.acabar({ numero: id, nombre, parametros: 0, capturas: 0, niveles: 0 });
  }

  funcion(funcion: FuncionConCuerpo, niveles: number): FuncionCompilada {
    const { id, parametros, retorno, cuerpo } = funcion;
    const { nombre, capturas } = buscar(this.comprobado.nombres.funciones, id);
    for (const parametro of parametros) this.declarar(parametro.id);
    for (const sentencia of cuerpo.sentencias) this.sentencia(sentencia);
    // Las demás acaban siempre en un `devuelve`: lo ha comprobado el analizador de tipos.
    if (retorno === null || (retorno.clase === 'tipo-con-nombre' && retorno.nombre === 'Nada')) {
      this.escribir('NADA', cuerpo, sitioDe(cuerpo.tramo.fin));
      this.escribir('DEVUELVE', cuerpo, sitioDe(cuerpo.tramo.fin));
    }
    return this.acabar({
      numero: id,
      nombre,
      parametros: parametros.length,
      capturas: capturas.length,
      niveles,
    });
  }

  private acabar(
    datos: Pick<FuncionCompilada, 'numero' | 'nombre' | 'parametros' | 'capturas' | 'niveles'>,
  ): FuncionCompilada {
    while (this.variables.length > 0) this.olvidar();
    const { bytes, origenes } = this.codigo;
    const { constantes, cerradas: variables } = this;
    return { ...datos, codigo: Uint8Array.from(bytes), constantes, origenes, variables };
  }

  private escribir(
    nombre: NombreDeInstruccion,
    nodo: { readonly id: number; readonly tramo: { readonly inicio: Sitio } },
    sitio: Sitio = nodo.tramo.inicio,
    ...operandos: readonly number[]
  ): number {
    return this.codigo.escribir(nombre, { nodo: nodo.id, sitio: sitioDe(sitio) }, ...operandos);
  }

  private con(
    nombre: NombreDeInstruccion,
    nodo: Expresion | Sentencia,
    ...operandos: readonly number[]
  ): number {
    return this.escribir(nombre, nodo, nodo.tramo.inicio, ...operandos);
  }

  /** El lugar de una constante en la tabla de la función. La que ya está no se repite. */
  private constante(constante: Constante): number {
    const igual = this.constantes.findIndex((otra) => Object.is(otra, constante));
    return igual === -1 ? this.constantes.push(constante) - 1 : igual;
  }

  // Las variables

  /** El valor que se acaba de calcular pasa a ser una variable. */
  private declarar(declaracion: number): void {
    const { nombre, capturada } = simboloDe(this.comprobado, declaracion);
    this.variables.push({ nombre, oculta: false, capturada, desde: this.codigo.bytes.length });
  }

  /** Por dónde va un bucle y dónde acaba. El programa no las ve, así que ninguna función las captura. */
  private declararOculta(nombre: string): void {
    this.variables.push({ nombre, oculta: true, capturada: false, desde: this.codigo.bytes.length });
  }

  private olvidar(): void {
    const ultima = this.variables.pop();
    if (ultima === undefined) return;
    const { nombre, oculta, desde } = ultima;
    const ranura = this.variables.length;
    this.cerradas.push({ nombre, oculta, ranura, desde, hasta: this.codigo.bytes.length });
  }

  /** Saca de la pila las variables declaradas desde que había `quedan`. */
  private cerrarHasta(quedan: number, bloque: Bloque): void {
    while (this.variables.length > quedan) {
      const capturada = this.variables.at(-1)?.capturada === true;
      this.escribir(capturada ? 'CIERRA_CAPTURA' : 'SACA', bloque, bloque.tramo.fin);
      // Su sitio es suyo hasta que esta instrucción la quita.
      this.olvidar();
    }
  }

  private bloque(bloque: Bloque): void {
    const antes = this.variables.length;
    for (const sentencia of bloque.sentencias) this.sentencia(sentencia);
    this.cerrarHasta(antes, bloque);
  }

  // Las sentencias

  private sentencia(sentencia: Sentencia): void {
    switch (sentencia.clase) {
      case 'ligadura':
        this.expresion(sentencia.valor);
        this.declarar(sentencia.id);
        break;
      case 'asignacion':
        this.expresion(sentencia.valor);
        this.variable(sentencia, 'GUARDA');
        break;
      case 'expresion':
        this.expresion(sentencia.expresion);
        this.con('SACA', sentencia);
        break;
      case 'devuelve':
        if (sentencia.valor === null) this.con('NADA', sentencia);
        else this.expresion(sentencia.valor);
        this.con('DEVUELVE', sentencia);
        break;
      case 'si':
        this.si(sentencia);
        break;
      case 'para':
        this.para(sentencia);
        break;
    }
  }

  private si(sentencia: SentenciaSi): void {
    const { condicion, entonces, sino } = sentencia;
    this.expresion(condicion);
    const alOtroLado = this.con('SALTA_SI_FALSO', sentencia, 0);
    this.bloque(entonces);
    if (sino === null) {
      this.codigo.hastaAqui(alOtroLado);
      return;
    }
    const alFinal = this.con('SALTA', sentencia, 0);
    this.codigo.hastaAqui(alOtroLado);
    if (sino.clase === 'si') this.si(sino);
    else this.bloque(sino);
    this.codigo.hastaAqui(alFinal);
  }

  private para(sentencia: SentenciaPara): void {
    const { desde, hasta, cuerpo } = sentencia;
    const actual = this.variables.length;
    const limite = actual + 1;
    this.expresion(desde);
    this.declararOculta('el contador del bucle');
    this.expresion(hasta);
    this.declararOculta('el límite del bucle');
    const principio = this.con('LOCAL_CARGA', sentencia, actual);
    this.con('LOCAL_CARGA', sentencia, limite);
    this.con('MENOR_E', sentencia);
    const alFinal = this.con('SALTA_SI_FALSO', sentencia, 0);
    this.con('GASTA', sentencia);
    // Cada vuelta tiene su propia variable, con una copia de por dónde va el bucle.
    this.con('LOCAL_CARGA', sentencia, actual);
    this.declarar(sentencia.id);
    for (const dentro of cuerpo.sentencias) this.sentencia(dentro);
    this.cerrarHasta(limite + 1, cuerpo);
    this.con('LOCAL_CARGA', sentencia, actual);
    this.con('CONST', sentencia, this.constante(1n));
    this.con('SUMA_E', sentencia);
    this.con('LOCAL_GUARDA', sentencia, actual);
    this.con('VUELTA', sentencia, this.codigo.bytes.length + 3 - principio);
    this.codigo.hastaAqui(alFinal);
    this.cerrarHasta(actual, cuerpo);
  }

  // Las expresiones

  /** Escribe el código que deja el valor de la expresión en lo alto de la pila. */
  private expresion(expresion: Expresion): void {
    switch (expresion.clase) {
      case 'entero':
      case 'real':
      case 'texto':
        this.con('CONST', expresion, this.constante(expresion.valor));
        break;
      case 'bool':
        this.con(expresion.valor ? 'CIERTO' : 'FALSO', expresion);
        break;
      case 'identificador':
        this.variable(expresion, 'CARGA');
        break;
      case 'unaria': {
        const { operador, operando, tramoOperador } = expresion;
        this.expresion(operando);
        this.escribir(operacionUnariaDe(operador, this.tipoDe(operando)), expresion, tramoOperador.inicio);
        break;
      }
      case 'binaria':
        this.binaria(expresion);
        break;
      case 'llamada':
        this.llamada(expresion);
        break;
      case 'campo':
        this.expresion(expresion.objeto);
        this.con(
          'CAMPO',
          expresion,
          lugarDeCampo(estructuraDe(this.tipoDe(expresion.objeto)), expresion.campo),
        );
        break;
      case 'literal-estructura': {
        const tipo = estructuraDe(this.tipoDe(expresion));
        this.con('NUEVO', expresion, tipo.numero);
        this.fijar(tipo, expresion.campos);
        break;
      }
      case 'con':
        this.expresion(expresion.base);
        this.con('COPIA', expresion);
        this.fijar(estructuraDe(this.tipoDe(expresion)), expresion.campos);
        break;
      case 'funcion-anonima': {
        const { nombre, capturas } = buscar(this.comprobado.nombres.funciones, expresion.id);
        const funcion = { clase: 'funcion', funcion: expresion.id, nombre } as const;
        this.con('CLAUSURA', expresion, this.constante(funcion));
        for (const { esLocal, indice } of capturas) this.codigo.escribirCaptura(esLocal, indice);
        break;
      }
    }
  }

  private tipoDe({ id }: Expresion): TipoDeL {
    return buscar(this.comprobado.tipos.tipos, id);
  }

  private variable(nodo: Expresion | Sentencia, hacer: 'CARGA' | 'GUARDA'): void {
    const { usos, simbolos } = this.comprobado.nombres;
    const uso = buscar(usos, nodo.id);
    if (uso.clase === 'sobrecargada') throw new TypeError(`\`${uso.nombre}\` no es un valor.`);
    if (uso.captura !== null) {
      this.con(`CAPTURA_${hacer}`, nodo, uso.captura);
      return;
    }
    const { funcion, ranura } = buscar(simbolos, uso.simbolo);
    this.con(funcion === null ? 'GLOBAL_CARGA' : `LOCAL_${hacer}`, nodo, ranura);
  }

  private binaria(expresion: ExpresionBinaria): void {
    const { operador, izquierdo, derecho, tramoOperador } = expresion;
    this.expresion(izquierdo);
    if (operador === 'y' || operador === 'o') {
      // Si la izquierda ya decide, su valor se queda como resultado y no se mira la derecha.
      const salto = operador === 'y' ? 'SALTA_SI_FALSO_QUEDA' : 'SALTA_SI_CIERTO_QUEDA';
      const alFinal = this.escribir(salto, expresion, tramoOperador.inicio, 0);
      this.escribir('SACA', expresion, tramoOperador.inicio);
      this.expresion(derecho);
      this.codigo.hastaAqui(alFinal);
      return;
    }
    this.expresion(derecho);
    const { operacion, niega } = operacionDe(operador, this.tipoDe(izquierdo));
    this.escribir(operacion, expresion, tramoOperador.inicio);
    if (niega) this.escribir('NO', expresion, tramoOperador.inicio);
  }

  private llamada(expresion: ExpresionLlamada): void {
    const { id, funcion, argumentos, sitio } = expresion;
    const nativa = this.comprobado.tipos.nativas.get(id);
    if (nativa === undefined) this.expresion(funcion);
    for (const argumento of argumentos) this.expresion(argumento);
    if (nativa === undefined) this.escribir('LLAMA', expresion, sitio, argumentos.length);
    else {
      const numero = NATIVAS_POR_NUMERO.indexOf(nativa);
      this.escribir('NATIVA', expresion, sitio, numero, argumentos.length);
    }
  }

  private fijar(tipo: TipoDeEstructura, campos: readonly Inicializador[]): void {
    for (const { nombre, valor } of campos) {
      this.expresion(valor);
      this.con('FIJA', valor, lugarDeCampo(tipo, nombre));
    }
  }
}

/** Todo el programa: cada función, y el valor de cada `sea` de fuera de ellas. */
export function compilar(comprobado: ProgramaComprobado): Modulo {
  const funciones = new Map<number, FuncionCompilada>();
  for (const declaracion of comprobado.programa.declaraciones) {
    if (declaracion.clase !== 'ligadura') continue;
    funciones.set(declaracion.id, new CompiladorDeFuncion(comprobado).declaracion(declaracion));
  }
  for (const [id, { nodo, niveles }] of funcionesDe(comprobado.programa)) {
    funciones.set(id, new CompiladorDeFuncion(comprobado).funcion(nodo, niveles));
  }
  const estructuras = Array.from(comprobado.tipos.estructuras.values(), ({ nombre, campos }) => ({
    nombre,
    campos: campos.map((campo) => campo.nombre),
  }));
  return { funciones, estructuras };
}
