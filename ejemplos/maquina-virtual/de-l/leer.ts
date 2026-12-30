// Del texto al árbol, como en «Leer cualquier gramática» y «Del texto al
// árbol», con lo justo para programas que ya están bien escritos. No
// comprueba nada. Los tipos que ve declarados, los apunta.
import type { Bloque, Declaracion, Expresion, Inicial } from './arbol.ts';
import type { Programa, Sentencia, Sitio, Tipo } from './arbol.ts';
import type { Variable } from './arbol.ts';

type Declara = Extract<Sentencia, { clase: 'declara' }>;
type Ficha = { clase: string; texto: string; sitio: Sitio };

const FORMAS =
  /(\s+|#.*)|(\d[\d_]*\.\d[\d_]*(?:e[+-]?\d+)?)|(\d[\d_]*)|("(?:[^"\\]|\\.)*")|([\p{L}_][\p{L}\d_]*)|(->|\.\.|==|!=|<=|>=|\+\+|[-+*/%<>=(){},:;.])/guy;
const CLASES = ['', 'hueco', 'real', 'entero', 'texto', 'nombre', 'signo'];

function partir(fuente: string): Ficha[] {
  const fichas: Ficha[] = [];
  let linea = 1;
  let principio = 0;
  let leido = 0;
  for (const encaja of fuente.matchAll(FORMAS)) {
    const [texto] = encaja;
    const grupo = encaja.findIndex((g, i) => i > 0 && g !== undefined);
    const columna = [...fuente.slice(principio, encaja.index)].length + 1;
    const clase = CLASES[grupo] ?? '';
    if (clase !== 'hueco')
      fichas.push({ clase, texto, sitio: { linea, columna } });
    leido = encaja.index + texto.length;
    linea += texto.split('\n').length - 1;
    if (texto.includes('\n'))
      principio = encaja.index + texto.lastIndexOf('\n') + 1;
  }
  const sitio = { linea, columna: leido - principio + 1 };
  if (leido < fuente.length)
    throw new Error(`¿qué es esto? línea ${linea}`);
  return [...fichas, { clase: 'fin', texto: '', sitio }];
}

// Cuánto atrae cada operador a lo que tiene al lado.
const FUERZA: Record<string, number> = {
  o: 1,
  y: 2,
  '==': 4,
  '!=': 4,
  '<': 5,
  '<=': 5,
  '>': 5,
  '>=': 5,
  '+': 6,
  '-': 6,
  '++': 6,
  '*': 7,
  '/': 7,
  '%': 7,
};

export function leer(fuente: string): Programa {
  const fichas = partir(fuente.normalize('NFC'));
  let toca = 0;
  const mira = (lejos = 0): Ficha =>
    fichas[Math.min(toca + lejos, fichas.length - 1)] ?? fin();
  const fin = (): never => {
    throw new Error('no hay fichas');
  };
  const hay = (texto: string): boolean =>
    mira().texto === texto && mira().clase !== 'texto';
  const pasa = (): Ficha => {
    const ficha = mira();
    toca += 1;
    return ficha;
  };
  const quita = (texto: string): boolean => {
    const esta = hay(texto);
    if (esta) toca += 1;
    return esta;
  };
  const pide = (texto: string): Ficha => {
    const { sitio, texto: hallado } = mira();
    if (!hay(texto))
      throw new Error(
        `línea ${sitio.linea}: esperaba «${texto}» y hay «${hallado}»`,
      );
    return pasa();
  };
  function lista<T>(cierra: string, uno: () => T): T[] {
    const todos: T[] = [];
    while (!hay(cierra)) {
      todos.push(uno());
      if (!quita(',')) break;
    }
    pide(cierra);
    return todos;
  }

  function tipo(): Tipo {
    const { texto } = pasa();
    if (texto !== 'fn') return texto;
    pide('(');
    return { de: lista(')', tipo), a: quita('->') ? tipo() : 'Nada' };
  }
  function variable(): Variable {
    const { texto: nombre } = pasa();
    pide(':');
    return { nombre, tipo: tipo() };
  }
  function funcion(sitio: Sitio): Expresion {
    pide('(');
    const parametros = lista(')', variable);
    const retorno = quita('->') ? tipo() : 'Nada';
    const cuerpo = bloque();
    return { clase: 'funcion', parametros, retorno, cuerpo, sitio };
  }
  function bloque(): Bloque {
    const sentencias: Sentencia[] = [];
    pide('{');
    while (!hay('}')) sentencias.push(sentencia());
    const { linea, columna } = pide('}').sitio;
    return { sentencias, fin: { linea, columna: columna + 1 } };
  }
  function declara(sitio: Sitio): Declara {
    const nombre = pasa().texto;
    if (quita(':')) tipo();
    pide('=');
    const valor = expresion();
    pide(';');
    return { clase: 'declara', nombre, valor, sitio };
  }
  function siguiente(sitio: Sitio): Sentencia {
    const condicion = expresion(0, false);
    const si = bloque();
    let no: Bloque | null = null;
    const otro = mira(1).sitio;
    if (quita('sino')) {
      if (quita('si')) {
        const sentencias = [siguiente(otro)];
        no = { sentencias, fin: otro };
      } else no = bloque();
    }
    return { clase: 'si', condicion, si, no, sitio };
  }

  function sentencia(): Sentencia {
    const { sitio, texto, clase } = mira();
    if (quita('sea') || quita('var')) return declara(sitio);
    if (quita('si')) return siguiente(sitio);
    if (quita('para')) {
      const nombre = pasa().texto;
      pide('en');
      const desde = expresion(0, false);
      pide('..');
      const hasta = expresion(0, false);
      const cuerpo = bloque();
      return { clase: 'para', nombre, desde, hasta, cuerpo, sitio };
    }
    if (quita('devuelve')) {
      const valor = hay(';') ? null : expresion();
      pide(';');
      return { clase: 'devuelve', valor, sitio };
    }
    if (clase === 'nombre' && mira(1).texto === '=') {
      toca += 2;
      const valor = expresion();
      pide(';');
      return { clase: 'asigna', nombre: texto, valor, sitio };
    }
    const suelta = expresion();
    pide(';');
    return { clase: 'expresion', expresion: suelta, sitio };
  }

  // Lee mientras el operador atraiga más que `minimo`. Con `llaves` en
  // falso, una llave abre el bloque de un `si` o de un `para`.
  function expresion(minimo = 0, llaves = true): Expresion {
    let a = primero(llaves);
    for (;;) {
      const { texto: signo, sitio, clase } = mira();
      const fuerza = clase === 'texto' ? undefined : FUERZA[signo];
      if (fuerza === undefined || fuerza <= minimo) return a;
      pasa();
      const b = expresion(fuerza, llaves);
      a = { clase: 'binaria', signo, a, b, sitio };
    }
  }
  function primero(llaves: boolean): Expresion {
    const { sitio } = mira();
    if (quita('no')) {
      const a = expresion(3, llaves);
      return { clase: 'unaria', signo: 'no', a, sitio };
    }
    if (quita('-'))
      return { clase: 'unaria', signo: '-', a: primero(llaves), sitio };
    let a = atomo(llaves);
    for (;;) {
      if (quita('(')) {
        const argumentos = lista(')', () => expresion());
        a = { clase: 'llamada', funcion: a, argumentos, sitio };
      } else if (quita('.'))
        a = { clase: 'campo', de: a, campo: pasa().texto, sitio };
      else if (llaves && quita('con'))
        a = { clase: 'con', de: a, campos: campos(), sitio };
      else return a;
    }
  }
  function campos(): Inicial[] {
    pide('{');
    return lista('}', () => {
      const campo = pasa().texto;
      pide(':');
      return { campo, valor: expresion() };
    });
  }
  function atomo(llaves: boolean): Expresion {
    const { clase, texto, sitio } = pasa();
    const cifras = texto.replaceAll('_', '');
    if (clase === 'entero')
      return { clase: 'literal', valor: BigInt(cifras), sitio };
    if (clase === 'real')
      return { clase: 'literal', valor: Number(cifras), sitio };
    if (clase === 'texto')
      return { clase: 'literal', valor: sinComillas(texto), sitio };
    if (texto === 'cierto' || texto === 'falso')
      return { clase: 'literal', valor: texto === 'cierto', sitio };
    if (texto === 'fn') return funcion(sitio);
    if (texto === '(') {
      const dentro = expresion();
      pide(')');
      return dentro;
    }
    if (llaves && hay('{'))
      return {
        clase: 'estructura',
        nombre: texto,
        campos: campos(),
        sitio,
      };
    return { clase: 'nombre', nombre: texto, sitio };
  }

  const declaraciones: Declaracion[] = [];
  const estructuras = new Map([['Particula', PARTICULA]]);
  while (mira().clase !== 'fin') {
    const { texto: palabra, sitio: principio } = pasa();
    const { sitio, texto: nombre } = mira();
    if (palabra === 'estructura') {
      pasa();
      pide('{');
      estructuras.set(nombre, lista('}', variable));
    } else if (palabra === 'sea') {
      const { valor } = declara(principio);
      declaraciones.push({ clase: 'sea', nombre, valor, sitio });
    } else if (palabra === 'fn' || palabra === 'regla') {
      pasa();
      const valor = funcion(principio);
      declaraciones.push({ clase: palabra, nombre, valor, sitio });
    } else
      throw new Error(`línea ${sitio.linea}: aquí no va «${palabra}»`);
  }
  return { declaraciones, estructuras };
}

const PARTICULA: Variable[] = [
  { nombre: 'id', tipo: 'Ent' },
  { nombre: 'x', tipo: 'Num' },
  { nombre: 'y', tipo: 'Num' },
  { nombre: 'vx', tipo: 'Num' },
  { nombre: 'vy', tipo: 'Num' },
  { nombre: 'edad', tipo: 'Ent' },
];

function sinComillas(texto: string): string {
  const escapes = /\\u\{([0-9a-fA-F]+)\}|\\(.)/gu;
  const sueltos: Record<string, string> = { n: '\n', t: '\t' };
  return texto
    .slice(1, -1)
    .replaceAll(escapes, (_, cifras, letra) =>
      cifras === undefined
        ? (sueltos[letra] ?? letra)
        : String.fromCodePoint(Number.parseInt(cifras, 16)),
    );
}
