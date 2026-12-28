/**
 * Lo que pasa en cada caso. El programa es siempre el de la hoja del fondo, con `n` en 12 si no se dice otra cosa, y los
 * números salen de `ejemplos/lenguaje-e-implementacion/cinco-caminos` y de `v8`. Lo mira
 * `pruebas/laminas/lam-del-texto-a-la-ejecucion.prueba.ts`.
 */
import { pasosDe } from '#dominio/montaje/formas.ts';

export type Mesa = 'antes' | 'arbol' | 'funciones' | 'maquina' | 'trazas';

export interface Estado {
  readonly habla?: string;
  /** Lo que vale ahora cada variable, en la hoja que hay al lado del programa. */
  readonly valores: readonly string[];
  /** El programa, con los dos sumandos cambiados de sitio. */
  readonly alReves?: true;
  /** Lo que se lee en la ficha de delante de una mesa. */
  readonly da?: Readonly<Partial<Record<Mesa, string>>>;

  /** El árbol, y lo que ha dado cada nodo. */
  readonly arbol: boolean;
  readonly nodos?: Readonly<Partial<Record<'+' | 'a' | 'b', string>>>;
  /** El nodo en el que está el que lo recorre. */
  readonly visita?: '+' | 'a' | 'b';

  readonly bytecode: boolean;
  /** La instrucción que se está haciendo, de las tres, o ninguna si la máquina va por el bucle y no por `suma`. */
  readonly va?: 0 | 1 | 2 | 'ninguna';
  /** De dónde sale el bytecode: del que traduce o de lo que había guardado. */
  readonly viene: 'traducido' | 'guardado';

  readonly ejecutable: 'no' | 'x86' | 'ARM';

  /** Cuántas veces se ha llamado a `suma`. A la quinta se compila. */
  readonly llamadas: number;
  readonly visto?: 'enteros' | 'números' | 'de todo';
  /** El código de `suma`: sin hacer, con lo que supone, o hecho para todo. */
  readonly funcion: 'no' | 'supone' | 'para todo';

  readonly traza: boolean;
  readonly vuelta: boolean;
  /** La traza que sigue a la guarda que falla mucho. */
  readonly segunda?: true;

  /** La pregunta que ha fallado, y por la que se sale. */
  readonly falla?: 'cabe' | 'diez' | 'enteros' | 'fin';

  /** Un programa en C, que lleva muy poco consigo. */
  readonly solo?: true;
  /** Los cuatro objetos que hay en la memoria. */
  readonly memoria?: 'llena' | 'marcada' | 'limpia';
  /** El archivo que hay en el disco, o nada si se ha perdido. */
  readonly disco?: string;
  /** Las funciones a medias, de la primera a la última. */
  readonly pila?: readonly string[];
}

/** Todo lo que se puede hacer sin que nadie haya llamado a `suma`. */
const SIN_ESTRENAR: Estado = {
  valores: ['n = 12'],
  arbol: true,
  bytecode: true,
  viene: 'traducido',
  ejecutable: 'x86',
  llamadas: 0,
  funcion: 'no',
  traza: true,
  vuelta: true,
};
const SIN_COMPILAR: Estado = { ...SIN_ESTRENAR, llamadas: 5, visto: 'enteros' };
export const REPOSO: Estado = { ...SIN_COMPILAR, funcion: 'supone' };
const de = (a: string, b: string): Pick<Estado, 'valores'> => ({ valores: [`a = ${a}`, `b = ${b}`] });
const en = (i: number, s: number): Pick<Estado, 'valores'> => ({
  valores: [`i = ${String(i)}`, `s = ${String(s)}`],
});
const TEXTOS = de("'no es '", "'un número'");
const NO_CABE = de('2147483647', '1');

export const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'los-cinco-dan-lo-mismo': [
    { ...REPOSO, habla: 'arbol/interprete', da: { arbol: 's = 56' } },
    { ...REPOSO, habla: 'maquina/bucle', da: { arbol: 's = 56', maquina: 's = 56' } },
    { ...REPOSO, habla: 'antes/ejecutable', da: { arbol: 's = 56', maquina: 's = 56', antes: 's = 56' } },
    {
      ...REPOSO,
      habla: 'funciones/codigo',
      da: { arbol: 's = 56', maquina: 's = 56', antes: 's = 56', funciones: 's = 56' },
    },
    {
      ...REPOSO,
      habla: 'trazas/codigo',
      da: { arbol: 's = 56', maquina: 's = 56', antes: 's = 56', funciones: 's = 56', trazas: 's = 56' },
    },
  ],

  'tres-mas-cuatro-en-el-arbol': [
    { ...REPOSO, ...de('3', '4'), habla: 'arbol/interprete', visita: '+', da: { arbol: '1 visita' } },
    {
      ...REPOSO,
      ...de('3', '4'),
      habla: 'arbol/interprete',
      visita: 'a',
      nodos: { a: '3' },
      da: { arbol: '2 visitas' },
    },
    {
      ...REPOSO,
      ...de('3', '4'),
      habla: 'arbol/interprete',
      visita: 'b',
      nodos: { a: '3', b: '4' },
      da: { arbol: '3 visitas' },
    },
    {
      ...REPOSO,
      ...de('3', '4'),
      habla: 'arbol/interprete',
      visita: '+',
      nodos: { a: '3', b: '4', '+': '7' },
      da: { arbol: '3 visitas' },
    },
  ],
  'diez-llamadas-y-un-arbol': [
    {
      ...REPOSO,
      ...en(1, 1),
      habla: 'arbol/nodos',
      nodos: { a: '0', b: '1', '+': '1' },
      da: { arbol: '3 visitas' },
    },
    {
      ...REPOSO,
      ...en(2, 3),
      habla: 'arbol/nodos',
      nodos: { a: '1', b: '2', '+': '3' },
      da: { arbol: '6 visitas' },
    },
    {
      ...REPOSO,
      ...en(11, 56),
      habla: 'arbol/nodos',
      nodos: { a: '45', b: '11', '+': '56' },
      da: { arbol: '30 visitas' },
    },
  ],
  'cerrar-y-volver-a-abrir': [
    { ...REPOSO, habla: 'arbol/nodos', arbol: false },
    { ...REPOSO, habla: 'arbol/nodos' },
  ],

  'tres-mas-cuatro-en-la-maquina': [
    { ...REPOSO, ...de('3', '4'), habla: 'maquina/bucle', va: 0, da: { maquina: 'lleva 4' } },
    { ...REPOSO, ...de('3', '4'), habla: 'maquina/bucle', va: 1, da: { maquina: 'lleva 7' } },
    { ...REPOSO, ...de('3', '4'), habla: 'maquina/bucle', va: 2, da: { maquina: 'da 7' } },
  ],
  'arrancarlo-otra-vez': [
    { ...REPOSO, habla: 'maquina/bytecode', bytecode: false },
    { ...REPOSO, habla: 'maquina/compilador' },
    { ...REPOSO, habla: 'maquina/bytecode', viene: 'guardado', da: { maquina: 'vale' } },
    { ...REPOSO, habla: 'programa', alReves: true, viene: 'guardado', da: { maquina: 'ya no vale' } },
    { ...REPOSO, habla: 'maquina/compilador', alReves: true },
  ],

  'llevarlo-a-un-arm': [
    { ...REPOSO, habla: 'antes/ejecutable', da: { antes: 'en ARM, no' } },
    { ...REPOSO, habla: 'antes/compilador', ejecutable: 'no' },
    { ...REPOSO, habla: 'antes/ejecutable', ejecutable: 'ARM', da: { antes: 'en ARM, sí' } },
    {
      ...REPOSO,
      habla: 'maquina/bytecode',
      ejecutable: 'ARM',
      da: { antes: 'en ARM, sí', maquina: 'en ARM, sí' },
    },
  ],
  'un-programa-en-c': [
    { ...REPOSO, habla: 'programa', ejecutable: 'no' },
    { ...REPOSO, habla: 'antes/compilador' },
    { ...REPOSO, habla: 'antes/ejecutable', da: { antes: 's = 56' } },
    { ...REPOSO, habla: 'runtime', da: { antes: 's = 56' }, solo: true },
  ],

  'una-funcion-que-se-usa-mucho': [
    { ...SIN_ESTRENAR, habla: 'maquina/bytecode' },
    { ...SIN_ESTRENAR, ...de('0', '1'), habla: 'maquina/bucle', llamadas: 1, va: 1, da: { maquina: 'da 1' } },
    { ...SIN_COMPILAR, ...de('1', '2'), habla: 'funciones/visto', llamadas: 2, da: { maquina: 'da 3' } },
    { ...SIN_COMPILAR, ...de('10', '5'), habla: 'funciones/contador', da: { maquina: 'da 15' } },
    { ...REPOSO, ...de('15', '6'), habla: 'funciones/codigo', da: { funciones: 'da 21' } },
  ],
  'se-usa-una-vez': [
    { ...SIN_ESTRENAR, ...de('3', '4'), habla: 'maquina/bucle', llamadas: 1, va: 1, da: { maquina: 'da 7' } },
    {
      ...SIN_ESTRENAR,
      ...de('3', '4'),
      habla: 'funciones/contador',
      llamadas: 1,
      da: { maquina: 'da 7', funciones: 'no hace falta' },
    },
  ],
  'llega-un-texto': [
    { ...REPOSO, ...TEXTOS, habla: 'funciones/codigo', falla: 'enteros', da: { funciones: 'son textos' } },
    { ...REPOSO, ...TEXTOS, habla: 'funciones/vuelta', falla: 'enteros', da: { funciones: 'con a y con b' } },
    { ...SIN_COMPILAR, ...TEXTOS, habla: 'maquina/bucle', va: 1, da: { maquina: 'da un texto' } },
    { ...SIN_COMPILAR, ...TEXTOS, habla: 'funciones/visto', visto: 'de todo' },
    {
      ...REPOSO,
      ...de('2', '3'),
      habla: 'funciones/codigo',
      visto: 'de todo',
      funcion: 'para todo',
      da: { funciones: 'da 5' },
    },
  ],
  'una-suma-que-no-cabe': [
    { ...REPOSO, ...NO_CABE, habla: 'funciones/codigo', falla: 'cabe', da: { funciones: '2147483647 + 1' } },
    { ...REPOSO, ...NO_CABE, habla: 'funciones/vuelta', falla: 'cabe', da: { funciones: 'con a y con b' } },
    { ...SIN_COMPILAR, ...NO_CABE, habla: 'maquina/bucle', va: 1, da: { maquina: 'da 2147483648' } },
    { ...SIN_COMPILAR, ...NO_CABE, habla: 'funciones/visto', visto: 'números' },
  ],

  'un-bucle-grabado': [
    { ...REPOSO, ...en(2, 3), habla: 'maquina/bucle', traza: false, vuelta: false, da: { maquina: 'i = 2' } },
    { ...REPOSO, ...en(3, 6), habla: 'trazas/traza', vuelta: false },
    { ...REPOSO, ...en(4, 10), habla: 'trazas/codigo', da: { trazas: 'i = 4' } },
    { ...REPOSO, ...en(9, 45), habla: 'trazas/codigo', da: { trazas: '6 vueltas' } },
  ],
  'la-vuelta-del-diez': [
    { ...REPOSO, ...en(10, 45), habla: 'trazas/guarda', falla: 'diez', da: { trazas: 'i = 10' } },
    {
      ...REPOSO,
      ...en(10, 45),
      habla: 'maquina/bucle',
      va: 'ninguna',
      falla: 'diez',
      da: { maquina: 'la acaba' },
    },
    { ...REPOSO, ...en(11, 56), habla: 'trazas/codigo', da: { trazas: 'i = 11' } },
  ],
  'el-final-del-bucle': [
    { ...REPOSO, ...en(12, 56), habla: 'trazas/guarda', falla: 'fin', da: { trazas: 'i = 12' } },
    { ...REPOSO, ...en(12, 56), habla: 'maquina/bucle', va: 'ninguna', da: { maquina: 'sigue ella' } },
  ],
  'una-guarda-que-falla-mucho': [
    { ...REPOSO, ...en(30, 405), habla: 'trazas/guarda', falla: 'diez', da: { trazas: 'i = 30' } },
    { ...REPOSO, ...en(30, 405), habla: 'trazas/guarda', segunda: true },
    { ...REPOSO, ...en(40, 720), habla: 'trazas/guarda', segunda: true, da: { trazas: 'i = 40' } },
  ],

  'pasa-el-recolector': [
    { ...REPOSO, habla: 'runtime/recolector', memoria: 'llena' },
    { ...REPOSO, habla: 'runtime/recolector', memoria: 'marcada' },
    { ...REPOSO, habla: 'runtime/recolector', memoria: 'limpia' },
  ],
  'cargar-al-usar': [
    { ...REPOSO, habla: 'runtime/cargador', disco: 'Suma.class', bytecode: false },
    { ...REPOSO, habla: 'runtime/cargador', disco: 'Suma.class', viene: 'guardado' },
    {
      ...REPOSO,
      ...de('6', '1'),
      habla: 'maquina/bucle',
      disco: 'Suma.class',
      va: 1,
      da: { maquina: 'da 7' },
    },
  ],
  'si-falta-el-archivo': [
    { ...REPOSO, habla: 'runtime/cargador', disco: '', bytecode: false },
    { ...REPOSO, habla: 'maquina/bucle', disco: '', bytecode: false, da: { maquina: 'se para' } },
  ],
  'un-error-que-sube': [
    { ...REPOSO, ...de('2147483647', '1'), habla: 'runtime/excepciones', pila: ['main', 'bucle', 'suma'] },
    { ...REPOSO, habla: 'runtime/excepciones', pila: ['main', 'bucle'] },
    { ...REPOSO, habla: 'runtime/excepciones', pila: ['main'] },
  ],
};
export const estadoDelPaso = pasosDe(PASOS);
