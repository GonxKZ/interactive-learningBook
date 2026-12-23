/**
 * El árbol de un programa visto como un dibujo: nodos con su rótulo, su padre y sus hijos.
 */
import { hijosDe, type ClaseDeNodo, type FuncionConCuerpo, type Nodo, type Programa } from './ast.ts';
import type { Tramo } from './posicion.ts';

/** Cómo se llama cada clase de nodo cuando se habla de ella. */
export const NOMBRE_DE_NODO: Readonly<Record<ClaseDeNodo, string>> = {
  programa: 'Programa',
  estructura: 'Declaración de estructura',
  'campo-declarado': 'Campo',
  funcion: 'Función',
  regla: 'Regla',
  parametro: 'Parámetro',
  'tipo-con-nombre': 'Tipo',
  'tipo-funcion': 'Tipo de función',
  bloque: 'Bloque',
  ligadura: 'Declaración de variable',
  asignacion: 'Asignación',
  si: 'Condicional',
  para: 'Bucle',
  devuelve: 'Devolución',
  expresion: 'Expresión suelta',
  entero: 'Entero',
  real: 'Real',
  texto: 'Texto',
  bool: 'Booleano',
  identificador: 'Nombre',
  unaria: 'Operación de un operando',
  binaria: 'Operación',
  llamada: 'Llamada',
  campo: 'Lectura de un campo',
  'literal-estructura': 'Estructura nueva',
  con: 'Copia con cambios',
  inicializador: 'Valor de un campo',
  'funcion-anonima': 'Función sin nombre',
};

/** Lo que hay que escribir dentro del nodo para distinguirlo de otro de su clase. */
export function rotuloDe(nodo: Nodo): string {
  switch (nodo.clase) {
    case 'entero':
      return nodo.valor.toString();
    case 'real':
      return escribirReal(nodo.valor);
    case 'texto':
      return escribirTexto(nodo.valor);
    case 'bool':
      return nodo.valor ? 'cierto' : 'falso';
    case 'identificador':
    case 'tipo-con-nombre':
    case 'literal-estructura':
    case 'parametro':
    case 'campo-declarado':
    case 'inicializador':
      return nodo.nombre;
    case 'estructura':
      return `estructura ${nodo.nombre}`;
    case 'funcion':
      return `fn ${nodo.nombre}`;
    case 'regla':
      return `regla ${nodo.nombre}`;
    case 'ligadura':
      return `${nodo.mutable ? 'var' : 'sea'} ${nodo.nombre}`;
    case 'asignacion':
      return `${nodo.nombre} =`;
    case 'para':
      return `para ${nodo.variable}`;
    case 'unaria':
    case 'binaria':
      return nodo.operador;
    case 'campo':
      return `.${nodo.campo}`;
    case 'llamada':
      return '( )';
    case 'bloque':
      return '{ }';
    case 'expresion':
      return ';';
    case 'funcion-anonima':
    case 'tipo-funcion':
      return 'fn';
    case 'si':
    case 'devuelve':
    case 'con':
    case 'programa':
      return nodo.clase;
  }
}

/** Un `Num` escrito como literal de L: con su punto siempre, y con cifras a los dos lados. */
export function escribirReal(valor: number): string {
  if (valor === Infinity) return '1.0e999';
  const [mantisa = '', exponente] = String(valor).split('e');
  const conPunto = mantisa.includes('.') ? mantisa : `${mantisa}.0`;
  return exponente === undefined ? conPunto : `${conPunto}e${exponente}`;
}

/** Un texto escrito como literal de L, con los escapes que hagan falta. */
export function escribirTexto(valor: string): string {
  const interior = valor.replace(/["\\\p{Cc}]/gu, (caracter) => {
    if (caracter === '"' || caracter === '\\') return `\\${caracter}`;
    if (caracter === '\n') return '\\n';
    if (caracter === '\t') return '\\t';
    return `\\u{${(caracter.codePointAt(0) ?? 0).toString(16).toUpperCase()}}`;
  });
  return `"${interior}"`;
}

/** Un nodo sin sus hijos dentro: solo sus números. Es un dato plano, listo para dibujar. */
export interface NodoPlano {
  readonly id: number;
  readonly clase: ClaseDeNodo;
  readonly rotulo: string;
  readonly tramo: Tramo;
  readonly hijos: readonly { readonly papel: string; readonly nodo: number }[];
}

export const aplanar = (nodo: Nodo): NodoPlano => ({
  id: nodo.id,
  clase: nodo.clase,
  rotulo: rotuloDe(nodo),
  tramo: nodo.tramo,
  hijos: hijosDe(nodo).map(({ papel, nodo: { id } }) => ({ papel, nodo: id })),
});

export interface LugarEnElArbol {
  readonly nodo: Nodo;
  readonly padre: number | null;
  /** Qué hace dentro de su padre: «izquierdo», «cuerpo». */
  readonly papel: string;
  readonly profundidad: number;
}

/** Todos los nodos con su sitio, de arriba abajo y de izquierda a derecha, para encontrarlos por su número. */
export function indexarArbol(raiz: Nodo): ReadonlyMap<number, LugarEnElArbol> {
  const lugares = new Map<number, LugarEnElArbol>();
  const pendientes: LugarEnElArbol[] = [{ nodo: raiz, padre: null, papel: 'raíz', profundidad: 0 }];
  for (let lugar = pendientes.pop(); lugar !== undefined; lugar = pendientes.pop()) {
    const { nodo, profundidad } = lugar;
    lugares.set(nodo.id, lugar);
    const hijos = hijosDe(nodo).map((hijo) => ({ ...hijo, padre: nodo.id, profundidad: profundidad + 1 }));
    pendientes.push(...hijos.reverse());
  }
  return lugares;
}

/** Cuántos nodos hay en el camino más largo hacia abajo, contándolo a él. */
export const nivelesDe = (nodo: Nodo): number =>
  1 + Math.max(0, ...hijosDe(nodo).map(({ nodo: hijo }) => nivelesDe(hijo)));

export interface FuncionDelArbol {
  readonly nodo: FuncionConCuerpo;
  readonly niveles: number;
}

/** Todas las funciones de un programa, también las que están dentro de otras, por su número de nodo. */
export function funcionesDe(programa: Programa): ReadonlyMap<number, FuncionDelArbol> {
  const funciones = new Map<number, FuncionDelArbol>();
  for (const { nodo } of indexarArbol(programa).values()) {
    if (nodo.clase === 'funcion' || nodo.clase === 'regla' || nodo.clase === 'funcion-anonima') {
      funciones.set(nodo.id, { nodo, niveles: nivelesDe(nodo) });
    }
  }
  return funciones;
}

/**
 * Un texto igual para dos árboles si y solo si dicen lo mismo, estén escritos con los espacios y los
 * paréntesis que estén. No mira ni los números de nodo ni las posiciones.
 */
export function huellaDeArbol(nodo: Nodo): string {
  const hijos = hijosDe(nodo).map(({ papel, nodo: otro }) => `${papel}:${huellaDeArbol(otro)}`);
  return `${nodo.clase}${JSON.stringify(rotuloDe(nodo))}(${hijos.join(',')})`;
}

export const mismoArbol = (a: Nodo, b: Nodo): boolean => huellaDeArbol(a) === huellaDeArbol(b);
