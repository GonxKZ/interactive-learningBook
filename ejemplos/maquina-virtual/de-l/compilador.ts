import type { Binaria, Bloque, Expresion, Funcion } from './arbol.ts';
import type { Inicial, Llamada, Para, Programa, Si } from './arbol.ts';
import type { Sentencia, Sitio, Tipo, Variable } from './arbol.ts';
import { INSTRUCCIONES, NATIVAS } from './codigo.ts';
import type { Constante, Modulo, Nombre, Trozo } from './codigo.ts';

type Local = Variable & { capturada: boolean };
type Lugar = {
  donde: 'LOCAL' | 'CAPTURA' | 'GLOBAL';
  numero: number;
  tipo: Tipo;
};

const deUno = (de: Tipo, a: Tipo): Tipo => ({ de: [de], a });
export const DE_FUERA: Variable[] = [
  { nombre: 'RADIO', tipo: 'Num' },
  { nombre: 'LADO', tipo: 'Num' },
  { nombre: 'escribe', tipo: deUno('Texto', 'Nada') },
  { nombre: 'raiz', tipo: deUno('Num', 'Num') },
  { nombre: 'suelo', tipo: deUno('Num', 'Num') },
  { nombre: 'num', tipo: deUno('Ent', 'Num') },
  { nombre: 'ent', tipo: deUno('Num', 'Ent') },
];

const ENTERAS: Record<string, Nombre> = {
  '+': 'SUMA_E',
  '-': 'RESTA_E',
  '*': 'MUL_E',
  '/': 'DIV_E',
  '%': 'MOD_E',
  '==': 'IGUAL_E',
  '!=': 'IGUAL_E',
  '<': 'MENOR_E',
  '<=': 'MENOR_IG_E',
  '>': 'MAYOR_E',
  '>=': 'MAYOR_IG_E',
};
const REALES: Record<string, Nombre> = {
  '+': 'SUMA_N',
  '-': 'RESTA_N',
  '*': 'MUL_N',
  '/': 'DIV_N',
  '%': 'MOD_N',
  '==': 'IGUAL_N',
  '!=': 'IGUAL_N',
  '<': 'MENOR_N',
  '<=': 'MENOR_IG_N',
  '>': 'MAYOR_N',
  '>=': 'MAYOR_IG_N',
};

// region: operacion
/** La instrucción de un signo. El tipo decide cuál. */
function operacion(signo: string, tipo: Tipo): Nombre {
  if (signo === '++') return 'UNE';
  const cual = tipo === 'Num' ? REALES[signo] : ENTERAS[signo];
  if (tipo === 'Bool') return 'IGUAL_B';
  if (tipo === 'Texto') return 'IGUAL_T';
  if (cual === undefined) throw new Error(`¿qué es ${signo}?`);
  return cual;
}
// endregion

/** Compila una función. La de fuera está en `fuera`. */
class Compilador {
  programa: Programa;
  globales: Variable[];
  fuera: Compilador | null;
  locales: Local[] = [];
  trozo: Trozo;

  constructor(
    nombre: string,
    programa: Programa,
    globales: Variable[],
    fuera: Compilador | null,
  ) {
    this.programa = programa;
    this.globales = globales;
    this.fuera = fuera;
    const sitios = new Map();
    const vacias = { bytes: [], constantes: [], capturas: [] };
    this.trozo = { nombre, sitios, ...vacias };
  }

  // region: emite
  /** Añade una instrucción y dice en qué byte empieza. */
  emite(nombre: Nombre, sitio: Sitio, ...operandos: number[]): number {
    const { bytes, sitios } = this.trozo;
    const numero = INSTRUCCIONES.findIndex(([una]) => una === nombre);
    const [, ...anchos] = INSTRUCCIONES[numero] ?? [''];
    const donde = bytes.length;
    sitios.set(donde, sitio);
    bytes.push(numero);
    for (const [i, operando] of operandos.entries()) {
      bytes.push(operando % 256);
      if (anchos[i] === 2) bytes.push(Math.floor(operando / 256));
    }
    return donde;
  }
  // endregion

  /** El número de una constante. La que ya está no se repite. */
  constante(valor: Constante): number {
    const { constantes } = this.trozo;
    const estaba = constantes.findIndex((otra) => Object.is(otra, valor));
    return estaba >= 0 ? estaba : constantes.push(valor) - 1;
  }

  // region: hasta-aqui
  /** Rellena un salto que se dejó a medias para que llegue aquí. */
  hastaAqui(salto: number): void {
    const { bytes } = this.trozo;
    const distancia = bytes.length - (salto + 3);
    bytes[salto + 1] = distancia % 256;
    bytes[salto + 2] = Math.floor(distancia / 256);
  }
  // endregion

  // region: expresion
  /** Escribe el código de `e` y dice de qué tipo es su valor. */
  expresion(e: Expresion): Tipo {
    switch (e.clase) {
      case 'literal':
        return this.literal(e.valor, e.sitio);
      case 'nombre': {
        const { donde, numero, tipo } = this.lugar(e.nombre);
        this.emite(`${donde}_CARGA`, e.sitio, numero);
        return tipo;
      }
      case 'unaria': {
        const tipo = this.expresion(e.a);
        const negar = tipo === 'Num' ? 'NEG_N' : 'NEG_E';
        this.emite(e.signo === 'no' ? 'NO' : negar, e.sitio);
        return tipo;
      }
      case 'binaria':
        return this.binaria(e);
      case 'llamada':
        return this.llamada(e);
      case 'funcion':
        return this.funcion(e, '');
      case 'campo': {
        const { numero, tipo } = this.campo(this.expresion(e.de), e.campo);
        this.emite('CAMPO', e.sitio, numero);
        return tipo;
      }
      case 'estructura': {
        const nombres = [...this.programa.estructuras.keys()];
        this.emite('NUEVO', e.sitio, nombres.indexOf(e.nombre));
        return this.fija(e.nombre, e.campos);
      }
      case 'con': {
        const tipo = this.expresion(e.de);
        this.emite('COPIA', e.sitio);
        return this.fija(tipo, e.campos);
      }
    }
  }
  // endregion

  literal(valor: Constante, sitio: Sitio): Tipo {
    if (typeof valor === 'boolean') {
      this.emite(valor ? 'CIERTO' : 'FALSO', sitio);
      return 'Bool';
    }
    this.emite('CONST', sitio, this.constante(valor));
    if (typeof valor === 'bigint') return 'Ent';
    return typeof valor === 'number' ? 'Num' : 'Texto';
  }

  // region: binaria
  binaria({ signo, a, b, sitio }: Binaria): Tipo {
    const tipo = this.expresion(a);
    if (signo === 'y') return this.siHaceFalta('FALSO', b, sitio);
    if (signo === 'o') return this.siHaceFalta('CIERTO', b, sitio);
    this.expresion(b);
    this.emite(operacion(signo, tipo), sitio);
    if (signo === '!=') this.emite('NO', sitio);
    return ['+', '-', '*', '/', '%', '++'].includes(signo) ? tipo : 'Bool';
  }
  // endregion

  // region: si-hace-falta
  /** Con ese valor en la pila, la derecha se salta. */
  siHaceFalta(si: 'CIERTO' | 'FALSO', b: Expresion, sitio: Sitio): Tipo {
    const salto = this.emite(`SALTA_SI_${si}_QUEDA`, sitio, 0);
    this.emite('SACA', sitio);
    const tipo = this.expresion(b);
    this.hastaAqui(salto);
    return tipo;
  }
  // endregion

  // region: llamada
  llamada({ funcion, argumentos, sitio }: Llamada): Tipo {
    if (funcion.clase === 'nombre' && this.esNativa(funcion.nombre))
      return this.nativa(funcion.nombre, argumentos, sitio);
    const tipo = this.expresion(funcion);
    for (const argumento of argumentos) this.expresion(argumento);
    this.emite('LLAMA', sitio, argumentos.length);
    return typeof tipo === 'object' ? tipo.a : 'Nada';
  }
  // endregion

  /** `texto`, `abs`, `min` y `max` tienen una versión por tipo. */
  nativa(nombre: string, argumentos: Expresion[], sitio: Sitio): Tipo {
    const [tipo = 'Nada'] = argumentos.map((a) => this.expresion(a));
    const letra = String(tipo).charAt(0).toLowerCase();
    const cual = NATIVAS.includes(nombre) ? nombre : `${nombre}_${letra}`;
    const numero = NATIVAS.indexOf(cual);
    this.emite('NATIVA', sitio, numero, argumentos.length);
    const una = DE_FUERA.find((otra) => otra.nombre === nombre);
    if (typeof una?.tipo === 'object') return una.tipo.a;
    return nombre === 'texto' ? 'Texto' : tipo;
  }
  esNativa(nombre: string): boolean {
    const lugar = this.dondeEsta(nombre);
    if (lugar === null) return true;
    const { donde, numero, tipo } = lugar;
    if (donde !== 'GLOBAL' || typeof tipo === 'string') return false;
    return numero < DE_FUERA.length;
  }

  campo(de: Tipo, nombre: string): { numero: number; tipo: Tipo } {
    const campos = this.programa.estructuras.get(String(de)) ?? [];
    const numero = campos.findIndex((campo) => campo.nombre === nombre);
    return { numero, tipo: campos[numero]?.tipo ?? 'Nada' };
  }
  // region: fija
  fija(tipo: Tipo, campos: Inicial[]): Tipo {
    for (const { campo, valor } of campos) {
      this.expresion(valor);
      this.emite('FIJA', valor.sitio, this.campo(tipo, campo).numero);
    }
    return tipo;
  }
  // endregion

  // region: lugares
  /** Primero mira en esta función y luego en las de fuera. */
  suya(nombre: string): Lugar | null {
    const numero = this.locales.findLastIndex((l) => l.nombre === nombre);
    const local = this.locales[numero];
    if (local !== undefined)
      return { donde: 'LOCAL', numero, tipo: local.tipo };
    const lejos = this.fuera?.suya(nombre);
    if (!lejos) return null;
    const esLocal = lejos.donde === 'LOCAL';
    const deFuera = this.fuera?.locales[lejos.numero];
    if (esLocal && deFuera !== undefined) deFuera.capturada = true;
    const indice = this.captura(esLocal, lejos.numero);
    return { donde: 'CAPTURA', numero: indice, tipo: lejos.tipo };
  }

  captura(esLocal: boolean, indice: number): number {
    const { capturas } = this.trozo;
    const estaba = capturas.findIndex(
      (c) => c.esLocal === esLocal && c.indice === indice,
    );
    if (estaba >= 0) return estaba;
    return capturas.push({ esLocal, indice }) - 1;
  }
  // endregion

  dondeEsta(nombre: string): Lugar | null {
    const suya = this.suya(nombre);
    if (suya !== null) return suya;
    const numero = this.globales.findLastIndex((g) => g.nombre === nombre);
    const tipo = this.globales[numero]?.tipo;
    return tipo === undefined ? null : { donde: 'GLOBAL', numero, tipo };
  }
  lugar(nombre: string): Lugar {
    const lugar = this.dondeEsta(nombre);
    if (lugar === null) throw new Error(`nadie ha declarado ${nombre}`);
    return lugar;
  }

  // region: funcion
  funcion(f: Funcion, nombre: string): Tipo {
    const { programa, globales } = this;
    const dentro = new Compilador(nombre, programa, globales, this);
    dentro.cuerpo(f);
    const { trozo } = dentro;
    this.emite('CLAUSURA', f.sitio, this.constante(trozo));
    for (const { esLocal, indice } of trozo.capturas) {
      const alto = Math.floor(indice / 256);
      this.trozo.bytes.push(esLocal ? 1 : 0, indice % 256, alto);
    }
    return { de: f.parametros.map(({ tipo }) => tipo), a: f.retorno };
  }

  cuerpo({ parametros, cuerpo, retorno }: Funcion): void {
    for (const { nombre, tipo } of parametros) this.declara(nombre, tipo);
    for (const s of cuerpo.sentencias) this.sentencia(s);
    if (retorno !== 'Nada') return;
    this.emite('NADA', cuerpo.fin);
    this.emite('DEVUELVE', cuerpo.fin);
  }
  // endregion

  // region: locales
  /** El valor de encima de la pila pasa a ser una variable. */
  declara(nombre: string, tipo: Tipo): void {
    this.locales.push({ nombre, tipo, capturada: false });
  }

  bloque({ sentencias, fin }: Bloque): void {
    const habia = this.locales.length;
    for (const s of sentencias) this.sentencia(s);
    this.olvida(habia, fin);
  }

  /** Quita de la pila las variables hasta que queden `habia`. */
  olvida(habia: number, sitio: Sitio): void {
    while (this.locales.length > habia) {
      const local = this.locales.pop();
      this.emite(local?.capturada ? 'CIERRA_CAPTURA' : 'SACA', sitio);
    }
  }
  // endregion

  // region: sentencia
  sentencia(s: Sentencia): void {
    switch (s.clase) {
      case 'declara':
        this.declara(s.nombre, this.expresion(s.valor));
        break;
      case 'asigna': {
        this.expresion(s.valor);
        const { donde, numero } = this.lugar(s.nombre);
        const guarda =
          donde === 'LOCAL' ? 'LOCAL_GUARDA' : 'CAPTURA_GUARDA';
        this.emite(guarda, s.sitio, numero);
        break;
      }
      case 'expresion':
        this.expresion(s.expresion);
        this.emite('SACA', s.sitio);
        break;
      case 'devuelve':
        if (s.valor === null) this.emite('NADA', s.sitio);
        else this.expresion(s.valor);
        this.emite('DEVUELVE', s.sitio);
        break;
      case 'si':
        this.si(s);
        break;
      case 'para':
        this.para(s);
        break;
    }
  }
  // endregion

  // region: si
  si({ condicion, si, no, sitio }: Si): void {
    this.expresion(condicion);
    const alOtro = this.emite('SALTA_SI_FALSO', sitio, 0);
    this.bloque(si);
    if (no === null) {
      this.hastaAqui(alOtro);
      return;
    }
    const alFinal = this.emite('SALTA', sitio, 0);
    this.hastaAqui(alOtro);
    this.bloque(no);
    this.hastaAqui(alFinal);
  }
  // endregion

  // region: para
  para({ nombre, desde, hasta, cuerpo, sitio }: Para): void {
    const va = this.locales.length;
    const limite = va + 1;
    this.expresion(desde);
    this.declara('(por dónde va)', 'Ent');
    this.expresion(hasta);
    this.declara('(dónde acaba)', 'Ent');
    const principio = this.emite('LOCAL_CARGA', sitio, va);
    this.emite('LOCAL_CARGA', sitio, limite);
    this.emite('MENOR_E', sitio);
    const alFinal = this.emite('SALTA_SI_FALSO', sitio, 0);
    this.emite('GASTA', sitio);
    this.emite('LOCAL_CARGA', sitio, va);
    this.declara(nombre, 'Ent');
    for (const s of cuerpo.sentencias) this.sentencia(s);
    this.olvida(limite + 1, cuerpo.fin);
    this.emite('LOCAL_CARGA', sitio, va);
    this.emite('CONST', sitio, this.constante(1n));
    this.emite('SUMA_E', sitio);
    this.emite('LOCAL_GUARDA', sitio, va);
    const vuelve = this.trozo.bytes.length + 3;
    this.emite('VUELTA', sitio, vuelve - principio);
    this.hastaAqui(alFinal);
    this.olvida(va, cuerpo.fin);
  }
  // endregion
}

export function compila(programa: Programa): Modulo {
  const globales = [...DE_FUERA];
  const declaraciones: Trozo[] = [];
  for (const { nombre, valor, sitio } of programa.declaraciones) {
    const uno = new Compilador(nombre, programa, globales, null);
    const tipo =
      valor.clase === 'funcion'
        ? uno.funcion(valor, nombre)
        : uno.expresion(valor);
    uno.emite('DEVUELVE', sitio);
    globales.push({ nombre, tipo });
    declaraciones.push(uno.trozo);
  }
  const campos = [...programa.estructuras.values()];
  const tamanos = campos.map((uno) => uno.length);
  return { declaraciones, globales, tamanos };
}
