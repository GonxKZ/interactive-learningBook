import type { Nodo } from './arbol.ts';
import type { Ficha } from './fichas.ts';
import { crea, type Lector } from './lector.ts';
import { bloque, firma } from './sentencias.ts';

// region: tabla
export type Lado = 'izquierda' | 'derecha' | 'ninguno';

/** Los operadores binarios, de los que menos atraen a los que más. */
export const BINARIOS: [fuerza: number, lado: Lado, signos: string[]][] = [
  [10, 'izquierda', ['o']],
  [20, 'izquierda', ['y']],
  [40, 'ninguno', ['==', '!=']],
  [50, 'ninguno', ['<', '<=', '>', '>=']],
  [60, 'izquierda', ['+', '-', '++']],
  [70, 'izquierda', ['*', '/', '%']],
];
/** Los que van delante de su operando. */
export const PREFIJOS = new Map([
  ['no', 30],
  ['-', 80],
]);
// endregion

// region: en-medio
/** Lo que hace una ficha cuando tiene delante una expresión ya leída. */
type EnMedio = {
  fuerza: number;
  sigue: (l: Lector, antes: Nodo, ficha: Ficha, llaves: boolean) => Nodo;
};
export const EN_MEDIO = new Map<string, EnMedio>([
  [
    '(',
    {
      fuerza: 90,
      sigue: (l, antes, ficha) =>
        crea('llamada', ficha, antes, ...l.lista(')', () => expresion(l))),
    },
  ],
  [
    '.',
    { fuerza: 90, sigue: (l, antes) => crea('campo', l.nombre(), antes) },
  ],
  [
    'con',
    {
      fuerza: 90,
      sigue: (l, antes, ficha) =>
        crea('copia', ficha, antes, ...campos(l)),
    },
  ],
]);
for (const [fuerza, lado, signos] of BINARIOS)
  for (const signo of signos)
    EN_MEDIO.set(signo, { fuerza, sigue: binaria(fuerza, lado) });
// endregion

// region: bucle
/** Lee una expresión, hasta una ficha que atraiga menos que `minimo`. */
export function expresion(l: Lector, minimo = 0, llaves = true): Nodo {
  let antes = alPrincipio(l, minimo, llaves);
  for (;;) {
    const toca = EN_MEDIO.get(l.mira().texto);
    if (toca === undefined || toca.fuerza < minimo) return antes;
    if (l.hay('con') && !llaves) return antes;
    antes = toca.sigue(l, antes, l.pasa(), llaves);
  }
}
// endregion

// region: binaria
function binaria(fuerza: number, lado: Lado): EnMedio['sigue'] {
  return (l, antes, signo, llaves) => {
    const minimo = lado === 'derecha' ? fuerza : fuerza + 1;
    const despues = expresion(l, minimo, llaves);
    const { texto } = l.mira();
    if (lado === 'ninguno' && EN_MEDIO.get(texto)?.fuerza === fuerza)
      l.avisa(
        `«${signo.texto}» y «${texto}» no se pueden encadenar. ` +
          'Usa paréntesis',
      );
    return crea('binaria', signo, antes, despues);
  };
}
// endregion

// region: al-principio
/** Lo que hace una ficha cuando empieza ella la expresión. */
function alPrincipio(l: Lector, minimo: number, llaves: boolean): Nodo {
  const { clase, texto } = l.mira();
  const fuerza = PREFIJOS.get(texto);
  if (fuerza !== undefined) {
    if (fuerza < minimo) l.avisa(`«${texto}» necesita paréntesis aquí`);
    return crea('unaria', l.pasa(), expresion(l, fuerza, llaves));
  }
  if (l.quita('(')) {
    const dentro = expresion(l);
    l.pide(')');
    return dentro;
  }
  if (l.hay('fn'))
    return crea('funcion', l.pasa(), ...firma(l), bloque(l));
  if (clase === 'nombre') return nombreOEstructura(l, llaves);
  if (['entero', 'real', 'texto'].includes(clase))
    return crea(clase, l.pasa());
  if (l.hay('cierto') || l.hay('falso')) return crea('bool', l.pasa());
  return l.falta('una expresión');
}
// endregion

// region: estructura
function nombreOEstructura(l: Lector, llaves: boolean): Nodo {
  const nombre = l.pasa();
  const parece = l.mira(1).clase === 'nombre' && l.mira(2).texto === ':';
  if (!l.hay('{') || (!llaves && !parece)) return crea('nombre', nombre);
  if (!llaves)
    l.avisa(
      'aquí la llave abre el bloque. ' +
        `Pon paréntesis, (${nombre.texto} { … })`,
    );
  return crea('estructura', nombre, ...campos(l));
}
// endregion

function campos(l: Lector): Nodo[] {
  l.pide('{');
  const uno = () => {
    const nombre = l.nombre();
    l.pide(':');
    return crea('inicial', nombre, expresion(l));
  };
  return l.lista('}', uno, true);
}
