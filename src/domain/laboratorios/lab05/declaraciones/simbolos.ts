/**
 * Qué hace cada símbolo en el sitio en el que está. El mismo `*` hace un puntero en una declaración y
 * multiplica en una cuenta, y el mismo `(` agrupa, abre unos parámetros o llama a una función. Hasta que el
 * analizador llega a él no se sabe, y por eso lo que se cuenta de un símbolo cambia al leerlo.
 */
import type { Declarador, DeclaradorArray, Especificador, Expresion, IdNodo, Nodo } from '../comun/arbol.ts';
import type { Simbolo } from '../comun/lexico.ts';
import type { Estudio } from './estudio.ts';
import { codigo } from './modelo.ts';

/** Lo que puede ser cada signo antes de leerlo. */
const SIN_SABER: Readonly<Record<string, string>> = {
  '*': 'puede hacer un puntero, multiplicar o ir a donde apunta otro',
  '&': 'puede hacer una referencia, tomar una dirección o comparar los bits de dos números',
  '&&': 'puede hacer una referencia a rvalue o preguntar si dos cosas son ciertas',
  '(': 'puede agrupar, abrir unos parámetros o llamar a una función',
  ')': 'depende de lo que haya abierto el suyo',
  '[': 'puede dar el tamaño de un array o elegir uno de sus elementos',
  ']': 'depende de lo que haya abierto el suyo',
  ',': 'puede separar parámetros, nombres o valores',
  '<': 'puede abrir los argumentos de una plantilla o comparar dos números',
  '>': 'puede cerrar los argumentos de una plantilla o comparar dos números',
  '=': 'puede dar un valor inicial, un valor por omisión o cambiar una variable',
  '{': 'puede abrir una clase, una lista de valores o el cuerpo de una función',
  '}': 'depende de lo que haya abierto la suya',
  ':': 'puede abrir los bits de un campo, una herencia o el final de una etiqueta',
};

const CLASES: Readonly<Record<Simbolo['clase'], string>> = {
  identificador: 'Un nombre que ha elegido quien escribe el programa',
  palabra: 'Una palabra reservada del lenguaje',
  numero: 'Un número',
  cadena: 'Un texto entre comillas',
  caracter: 'Un carácter entre comillas simples',
  signo: 'Un signo',
  fin: 'El final del texto',
};

/** Lo que se sabe de un símbolo por sí solo, sin mirar dónde está. */
export function antesDeLeer({ clase, texto }: Simbolo): string {
  const puede = clase === 'signo' ? SIN_SABER[texto] : undefined;
  return puede === undefined ? `${CLASES[clase]}.` : `Todavía no se sabe qué hace: ${puede}.`;
}

const DE_CALIFICADOR: Readonly<Record<string, string>> = {
  const: 'no deja cambiarlo',
  volatile: 'obliga a leerlo y escribirlo cada vez, sin ahorrar ninguna',
  restrict: 'promete que a ese objeto solo se llega por aquí',
  _Atomic: 'hace que varios hilos lo puedan usar a la vez sin estropearlo',
};

const DE_DOS: Readonly<Record<string, string>> = {
  '*': 'multiplica',
  '/': 'divide',
  '%': 'da el resto de dividir',
  '+': 'suma',
  '-': 'resta',
  '&': 'deja a 1 los bits que están a 1 en los dos',
  '|': 'pone a 1 los bits que están a 1 en alguno de los dos',
  '^': 'pone a 1 los bits en los que son distintos',
  '&&': 'pregunta si los dos son ciertos',
  '||': 'pregunta si alguno es cierto',
  '<<': 'corre los bits hacia la izquierda',
  '>>': 'corre los bits hacia la derecha',
  '=': 'cambia el valor de lo que tiene a la izquierda',
  ',': 'calcula lo de su izquierda, lo tira y se queda con lo de su derecha',
  '.*': 'coge del objeto de su izquierda el miembro que dice el puntero de su derecha',
  '->*': 'va al objeto al que apunta lo de su izquierda y coge el miembro que dice el puntero de su derecha',
  '==': 'pregunta si los dos son iguales',
  '!=': 'pregunta si los dos son distintos',
  '<': 'pregunta si lo de su izquierda es menor',
  '>': 'pregunta si lo de su izquierda es mayor',
  '<=': 'pregunta si lo de su izquierda es menor o igual',
  '>=': 'pregunta si lo de su izquierda es mayor o igual',
  '<=>': 'compara los dos y dice cuál va delante',
};

/** `+=` hace lo que `+` y lo guarda. */
function entreDos(texto: string): string | null {
  const directo = DE_DOS[texto];
  if (directo !== undefined) return directo;
  const cuenta = texto.endsWith('=') ? DE_DOS[texto.slice(0, -1)] : undefined;
  return cuenta === undefined ? null : `${cuenta} y guarda el resultado en lo que tiene a la izquierda`;
}

const DE_UNO: Readonly<Record<string, string>> = {
  '*': 'va al objeto al que apunta lo que tiene detrás',
  '&': 'toma la dirección de lo que tiene detrás',
  '!': 'cambia cierto por falso',
  '~': 'da la vuelta a los bits',
  '-': 'cambia el signo',
  '+': 'deja el número como está',
};

function enExpresion(nodo: Expresion, texto: string): string | null {
  switch (nodo.clase) {
    case 'binaria':
      return entreDos(texto);
    case 'unaria':
      return texto === nodo.operador ? (DE_UNO[texto] ?? null) : null;
    case 'llamada':
      if (texto === ',') return 'separa dos argumentos';
      return texto === '(' ? 'llama a la función' : 'cierra la llamada';
    case 'indice':
      return texto === '[' ? 'elige un elemento del array' : 'cierra el índice';
    case 'parentesis':
      return texto === '(' ? 'agrupa: lo de dentro se calcula antes' : 'cierra el grupo';
    case 'llaves':
      if (texto === ',') return 'separa dos valores';
      return texto === '{' ? 'abre una lista de valores' : 'cierra la lista de valores';
    case 'condicional':
      return texto === '?' ? 'pregunta por lo que tiene a la izquierda' : 'separa los dos resultados';
    case 'molde':
    case 'de-tipo':
      return texto === '(' ? 'abre un tipo escrito dentro de la cuenta' : null;
    case 'literal':
      return 'es un valor escrito tal cual';
    case 'nombre':
      return 'se usa, y no se declara';
    case 'designada':
    case 'sufija':
    case 'acceso':
    case 'construccion':
    case 'opaca':
    case 'requiere':
      return null;
  }
}

function enArray({ estatico }: DeclaradorArray, texto: string): string | null {
  if (texto === '[') return 'abre los corchetes de un array';
  if (texto === ']') return 'cierra los corchetes del array';
  if (texto === '*') return 'dice que el tamaño se decidirá al ejecutar, y no cuál es';
  if (texto === 'static' && estatico) return 'promete que habrá al menos esos elementos';
  const califica = DE_CALIFICADOR[texto];
  return califica === undefined ? null : `habla del puntero en el que se convierte el parámetro: ${califica}`;
}

const EN_FUNCION: Readonly<Record<string, string>> = {
  '(': 'abre los parámetros de una función',
  ')': 'cierra los parámetros',
  ',': 'separa dos parámetros',
  void: 'dice que la función no recibe nada',
  '...': 'deja que lleguen más argumentos',
  '->': 'anuncia que lo que devuelve la función está detrás',
  '&': 'deja llamarla solo sobre un lvalue',
  '&&': 'deja llamarla solo sobre un rvalue',
  const: 'promete que la función no cambia su objeto',
  volatile: 'deja llamarla sobre un objeto `volatile`',
  noexcept: 'promete que la función no lanza excepciones',
};

function enDeclarador(nodo: Declarador, texto: string, enParametro: boolean): string | null {
  switch (nodo.forma) {
    case 'puntero':
      return texto === '*'
        ? 'hace un puntero'
        : `habla del puntero: ${DE_CALIFICADOR[texto] ?? 'lo califica'}`;
    case 'referencia':
      return `hace una referencia${nodo.valor === 'rvalue' ? ' a rvalue' : ''}`;
    case 'miembro':
      if (DE_CALIFICADOR[texto] !== undefined) return `habla del puntero: ${DE_CALIFICADOR[texto]}`;
      return `forma parte de \`${nodo.clase}::*\`, que hace un puntero a un miembro`;
    case 'array':
      return enArray(nodo, texto);
    case 'funcion':
      return EN_FUNCION[texto] ?? null;
    case 'parentesis':
      return texto === '(' ? 'agrupa: lo de dentro se lee antes que lo de fuera' : 'cierra el grupo';
    case 'nombre':
      return enParametro ? 'es el nombre de un parámetro' : 'es el nombre que se declara';
    case 'hueco':
      return null;
  }
}

const DE_CLASE: Readonly<Record<string, string>> = {
  struct: 'dice que lo que sigue es una estructura',
  class: 'dice que lo que sigue es una clase',
  union: 'dice que lo que sigue es una unión, en la que todos los miembros comparten sitio',
  enum: 'dice que lo que sigue es un tipo con sus valores contados',
  typename: 'avisa de que lo que sigue es un tipo',
  ':': 'dice en qué se apoya: una clase base o un tipo entero',
};

function enEspecificador(nodo: Especificador, texto: string): string {
  switch (nodo.clase) {
    case 'calificador':
      return `califica al tipo base: ${DE_CALIFICADOR[texto] ?? 'lo cambia'}`;
    case 'almacenamiento':
    case 'suelto':
      // En C, con el tipo al lado.
      return texto === 'auto'
        ? 'no hace nada: dice que la variable vive mientras dura su bloque, y eso ya pasaba'
        : 'habla del nombre y no del tipo';
    case 'atributo':
      return 'forma parte de un aviso para el compilador';
    case 'nombre': {
      const deValores = nodo.enumeradores !== null;
      if (texto === '{') return deValores ? 'abre los valores del tipo' : 'abre los miembros de la clase';
      if (texto === '}') return deValores ? 'cierra los valores del tipo' : 'cierra los miembros de la clase';
      if (texto === ',' && deValores) return 'separa dos valores';
      if (texto === '<') return 'abre los argumentos de la plantilla';
      if (texto === '>') return 'cierra los argumentos de la plantilla';
      return DE_CLASE[texto] ?? 'forma parte del tipo base';
    }
    case 'tipo':
    case 'marcador':
    case 'decltype':
      return 'forma parte del tipo base';
  }
}

/** Con el nodo que se ha quedado el símbolo, lo que hace: «hace un puntero», «multiplica». */
function loQueHace(nodo: Nodo, texto: string, enParametro: boolean): string | null {
  switch (nodo.regla) {
    case 'expresion':
      return enExpresion(nodo, texto);
    case 'declarador':
      return enDeclarador(nodo, texto, enParametro);
    case 'especificador':
      return enEspecificador(nodo, texto);
    case 'declarador-completo':
      if (texto === ':') return 'abre los bits que ocupa el campo';
      return texto === ',' ? 'separa dos nombres' : null;
    case 'inicializador':
      return texto === '=' ? 'da el valor inicial' : null;
    case 'parametro':
      return texto === '=' ? 'da el valor que se usa si nadie da otro' : null;
    case 'sentencia':
      if (texto === ';') return 'termina la sentencia';
      if (texto !== ',') return null;
      return nodo.clase === 'plantilla'
        ? 'separa dos parámetros de la plantilla'
        : 'separa dos nombres, y cada uno lleva sus propios `*`';
    case 'enumerador':
    case 'id-de-tipo':
    case 'definicion':
    case 'parametro-de-plantilla':
    case 'requisito':
      return null;
  }
}

function estaEnParametro({ analisis }: Estudio, id: IdNodo): boolean {
  for (let actual = analisis.padres[id] ?? null; actual !== null; actual = analisis.padres[actual] ?? null) {
    if (analisis.nodos[actual]?.regla === 'parametro') return true;
  }
  return false;
}

/** Lo que ha resultado ser un símbolo ya leído. */
export function yaLeido(estudio: Estudio, simbolo: Simbolo, dueno: IdNodo | null): string {
  const nodo = dueno === null ? undefined : estudio.analisis.nodos[dueno];
  const hace = nodo === undefined ? null : loQueHace(nodo, simbolo.texto, estaEnParametro(estudio, nodo.id));
  if (hace === null) return `${CLASES[simbolo.clase]}.`;
  return `Aquí ${codigo(simbolo.texto)} ${hace}.`;
}
