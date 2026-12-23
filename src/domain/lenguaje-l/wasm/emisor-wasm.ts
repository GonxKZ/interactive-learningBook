/**
 * De L a WebAssembly. Es la única traducción que puede ejecutar un navegador a la velocidad de la máquina.
 *
 * WebAssembly tiene una pila de valores, como la máquina virtual de L, pero sus saltos van por bloques que se
 * abren y se cierran, así que se traduce desde el árbol. Los textos los guarda el anfitrión y aquí son
 * números. Las estructuras, las celdas y las funciones con variables viven en la memoria del módulo.
 */
import type { ProgramaComprobado } from '../analisis.ts';
import { funcionesDe } from '../arbol.ts';
import type {
  Bloque,
  Expresion,
  ExpresionBinaria,
  ExpresionLlamada,
  FuncionConCuerpo,
  Inicializador,
  Nodo,
  Sentencia,
  SentenciaPara,
  SentenciaSi,
} from '../ast.ts';
import { sitioDe, type Sitio } from '../fallos.ts';
import { simboloDe } from '../memoria.ts';
import type { Posicion } from '../posicion.ts';
import { buscar } from '../tablas.ts';
import {
  NADA,
  NATIVAS,
  comoNativa,
  esPrimitivo,
  estructuraDe,
  lugarDeCampo,
  type Nativa,
  type NativaElegida,
  type TipoDeL,
} from '../tipos.ts';
import {
  AYUDAS,
  FIJAS,
  IMPORTADAS,
  TEXTOS_FIJOS,
  cambiaFija,
  escribirAyuda,
  escribirMueve,
  escribirNativa,
  leeFija,
  llamaAlAnfitrion,
  llamaAyuda,
  type ReglaWasm,
} from './ayudas.ts';
import {
  abre,
  cambiaGlobal,
  constanteF64,
  constanteI32,
  constanteI64,
  escribirFirma,
  escribirSecciones,
  guardaMemoria,
  leeGlobal,
  leeMemoria,
  llama,
  llamaPorTabla,
  sale,
  type FirmaWasm,
  type GlobalBinaria,
  type InstruccionWasm,
  type SeccionWasm,
  type TipoWasm,
} from './ensamblador.ts';
import { Escritor, type FuncionWasm } from './escritor.ts';

/** Una función que puede llamar el anfitrión. */
export interface EntradaWasm {
  readonly exportada: string;
  readonly nodo: number;
  readonly niveles: number;
}
export interface ModuloWasm {
  readonly funciones: readonly FuncionWasm[];
  readonly secciones: readonly SeccionWasm[];
  /** Los textos que el programa lleva escritos. El anfitrión empieza con ellos en su lista. */
  readonly textos: readonly string[];
  /** Las que calculan los `sea` del nivel superior, por el nodo de su declaración. */
  readonly calculan: ReadonlyMap<number, string>;
  readonly entradas: ReadonlyMap<number, EntradaWasm>;
  /** En el orden en que se aplican. */
  readonly reglas: readonly ReglaWasm[];
}

export function tipoWasm(tipo: TipoDeL): TipoWasm {
  if (tipo.clase !== 'primitivo') return 'i32';
  return tipo.nombre === 'Ent' ? 'i64' : tipo.nombre === 'Num' ? 'f64' : 'i32';
}
const firmaDe = (parametros: readonly TipoDeL[], retorno: TipoDeL): FirmaWasm => ({
  // Delante va el entorno: la dirección de la función como valor, con las celdas que se lleva.
  parametros: ['i32', ...parametros.map(tipoWasm)],
  resultado: esPrimitivo(retorno, 'Nada') ? null : tipoWasm(retorno),
});

// El programa

interface Codigo {
  /** Su número en el módulo. */
  readonly funcion: number;
  readonly nombre: string;
  readonly niveles: number;
  /** Dónde está en la memoria la función como valor, si no se lleva ninguna variable. */
  readonly valor: number;
}
interface Taller {
  readonly comprobado: ProgramaComprobado;
  /** Por su nodo. */
  readonly funciones: ReadonlyMap<number, Codigo>;
  /** Las del nivel superior, por su símbolo. */
  readonly conocidas: ReadonlyMap<number, Codigo>;
  readonly nativas: ReadonlyMap<Nativa, Codigo>;
  readonly globales: ReadonlyMap<number, { readonly lugar: number; readonly nombre: string }>;
  readonly textos: string[];
  readonly firmas: string[];
  readonly firmasUsadas: FirmaWasm[];
}

const DE_NUM = { '+': 'f64.add', '-': 'f64.sub', '*': 'f64.mul', '/': 'f64.div' } as const;
const DE_ENT = { '+': 'suma', '-': 'resta', '*': 'mul', '/': 'div', '%': 'mod' } as const;
const ORDEN_DE_ENT = { '<': 'i64.lt_s', '<=': 'i64.le_s', '>': 'i64.gt_s', '>=': 'i64.ge_s' } as const;
const ORDEN_DE_NUM = { '<': 'f64.lt', '<=': 'f64.le', '>': 'f64.gt', '>=': 'f64.ge' } as const;

class EmisorWasm {
  private readonly taller: Taller;
  private readonly e: Escritor;
  /** En qué variable está cada una de L; si la comparten varias funciones, ahí está la dirección de su celda. */
  private readonly variables = new Map<number, { readonly lugar: number; readonly enCelda: boolean }>();

  constructor(taller: Taller, parametros: readonly string[]) {
    this.taller = taller;
    this.e = new Escritor(['entorno', ...parametros]);
  }

  definicion({ id, parametros, cuerpo }: FuncionConCuerpo, tipo: TipoDeL): FuncionWasm {
    if (tipo.clase !== 'funcion') throw new TypeError('Una función tiene que tener tipo de función.');
    this.e.nodo = id;
    for (const [lugar, parametro] of parametros.entries()) {
      const { id: simbolo, nombre, capturada } = simboloDe(this.taller.comprobado, parametro.id);
      if (!capturada) this.variables.set(simbolo, { lugar: lugar + 1, enCelda: false });
      else {
        const celda = this.e.nueva('i32', `${nombre}.celda`);
        this.e.pon(constanteI32(8), llamaAyuda('pide'), this.e.pasaPor(celda), this.e.lee(lugar + 1));
        this.e.pon(guardaMemoria(this.tipoDeSimbolo(simbolo), 0));
        this.variables.set(simbolo, { lugar: celda, enCelda: true });
      }
    }
    this.bloque(cuerpo);
    // Si devuelve algo, todos los caminos acaban en un `devuelve` y aquí no se llega.
    if (!esPrimitivo(tipo.retorno, 'Nada')) this.e.pon('unreachable');
    return this.acabar(buscar(this.taller.funciones, id).nombre, id, firmaDe(tipo.parametros, tipo.retorno));
  }

  /** Calcula un `sea` del nivel superior y lo deja en su variable global. */
  declaracion(id: number, valor: Expresion, nombre: string): FuncionWasm {
    this.e.nodo = id;
    this.expresion(valor);
    const { lugar, nombre: global } = buscar(this.taller.globales, simboloDe(this.taller.comprobado, id).id);
    this.e.pon(cambiaGlobal(lugar, global));
    return this.acabar(nombre, id, firmaDe([], NADA));
  }

  private acabar(nombre: string, nodo: number, firma: FirmaWasm): FuncionWasm {
    this.e.pon('end');
    const { locales, nombres, instrucciones } = this.e;
    return { nombre, nodo, firma, locales, nombresDeLocales: nombres, instrucciones };
  }

  private dentroDe(nodo: Nodo, hacer: () => void): void {
    const fuera = this.e.nodo;
    this.e.nodo = nodo.id;
    hacer();
    this.e.nodo = fuera;
  }
  private sitio(posicion: Posicion | Sitio): readonly InstruccionWasm[] {
    const { linea, columna } = posicion;
    return [constanteI32(linea), constanteI32(columna)];
  }
  private tipoDe({ id }: Expresion): TipoDeL {
    return buscar(this.taller.comprobado.tipos.tipos, id);
  }
  private tipoDeSimbolo(simbolo: number): TipoWasm {
    return tipoWasm(buscar(this.taller.comprobado.tipos.tiposDeSimbolos, simbolo));
  }

  // Las sentencias

  private bloque({ sentencias }: Bloque): void {
    for (const sentencia of sentencias) this.dentroDe(sentencia, () => this.sentencia(sentencia));
  }

  /** Una variable nueva, con el valor que hay en la pila. */
  private declarar(declaracion: number): void {
    const { id, nombre, capturada } = simboloDe(this.taller.comprobado, declaracion);
    const tipo = this.tipoDeSimbolo(id);
    if (!capturada) {
      const lugar = this.e.nueva(tipo, nombre);
      this.e.pon(this.e.cambia(lugar));
      this.variables.set(id, { lugar, enCelda: false });
      return;
    }
    const valor = this.e.toma(tipo);
    const celda = this.e.nueva('i32', `${nombre}.celda`);
    this.e.pon(this.e.cambia(valor), constanteI32(8), llamaAyuda('pide'), this.e.pasaPor(celda));
    this.e.pon(this.e.lee(valor), guardaMemoria(tipo, 0));
    this.e.suelta(tipo, valor);
    this.variables.set(id, { lugar: celda, enCelda: true });
  }

  private sentencia(sentencia: Sentencia): void {
    switch (sentencia.clase) {
      case 'ligadura':
        this.expresion(sentencia.valor);
        this.declarar(sentencia.id);
        break;
      case 'asignacion':
        this.asignar(sentencia.id, sentencia.valor);
        break;
      case 'expresion':
        this.expresion(sentencia.expresion);
        if (!esPrimitivo(this.tipoDe(sentencia.expresion), 'Nada')) this.e.pon('drop');
        break;
      case 'devuelve':
        if (sentencia.valor !== null) this.expresion(sentencia.valor);
        this.e.pon('return');
        break;
      case 'si':
        this.si(sentencia);
        break;
      case 'para':
        this.para(sentencia);
        break;
    }
  }

  private si({ condicion, entonces, sino }: SentenciaSi): void {
    this.expresion(condicion);
    this.e.pon(abre('if'));
    this.bloque(entonces);
    if (sino !== null) {
      this.e.pon('else');
      if (sino.clase === 'bloque') this.bloque(sino);
      else this.dentroDe(sino, () => this.si(sino));
    }
    this.e.pon('end');
  }

  private para({ id, variable, tramo, desde, hasta, cuerpo }: SentenciaPara): void {
    const { e } = this;
    this.expresion(desde);
    const cuenta = e.nueva('i64', `${variable}.cuenta`);
    e.pon(e.cambia(cuenta));
    this.expresion(hasta);
    const limite = e.nueva('i64', `${variable}.limite`);
    e.pon(e.cambia(limite));
    e.pon(abre('block'), abre('loop'));
    e.pon(e.lee(cuenta), e.lee(limite), 'i64.ge_s', sale(1, false));
    e.pon(...this.sitio(sitioDe(tramo.inicio)), llamaAyuda('gasta'));
    e.pon(e.lee(cuenta));
    this.declarar(id);
    this.bloque(cuerpo);
    e.pon(e.lee(cuenta), constanteI64(1n), 'i64.add', e.cambia(cuenta), sale(0, true), 'end', 'end');
  }

  // Las variables

  /** De quién habla un nodo: una variable de aquí, la celda de una de fuera o una global. */
  private asignar(nodo: number, valor: Expresion): void {
    const { nombres } = this.taller.comprobado;
    const uso = buscar(nombres.usos, nodo);
    if (uso.clase === 'sobrecargada') throw new TypeError('Una función de la biblioteca no se cambia.');
    const tipo = this.tipoDeSimbolo(uso.simbolo);
    if (uso.captura !== null) {
      // La dirección va debajo del valor en la pila, así que se calcula antes. No cambia nunca.
      this.e.pon(this.e.lee(0), leeMemoria('i32', 8 + 4 * uso.captura));
      this.expresion(valor);
      this.e.pon(guardaMemoria(tipo, 0));
      return;
    }
    const { lugar, enCelda } = buscar(this.variables, uso.simbolo);
    if (enCelda) this.e.pon(this.e.lee(lugar));
    this.expresion(valor);
    this.e.pon(enCelda ? guardaMemoria(tipo, 0) : this.e.cambia(lugar));
  }

  private variable(nodo: number, nombre: string): void {
    const { nombres } = this.taller.comprobado;
    const uso = buscar(nombres.usos, nodo);
    if (uso.clase === 'sobrecargada') throw new TypeError(`\`${uso.nombre}\` no es un valor.`);
    const { origen, funcion } = buscar(nombres.simbolos, uso.simbolo);
    const nativa = origen === 'nativa' ? comoNativa(nombre) : null;
    if (nativa !== null) {
      this.e.pon(constanteI32(buscar(this.taller.nativas, nativa).valor));
      return;
    }
    const conocida = this.taller.conocidas.get(uso.simbolo);
    if (conocida !== undefined) {
      this.e.pon(constanteI32(conocida.valor));
      return;
    }
    const tipo = this.tipoDeSimbolo(uso.simbolo);
    if (uso.captura !== null)
      this.e.pon(this.e.lee(0), leeMemoria('i32', 8 + 4 * uso.captura), leeMemoria(tipo, 0));
    else if (origen === 'anfitrion') this.e.pon(leeFija(nombre === 'RADIO' ? 'radio' : 'lado'));
    else if (funcion === null) {
      const { lugar, nombre: global } = buscar(this.taller.globales, uso.simbolo);
      this.e.pon(leeGlobal(lugar, global));
    } else {
      const { lugar, enCelda } = buscar(this.variables, uso.simbolo);
      this.e.pon(this.e.lee(lugar));
      if (enCelda) this.e.pon(leeMemoria(tipo, 0));
    }
  }

  // Las expresiones

  private texto(texto: string): InstruccionWasm {
    const conocido = this.taller.textos.indexOf(texto);
    return constanteI32(conocido === -1 ? this.taller.textos.push(texto) - 1 : conocido);
  }

  /** Deja en la pila lo que vale, o nada si es de tipo `Nada`. */
  private expresion(expresion: Expresion): void {
    this.dentroDe(expresion, () => this.calcular(expresion));
  }

  private calcular(expresion: Expresion): void {
    const { e } = this;
    switch (expresion.clase) {
      case 'entero':
        e.pon(constanteI64(expresion.valor));
        break;
      case 'real':
        e.pon(constanteF64(expresion.valor));
        break;
      case 'bool':
        e.pon(constanteI32(expresion.valor ? 1 : 0));
        break;
      case 'texto':
        e.pon(this.texto(expresion.valor));
        break;
      case 'identificador':
        this.variable(expresion.id, expresion.nombre);
        break;
      case 'unaria': {
        const { operador, operando, tramoOperador } = expresion;
        const conEnt = operador !== 'no' && esPrimitivo(this.tipoDe(operando), 'Ent');
        if (conEnt) e.pon(constanteI64(0n));
        this.expresion(operando);
        if (operador === 'no') e.pon('i32.eqz');
        else if (conEnt) e.pon(...this.sitio(tramoOperador.inicio), llamaAyuda('resta'));
        else e.pon('f64.neg');
        break;
      }
      case 'binaria':
        this.binaria(expresion);
        break;
      case 'llamada':
        this.llamada(expresion);
        break;
      case 'campo': {
        this.expresion(expresion.objeto);
        const tipo = estructuraDe(this.tipoDe(expresion.objeto));
        const lugar = lugarDeCampo(tipo, expresion.campo);
        e.pon(leeMemoria(tipoWasm(this.tipoDe(expresion)), 8 * lugar));
        break;
      }
      case 'literal-estructura':
        this.estructura(expresion, null, expresion.campos);
        break;
      case 'con':
        this.estructura(expresion, expresion.base, expresion.campos);
        break;
      case 'funcion-anonima':
        this.clausura(expresion.id);
        break;
    }
  }

  private estructura(expresion: Expresion, base: Expresion | null, campos: readonly Inicializador[]): void {
    const { e } = this;
    const tipo = estructuraDe(this.tipoDe(expresion));
    const nueva = e.toma('i32');
    if (base === null) e.pon(constanteI32(8 * tipo.campos.length), llamaAyuda('pide'), e.cambia(nueva));
    else {
      const original = e.toma('i32');
      this.expresion(base);
      e.pon(e.cambia(original), constanteI32(8 * tipo.campos.length), llamaAyuda('pide'), e.cambia(nueva));
      for (const lugar of tipo.campos.keys())
        e.pon(e.lee(nueva), e.lee(original), leeMemoria('i64', 8 * lugar), guardaMemoria('i64', 8 * lugar));
      e.suelta('i32', original);
    }
    for (const { nombre, valor } of campos) {
      const lugar = lugarDeCampo(tipo, nombre);
      e.pon(e.lee(nueva));
      this.expresion(valor);
      e.pon(guardaMemoria(tipoWasm(this.tipoDe(valor)), 8 * lugar));
    }
    e.pon(e.lee(nueva));
    e.suelta('i32', nueva);
  }

  /** Una función como valor: su número en la tabla, los niveles que ocupa y las direcciones de sus celdas. */
  private clausura(id: number): void {
    const { e } = this;
    const { capturas } = buscar(this.taller.comprobado.nombres.funciones, id);
    const { funcion, niveles, valor } = buscar(this.taller.funciones, id);
    if (capturas.length === 0) {
      e.pon(constanteI32(valor));
      return;
    }
    const nueva = e.toma('i32');
    e.pon(constanteI32(8 * Math.ceil((8 + 4 * capturas.length) / 8)), llamaAyuda('pide'), e.pasaPor(nueva));
    e.pon(constanteI32(funcion - IMPORTADAS.length), guardaMemoria('i32', 0));
    e.pon(e.lee(nueva), constanteI32(niveles), guardaMemoria('i32', 4));
    for (const [lugar, { simbolo, esLocal, indice }] of capturas.entries()) {
      e.pon(e.lee(nueva));
      if (esLocal) e.pon(e.lee(buscar(this.variables, simbolo).lugar));
      else e.pon(e.lee(0), leeMemoria('i32', 8 + 4 * indice));
      e.pon(guardaMemoria('i32', 8 + 4 * lugar));
    }
    e.pon(e.lee(nueva));
    e.suelta('i32', nueva);
  }

  private binaria({ operador, izquierdo, derecho, tramoOperador }: ExpresionBinaria): void {
    const { e } = this;
    this.expresion(izquierdo);
    if (operador === 'y' || operador === 'o') {
      e.pon(abre('if', 'i32'));
      if (operador === 'o') e.pon(constanteI32(1), 'else');
      this.expresion(derecho);
      if (operador === 'y') e.pon('else', constanteI32(0));
      e.pon('end');
      return;
    }
    this.expresion(derecho);
    const tipo = this.tipoDe(izquierdo);
    const sitio = this.sitio(tramoOperador.inicio);
    const [conEnt, conNum] = [esPrimitivo(tipo, 'Ent'), esPrimitivo(tipo, 'Num')];
    switch (operador) {
      case '++':
        e.pon(...sitio, llamaAlAnfitrion('une'));
        break;
      case '==':
      case '!=':
        if (conEnt) e.pon('i64.eq');
        else if (conNum) e.pon('f64.eq');
        else if (esPrimitivo(tipo, 'Texto')) e.pon(...sitio, llamaAlAnfitrion('iguales'));
        else e.pon('i32.eq');
        if (operador === '!=') e.pon('i32.eqz');
        break;
      case '<':
      case '<=':
      case '>':
      case '>=':
        e.pon((conEnt ? ORDEN_DE_ENT : ORDEN_DE_NUM)[operador]);
        break;
      case '%':
        if (conEnt) e.pon(...sitio, llamaAyuda('mod'));
        else e.pon(llamaAlAnfitrion('resto'));
        break;
      case '+':
      case '-':
      case '*':
      case '/':
        if (conEnt) e.pon(...sitio, llamaAyuda(DE_ENT[operador]));
        else e.pon(DE_NUM[operador]);
        break;
    }
  }

  // Las llamadas

  private llamada({ id, funcion, argumentos, sitio }: ExpresionLlamada): void {
    const { e, taller } = this;
    const nativa = taller.comprobado.tipos.nativas.get(id);
    if (nativa !== undefined) {
      for (const argumento of argumentos) this.expresion(argumento);
      this.nativa(nativa, sitio);
      return;
    }
    const conocida = funcion.clase === 'identificador' ? this.conocida(funcion.id) : undefined;
    if (conocida !== undefined) {
      const { niveles, nombre, funcion: numero } = conocida;
      e.pon(constanteI32(0));
      for (const argumento of argumentos) this.expresion(argumento);
      e.pon(constanteI32(niveles), ...this.sitio(sitio), llamaAyuda('abre'), llama(numero, nombre));
      e.pon(leeFija('niveles'), constanteI32(niveles), 'i32.add', cambiaFija('niveles'));
      return;
    }
    const valor = e.toma('i32');
    this.expresion(funcion);
    e.pon(e.pasaPor(valor));
    for (const argumento of argumentos) this.expresion(argumento);
    const tipo = this.tipoDe(funcion);
    if (tipo.clase !== 'funcion') throw new TypeError('Solo se llama a funciones.');
    const [linea, columna] = this.sitio(sitio);
    if (linea !== undefined) e.pon(linea, cambiaFija('linea'));
    if (columna !== undefined) e.pon(columna, cambiaFija('columna'));
    // Las nativas ocupan 0 niveles y no gastan.
    e.pon(e.lee(valor), leeMemoria('i32', 4), abre('if'));
    e.pon(e.lee(valor), leeMemoria('i32', 4), ...this.sitio(sitio), llamaAyuda('abre'), 'end');
    e.pon(e.lee(valor), leeMemoria('i32', 0), this.porTabla(firmaDe(tipo.parametros, tipo.retorno)));
    e.pon(leeFija('niveles'), e.lee(valor), leeMemoria('i32', 4), 'i32.add');
    e.pon(cambiaFija('niveles'));
    e.suelta('i32', valor);
  }

  private conocida(nodo: number): Codigo | undefined {
    const uso = buscar(this.taller.comprobado.nombres.usos, nodo);
    return uso.clase === 'simbolo' ? this.taller.conocidas.get(uso.simbolo) : undefined;
  }

  private porTabla(firma: FirmaWasm): InstruccionWasm {
    const { firmas, firmasUsadas } = this.taller;
    const escrita = escribirFirma(firma);
    if (!firmas.includes(escrita)) {
      firmas.push(escrita);
      firmasUsadas.push(firma);
    }
    return llamaPorTabla(firmas.indexOf(escrita), escrita);
  }

  /** Los argumentos ya están en la pila. */
  private nativa(nativa: NativaElegida, sitio: Sitio): void {
    const { e } = this;
    switch (nativa) {
      case 'escribe':
        e.pon(...this.sitio(sitio), llamaAlAnfitrion('escribe'));
        break;
      case 'raiz':
        e.pon('f64.sqrt');
        break;
      case 'suelo':
        e.pon('f64.floor');
        break;
      case 'num':
        e.pon('f64.convert_i64_s');
        break;
      case 'ent':
        e.pon(...this.sitio(sitio), llamaAyuda('ent'));
        break;
      case 'texto_e':
      case 'texto_n':
        e.pon(llamaAlAnfitrion(nativa));
        break;
      case 'texto_b':
      case 'texto_t':
        // Los textos 0 y 1 son «falso» y «cierto», así que un `Bool` ya es el número del suyo.
        break;
      case 'abs_e':
        e.pon(...this.sitio(sitio), llamaAyuda('abs'));
        break;
      case 'abs_n':
        e.pon('f64.abs');
        break;
      case 'min_n':
        e.pon('f64.min');
        break;
      case 'max_n':
        e.pon('f64.max');
        break;
      case 'min_e':
      case 'max_e': {
        const [a, b] = [e.toma('i64'), e.toma('i64')];
        e.pon(e.cambia(b), e.pasaPor(a), e.lee(b), e.lee(a), e.lee(b));
        e.pon(nativa === 'min_e' ? 'i64.lt_s' : 'i64.gt_s', 'select');
        e.suelta('i64', a);
        e.suelta('i64', b);
        break;
      }
    }
  }
}

/** Traduce un programa comprobado. */
export function emitirWasm(comprobado: ProgramaComprobado): ModuloWasm {
  const { programa, tipos } = comprobado;
  const niveles = funcionesDe(programa);
  const suyas = Array.from(niveles.values(), ({ nodo }) => nodo);
  const primera = IMPORTADAS.length + AYUDAS.length + NATIVAS.length;
  // Al principio de la memoria están las funciones como valor, de ocho en ocho bytes. La dirección 0 no se usa.
  const valorDe = (lugar: number): number => 8 * (lugar + 1);
  const funciones = new Map(
    suyas.map((funcion, lugar) => {
      const nombre = funcion.clase === 'funcion-anonima' ? `fn.${funcion.id}` : funcion.nombre;
      const valor = valorDe(NATIVAS.length + lugar);
      return [
        funcion.id,
        { funcion: primera + lugar, nombre, niveles: buscar(niveles, funcion.id).niveles, valor },
      ] as const;
    }),
  );
  const nativas = new Map(
    NATIVAS.map((nativa, lugar): [Nativa, Codigo] => [
      nativa,
      {
        funcion: IMPORTADAS.length + AYUDAS.length + lugar,
        nombre: `n.${nativa}`,
        niveles: 0,
        valor: valorDe(lugar),
      },
    ]),
  );
  const ligaduras = programa.declaraciones.filter((declaracion) => declaracion.clase === 'ligadura');
  const CERO = { i32: constanteI32(0), i64: constanteI64(0n), f64: constanteF64(0) };
  const memoriaOcupada = valorDe(NATIVAS.length + suyas.length);
  const fijas = FIJAS.map((fija) => ({
    ...fija,
    inicial: fija.nombre === 'cima' ? constanteI32(memoriaOcupada) : CERO[fija.tipo],
  }));
  const suyasGlobales = ligaduras.map(({ id, nombre }): GlobalBinaria & { readonly simbolo: number } => {
    const { id: simbolo } = simboloDe(comprobado, id);
    const tipo = tipoWasm(buscar(tipos.tiposDeSimbolos, simbolo));
    return { nombre, tipo, inicial: CERO[tipo], exportada: false, simbolo };
  });
  const globales = new Map(
    suyasGlobales.map(({ simbolo, nombre }, i) => [simbolo, { lugar: fijas.length + i, nombre }] as const),
  );
  const textos = [...TEXTOS_FIJOS];
  const firmasUsadas: FirmaWasm[] = [];
  const deFuera = suyas.filter((funcion) => funcion.clase !== 'funcion-anonima');
  const conocidas = new Map(
    deFuera.map(({ id }) => [simboloDe(comprobado, id).id, buscar(funciones, id)] as const),
  );
  const listas = { textos, firmas: [], firmasUsadas };
  const taller: Taller = { ...listas, comprobado, funciones, conocidas, nativas, globales };

  const tipoDeFuncion = (funcion: FuncionConCuerpo): TipoDeL =>
    funcion.clase === 'funcion-anonima'
      ? buscar(tipos.tipos, funcion.id)
      : buscar(tipos.tiposDeSimbolos, simboloDe(comprobado, funcion.id).id);
  const reglas = deFuera
    .filter(({ clase }) => clase === 'regla')
    .map(({ id, tramoNombre }) => ({
      ...buscar(funciones, id),
      nodo: id,
      sitio: sitioDe(tramoNombre.inicio),
    }));
  const escritas = [
    ...AYUDAS.map(escribirAyuda),
    ...NATIVAS.map(escribirNativa),
    ...suyas.map((funcion) => {
      const nombres = funcion.parametros.map(({ nombre }) => nombre);
      return new EmisorWasm(taller, nombres).definicion(funcion, tipoDeFuncion(funcion));
    }),
    ...ligaduras.map(({ id, nombre, valor }) =>
      new EmisorWasm(taller, []).declaracion(id, valor, `${nombre}.calcula`),
    ),
    escribirMueve(reglas),
  ];
  const entradas = new Map(
    deFuera.map(({ id }) => [id, { exportada: `f${id}`, nodo: id, niveles: buscar(funciones, id).niveles }]),
  );
  const calculan = new Map(ligaduras.map(({ id }) => [id, `g${id}`]));
  const primeraQueCalcula = primera + suyas.length;
  const enMemoria = [...nativas.values(), ...funciones.values()].flatMap(({ funcion, niveles: suyos }) => [
    ...enCuatro(funcion - IMPORTADAS.length),
    ...enCuatro(suyos),
  ]);
  const secciones = escribirSecciones({
    importadas: IMPORTADAS,
    funciones: escritas,
    globales: [...fijas, ...suyasGlobales],
    firmas: firmasUsadas,
    tabla: escritas.map((_, lugar) => IMPORTADAS.length + lugar),
    exportadas: [
      ...deFuera.map(({ id }) => ({ nombre: `f${id}`, funcion: buscar(funciones, id).funcion })),
      ...ligaduras.map(({ id }, i) => ({ nombre: `g${id}`, funcion: primeraQueCalcula + i })),
      { nombre: 'mueve', funcion: primeraQueCalcula + ligaduras.length },
    ],
    memoria: [...enCuatro(0), ...enCuatro(0), ...enMemoria],
  });
  return { funciones: escritas, secciones, textos, calculan, entradas, reglas };
}

/** Un entero de 32 bits en memoria: el byte que menos vale, delante. */
const enCuatro = (numero: number): readonly number[] =>
  [0, 8, 16, 24].map((bits) => (numero >>> bits) & 0xff);

export const bytesDe = ({ secciones }: ModuloWasm): Uint8Array<ArrayBuffer> =>
  Uint8Array.from(secciones.flatMap(({ bytes }) => bytes));

/** Una función en el formato de texto de WebAssembly. */
export function escribirFuncionWasm({
  nombre,
  firma,
  locales,
  nombresDeLocales,
  instrucciones,
}: FuncionWasm): string {
  const { parametros, resultado } = firma;
  const cabecera = [
    `func $${nombre}`,
    ...parametros.map((tipo, lugar) => `(param $${nombresDeLocales[lugar] ?? ''} ${tipo})`),
    ...(resultado === null ? [] : [`(result ${resultado})`]),
  ].join(' ');
  return [
    `(${cabecera}`,
    ...locales.map((tipo, i) => `  (local $${nombresDeLocales[parametros.length + i] ?? ''} ${tipo})`),
    ...instrucciones.slice(0, -1).map(({ texto, sangria }) => `${'  '.repeat(sangria)}${texto}`),
    ')',
  ].join('\n');
}
