/**
 * MemorySanitizer: una sombra del mismo tamaño que la memoria dice qué bytes tienen un valor. Pedir un
 * bloque y liberarlo la vacían, y escribir la llena. Solo avisa cuando el programa decide algo con un byte
 * sin valor (`04-paper-2015-stepanov-msan-2015`). No pone zonas rojas ni cuarentena, así que un bloque
 * liberado vuelve a salir enseguida.
 */
import { bytesDeTexto, ceros, leerEntero, ponerBytes, trocear } from './bytes.ts';
import type { Bytes } from './bytes.ts';
import { SIGUE, moverVariable, seLibera } from './hechos.ts';
import type { Hecho, Resultado } from './hechos.ts';
import { ajenos } from './nada.ts';
import type { Entregado } from './nada.ts';
import { bytesDeClase, claseDe, coger, dejar } from './por-clases.ts';
import type { Clases, Lugar } from './por-clases.ts';
import { BYTES_DE_UN_PUNTERO } from './programa.ts';
import type { Instruccion, Sencilla } from './programa.ts';

const PRINCIPIO = 0x7000_0000_0000;
const BYTES_DE_REGION = 0x10_0000_0000;

/** Lo que hay en la región de una clase, desde su principio. Lo que no se ha estrenado vale cero. */
interface Region {
  readonly memoria: Bytes;
  /** Un `true` por cada byte que no tiene valor. */
  readonly vacios: readonly boolean[];
}

export interface EstadoDeIniciada {
  readonly clases: Clases;
  readonly regiones: Readonly<Record<number, Region>>;
  readonly variables: Readonly<Record<string, number>>;
  readonly reparto: readonly Entregado[];
  /** Algún trozo ha estado dos veces a la vez entre los libres, así que se ha podido entregar a dos. */
  readonly haRepetido: boolean;
}

export const INICIADA_VACIA: EstadoDeIniciada = {
  clases: {},
  regiones: {},
  variables: {},
  reparto: [],
  haRepetido: false,
};

export const direccionDeLugar = ({ clase, numero }: Lugar): number =>
  PRINCIPIO + clase * BYTES_DE_REGION + numero * bytesDeClase(clase);

const lugarDe = (direccion: number): { readonly clase: number; readonly dentro: number } => {
  const lejos = direccion - PRINCIPIO;
  const clase = Math.floor(lejos / BYTES_DE_REGION);
  return { clase, dentro: lejos - clase * BYTES_DE_REGION };
};

const SIN_ESTRENAR: Region = { memoria: [], vacios: [] };

/** La región con al menos `bytes` bytes a la vista. */
function ampliar({ memoria, vacios }: Region, bytes: number): Region {
  const faltan = Math.max(0, bytes - memoria.length);
  return {
    memoria: [...memoria, ...ceros(faltan)],
    vacios: [...vacios, ...ceros(faltan).map(() => false)],
  };
}

/** Los bytes de un trozo de memoria y cuáles no tienen valor. */
export function mirar(estado: EstadoDeIniciada, direccion: number, bytes: number): Region {
  const { clase, dentro } = lugarDe(direccion);
  const { memoria, vacios } = ampliar(estado.regiones[clase] ?? SIN_ESTRENAR, dentro + bytes);
  return { memoria: memoria.slice(dentro, dentro + bytes), vacios: vacios.slice(dentro, dentro + bytes) };
}

/** Delante de una región acaba otra que nadie ha usado: esas direcciones no existen todavía. */
const noExiste = (base: number, desde: number): boolean => base === 0 || lugarDe(base).dentro + desde < 0;

function poner(
  regiones: EstadoDeIniciada['regiones'],
  direccion: number,
  nuevos: { readonly memoria?: Bytes; readonly vacios: readonly boolean[] },
): EstadoDeIniciada['regiones'] {
  const { clase, dentro } = lugarDe(direccion);
  const region = ampliar(regiones[clase] ?? SIN_ESTRENAR, dentro + nuevos.vacios.length);
  return {
    ...regiones,
    [clase]: {
      memoria: ponerBytes(region.memoria, dentro, nuevos.memoria ?? []),
      vacios: region.vacios.toSpliced(dentro, nuevos.vacios.length, ...nuevos.vacios),
    },
  };
}

const todos = (bytes: number, valor: boolean): readonly boolean[] =>
  Array.from({ length: bytes }, () => valor);

function pedirBloque(
  estado: EstadoDeIniciada,
  { variable, bytes }: Extract<Instruccion, { tipo: 'pedir' }>,
  bloque: string,
): Resultado<EstadoDeIniciada> {
  const { lugar, clases } = coger(estado.clases, claseDe(bytes));
  const direccion = direccionDeLugar(lugar);
  const alli = estado.reparto.filter((uno) => uno.direccion === direccion);
  const entrega: Hecho = {
    tipo: 'entrega',
    variable,
    bloque,
    bytes,
    direccion,
    antesDe: alli.filter(({ vivo }) => !vivo).map((uno) => uno.bloque),
    alMismoTiempoQue: alli.find(({ vivo }) => vivo)?.bloque ?? null,
  };
  return {
    estado: {
      ...estado,
      clases,
      regiones: poner(estado.regiones, direccion, { vacios: todos(bytes, true) }),
      variables: { ...estado.variables, [variable]: direccion },
      reparto: [...estado.reparto, { bloque, direccion, bytes, vivo: true }],
    },
    hechos: [entrega],
    final: SIGUE,
  };
}

function liberarBloque(
  estado: EstadoDeIniciada,
  variable: string,
  propio: string | null,
): Resultado<EstadoDeIniciada> {
  const direccion = estado.variables[variable] ?? 0;
  if (direccion === 0) return { estado, hechos: [{ tipo: 'libera-nulo', variable }], final: SIGUE };
  const alli = estado.reparto.filter((uno) => uno.direccion === direccion);
  const suyo = alli.findLast(({ vivo }) => vivo);
  const ultimo = alli.at(-1);
  const { clase, dentro } = lugarDe(direccion);
  const hecho = seLibera(variable, suyo?.bloque ?? null, propio);
  const lugar = { clase, numero: dentro / bytesDeClase(clase) };
  return {
    estado: {
      ...estado,
      clases: dejar(estado.clases, lugar),
      haRepetido: estado.haRepetido || estado.clases[clase]?.libres.includes(lugar.numero) === true,
      regiones: poner(estado.regiones, direccion, { vacios: todos(ultimo?.bytes ?? 0, true) }),
      reparto: estado.reparto.map((uno) => (uno === suyo ? { ...uno, vivo: false } : uno)),
    },
    hechos: [hecho],
    final: SIGUE,
  };
}

function escribirEn(
  estado: EstadoDeIniciada,
  {
    variable,
    desde,
    nuevos,
    propio,
  }: {
    readonly variable: string;
    readonly desde: number;
    readonly nuevos: Bytes;
    readonly propio: string | null;
  },
): Resultado<EstadoDeIniciada> {
  const direccion = (estado.variables[variable] ?? 0) + desde;
  const pisa = ajenos(estado.reparto, propio, direccion, nuevos.length).filter(
    ({ clase }) => clase !== 'cabecera',
  );
  return {
    estado: {
      ...estado,
      regiones: poner(estado.regiones, direccion, { memoria: nuevos, vacios: todos(nuevos.length, false) }),
    },
    hechos: [{ tipo: 'escribe', variable, desde, bytes: nuevos.length, pisa }],
    final: SIGUE,
  };
}

/** Ejecuta una instrucción. `propio` es el bloque que cree tener la variable que usa. */
export function ejecutarConValores(
  estado: EstadoDeIniciada,
  instruccion: Sencilla,
  { bloque, propio }: { readonly bloque: string; readonly propio: string | null },
): Resultado<EstadoDeIniciada> {
  const { variables } = estado;
  const noLlega = (direccion: number): Resultado<EstadoDeIniciada> => ({
    estado,
    hechos: [],
    final: { clase: 'avisa', aviso: { por: 'no-existe', direccion } },
  });
  switch (instruccion.tipo) {
    case 'pedir':
      return pedirBloque(estado, instruccion, bloque);
    case 'liberar':
      return liberarBloque(estado, instruccion.variable, propio);
    case 'copiar':
    case 'olvidar':
      return moverVariable(estado, instruccion, 0);
    case 'terminar':
      return { estado, hechos: [{ tipo: 'acaba' }], final: SIGUE };
    case 'texto':
    case 'escribir': {
      const { variable } = instruccion;
      const desde = instruccion.tipo === 'texto' ? 0 : instruccion.desde;
      const base = variables[variable] ?? 0;
      if (noExiste(base, desde)) return noLlega(base + desde);
      const nuevos =
        instruccion.tipo === 'texto'
          ? bytesDeTexto(instruccion.texto)
          : trocear(instruccion.valor, instruccion.ancho);
      return escribirEn(estado, { variable, desde, nuevos, propio });
    }
    case 'enlazar': {
      const { en, desde, variable } = instruccion;
      const base = variables[en] ?? 0;
      if (noExiste(base, desde)) return noLlega(base + desde);
      const nuevos = trocear(variables[variable] ?? 0, BYTES_DE_UN_PUNTERO);
      const escrito = escribirEn(estado, { variable: en, desde, nuevos, propio });
      return { ...escrito, hechos: [...escrito.hechos, { tipo: 'enlaza', en, variable }] };
    }
    case 'leer': {
      const { variable, desde, ancho } = instruccion;
      const base = variables[variable] ?? 0;
      if (noExiste(base, desde)) return noLlega(base + desde);
      const { memoria, vacios } = mirar(estado, base + desde, ancho);
      const sinValor = vacios.flatMap((vacio, lugar) => (vacio ? [desde + lugar] : []));
      // Si algún byte con valor ya no es cero, el entero no es cero valgan lo que valgan los demás.
      const decidido = memoria.some((byte, lugar) => byte !== 0 && vacios[lugar] !== true);
      if (sinValor.length > 0 && !decidido) {
        return {
          estado,
          hechos: [],
          final: { clase: 'avisa', aviso: { por: 'sin-valor', bytes: sinValor } },
        };
      }
      const de = ajenos(estado.reparto, propio, base + desde, ancho).filter(
        ({ clase }) => clase !== 'cabecera',
      );
      return {
        estado,
        hechos: [{ tipo: 'lee', variable, desde, ancho, valor: leerEntero(memoria, 0, ancho), de }],
        final: SIGUE,
      };
    }
  }
}
