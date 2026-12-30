/** Todo lo que cuenta la mesa `texto`: cada letra que se escribe y cada byte que se lee. */
import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import { literal } from '#dominio/texto/marcado.ts';
import { decimal } from '../comun/bits.ts';
import {
  esSustituto,
  existe,
  MAYOR,
  unidadesDe,
  type Codificacion,
  type Leido,
  type Lector,
  type Motivo,
} from './codigos.ts';
import type {
  AccionDeTexto,
  AlFallar,
  Entrada,
  EstadoDeTexto,
  Forma,
  HechoDeTexto,
  Linea,
  Parada,
  SucesoDeTexto,
} from './estado.ts';
import { letrasDe, puntosDe, textoDe } from './programa.ts';

/* Cómo se escribe cada cosa ----------------------------------------------------------------------- */

const enHex = (valor: number, cifras: number): string => valor.toString(16).padStart(cifras, '0');

/** «c3 b1», como en un volcado. */
export const bytesEscritos = (bytes: readonly number[]): string =>
  `\`${bytes.map((byte) => enHex(byte, 2)).join(' ')}\``;

/** «U+00F1», con las mayúsculas de Unicode. */
export const codigoDe = (punto: number): string => `U+${enHex(punto, 4).toUpperCase()}`;

/** Los que se pegan a la letra anterior se dibujan sobre un círculo de puntos, para poder verlos solos. */
const SE_PEGA = /^\p{Mark}$/u;
const NO_SE_VE = /^[\p{Control}\p{Format}\p{Separator}\p{Default_Ignorable_Code_Point}]$/u;
/** Las cifras, `#` y `*` son emojis para Unicode, pero solo se dibujan así con la tecla, el U+20E3, detrás. */
const HAY_EMOJI = /(?![\d#*])\p{Emoji}|\u20E3/u;
/** El que junta y el que separa dos letras. Al final, sin otra detrás, no se nota que están. */
const UNE = /^[\u200C\u200D]$/u;

/** Los puntos que salen en las escenas y que por sí solos no dicen qué son. */
const NOMBRES: ReadonlyMap<number, string> = new Map([
  [0x20, 'el espacio'],
  [0x301, 'el acento agudo que se pega a la letra anterior'],
  [0x303, 'la tilde de la eñe, que se pega a la letra anterior'],
  [0x200d, 'el pegamento que une dos emojis'],
  [0xfe0f, 'el que pide ver el anterior en color'],
  [0x1f3fd, 'el tono de piel medio, que se pega al emoji anterior'],
  [0xfffd, 'la marca de que ahí había algo ilegible'],
]);

/** El punto como se ve: «ñ». `null` si no se ve nada. En una frase va con `literal`; en un dibujo, tal cual. */
export function dibujoDe(punto: number): string | null {
  if (!existe(punto)) return null;
  const letra = String.fromCodePoint(punto);
  if (NO_SE_VE.test(letra)) return null;
  return SE_PEGA.test(letra) ? `\u25CC${letra}` : letra;
}

/**
 * Una letra entre otras. Lo que no se ve va con su número entre corchetes, «[U+0083]», para que las cuentas salgan y
 * para que no dé la vuelta a lo que lleva detrás. Los puntos que pegan un emoji se quedan, porque se ve lo que hacen.
 */
function escribirLetra(letra: string): string {
  if (letra === ' ') return letra;
  const [puntos, conEmoji] = [puntosDe(letra), HAY_EMOJI.test(letra)];
  return puntos
    .map((punto, cual) => {
      const signo = textoDe([punto]);
      if (!NO_SE_VE.test(signo)) return cual === 0 && SE_PEGA.test(signo) ? `\u25CC${signo}` : signo;
      const seNota = conEmoji && (cual + 1 < puntos.length || !UNE.test(signo));
      return seNota ? signo : `[${codigoDe(punto)}]`;
    })
    .join('');
}

const escribirPuntos = (puntos: readonly number[]): string =>
  literal(letrasDe(puntos).map(escribirLetra).join(''));

/** Lo que una persona cuenta como una letra. Un espacio se dibuja «␣», y lo que no se ve va con su número. */
export function dibujarLetra(letra: string): string {
  const puntos = puntosDe(letra);
  if (puntos.some((punto) => dibujoDe(punto) !== null)) return escribirLetra(letra);
  return /^\p{Separator}+$/u.test(letra) ? '␣' : puntos.map(codigoDe).join(' ');
}

/** «ñ» y, si hace falta, qué es. Un punto que no existe se nombra por su número. */
export function nombrar(punto: number): string {
  const dibujo = dibujoDe(punto);
  const nombre = NOMBRES.get(punto);
  if (dibujo !== null) {
    const signo = `«${literal(dibujo)}»`;
    return nombre === undefined ? signo : `${signo}, ${nombre}`;
  }
  if (nombre !== undefined) return nombre;
  if (existe(punto)) return `${codigoDe(punto)}, que no se ve`;
  return `${codigoDe(punto)}, ${esSustituto(punto) ? 'que es medio par de UTF-16' : 'que no existe'}`;
}

/** «U+00F1, «ñ»», «U+0083, que no se ve». */
export function conCodigo(punto: number): string {
  const nombre = nombrar(punto);
  return nombre.startsWith('U+') ? nombre : `${codigoDe(punto)}, ${nombre}`;
}

/** El punto como sujeto de una frase: «El signo «ñ»», «El espacio». */
function presentar(punto: number): string {
  const dibujo = dibujoDe(punto);
  const nombre = NOMBRES.get(punto);
  if (dibujo !== null) {
    const signo = `El signo «${literal(dibujo)}»`;
    return nombre === undefined ? signo : `${signo}, ${nombre},`;
  }
  return nombre === undefined
    ? 'Un signo que no se ve'
    : `${nombre.charAt(0).toUpperCase()}${nombre.slice(1)}`;
}

export const NOMBRES_DE_CODIFICACION: Readonly<Record<Codificacion, string>> = {
  'utf-8': 'UTF-8',
  'utf-16-le': 'UTF-16',
  'latin-1': 'Latin-1',
};

const SEGUN_FALLO: Readonly<Record<AlFallar, (codificacion: Codificacion) => string>> = {
  parar: (codificacion) => `t = b.decode('${codificacion}')`,
  // prosa-permite comillas: es una línea de Python, y allí van esas
  sustituir: (codificacion) => `t = b.decode('${codificacion}', 'replace')`,
  'sin-mirar': () => 't = leer_sin_mirar(b)',
};

/** La línea como se escribe en Python. */
export function escribirLinea(linea: Linea): string {
  switch (linea.clase) {
    case 'escribe':
      return `b = t.encode('${linea.codificacion}')`;
    case 'lee':
      return SEGUN_FALLO[linea.alFallar](linea.codificacion);
    case 'corta':
      return `b = b[${linea.desde}:]`;
    case 'normaliza':
      return `t = unicodedata.normalize('${linea.forma}', t)`;
  }
}

const CON_BARRA: ReadonlyMap<string, string> = new Map([
  ['\\', String.raw`\\`],
  ["'", String.raw`\'`],
  ['\n', String.raw`\n`],
  ['\r', String.raw`\r`],
  ['\t', String.raw`\t`],
]);

/**
 * El texto tal como iría entre comillas en Python: lo que no se ve va con su número. El acento grave también,
 * porque en el libro cierra el código.
 */
export function enPython(texto: string): string {
  const escribir = (punto: number): string => {
    const letra = String.fromCodePoint(punto);
    const corto = CON_BARRA.get(letra);
    if (corto !== undefined) return corto;
    if (letra === ' ' || (existe(punto) && letra !== '`' && !NO_SE_VE.test(letra))) return letra;
    if (punto < 0x100) return String.raw`\x${enHex(punto, 2)}`;
    return punto < 0x1_0000 ? String.raw`\u${enHex(punto, 4)}` : String.raw`\U${enHex(punto, 8)}`;
  };
  return puntosDe(texto).map(escribir).join('');
}

export const escribirEntrada = (entrada: Entrada): string =>
  entrada.clase === 'texto'
    ? `t = '${enPython(entrada.texto)}'`
    : `b = bytes.fromhex('${bytesEscritos(entrada.bytes).replaceAll('`', '')}')`;

/* Los bits de un byte ----------------------------------------------------------------------------- */

/** La marca de un byte de UTF-8, que dice qué papel tiene, y los bits de la letra que lleva detrás. */
export function partir(byte: number): { readonly marca: string; readonly carga: string } {
  const bits = byte.toString(2).padStart(8, '0');
  const unos = bits.indexOf('0');
  // Los que empiezan por cinco unos o más no son de ninguna plantilla.
  if (unos < 0 || unos > 4) return { marca: bits, carga: '' };
  return { marca: bits.slice(0, unos + 1), carga: bits.slice(unos + 1) };
}

const marcaDe = (byte: number): string => `\`${partir(byte).marca}\``;

/** «110·00011»: la marca y la carga, separadas. */
export const partido = (byte: number): string => {
  const { marca, carga } = partir(byte);
  return `\`${marca}${carga === '' ? '' : `·${carga}`}\``;
};

const enLista = (cosas: readonly string[]): string =>
  cosas.length < 2 ? cosas.join('') : `${cosas.slice(0, -1).join(', ')} y ${cosas.at(-1) ?? ''}`;

const cuantos = (numero: number, uno: string, varios: string): string =>
  numero === 1 ? `1 ${uno}` : `${decimal(BigInt(numero))} ${varios}`;

const quedan = (numero: number): string =>
  numero === 0 ? 'No queda ninguno.' : numero === 1 ? 'Queda 1.' : `Quedan ${numero}.`;

const faltan = (numero: number): string => (numero === 1 ? 'Falta 1.' : `Faltan ${numero}.`);

/* Escribir ---------------------------------------------------------------------------------------- */

const PLANTILLAS = [
  '`0xxxxxxx`',
  '`110xxxxx 10xxxxxx`',
  '`1110xxxx 10xxxxxx 10xxxxxx`',
  '`11110xxx 10xxxxxx 10xxxxxx 10xxxxxx`',
] as const;

/** Las equis de cada una: los bits de la letra que caben. */
const HUECOS = [7, 11, 16, 21] as const;

export const plantillaDe = (cuantosBytes: number): string => PLANTILLAS[cuantosBytes - 1] ?? '';

function contarEscrito({
  punto,
  codificacion,
  bytes,
}: Extract<HechoDeTexto, { tipo: 'punto-escrito' }>): string {
  const quien = `${presentar(punto)} es ${codigoDe(punto)}`;
  switch (codificacion) {
    case 'utf-8': {
      if (bytes.length === 1)
        return `${quien}. Cabe en 7 bits y se escribe en un byte, ${bytesEscritos(bytes)}, igual que en ASCII.`;
      const bits = punto.toString(2).length;
      const huecos = HUECOS[bytes.length - 1] ?? 0;
      const llenan = bits < huecos ? 'Con ceros delante llenan' : 'Llenan';
      return `${quien}, que en binario ocupa ${bits} bits. ${llenan} los ${huecos} huecos de ${plantillaDe(bytes.length)} y quedan ${enLista(bytes.map(partido))}, o sea ${bytesEscritos(bytes)}.`;
    }
    case 'utf-16-le': {
      const unidades = unidadesDe(punto).map((unidad) => `\`${enHex(unidad, 4)}\``);
      return unidades.length === 1
        ? `${quien}. Cabe en una unidad de 16 bits, ${unidades.join('')}, y se guarda con el byte menos importante delante: ${bytesEscritos(bytes)}.`
        : `${quien}, y no cabe en 16 bits. Se parte en dos mitades, ${enLista(unidades)}, que ocupan ${bytesEscritos(bytes)}.`;
    }
    case 'latin-1':
      return `${quien}. En Latin-1 es el byte del mismo número, ${bytesEscritos(bytes)}.`;
  }
}

/* Leer -------------------------------------------------------------------------------------------- */

/** Los que tienen la marca de los que abren una letra y no pueden abrir ninguna. */
const noAbre = (byte: number): boolean => byte === 0xc0 || byte === 0xc1 || (byte >= 0xf5 && byte < 0xf8);

const porQueNoAbre = (byte: number): string =>
  byte < 0xc2
    ? 'con él solo saldrían puntos que caben en uno'
    : `saldría un punto mayor que ${codigoDe(MAYOR)}, que es el último`;

const PAPELES: ReadonlyMap<string, string> = new Map([
  ['0', 'Empieza por `0`: es una letra entera, de las de ASCII.'],
  ['10', 'Empieza por `10`: es de en medio de una letra. Se ve sin mirar los de alrededor.'],
  ['110', 'Empieza por `110`: abre una letra de 2 bytes.'],
  ['1110', 'Empieza por `1110`: abre una letra de 3 bytes.'],
  ['11110', 'Empieza por `11110`: abre una letra de 4 bytes.'],
]);

/** Qué hace un byte en UTF-8, por cómo empieza. */
export function papelDe(byte: number): string {
  if (noAbre(byte))
    return `Tiene la marca de los que abren una letra de ${byte < 0xe0 ? 2 : 4} bytes, pero no puede abrir ninguna: ${porQueNoAbre(byte)}.`;
  return PAPELES.get(partir(byte).marca) ?? 'Empieza por cinco unos o más. En UTF-8 no hay ningún byte así.';
}

/** Por qué un trozo no se puede leer. `byte` es el que lo ha estropeado. */
export function porQue(motivo: Motivo, byte: number): string {
  const escrito = bytesEscritos([byte]);
  switch (motivo) {
    case 'continuacion-suelta':
      return `${escrito} empieza por \`10\`, así que es de en medio de una letra, y no hay ninguna empezada.`;
    case 'primero-imposible':
      if (byte < 0xc2)
        return `${escrito} no puede empezar ninguna letra. Abriría una de dos bytes, y ${porQueNoAbre(byte)}.`;
      return byte < 0xf8
        ? `${escrito} no puede empezar ninguna letra, porque ${porQueNoAbre(byte)}.`
        : `${escrito} empieza por cinco unos, y en UTF-8 no hay ningún byte así.`;
    case 'falta-continuacion':
      return `Tocaba un byte que empezara por \`10\` y ha llegado ${escrito}.`;
    case 'sobrelarga':
      return `Con ${escrito} aquí saldría un punto que cabe en menos bytes. Cada punto se escribe de una sola manera, la más corta.`;
    case 'sustituto':
      return `Con ${escrito} aquí saldría la mitad de un par de UTF-16, que no es ninguna letra.`;
    case 'fuera-de-rango':
      return `Con ${escrito} aquí saldría un punto mayor que ${codigoDe(MAYOR)}, que es el último.`;
    case 'cortada':
      return 'Se han acabado los bytes con una letra a medias.';
    case 'sustituto-suelto':
      return 'Es medio par sin su otra mitad.';
    case 'mas-alla-del-final':
      return 'Se han acabado los bytes con una letra a medias, y quien no comprueba nada no se entera.';
  }
}

type ByteLeido = Extract<HechoDeTexto, { tipo: 'byte-leido' }>;

/** Lo que se hace con un trozo ilegible. Si el programa se para, lo cuenta el suceso siguiente. */
const seSustituye = ({ linea }: ByteLeido): string =>
  linea.alFallar === 'sustituir' ? ' En su sitio se pone un U+FFFD.' : '';

const otraVez = ({ repite, bytes }: ByteLeido): string =>
  repite ? ` ${bytesEscritos(bytes)} se mira otra vez, como si empezara una letra.` : '';

const esLetra = (sale: Leido | null): sale is Leido & { readonly punto: number } =>
  sale !== null && sale.punto !== null;

/** La marca que ha visto quien no comprueba: le basta con cuatro unos para dar la letra por empezada. */
const marcaVista = (byte: number): string => (byte >= 0xf8 ? '`1111`' : marcaDe(byte));

/** Los bits de la letra que pone este byte: seis, o los que deje libres el primero. */
const pone = (byte: number, cuantos: number): string =>
  `\`${(byte & ((1 << cuantos) - 1)).toString(2).padStart(cuantos, '0')}\``;

function contarUtf8(suceso: ByteLeido): string {
  const { bytes, antes, lector, sale, linea } = suceso;
  const [byte = 0] = bytes;
  const escrito = bytesEscritos(bytes);
  if (sale !== null && sale.motivo !== null)
    return `${porQue(sale.motivo, byte)}${seSustituye(suceso)}${otraVez(suceso)}`;
  if (esLetra(sale))
    return antes.faltan === 0
      ? `${escrito} empieza por ${marcaDe(byte)}${linea.alFallar === 'sin-mirar' && byte >= 0x80 ? ', y se toma por una letra entera' : ' y es una letra entera'}: ${conCodigo(sale.punto)}.`
      : `${escrito} trae ${pone(byte, 6)}, y con eso se acaba la letra. Los bits juntos son ${conCodigo(sale.punto)}.`;
  return antes.faltan === 0
    ? `${escrito} empieza por ${marcaVista(byte)}, así que abre una letra de ${lector.faltan + 1} bytes. Trae ${pone(byte, 6 - lector.faltan)}. ${faltan(lector.faltan)}`
    : `${escrito} sigue la letra y trae ${pone(byte, 6)}. ${faltan(lector.faltan)}`;
}

function contarUtf16(suceso: ByteLeido): string {
  const { bytes, antes, sale } = suceso;
  const [bajo = 0, alto = 0] = bytes;
  const unidad = `${bytesEscritos(bytes)} es la unidad \`${enHex((alto << 8) | bajo, 4)}\``;
  if (esLetra(sale))
    return antes.faltan === 0
      ? `${unidad}: ${conCodigo(sale.punto)}.`
      : `${unidad}, la segunda mitad del par. Las dos juntas son ${conCodigo(sale.punto)}.`;
  if (sale === null) return `${unidad}, la primera mitad de un par. Falta la otra.`;
  return antes.faltan === 0
    ? `${unidad}, la segunda mitad de un par que no ha empezado.${seSustituye(suceso)}`
    : `Tocaba la segunda mitad de un par, y ${unidad}.${seSustituye(suceso)}${otraVez(suceso)}`;
}

function contarLectura(suceso: ByteLeido): string {
  switch (suceso.linea.codificacion) {
    case 'utf-8':
      return contarUtf8(suceso);
    case 'utf-16-le':
      return contarUtf16(suceso);
    case 'latin-1':
      return esLetra(suceso.sale)
        ? `${bytesEscritos(suceso.bytes)} es ${conCodigo(suceso.sale.punto)}. En Latin-1 cada byte es una letra, sea el que sea.`
        : '';
  }
}

function contarParada(parada: Parada): string {
  if (parada.clase === 'no-se-puede-escribir') {
    const { punto, codificacion, perdidos, habia } = parada;
    const motivo =
      codificacion === 'latin-1'
        ? `${conCodigo(punto)}, no está en Latin-1, que acaba en U+00FF`
        : `${codigoDe(punto)} es la mitad de un par de UTF-16, y no se puede escribir sola`;
    const queda = `\`b\` ${habia ? 'se queda como estaba' : 'no llega a existir'}.`;
    const seTiran =
      perdidos === 1
        ? 'El byte que llevaba escrito se pierde, y '
        : perdidos > 1
          ? `Los ${perdidos} bytes que llevaba escritos se pierden, y `
          : '';
    return `Python se para con un \`UnicodeEncodeError\`: ${motivo}. ${seTiran}${queda}`;
  }
  return parada.leido.motivo === 'mas-alla-del-final'
    ? 'Aquí se corta la simulación. Escrito en C, seguiría leyendo bytes que no son suyos, y eso es comportamiento indefinido.'
    : 'Python se para con un `UnicodeDecodeError`, y `t` se queda como estaba.';
}

const FORMAS: Readonly<Record<Forma, string>> = {
  NFC: 'NFC junta cada letra con sus acentos en un solo punto, casi siempre que existe ese punto',
  NFD: 'NFD separa cada letra de sus acentos',
};

const LARGO_DE_MUESTRA = 40;

/** El texto entre comillas, o que no hay ninguno. Muy largo, se corta. */
export function textoEscrito(puntos: readonly number[]): string {
  if (puntos.length === 0) return 'un texto vacío';
  const muestra = puntos.slice(0, LARGO_DE_MUESTRA);
  return `«${escribirPuntos(muestra)}${puntos.length > muestra.length ? '…' : ''}»`;
}

function contar(suceso: SucesoDeTexto): string {
  switch (suceso.tipo) {
    case 'punto-escrito':
      return contarEscrito(suceso);
    case 'escrito':
      return suceso.cuantos === 0
        ? 'No hay nada que escribir: `b` se queda sin bytes.'
        : `\`b\` tiene ya ${cuantos(suceso.cuantos, 'byte', 'bytes')}.`;
    case 'byte-leido':
      return contarLectura(suceso);
    case 'se-acaban': {
      const { linea, sale } = suceso;
      const sustituye = linea.alFallar === 'sustituir' ? ' En su sitio se pone un U+FFFD.' : '';
      return `${sale.motivo === null ? '' : porQue(sale.motivo, 0)}${sustituye}`;
    }
    case 'leido': {
      const { texto, fallos } = suceso;
      const mal =
        fallos === 0 ? '' : ` ${cuantos(fallos, 'trozo no se podía leer', 'trozos no se podían leer')}.`;
      return `\`t\` es ${textoEscrito(texto)}, con ${cuantos(texto.length, 'punto', 'puntos')}.${mal}`;
    }
    case 'parado':
      return contarParada(suceso.parada);
    case 'cortado':
      return suceso.desde === 0
        ? 'No se quita ningún byte.'
        : `${suceso.desde === 1 ? 'Se pierde el primer byte' : `Se pierden los ${suceso.desde} primeros bytes`}. ${quedan(suceso.quedan)}`;
    case 'normalizado': {
      const { forma, antes, despues } = suceso;
      return antes.length === despues.length
        ? `${FORMAS[forma]}. Aquí no cambia cuántos puntos hay: ${antes.length}.`
        : `${FORMAS[forma]}. ${cuantos(antes.length, 'punto pasa', 'puntos pasan')} a ser ${despues.length}.`;
    }
    case 'entrada-cambiada':
      return suceso.entrada.clase === 'texto'
        ? `El programa empieza ahora con ${suceso.entrada.texto === '' ? 'un texto vacío' : textoEscrito(puntosDe(suceso.entrada.texto))}.`
        : suceso.entrada.bytes.length === 0
          ? 'El programa empieza ahora sin ningún byte.'
          : `El programa empieza ahora con los bytes ${bytesEscritos(suceso.entrada.bytes)}.`;
    case 'linea-cambiada':
      return `La línea dice ahora \`${escribirLinea(suceso.linea)}\`. El programa vuelve a empezar.`;
    case 'bit-cambiado':
      return `El bit ${suceso.bit} de \`b[${suceso.byte}]\` cambia, y el byte pasa a ser ${bytesEscritos([suceso.valor])}.`;
    case 'desde-el-principio':
      return 'El programa vuelve a empezar.';
    case 'no-procede':
      return suceso.motivo;
  }
}

export const narrar = (suceso: SucesoDeTexto): Narracion => ({
  texto: contar(suceso),
  ...(suceso.piezas === undefined ? {} : { piezas: suceso.piezas }),
});

/* Las acciones ------------------------------------------------------------------------------------ */

const COMO_FALLA: Readonly<Record<AlFallar, string>> = {
  sustituir: 'Poner un U+FFFD donde no se pueda leer',
  parar: 'Pararse donde no se pueda leer',
  'sin-mirar': 'Leer sin comprobar nada',
};

function describirPaso(estado: EstadoDeTexto): string {
  const linea = estado.lineas[estado.linea];
  if (linea === undefined || estado.parada !== null) return 'No queda nada por hacer';
  if (linea.clase === 'escribe') {
    const punto = estado.texto[estado.hechos];
    return punto === undefined ? `Ejecutar \`${escribirLinea(linea)}\`` : `Escribir ${nombrar(punto)}`;
  }
  if (linea.clase !== 'lee') return `Ejecutar \`${escribirLinea(linea)}\``;
  const ancho = linea.codificacion === 'utf-16-le' ? 2 : 1;
  const suyos = estado.bytes.slice(estado.hechos, estado.hechos + ancho);
  return suyos.length < ancho ? 'Acabar de leer' : `Leer ${bytesEscritos(suyos)}`;
}

const recortar = (texto: string): string => {
  const limpio = puntosDe(texto.trim());
  const muestra = escribirPuntos(limpio.slice(0, LARGO_DE_MUESTRA));
  return limpio.length > LARGO_DE_MUESTRA ? `${muestra}…` : muestra;
};

export function describir(accion: AccionDeTexto, estado: EstadoDeTexto): string {
  switch (accion.tipo) {
    case 'paso':
      return describirPaso(estado);
    case 'terminar-linea':
      return 'Ejecutar la línea entera';
    case 'reiniciar':
      return 'Volver a empezar';
    case 'escribir':
      return accion.texto === '' ? 'Empezar con un texto vacío' : `Empezar con «${recortar(accion.texto)}»`;
    case 'poner-bytes':
      return accion.texto.trim() === ''
        ? 'Empezar sin ningún byte'
        : `Empezar con los bytes «${recortar(accion.texto)}»`;
    case 'cambiar-codificacion':
      return `En la línea ${accion.linea + 1}, usar ${NOMBRES_DE_CODIFICACION[accion.codificacion]}`;
    case 'cambiar-fallo':
      return `${COMO_FALLA[accion.alFallar]}, en la línea ${accion.linea + 1}`;
    case 'cortar':
      return `En la línea ${accion.linea + 1}, quitar ${cuantos(accion.desde, 'byte', 'bytes')}`;
    case 'alternar-bit':
      return `Cambiar el bit ${accion.bit} de \`b[${accion.byte}]\``;
  }
}

/* Lo que recuerda el lector ----------------------------------------------------------------------- */

/** Los bits que ya han llegado, con seis puntos por cada byte que falta. */
export function bitsDelLector({ faltan: porLlegar, llevo }: Lector, primero: number): string {
  const seguian = primero < 0xe0 ? 1 : primero < 0xf0 ? 2 : 3;
  // El primero trae cinco, cuatro o tres bits. Los demás, seis cada uno.
  const llegados = 6 - seguian + 6 * (seguian - porLlegar);
  return `\`${llevo.toString(2).padStart(llegados, '0')}${' ······'.repeat(porLlegar)}\``;
}
