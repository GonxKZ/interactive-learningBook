// Lee una gramática escrita en la notación de ISO/IEC 14977.
// region: gramatica
export type Parte =
  | { clase: 'ficha'; texto: string } // "si": esa ficha y ninguna otra
  | { clase: 'nombre'; nombre: string } // otra regla, o una clase
  | { clase: 'seguidas'; a: Parte; b: Parte }
  | { clase: 'una-de'; partes: Parte[] }
  | { clase: 'opcional'; dentro: Parte }
  | { clase: 'repetida'; dentro: Parte };
export type Gramatica = Map<string, Parte>;
// endregion

const PIEZA = /\s+|\(\*.*?\*\)|("[^"]*"|'[^']*'|[\p{L}\d-]+|.)/gsu;
const CIERRAN = new Map([
  ['(', ')'],
  ['[', ']'],
  ['{', '}'],
]);

// region: lee
export function leerEbnf(texto: string): Gramatica {
  const piezas = [...texto.matchAll(PIEZA)].flatMap(([, p]) => p ?? []);
  let i = 0;
  const toma = (esperada?: string): string => {
    const pieza = piezas[i] ?? 'el final';
    if (esperada !== undefined && pieza !== esperada)
      throw new Error(`se esperaba ${esperada} y hay ${pieza}`);
    i += 1;
    return pieza;
  };

  const alternativas = (): Parte => {
    const a = secuencia();
    if (piezas[i] !== '|') return a;
    const partes = [a];
    while (piezas[i] === '|') {
      toma();
      partes.push(secuencia());
    }
    return { clase: 'una-de', partes };
  };
  const secuencia = (): Parte => {
    const a = parte();
    if (piezas[i] !== ',') return a;
    toma();
    return { clase: 'seguidas', a, b: secuencia() };
  };
  const parte = (): Parte => {
    const pieza = toma();
    const cierre = CIERRAN.get(pieza);
    if (cierre === undefined)
      return /^["']/.test(pieza)
        ? { clase: 'ficha', texto: pieza.slice(1, -1) }
        : { clase: 'nombre', nombre: pieza };
    const dentro = alternativas();
    toma(cierre);
    if (pieza === '(') return dentro;
    return { clase: pieza === '[' ? 'opcional' : 'repetida', dentro };
  };

  const gramatica: Gramatica = new Map();
  while (i < piezas.length) {
    const nombre = toma();
    toma('=');
    gramatica.set(nombre, alternativas());
    toma(';');
  }
  return gramatica;
}
// endregion
