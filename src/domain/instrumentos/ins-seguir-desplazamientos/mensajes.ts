/** Los bytes de la partícula del libro en FlatBuffers y en Cap'n Proto, partidos por lo que hay en cada trozo. */
export type Formato = 'flat' | 'capn';
export type Campo = 'id' | 'x' | 'y' | 'vx' | 'vy' | 'color' | 'edad' | 'masa';
/** Lo que puso quien escribió el mensaje: nada, porque es un programa que no conoce la masa, o una masa. */
export type Masa = 'sin' | '1' | '2.5';

type Papel =
  | 'raiz'
  | 'relleno'
  | 'largo-de-la-lista'
  | 'largo-de-la-tabla'
  | 'puesto'
  | 'a-la-lista'
  | 'segmentos'
  | 'palabras'
  | 'puntero'
  | 'datos'
  | 'punteros'
  | 'valor';

export interface Trozo {
  readonly desde: number;
  readonly bytes: readonly number[];
  readonly papel: Papel;
  /** De qué campo es, si es de alguno. */
  readonly campo: Campo | null;
}

interface DatosDeCampo {
  readonly campo: Campo;
  /** Con su artículo: «la edad». */
  readonly nombre: string;
  readonly clase: 'entero' | 'real';
  readonly vale: number;
  /** Lo que vale si nadie dice otra cosa. */
  readonly defecto: number;
}

/** En el orden del esquema. Los ocho ocupan cuatro bytes. */
export const CAMPOS: readonly DatosDeCampo[] = [
  { campo: 'id', nombre: 'el `id`', clase: 'entero', vale: 7, defecto: 0 },
  { campo: 'x', nombre: 'la x', clase: 'real', vale: 1.5, defecto: 0 },
  { campo: 'y', nombre: 'la y', clase: 'real', vale: -2.25, defecto: 0 },
  { campo: 'vx', nombre: 'la velocidad en x', clase: 'real', vale: 0.5, defecto: 0 },
  { campo: 'vy', nombre: 'la velocidad en y', clase: 'real', vale: 0, defecto: 0 },
  { campo: 'color', nombre: 'el color', clase: 'entero', vale: 0xffff8000, defecto: 0 },
  { campo: 'edad', nombre: 'la edad', clase: 'entero', vale: 300, defecto: 0 },
  { campo: 'masa', nombre: 'la masa', clase: 'real', vale: 1, defecto: 1 },
];

export type ConPuesto = DatosDeCampo & { readonly puesto: number };
const POR_NOMBRE = new Map<Campo, ConPuesto>(CAMPOS.map((uno, puesto) => [uno.campo, { ...uno, puesto }]));

/** Un campo, con el sitio que tiene en el esquema contando desde 0. */
export function campoDe(campo: Campo): ConPuesto {
  const suyo = POR_NOMBRE.get(campo);
  if (suyo === undefined) throw new RangeError(`No hay ningún campo «${campo}»`);
  return suyo;
}

/* — Números en bytes, con el de menos peso delante ————————————————————————————————— */

export const CADA_UNO = 4;

function enBytes(clase: DatosDeCampo['clase'], valor: number): readonly number[] {
  const vista = new DataView(new ArrayBuffer(CADA_UNO));
  if (clase === 'real') vista.setFloat32(0, valor, true);
  else vista.setUint32(0, valor, true);
  return [...new Uint8Array(vista.buffer)];
}
const de32 = (valor: number): readonly number[] => enBytes('entero', valor);
const de16 = (valor: number): readonly number[] => [valor % 256, Math.floor(valor / 256)];

/** El número que hay en esos bytes, entendido de esa manera. */
export function enNumero(bytes: readonly number[], clase: DatosDeCampo['clase'] = 'entero'): number {
  const vista = new DataView(new ArrayBuffer(CADA_UNO));
  for (const [lugar, byte] of bytes.slice(0, CADA_UNO).entries()) vista.setUint8(lugar, byte);
  return clase === 'real' ? vista.getFloat32(0, true) : vista.getUint32(0, true);
}

/** Lo que hay en un campo de Cap'n Proto: su valor y el del esquema, combinados con un XOR. Vale también para deshacerlo. */
export const conXor = (bytes: readonly number[], { clase, defecto }: DatosDeCampo): readonly number[] => {
  const suyos = enBytes(clase, defecto);
  return bytes.map((byte, lugar) => byte ^ (suyos[lugar] ?? 0));
};

/* — Los dos mensajes —————————————————————————————————————————————————————————— */

type SinSitio = Omit<Trozo, 'desde'>;
const trozo = (papel: Papel, bytes: readonly number[], campo: Campo | null = null): SinSitio => ({
  papel,
  bytes,
  campo,
});

/** Uno detrás de otro, cada uno con su sitio. */
function seguidos(trozos: readonly SinSitio[]): readonly Trozo[] {
  let desde = 0;
  return trozos.map((uno) => {
    const suyo = { ...uno, desde };
    desde += uno.bytes.length;
    return suyo;
  });
}

/** Una tabla sola, con su lista delante. Un campo que vale lo del esquema no se escribe. */
function deFlatBuffers(campos: readonly DatosDeCampo[]): readonly SinSitio[] {
  const escritos = campos.filter(({ vale, defecto }) => vale !== defecto);
  // Los últimos, si faltan, no salen ni en la lista.
  const enLaLista = campos.slice(0, campos.findLastIndex(({ vale, defecto }) => vale !== defecto) + 1);
  const lista = 4 + 2 * enLaLista.length;
  const relleno = (CADA_UNO - (lista % CADA_UNO)) % CADA_UNO;
  return [
    trozo('raiz', de32(CADA_UNO + relleno + lista)),
    ...(relleno === 0
      ? []
      : [
          trozo(
            'relleno',
            Array.from({ length: relleno }, () => 0),
          ),
        ]),
    trozo('largo-de-la-lista', de16(lista)),
    trozo('largo-de-la-tabla', de16(CADA_UNO * (1 + escritos.length))),
    ...enLaLista.map((uno) => trozo('puesto', de16(CADA_UNO * (1 + escritos.indexOf(uno))), uno.campo)),
    trozo('a-la-lista', de32(lista)),
    ...escritos.map((uno) => trozo('valor', enBytes(uno.clase, uno.vale), uno.campo)),
  ];
}

/** Un segmento con una estructura, y cada campo siempre en su sitio. */
function deCapnProto(campos: readonly DatosDeCampo[], conMasa: boolean): readonly SinSitio[] {
  const palabras = (CADA_UNO * campos.length) / 8;
  return [
    trozo('segmentos', de32(0)),
    trozo('palabras', de32(1 + palabras)),
    trozo('puntero', de32(0)),
    trozo('datos', de16(palabras)),
    trozo('punteros', de16(0)),
    ...campos.map((uno) => {
      const bytes = conXor(enBytes(uno.clase, uno.vale), uno);
      return uno.campo === 'masa' && !conMasa ? trozo('relleno', bytes) : trozo('valor', bytes, uno.campo);
    }),
  ];
}

export function mensaje(formato: Formato, masa: Masa): readonly Trozo[] {
  const campos = CAMPOS.map((uno) => (uno.campo === 'masa' && masa === '2.5' ? { ...uno, vale: 2.5 } : uno));
  return seguidos(formato === 'flat' ? deFlatBuffers(campos) : deCapnProto(campos, masa !== 'sin'));
}
