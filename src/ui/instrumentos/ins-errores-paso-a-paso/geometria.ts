/** Dónde va cada cosa en el dibujo de los errores de memoria. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import {
  autorDe,
  leerByte,
  leerCabecera,
  listasConBloques,
  tamanoDeBloque,
} from '#dominio/instrumentos/ins-errores-paso-a-paso/glibc.ts';
import type { Estado, Objeto } from '#dominio/instrumentos/ins-errores-paso-a-paso/maquina.ts';
import type { Programa } from '#dominio/instrumentos/ins-errores-paso-a-paso/programa.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import { autoriaDe, distanciaDe, duenosDe, historiaDe, primerError } from './historia.ts';
import type { Autoria } from './historia.ts';

const PALABRA = 8;

const hex = (numero: number): string => numero.toString(16);
/** Contada desde el principio del montón, como en las fichas. */
const direccionDe = (en: number): string => `0x${hex(en)}`;

const idDeBloque = (en: number): IdPieza => `bloque-${hex(en)}`;
const idDeObjeto = (id: number): IdPieza => `objeto-${String(id + 1)}`;
/** Como lo escribe la mesa: `a` y `A` son dos variables, así que la mayúscula va con su código. */
const idDePuntero = (variable: string): IdPieza =>
  `puntero-${variable.replaceAll(/[^a-z\d]/gu, (signo) => `-${String(signo.codePointAt(0))}`)}`;

/* — El tiempo ———————————————————————————————————————————————————————————— */

export interface Linea {
  readonly id: IdPieza;
  readonly numero: number;
  readonly momento: 'hecha' | 'ahora' | 'pendiente';
  /** Se ha equivocado, o se nota en ella un error de antes. */
  readonly marca: 'error' | 'sintoma' | null;
}

/** La vida de un objeto: de la línea que lo pide a la que lo libera, o hasta ahora. */
export interface Vida {
  readonly id: IdPieza;
  readonly variable: string;
  readonly bytes: number;
  readonly carril: number;
  readonly desde: number;
  readonly hasta: number;
  readonly vivo: boolean;
  /** Entre qué columnas puede ir su nombre sin pisar a nadie, y a qué lado se arrima. */
  readonly nombre: { readonly desde: number; readonly hasta: number; readonly lado: 'dentro' | 'antes' };
}

export interface Tiempo {
  readonly lineas: readonly Linea[];
  readonly carriles: number;
  readonly vidas: readonly Vida[];
  /** Los errores que se han cometido con un objeto, en su carril. */
  readonly aspas: readonly { readonly linea: number; readonly carril: number }[];
  /** Del primer error a donde se nota. Mientras no se nota, hasta donde se ha llegado. */
  readonly hilo: { readonly causa: number; readonly hasta: number; readonly notado: boolean } | null;
}

/** Lo más estrecho que se dibuja la regla y lo que ocupa cada letra de un nombre, en píxeles. */
const REGLA_ESTRECHA = 230;
const LETRA = 6.6;

/**
 * El carril de cada objeto. Quien hereda un bloque sigue en el carril del anterior, si ya ha terminado: es el
 * mismo sitio de la memoria. Si no, el suyo es nuevo.
 */
function carrilesDe(objetos: readonly Objeto[], lineas: number) {
  const carriles: Objeto[][] = [];
  const puestos = objetos.map((objeto) => {
    const columnas = lineas - objeto.nace + 1;
    const cabeDentro = (columnas / lineas) * REGLA_ESTRECHA > objeto.variable.length * LETRA + 6;
    const suyo = carriles.findIndex((carril) => {
      const ultimo = carril.at(-1);
      const libre = ultimo !== undefined && ultimo.muere !== null && ultimo.muere < objeto.nace;
      return cabeDentro && libre && ultimo.en === objeto.en;
    });
    const carril = suyo === -1 ? carriles.push([]) - 1 : suyo;
    carriles[carril]?.push(objeto);
    return { carril, lado: cabeDentro ? ('dentro' as const) : ('antes' as const) };
  });
  return { puestos, cuantos: carriles.length };
}

export function tiempoDe(programa: Programa, hechas: number): Tiempo {
  const historia = historiaDe(programa);
  const estado = historia[hechas];
  const alFinal = historia.at(-1)?.objetos ?? [];
  const { puestos, cuantos } = carrilesDe(alFinal, programa.length);
  const notado = distanciaDe(programa, hechas);
  const error = notado?.causa ?? primerError(programa, hechas);
  const vidas = (estado?.objetos ?? []).flatMap((objeto): readonly Vida[] => {
    const puesto = puestos[objeto.id];
    if (puesto === undefined) return [];
    const { carril, lado } = puesto;
    // El que viene detrás en el mismo carril le quita sitio a su nombre, aunque aún no se vea.
    const sigue = alFinal.find(({ id, nace }) => puestos[id]?.carril === carril && nace > objeto.nace);
    return [
      {
        id: idDeObjeto(objeto.id),
        variable: objeto.variable,
        bytes: objeto.bytes,
        carril,
        desde: objeto.nace,
        hasta: objeto.muere ?? hechas,
        vivo: objeto.muere === null,
        nombre:
          lado === 'dentro'
            ? { desde: objeto.nace, hasta: (sigue?.nace ?? programa.length + 1) - 1, lado }
            : { desde: 1, hasta: objeto.nace - 1, lado },
      },
    ];
  });
  const conError = historia.slice(1, hechas + 1).filter(({ faltas }) => faltas.length > 0);
  return {
    lineas: programa.map((_, i): Linea => {
      const numero = i + 1;
      return {
        id: `programa/linea-${String(numero)}`,
        numero,
        momento: numero < hechas ? 'hecha' : numero === hechas ? 'ahora' : 'pendiente',
        marca: conError.some(({ paso }) => paso === numero)
          ? 'error'
          : notado?.sintoma === numero
            ? 'sintoma'
            : null,
      };
    }),
    carriles: cuantos,
    vidas,
    aspas: conError.flatMap(({ paso, faltas: [falta] }) => {
      const carril =
        falta?.objeto === null || falta === undefined ? undefined : puestos[falta.objeto]?.carril;
      return carril === undefined ? [] : [{ linea: paso, carril }];
    }),
    hilo: error === null ? null : { causa: error, hasta: notado?.sintoma ?? hechas, notado: notado !== null },
  };
}

/* — El montón ———————————————————————————————————————————————————————————— */

export interface Byte {
  readonly lugar: number;
  readonly cifras: string;
  readonly letra: string | null;
  readonly autoria: Autoria;
  /** Es de un objeto vivo. Lo demás va rayado. */
  readonly conDueno: boolean;
  /** Lo ha escrito la última línea. */
  readonly nuevo: boolean;
}

export interface Palabra {
  readonly id: IdPieza;
  readonly bytes: readonly Byte[];
}

export interface Bloque {
  readonly clase: 'bloque';
  readonly id: IdPieza;
  readonly en: string;
  /** En qué sitio de ocho bytes está su cabecera. El 0 es el que queda delante de la primera. */
  readonly sitio: number;
  readonly libre: boolean;
  readonly cabecera: Palabra & {
    /** Lo que mide el bloque según ella. */
    readonly mide: string;
    readonly pisada: boolean;
  };
  readonly palabras: readonly Palabra[];
}

export interface Lista {
  readonly id: IdPieza;
  readonly tamano: string;
  readonly cadena: string;
  readonly sitio: number;
}

export interface Tabla {
  readonly clase: 'tabla';
  readonly sitio: number;
  readonly listas: readonly Lista[];
}

export interface Puntero {
  readonly id: IdPieza;
  readonly variable: string;
  readonly direccion: string;
  readonly colgante: boolean;
  /** En qué fila va con 16 bytes en cada una, y con 8. La 0 es la primera. */
  readonly fila: number;
  readonly filaEstrecha: number;
}

export interface Monton {
  readonly bloques: readonly Bloque[];
  readonly tabla: Tabla | null;
  /** Dónde empieza lo que queda sin repartir, o `null` si aún no hay montón. */
  readonly cima: { readonly sitio: number; readonly mide: string } | null;
  readonly punteros: readonly Puntero[];
  /** Las filas que hacen falta en toda la historia: se guardan desde el principio. */
  readonly filas: number;
  readonly filasEstrechas: number;
}

/**
 * La letra que empieza en ese byte. Una «á» ocupa dos, `c3 a1`: se escribe en el primero, y el segundo queda sin
 * nada. Un byte suelto de una pareja rota no es ninguna letra.
 */
function letraEn(monton: Estado['monton'], direccion: number): string | null {
  const byte = leerByte(monton, direccion);
  if (byte < 0x80) return byte > 0x20 && byte < 0x7f ? String.fromCodePoint(byte) : null;
  const largo = byte >= 0xf0 ? 4 : byte >= 0xe0 ? 3 : byte >= 0xc0 ? 2 : 0;
  const bytes = Array.from({ length: largo }, (_, i) => leerByte(monton, direccion + i));
  const letra = new TextDecoder().decode(Uint8Array.from(bytes));
  return largo === 0 || letra.includes('\uFFFD') ? null : letra;
}

/** El trozo del montón de un bloque: dónde empieza y cuántos sitios de ocho bytes ocupa con su cabecera. */
interface Trozo {
  readonly en: number;
  readonly sitios: number;
  readonly esTabla: boolean;
}

const LISTAS_MINIMAS = 1;

/** Cuántas listas llega a haber a la vez, para guardarles el sitio. */
const listasDe = (programa: Programa): number =>
  Math.max(LISTAS_MINIMAS, ...historiaDe(programa).map(({ monton }) => listasConBloques(monton).length));

function trozosDe({ objetos, monton }: Estado, listas: number): readonly Trozo[] {
  const bloques = new Map<number, Trozo>();
  for (const { en, bytes } of objetos) {
    const sitios = tamanoDeBloque(bytes) / PALABRA;
    if (!bloques.has(en)) bloques.set(en, { en, sitios, esTabla: false });
  }
  // La tabla mide 768 bytes: se dibuja cortada, con sus listas dentro.
  const tabla = monton.listas === null ? [] : [{ en: monton.listas, sitios: 2 * listas, esTabla: true }];
  return [...bloques.values(), ...tabla].sort((uno, otro) => uno.en - otro.en);
}

/** Cada trozo con el sitio de su cabecera, y el primero que queda libre detrás de todos. */
function colocar(trozos: readonly Trozo[]) {
  let sitio = 1;
  const colocados = trozos.map((trozo) => {
    const suyo = { ...trozo, sitio };
    sitio += trozo.sitios;
    return suyo;
  });
  return { colocados, detras: sitio };
}

const filaDe = (sitio: number): number => Math.floor(sitio / 2);

/** Los punteros, cada uno a la altura de su bloque. Si ahí ya hay uno, en la fila siguiente. */
function colocarPunteros(
  { punteros, objetos }: Estado,
  sitioDe: ReadonlyMap<number, number>,
): readonly Puntero[] {
  let fila = 0;
  let filaEstrecha = -1;
  return [...punteros]
    .sort(([, uno], [, otro]) => (sitioDe.get(uno.en) ?? 0) - (sitioDe.get(otro.en) ?? 0))
    .map(([variable, { en, objeto }]) => {
      const sitio = sitioDe.get(en) ?? 0;
      fila = Math.max(fila + 1, filaDe(sitio + 1));
      filaEstrecha = Math.max(filaEstrecha + 1, sitio - 1);
      return {
        id: idDePuntero(variable),
        variable,
        direccion: direccionDe(en),
        colgante: objetos[objeto]?.muere !== null,
        fila,
        filaEstrecha,
      };
    });
}

/** Las filas que ocupa un estado, contando los punteros y la cima. */
function filasDe(estado: Estado, listas: number) {
  const { colocados, detras } = colocar(trozosDe(estado, listas));
  const punteros = colocarPunteros(estado, new Map(colocados.map(({ en, sitio }) => [en, sitio])));
  return {
    filas: Math.max(filaDe(detras) + 1, ...punteros.map(({ fila }) => fila + 1)),
    filasEstrechas: Math.max(detras, ...punteros.map(({ filaEstrecha }) => filaEstrecha + 1)),
  };
}

export function montonDe(programa: Programa, hechas: number, conNovedades: boolean): Monton | null {
  const historia = historiaDe(programa);
  const estado = historia[hechas];
  const ultimo = historia.at(-1);
  if (estado === undefined || ultimo === undefined) return null;
  const { monton, objetos } = estado;
  const antes = conNovedades ? historia[hechas - 1]?.monton : undefined;
  const cuantasListas = listasDe(programa);
  const { colocados, detras } = colocar(trozosDe(estado, cuantasListas));

  const byteEn = (direccion: number): Byte => {
    const valor = leerByte(monton, direccion);
    const nuevo =
      antes !== undefined &&
      (leerByte(antes, direccion) !== valor || autorDe(antes, direccion) !== autorDe(monton, direccion));
    return {
      lugar: direccion,
      cifras: valor.toString(16).padStart(2, '0'),
      letra: letraEn(monton, direccion),
      autoria: autoriaDe(programa, estado, direccion),
      conDueno: duenosDe(estado, direccion).length > 0,
      nuevo,
    };
  };
  const palabraEn = (id: IdPieza, direccion: number): Palabra => ({
    id,
    bytes: Array.from({ length: PALABRA }, (_, i) => byteEn(direccion + i)),
  });

  const bloques = colocados
    .filter(({ esTabla }) => !esTabla)
    .map(({ en, sitios, sitio }): Bloque => {
      const { tamano, valor } = leerCabecera(monton, en);
      const octeto = palabraEn(`${idDeBloque(en)}/cabecera`, en - PALABRA);
      return {
        clase: 'bloque',
        id: idDeBloque(en),
        en: direccionDe(en),
        sitio,
        libre: objetos.every((uno) => uno.en !== en || uno.muere !== null),
        cabecera: {
          id: octeto.id,
          // Ahí solo escribe glibc. Si la ha escrito el programa, la ha pisado, sea quien sea el dueño del sitio.
          bytes: octeto.bytes.map((byte) =>
            byte.autoria === 'glibc' || byte.autoria === 'nadie' ? byte : { ...byte, autoria: 'ajeno' },
          ),
          mide: tamano > 99_999n ? `0x${tamano.toString(16)}` : String(tamano),
          pisada: valor !== BigInt(sitios * PALABRA + 1),
        },
        palabras: Array.from({ length: sitios - 1 }, (_, i) =>
          palabraEn(`${idDeBloque(en)}/${String(i * PALABRA)}`, en + i * PALABRA),
        ),
      };
    });

  const suTabla = colocados.find(({ esTabla }) => esTabla);
  const listas = listasConBloques(monton);
  const tabla: Tabla | null =
    suTabla === undefined
      ? null
      : {
          clase: 'tabla',
          sitio: suTabla.sitio,
          listas: listas.map(({ tamano, bloques: suyos, rota }, i) => ({
            id: `lista-${String(tamano)}`,
            tamano: String(tamano),
            cadena: [...suyos.map(direccionDe), ...(rota ? ['?'] : [])].join('→'),
            sitio: suTabla.sitio + 1 + 2 * i,
          })),
        };

  const deTodas = historia.map((uno) => filasDe(uno, cuantasListas));
  return {
    bloques,
    tabla,
    cima:
      monton.cima === null
        ? null
        : { sitio: detras, mide: numeroEscrito(leerCabecera(monton, monton.cima + 2 * PALABRA).tamano) },
    punteros: colocarPunteros(estado, new Map(colocados.map(({ en, sitio }) => [en, sitio]))),
    filas: Math.max(...deTodas.map(({ filas }) => filas)),
    filasEstrechas: Math.max(...deTodas.map(({ filasEstrechas }) => filasEstrechas)),
  };
}
