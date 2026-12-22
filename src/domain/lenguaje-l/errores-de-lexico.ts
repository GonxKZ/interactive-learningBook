/** Los errores del analizador léxico. */
import { cambiar, codigo, errorEn, type ErrorDeL } from './errores.ts';
import { numeroEscrito } from './numeros.ts';
import type { Tramo } from './posicion.ts';

const error = errorEn('lexico');

export const caracterDesconocido = (caracteres: string, tramo: Tramo): ErrorDeL =>
  error({
    codigo: 'caracter-desconocido',
    mensaje: `L no usa ${Array.from(caracteres).length === 1 ? 'el carácter' : 'los caracteres'} ${codigo(caracteres)}.`,
    motivo:
      'Un programa se escribe con las letras del español, cifras, `_`, textos entre comillas y los símbolos de L.',
    sugerencia: 'Bórralo. Si era un comentario, empieza por `#`.',
    tramo,
  });

/** Lo que otros lenguajes escriben con un símbolo y L con una palabra. */
export const simboloDeOtroLenguaje = (simbolo: string, palabra: string, tramo: Tramo): ErrorDeL =>
  error({
    codigo: 'simbolo-de-otro-lenguaje',
    mensaje: `En L no existe \`${simbolo}\`.`,
    motivo: `Lo que en C se escribe \`${simbolo}\`, en L se escribe con la palabra \`${palabra}\`.`,
    sugerencia: `Escribe \`${palabra}\`.`,
    tramo,
    arreglo: cambiar(tramo, simbolo === '!' ? `${palabra} ` : palabra, `Escribir \`${palabra}\``),
  });

export const comillaSimple = (tramo: Tramo): ErrorDeL =>
  error({
    codigo: 'comilla-simple',
    mensaje: 'L no usa la comilla simple.',
    motivo: 'Los textos van siempre entre comillas dobles.',
    sugerencia: 'Escribe `"así"`.',
    tramo,
  });

export const guionBajoSuelto = (lexema: string, limpio: string, tramo: Tramo): ErrorDeL =>
  error({
    codigo: 'guion-bajo-suelto',
    mensaje: `En ${codigo(lexema)} hay un guion bajo que no separa dos cifras.`,
    motivo: 'El `_` solo sirve para partir un número largo, así que lleva una cifra a cada lado.',
    sugerencia: `Escribe \`${limpio}\`, o parte las cifras como en \`1_000_000\`.`,
    tramo,
    arreglo: cambiar(tramo, limpio),
  });

export const ceroDelante = (lexema: string, limpio: string, tramo: Tramo): ErrorDeL =>
  error({
    codigo: 'cero-delante',
    mensaje: `El entero \`${lexema}\` empieza por cero.`,
    motivo:
      'En C, `010` vale 8, porque un cero delante significa octal. L no admite ceros delante y así nadie se confunde.',
    sugerencia: `Escribe \`${limpio}\`.`,
    tramo,
    arreglo: cambiar(tramo, limpio),
  });

export const enteroDemasiadoGrande = (lexema: string, tramo: Tramo): ErrorDeL =>
  error({
    codigo: 'entero-demasiado-grande',
    mensaje: `El entero \`${lexema}\` no cabe en 64 bits con signo.`,
    motivo: 'El mayor `Ent` es `9223372036854775807`, que es 2⁶³ − 1.',
    sugerencia:
      'Si te sirve un valor aproximado, escríbelo con decimales y será un `Num`. El menor `Ent` se escribe `-9223372036854775807 - 1`.',
    tramo,
  });

export const exponenteSinCifras = (lexema: string, tramo: Tramo): ErrorDeL =>
  error({
    codigo: 'exponente-sin-cifras',
    mensaje: `Al número \`${lexema}\` le faltan las cifras del exponente.`,
    motivo: 'Detrás de la `e` va la potencia de diez, con su signo si hace falta.',
    sugerencia: 'Complétalo como en `6.02e23` o `1.0e-9`.',
    tramo,
  });

export const textoSinCerrar = (tramo: Tramo): ErrorDeL =>
  error({
    codigo: 'texto-sin-cerrar',
    mensaje: 'Este texto no tiene la comilla del final.',
    motivo: 'Un texto empieza y termina en la misma línea.',
    sugerencia: 'Ciérralo con `"`. Para que el texto tenga un salto de línea, escribe `\\n` dentro.',
    tramo,
    arreglo: {
      rotulo: 'Cerrar el texto',
      cambios: [{ tramo: { inicio: tramo.fin, fin: tramo.fin }, nuevo: '"' }],
    },
  });

export const escapeDesconocido = (escape: string, tramo: Tramo): ErrorDeL =>
  error({
    codigo: 'escape-desconocido',
    mensaje: `L no conoce el escape \`${escape}\`.`,
    motivo: 'Dentro de un texto, la barra invertida solo puede ir en `\\"`, `\\\\`, `\\n`, `\\t` y `\\u{…}`.',
    sugerencia: 'Si querías una barra invertida, escribe dos: `\\\\`.',
    tramo,
  });

export const unicodeMalEscrito = (tramo: Tramo): ErrorDeL =>
  error({
    codigo: 'unicode-mal-escrito',
    mensaje: 'El escape `\\u` está incompleto.',
    motivo: 'Entre llaves van de una a seis cifras hexadecimales: el número del carácter en Unicode.',
    sugerencia: 'Escríbelo como en `\\u{E1}`, que es `á`, o en `\\u{1F680}`.',
    tramo,
  });

export const unicodeInexistente = (cifras: string, tramo: Tramo): ErrorDeL =>
  error({
    codigo: 'unicode-inexistente',
    mensaje: `Unicode no tiene ningún carácter con el número ${cifras}.`,
    motivo: 'Los números llegan hasta 10FFFF, y los que van de D800 a DFFF están apartados para UTF-16.',
    sugerencia: 'Busca el número del carácter que quieres en las tablas de Unicode.',
    tramo,
  });

/** Un símbolo de imprenta que se ha colado al copiar de un libro o de una página: `−` por `-`. */
export const simboloDeImprenta = (escrito: string, simbolo: string, tramo: Tramo): ErrorDeL =>
  error({
    codigo: 'simbolo-de-imprenta',
    mensaje: `Aquí hay ${codigo(escrito)}, que se parece a ${codigo(simbolo)} y es otro carácter.`,
    motivo: 'Suele llegar al copiar el programa de un libro o de una página web.',
    sugerencia: `Escribe ${codigo(simbolo)} con el teclado.`,
    tramo,
    arreglo: cambiar(tramo, simbolo),
  });

export const espacioRaro = (cuantos: number, tramo: Tramo): ErrorDeL =>
  error({
    codigo: 'espacio-raro',
    mensaje: 'Aquí hay un espacio que no es el de la barra espaciadora.',
    motivo: 'Se ve igual, pero es otro carácter. Suele llegar al copiar el programa de una página web.',
    sugerencia: 'Bórralo y pulsa la barra espaciadora.',
    tramo,
    arreglo: cambiar(tramo, ' '.repeat(cuantos), 'Poner un espacio normal'),
  });

export const corchete = (caracteres: string, tramo: Tramo): ErrorDeL =>
  error({
    codigo: 'corchete',
    mensaje: `L no usa corchetes, y aquí hay ${codigo(caracteres)}.`,
    motivo: 'En otros lenguajes sirven para las listas y los arrays. L no tiene ni unas ni otros.',
    sugerencia: 'Si querías agrupar una operación, usa paréntesis.',
    tramo,
  });

export const demasiadoLargo = (bytes: number, maximo: number, tramo: Tramo): ErrorDeL =>
  error({
    codigo: 'demasiado-largo',
    mensaje: `El programa ocupa ${numeroEscrito(bytes)} bytes y L admite ${numeroEscrito(maximo)}.`,
    motivo:
      'La máquina virtual guarda en 16 bits la distancia de cada salto. Con este tamaño máximo no hay ninguno que no quepa.',
    sugerencia: 'Quita lo que no uses o repártelo en varios programas.',
    tramo,
  });

/** `sigue` dice si en esa línea hay algo más después: con `#` se quedaría dentro del comentario. */
export function comentarioDeC(comentario: string, tramo: Tramo, sigue: boolean): ErrorDeL {
  const deUnaLinea = comentario.startsWith('//');
  const texto = comentario.replace(/^\/[/*]+\s?|\s?\*+\/$/gu, '');
  return error({
    codigo: 'comentario-de-c',
    mensaje: `Los comentarios de L no empiezan por ${deUnaLinea ? '`//`' : '`/*`'}.`,
    motivo: 'Un comentario va desde `#` hasta el final de la línea.',
    sugerencia: sigue
      ? 'Llévalo al final de la línea o a una línea aparte, y empiézalo por `#`.'
      : 'Cambia el principio por `#`.',
    tramo,
    arreglo: sigue ? null : cambiar(tramo, texto.replace(/^/gmu, '# '), 'Escribirlo con `#`'),
  });
}
