import type { Sitio, Tipo } from './arbol.ts';

// prettier-ignore
// region: instrucciones
/** Cada instrucción, con los bytes que ocupan sus operandos. */
export const INSTRUCCIONES = [
  ['CONST', 2], ['CIERTO'], ['FALSO'], ['NADA'],
  ['LOCAL_CARGA', 2], ['LOCAL_GUARDA', 2], ['GLOBAL_CARGA', 2],
  ['CAPTURA_CARGA', 2], ['CAPTURA_GUARDA', 2], ['CIERRA_CAPTURA'],
  ['SUMA_E'], ['RESTA_E'], ['MUL_E'], ['DIV_E'], ['MOD_E'], ['NEG_E'],
  ['SUMA_N'], ['RESTA_N'], ['MUL_N'], ['DIV_N'], ['MOD_N'], ['NEG_N'],
  ['UNE'], ['IGUAL_E'], ['MENOR_E'], ['MENOR_IG_E'], ['MAYOR_E'],
  ['MAYOR_IG_E'], ['IGUAL_N'], ['MENOR_N'], ['MENOR_IG_N'],
  ['MAYOR_N'], ['MAYOR_IG_N'], ['IGUAL_B'], ['IGUAL_T'], ['NO'],
  ['SALTA', 2], ['SALTA_SI_FALSO', 2], ['SALTA_SI_FALSO_QUEDA', 2],
  ['SALTA_SI_CIERTO_QUEDA', 2], ['VUELTA', 2], ['GASTA'],
  ['NUEVO', 2], ['COPIA'], ['FIJA', 2], ['CAMPO', 2],
  ['CLAUSURA', 2], ['LLAMA', 1], ['NATIVA', 1, 1], ['DEVUELVE'],
  ['SACA'],
] as const;
// endregion
export type Nombre = (typeof INSTRUCCIONES)[number][0];

// region: trozo
export type Trozo = {
  nombre: string;
  bytes: number[];
  constantes: Constante[];
  /** De dónde salió la instrucción que empieza en cada byte. */
  sitios: Map<number, Sitio>;
  /** Las variables de fuera que hay que llevarse. */
  capturas: Captura[];
};
export type Constante = bigint | number | boolean | string | Trozo;
// endregion
export type Captura = { esLocal: boolean; indice: number };

/** Un programa compilado. Cada declaración calcula su valor. */
export type Modulo = {
  declaraciones: Trozo[];
  globales: { nombre: string; tipo: Tipo }[];
  /** Cuántos campos tiene cada estructura. */
  tamanos: number[];
};

// prettier-ignore
export const NATIVAS = [
  'escribe', 'raiz', 'suelo', 'num', 'ent',
  'texto_e', 'texto_n', 'texto_b', 'texto_t',
  'abs_e', 'abs_n', 'min_e', 'min_n', 'max_e', 'max_n',
];

// region: dos-bytes
/** Un número de dos bytes, con el menor delante. */
export const dosBytes = (bytes: number[], donde: number): number =>
  (bytes[donde] ?? 0) + 256 * (bytes[donde + 1] ?? 0);
// endregion

/** El código, con una instrucción en cada línea. */
export function desmonta(trozo: Trozo): string[] {
  const { bytes, constantes, sitios } = trozo;
  const lineas: string[] = [];
  let antes = 0;
  let donde = 0;
  while (donde < bytes.length) {
    const [nombre, ...anchos] = INSTRUCCIONES[bytes[donde] ?? -1] ?? ['?'];
    let fin = donde + 1;
    const numeros: number[] = [];
    for (const ancho of anchos) {
      numeros.push(ancho === 1 ? (bytes[fin] ?? 0) : dosBytes(bytes, fin));
      fin += ancho;
    }
    const [numero = 0] = numeros;
    const constante = constantes[numero];
    const notas: string[] = [];
    if (nombre === 'CONST') notas.push(comoTexto(constante));
    if (nombre === 'NATIVA') notas.push(NATIVAS[numero] ?? '');
    if (nombre.startsWith('SALTA')) notas.push(`a ${fin + numero}`);
    if (nombre === 'VUELTA') notas.push(`a ${fin - numero}`);
    if (nombre === 'CLAUSURA' && typeof constante === 'object') {
      for (const { esLocal, indice } of constante.capturas) {
        notas.push(`${esLocal ? 'local' : 'captura'} ${indice}`);
        fin += 3;
      }
    }
    const { linea = 0 } = sitios.get(donde) ?? {};
    const orden = [nombre, ...numeros].join(' ');
    const deLinea = linea === antes ? '' : String(linea);
    const nota = notas.length > 0 ? `  ${notas.join(', ')}` : '';
    lineas.push(
      `${String(donde).padStart(4)} ${deLinea.padStart(4)}  ` +
        orden.padEnd(nota === '' ? 0 : 18) +
        nota,
    );
    antes = linea;
    donde = fin;
  }
  return lineas;
}

const comoTexto = (constante: Constante | undefined): string =>
  typeof constante === 'string'
    ? JSON.stringify(constante)
    : String(constante);
