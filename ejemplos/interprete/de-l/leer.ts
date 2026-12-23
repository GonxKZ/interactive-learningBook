// Del texto al árbol, como en «Leer cualquier gramática» y «Del texto al
// árbol», con lo justo para programas que ya están bien escritos. No
// comprueba nombres ni tipos.
import type { Declaracion, Expresion, Funcion } from './arbol.ts';
import type {
  Declara,
  Inicial,
  Orden,
  Sentencia,
  Sitio,
} from './arbol.ts';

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

export function leer(fuente: string): Declaracion[] {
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

  function saltaTipo(): void {
    if (pasa().texto !== 'fn') return;
    pide('(');
    lista(')', saltaTipo);
    if (quita('->')) saltaTipo();
  }
  function funcion(): Funcion {
    pide('(');
    const parametros = lista(')', () => {
      const { texto } = pasa();
      pide(':');
      saltaTipo();
      return texto;
    });
    if (quita('->')) saltaTipo();
    return { clase: 'funcion', parametros, cuerpo: bloque() };
  }
  function bloque(): Sentencia[] {
    const sentencias: Sentencia[] = [];
    pide('{');
    while (!hay('}')) sentencias.push(sentencia());
    pide('}');
    return sentencias;
  }
  function declara(): Declara {
    const nombre = pasa().texto;
    if (quita(':')) saltaTipo();
    pide('=');
    const valor = expresion();
    pide(';');
    return { clase: 'declara', nombre, valor };
  }
  function siguiente(): Orden {
    const condicion = expresion(0, false);
    const si = bloque();
    if (!quita('sino')) return { clase: 'si', condicion, si, no: [] };
    const no = quita('si') ? [siguiente()] : bloque();
    return { clase: 'si', condicion, si, no };
  }

  function sentencia(): Sentencia {
    const { sitio, texto, clase } = mira();
    if (quita('sea') || quita('var')) return declara();
    if (quita('si')) return siguiente();
    if (quita('para')) {
      const nombre = pasa().texto;
      pide('en');
      const desde = expresion(0, false);
      pide('..');
      const hasta = expresion(0, false);
      return {
        clase: 'para',
        nombre,
        desde,
        hasta,
        cuerpo: bloque(),
        sitio,
      };
    }
    if (quita('devuelve')) {
      const valor = hay(';') ? null : expresion();
      pide(';');
      return { clase: 'devuelve', valor };
    }
    if (clase === 'nombre' && mira(1).texto === '=') {
      toca += 2;
      const valor = expresion();
      pide(';');
      return { clase: 'asigna', nombre: texto, valor };
    }
    const suelta = expresion();
    pide(';');
    return { clase: 'expresion', expresion: suelta };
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
    if (quita('no'))
      return {
        clase: 'unaria',
        signo: 'no',
        a: expresion(3, llaves),
        sitio,
      };
    if (quita('-'))
      return { clase: 'unaria', signo: '-', a: primero(llaves), sitio };
    let a = atomo(llaves);
    for (;;) {
      if (quita('('))
        a = {
          clase: 'llamada',
          funcion: a,
          argumentos: lista(')', () => expresion()),
          sitio,
        };
      else if (quita('.'))
        a = { clase: 'campo', de: a, campo: pasa().texto };
      else if (llaves && quita('con'))
        a = { clase: 'con', de: a, campos: campos() };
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
    const { clase, texto } = pasa();
    const cifras = texto.replaceAll('_', '');
    if (clase === 'entero')
      return { clase: 'literal', valor: BigInt(cifras) };
    if (clase === 'real')
      return { clase: 'literal', valor: Number(cifras) };
    if (clase === 'texto')
      return { clase: 'literal', valor: sinComillas(texto) };
    if (texto === 'cierto') return { clase: 'literal', valor: true };
    if (texto === 'falso') return { clase: 'literal', valor: false };
    if (texto === 'fn') return funcion();
    if (texto === '(') {
      const dentro = expresion();
      pide(')');
      return dentro;
    }
    if (llaves && hay('{'))
      return { clase: 'estructura', campos: campos() };
    return { clase: 'nombre', nombre: texto };
  }

  const programa: Declaracion[] = [];
  while (mira().clase !== 'fin') {
    const { texto: palabra } = pasa();
    const { sitio, texto: nombre } = mira();
    if (palabra === 'estructura') {
      while (!quita('}')) pasa();
    } else if (palabra === 'sea') {
      programa.push({
        clase: 'sea',
        nombre,
        valor: declara().valor,
        sitio,
      });
    } else if (palabra === 'fn' || palabra === 'regla') {
      pasa();
      programa.push({ clase: palabra, nombre, valor: funcion(), sitio });
    } else
      throw new Error(`línea ${sitio.linea}: aquí no va «${palabra}»`);
  }
  return programa;
}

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
