/**
 * Un punto de código y los bytes entre los que se reparte: qué hay en la mesa en cada momento, y las cuentas.
 *
 * Lo que vale cada byte y dónde cae cada bit sale siempre del número, también en las formas que la norma prohíbe.
 */

/** Lo que hay en el sitio de un byte. */
export type EnSuSitio =
  /** Ni la bandeja. O no se ha llegado ahí, o no se sabe que haga falta. */
  | 'nada'
  /** La bandeja sola: se sabe que ahí va un byte, y no ha llegado. */
  | 'falta'
  /** El byte con su marca. Sus bits están en la tira. */
  | 'vaciado'
  | 'entero'
  /** Ha llegado otro byte, que no es su continuación. */
  | { readonly ajeno: number };

export interface EstadoDelReparto {
  readonly codigo: number;
  /** Cuántos bytes se usan. Con más de los necesarios sale una forma prohibida. */
  readonly bytes: number;
  readonly sitios: readonly EnSuSitio[];
  /** Quien lee tiene los bytes y busca el número. Quien guarda hace lo contrario. */
  readonly leyendo: boolean;
  /**
   * Hasta dónde ha llegado quien guarda con las cifras: ninguna, las del número solas, esas mismas dejando a la izquierda
   * el sitio de las que faltan, todas, y todas separadas en grupos.
   */
  readonly cifras: 'ninguna' | 'las-suyas' | 'a-la-derecha' | 'todas' | 'en-grupos';
  /** Lo que va impreso en el papel del carácter y en el del número. Vacío mientras no se sabe. */
  readonly letra: string;
  readonly numero: string;
  /** La fila de la regla en la que está la pestaña. */
  readonly talla: number | null;
  /** Quien lee toma cada byte por una letra, y las marcas son para él cifras como las demás. */
  readonly sinMarcas: boolean;
  /** Los bytes ya están escritos, uno detrás de otro. */
  readonly enElArchivo: boolean;
}
export type Forma = Pick<EstadoDelReparto, 'codigo' | 'bytes'>;

/** Hasta qué número llega cada plantilla y cuántos bits le caben. Lo dice el RFC 3629, §3. */
export const PLANTILLAS = [
  { bytes: 1, hasta: 0x7f, huecos: 7, delPrimero: 7, marca: '0' },
  { bytes: 2, hasta: 0x7ff, huecos: 11, delPrimero: 5, marca: '110' },
  { bytes: 3, hasta: 0xffff, huecos: 16, delPrimero: 4, marca: '1110' },
  { bytes: 4, hasta: 0x10_ffff, huecos: 21, delPrimero: 3, marca: '11110' },
] as const;
type Plantilla = (typeof PLANTILLAS)[number];

export const plantillaDe = (bytes: number): Plantilla =>
  PLANTILLAS.find((una) => una.bytes === bytes) ?? PLANTILLAS[3];

export const bytesQueTocan = (codigo: number): number =>
  PLANTILLAS.find(({ hasta }) => codigo <= hasta)?.bytes ?? 4;

/** Unicode acaba en U+10FFFF, y los sustitutos se los reservó UTF-16. Ni unos ni otros son caracteres. */
const esCaracter = (codigo: number): boolean =>
  codigo <= 0x10_ffff && !(codigo >= 0xd800 && codigo <= 0xdfff);

export const esValido = ({ codigo, bytes }: Forma): boolean =>
  esCaracter(codigo) && bytes === bytesQueTocan(codigo);

export const comoPunto = (codigo: number): string =>
  `U+${codigo.toString(16).toUpperCase().padStart(4, '0')}`;

export interface Bit {
  /** Contado desde la derecha: el 0 es el de las unidades. */
  readonly peso: number;
  readonly valor: 0 | 1;
  /** Está ahí para completar: el número no lo necesita. */
  readonly sobra: boolean;
  /** En qué byte cae, contando desde el primero. */
  readonly byte: number;
  /** En qué casilla de ese byte, de 0 a 7 desde la izquierda. */
  readonly casilla: number;
}

/** Los bits del número, de izquierda a derecha, con el sitio que le toca a cada uno. */
export function reparto({ codigo, bytes }: Forma): readonly Bit[] {
  const { huecos, delPrimero, marca } = plantillaDe(bytes);
  const cifras = codigo.toString(2).length;
  return Array.from({ length: huecos }, (_, i): Bit => {
    const peso = huecos - 1 - i;
    const enElPrimero = i < delPrimero;
    return {
      peso,
      valor: ((codigo >>> peso) & 1) === 1 ? 1 : 0,
      sobra: peso >= cifras,
      byte: enElPrimero ? 0 : 1 + Math.floor((i - delPrimero) / 6),
      casilla: enElPrimero ? marca.length + i : 2 + ((i - delPrimero) % 6),
    };
  });
}

export const marcaDe = (bytes: number, byte: number): string =>
  byte === 0 ? plantillaDe(bytes).marca : '10';
/** Lo que pesa la primera casilla de un byte, la segunda… */
const pesoDe = (casilla: number): number => 2 ** (7 - casilla);

/** Los bytes que quedan escritos, sumando las marcas y los bits. */
export function bytesDe(estado: Forma): readonly number[] {
  const bits = reparto(estado);
  return Array.from({ length: estado.bytes }, (_, byte) => {
    const deLaMarca = Array.from(marcaDe(estado.bytes, byte), (cifra, i) => (cifra === '1' ? pesoDe(i) : 0));
    const suyos = bits.map((bit) => (bit.byte === byte && bit.valor === 1 ? pesoDe(bit.casilla) : 0));
    return [...deLaMarca, ...suyos].reduce((total, uno) => total + uno, 0);
  });
}

/** El número que llevan los bits de los primeros bytes, cuando los demás no han llegado. */
export const deLosPrimeros = (estado: Forma, cuantos: number): number =>
  reparto(estado)
    .filter(({ byte }) => byte < cuantos)
    .reduce((total, { valor }) => total * 2 + valor, 0);

const enTodos = (bytes: number, sitio: EnSuSitio): readonly EnSuSitio[] =>
  Array.from({ length: bytes }, () => sitio);

/** Un número y los bytes que se le dan, que no tienen por qué ser los que le tocan. Todo a la vista y sin repartir. */
export const conBytes = (codigo: number, bytes: number, letra = ''): EstadoDelReparto => ({
  codigo,
  bytes,
  sitios: enTodos(bytes, 'vaciado'),
  leyendo: false,
  cifras: 'en-grupos',
  letra,
  numero: comoPunto(codigo),
  talla: bytes,
  sinMarcas: false,
  enElArchivo: false,
});
export function deCaracter(caracter: string): EstadoDelReparto {
  const codigo = caracter.codePointAt(0) ?? 0;
  return conBytes(codigo, bytesQueTocan(codigo), caracter);
}
/** El mismo, con los bits de los últimos bytes en sus huecos. Si no se dice cuántos, todos. */
export const repartido = (estado: EstadoDelReparto, cuantos = estado.bytes): EstadoDelReparto => ({
  ...estado,
  sitios: estado.sitios.map((_, byte) => (byte >= estado.bytes - cuantos ? 'entero' : 'vaciado')),
});

/** Todo lo que se hace para guardar un carácter, de la letra a los bytes. */
export function guardar(caracter: string): readonly EstadoDelReparto[] {
  const todo = deCaracter(caracter);
  const { codigo, bytes } = todo;
  const sinBandejas = { ...todo, sitios: enTodos(bytes, 'nada'), talla: null };
  const leFaltan = codigo.toString(2).length < plantillaDe(bytes).huecos;
  return [
    { ...sinBandejas, cifras: 'ninguna', numero: '' },
    { ...sinBandejas, cifras: 'ninguna' },
    { ...sinBandejas, cifras: 'las-suyas' },
    { ...sinBandejas, cifras: 'las-suyas', talla: bytes },
    { ...todo, cifras: 'a-la-derecha' },

    ...(leFaltan ? [{ ...todo, cifras: 'todas' } as const] : []),
    ...(bytes > 1 ? [todo, repartido(todo, bytes - 1)] : []),
    repartido(todo),
    { ...repartido(todo), enElArchivo: true },
  ];
}

/** Lo que tiene delante quien lee: unos bytes en su sitio y nada averiguado. */
export const leyendo = (forma: Forma, ...sitios: readonly EnSuSitio[]): EstadoDelReparto => ({
  ...conBytes(forma.codigo, forma.bytes),
  sitios,
  leyendo: true,
  numero: '',
  talla: null,
});
/** Los bits de los primeros bytes, juntos en la tira, y el número que hacen. Los demás no han llegado. */
export const juntando = (forma: Forma, cuantos: number): EstadoDelReparto => ({
  ...leyendo(
    forma,
    ...Array.from({ length: forma.bytes }, (_, byte): EnSuSitio => (byte < cuantos ? 'vaciado' : 'falta')),
  ),
  numero: String(deLosPrimeros(forma, cuantos)),
});
/** Ya está el número entero, y se mira en la regla si le tocaban esos bytes. */
export const leido = (forma: Forma, letra = ''): EstadoDelReparto => ({
  ...juntando(forma, forma.bytes),
  numero: comoPunto(forma.codigo),
  talla: bytesQueTocan(forma.codigo),
  letra,
});
