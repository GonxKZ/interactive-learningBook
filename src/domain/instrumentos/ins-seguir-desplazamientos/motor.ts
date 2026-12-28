/**
 * Buscar un campo en un mensaje sin deserializarlo. En FlatBuffers se va a la tabla, de ahí a su lista de sitios y con lo
 * que dice la lista, al campo. En Cap'n Proto, de un puntero a la estructura, y el campo está siempre a la misma
 * distancia. Cada paso es una lectura, como en `lee_campo` y `lee_puntero`.
 */
import type { Invariante, Motor } from '#dominio/laboratorios/nucleo/motor.ts';
import { CADA_UNO, campoDe, conXor, enNumero, mensaje } from './mensajes.ts';
import type { Campo, Formato, Masa, Trozo } from './mensajes.ts';
import { examinar, piezas } from './piezas.ts';
import { describir, narrar } from './relato.ts';

export interface Configuracion {
  readonly formato: Formato;
  readonly campo: Campo;
  readonly masa: Masa;
}

/** De un sitio del mensaje a otro. La distancia la dice el propio mensaje, o la sabe quien tiene el esquema. */
export interface Salto {
  readonly desde: number;
  readonly hasta: number;
  /** Lo que hay que sumar. En Cap'n Proto se cuenta desde el final del puntero. */
  readonly cuanto: number;
  /** Adónde lleva, para decirlo detrás de «hasta». */
  readonly adonde: string;
  readonly segun: 'mensaje' | 'esquema';
}

export interface Valor {
  readonly valor: number;
  /** Si estaba en el mensaje, en qué se ha notado que no o si los bytes no permiten saberlo. */
  readonly porque: 'escrito' | 'no-llega-la-lista' | 'cero-en-la-lista' | 'no-se-nota';
}

export interface Lectura {
  readonly clase: 'raiz' | 'a-la-lista' | 'largo' | 'puesto' | 'cabecera' | 'puntero' | 'valor';
  readonly desde: number;
  readonly bytes: readonly number[];
  /** Lo que dice, si es un número que lleva a otra parte. */
  readonly dice: number;
  readonly saltos: readonly Salto[];
  /** Lo que vale el campo, si con esta lectura ya se sabe. */
  readonly sale: Valor | null;
}

export interface Estado {
  readonly configuracion: Configuracion;
  readonly trozos: readonly Trozo[];
  /** Todas las lecturas que hacen falta, y cuántas se han hecho. */
  readonly camino: readonly Lectura[];
  readonly hechas: number;
  readonly sale: Valor | null;
}

export interface Accion {
  readonly tipo: 'leer';
}

export type Suceso =
  | ({ readonly tipo: 'lee'; readonly configuracion: Configuracion } & Lectura)
  | { readonly tipo: 'no-procede' };

type Lector = (desde: number, cuantos: number) => readonly number[];

/** Como `sigue` y `lee_campo`, del ejemplo. */
function* enFlatBuffers(lee: Lector, campo: Campo): Generator<Lectura> {
  const { puesto: cual, clase, defecto } = campoDe(campo);
  const raiz = lee(0, 4);
  const tabla = enNumero(raiz);
  const aLaTabla: Salto = { desde: 0, hasta: tabla, cuanto: tabla, adonde: 'la tabla', segun: 'mensaje' };
  yield { clase: 'raiz', desde: 0, bytes: raiz, dice: tabla, saltos: [aLaTabla], sale: null };

  const vuelta = lee(tabla, 4);
  const atras = enNumero(vuelta);
  const lista = tabla - atras;
  const aLaLista: Salto = {
    desde: tabla,
    hasta: lista,
    cuanto: -atras,
    adonde: 'su lista',
    segun: 'mensaje',
  };
  yield { clase: 'a-la-lista', desde: tabla, bytes: vuelta, dice: atras, saltos: [aLaLista], sale: null };

  const mide = lee(lista, 2);
  const largo = enNumero(mide);
  const puesto = 4 + 2 * cual;
  const comun = { clase: 'largo', desde: lista, bytes: mide, dice: largo } as const;
  if (puesto >= largo) {
    yield { ...comun, saltos: [], sale: { valor: defecto, porque: 'no-llega-la-lista' } };
    return;
  }
  const alPuesto: Salto = {
    desde: lista,
    hasta: lista + puesto,
    cuanto: puesto,
    adonde: 'su puesto',
    segun: 'esquema',
  };
  yield { ...comun, saltos: [alPuesto], sale: null };

  const sitio = lee(lista + puesto, 2);
  const donde = enNumero(sitio);
  const suyo = { clase: 'puesto', desde: lista + puesto, bytes: sitio, dice: donde } as const;
  if (donde === 0) {
    yield { ...suyo, saltos: [], sale: { valor: defecto, porque: 'cero-en-la-lista' } };
    return;
  }
  const alCampo: Salto = {
    desde: tabla,
    hasta: tabla + donde,
    cuanto: donde,
    adonde: 'el campo',
    segun: 'mensaje',
  };
  yield { ...suyo, saltos: [alCampo], sale: null };

  const bytes = lee(tabla + donde, CADA_UNO);
  const valor = enNumero(bytes, clase);
  yield {
    clase: 'valor',
    desde: tabla + donde,
    bytes,
    dice: valor,
    saltos: [],
    sale: { valor, porque: 'escrito' },
  };
}

const PALABRA = 8;

/** Como `lee_puntero`, con lo que va delante del mensaje. */
function* enCapnProto(lee: Lector, { campo, masa }: Configuracion): Generator<Lectura> {
  const suyo = campoDe(campo);
  const cabecera = lee(0, PALABRA);
  const alMensaje: Salto = {
    desde: 0,
    hasta: PALABRA,
    cuanto: PALABRA,
    adonde: 'el mensaje',
    segun: 'esquema',
  };
  yield {
    clase: 'cabecera',
    desde: 0,
    bytes: cabecera,
    dice: enNumero(cabecera.slice(4)),
    saltos: [alMensaje],
    sale: null,
  };

  const puntero = lee(PALABRA, PALABRA);
  // Los dos bits de abajo dicen que es una estructura. Los demás, cuántas palabras hay que saltar.
  const salto = PALABRA * Math.floor(enNumero(puntero.slice(0, 4)) / 4);
  const estructura = 2 * PALABRA + salto;
  const aLaEstructura: Salto = {
    desde: PALABRA,
    hasta: estructura,
    cuanto: salto,
    adonde: 'la estructura',
    segun: 'mensaje',
  };
  const dentro = CADA_UNO * suyo.puesto;
  const alCampo: Salto = {
    desde: estructura,
    hasta: estructura + dentro,
    cuanto: dentro,
    adonde: 'el campo',
    segun: 'esquema',
  };
  yield {
    clase: 'puntero',
    desde: PALABRA,
    bytes: puntero,
    dice: enNumero(puntero.slice(4, 6)),
    // El primero de la estructura está donde ella.
    saltos: dentro === 0 ? [aLaEstructura] : [aLaEstructura, alCampo],
    sale: null,
  };

  const bytes = lee(estructura + dentro, CADA_UNO);
  const valor = enNumero(conXor(bytes, suyo), suyo.clase);
  // Una masa de 1 y ninguna masa se guardan igual.
  const porque = campo === 'masa' && masa !== '2.5' ? 'no-se-nota' : 'escrito';
  yield {
    clase: 'valor',
    desde: estructura + dentro,
    bytes,
    dice: valor,
    saltos: [],
    sale: { valor, porque },
  };
}

function iniciar(configuracion: Configuracion): Estado {
  const { formato, campo, masa } = configuracion;
  const trozos = mensaje(formato, masa);
  const bytes = trozos.flatMap((uno) => uno.bytes);
  const lee: Lector = (desde, cuantos) => bytes.slice(desde, desde + cuantos);
  const camino = [...(formato === 'flat' ? enFlatBuffers(lee, campo) : enCapnProto(lee, configuracion))];
  return { configuracion, trozos, camino, hechas: 0, sale: null };
}

/** Las lecturas que ya se han hecho, en orden. */
export const lecturas = ({ camino, hechas }: Estado): readonly Lectura[] => camino.slice(0, hechas);

const invariantes: readonly Invariante<Estado>[] = [
  {
    nombre: 'Cada lectura cae donde llevaba el salto de antes',
    seCumple: (estado) =>
      lecturas(estado).every(({ desde }, cual, todas) => {
        const anterior = todas[cual - 1];
        return anterior === undefined ? desde === 0 : anterior.saltos.at(-1)?.hasta === desde;
      }),
  },
  {
    nombre: 'No se lee nada fuera del mensaje',
    seCumple: (estado) => {
      const fin = estado.trozos.reduce((suma, { bytes }) => suma + bytes.length, 0);
      return lecturas(estado).every(({ desde, bytes }) => bytes.length > 0 && desde + bytes.length <= fin);
    },
  },
  {
    nombre: 'Lo que sale es lo que puso quien escribió, o lo que dice el esquema',
    seCumple: ({ sale, configuracion: { campo, masa } }) =>
      sale === null || sale.valor === (campo === 'masa' && masa === '2.5' ? 2.5 : campoDe(campo).vale),
  },
];

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-seguir-desplazamientos',
  iniciar,
  reducir: (estado) => {
    const lectura = estado.camino[estado.hechas];
    if (lectura === undefined) return { estado, sucesos: [{ tipo: 'no-procede' }] };
    return {
      estado: { ...estado, hechas: estado.hechas + 1, sale: lectura.sale },
      sucesos: [{ tipo: 'lee', configuracion: estado.configuracion, ...lectura }],
    };
  },
  siguiente: ({ camino, hechas }) => (hechas < camino.length ? { tipo: 'leer' } : null),
  describir,
  narrar,
  piezas,
  examinar,
  invariantes,
};
