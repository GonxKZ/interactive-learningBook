// De los estados a la tabla: qué hacer en cada estado con cada ficha.
import {
  construye,
  junta,
  trasElPunto,
  type Automata,
} from './automata.ts';
import type { Gramatica, Regla } from './gramatica.ts';

export const METODOS = ['lr0', 'slr', 'lr1', 'lalr'] as const;
export type Metodo = (typeof METODOS)[number];
export type Accion =
  | { clase: 'desplaza'; a: number }
  | { clase: 'reduce'; regla: Regla }
  | { clase: 'acepta' };
export type Conflicto = {
  estado: number;
  ficha: string;
  entre: Accion[];
  /** Quién lo ha resuelto. */
  por: 'las fuerzas' | 'costumbre';
  queda: Accion | undefined;
};
export type Tabla = {
  automata: Automata;
  acciones: Map<string, Accion>[];
  conflictos: Conflicto[];
};

export function haceTabla(gramatica: Gramatica, metodo: Metodo): Tabla {
  const conMira = construye(
    gramatica,
    metodo === 'lr0' || metodo === 'slr' ? 0 : 1,
  );
  const automata = metodo === 'lalr' ? junta(conMira) : conMira;
  const { conjuntos, estados } = automata;
  const fichas = new Set(
    gramatica.reglas
      .flatMap((r) => r.partes)
      .filter((p) => !conjuntos.nombres.has(p)),
  ).add('$');
  const conflictos: Conflicto[] = [];

  // region: con-que
  /** Con qué fichas se puede reducir una regla que ya está entera. */
  const conQue = (regla: Regla, mira: string): Iterable<string> => {
    if (metodo === 'lr0') return fichas;
    if (metodo === 'slr') return conjuntos.siguientes.get(regla.de) ?? [];
    return [mira];
  };
  // endregion

  const acciones = estados.map(({ elementos, pasos }, estado) => {
    const casillas = new Map<string, Accion[]>();
    const apunta = (ficha: string, accion: Accion) => {
      const ya = casillas.get(ficha) ?? [];
      if (!ya.some((otra) => escribe(otra) === escribe(accion)))
        casillas.set(ficha, [...ya, accion]);
    };
    for (const [simbolo, a] of pasos)
      if (fichas.has(simbolo)) apunta(simbolo, { clase: 'desplaza', a });
    for (const elemento of elementos.values()) {
      const { regla, mira } = elemento;
      if (trasElPunto(elemento) !== undefined) continue;
      if (regla.numero === 0) apunta('$', { clase: 'acepta' });
      else
        for (const ficha of conQue(regla, mira))
          apunta(ficha, { clase: 'reduce', regla });
    }
    const fila = new Map<string, Accion>();
    for (const [ficha, entre] of casillas) {
      const [unica] = entre;
      const queda =
        entre.length === 1 ? unica : elige(entre, ficha, estado);
      if (queda) fila.set(ficha, queda);
    }
    return fila;
  });

  // region: elige
  /** Lo que hace Yacc cuando en una casilla caben dos cosas. */
  function elige(entre: Accion[], ficha: string, estado: number) {
    const desplaza = entre.find((a) => a.clase === 'desplaza');
    const [reduce, otra] = entre
      .filter((a) => a.clase === 'reduce')
      .sort((a, b) => a.regla.numero - b.regla.numero);
    let queda = desplaza ?? reduce ?? entre[0]; // sin más datos
    let por: Conflicto['por'] = 'costumbre';
    const deLaRegla = reduce?.regla.fuerza;
    const deLaFicha = gramatica.fuerzas.get(ficha);
    if (desplaza && !otra && deLaRegla && deLaFicha) {
      por = 'las fuerzas';
      const mas = deLaRegla.nivel - deLaFicha.nivel;
      if (mas > 0 || (mas === 0 && deLaFicha.lado === 'left'))
        queda = reduce;
      if (mas === 0 && deLaFicha.lado === 'nonassoc') queda = undefined;
    }
    conflictos.push({ estado, ficha: pelada(ficha), entre, por, queda });
    return queda;
  }
  // endregion
  return { automata, acciones, conflictos };
}

/** `'+'` se lee mejor como `+`. */
export const pelada = (texto: string) => texto.replaceAll("'", '');
export const escribeRegla = ({ de, partes }: Regla) =>
  `${de} → ${pelada(partes.join(' ')) || '(nada)'}`;
export function escribe(accion: Accion | undefined): string {
  if (accion?.clase === 'desplaza') return `d${accion.a}`;
  if (accion?.clase === 'reduce') return `r${accion.regla.numero}`;
  return accion?.clase ?? 'error';
}
