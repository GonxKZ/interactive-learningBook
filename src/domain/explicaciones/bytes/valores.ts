/**
 * Un valor y sus bits, en los dos sentidos, y todo lo que `<Bytes>` cuenta de ellos: qué campo es cada bit,
 * cuánto pesa, cómo se junta el valor y dónde queda cada byte en la memoria.
 *
 * Los bits se guardan en un entero grande con el byte de más peso delante. En el texto, los caracteres van uno
 * detrás de otro, y dentro de cada unidad, también el byte de más peso delante.
 */
import { corto, decodificar, exacto, redondear, sesgoDe, vecino } from './coma-flotante.ts';
import { leerDecimal, leerEntero } from './decimal.ts';
import { ENTEROS, esEntero, esFlotante, esTexto, FLOTANTES, TEXTOS } from './formatos.ts';
import type { TipoDeBytes, TipoDeTexto, TipoEntero, TipoFlotante } from './formatos.ts';
import { bytesDeTexto, tramos } from './texto.ts';
import type { Tramo } from './texto.ts';

export interface Patron {
  readonly bits: bigint;
  readonly anchura: number;
}

export type ClaseDeCampo = 'signo' | 'exponente' | 'fraccion' | 'valor' | 'marca' | 'codigo' | 'roto';

/** Bits que significan lo mismo. Cada bit está en un campo y solo en uno. */
export interface Campo {
  readonly clase: ClaseDeCampo;
  /** Detrás de «Bit 7,»: «el signo», «del exponente». Vacío si no hay nada que distinguir. */
  readonly nombre: string;
  readonly mascara: bigint;
}

/** Una parte del valor y los bits de los que sale. */
export interface Termino {
  readonly clase: ClaseDeCampo;
  readonly texto: string;
  readonly nombre: string;
  readonly detalle: string;
  readonly mascara: bigint;
}

export interface Lectura {
  /** Con las cifras justas y como lo escribe JavaScript: «0.1», «-Infinity». Lo pasa al español `enEspanol`. */
  readonly valor: string;
  /** Todas las cifras de lo que de verdad se guarda, si no son esas. */
  readonly exacto: string | null;
  readonly campos: readonly Campo[];
  readonly terminos: readonly Termino[];
  /** Cómo se juntan los términos para dar el valor. */
  readonly union: '+' | '×' | '';
  /** Los bits que se podrían quitar sin que cambiara nada: los de la izquierda o los que siguen al signo. */
  readonly relleno: bigint;
  readonly nota: string;
}

export type OrdenDeBytes = 'little' | 'big';

export const MAXIMO_DE_BYTES = 16;
/** Las 55 del 0,1 de 64 bits tienen que verse enteras. Lo que pase de aquí se corta mucho antes. */
const CIFRAS_EXACTAS = 60;
const CIFRAS_SI_SE_CORTA = 30;
/** En la regla los números van uno encima de otro, y en un teléfono tienen que caber en una línea. */
const CIFRAS_DE_LA_REGLA = 28;
const CIFRAS_DE_LA_REGLA_SI_SE_CORTA = 20;
const CIFRAS_DE_LA_FRACCION = 12;

const SUPERINDICES: Readonly<Record<string, string>> = {
  '-': '⁻',
  0: '⁰',
  1: '¹',
  2: '²',
  3: '³',
  4: '⁴',
  5: '⁵',
  6: '⁶',
  7: '⁷',
  8: '⁸',
  9: '⁹',
};
const potencia = (base: number, exponente: number) =>
  `${base}${String(exponente).replace(/[-\d]/gu, (cifra) => SUPERINDICES[cifra] ?? '')}`;

const plural = (cuantos: number, uno: string, varios = `${uno}s`) =>
  `${cuantos} ${cuantos === 1 ? uno : varios}`;

/** «−1.234,5 × 10⁻⁷» para lo que JavaScript escribe «-1234.5e-7»: coma, millares con punto y el signo menos. */
export function enEspanol(plano: string): string {
  const [mantisa = '', exponente] = plano.replace('-', '−').replace('Infinity', 'infinito').split('e');
  const [enteras = '', decimales] = mantisa.split('.');
  const conMillares = enteras.replace(/(?<=\d)(?=(?:\d{3})+$)/gu, '.');
  const cifras = decimales === undefined ? conMillares : `${conMillares},${decimales}`;
  if (exponente === undefined) return cifras;
  const diez = potencia(10, Number(exponente.replace('−', '-')));
  return /^−?1$/u.test(cifras) ? cifras.replace('1', diez) : `${cifras} ×\u00a0${diez}`;
}

/**
 * Lo que ha escrito una persona, como se escribe en el libro: «1e-45» es 10⁻⁴⁵ y «1024», 1.024. Lo que no es un
 * número decimal, o ya lleva sus puntos de millar, se queda igual.
 */
export function bienEscrito(escrito: string): string {
  const plano = escrito.trim().replace('−', '-').replace(',', '.').toLowerCase();
  const conMillares = /\.\d{3}$/u.test(escrito);
  return !conMillares && /^-?\d+(?:\.\d+)?(?:e[+-]?\d+)?$/u.test(plano) ? enEspanol(plano) : escrito;
}

/** Con todas sus cifras si no pasan de `maximo`; si pasan, solo con `corte`. */
function hasta(mantisa: bigint, exponente: number, maximo: number, corte: number): string {
  const todas = exacto(mantisa, exponente, maximo);
  return todas.includes('…') ? exacto(mantisa, exponente, corte) : todas;
}

/** Tantos unos seguidos, desde el bit `desde`. */
const unos = (cuantos: number, desde = 0) => ((1n << BigInt(cuantos)) - 1n) << BigInt(desde);
const longitud = (valor: bigint) => (valor === 0n ? 0 : valor.toString(2).length);

// — De lo escrito a los bits ————————————————————————————————————————————————————————————

function limites(tipo: TipoEntero): { minimo: bigint; maximo: bigint } {
  const { anchura, conSigno } = ENTEROS[tipo];
  return conSigno
    ? { minimo: -(1n << BigInt(anchura - 1)), maximo: unos(anchura - 1) }
    : { minimo: 0n, maximo: unos(anchura) };
}

const anchuraDe = (tipo: TipoEntero | TipoFlotante) =>
  esEntero(tipo) ? ENTEROS[tipo].anchura : 1 + FLOTANTES[tipo].exponente + FLOTANTES[tipo].fraccion;

const ESPECIAL = /^([+−-]?)(?:(nan)|inf(?:init[yo])?|∞)$/iu;

function patronFlotante(tipo: TipoFlotante, escrito: string): bigint | null {
  const formato = FLOTANTES[tipo];
  const [especial, signo = '', nan] = ESPECIAL.exec(escrito) ?? [];
  if (especial !== undefined) {
    const lleno = unos(formato.exponente, formato.fraccion);
    if (nan !== undefined) return lleno | (1n << BigInt(formato.fraccion - 1));
    return /[−-]/u.test(signo) ? lleno | (1n << BigInt(formato.exponente + formato.fraccion)) : lleno;
  }
  const decimal = leerDecimal(escrito);
  return decimal === null ? null : redondear(decimal, formato);
}

/** Los bits con los que se guarda lo escrito, o por qué no se puede. */
export function patronDe(tipo: TipoDeBytes, escrito: string): Patron | { readonly error: string } {
  if (esTexto(tipo)) {
    const bytes = bytesDeTexto(tipo, escrito);
    if (bytes === null) return { error: 'El texto lleva media pareja de UTF-16, que no es ningún carácter.' };
    if (bytes.length === 0) return { error: 'Falta el texto.' };
    if (bytes.length > MAXIMO_DE_BYTES)
      return { error: `Ocupa ${bytes.length} bytes y aquí caben ${MAXIMO_DE_BYTES}.` };
    return { bits: bytes.reduce((bits, byte) => (bits << 8n) | BigInt(byte), 0n), anchura: 8 * bytes.length };
  }
  const limpio = escrito.trim();
  if (limpio === '') return { error: 'Falta el número.' };
  const anchura = anchuraDe(tipo);
  if (esFlotante(tipo)) {
    const bits = patronFlotante(tipo, limpio);
    return bits === null ? { error: `«${limpio}» no es un número.` } : { bits, anchura };
  }
  const valor = leerEntero(limpio);
  if (valor === null) return { error: `«${limpio}» no es un número entero.` };
  const { minimo, maximo } = limites(tipo);
  if (valor < minimo || valor > maximo) {
    const [cual, desde, hasta] = [valor, minimo, maximo].map((uno) => enEspanol(String(uno)));
    return { error: `${cual ?? ''} no cabe en ${tipo}, que va de ${desde ?? ''} a ${hasta ?? ''}.` };
  }
  return { bits: BigInt.asUintN(anchura, valor), anchura };
}

// — De los bits al valor ————————————————————————————————————————————————————————————————

function terminosDeEntero(bits: bigint, anchura: number, conSigno: boolean): readonly Termino[] {
  // Hasta 16 bits se suman uno a uno. Con más, la suma no se podría leer y se hace byte a byte.
  const paso = anchura > 16 ? 8 : 1;
  const terminos: Termino[] = [];
  for (let desde = anchura - paso; desde >= 0; desde -= paso) {
    const mascara = unos(paso, desde);
    const trozo = (bits & mascara) >> BigInt(desde);
    if (trozo === 0n) continue;
    const primero = conSigno && desde === anchura - paso;
    const cuantos = primero ? BigInt.asIntN(paso, trozo) : trozo;
    const cifras = enEspanol(String(paso === 1 ? cuantos << BigInt(desde) : cuantos));
    terminos.push({
      clase: cuantos < 0n ? 'signo' : 'valor',
      texto: paso === 1 || desde === 0 ? cifras : `${cifras} × ${potencia(2, desde)}`,
      nombre: paso === 1 ? `bit ${desde}` : `bits ${desde + 7} a ${desde}`,
      detalle: '',
      mascara,
    });
  }
  if (terminos.length > 0) return terminos;
  return [{ clase: 'valor', texto: '0', nombre: 'ningún bit a 1', detalle: '', mascara: unos(anchura) }];
}

function notaDeEntero(tipo: TipoEntero, valor: bigint, sobran: number): string {
  const { anchura, conSigno } = ENTEROS[tipo];
  const { minimo, maximo } = limites(tipo);
  if (valor === 0n) return 'Todos los bits están a 0.';
  if (valor === maximo) return `Es el mayor que cabe en ${tipo}.`;
  if (valor === minimo) return `Es el menor que cabe en ${tipo}.`;
  if (sobran === 0) return `Usa los ${anchura} bits.`;
  const usados = anchura - sobran;
  const delSigno = conSigno ? (usados === 1 ? ', el del signo' : ' con el del signo') : '';
  const cifra = valor < 0n ? 'uno' : 'cero';
  const donde = conSigno ? (sobran === 1 ? 'que lo sigue' : 'que lo siguen') : 'de la izquierda';
  const cuales = sobran === 1 ? `el ${cifra}` : `los ${plural(sobran, cifra)}`;
  const queHacen =
    valor < 0n
      ? sobran === 1
        ? 'lo repite'
        : 'lo repiten'
      : `no ${sobran === 1 ? 'cambia' : 'cambian'} el valor`;
  return `Le ${usados === 1 ? 'basta' : 'bastan'} ${plural(usados, 'bit')}${delSigno}: ${cuales} ${donde} ${queHacen}.`;
}

function leerEnteroDe(tipo: TipoEntero, bits: bigint): Lectura {
  const { anchura, conSigno } = ENTEROS[tipo];
  const valor = conSigno ? BigInt.asIntN(anchura, bits) : bits;
  const usados = longitud(valor < 0n ? ~valor : valor) + (conSigno ? 1 : 0);
  const sobran = anchura - usados;
  const campos: readonly Campo[] = conSigno
    ? [
        { clase: 'signo', nombre: 'el del signo', mascara: unos(1, anchura - 1) },
        { clase: 'valor', nombre: '', mascara: unos(anchura - 1) },
      ]
    : [{ clase: 'valor', nombre: '', mascara: unos(anchura) }];
  return {
    valor: String(valor),
    exacto: null,
    campos,
    terminos: terminosDeEntero(bits, anchura, conSigno),
    union: '+',
    relleno: unos(sobran, anchura - sobran - (conSigno ? 1 : 0)),
    nota: notaDeEntero(tipo, valor, sobran),
  };
}

function leerFlotante(tipo: TipoFlotante, bits: bigint): Lectura {
  const formato = FLOTANTES[tipo];
  const { clase, negativo, guardado, fraccion, mantisa, exponente } = decodificar(bits, formato);
  const signo = unos(1, formato.exponente + formato.fraccion);
  const delExponente = unos(formato.exponente, formato.fraccion);
  const deLaFraccion = unos(formato.fraccion);
  const valor = corto(bits, formato);
  const visibles = hasta(mantisa, exponente, CIFRAS_EXACTAS, CIFRAS_SI_SE_CORTA);
  const justo = `${negativo ? '-' : ''}${visibles}`;
  const finito = clase !== 'nan' && clase !== 'infinito';

  const elSigno: Termino = {
    clase: 'signo',
    texto: negativo ? '−1' : '+1',
    nombre: 'signo',
    detalle: negativo ? '1' : '0',
    mascara: signo,
  };
  const especial = (texto: string, nombre: string, fraccion: string): Termino => ({
    clase: 'exponente',
    texto,
    nombre,
    detalle: `exponente a unos y ${fraccion}`,
    mascara: delExponente | deLaFraccion,
  });
  const terminos: readonly Termino[] =
    clase === 'nan'
      ? [especial('NaN', 'no es un número', 'algún uno en la fracción')]
      : clase === 'infinito'
        ? [elSigno, especial('∞', 'infinito', 'fracción a cero')]
        : [
            elSigno,
            {
              clase: 'exponente',
              texto: potencia(2, exponente + formato.fraccion),
              nombre: 'exponente',
              detalle: `${Math.max(1, guardado)} − ${sesgoDe(formato)}`,
              mascara: delExponente,
            },
            {
              clase: 'fraccion',
              texto: enEspanol(exacto(mantisa, -formato.fraccion, CIFRAS_DE_LA_FRACCION)),
              nombre: 'fracción',
              detalle: `${guardado > 0 ? 1 : 0} + ${enEspanol(String(fraccion))}/${potencia(2, formato.fraccion)}`,
              mascara: deLaFraccion,
            },
          ];
  const notas: Readonly<Record<typeof clase, string>> = {
    cero: negativo ? 'Es el cero negativo. Al compararlo con el 0 sale igual.' : 'Todos los bits están a 0.',
    subnormal:
      'Es subnormal: con el exponente a cero, la potencia ya no baja más y la fracción va sin el 1 delante.',
    normal: `De aquí al siguiente ${tipo} hay ${enEspanol(exacto(1n, exponente, 3))}.`,
    infinito: 'Aquí se llega al pasar del mayor número que cabe, o al dividir entre 0.',
    nan: 'No es ningún número. Sale al dividir 0 entre 0, y no es igual a nada, ni siquiera a sí mismo.',
  };
  return {
    valor,
    exacto: finito && justo !== valor ? justo : null,
    campos: [
      { clase: 'signo', nombre: 'el signo', mascara: signo },
      { clase: 'exponente', nombre: 'del exponente', mascara: delExponente },
      { clase: 'fraccion', nombre: 'de la fracción', mascara: deLaFraccion },
    ],
    terminos,
    union: '×',
    relleno: 0n,
    nota: notas[clase],
  };
}

// — Texto ———————————————————————————————————————————————————————————————————————————————

const nombreDe = (codigo: number) => `U+${codigo.toString(16).toUpperCase().padStart(4, '0')}`;

/** Un carácter que se pueda ver, o nada si no tiene dibujo. */
function dibujoDe(codigo: number): string {
  if (codigo === 0x20) return '␣';
  if (codigo < 0x20) return String.fromCodePoint(0x2400 + codigo);
  if (codigo === 0x7f) return '␡';
  const caracter = String.fromCodePoint(codigo);
  if (/[\p{C}\p{Z}]/u.test(caracter)) return '';
  return /\p{M}/u.test(caracter) ? `◌${caracter}` : caracter;
}

interface TramoConBits extends Tramo {
  readonly mascara: bigint;
  /** Los bits que solo marcan, ya en su sitio dentro del patrón. */
  readonly deMarca: bigint;
}

function tramosDe(tipo: TipoDeTexto, { bits, anchura }: Patron): readonly TramoConBits[] {
  const lugar = (byte: number) => anchura - 8 * (byte + 1);
  const bytes = Array.from({ length: anchura / 8 }, (_, byte) =>
    Number((bits >> BigInt(lugar(byte))) & 0xffn),
  );
  return tramos(tipo, bytes).map((tramo) => ({
    ...tramo,
    mascara: unos(8 * tramo.cuantos, lugar(tramo.desde + tramo.cuantos - 1)),
    deMarca: tramo.marcas.reduce(
      (todas, marca, byte) => todas | (BigInt(marca) << BigInt(lugar(tramo.desde + byte))),
      0n,
    ),
  }));
}

/** Los bits del código, del de menos peso al de más. */
function bitsDelCodigo({ mascara, deMarca }: TramoConBits): readonly number[] {
  const bits: number[] = [];
  for (let bit = 0; mascara >> BigInt(bit) > 0n; bit += 1) {
    if (((mascara & ~deMarca) >> BigInt(bit)) & 1n) bits.push(bit);
  }
  return bits;
}

function notaDeTexto(tipo: TipoDeTexto, leidos: readonly TramoConBits[]): string {
  if (leidos.some(({ codigo }) => codigo === null))
    return 'Hay bytes que no forman ningún carácter. Al leerlos se pone � en su lugar.';
  const largos = leidos.some(({ cuantos }) => cuantos > TEXTOS[tipo]);
  if (tipo === 'utf8')
    return largos
      ? 'Los bits de marca dicen dónde empieza cada carácter y cuántos bytes ocupa. Los demás dicen cuál es.'
      : 'Cada carácter ocupa un byte, el mismo que en ASCII.';
  return largos
    ? 'Lo que pasa de U+FFFF ocupa dos unidades de 16 bits, y los bits de marca dicen cuál es la primera.'
    : 'Cada carácter ocupa una unidad de 16 bits.';
}

function leerTexto(tipo: TipoDeTexto, patron: Patron): Lectura {
  const leidos = tramosDe(tipo, patron);
  const juntar = (elegir: (tramo: TramoConBits) => bigint) =>
    leidos.reduce((todas, tramo) => todas | elegir(tramo), 0n);
  const campos: readonly Campo[] = [
    { clase: 'marca', nombre: 'de marca', mascara: juntar(({ deMarca }) => deMarca) },
    {
      clase: 'codigo',
      nombre: 'del código',
      mascara: juntar(({ codigo, mascara, deMarca }) => (codigo === null ? 0n : mascara & ~deMarca)),
    },
    {
      clase: 'roto',
      nombre: 'suelto',
      mascara: juntar(({ codigo, mascara }) => (codigo === null ? mascara : 0n)),
    },
  ];
  return {
    valor: leidos.map(({ codigo }) => String.fromCodePoint(codigo ?? 0xfffd)).join(''),
    exacto: null,
    campos: campos.filter(({ mascara }) => mascara > 0n),
    terminos: leidos.map(({ codigo, cuantos, mascara }) => ({
      clase: codigo === null ? 'roto' : 'codigo',
      texto: codigo === null ? '\ufffd' : dibujoDe(codigo),
      nombre: codigo === null ? 'ningún carácter' : nombreDe(codigo),
      detalle: plural(cuantos, 'byte'),
      mascara,
    })),
    union: '',
    // En una pareja de UTF-16 los bits no son el código, sino lo que pasa de U+FFFF: ningún cero sobra.
    relleno: juntar((tramo) =>
      tramo.codigo === null || (tramo.codigo > 0xffff && tipo === 'utf16')
        ? 0n
        : bitsDelCodigo(tramo)
            .slice(longitud(BigInt(tramo.codigo)))
            .reduce((todos, bit) => todos | (1n << BigInt(bit)), 0n),
    ),
    nota: notaDeTexto(tipo, leidos),
  };
}

export function leerPatron(tipo: TipoDeBytes, patron: Patron): Lectura {
  if (esTexto(tipo)) return leerTexto(tipo, patron);
  return esEntero(tipo) ? leerEnteroDe(tipo, patron.bits) : leerFlotante(tipo, patron.bits);
}

// — Bit a bit ———————————————————————————————————————————————————————————————————————————

function pesoEnTexto(tipo: TipoDeTexto, tramo: TramoConBits, bit: number): string {
  const { codigo, cuantos, deMarca, mascara } = tramo;
  if (codigo === null) return 'Este byte no forma ningún carácter.';
  if (((deMarca >> BigInt(bit)) & 1n) === 0n)
    return `Pesa ${enEspanol(String(2 ** bitsDelCodigo(tramo).indexOf(bit)))} en ${nombreDe(codigo)}.`;
  const enElPrimero = mascara >> BigInt(bit + (8 * TEXTOS[tipo] - (bit % (8 * TEXTOS[tipo])))) === 0n;
  if (tipo === 'utf16')
    return enElPrimero
      ? '110110 dice que es la primera de dos unidades.'
      : '110111 dice que es la segunda de dos unidades.';
  if (!enElPrimero) return 'Un byte que empieza por 10 sigue al anterior.';
  return cuantos === 1
    ? 'Un 0 delante dice que el carácter ocupa un solo byte.'
    : `Los unos seguidos dicen que el carácter ocupa ${cuantos} bytes.`;
}

function pesoEnNumero(tipo: TipoEntero | TipoFlotante, bit: number): string {
  if (esEntero(tipo)) {
    const { anchura, conSigno } = ENTEROS[tipo];
    const peso = 1n << BigInt(bit);
    return `Pesa ${enEspanol(String(conSigno && bit === anchura - 1 ? -peso : peso))}.`;
  }
  const { exponente, fraccion } = FLOTANTES[tipo];
  if (bit === exponente + fraccion) return 'Un 1 lo hace negativo.';
  if (bit >= fraccion) return `Pesa ${enEspanol(String(2 ** (bit - fraccion)))}.`;
  const lugar = fraccion - bit;
  return lugar > 10 ? `Pesa ${potencia(2, -lugar)}.` : `Pesa 1/${enEspanol(String(2 ** lugar))}.`;
}

/** Qué es un bit, cuánto pesa y qué valdría todo si ese bit fuera el otro. */
export function explicarBit(tipo: TipoDeBytes, patron: Patron, bit: number): string {
  const { bits, anchura } = patron;
  const campo = leerPatron(tipo, patron).campos.find(({ mascara }) => (mascara >> BigInt(bit)) & 1n);
  const nombre = campo === undefined || campo.nombre === '' ? '' : `, ${campo.nombre}`;
  const otro = { bits: bits ^ (1n << BigInt(bit)), anchura };
  const alReves = `Si fuera ${(bits >> BigInt(bit)) & 1n ? 0 : 1},`;
  if (!esTexto(tipo)) {
    const valor = enEspanol(leerPatron(tipo, otro).valor);
    return `Bit ${bit}${nombre}. ${pesoEnNumero(tipo, bit)} ${alReves} el valor sería ${valor}.`;
  }
  const porUnidad = 8 * TEXTOS[tipo];
  const unidad = `${tipo === 'utf8' ? 'del byte' : 'de la unidad'} ${Math.floor((anchura - 1 - bit) / porUnidad)}`;
  const tramo = tramosDe(tipo, patron).find(({ mascara }) => (mascara >> BigInt(bit)) & 1n);
  const peso = tramo === undefined ? '' : pesoEnTexto(tipo, tramo, bit);
  const leido = tramosDe(tipo, otro)
    .map(({ codigo }) => (codigo === null ? '\ufffd' : dibujoDe(codigo) || nombreDe(codigo)))
    .join('');
  return `Bit ${bit % porUnidad} ${unidad}${nombre}. ${peso} ${alReves} se leería «${leido}».`;
}

// — En la memoria ———————————————————————————————————————————————————————————————————————

/** A cuántos bytes del principio queda en la memoria el byte número `byte`, contados desde el de más peso. */
export function enMemoria(tipo: TipoDeBytes, bytes: number, orden: OrdenDeBytes, byte: number): number {
  if (orden === 'big') return byte;
  const unidad = esTexto(tipo) ? TEXTOS[tipo] : bytes;
  const dentro = byte % unidad;
  return byte - dentro + (unidad - 1 - dentro);
}

/** Los tipos numéricos que leen esa misma cantidad de bits, con el propio entre ellos. */
export function mismaAnchura(tipo: TipoDeBytes): readonly (TipoEntero | TipoFlotante)[] {
  if (esTexto(tipo)) return [];
  const numericos = [...Object.keys(ENTEROS), ...Object.keys(FLOTANTES)];
  return numericos.filter(
    (otro): otro is TipoEntero | TipoFlotante =>
      (esEntero(otro) || esFlotante(otro)) && anchuraDe(otro) === anchuraDe(tipo),
  );
}

/** El entero que mide la mitad, con signo si este lo tiene. `null` si no lo hay. */
export function mitadDe(tipo: TipoDeBytes): TipoEntero | null {
  if (!esEntero(tipo)) return null;
  const mitad = `${tipo.replace(/\d+$/u, '')}${ENTEROS[tipo].anchura / 2}`;
  return esEntero(mitad) ? mitad : null;
}

/** Los bits de abajo: lo que queda al guardar un entero en un tipo que mide la mitad. */
export function mitadDeAbajo({ bits, anchura }: Patron): Patron {
  return { bits: BigInt.asUintN(anchura / 2, bits), anchura: anchura / 2 };
}

/** El siguiente número que tiene patrón, o el anterior. `null` si no hay más o si no es de coma flotante. */
export function alLado(tipo: TipoDeBytes, { bits, anchura }: Patron, sentido: 1 | -1): Patron | null {
  const otro = esFlotante(tipo) ? vecino(bits, FLOTANTES[tipo], sentido) : null;
  return otro === null ? null : { bits: otro, anchura };
}

// — Los números de al lado ——————————————————————————————————————————————————————————————

export interface Marca {
  readonly clase: 'siguiente' | 'guardado' | 'escrito' | 'anterior';
  readonly texto: string;
  /** Su sitio en la recta: 0 es el anterior y 1, el siguiente. */
  readonly altura: number;
}

/** Con cuántos bits se calcula el sitio del número escrito. */
const DETALLE = 40;

/**
 * El número que se guarda entre los dos que tiene más cerca y, si no es ese exactamente, el que se había
 * escrito. De mayor a menor. Vacía si el número o alguno de sus vecinos no es finito.
 */
export function regla(tipo: TipoFlotante, { bits }: Patron, escrito: string | null): readonly Marca[] {
  const formato = FLOTANTES[tipo];
  const sitios = [vecino(bits, formato, 1), bits, vecino(bits, formato, -1)].flatMap((patron) => {
    const numero = patron === null ? null : decodificar(patron, formato);
    return numero === null || numero.clase === 'nan' || numero.clase === 'infinito' ? [] : [numero];
  });
  const [siguiente, guardado, anterior] = sitios;
  if (siguiente === undefined || guardado === undefined || anterior === undefined) return [];

  // Los tres, contados en unidades del hueco más pequeño, son enteros.
  const unidad = Math.min(...sitios.map(({ exponente }) => exponente));
  const contar = ({ negativo, mantisa, exponente }: (typeof sitios)[number]) =>
    (negativo ? -mantisa : mantisa) << BigInt(exponente - unidad);
  const abajo = contar(anterior);
  const tamano = contar(siguiente) - abajo;
  const marca = (clase: Marca['clase'], numero: (typeof sitios)[number]): Marca => ({
    clase,
    texto: enEspanol(
      `${numero.negativo ? '-' : ''}${hasta(numero.mantisa, numero.exponente, CIFRAS_DE_LA_REGLA, CIFRAS_DE_LA_REGLA_SI_SE_CORTA)}`,
    ),
    altura: Number(contar(numero) - abajo) / Number(tamano),
  });
  const marcas = [marca('siguiente', siguiente), marca('guardado', guardado), marca('anterior', anterior)];

  const decimal = escrito === null ? null : leerDecimal(escrito);
  if (escrito === null || decimal === null || Math.abs(decimal.escala) > 2000) return marcas;
  const cifras = decimal.negativo ? -decimal.cifras : decimal.cifras;
  const arriba = (cifras * 10n ** BigInt(Math.max(0, decimal.escala))) << BigInt(Math.max(0, -unidad));
  const entre = (10n ** BigInt(Math.max(0, -decimal.escala))) << BigInt(Math.max(0, unidad));
  if (arriba === contar(guardado) * entre) return marcas;
  const sitio = ((arriba - abajo * entre) << BigInt(DETALLE)) / (tamano * entre);
  const suelto: Marca = {
    clase: 'escrito',
    texto: bienEscrito(escrito),
    altura: Number(sitio) / 2 ** DETALLE,
  };
  return [...marcas, suelto].sort((una, otra) => otra.altura - una.altura);
}
