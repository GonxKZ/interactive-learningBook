// Lee una gramática escrita con la notación de Ford, 'así' <- [a-z] / !.
export type Parte =
  | { clase: 'letras'; forma: RegExp } // 'si', [0-9] o . (cualquiera)
  | { clase: 'nombre'; nombre: string }
  | { clase: 'seguidas'; partes: Parte[] }
  | { clase: 'primera'; partes: Parte[] } // e1 / e2, en ese orden
  | { clase: 'repetida'; dentro: Parte; minimo: number; maximo: number }
  | { clase: 'mira'; dentro: Parte; quiere: boolean }; // &e y !e

const PIEZA = /\s+|#.*|('[^']+'|\[[^\]]+\]|<-|\w+|\S)/g;
const VECES = new Map<string, [number, number]>([
  ['?', [0, 1]],
  ['*', [0, Infinity]],
  ['+', [1, Infinity]],
]);

export function leerPeg(texto: string): Map<string, Parte> {
  const piezas = [...texto.matchAll(PIEZA)].flatMap(([, p]) => p ?? []);
  let i = 0;
  const quita = (pieza: string): boolean => {
    const esta = piezas[i] === pieza;
    if (esta) i += 1;
    return esta;
  };

  const primera = (): Parte => {
    const partes = [seguidas()];
    while (quita('/')) partes.push(seguidas());
    return partes.length === 1 && partes[0]
      ? partes[0]
      : { clase: 'primera', partes };
  };
  const acaba = () =>
    [undefined, '/', ')'].includes(piezas[i]) || piezas[i + 1] === '<-';
  const seguidas = (): Parte => {
    const partes: Parte[] = [];
    while (!acaba()) partes.push(prefijo());
    return partes.length === 1 && partes[0]
      ? partes[0]
      : { clase: 'seguidas', partes };
  };
  const prefijo = (): Parte => {
    if (quita('&'))
      return { clase: 'mira', dentro: sufijo(), quiere: true };
    if (quita('!'))
      return { clase: 'mira', dentro: sufijo(), quiere: false };
    return sufijo();
  };
  const sufijo = (): Parte => {
    const dentro = atomo();
    const veces = VECES.get(piezas[i] ?? '');
    if (veces === undefined) return dentro;
    i += 1;
    const [minimo, maximo] = veces;
    return { clase: 'repetida', dentro, minimo, maximo };
  };
  const atomo = (): Parte => {
    if (quita('(')) {
      const dentro = primera();
      if (!quita(')')) throw new Error('falta un )');
      return dentro;
    }
    const pieza = piezas[i] ?? '';
    i += 1;
    if (pieza === '.') return { clase: 'letras', forma: /./suy };
    if (pieza.startsWith('['))
      return { clase: 'letras', forma: new RegExp(pieza, 'uy') };
    if (pieza.startsWith("'"))
      return {
        clase: 'letras',
        forma: new RegExp(RegExp.escape(pieza.slice(1, -1)), 'uy'),
      };
    return { clase: 'nombre', nombre: pieza };
  };

  const reglas = new Map<string, Parte>();
  while (i < piezas.length) {
    const nombre = piezas[i] ?? '';
    i += 1;
    if (!quita('<-')) throw new Error(`falta <- detrás de ${nombre}`);
    reglas.set(nombre, primera());
  }
  return reglas;
}
