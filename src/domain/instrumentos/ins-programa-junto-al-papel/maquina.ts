/**
 * Ejecuta el programa de sentencia en sentencia y cuenta lo que hace cada una.
 *
 * El estado es un dato plano: las llamadas en marcha, los objetos con sus casillas y lo que se ha escrito.
 * Un objeto se guarda como una fila de casillas, un valor por casilla: `caja`, con cuatro partículas de
 * dos números, tiene ocho. Una dirección es un objeto y una casilla, y no el número que tendría en una
 * máquina, porque ese número no lo sabe nadie hasta que se ejecuta de verdad.
 *
 * Donde la norma de C no dice qué ocurre, la máquina se para y dice por qué.
 */
import type { Expresion, Inicial, OperadorDeDos, Orden, Programa, Tipo } from './sintaxis.ts';

export interface Lugar {
  readonly objeto: string;
  readonly casilla: number;
}

export interface Puntero {
  readonly clase: 'puntero';
  readonly hacia: Lugar | null;
}

export type Casilla = number | Puntero | 'sin-valor';

export interface Objeto {
  readonly nombre: string;
  readonly tipo: Tipo;
  readonly casillas: readonly Casilla[];
}

export interface Llamada {
  readonly id: number;
  readonly funcion: string;
  /** La orden que toca. */
  readonly orden: number;
  /** Los objetos de esta llamada, en el orden en que se crearon. */
  readonly objetos: readonly string[];
  /** Lo que ha devuelto la función a la que acaba de llamar. */
  readonly devuelto: Dato | null;
}

export interface Maquina {
  readonly llamadas: readonly Llamada[];
  readonly objetos: Readonly<Record<string, Objeto>>;
  readonly escrito: string;
  /** Lo que devolvió `main`; `null` si aún no ha acabado. */
  readonly codigo: number | null;
  readonly problema: { readonly linea: number; readonly motivo: string } | null;
  readonly hechas: number;
  readonly proximaLlamada: number;
}

interface Dato {
  readonly tipo: Tipo;
  readonly valor: Casilla;
}

interface Donde {
  readonly tipo: Tipo;
  readonly lugar: Lugar;
}

export type Hecho =
  | {
      readonly clase: 'crea';
      readonly linea: number;
      readonly nombre: string;
      readonly objeto: string;
      /** Con qué valor nace; `null` si nace sin él. */
      readonly valor: string | null;
    }
  | {
      readonly clase: 'guarda';
      readonly linea: number;
      readonly escrito: string;
      readonly lugar: Lugar;
      readonly nombre: string;
      /** Lo que había; `null` si no había nada. */
      readonly antes: string | null;
      readonly ahora: string;
    }
  | {
      readonly clase: 'mira';
      readonly linea: number;
      readonly palabra: 'if' | 'while' | 'for';
      readonly condicion: string;
      readonly cierto: boolean;
    }
  | { readonly clase: 'calcula'; readonly linea: number; readonly escrito: string }
  | { readonly clase: 'imprime'; readonly linea: number; readonly texto: string }
  | {
      readonly clase: 'llama';
      readonly linea: number;
      readonly funcion: string;
      readonly llamada: number;
      readonly argumentos: readonly string[];
    }
  | {
      readonly clase: 'devuelve';
      readonly linea: number;
      readonly funcion: string;
      readonly valor: string | null;
      readonly vuelveA: number;
    }
  | { readonly clase: 'termina'; readonly linea: number; readonly codigo: number }
  | { readonly clase: 'se-para'; readonly linea: number; readonly motivo: string };

/** Un dato que una sentencia ha ido a buscar a la memoria. */
export interface Lectura {
  readonly lugar: Lugar;
  readonly valor: string;
  /** `camino` si solo dice dónde está otro, como la `i` de `caja[i].x`. */
  readonly para: 'valor' | 'camino';
}

const INT: Tipo = { clase: 'int' };
const UNSIGNED: Tipo = { clase: 'unsigned' };
const DOUBLE: Tipo = { clase: 'double' };

/** Lo que ocurre donde la norma no dice qué ocurre. */
class Indefinido extends Error {}

const para = (motivo: string): never => {
  throw new Indefinido(motivo);
};

/** Casillas que ocupa un valor de este tipo. */
export function casillasDe(tipo: Tipo): number {
  if (tipo.clase === 'array') return tipo.cuantos * casillasDe(tipo.de);
  return tipo.clase === 'struct' ? tipo.miembros.length : 1;
}

function bytesDe(tipo: Tipo): number {
  switch (tipo.clase) {
    case 'array':
      return tipo.cuantos * bytesDe(tipo.de);
    case 'struct':
      return 4 * tipo.miembros.length;
    case 'char':
      return 1;
    case 'double':
    case 'puntero':
      return 8;
    case 'int':
    case 'unsigned':
    case 'void':
      return 4;
  }
}

/** Cómo se escribiría en C lo que hay en ese lugar: `caja[2].v`, `fila[0]`, `suma`. */
export function nombreDe(objetos: Maquina['objetos'], { objeto, casilla }: Lugar, busca?: Tipo): string {
  const dueno = objetos[objeto];
  if (dueno === undefined) return 'algo que ya no existe';
  let nombre = dueno.nombre;
  let tipo = dueno.tipo;
  let resto = casilla;
  while (tipo.clase === 'array') {
    const paso = casillasDe(tipo.de);
    nombre += `[${Math.floor(resto / paso)}]`;
    resto %= paso;
    tipo = tipo.de;
  }
  if (tipo.clase !== 'struct' || busca?.clase === 'struct') return nombre;
  return `${nombre}.${tipo.miembros[resto] ?? '?'}`;
}

/** Un valor como lo leería una persona. */
export function mostrar(objetos: Maquina['objetos'], tipo: Tipo, valor: Casilla): string {
  if (valor === 'sin-valor') return 'sin valor';
  if (typeof valor !== 'number') {
    const hacia = tipo.clase === 'puntero' ? tipo.hacia : undefined;
    return valor.hacia === null ? 'nullptr' : `&${nombreDe(objetos, valor.hacia, hacia)}`;
  }
  if (tipo.clase !== 'char') return String(valor);
  return valor === 0 ? String.raw`'\0'` : `'${String.fromCharCode(valor)}'`;
}

/** Un entero como cabe en su tipo: un `unsigned` da la vuelta y un `int` que no cabe es indefinido. */
function entero(tipo: Tipo, valor: bigint): number {
  if (tipo.clase === 'unsigned') return Number(BigInt.asUintN(32, valor));
  return BigInt.asIntN(32, valor) === valor ? Number(valor) : para('el resultado no cabe en un `int`');
}

/** El valor convertido al tipo de donde se va a guardar. */
function convertir({ valor }: Dato, tipo: Tipo): Casilla {
  if (typeof valor !== 'number' || tipo.clase === 'double' || tipo.clase === 'puntero') return valor;
  const truncado = Math.trunc(valor);
  return tipo.clase === 'char' ? truncado & 0xff : entero(tipo, BigInt(truncado));
}

/** El número de un dato. Un puntero, que no lo tiene, cuenta como 0 si es nulo y como 1 si no. */
const numeroDe = ({ valor }: Dato): number =>
  typeof valor === 'number' ? valor : valor === 'sin-valor' || valor.hacia === null ? 0 : 1;

/** El tipo en el que se hace una cuenta entre dos: el `double` puede con todos y `unsigned`, con `int`. */
function comun(a: Tipo, b: Tipo): Tipo {
  if (a.clase === 'double' || b.clase === 'double') return DOUBLE;
  return a.clase === 'unsigned' || b.clase === 'unsigned' ? UNSIGNED : INT;
}

const COMPARA: Partial<Record<OperadorDeDos, (a: number, b: number) => boolean>> = {
  '<': (a, b) => a < b,
  '>': (a, b) => a > b,
  '<=': (a, b) => a <= b,
  '>=': (a, b) => a >= b,
  '==': (a, b) => a === b,
  '!=': (a, b) => a !== b,
};

function operar(signo: OperadorDeDos, izquierda: Dato, derecha: Dato): Dato {
  if (typeof izquierda.valor !== 'number' || typeof derecha.valor !== 'number') {
    const iguales = JSON.stringify(izquierda.valor) === JSON.stringify(derecha.valor);
    return { tipo: INT, valor: Number((signo === '==') === iguales) };
  }
  const tipo = comun(izquierda.tipo, derecha.tipo);
  const a = numeroDe({ tipo, valor: convertir(izquierda, tipo) });
  const b = numeroDe({ tipo, valor: convertir(derecha, tipo) });
  const compara = COMPARA[signo];
  if (compara !== undefined) return { tipo: INT, valor: Number(compara(a, b)) };
  if (tipo.clase !== 'double' && b === 0 && (signo === '/' || signo === '%'))
    return para('divide entre cero');
  if (tipo.clase === 'double') return { tipo, valor: cuenta(signo, a, b) };
  const exacto = cuentaEntera(signo, BigInt(a), BigInt(b));
  return { tipo, valor: entero(tipo, exacto) };
}

function cuenta(signo: OperadorDeDos, a: number, b: number): number {
  if (signo === '+') return a + b;
  if (signo === '-') return a - b;
  return signo === '*' ? a * b : a / b;
}

/** Con enteros sin límite, que dividen como C: tiran los decimales, y el resto lleva el signo del primero. */
function cuentaEntera(signo: OperadorDeDos, a: bigint, b: bigint): bigint {
  if (signo === '+') return a + b;
  if (signo === '-') return a - b;
  if (signo === '*') return a * b;
  return signo === '/' ? a / b : a % b;
}

/** La ejecución de una sola orden: lee el estado anterior y va apuntando los cambios. */
class Paso {
  objetos: Record<string, Objeto>;
  escrito: string;
  readonly hechos: Hecho[] = [];
  readonly leidos: Lectura[] = [];
  /** Más de cero mientras se averigua dónde está algo. */
  #buscando = 0;
  readonly #llamada: Llamada;
  readonly #linea: number;

  constructor({ objetos, escrito }: Maquina, llamada: Llamada, linea: number) {
    this.objetos = { ...objetos };
    this.escrito = escrito;
    this.#llamada = llamada;
    this.#linea = linea;
  }

  crear(id: string, nombre: string, tipo: Tipo, casillas: readonly Casilla[]): void {
    this.objetos[id] = { nombre, tipo, casillas };
  }

  leer({ lugar, tipo }: Donde): Dato {
    const valor = this.objetos[lugar.objeto]?.casillas[lugar.casilla];
    const nombre = nombreDe(this.objetos, lugar);
    if (valor === undefined) return para(`lee \`${nombre}\`, que no existe`);
    if (valor === 'sin-valor') return para(`lee \`${nombre}\`, que todavía no tiene valor`);
    this.leidos.push({
      lugar,
      valor: mostrar(this.objetos, tipo, valor),
      para: this.#buscando > 0 ? 'camino' : 'valor',
    });
    return { tipo, valor };
  }

  #guardar(escrito: string, { lugar, tipo }: Donde, dato: Dato): Dato {
    const objeto = this.objetos[lugar.objeto];
    const nombre = nombreDe(this.objetos, lugar);
    const antes = objeto?.casillas[lugar.casilla];
    if (objeto === undefined || antes === undefined) return para(`escribe en \`${nombre}\`, que no existe`);
    const valor = convertir(dato, tipo);
    this.objetos[lugar.objeto] = { ...objeto, casillas: objeto.casillas.with(lugar.casilla, valor) };
    this.hechos.push({
      clase: 'guarda',
      linea: this.#linea,
      escrito,
      lugar,
      nombre,
      antes: antes === 'sin-valor' ? null : mostrar(this.objetos, tipo, antes),
      ahora: mostrar(this.objetos, tipo, valor),
    });
    return { tipo, valor };
  }

  /** Dónde está lo que nombra una expresión, sin leerlo. */
  lugarDe(expresion: Expresion): Donde {
    this.#buscando += 1;
    const donde = this.#buscar(expresion);
    this.#buscando -= 1;
    return donde;
  }

  #buscar(expresion: Expresion): Donde {
    if (expresion.clase === 'nombre') return this.#lugarDelNombre(expresion.nombre);
    if (expresion.clase === 'indice') {
      const { tipo, lugar } = this.#seguir(this.calcular(expresion.array));
      const indice = numeroDe(this.calcular(expresion.indice));
      return { tipo, lugar: { ...lugar, casilla: lugar.casilla + indice * casillasDe(tipo) } };
    }
    if (expresion.clase === 'miembro') {
      const { tipo, lugar } = expresion.flecha
        ? this.#seguir(this.calcular(expresion.de))
        : this.lugarDe(expresion.de);
      const cual = tipo.clase === 'struct' ? tipo.miembros.indexOf(expresion.miembro) : -1;
      if (cual < 0) return para(`busca \`${expresion.miembro}\` donde no lo hay`);
      return { tipo: INT, lugar: { ...lugar, casilla: lugar.casilla + cual } };
    }
    if (expresion.clase === 'signo' && expresion.signo === '*') {
      return this.#seguir(this.calcular(expresion.de));
    }
    return para(`\`${expresion.texto}\` no está en ningún lugar`);
  }

  #lugarDelNombre(nombre: string): Donde {
    const objeto = this.#llamada.objetos.findLast((id) => this.objetos[id]?.nombre === nombre);
    const tipo = this.objetos[objeto ?? '']?.tipo;
    return objeto === undefined || tipo === undefined
      ? para(`no encuentra \`${nombre}\``)
      : { tipo, lugar: { objeto, casilla: 0 } };
  }

  #seguir({ tipo, valor }: Dato): Donde {
    if (tipo.clase !== 'puntero' || typeof valor !== 'object') return para('sigue algo que no es un puntero');
    return valor.hacia === null ? para('sigue un puntero nulo') : { tipo: tipo.hacia, lugar: valor.hacia };
  }

  calcular(expresion: Expresion): Dato {
    switch (expresion.clase) {
      case 'numero':
        return { tipo: { clase: expresion.tipo }, valor: expresion.valor };
      case 'nulo':
        return {
          tipo: { clase: 'puntero', hacia: { clase: 'void' } },
          valor: { clase: 'puntero', hacia: null },
        };
      case 'devuelto':
        return this.#llamada.devuelto ?? para('usa lo que devuelve una función que no devuelve nada');
      case 'nombre':
      case 'indice':
      case 'miembro': {
        const donde = this.lugarDe(expresion);
        // Un array usado como valor es la dirección de su primer elemento.
        return donde.tipo.clase === 'array'
          ? {
              tipo: { clase: 'puntero', hacia: donde.tipo.de },
              valor: { clase: 'puntero', hacia: donde.lugar },
            }
          : this.leer(donde);
      }
      case 'signo':
        return this.#conSigno(expresion);
      case 'suma-uno': {
        const donde = this.lugarDe(expresion.a);
        const antes = this.leer(donde);
        this.#guardar(expresion.a.texto, donde, operar('+', antes, { tipo: INT, valor: 1 }));
        return antes;
      }
      case 'convierte':
        return { tipo: expresion.tipo, valor: convertir(this.calcular(expresion.de), expresion.tipo) };
      case 'tamano':
        return { tipo: UNSIGNED, valor: bytesDe(this.lugarDe(expresion.de).tipo) };
      case 'dos':
        return operar(expresion.signo, this.calcular(expresion.izquierda), this.calcular(expresion.derecha));
      case 'corta': {
        const primero = numeroDe(this.calcular(expresion.izquierda)) !== 0;
        if (primero === (expresion.signo === '||')) return { tipo: INT, valor: Number(primero) };
        return { tipo: INT, valor: Number(numeroDe(this.calcular(expresion.derecha)) !== 0) };
      }
      case 'elige':
        return numeroDe(this.calcular(expresion.condicion)) === 0
          ? this.calcular(expresion.falso)
          : this.calcular(expresion.cierto);
      case 'guarda': {
        const valor = this.calcular(expresion.valor);
        const donde = this.lugarDe(expresion.donde);
        const nuevo = expresion.signo === '=' ? valor : operar('+', this.leer(donde), valor);
        return this.#guardar(expresion.donde.texto, donde, nuevo);
      }
      case 'imprime':
        return this.#imprimir(expresion);
      case 'cadena':
      case 'llamada':
        return para(`no sabe calcular \`${expresion.texto}\` aquí`);
    }
  }

  #conSigno(expresion: Extract<Expresion, { clase: 'signo' }>): Dato {
    const { signo, de } = expresion;
    if (signo === '-') return operar('-', { tipo: INT, valor: 0 }, this.calcular(de));
    if (signo === '&') {
      const { tipo, lugar } = this.lugarDe(de);
      return { tipo: { clase: 'puntero', hacia: tipo }, valor: { clase: 'puntero', hacia: lugar } };
    }
    return this.leer(this.lugarDe(expresion));
  }

  #imprimir({ formato, argumentos }: Extract<Expresion, { clase: 'imprime' }>): Dato {
    const datos = argumentos.map((argumento) => this.calcular(argumento));
    const texto = formato.replace(/%(.)/gu, (_, letra: string) => {
      if (letra === '%') return '%';
      const dato = datos.shift() ?? para('a `printf` le falta un dato para su formato');
      return this.#conFormato(letra, dato);
    });
    this.escrito += texto;
    this.hechos.push({ clase: 'imprime', linea: this.#linea, texto });
    return { tipo: INT, valor: texto.length };
  }

  #conFormato(letra: string, dato: Dato): string {
    switch (letra) {
      case 'd':
      case 'u':
        return String(numeroDe(dato));
      case 'x':
        return numeroDe(dato).toString(16);
      case 'c':
        return String.fromCharCode(numeroDe(dato));
      case 'f':
        return numeroDe(dato).toFixed(6);
      case 'p':
        return '‹dirección›';
      case 's':
        return this.#textoDesde(this.#seguir(dato));
      default:
        return para(`no conoce el formato \`%${letra}\``);
    }
  }

  /** Las letras que hay desde un lugar hasta el primer cero. */
  #textoDesde({ tipo, lugar }: Donde): string {
    let texto = '';
    for (let casilla = lugar.casilla; ; casilla += 1) {
      const codigo = numeroDe(this.leer({ tipo, lugar: { ...lugar, casilla } }));
      if (codigo === 0) return texto;
      texto += String.fromCharCode(codigo);
    }
  }

  /** Las casillas con las que nace una variable. */
  iniciales(tipo: Tipo, inicial: Inicial | null): readonly Casilla[] {
    if (inicial === null) return Array.from({ length: casillasDe(tipo) }, (): Casilla => 'sin-valor');
    if (inicial.clase !== 'lista') return [convertir(this.calcular(inicial), tipo)];
    const dentro = tipo.clase === 'array' ? tipo.de : INT;
    return inicial.valores.flatMap((valor) => this.iniciales(dentro, valor));
  }
}

const MAIN = 'main';

export function arrancar(programa: Programa): Maquina {
  return asentar(programa, {
    llamadas: [{ id: 1, funcion: MAIN, orden: 0, objetos: [], devuelto: null }],
    objetos: {},
    escrito: '',
    codigo: null,
    problema: null,
    hechas: 0,
    proximaLlamada: 2,
  });
}

export const terminada = ({ codigo, problema }: Maquina): boolean => codigo !== null || problema !== null;

/** La orden que toca y la llamada que la va a hacer; `null` si el programa ha acabado. */
export function loQueToca(
  programa: Programa,
  maquina: Maquina,
): { readonly orden: Orden; readonly llamada: Llamada } | null {
  const llamada = maquina.llamadas.at(-1);
  if (llamada === undefined || terminada(maquina)) return null;
  const orden = programa.funciones[llamada.funcion]?.ordenes[llamada.orden];
  return orden === undefined ? null : { orden, llamada };
}

/** El valor de una variable de la función que está trabajando, o de la primera casilla si tiene varias. */
export function valorDe(maquina: Maquina, nombre: string): Casilla | undefined {
  const id = maquina.llamadas
    .at(-1)
    ?.objetos.findLast((objeto) => maquina.objetos[objeto]?.nombre === nombre);
  return maquina.objetos[id ?? '']?.casillas[0];
}

const conUltima = (maquina: Maquina, cambios: Partial<Llamada>): Maquina => ({
  ...maquina,
  llamadas: maquina.llamadas.map((llamada, lugar, todas) =>
    lugar === todas.length - 1 ? { ...llamada, ...cambios } : llamada,
  ),
});

function sinObjetos(objetos: Maquina['objetos'], quitados: readonly string[]): Record<string, Objeto> {
  return Object.fromEntries(Object.entries(objetos).filter(([id]) => !quitados.includes(id)));
}

/** Pasa por las órdenes que no se ven, los saltos y los finales de bloque, hasta la siguiente que sí. */
function asentar(programa: Programa, inicio: Maquina): Maquina {
  let maquina = inicio;
  for (;;) {
    const toca = loQueToca(programa, maquina);
    if (toca?.orden.clase === 'salta') maquina = conUltima(maquina, { orden: toca.orden.a });
    else if (toca?.orden.clase === 'olvida') {
      const { objetos, orden } = toca.llamada;
      const quedan = objetos.length - toca.orden.cuantas;
      maquina = {
        ...conUltima(maquina, { orden: orden + 1, objetos: objetos.slice(0, quedan) }),
        objetos: sinObjetos(maquina.objetos, objetos.slice(quedan)),
      };
    } else return maquina;
  }
}

/** Ejecuta una sentencia, o mira una condición, y dice qué ha pasado. */
export function avanzar(
  programa: Programa,
  maquina: Maquina,
): { readonly maquina: Maquina; readonly hechos: readonly Hecho[] } {
  const toca = loQueToca(programa, maquina);
  if (toca === null) return { maquina, hechos: [] };
  const { orden, llamada } = toca;
  const paso = new Paso(maquina, llamada, orden.linea);
  try {
    const siguiente = hacer(programa, maquina, paso, orden, llamada);
    return {
      maquina: asentar(programa, { ...siguiente, hechas: maquina.hechas + 1 }),
      hechos: paso.hechos,
    };
  } catch (fallo) {
    if (!(fallo instanceof Indefinido)) throw fallo;
    const problema = { linea: orden.linea, motivo: fallo.message };
    return {
      maquina: { ...maquina, problema, hechas: maquina.hechas + 1 },
      hechos: [{ clase: 'se-para', ...problema }],
    };
  }
}

/** Lo que va a leer la sentencia que toca, en el orden en que lo lee. No cambia nada. */
export function loQueLee(programa: Programa, maquina: Maquina): readonly Lectura[] {
  const toca = loQueToca(programa, maquina);
  if (toca === null) return [];
  const paso = new Paso(maquina, toca.llamada, toca.orden.linea);
  try {
    hacer(programa, maquina, paso, toca.orden, toca.llamada);
  } catch (fallo) {
    if (!(fallo instanceof Indefinido)) throw fallo;
  }
  return paso.leidos;
}

function hacer(programa: Programa, maquina: Maquina, paso: Paso, orden: Orden, llamada: Llamada): Maquina {
  const { linea } = orden;
  /** El estado con lo que ha cambiado la sentencia y la ejecución en otra orden de la misma función. */
  const seguir = (donde: number, cambios: Partial<Llamada> = {}): Maquina => ({
    ...conUltima(maquina, { orden: donde, devuelto: null, ...cambios }),
    objetos: paso.objetos,
    escrito: paso.escrito,
  });
  switch (orden.clase) {
    case 'crea': {
      const id = `${llamada.id}/${orden.nombre}`;
      const casillas = paso.iniciales(orden.tipo, orden.inicial);
      paso.crear(id, orden.nombre, orden.tipo, casillas);
      const valor = orden.inicial === null ? null : comoLista(paso.objetos, orden.tipo, casillas);
      paso.hechos.push({ clase: 'crea', linea, nombre: orden.nombre, objeto: id, valor });
      return seguir(llamada.orden + 1, { objetos: [...llamada.objetos, id] });
    }
    case 'calcula':
      paso.calcular(orden.expresion);
      if (paso.hechos.length === 0) {
        paso.hechos.push({ clase: 'calcula', linea, escrito: orden.expresion.texto });
      }
      return seguir(llamada.orden + 1);
    case 'mira': {
      const cierto = numeroDe(paso.calcular(orden.condicion)) !== 0;
      const { palabra, condicion } = orden;
      paso.hechos.push({ clase: 'mira', linea, palabra, condicion: condicion.texto, cierto });
      return seguir(cierto ? llamada.orden + 1 : orden.siFalsa);
    }
    case 'llama':
      return entrar(programa, seguir(llamada.orden + 1), paso, orden);
    case 'devuelve':
      return volver(programa, maquina, paso, orden, llamada);
    case 'salta':
    case 'olvida':
      return maquina;
  }
}

/** Los valores de una variable, entre llaves si son varios, como se escribirían en el programa. */
function comoLista(objetos: Maquina['objetos'], tipo: Tipo, casillas: readonly Casilla[]): string {
  if (tipo.clase === 'array') {
    const paso = casillasDe(tipo.de);
    const partes = Array.from({ length: tipo.cuantos }, (_, cual) =>
      comoLista(objetos, tipo.de, casillas.slice(cual * paso, (cual + 1) * paso)),
    );
    return `{${partes.join(', ')}}`;
  }
  const suelto = tipo.clase === 'struct' ? INT : tipo;
  const valores = casillas.map((casilla) => mostrar(objetos, suelto, casilla)).join(', ');
  return tipo.clase === 'struct' ? `{${valores}}` : valores;
}

function entrar(
  programa: Programa,
  maquina: Maquina,
  paso: Paso,
  { linea, llamada: { funcion, argumentos } }: Extract<Orden, { clase: 'llama' }>,
): Maquina {
  const id = maquina.proximaLlamada;
  const parametros = programa.funciones[funcion]?.parametros ?? para(`\`${funcion}\` no está hecha`);
  const datos = argumentos.map((argumento) => paso.calcular(argumento));
  const dichos = parametros.map(({ nombre, tipo }, lugar) => {
    const dato = datos[lugar] ?? para(`a \`${funcion}\` le falta un argumento`);
    const valor = convertir(dato, tipo);
    paso.crear(`${id}/${nombre}`, nombre, tipo, [valor]);
    return `${nombre} = ${mostrar(paso.objetos, tipo, valor)}`;
  });
  paso.hechos.push({ clase: 'llama', linea, funcion, llamada: id, argumentos: dichos });
  const nueva: Llamada = {
    id,
    funcion,
    orden: 0,
    objetos: parametros.map(({ nombre }) => `${id}/${nombre}`),
    devuelto: null,
  };
  return {
    ...maquina,
    objetos: paso.objetos,
    proximaLlamada: id + 1,
    llamadas: [...maquina.llamadas, nueva],
  };
}

function volver(
  programa: Programa,
  maquina: Maquina,
  paso: Paso,
  { linea, expresion }: Extract<Orden, { clase: 'devuelve' }>,
  llamada: Llamada,
): Maquina {
  const tipo = programa.funciones[llamada.funcion]?.devuelve ?? INT;
  const devuelto = expresion === null ? null : { tipo, valor: convertir(paso.calcular(expresion), tipo) };
  const quedan = maquina.llamadas.slice(0, -1);
  const deQuien = quedan.at(-1);
  if (deQuien === undefined) {
    const codigo = devuelto === null ? 0 : numeroDe(devuelto);
    paso.hechos.push({ clase: 'termina', linea, codigo });
    return { ...maquina, objetos: paso.objetos, codigo };
  }
  const espera = programa.funciones[deQuien.funcion]?.ordenes[deQuien.orden - 1];
  paso.hechos.push({
    clase: 'devuelve',
    linea,
    funcion: llamada.funcion,
    valor: devuelto === null ? null : mostrar(paso.objetos, devuelto.tipo, devuelto.valor),
    vuelveA: espera?.linea ?? linea,
  });
  return conUltima(
    { ...maquina, llamadas: quedan, objetos: sinObjetos(paso.objetos, llamada.objetos) },
    { devuelto },
  );
}
