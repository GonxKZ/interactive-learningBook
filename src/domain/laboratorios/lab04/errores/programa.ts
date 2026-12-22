/**
 * Los programas de la mesa `errores` y qué hacen mal, visto por alguien que lo sabe todo: aquí cada
 * bloque tiene su nombre para siempre, así que un puntero viejo no se confunde nunca con uno nuevo. Con
 * eso se mide a las protecciones, que solo ven bytes y direcciones.
 */

import { bytesDeTexto, ceros, leerEntero, trocear } from './bytes.ts';

/** Lo que ocupa un puntero guardado en memoria. */
export const BYTES_DE_UN_PUNTERO = 8;

/** Los enteros que lee y escribe un programa. Su sitio es siempre un múltiplo de su ancho. */
export type Ancho = 1 | 2 | 4;

export type Instruccion =
  /** `v = malloc(bytes);` */
  | { readonly tipo: 'pedir'; readonly variable: string; readonly bytes: number }
  /** `free(v);` La variable se queda como estaba. */
  | { readonly tipo: 'liberar'; readonly variable: string }
  /** `a = de;` */
  | { readonly tipo: 'copiar'; readonly de: string; readonly a: string }
  /** `v = NULL;` */
  | { readonly tipo: 'olvidar'; readonly variable: string }
  /** Un entero de `ancho` bytes en el byte `desde` del bloque. */
  | {
      readonly tipo: 'escribir';
      readonly variable: string;
      readonly desde: number;
      readonly ancho: Ancho;
      readonly valor: number;
    }
  /** `strcpy(v, "texto");`: los caracteres y un cero detrás. */
  | { readonly tipo: 'texto'; readonly variable: string; readonly texto: string }
  /** `if (v[…]) …`: lee un entero y decide con él. */
  | { readonly tipo: 'leer'; readonly variable: string; readonly desde: number; readonly ancho: Ancho }
  /** `en->campo = variable;` */
  | {
      readonly tipo: 'enlazar';
      readonly en: string;
      readonly desde: number;
      readonly variable: string;
    }
  /** Suma uno a la cuenta que guarda el bloque en sus 4 primeros bytes. */
  | { readonly tipo: 'tomar'; readonly variable: string }
  /** Le resta uno y, si queda a cero, libera el bloque. */
  | { readonly tipo: 'soltar'; readonly variable: string }
  /** `return 0;` */
  | { readonly tipo: 'terminar' };

export type Falta =
  /** El bloque ya está liberado. */
  | 'uso-tras-liberar'
  | 'doble-liberacion'
  /** Algún byte cae fuera del bloque. */
  | 'fuera-del-bloque'
  /** Decide con bytes que nadie ha escrito. */
  | 'sin-inicializar'
  /** Al acabar quedan bloques vivos a los que ya no se puede llegar. */
  | 'fuga'
  /** Usa un puntero que no apunta a nada. */
  | 'puntero-nulo'
  /** Copia la dirección de un bloque que ya no existe. */
  | 'puntero-caducado';

interface BloqueReal {
  readonly nombre: string;
  readonly bytes: number;
  readonly vivo: boolean;
  /** Lo que ha escrito el programa en cada byte; `null` si todavía no ha escrito nada. */
  readonly valores: readonly (number | null)[];
  /** Los punteros guardados dentro: en qué byte empieza cada uno y a qué bloque lleva, si lleva a alguno. */
  readonly punteros: readonly { readonly desde: number; readonly hacia: string | null }[];
}

/** Lo que de verdad hay en el programa. */
export interface Verdad {
  readonly bloques: readonly BloqueReal[];
  /** A qué bloque lleva cada variable; `null` es `NULL`. */
  readonly variables: Readonly<Record<string, string | null>>;
}

export interface Juicio {
  readonly verdad: Verdad;
  readonly falta: Falta | null;
}

export const VERDAD_INICIAL: Verdad = { bloques: [], variables: {} };

/** Los bytes que escribe `strcpy`: el texto y su cero. */
export const bytesDelTexto = (texto: string): number => texto.length + 1;

/** Las instrucciones que tocan los bytes de un bloque. */
export type Acceso = Extract<Instruccion, { tipo: 'escribir' | 'texto' | 'enlazar' | 'leer' }>;

/** El trozo del bloque que toca un acceso. */
export function alcance(instruccion: Acceso): {
  readonly variable: string;
  readonly desde: number;
  readonly bytes: number;
} {
  switch (instruccion.tipo) {
    case 'escribir':
    case 'leer':
      return { variable: instruccion.variable, desde: instruccion.desde, bytes: instruccion.ancho };
    case 'texto':
      return { variable: instruccion.variable, desde: 0, bytes: bytesDelTexto(instruccion.texto) };
    case 'enlazar':
      return { variable: instruccion.en, desde: instruccion.desde, bytes: BYTES_DE_UN_PUNTERO };
  }
}

/** Los bloques vivos a los que no se llega desde ninguna variable, siguiendo los punteros guardados. */
export function perdidos({ bloques, variables }: Verdad): readonly string[] {
  const vistos = new Set<string>();
  const porVer = Object.values(variables).filter((bloque) => bloque !== null);
  for (let nombre = porVer.pop(); nombre !== undefined; nombre = porVer.pop()) {
    const bloque = bloques.find((uno) => uno.nombre === nombre);
    if (vistos.has(nombre) || bloque?.vivo !== true) continue;
    vistos.add(nombre);
    porVer.push(...bloque.punteros.map(({ hacia }) => hacia).filter((hacia) => hacia !== null));
  }
  return bloques.filter(({ nombre, vivo }) => vivo && !vistos.has(nombre)).map(({ nombre }) => nombre);
}

/** Las dos instrucciones que llevan la cuenta de cuántos punteros van a un bloque. */
export type Cuenta = Extract<Instruccion, { tipo: 'tomar' | 'soltar' }>;
/** Todas las demás: hacen una sola cosa con la memoria. */
export type Sencilla = Exclude<Instruccion, Cuenta>;

/** Lo que mide la cuenta, que va al principio del bloque. */
const ANCHO_DE_LA_CUENTA = 4;
export const leerCuenta = ({ variable }: Cuenta): Acceso & { readonly tipo: 'leer' } => ({
  tipo: 'leer',
  variable,
  desde: 0,
  ancho: ANCHO_DE_LA_CUENTA,
});
/** La cuenta que queda. En un entero de 32 bits sin signo, uno menos que cero es el número más grande. */
export const siguienteCuenta = ({ tipo }: Cuenta, cuenta: number): number =>
  (cuenta + (tipo === 'tomar' ? 1 : -1) + 2 ** 32) % 2 ** 32;
/** Solo libera `soltar`. A `tomar` le puede salir un cero si la cuenta da la vuelta, y no mira. */
export const seLiberaCon = ({ tipo }: Cuenta, cuenta: number): boolean => tipo === 'soltar' && cuenta === 0;
export const escribirCuenta = (
  { variable }: Cuenta,
  valor: number,
): Acceso & { readonly tipo: 'escribir' } => ({
  tipo: 'escribir',
  variable,
  desde: 0,
  ancho: ANCHO_DE_LA_CUENTA,
  valor,
});

/** Lo que deja escrito cada acceso. De un puntero solo se sabe que no son ceros: depende del asignador. */
function escribe(instruccion: Exclude<Acceso, { tipo: 'leer' }>): readonly number[] {
  switch (instruccion.tipo) {
    case 'escribir':
      return trocear(instruccion.valor, instruccion.ancho);
    case 'texto':
      return bytesDeTexto(instruccion.texto);
    case 'enlazar':
      return ceros(BYTES_DE_UN_PUNTERO).map(() => 0xff);
  }
}

/** ¿Lleva a un bloque liberado? Para C ese puntero ya no vale nada, ni siquiera para copiarlo. */
const haCaducado = ({ bloques, variables }: Verdad, variable: string): boolean =>
  bloques.some(({ nombre, vivo }) => !vivo && nombre === variables[variable]);

function tocar(verdad: Verdad, instruccion: Acceso): Juicio {
  const { variable, desde, bytes } = alcance(instruccion);
  const nombre = verdad.variables[variable] ?? null;
  const bloque = verdad.bloques.find((uno) => uno.nombre === nombre);
  if (bloque === undefined) return { verdad, falta: 'puntero-nulo' };
  if (!bloque.vivo) return { verdad, falta: 'uso-tras-liberar' };
  const dentroDelBloque = (byte: number): boolean => byte >= 0 && byte < bloque.bytes;
  const seSale = !dentroDelBloque(desde) || !dentroDelBloque(desde + bytes - 1);
  const dentro = (byte: number): boolean => byte >= desde && byte < desde + bytes;
  if (instruccion.tipo === 'leer') {
    if (seSale) return { verdad, falta: 'fuera-del-bloque' };
    const faltan = bloque.valores.some((valor, byte) => valor === null && dentro(byte));
    return { verdad, falta: faltan ? 'sin-inicializar' : null };
  }
  // De una escritura que se sale, los bytes que caen dentro quedan escritos.
  const nuevos = escribe(instruccion);
  const guardado = instruccion.tipo === 'enlazar' ? instruccion.variable : null;
  // Un puntero partido por el final del bloque ocupa sitio, y no lleva a ninguna parte.
  const suyo =
    guardado === null || !dentroDelBloque(desde)
      ? []
      : [{ desde, hacia: seSale ? null : (verdad.variables[guardado] ?? null) }];
  const quedan = bloque.punteros.filter(
    (puntero) => puntero.desde + BYTES_DE_UN_PUNTERO <= desde || puntero.desde >= desde + bytes,
  );
  const cambiado: BloqueReal = {
    ...bloque,
    valores: bloque.valores.map((valor, byte) => (dentro(byte) ? (nuevos[byte - desde] ?? valor) : valor)),
    punteros: [...quedan, ...suyo],
  };
  const caducado = guardado !== null && haCaducado(verdad, guardado);
  return {
    verdad: { ...verdad, bloques: verdad.bloques.map((uno) => (uno === bloque ? cambiado : uno)) },
    falta: seSale ? 'fuera-del-bloque' : caducado ? 'puntero-caducado' : null,
  };
}

/** ¿Hay guardado un puntero donde iría la cuenta del bloque al que lleva esa variable? */
export const guardaPunteroEnLaCuenta = ({ bloques, variables }: Verdad, variable: string): boolean =>
  bloques
    .find(({ nombre }) => nombre === variables[variable])
    ?.punteros.some(({ desde }) => desde < ANCHO_DE_LA_CUENTA) === true;

/** Lleva la cuenta de verdad: leerla, cambiarla y, si `soltar` la deja a cero, liberar. */
function juzgarCuenta(verdad: Verdad, instruccion: Cuenta): Juicio {
  const lectura = juzgar(verdad, leerCuenta(instruccion));
  if (lectura.falta !== null) return lectura;
  const nombre = verdad.variables[instruccion.variable];
  const valores = verdad.bloques.find((uno) => uno.nombre === nombre)?.valores ?? [];
  const cuenta = siguienteCuenta(
    instruccion,
    leerEntero(
      valores.map((valor) => valor ?? 0),
      0,
      ANCHO_DE_LA_CUENTA,
    ),
  );
  const escrita = juzgar(verdad, escribirCuenta(instruccion, cuenta));
  return seLiberaCon(instruccion, cuenta)
    ? juzgar(escrita.verdad, { tipo: 'liberar', variable: instruccion.variable })
    : escrita;
}

/** Qué hace una instrucción y qué hace mal, si hace algo mal. */
export function juzgar(verdad: Verdad, instruccion: Instruccion): Juicio {
  const { bloques, variables } = verdad;
  switch (instruccion.tipo) {
    case 'pedir': {
      const nombre = `${instruccion.variable}${bloques.length + 1}`;
      const nuevo: BloqueReal = {
        nombre,
        bytes: instruccion.bytes,
        vivo: true,
        valores: ceros(instruccion.bytes).map(() => null),
        punteros: [],
      };
      return {
        verdad: {
          bloques: [...bloques, nuevo],
          variables: { ...variables, [instruccion.variable]: nombre },
        },
        falta: null,
      };
    }
    case 'liberar': {
      const nombre = variables[instruccion.variable] ?? null;
      // `free(NULL)` no hace nada, y la norma lo permite.
      if (nombre === null) return { verdad, falta: null };
      if (bloques.some((uno) => uno.nombre === nombre && !uno.vivo)) {
        return { verdad, falta: 'doble-liberacion' };
      }
      return {
        verdad: {
          variables,
          bloques: bloques.map((uno) => (uno.nombre === nombre ? { ...uno, vivo: false } : uno)),
        },
        falta: null,
      };
    }
    case 'copiar':
    case 'olvidar': {
      const [destino, valor] =
        instruccion.tipo === 'olvidar'
          ? [instruccion.variable, null]
          : [instruccion.a, variables[instruccion.de] ?? null];
      const caducado = instruccion.tipo === 'copiar' && haCaducado(verdad, instruccion.de);
      return {
        verdad: { bloques, variables: { ...variables, [destino]: valor } },
        falta: caducado ? 'puntero-caducado' : null,
      };
    }
    case 'terminar':
      return { verdad, falta: perdidos(verdad).length > 0 ? 'fuga' : null };
    case 'escribir':
    case 'texto':
    case 'enlazar':
    case 'leer':
      return tocar(verdad, instruccion);
    case 'tomar':
    case 'soltar':
      return juzgarCuenta(verdad, instruccion);
  }
}

const TIPOS: Readonly<Record<Ancho, string>> = {
  1: 'uint8_t',
  2: 'uint16_t',
  4: 'uint32_t',
};

/** El sitio dentro del bloque, escrito como lo escribiría alguien en C. `v` es un `char *`. */
function sitioEnC(variable: string, desde: number, ancho: Ancho): string {
  const array = ancho === 1 ? variable : `((${TIPOS[ancho]} *)${variable})`;
  return `${array}[${desde / ancho}]`;
}

/** La instrucción, escrita en C. `tomar` y `soltar` son dos funciones del propio programa. */
export function escribirEnC(instruccion: Instruccion): string {
  switch (instruccion.tipo) {
    case 'pedir':
      return `${instruccion.variable} = malloc(${instruccion.bytes});`;
    case 'liberar':
      return `free(${instruccion.variable});`;
    case 'copiar':
      return `${instruccion.a} = ${instruccion.de};`;
    case 'olvidar':
      return `${instruccion.variable} = NULL;`;
    case 'escribir': {
      const { variable, desde, ancho, valor } = instruccion;
      return `${sitioEnC(variable, desde, ancho)} = ${valor};`;
    }
    case 'leer': {
      const { variable, desde, ancho } = instruccion;
      return `if (${sitioEnC(variable, desde, ancho)}) puts("distinto de cero");`;
    }
    case 'texto':
      return `strcpy(${instruccion.variable}, "${instruccion.texto}");`;
    case 'enlazar':
      return `((char **)${instruccion.en})[${instruccion.desde / BYTES_DE_UN_PUNTERO}] = ${instruccion.variable};`;
    case 'tomar':
      return `tomar(${instruccion.variable});`;
    case 'soltar':
      return `soltar(${instruccion.variable});`;
    case 'terminar':
      return 'return 0;';
  }
}
