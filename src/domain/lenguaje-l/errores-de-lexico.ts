/** Los errores del analizador léxico. */
import { numeroEscrito } from '../texto/numeros.ts';
import { cambiar, codigo, enumerar, errorEn, type ErrorDeL } from './errores.ts';
import { decirFamilia, numeroUnicode } from './parecidas.ts';
import type { Tramo } from './posicion.ts';

const error = errorEn('lexico');

export function caracterDesconocido(caracteres: string, tramo: Tramo): ErrorDeL {
  const [primero = '', ...otros] = Array.from(caracteres);
  return error({
    codigo: 'caracter-desconocido',
    mensaje:
      otros.length === 0
        ? `L no usa el carácter ${codigo(primero)} (${numeroUnicode(primero)}).`
        : `L no usa los caracteres ${codigo(caracteres)}.`,
    motivo:
      'Un programa se escribe con las letras del español, cifras, `_`, textos entre comillas y los símbolos de L.',
    sugerencia: `${otros.length === 0 ? 'Bórralo' : 'Bórralos'}. Si era un comentario, empieza por \`#\`.`,
    tramo,
  });
}

/** No se escribe en el mensaje: no se vería, y algunos le dan la vuelta a lo que tienen detrás. */
export function caracterInvisible(caracteres: string, tramo: Tramo): ErrorDeL {
  const numeros = Array.from(new Set(Array.from(caracteres, numeroUnicode)));
  const esMarca = /^\p{M}+$/u.test(caracteres);
  return error({
    codigo: 'caracter-invisible',
    mensaje: esMarca
      ? `Aquí hay una tilde suelta, ${enumerar(numeros)}.`
      : `Aquí hay algo que no se ve, ${enumerar(numeros)}.`,
    motivo: esMarca
      ? 'Unicode puede guardar la letra y su tilde por separado. Esta no hace pareja con ninguna letra de L.'
      : 'Es un carácter que no dibuja nada. Suele llegar al copiar el programa de una página web o de un chat.',
    sugerencia: esMarca
      ? 'Bórrala. Lo más rápido es borrar también la letra en la que está puesta y volver a escribirla.'
      : 'Bórralo. Como no se distingue, lo más rápido es borrar también las letras de los lados y volver a escribirlas.',
    tramo,
    arreglo: cambiar(tramo, '', esMarca ? 'Quitarla' : 'Quitarlo'),
  });
}

/** Una palabra con una letra de otro alfabeto que se dibuja igual que una de L. */
export const letraDeOtroAlfabeto = (
  { escrita, parece }: { readonly escrita: string; readonly parece: string },
  palabra: string,
  tramo: Tramo,
): ErrorDeL =>
  error({
    codigo: 'letra-de-otro-alfabeto',
    mensaje: `En esta palabra hay algo que parece ${codigo(parece)} y es otro carácter, ${numeroUnicode(escrita)}.`,
    motivo: `Es ${decirFamilia(escrita)}. A la vista son casi iguales, y para L son dos caracteres distintos.`,
    sugerencia: `Vuelve a escribir ${codigo(palabra)} con el teclado.`,
    tramo,
    arreglo: cambiar(tramo, palabra),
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

/** `valor` es lo que hay entre las dos comillas; `null` si solo hay una. */
export const comillaSimple = (valor: string | null, tramo: Tramo): ErrorDeL =>
  error({
    codigo: 'comilla-simple',
    mensaje: 'L no usa la comilla simple.',
    motivo: 'Los textos van siempre entre comillas dobles, aunque tengan una sola letra.',
    sugerencia: valor === null ? 'Escribe `"así"`.' : 'Cambia las dos comillas por `"`.',
    tramo,
    arreglo:
      valor === null
        ? null
        : cambiar(tramo, `"${valor.replaceAll('"', String.raw`\"`)}"`, 'Poner comillas dobles'),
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

const BASES = { x: 'hexadecimal', b: 'binario', o: 'octal' } as const;

/** `0xFF`, `0b101` y `0o17`. `enDecimal` es `null` si el número no cabe en un `Ent`. */
export function enteroEnOtraBase(lexema: string, enDecimal: string | null, tramo: Tramo): ErrorDeL {
  const letra = lexema.charAt(1).toLowerCase();
  const base = letra === 'x' || letra === 'b' ? BASES[letra] : BASES.o;
  return error({
    codigo: 'entero-en-otra-base',
    mensaje: `${codigo(lexema)} está en ${base}, y L solo lee números decimales.`,
    motivo: `En C y en otros lenguajes, \`0${letra}\` avisa de que las cifras que siguen están en ${base}.`,
    sugerencia:
      enDecimal === null ? 'Ese número no cabe en un `Ent`.' : `En decimal es ${codigo(enDecimal)}.`,
    tramo,
    arreglo: enDecimal === null ? null : cambiar(tramo, enDecimal),
  });
}

/** `1e5`, `.5` y `5.`: números que se entienden y a los que L pide las cifras de los dos lados del punto. */
export const realIncompleto = (lexema: string, completo: string, tramo: Tramo): ErrorDeL =>
  error({
    codigo: 'real-incompleto',
    mensaje: `Al número ${codigo(lexema)} le ${lexema.includes('.') ? 'faltan cifras' : 'falta el punto'}.`,
    motivo: 'Un `Num` lleva siempre un punto con cifras a los dos lados, también si tiene exponente.',
    sugerencia: `Escribe ${codigo(completo)}.`,
    tramo,
    arreglo: cambiar(tramo, completo),
  });

/** `3u`, `10px`, `2x`. */
export const numeroConLetras = (lexema: string, numero: string, letras: string, tramo: Tramo): ErrorDeL =>
  error({
    codigo: 'numero-con-letras',
    mensaje: `${codigo(lexema)} no es un número ni un nombre.`,
    motivo: 'Un número solo lleva cifras, un punto y `_`, y un nombre no puede empezar por una cifra.',
    sugerencia: `Quita ${codigo(letras)}. Si querías multiplicar, escribe ${codigo(`${numero} * ${letras}`)}.`,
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
    mensaje: `L no conoce el escape ${codigo(escape)}.`,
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
    mensaje: `L no usa corchetes, y aquí hay ${codigo(caracteres.length > 12 ? '[…]' : caracteres)}.`,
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

/** Un programa correcto que un instrumento tardaría demasiado en recorrer. */
export const largoParaUnInstrumento = (letras: number, maximo: number, tramo: Tramo): ErrorDeL =>
  error({
    codigo: 'largo-para-el-instrumento',
    mensaje: `El programa tiene ${numeroEscrito(letras)} letras y este instrumento admite ${numeroEscrito(maximo)}.`,
    motivo:
      'Aquí cada función se recorre entera muchas veces, y con una tan larga cada cambio se haría esperar.',
    sugerencia:
      'El programa está bien y se puede ejecutar. Para verlo por dentro, deja solo la parte que te interese.',
    tramo,
  });

/**
 * `sigue` dice si en esa línea hay algo más después: con `#` se quedaría dentro del comentario. `divide`, si
 * podría ser la división entera de Python.
 */
export function comentarioDeC(
  comentario: string,
  tramo: Tramo,
  { sigue, divide }: { readonly sigue: boolean; readonly divide: boolean },
): ErrorDeL {
  const deUnaLinea = comentario.startsWith('//');
  const texto = comentario.replace(/^\/[/*]+\s?|\s?\*+\/$/gu, '');
  return error({
    codigo: 'comentario-de-c',
    mensaje: `Los comentarios de L no empiezan por ${deUnaLinea ? '`//`' : '`/*`'}.`,
    motivo: 'Un comentario va desde `#` hasta el final de la línea.',
    sugerencia: sigue
      ? 'Llévalo al final de la línea o a una línea aparte, y empiézalo por `#`.'
      : divide
        ? 'Si querías dividir, basta con una `/`. Si es un comentario, empiézalo por `#` y saca de él el `;`.'
        : 'Cambia el principio por `#`.',
    tramo,
    arreglo: sigue || divide ? null : cambiar(tramo, texto.replace(/^/gmu, '# '), 'Escribirlo con `#`'),
  });
}

/** Un comentario de C al que le falta el final. Se toma por comentario solo su línea. */
export const comentarioSinCerrar = (tramo: Tramo): ErrorDeL => {
  const { inicio } = tramo;
  const fin = {
    ...inicio,
    columna: inicio.columna + 2,
    desplazamiento: inicio.desplazamiento + 2,
    indice: inicio.indice + 2,
  };
  return error({
    codigo: 'comentario-sin-cerrar',
    mensaje: 'Este comentario empieza por `/*` y no se cierra nunca.',
    motivo:
      'Esa forma de escribir comentarios es de C. En L un comentario va desde `#` hasta el final de la línea.',
    sugerencia: 'Empieza por `#` cada línea del comentario.',
    tramo,
    arreglo: cambiar({ inicio, fin }, '#'),
  });
};
