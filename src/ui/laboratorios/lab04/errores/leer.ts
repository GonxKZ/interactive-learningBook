/** El programa que escribe quien lee, de C a instrucciones. Entiende lo que escribe `escribirEnC` y poco más. */
import { motorDeErrores } from '#dominio/laboratorios/lab04/errores/motor.ts';
import type { EstadoDeErrores } from '#dominio/laboratorios/lab04/errores/motor.ts';
import { BYTES_DE_UN_PUNTERO } from '#dominio/laboratorios/lab04/errores/programa.ts';
import type { Ancho, Instruccion } from '#dominio/laboratorios/lab04/errores/programa.ts';

/** Más líneas ya no enseñan nada, y no se pueden seguir. */
export const LINEAS_COMO_MUCHO = 24;

interface Error {
  readonly error: string;
}

const V = String.raw`([A-Za-z_]\w*)`;
const PUNTERO = String.raw`(?:(?:char|uint8_t|void)\s*\*\s*)?`;
const ENTEROS: Readonly<Record<string, Ancho>> = { char: 1, uint8_t: 1, uint16_t: 2, uint32_t: 4 };
/** `v[5]` o `((uint16_t *)v)[2]`: el tipo, si lo dice, la variable y el índice. */
const SITIO = String.raw`(?:\(\s*\(\s*(\w+)\s*\*\s*\)\s*${V}\s*\)|${V})\s*\[\s*(-?\d+)\s*\]`;

const expresion = (patron: string): RegExp => new RegExp(`^${patron}$`, 'u');
const PEDIR = expresion(String.raw`${PUNTERO}${V}\s*=\s*malloc\s*\(\s*(\d+)\s*\)`);
const NULO = expresion(String.raw`${PUNTERO}${V}\s*=\s*(?:NULL|nullptr|0)`);
const COPIAR = expresion(String.raw`${PUNTERO}${V}\s*=\s*${V}`);
const LLAMAR = expresion(String.raw`(free|tomar|soltar)\s*\(\s*${V}\s*\)`);
const TEXTO = expresion(String.raw`strcpy\s*\(\s*${V}\s*,\s*"([^"\\]*)"\s*\)`);
const ESCRIBIR = expresion(String.raw`${SITIO}\s*=\s*(\d+|'[^'\\]')`);
const LEER = expresion(String.raw`if\s*\(\s*${SITIO}\s*\)\s*.*`);
const ENLAZAR = expresion(
  String.raw`\(\s*\(\s*char\s*\*\s*\*\s*\)\s*${V}\s*\)\s*\[\s*(-?\d+)\s*\]\s*=\s*${V}`,
);

const LLAMADAS = { free: 'liberar', tomar: 'tomar', soltar: 'soltar' } as const;

/** Un sitio de un bloque, con el índice pasado a bytes. */
function sitioDe(encontrado: RegExpExecArray): { variable: string; desde: number; ancho: Ancho } | null {
  const [, tipo, conTipo, sinTipo, indice] = encontrado;
  const variable = conTipo ?? sinTipo;
  const ancho = tipo === undefined ? 1 : ENTEROS[tipo];
  return variable === undefined || ancho === undefined
    ? null
    : { variable, desde: Number(indice) * ancho, ancho };
}

function leerLinea(texto: string): Instruccion | null {
  if (texto === 'return 0') return { tipo: 'terminar' };
  const [, pide, bytes] = PEDIR.exec(texto) ?? [];
  if (pide !== undefined) return { tipo: 'pedir', variable: pide, bytes: Number(bytes) };
  const [, olvida] = NULO.exec(texto) ?? [];
  if (olvida !== undefined) return { tipo: 'olvidar', variable: olvida };
  const [, a, de] = COPIAR.exec(texto) ?? [];
  if (a !== undefined && de !== undefined) return { tipo: 'copiar', de, a };
  const [, funcion, con] = LLAMAR.exec(texto) ?? [];
  if (con !== undefined && (funcion === 'free' || funcion === 'tomar' || funcion === 'soltar'))
    return { tipo: LLAMADAS[funcion], variable: con };
  const [, destino, letras] = TEXTO.exec(texto) ?? [];
  if (destino !== undefined && letras !== undefined)
    return { tipo: 'texto', variable: destino, texto: letras };
  const [, en, lugar, variable] = ENLAZAR.exec(texto) ?? [];
  if (en !== undefined && variable !== undefined)
    return { tipo: 'enlazar', en, desde: Number(lugar) * BYTES_DE_UN_PUNTERO, variable };
  const lee = LEER.exec(texto);
  const leido = lee === null ? null : sitioDe(lee);
  if (leido !== null) return { tipo: 'leer', ...leido };
  const escribe = ESCRIBIR.exec(texto);
  const escrito = escribe === null ? null : sitioDe(escribe);
  const valor = escribe?.[5];
  if (escrito === null || valor === undefined) return null;
  return {
    tipo: 'escribir',
    ...escrito,
    valor: valor.startsWith("'") ? (valor.codePointAt(1) ?? 0) : Number(valor),
  };
}

/** Ninguna protección se para: aquí solo se mira si cada línea se puede escribir en esta mesa. */
const sinPararse = (estado: EstadoDeErrores): EstadoDeErrores => ({
  ...estado,
  puestos: estado.puestos.map((puesto) => ({ ...puesto, parado: false })),
});

/** El aviso sale tal cual, así que el código va entre comillas y no entre acentos graves. */
const entreComillas = (texto: string): string => texto.replaceAll(/`([^`]*)`/gu, '«$1»');

export function leerPrograma(texto: string): readonly Instruccion[] | Error {
  const renglones = texto
    .split('\n')
    .map((renglon) => renglon.trim())
    .filter((renglon) => renglon !== '');
  if (renglones.length === 0) return { error: 'Escribe al menos una línea.' };
  if (renglones.length > LINEAS_COMO_MUCHO)
    return {
      error: `Caben ${String(LINEAS_COMO_MUCHO)} líneas, y este programa tiene ${String(renglones.length)}.`,
    };
  const programa: Instruccion[] = [];
  let estado = motorDeErrores.iniciar({ programa: [], protecciones: [{ clase: 'nada' }] });
  for (const [i, renglon] of renglones.entries()) {
    const cual = `La línea ${String(i + 1)}`;
    if (!renglon.endsWith(';')) return { error: `${cual} no acaba en punto y coma.` };
    const instruccion = leerLinea(renglon.slice(0, -1).trimEnd());
    if (instruccion === null)
      return {
        error: `${cual} no se entiende. Aquí se pide con «malloc», se suelta con «free», se escribe con «v[0] = 7» o «strcpy», se lee con «if (v[0]) …» y un puntero puede valer lo que otro o «NULL».`,
      };
    const paso = motorDeErrores.reducir(estado, { tipo: 'ejecutar', instruccion });
    const [suceso] = paso.sucesos;
    if (suceso?.tipo === 'no-procede') return { error: `${cual} no vale. ${entreComillas(suceso.porque)}.` };
    estado = sinPararse(paso.estado);
    programa.push(instruccion);
  }
  return programa;
}
