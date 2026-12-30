/**
 * Un programa en todas sus etapas a la vez, con cada línea unida al trozo del que sale. Es lo que enseña el
 * taller: se toca un trozo del programa y se enciende lo que ha dado en cada hoja.
 */
import type { ProgramaComprobado } from '../analisis.ts';
import { indexarArbol, rotuloDe, type LugarEnElArbol } from '../arbol.ts';
import type { ClaseDeNodo } from '../ast.ts';
import {
  desensamblar,
  glosar as glosarOperando,
  type ClaseDeOperando,
  type FuncionCompilada,
  type InstruccionLeida,
} from '../bytecode.ts';
import { compilar } from '../compilador.ts';
import { emitirIr } from '../emisor-llvm.ts';
import type { Ficha } from '../fichas.ts';
import {
  bajar,
  enSsa,
  escribirFinal,
  escribirInstruccion,
  generarX86,
  glosar as glosarIr,
  glosarX86,
  optimizar,
  type NombreDePase,
} from '../intermedio/index.ts';
import { contiene, type Tramo } from '../posicion.ts';
import { buscar, en } from '../tablas.ts';
import { escribirTipoDeL } from '../tipos.ts';
import { emitirWasm } from '../wasm/emisor-wasm.ts';
import { glosarWasm } from '../wasm/glosas-wasm.ts';
import { glosarPila } from './glosas-de-pila.ts';
import type { NombreDeHoja } from './nombres-de-hojas.ts';

/** Una línea de lo que deja una etapa. */
export interface Renglon {
  /** Único en su hoja. */
  readonly id: string;
  /** El trozo del programa del que sale. */
  readonly nodo: number;
  readonly texto: string;
  /** Lo que va al margen: el tipo, el lugar que ocupa, sus bytes. */
  readonly margen: string;
  readonly glosa: string;
}
/** Una función, o lo que haya entre dos títulos. */
export interface Trozo {
  readonly titulo: string;
  readonly nodo: number;
  readonly renglones: readonly Renglon[];
}
export type Hoja = readonly Trozo[];

export interface ProgramaEnHojas {
  readonly texto: string;
  readonly comprobado: ProgramaComprobado;
  readonly fichas: readonly Ficha[];
  readonly arbol: ReadonlyMap<number, LugarEnElArbol>;
  /** Se calcula la primera vez que se pide. */
  readonly hoja: (cual: NombreDeHoja) => Hoja;
}

// Dónde está cada cosa

/** El trozo más pequeño del programa que abarca entero ese tramo. */
export function nodoEn({ arbol }: Pick<ProgramaEnHojas, 'arbol'>, tramo: Tramo): number {
  let mejor = -1;
  let profundidad = -1;
  for (const [id, lugar] of arbol) {
    // El programa entero vale siempre: lo que se escribe antes de la primera declaración no está dentro de ninguna.
    const estaDentro = lugar.profundidad === 0 || contiene(lugar.nodo.tramo, tramo);
    if (lugar.profundidad <= profundidad || !estaDentro) continue;
    mejor = id;
    ({ profundidad } = lugar);
  }
  return mejor;
}

/** El propio nodo y los que lo contienen, de dentro afuera. */
export function* haciaFuera(
  arbol: ReadonlyMap<number, LugarEnElArbol>,
  nodo: number,
): Generator<LugarEnElArbol> {
  for (let lugar = arbol.get(nodo); lugar !== undefined; lugar = arbol.get(lugar.padre ?? -1)) yield lugar;
}

// Cada hoja

const CLASE_DE_FICHA: Readonly<Partial<Record<Ficha['clase'], string>>> = {
  nombre: 'Un nombre.',
  entero: 'Un número entero.',
  real: 'Un número con decimales.',
  texto: 'Un texto entre comillas.',
};
const PALABRA_DE_L = 'Una palabra de L. Nada del programa se puede llamar así.';
const ESCRITO = 'Un valor escrito tal cual.';
const TITULOS_DE_NODO: Readonly<Record<ClaseDeNodo, string>> = {
  programa: 'El programa entero.',
  estructura: 'Da nombre a una estructura y dice qué campos tiene.',
  'campo-declarado': 'Un campo, con lo que se puede guardar en él.',
  funcion: 'Una función.',
  regla: 'Una regla que mueve cada partícula.',
  parametro: 'Un parámetro: lo que recibe la función.',
  bloque: 'Lo que hay entre dos llaves.',
  ligadura: 'Estrena una variable.',
  asignacion: 'Cambia lo que vale una variable.',
  expresion: 'Hace algo y no guarda lo que da.',
  si: 'Elige entre dos caminos.',
  para: 'Repite lo que hay entre sus llaves.',
  devuelve: 'Acaba la función con ese valor.',
  identificador: 'Un nombre. Da lo que valga en ese momento.',
  unaria: 'Una cuenta con un solo valor.',
  binaria: 'Una cuenta con dos valores.',
  llamada: 'Llama a una función.',
  campo: 'Lee una parte de una estructura.',
  con: 'Una copia con algo cambiado.',
  inicializador: 'Lo que se guarda en un campo.',
  'literal-estructura': 'Una estructura con un valor en cada campo.',
  'funcion-anonima': 'Una función sin nombre.',
  'tipo-con-nombre': 'Un tipo.',
  'tipo-funcion': 'El tipo de una función.',
  entero: ESCRITO,
  real: ESCRITO,
  texto: ESCRITO,
  bool: ESCRITO,
};

/** El nodo de cada ficha. Es el que daría `nodoEn`, sin recorrer el árbol entero para cada una. */
function nodosDeFichas({ fichas, arbol }: Pick<ProgramaEnHojas, 'fichas' | 'arbol'>): readonly number[] {
  const nodos = fichas.map(() => -1);
  let primera = 0;
  // El árbol va de fuera adentro y de izquierda a derecha: el último que pasa por una ficha es el más pequeño.
  for (const [id, { nodo }] of arbol) {
    const { inicio, fin } = nodo.tramo;
    const empieza = (lugar: number): number => fichas[lugar]?.tramo.inicio.indice ?? Infinity;
    while (empieza(primera) < inicio.indice) primera += 1;
    for (let lugar = primera; empieza(lugar) < fin.indice; lugar += 1) nodos[lugar] = id;
  }
  return nodos;
}

function hojaDeFichas(programa: Pick<ProgramaEnHojas, 'fichas' | 'arbol'>): Hoja {
  const nodos = nodosDeFichas(programa);
  const renglones = programa.fichas
    .filter(({ clase }) => clase !== 'fin')
    .map((ficha, lugar) => ({
      id: `ficha-${lugar}`,
      nodo: nodos[lugar] ?? -1,
      texto: ficha.lexema,
      margen: `${ficha.tramo.inicio.linea}:${ficha.tramo.inicio.columna}`,
      glosa: CLASE_DE_FICHA[ficha.clase] ?? (/^\p{L}/u.test(ficha.lexema) ? PALABRA_DE_L : 'Un signo de L.'),
    }));
  return [{ titulo: 'Las fichas', nodo: 0, renglones }];
}

function hojaDelArbol({ arbol, comprobado }: Pick<ProgramaEnHojas, 'arbol' | 'comprobado'>): Hoja {
  const renglones = Array.from(arbol, ([id, { nodo, profundidad }]) => {
    const tipo = comprobado.tipos.tipos.get(id);
    return {
      id: `nodo-${id}`,
      nodo: id,
      texto: `${'  '.repeat(profundidad)}${rotuloDe(nodo)}`,
      margen: tipo === undefined ? '' : escribirTipoDeL(tipo),
      glosa: TITULOS_DE_NODO[nodo.clase],
    };
  });
  return [{ titulo: 'El árbol', nodo: comprobado.programa.id, renglones }];
}

function hojaDePila({ comprobado, arbol }: Pick<ProgramaEnHojas, 'comprobado' | 'arbol'>): Hoja {
  const modulo = compilar(comprobado);
  return Array.from(modulo.funciones.values(), (funcion) => ({
    titulo: funcion.nombre === '' ? 'fn' : funcion.nombre,
    nodo: funcion.numero,
    renglones: desensamblar(modulo, funcion).map((leida) => {
      const { donde, nombre, operandos } = leida;
      const { nodo } = buscar(funcion.origenes, donde);
      const dice = operandos.map(
        (operando) =>
          glosarOperando(modulo, funcion, leida, operando) ??
          nombreDeRanura(funcion, operando, donde) ??
          nombreEscrito(arbol, nodo, operando.clase) ??
          String(operando.valor),
      );
      return {
        id: `pila-${funcion.numero}-${donde}`,
        nodo,
        texto: [nombre, ...dice].join(' '),
        margen: String(donde),
        glosa: glosarPila(nombre, dice),
      };
    }),
  }));
}

/** El nombre de la variable que ocupa una ranura cuando la función va por ese byte. */
const nombreDeRanura = (
  { variables }: FuncionCompilada,
  { clase, valor }: InstruccionLeida['operandos'][number],
  donde: number,
): string | null =>
  clase === 'ranura'
    ? (variables.find(({ ranura, desde, hasta }) => ranura === valor && desde <= donde && donde < hasta)
        ?.nombre ?? null)
    : null;

/** Cómo se llama en el programa la variable o el campo del que habla una instrucción. */
function nombreEscrito(
  arbol: ReadonlyMap<number, LugarEnElArbol>,
  id: number,
  clase: ClaseDeOperando,
): string | null {
  if (clase !== 'campo' && clase !== 'global' && clase !== 'captura') return null;
  for (const { nodo } of haciaFuera(arbol, id)) {
    if (clase === 'campo' && nodo.clase === 'campo') return nodo.campo;
    if (clase === 'campo' && nodo.clase === 'inicializador') return nodo.nombre;
    if (clase !== 'campo' && (nodo.clase === 'identificador' || nodo.clase === 'asignacion'))
      return nodo.nombre;
  }
  return null;
}

function hojasDeMaquina(
  { comprobado, arbol }: Pick<ProgramaEnHojas, 'comprobado' | 'arbol'>,
  pases: readonly NombreDePase[],
): Readonly<Record<'intermedio' | 'procesador', () => Hoja>> {
  const programa = optimizar(enSsa(bajar(comprobado)), pases);
  const nombreDe = (nodo: number): string => {
    const lugar = buscar(arbol, nodo);
    return 'nombre' in lugar.nodo && lugar.nodo.nombre !== '' ? lugar.nodo.nombre : 'fn';
  };
  return {
    intermedio: () =>
      Array.from(programa.funciones.values(), (funcion) => ({
        titulo: nombreDe(funcion.nodo),
        nodo: funcion.nodo,
        renglones: funcion.bloques.flatMap(({ id, nombre, instrucciones, final }) => [
          ...instrucciones.map((instruccion) => ({
            id: `intermedio-${funcion.nodo}-${instruccion.id}`,
            nodo: instruccion.nodo,
            texto: escribirInstruccion(funcion, instruccion),
            margen: nombre,
            glosa: glosarIr(funcion, instruccion, nombreDe),
          })),
          {
            id: `intermedio-${funcion.nodo}-final-${id}`,
            nodo: final.nodo,
            texto: escribirFinal(funcion, final),
            margen: nombre,
            glosa: FINALES[final.clase],
          },
        ]),
      })),
    procesador: () =>
      generarX86(comprobado, programa).funciones.map(({ nodo, bloques }) => ({
        titulo: nombreDe(nodo),
        nodo,
        renglones: bloques.flatMap(({ etiqueta, instrucciones }, bloque) => {
          const glosas = glosarX86(instrucciones.map(({ texto }) => texto));
          return instrucciones.map(({ texto, nodo: suyo }, lugar) => ({
            id: `procesador-${nodo}-${bloque}-${lugar}`,
            nodo: suyo,
            texto,
            margen: etiqueta,
            glosa: en(glosas, lugar),
          }));
        }),
      })),
  };
}
const FINALES = {
  salta: 'Sigue siempre por ese bloque.',
  si: 'Sigue por el primer bloque si es `cierto`, y por el segundo si no.',
  devuelve: 'Acaba la función.',
} as const;

function hojaDeNavegador({ comprobado }: Pick<ProgramaEnHojas, 'comprobado'>): Hoja {
  return emitirWasm(comprobado).funciones.flatMap(({ nombre, nodo, instrucciones }) => {
    if (nodo === null) return [];
    const glosas = glosarWasm(instrucciones);
    const renglones = instrucciones.map(({ texto, bytes, nodo: suyo, sangria }, lugar) => ({
      id: `navegador-${nodo}-${lugar}`,
      nodo: suyo,
      // El `end` que cierra la función está un nivel más afuera que lo de dentro.
      texto: `${'  '.repeat(Math.max(0, sangria - 1))}${texto}`,
      margen: bytes.map((byte) => byte.toString(16).padStart(2, '0')).join(' '),
      glosa: en(glosas, lugar),
    }));
    return [{ titulo: nombre, nodo, renglones }];
  });
}

/** Lo que escribe el emisor, tal como se lo daría a LLVM. Aquí no lo optimiza nadie. */
const hojaDeLlvm = ({ comprobado }: Pick<ProgramaEnHojas, 'comprobado'>): Hoja =>
  emitirIr(comprobado).funciones.map(({ nombre, nodo, bloques }, funcion) => ({
    titulo: nombre,
    nodo,
    renglones: bloques.flatMap(({ etiqueta, instrucciones }, bloque) =>
      instrucciones.map(({ texto, nodo: suyo, glosa }, lugar) => ({
        id: `llvm-${funcion}-${bloque}-${lugar}`,
        nodo: suyo,
        texto,
        margen: etiqueta ?? '',
        glosa,
      })),
    ),
  }));

/** Los pases que quitan lo que solo añade ruido. El programa sigue reconociéndose línea a línea. */
export const PASES_DEL_TALLER: readonly NombreDePase[] = ['copias', 'muertas'];

export function ponerEnHojas(
  texto: string,
  comprobado: ProgramaComprobado,
  fichas: readonly Ficha[],
  pases: readonly NombreDePase[] = PASES_DEL_TALLER,
): ProgramaEnHojas {
  const arbol = indexarArbol(comprobado.programa);
  const base = { texto, comprobado, fichas, arbol };
  const hechas = new Map<NombreDeHoja, Hoja>();
  let maquina: ReturnType<typeof hojasDeMaquina> | null = null;
  const hacer = (cual: NombreDeHoja): Hoja => {
    switch (cual) {
      case 'fichas':
        return hojaDeFichas(base);
      case 'arbol':
        return hojaDelArbol(base);
      case 'pila':
        return hojaDePila(base);
      case 'llvm':
        return hojaDeLlvm(base);
      case 'navegador':
        return hojaDeNavegador(base);
      case 'intermedio':
      case 'procesador':
        maquina ??= hojasDeMaquina(base, pases);
        return maquina[cual]();
    }
  };
  return {
    ...base,
    hoja: (cual) => {
      const conocida = hechas.get(cual) ?? hacer(cual);
      hechas.set(cual, conocida);
      return conocida;
    },
  };
}

// Lo que sale de un trozo

export interface Extracto {
  /** Lo que ha dado ese trozo, en el orden en que está en la hoja. */
  readonly renglones: readonly Renglon[];
  /** Si el trozo no ha dado nada propio, el que lo contiene y sí. Las líneas son suyas. */
  readonly dentroDe: number | null;
}

/** Lo que ha dado un trozo del programa en una etapa. */
export function extraer(programa: ProgramaEnHojas, cual: NombreDeHoja, nodo: number): Extracto {
  const { arbol } = programa;
  const todos = programa.hoja(cual).flatMap(({ renglones }) => renglones);
  for (const { nodo: candidato } of haciaFuera(arbol, nodo)) {
    const suyos = todos.filter(({ nodo: de }) =>
      Array.from(haciaFuera(arbol, de)).some((lugar) => lugar.nodo.id === candidato.id),
    );
    if (suyos.length > 0) return { renglones: suyos, dentroDe: candidato.id === nodo ? null : candidato.id };
  }
  return { renglones: [], dentroDe: null };
}
