/**
 * Una lambda por dentro, y lo que hace con ella cada caja de la biblioteca de GCC 15 en x86-64.
 *
 * Las medidas salen de `bits/std_function.h` y `bits/move_only_function.h`, y están comparadas con lo que
 * contesta el compilador en `pruebas/memoria-que-pide-function`.
 */

export const CAPTURAS = ['entero', 'largo', 'referencia', 'texto', 'compartido', 'unico'] as const;
export type Captura = (typeof CAPTURAS)[number];

/** Cómo se hace otra igual: copiando los bytes, con su constructor, o de ninguna manera. */
export type Copia = 'los-bytes' | 'su-constructor' | 'no-se-puede';

interface Datos {
  readonly tipo: string;
  readonly bytes: number;
  readonly alineacion: number;
  readonly copia: Copia;
}

export const DATOS: Readonly<Record<Captura, Datos>> = {
  entero: { tipo: 'int', bytes: 4, alineacion: 4, copia: 'los-bytes' },
  largo: { tipo: 'long', bytes: 8, alineacion: 8, copia: 'los-bytes' },
  referencia: { tipo: 'double&', bytes: 8, alineacion: 8, copia: 'los-bytes' },
  texto: { tipo: 'std::string', bytes: 32, alineacion: 8, copia: 'su-constructor' },
  compartido: { tipo: 'std::shared_ptr', bytes: 16, alineacion: 8, copia: 'su-constructor' },
  unico: { tipo: 'std::unique_ptr', bytes: 8, alineacion: 8, copia: 'no-se-puede' },
};

/** Lo que mide la tira de papel en la que se dibuja la lambda: lo mismo que la caja más grande. */
export const BYTES_COMO_MUCHO = 40;
/** Con más, la lista de capturas ya no cabe en un renglón. */
export const CAPTURAS_COMO_MUCHO = 5;

export interface Sitio {
  readonly desde: number;
  readonly bytes: number;
}

export interface Disposicion {
  readonly bytes: number;
  readonly alineacion: number;
  /** Uno por captura, en el mismo orden. */
  readonly sitios: readonly Sitio[];
  /** Los bytes que no son de nadie, para que lo siguiente empiece donde debe. */
  readonly rellenos: readonly Sitio[];
}

const hastaMultiplo = (bytes: number, de: number): number => Math.ceil(bytes / de) * de;

/** La norma no dice en qué orden se guardan. GCC y Clang usan el de la lista. */
export function disponer(capturas: readonly Captura[]): Disposicion {
  const sitios: Sitio[] = [];
  const rellenos: Sitio[] = [];
  let ocupados = 0;
  let alineacion = 1;
  const rellenar = (hasta: number): void => {
    if (hasta > ocupados) rellenos.push({ desde: ocupados, bytes: hasta - ocupados });
    ocupados = hasta;
  };
  for (const captura of capturas) {
    const suya = DATOS[captura];
    rellenar(hastaMultiplo(ocupados, suya.alineacion));
    sitios.push({ desde: ocupados, bytes: suya.bytes });
    ocupados += suya.bytes;
    alineacion = Math.max(alineacion, suya.alineacion);
  }
  // Un objeto vacío también mide uno, para tener una dirección propia.
  rellenar(Math.max(1, hastaMultiplo(ocupados, alineacion)));
  return { bytes: ocupados, alineacion, sitios, rellenos };
}

export const CAJAS = ['function', 'solo-mover', 'prestada'] as const;
export type Caja = (typeof CAJAS)[number];

interface DatosDeCaja {
  readonly nombre: string;
  /** Lo que mide el sitio para el objeto. */
  readonly hueco: number;
  readonly mide: number;
  /** Si exige que lo guardado se pueda copiar. */
  readonly pideCopia: boolean;
  /** Si para guardarlo dentro exige que se copie byte a byte. */
  readonly pideBytes: boolean;
}

export const DE_LA_CAJA: Readonly<Record<Caja, DatosDeCaja>> = {
  function: { nombre: 'std::function', hueco: 16, mide: 32, pideCopia: true, pideBytes: true },
  'solo-mover': {
    nombre: 'std::move_only_function',
    hueco: 24,
    mide: 40,
    pideCopia: false,
    pideBytes: false,
  },
  prestada: { nombre: 'std::function_ref', hueco: 8, mide: 16, pideCopia: false, pideBytes: false },
};

export type Destino = 'en-el-hueco' | 'en-el-monton' | 'donde-estaba' | 'en-ningun-sitio';

export interface Juicio {
  readonly seAcepta: boolean;
  readonly cabe: boolean;
  /** Si se puede llevar al hueco de la manera que quiere la caja. */
  readonly seLleva: boolean;
  readonly destino: Destino;
}

export function juzgar(capturas: readonly Captura[], caja: Caja): Juicio {
  const { hueco, pideCopia, pideBytes } = DE_LA_CAJA[caja];
  const copias = capturas.map((captura) => DATOS[captura].copia);
  const seAcepta = !pideCopia || !copias.includes('no-se-puede');
  const cabe = disponer(capturas).bytes <= hueco;
  const seLleva = !pideBytes || copias.every((copia) => copia === 'los-bytes');
  const destino: Destino = !seAcepta
    ? 'en-ningun-sitio'
    : caja === 'prestada'
      ? 'donde-estaba'
      : cabe && seLleva
        ? 'en-el-hueco'
        : 'en-el-monton';
  return { seAcepta, cabe, seLleva, destino };
}

/** Las primeras capturas que entran en el dibujo. */
export function recortar(capturas: readonly Captura[]): readonly Captura[] {
  const caben = capturas.slice(0, CAPTURAS_COMO_MUCHO);
  while (disponer(caben).bytes > BYTES_COMO_MUCHO) caben.pop();
  return caben;
}

const LETRAS = 'abcdefgh';
export const letraDe = (lugar: number): string => LETRAS.charAt(lugar);

/** Cómo se escribe entre los corchetes. */
export function escribirCaptura(captura: Captura, lugar: number): string {
  const letra = letraDe(lugar);
  if (captura === 'referencia') return `&${letra}`;
  return captura === 'unico' ? `${letra} = std::move(${letra})` : letra;
}

export const escribirLambda = (capturas: readonly Captura[]): string =>
  `[${capturas.map(escribirCaptura).join(', ')}] { … }`;

/**
 * Cómo se guarda, renglón a renglón. La caja que no se queda con la lambda necesita que esta tenga nombre: una sin él
 * desaparece en el punto y coma, y en la caja quedaría la dirección de algo que ya no está.
 */
export function escribirSentencia(capturas: readonly Captura[], caja: Caja): readonly string[] {
  const lambda = escribirLambda(capturas);
  const guardar = (que: string): string => `${DE_LA_CAJA[caja].nombre}<void()> f = ${que};`;
  return caja === 'prestada' ? [`auto lambda = ${lambda};`, guardar('lambda')] : [guardar(lambda)];
}
