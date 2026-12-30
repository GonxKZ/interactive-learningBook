// Lee una gramática escrita como en Yacc.
import { readFileSync } from 'node:fs';

export type Lado = 'left' | 'right' | 'nonassoc';
export type Fuerza = { nivel: number; lado: Lado };
export type Regla = {
  numero: number;
  de: string;
  partes: string[];
  accion: string;
  fuerza: Fuerza | undefined;
};
export type Gramatica = {
  reglas: Regla[];
  fuerzas: Map<string, Fuerza>;
  /** Lo que va detrás del segundo `%%`, tal como está escrito. */
  programa: string;
};

const FICHAS =
  /\/\*[^]*?\*\/|'[^']*'|%[a-z]+|\{(?:[^{}]|\{[^{}]*\})*\}|[\w$]+|[:|;]/g;
const esLado = (t: string): t is Lado =>
  t === 'left' || t === 'right' || t === 'nonassoc';

export function leeGramatica(archivo: string): Gramatica {
  const [antes = '', reglas = '', ...resto] = readFileSync(
    archivo,
    'utf8',
  ).split(/^%%$/m);
  return {
    ...leeReglas(reglas, leeFuerzas(antes)),
    programa: resto.join('%%').trimStart(),
  };
}

/** Cada `%left`, `%right` o `%nonassoc` aprieta más que el de arriba. */
function leeFuerzas(texto: string): Map<string, Fuerza> {
  const fuerzas = new Map<string, Fuerza>();
  texto.split('\n').forEach((linea, nivel) => {
    const [orden = '', ...fichas] = linea.match(FICHAS) ?? [];
    const lado = orden.slice(1);
    if (esLado(lado))
      for (const ficha of fichas) fuerzas.set(ficha, { nivel, lado });
  });
  return fuerzas;
}

function leeReglas(texto: string, fuerzas: Map<string, Fuerza>) {
  const fichas = (texto.match(FICHAS) ?? []).filter(
    (f) => !f.startsWith('/*'),
  );
  const nombres = new Set(fichas.filter((_, i) => fichas[i + 1] === ':'));
  const reglas: Regla[] = [];
  const apunta = (de: string, partes: string[], accion = '') => {
    // La fuerza de una regla es la de su última ficha.
    const ultima = partes.findLast((parte) => !nombres.has(parte));
    const fuerza = fuerzas.get(ultima ?? '');
    reglas.push({ numero: reglas.length, de, partes, accion, fuerza });
  };
  apunta("S'", [fichas[0] ?? '']); // la regla que se añade a todas
  while (fichas.length > 0) {
    const de = fichas.shift() ?? '';
    do {
      fichas.shift(); // «:» la primera vez, y después «|»
      const partes: string[] = [];
      while (/^[\w']/.test(fichas[0] ?? ';'))
        partes.push(fichas.shift() ?? '');
      const prec = fichas[0] === '%prec' ? fichas.splice(0, 2)[1] : null;
      const accion = fichas[0]?.startsWith('{') ? fichas.shift() : '';
      apunta(de, partes, accion);
      const ultima = reglas.at(-1);
      if (ultima && prec) ultima.fuerza = fuerzas.get(prec);
    } while (fichas[0] === '|');
    fichas.shift(); // «;»
  }
  return { reglas, fuerzas };
}
