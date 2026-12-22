/**
 * La gramática de L escrita como datos, y lo que se puede calcular con ella sin leer ningún programa: con
 * qué ficha empieza cada regla, qué puede venir detrás y dónde no basta con mirar una sola ficha.
 */
import type { ClaseDeFicha } from './fichas.ts';

/** Lo que la gramática no divide más. `y` y `o` son nombres que aquí hacen de operador. */
export type Terminal = ClaseDeFicha | 'y' | 'o';

export type Ebnf =
  | { readonly tipo: 'ficha'; readonly clase: Terminal }
  | { readonly tipo: 'regla'; readonly nombre: string }
  | { readonly tipo: 'secuencia'; readonly partes: readonly Ebnf[] }
  | { readonly tipo: 'alternativa'; readonly opciones: readonly Ebnf[] }
  | { readonly tipo: 'opcional'; readonly dentro: Ebnf }
  | { readonly tipo: 'repetida'; readonly dentro: Ebnf };

export type Gramatica = ReadonlyMap<string, Ebnf>;

const f = (clase: Terminal): Ebnf => ({ tipo: 'ficha', clase });
const r = (nombre: string): Ebnf => ({ tipo: 'regla', nombre });
const sec = (...partes: readonly Ebnf[]): Ebnf => ({ tipo: 'secuencia', partes });
const alt = (...opciones: readonly Ebnf[]): Ebnf => ({ tipo: 'alternativa', opciones });
const quiza = (...partes: readonly [Ebnf, ...Ebnf[]]): Ebnf => ({
  tipo: 'opcional',
  dentro: partes.length === 1 ? partes[0] : sec(...partes),
});
const veces = (...partes: readonly [Ebnf, ...Ebnf[]]): Ebnf => ({
  tipo: 'repetida',
  dentro: partes.length === 1 ? partes[0] : sec(...partes),
});

const NOMBRE = f('nombre');
const FLECHA = quiza(f('->'), r('tipo'));
const enLista = (elemento: Ebnf): Ebnf => sec(elemento, veces(f(','), elemento));
const conComaFinal = (elemento: Ebnf): Ebnf => quiza(elemento, veces(f(','), elemento), quiza(f(',')));

const SIN_ESTRUCTURA = '-sin-estructura';

/** Las reglas de las expresiones. Las de `si` y `para` son las mismas sin nada que empiece por una llave. */
function expresiones(marca: '' | typeof SIN_ESTRUCTURA): readonly (readonly [string, Ebnf])[] {
  const de = (nombre: string): Ebnf => r(`${nombre}${marca}`);
  const conLlaves = marca === '';
  const izquierda = (operando: Ebnf, ...operadores: readonly Terminal[]): Ebnf => {
    const operador = operadores.length === 1 ? operadores.map(f) : [alt(...operadores.map(f))];
    return sec(operando, veces(sec(...operador, operando)));
  };
  const inicializadores = r('inicializadores');
  const reglas: readonly (readonly [string, Ebnf])[] = [
    ['expresion', de('disyuncion')],
    ['disyuncion', izquierda(de('conjuncion'), 'o')],
    ['conjuncion', izquierda(de('negacion'), 'y')],
    ['negacion', alt(sec(f('no'), de('negacion')), de('igualdad'))],
    ['igualdad', sec(de('orden'), quiza(alt(f('=='), f('!=')), de('orden')))],
    ['orden', sec(de('suma'), quiza(alt(f('<'), f('<='), f('>'), f('>=')), de('suma')))],
    ['suma', izquierda(de('producto'), '+', '-', '++')],
    ['producto', izquierda(de('unario'), '*', '/', '%')],
    ['unario', alt(sec(f('-'), de('unario')), de('sufijo'))],
    [
      'sufijo',
      sec(
        de('primario'),
        veces(
          alt(
            sec(f('('), quiza(enLista(r('expresion'))), f(')')),
            sec(f('.'), NOMBRE),
            ...(conLlaves ? [sec(f('con'), inicializadores)] : []),
          ),
        ),
      ),
    ],
    [
      'primario',
      alt(
        f('entero'),
        f('real'),
        f('texto'),
        f('cierto'),
        f('falso'),
        NOMBRE,
        ...(conLlaves ? [sec(NOMBRE, inicializadores)] : []),
        sec(f('('), r('expresion'), f(')')),
        sec(f('fn'), r('firma'), r('bloque')),
      ),
    ],
  ];
  return reglas.map(([nombre, cuerpo]) => [`${nombre}${marca}`, cuerpo] as const);
}

const CONDICION = r(`expresion${SIN_ESTRUCTURA}`);
const LIGA = sec(NOMBRE, quiza(f(':'), r('tipo')), f('='), r('expresion'), f(';'));

export const GRAMATICA_DE_L: Gramatica = new Map<string, Ebnf>([
  ['programa', veces(r('declaracion'))],
  ['declaracion', alt(r('estructura'), r('funcion'), r('regla'), r('constante'))],
  ['estructura', sec(f('estructura'), NOMBRE, f('{'), conComaFinal(r('campo')), f('}'))],
  ['campo', sec(NOMBRE, f(':'), r('tipo'))],
  ['funcion', sec(f('fn'), NOMBRE, r('firma'), r('bloque'))],
  ['regla', sec(f('regla'), NOMBRE, r('firma'), r('bloque'))],
  ['firma', sec(f('('), conComaFinal(r('parametro')), f(')'), FLECHA)],
  ['parametro', sec(NOMBRE, f(':'), r('tipo'))],
  ['tipo', alt(NOMBRE, sec(f('fn'), f('('), quiza(enLista(r('tipo'))), f(')'), FLECHA))],
  ['constante', sec(f('sea'), LIGA)],
  ['bloque', sec(f('{'), veces(r('sentencia')), f('}'))],
  [
    'sentencia',
    alt(r('ligadura'), r('asignacion'), r('si'), r('para'), r('devuelve'), sec(r('expresion'), f(';'))),
  ],
  ['ligadura', sec(alt(f('sea'), f('var')), LIGA)],
  ['asignacion', sec(NOMBRE, f('='), r('expresion'), f(';'))],
  ['si', sec(f('si'), CONDICION, r('bloque'), quiza(f('sino'), alt(r('si'), r('bloque'))))],
  ['para', sec(f('para'), NOMBRE, f('en'), CONDICION, f('..'), CONDICION, r('bloque'))],
  ['devuelve', sec(f('devuelve'), quiza(r('expresion')), f(';'))],
  ...expresiones(''),
  ['inicializadores', sec(f('{'), conComaFinal(r('inicializador')), f('}'))],
  ['inicializador', sec(NOMBRE, f(':'), r('expresion'))],
  ...expresiones(SIN_ESTRUCTURA),
]);

// Escribirla

const NOMBRE_DE_TERMINAL: ReadonlyMap<Terminal, string> = new Map<Terminal, string>([
  ['nombre', 'NOMBRE'],
  ['entero', 'ENTERO'],
  ['real', 'REAL'],
  ['texto', 'TEXTO'],
  ['fin', 'FIN'],
]);

/** Cómo se escribe un terminal en la gramática: los que varían, por su clase; los demás, entre comillas. */
export const escribirTerminal = (terminal: Terminal): string =>
  NOMBRE_DE_TERMINAL.get(terminal) ?? `"${terminal}"`;

/** Un trozo de la gramática en la notación de ISO/IEC 14977. */
export function escribirEbnf(ebnf: Ebnf, dentroDeSecuencia = false): string {
  switch (ebnf.tipo) {
    case 'ficha':
      return escribirTerminal(ebnf.clase);
    case 'regla':
      return ebnf.nombre;
    case 'secuencia':
      return ebnf.partes.map((parte) => escribirEbnf(parte, true)).join(' , ');
    case 'alternativa': {
      const opciones = ebnf.opciones.map((opcion) => escribirEbnf(opcion)).join(' | ');
      return dentroDeSecuencia ? `( ${opciones} )` : opciones;
    }
    case 'opcional':
      return `[ ${escribirEbnf(ebnf.dentro)} ]`;
    case 'repetida':
      return `{ ${escribirEbnf(ebnf.dentro)} }`;
  }
}

export const escribirGramatica = (gramatica: Gramatica): string =>
  Array.from(gramatica, ([nombre, cuerpo]) => `${nombre} = ${escribirEbnf(cuerpo)} ;\n`).join('');

// Calcular con ella

export interface ConjuntosDeRegla {
  /** Si puede no ocupar ninguna ficha. */
  readonly anulable: boolean;
  /** Con qué fichas puede empezar. */
  readonly primeros: ReadonlySet<Terminal>;
  /** Qué fichas pueden venir detrás. */
  readonly siguientes: ReadonlySet<Terminal>;
}

interface Calculo {
  readonly anulables: Set<string>;
  readonly primeros: Map<string, Set<Terminal>>;
  readonly siguientes: Map<string, Set<Terminal>>;
}

function anulable(ebnf: Ebnf, anulables: ReadonlySet<string>): boolean {
  switch (ebnf.tipo) {
    case 'ficha':
      return false;
    case 'regla':
      return anulables.has(ebnf.nombre);
    case 'secuencia':
      return ebnf.partes.every((parte) => anulable(parte, anulables));
    case 'alternativa':
      return ebnf.opciones.some((opcion) => anulable(opcion, anulables));
    case 'opcional':
    case 'repetida':
      return true;
  }
}

function primerosDe(ebnf: Ebnf, calculo: Calculo): ReadonlySet<Terminal> {
  switch (ebnf.tipo) {
    case 'ficha':
      return new Set([ebnf.clase]);
    case 'regla':
      return calculo.primeros.get(ebnf.nombre) ?? new Set();
    case 'secuencia': {
      const hasta = ebnf.partes.findIndex((parte) => !anulable(parte, calculo.anulables));
      const cuentan = hasta === -1 ? ebnf.partes : ebnf.partes.slice(0, hasta + 1);
      return new Set(cuentan.flatMap((parte) => Array.from(primerosDe(parte, calculo))));
    }
    case 'alternativa':
      return new Set(ebnf.opciones.flatMap((opcion) => Array.from(primerosDe(opcion, calculo))));
    case 'opcional':
    case 'repetida':
      return primerosDe(ebnf.dentro, calculo);
  }
}

const uniendo = (...conjuntos: readonly ReadonlySet<Terminal>[]): ReadonlySet<Terminal> =>
  new Set(conjuntos.flatMap((conjunto) => Array.from(conjunto)));

/** Recorre una regla de derecha a izquierda llevando lo que puede venir detrás de cada parte. */
function recorrer(
  ebnf: Ebnf,
  detras: ReadonlySet<Terminal>,
  calculo: Calculo,
  visitar: (parte: Ebnf, detras: ReadonlySet<Terminal>) => void,
): void {
  visitar(ebnf, detras);
  switch (ebnf.tipo) {
    case 'ficha':
    case 'regla':
      return;
    case 'alternativa':
      for (const opcion of ebnf.opciones) recorrer(opcion, detras, calculo, visitar);
      return;
    case 'opcional':
      recorrer(ebnf.dentro, detras, calculo, visitar);
      return;
    case 'repetida':
      recorrer(ebnf.dentro, uniendo(detras, primerosDe(ebnf.dentro, calculo)), calculo, visitar);
      return;
    case 'secuencia': {
      let despues = detras;
      for (const parte of ebnf.partes.toReversed()) {
        recorrer(parte, despues, calculo, visitar);
        const primeros = primerosDe(parte, calculo);
        despues = anulable(parte, calculo.anulables) ? uniendo(primeros, despues) : primeros;
      }
    }
  }
}

/** Añade y dice si había algo nuevo. */
function anadirA<T>(conjunto: Set<T>, nuevos: Iterable<T>): boolean {
  const antes = conjunto.size;
  for (const nuevo of nuevos) conjunto.add(nuevo);
  return conjunto.size > antes;
}

const conjunto = (tabla: Map<string, Set<Terminal>>, regla: string): Set<Terminal> => {
  const existente = tabla.get(regla) ?? new Set();
  tabla.set(regla, existente);
  return existente;
};

/** Da vueltas a la gramática hasta que una vuelta entera no añade nada: es un punto fijo. */
function calcular(gramatica: Gramatica): Calculo {
  const calculo: Calculo = { anulables: new Set(), primeros: new Map(), siguientes: new Map() };
  const [inicial] = gramatica.keys();
  if (inicial !== undefined) conjunto(calculo.siguientes, inicial).add('fin');
  for (let cambia = true; cambia;) {
    cambia = false;
    for (const [nombre, cuerpo] of gramatica) {
      const seAnula = anulable(cuerpo, calculo.anulables) ? [nombre] : [];
      const cambios = [
        anadirA(calculo.anulables, seAnula),
        anadirA(conjunto(calculo.primeros, nombre), primerosDe(cuerpo, calculo)),
      ];
      recorrer(cuerpo, conjunto(calculo.siguientes, nombre), calculo, (parte, detras) => {
        if (parte.tipo === 'regla') cambios.push(anadirA(conjunto(calculo.siguientes, parte.nombre), detras));
      });
      cambia ||= cambios.includes(true);
    }
  }
  return calculo;
}

export function conjuntosDe(gramatica: Gramatica): ReadonlyMap<string, ConjuntosDeRegla> {
  const calculo = calcular(gramatica);
  return new Map(
    Array.from(gramatica.keys(), (nombre) => [
      nombre,
      {
        anulable: calculo.anulables.has(nombre),
        primeros: conjunto(calculo.primeros, nombre),
        siguientes: conjunto(calculo.siguientes, nombre),
      },
    ]),
  );
}

/** Un sitio en el que mirar la ficha siguiente no basta para saber por dónde seguir. */
export interface Conflicto {
  readonly regla: string;
  /** Los caminos entre los que hay que elegir, escritos como en la gramática. */
  readonly caminos: readonly [string, string];
  readonly fichas: readonly Terminal[];
}

/** Las fichas que valen para los dos lados. Un `y` escrito en el programa es también un nombre. */
function comunes(a: ReadonlySet<Terminal>, b: ReadonlySet<Terminal>): readonly Terminal[] {
  const esNombre = (terminal: Terminal): boolean => terminal === 'y' || terminal === 'o';
  return Array.from(uniendo(a, b)).filter((terminal) => {
    const enA = a.has(terminal) || (esNombre(terminal) && a.has('nombre'));
    const enB = b.has(terminal) || (esNombre(terminal) && b.has('nombre'));
    return enA && enB;
  });
}

/** Dónde falla un analizador que decide mirando una sola ficha, es decir, un LL(1). */
export function conflictosLL1(gramatica: Gramatica): readonly Conflicto[] {
  const calculo = calcular(gramatica);
  const conflictos: Conflicto[] = [];
  const comparar = (
    regla: string,
    [uno, deUno]: readonly [string, ReadonlySet<Terminal>],
    [otro, deOtro]: readonly [string, ReadonlySet<Terminal>],
  ): void => {
    const fichas = comunes(deUno, deOtro);
    if (fichas.length > 0) conflictos.push({ regla, caminos: [uno, otro], fichas });
  };
  for (const [regla, cuerpo] of gramatica) {
    recorrer(cuerpo, conjunto(calculo.siguientes, regla), calculo, (parte, detras) => {
      if (parte.tipo === 'opcional' || parte.tipo === 'repetida') {
        const entrar = [escribirEbnf(parte), primerosDe(parte.dentro, calculo)] as const;
        comparar(regla, entrar, ['seguir adelante', detras]);
      }
      if (parte.tipo !== 'alternativa') return;
      const opciones = parte.opciones.map((opcion) => {
        const primeros = primerosDe(opcion, calculo);
        const empieza = anulable(opcion, calculo.anulables) ? uniendo(primeros, detras) : primeros;
        return [escribirEbnf(opcion), empieza] as const;
      });
      for (const [lugar, uno] of opciones.entries()) {
        for (const otro of opciones.slice(lugar + 1)) comparar(regla, uno, otro);
      }
    });
  }
  return conflictos;
}
