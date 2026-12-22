/**
 * El texto de un programa: las líneas que se leen en el eje vertical del plano.
 *
 * Sale del mismo dato que se ejecuta, y es C o C++ de verdad: el que se compila con GCC y Clang para
 * comparar el motor con ellos es este mismo texto. Además de las líneas, apunta dónde cae cada cosa:
 * en qué línea está cada sentencia, dónde acaba cada declarador (ahí empieza el ámbito del nombre) y
 * en qué columna aparece cada nombre, para que el dedo que pasa por encima sepa qué está tocando.
 */
import type {
  Declaracion,
  Destino,
  ElementoDeArchivo,
  Especificador,
  Expresion,
  Funcion,
  Lenguaje,
  Programa,
  Sentencia,
  TipoDeVariable,
} from './programa.ts';
import { declaraciones, sentencias, todasLasExpresiones } from './programa.ts';

export type ClaseDeFragmento = 'codigo' | 'clave' | 'nombre' | 'funcion' | 'numero' | 'cadena' | 'directiva';

export interface Fragmento {
  readonly texto: string;
  readonly clase: ClaseDeFragmento;
  /** Si el trozo es la aparición de un nombre, su clave: «main/2#0». */
  readonly ocurrencia?: string;
}

export interface Linea {
  readonly numero: number;
  readonly fragmentos: readonly Fragmento[];
}

/** Una aparición de un nombre de objeto en el texto. */
export interface Ocurrencia {
  /** Camino de la sentencia y orden dentro de ella: «azar/1#0» es el primer nombre de esa sentencia. */
  readonly clave: string;
  readonly nombre: string;
  readonly sentencia: string;
  readonly linea: number;
  readonly columna: number;
  /** Es el nombre que se está declarando, no un uso. */
  readonly declara: boolean;
}

export interface Posicion {
  readonly linea: number;
  readonly columna: number;
}

export interface Bloque {
  readonly apertura: number;
  /** `null` si el bloque sigue abierto y aún no tiene llave de cierre. */
  readonly cierre: number | null;
}

/** Líneas de la estructura `Faro` por las que pasa la ejecución al construir y al destruir. */
export interface LineasDeFaro {
  readonly constructor: number;
  readonly enciende: number;
  readonly finConstructor: number;
  readonly destructor: number;
  readonly apaga: number;
  readonly finDestructor: number;
}

export interface Texto {
  readonly lineas: readonly Linea[];
  /** Línea de cada sentencia, por su camino: «main/1». */
  readonly sentencias: Readonly<Record<string, number>>;
  /** Apertura y cierre de cada bloque: el de una función se llama como ella; los anidados, por su camino. */
  readonly bloques: Readonly<Record<string, Bloque>>;
  /** Dónde termina el declarador de cada declaración: justo ahí empieza el ámbito de su nombre. */
  readonly declaradores: Readonly<Record<string, Posicion>>;
  readonly ocurrencias: readonly Ocurrencia[];
  readonly faro: LineasDeFaro | null;
  readonly ultima: number;
}

const SANGRIA = '    ';

/** Prioridad de cada forma de expresión: cuanto más alta, más fuerte se agarra a sus operandos. */
function prioridad(expresion: Expresion): number {
  switch (expresion.clase) {
    case 'binaria':
      return expresion.operador === '+' || expresion.operador === '-' ? 1 : 2;
    case 'direccion':
    case 'contenido':
    case 'conversion':
      return 3;
    case 'reserva':
    case 'reserva-de-bytes':
    case 'construccion':
      return 0;
    case 'literal':
    case 'nulo':
    case 'nombre':
    case 'llamada':
    case 'miembro':
      return 4;
  }
}

/** ¿Necesita el programa la estructura `Faro`? Solo C++ la tiene. */
export function usaFaros(de: Programa): boolean {
  return (
    de.lenguaje === 'cpp' &&
    (declaraciones(de).some((d) => d.clase === 'almacen' || (d.clase === 'variable' && d.tipo === 'Faro*')) ||
      todasLasExpresiones(de).some((e) => e.clase === 'construccion' || e.clase === 'miembro') ||
      sentencias(de).some(({ sentencia }) => sentencia.clase === 'destruccion'))
  );
}

export function usaMemoriaDinamica(de: Programa): boolean {
  return (
    todasLasExpresiones(de).some((e) => e.clase === 'reserva' || e.clase === 'reserva-de-bytes') ||
    sentencias(de).some(({ sentencia }) => sentencia.clase === 'liberacion')
  );
}

class Escritor {
  readonly lineas: Linea[] = [];
  readonly sentencias: Record<string, number> = {};
  readonly bloques: Record<string, Bloque> = {};
  readonly declaradores: Record<string, Posicion> = {};
  readonly ocurrencias: Ocurrencia[] = [];
  private actual: Fragmento[] = [];
  private columna = 0;
  private camino = '';
  private orden = 0;
  private readonly lenguaje: Lenguaje;

  constructor(lenguaje: Lenguaje) {
    this.lenguaje = lenguaje;
  }

  get numero(): number {
    return this.lineas.length + 1;
  }

  /** Empieza a contar los nombres de una sentencia nueva. */
  sentencia(camino: string): void {
    this.camino = camino;
    this.orden = 0;
  }

  poner(texto: string, clase: ClaseDeFragmento = 'codigo'): void {
    const ultimo = this.actual.at(-1);
    if (clase === 'codigo' && ultimo?.clase === 'codigo') {
      this.actual[this.actual.length - 1] = { texto: ultimo.texto + texto, clase };
    } else {
      this.actual.push({ texto, clase });
    }
    this.columna += texto.length;
  }

  nombre(nombre: string, declara: boolean): void {
    const clave = `${this.camino}#${this.orden}`;
    this.orden += 1;
    this.ocurrencias.push({
      clave,
      nombre,
      sentencia: this.camino,
      linea: this.numero,
      columna: this.columna,
      declara,
    });
    this.actual.push({ texto: nombre, clase: 'nombre', ocurrencia: clave });
    this.columna += nombre.length;
    if (declara) this.declaradores[this.camino] = { linea: this.numero, columna: this.columna };
  }

  terminar(): void {
    this.lineas.push({ numero: this.numero, fragmentos: this.actual });
    this.actual = [];
    this.columna = 0;
  }

  linea(texto: string, clase: ClaseDeFragmento = 'codigo'): void {
    if (texto !== '') this.poner(texto, clase);
    this.terminar();
  }

  sangrar(nivel: number): void {
    if (nivel > 0) this.poner(SANGRIA.repeat(nivel));
  }

  imprimir(): string {
    return this.lenguaje === 'c' ? 'printf' : 'std::printf';
  }

  tipo(tipo: TipoDeVariable | 'void' | 'char' | 'Faro', nombre: string | null, declara: boolean): void {
    const base = tipo.endsWith('*') ? tipo.slice(0, -1) : tipo;
    this.poner(base, base === 'Faro' ? 'codigo' : 'clave');
    this.poner(tipo.endsWith('*') ? ' *' : ' ');
    if (nombre !== null) this.nombre(nombre, declara);
  }

  declaracion(declaracion: Declaracion): void {
    if (declaracion.clase === 'bytes') {
      this.tipo('char', declaracion.nombre, true);
      this.poner('[');
      this.poner(String(declaracion.cuantos), 'numero');
      this.poner('];');
      return;
    }
    if (declaracion.clase === 'almacen') {
      this.poner('alignas', 'clave');
      this.poner('(Faro) ');
      this.especificador(declaracion.especificador);
      this.poner('unsigned', 'clave');
      this.poner(' ');
      this.tipo('char', declaracion.nombre, true);
      this.poner('[');
      this.poner('sizeof', 'clave');
      this.poner('(Faro)];');
      return;
    }
    this.especificador(declaracion.especificador);
    this.tipo(declaracion.tipo, declaracion.nombre, true);
    if (declaracion.inicial !== null) {
      this.poner(' = ');
      this.expresion(declaracion.inicial);
    }
    this.poner(';');
  }

  especificador(especificador: Especificador): void {
    if (especificador === 'ninguno') return;
    for (const palabra of especificador.split(' ')) {
      this.poner(palabra, 'clave');
      this.poner(' ');
    }
  }

  expresion(expresion: Expresion): void {
    switch (expresion.clase) {
      case 'literal':
        this.poner(expresion.tipo === 'unsigned' ? `${expresion.valor}u` : String(expresion.valor), 'numero');
        return;
      case 'nulo':
        this.poner('nullptr', 'clave');
        return;
      case 'nombre':
        this.nombre(expresion.nombre, false);
        return;
      case 'direccion':
        this.poner('&');
        this.nombre(expresion.nombre, false);
        return;
      case 'contenido':
        this.poner('*');
        this.operando(expresion.puntero, 3);
        return;
      case 'miembro':
        this.operando(expresion.puntero, 4);
        this.poner('->numero');
        return;
      case 'conversion':
        this.poner('(');
        this.poner(expresion.tipo, 'clave');
        this.poner(')');
        this.operando(expresion.operando, 3);
        return;
      case 'binaria': {
        const propia = prioridad(expresion);
        this.operando(expresion.izquierda, propia);
        this.poner(` ${expresion.operador} `);
        this.operando(expresion.derecha, propia + 1);
        return;
      }
      case 'llamada':
        this.poner(expresion.funcion, 'funcion');
        this.poner('(');
        expresion.argumentos.forEach((argumento, indice) => {
          if (indice > 0) this.poner(', ');
          this.expresion(argumento);
        });
        this.poner(')');
        return;
      case 'reserva':
        if (this.lenguaje === 'c') {
          this.poner('malloc', 'funcion');
          this.poner('(');
          this.poner('sizeof', 'clave');
          this.poner('(');
          this.poner('int', 'clave');
          this.poner('))');
          return;
        }
        this.poner('new', 'clave');
        this.poner(' ');
        this.poner('int', 'clave');
        if (expresion.inicial !== null) {
          this.poner('{');
          this.expresion(expresion.inicial);
          this.poner('}');
        }
        return;
      case 'reserva-de-bytes':
        if (this.lenguaje === 'c') {
          this.poner('malloc', 'funcion');
          this.poner('(');
          this.poner(String(expresion.cuantos), 'numero');
          this.poner(')');
          return;
        }
        this.poner('new', 'clave');
        this.poner(' ');
        this.poner('char', 'clave');
        this.poner('[');
        this.poner(String(expresion.cuantos), 'numero');
        this.poner(']');
        return;
      case 'construccion':
        this.poner('new', 'clave');
        this.poner(' (');
        this.nombre(expresion.almacen, false);
        this.poner(') Faro{');
        this.expresion(expresion.argumento);
        this.poner('}');
        return;
    }
  }

  /** Escribe un operando entre paréntesis si se agarra más flojo que lo que lo rodea. */
  operando(expresion: Expresion, minima: number): void {
    const parentesis = prioridad(expresion) < minima;
    if (parentesis) this.poner('(');
    this.expresion(expresion);
    if (parentesis) this.poner(')');
  }

  destino(destino: Destino): void {
    if (destino.clase === 'nombre') {
      this.nombre(destino.nombre, false);
      return;
    }
    this.poner('*');
    this.operando(destino.puntero, 3);
  }

  cuerpo(sentencias: readonly Sentencia[], prefijo: string, nivel: number): void {
    sentencias.forEach((sentencia, indice) => {
      this.sentenciaCompleta(sentencia, `${prefijo}/${indice}`, nivel);
    });
  }

  sentenciaCompleta(sentencia: Sentencia, camino: string, nivel: number): void {
    this.sentencia(camino);
    this.sentencias[camino] = this.numero;
    this.sangrar(nivel);
    switch (sentencia.clase) {
      case 'declaracion':
        this.declaracion(sentencia.declaracion);
        break;
      case 'asignacion':
        this.destino(sentencia.destino);
        this.poner(' = ');
        this.expresion(sentencia.valor);
        this.poner(';');
        break;
      case 'impresion':
        this.poner(this.imprimir(), 'funcion');
        this.poner('(');
        this.poner(sentencia.formato === 'int' ? '"%d\\n"' : '"%u\\n"', 'cadena');
        this.poner(', ');
        this.expresion(sentencia.valor);
        this.poner(');');
        break;
      case 'expresion':
        this.expresion(sentencia.llamada);
        this.poner(';');
        break;
      case 'retorno':
        this.poner('return', 'clave');
        if (sentencia.valor !== null) {
          this.poner(' ');
          this.expresion(sentencia.valor);
        }
        this.poner(';');
        break;
      case 'liberacion':
        if (this.lenguaje === 'c') {
          this.poner('free', 'funcion');
          this.poner('(');
          this.expresion(sentencia.puntero);
          this.poner(');');
        } else {
          this.poner('delete', 'clave');
          this.poner(' ');
          this.expresion(sentencia.puntero);
          this.poner(';');
        }
        break;
      case 'destruccion':
        this.operando(sentencia.puntero, 4);
        this.poner('->~Faro();');
        break;
      case 'bloque': {
        this.linea('{');
        const apertura = this.numero - 1;
        this.cuerpo(sentencia.cuerpo, camino, nivel + 1);
        if (sentencia.abierto) {
          this.bloques[camino] = { apertura, cierre: null };
          return;
        }
        this.sangrar(nivel);
        this.bloques[camino] = { apertura, cierre: this.numero };
        this.linea('}');
        return;
      }
    }
    this.terminar();
  }

  funcion(funcion: Funcion): void {
    this.sentencia(funcion.nombre);
    if (funcion.interna) {
      this.poner('static', 'clave');
      this.poner(' ');
    }
    this.tipo(funcion.devuelve, null, false);
    this.poner(funcion.nombre, 'funcion');
    this.poner('(');
    if (funcion.parametros.length === 0 && this.lenguaje === 'c') this.poner('void', 'clave');
    funcion.parametros.forEach((parametro, indice) => {
      if (indice > 0) this.poner(', ');
      this.sentencia(`${funcion.nombre}/p${indice}`);
      this.tipo(parametro.tipo, parametro.nombre, true);
    });
    this.poner(') {');
    const apertura = this.numero;
    this.terminar();
    this.cuerpo(funcion.cuerpo, funcion.nombre, 1);
    this.bloques[funcion.nombre] = { apertura, cierre: funcion.abierta ? null : this.numero };
    if (!funcion.abierta) this.linea('}');
  }

  faro(): LineasDeFaro {
    const imprimir = this.imprimir();
    this.linea('struct Faro {');
    this.linea(`${SANGRIA}int numero;`);
    const constructor = this.numero;
    this.linea(`${SANGRIA}explicit Faro(int n) : numero{n} {`);
    this.linea(`${SANGRIA}${SANGRIA}${imprimir}("se enciende el %d\\n", numero);`);
    this.linea(`${SANGRIA}}`);
    this.linea(`${SANGRIA}~Faro() {`);
    this.linea(`${SANGRIA}${SANGRIA}${imprimir}("se apaga el %d\\n", numero);`);
    this.linea(`${SANGRIA}}`);
    this.linea('};');
    return {
      constructor,
      enciende: constructor + 1,
      finConstructor: constructor + 2,
      destructor: constructor + 3,
      apaga: constructor + 4,
      finDestructor: constructor + 5,
    };
  }
}

/** Escribe el programa y apunta dónde ha caído cada cosa. */
export function escribir(de: Programa): Texto {
  const escritor = new Escritor(de.lenguaje);
  const cabeceras =
    de.lenguaje === 'c'
      ? ['<stdio.h>', ...(usaMemoriaDinamica(de) ? ['<stdlib.h>'] : [])]
      : ['<cstdio>', ...(usaFaros(de) ? ['<new>'] : [])];
  for (const cabecera of cabeceras) escritor.linea(`#include ${cabecera}`, 'directiva');
  let faro: LineasDeFaro | null = null;
  if (usaFaros(de)) {
    escritor.linea('');
    faro = escritor.faro();
  }
  let anterior: ElementoDeArchivo['clase'] | null = null;
  de.elementos.forEach((elemento, indice) => {
    if (elemento.clase === 'funcion' || anterior !== 'declaracion') escritor.linea('');
    anterior = elemento.clase;
    if (elemento.clase === 'funcion') {
      escritor.funcion(elemento.funcion);
      return;
    }
    const camino = `archivo/${indice}`;
    escritor.sentencia(camino);
    escritor.sentencias[camino] = escritor.numero;
    escritor.declaracion(elemento.declaracion);
    escritor.terminar();
  });
  return {
    lineas: escritor.lineas,
    sentencias: escritor.sentencias,
    bloques: escritor.bloques,
    declaradores: escritor.declaradores,
    ocurrencias: escritor.ocurrencias,
    faro,
    ultima: escritor.lineas.length,
  };
}

/** Las líneas en las que puede pasar algo: se ejecutan o declaran un nombre. Las demás son andamio. */
export function lineasVivas({
  sentencias: porCamino,
  bloques,
  declaradores,
  faro,
}: Texto): ReadonlySet<number> {
  const deBloques = Object.values(bloques).flatMap(({ apertura, cierre }) =>
    cierre === null ? [apertura] : [apertura, cierre],
  );
  const deNombres = Object.values(declaradores).map(({ linea }) => linea);
  const deFaro = faro === null ? [] : Object.values(faro);
  return new Set([...Object.values(porCamino), ...deBloques, ...deNombres, ...deFaro]);
}

/** Las líneas como texto corrido, para compilarlas o compararlas. */
export function textoPlano(texto: Texto): readonly string[] {
  return texto.lineas.map((linea) => linea.fragmentos.map((fragmento) => fragmento.texto).join(''));
}
