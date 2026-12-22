/**
 * AddressSanitizer con el montón: cada bloque va rodeado de zonas rojas, los liberados pasan por una
 * cuarentena y un byte de sombra por cada ocho dice cuáles se pueden tocar. Las direcciones, los tamaños de
 * las zonas y los valores de la sombra son los del runtime de GCC 15 y Clang 21 en x86-64
 * (`04-paper-2012-serebryany-asan-2012`, §3.1; medido en `pruebas/lab04/errores`).
 */
import { bytesDeTexto, ceros, leerEntero, ponerBytes, trocear } from './bytes.ts';
import type { Bytes } from './bytes.ts';
import { SIGUE, moverVariable, seLibera } from './hechos.ts';
import type { Aviso, Hecho, Resultado } from './hechos.ts';
import { bytesDeClase, claseDe, coger, dejar } from './por-clases.ts';
import type { Clases, Lugar } from './por-clases.ts';
import { BYTES_DE_UN_PUNTERO } from './programa.ts';
import type { Acceso, Instruccion, Sencilla } from './programa.ts';

/** `(dirección >> 3) + DESPLAZAMIENTO` es la dirección de su byte de sombra. */
export const DESPLAZAMIENTO = 0x7fff_8000;
/** Bytes del programa que cubre cada byte de sombra. */
export const GRANULO = 8;
export const ZONA_ROJA = 0xfa;
export const LIBERADA = 0xfd;
/** Con lo que ASan rellena un bloque recién pedido, para que leerlo sin escribir antes se note. */
const RELLENO = 0xbe;

const PRINCIPIO = 0x5000_0000_0000;
const BYTES_DE_REGION = 0x10_0000_0000;

export const direccionDeSombra = (direccion: number): number =>
  Math.floor(direccion / GRANULO) + DESPLAZAMIENTO;

/** Bytes de zona roja delante de un bloque: 16 hasta 48 bytes pedidos y 32 hasta 96. */
export const zonaRojaDe = (bytes: number): number => (bytes <= 48 ? 16 : 32);

export interface BloqueConZonas {
  readonly bloque: string;
  readonly lugar: Lugar;
  readonly bytes: number;
  readonly situacion: 'vivo' | 'cuarentena' | 'libre';
  /** Lo que hay desde el principio del bloque hasta el final de su trozo. */
  readonly memoria: Bytes;
}

export interface EstadoDeSombra {
  /** Si los bloques liberados esperan antes de volver a salir. */
  readonly cuarentena: boolean;
  readonly clases: Clases;
  readonly variables: Readonly<Record<string, number>>;
  /** El último dueño de cada trozo que se ha entregado alguna vez. */
  readonly bloques: readonly BloqueConZonas[];
}

export const sombraVacia = (cuarentena: boolean): EstadoDeSombra => ({
  cuarentena,
  clases: {},
  variables: {},
  bloques: [],
});

const principioDelTrozo = ({ clase, numero }: Lugar): number =>
  PRINCIPIO + clase * BYTES_DE_REGION + numero * bytesDeClase(clase);

export const direccionDe = ({ lugar, bytes }: Pick<BloqueConZonas, 'lugar' | 'bytes'>): number =>
  principioDelTrozo(lugar) + zonaRojaDe(bytes);

/** El bloque en cuyo trozo cae una dirección, zonas rojas incluidas. */
export const bloqueEn = ({ bloques }: EstadoDeSombra, direccion: number): BloqueConZonas | undefined =>
  bloques.find(({ lugar }) => {
    const principio = principioDelTrozo(lugar);
    return direccion >= principio && direccion < principio + bytesDeClase(lugar.clase);
  });

/** El byte de sombra que cubre esa dirección: 0, de 1 a 7 si solo valen los primeros, o un veneno. */
export function sombraDe(estado: EstadoDeSombra, direccion: number): number {
  const suyo = bloqueEn(estado, direccion);
  if (suyo === undefined || suyo.situacion === 'libre') return ZONA_ROJA;
  const granulo = Math.floor((direccion - direccionDe(suyo)) / GRANULO);
  const enteros = Math.floor(suyo.bytes / GRANULO);
  const sueltos = suyo.bytes % GRANULO;
  if (granulo < 0 || granulo * GRANULO >= suyo.bytes) return ZONA_ROJA;
  if (suyo.situacion === 'cuarentena') return LIBERADA;
  return granulo < enteros ? 0 : sueltos;
}

/** La cuenta que hace el código que añade el compilador antes de cada acceso de 1, 2 o 4 bytes. */
export function sePuede(estado: EstadoDeSombra, direccion: number, ancho: number): boolean {
  const sombra = sombraDe(estado, direccion);
  return sombra === 0 || (sombra < GRANULO && (direccion % GRANULO) + ancho <= sombra);
}

/** La primera dirección prohibida de un trozo, o `null` si se puede tocar entero. */
const primeraProhibida = (estado: EstadoDeSombra, desde: number, bytes: number): number | null => {
  for (let direccion = desde; direccion < desde + bytes; direccion += 1) {
    if (!sePuede(estado, direccion, 1)) return direccion;
  }
  return null;
};

/** Qué error es, por lo que dice la sombra. En un gránulo a medias, lo dice el siguiente. */
function avisoDeAcceso(estado: EstadoDeSombra, direccion: number): Aviso {
  const suya = sombraDe(estado, direccion);
  const sombra = suya < GRANULO ? sombraDe(estado, direccion + GRANULO) : suya;
  return { por: sombra === LIBERADA ? 'liberada' : 'zona-roja', direccion, sombra };
}

const avisar = (estado: EstadoDeSombra, aviso: Aviso): Resultado<EstadoDeSombra> => ({
  estado,
  hechos: [],
  final: { clase: 'avisa', aviso },
});

function pedirBloque(
  estado: EstadoDeSombra,
  { variable, bytes }: Extract<Instruccion, { tipo: 'pedir' }>,
  bloque: string,
): Resultado<EstadoDeSombra> {
  const zona = zonaRojaDe(bytes);
  const clase = claseDe(Math.ceil(bytes / GRANULO) * GRANULO + zona);
  const { lugar, clases } = coger(estado.clases, clase);
  const nuevo: BloqueConZonas = {
    bloque,
    lugar,
    bytes,
    situacion: 'vivo',
    memoria: ceros(bytes).map(() => RELLENO),
  };
  const mismoSitio = (uno: BloqueConZonas): boolean =>
    uno.lugar.clase === lugar.clase && uno.lugar.numero === lugar.numero;
  const antes = estado.bloques.filter(mismoSitio);
  const direccion = direccionDe(nuevo);
  const entrega: Hecho = {
    tipo: 'entrega',
    variable,
    bloque,
    bytes,
    direccion,
    antesDe: antes.map((uno) => uno.bloque),
    alMismoTiempoQue: null,
  };
  return {
    estado: {
      ...estado,
      clases,
      variables: { ...estado.variables, [variable]: direccion },
      bloques: [...estado.bloques.filter((uno) => !mismoSitio(uno)), nuevo],
    },
    hechos: [entrega],
    final: SIGUE,
  };
}

function liberarBloque(
  estado: EstadoDeSombra,
  variable: string,
  propio: string | null,
): Resultado<EstadoDeSombra> {
  const direccion = estado.variables[variable] ?? 0;
  if (direccion === 0) return { estado, hechos: [{ tipo: 'libera-nulo', variable }], final: SIGUE };
  const suyo = bloqueEn(estado, direccion);
  if (suyo?.situacion === 'cuarentena') return avisar(estado, { por: 'doble-liberacion', direccion });
  if (suyo?.situacion !== 'vivo') return avisar(estado, { por: 'libera-lo-que-no-es', direccion });
  const { cuarentena, clases, bloques } = estado;
  const situacion = cuarentena ? 'cuarentena' : 'libre';
  const hechos: Hecho[] = [seLibera(variable, suyo.bloque, propio)];
  if (cuarentena) hechos.push({ tipo: 'cuarentena', variable, bloque: suyo.bloque });
  return {
    estado: {
      ...estado,
      clases: cuarentena ? clases : dejar(clases, suyo.lugar),
      bloques: bloques.map((uno) => (uno === suyo ? { ...suyo, situacion } : uno)),
    },
    hechos,
    final: SIGUE,
  };
}

function escribirEn(
  estado: EstadoDeSombra,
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
): Resultado<EstadoDeSombra> {
  const direccion = (estado.variables[variable] ?? 0) + desde;
  const suyo = bloqueEn(estado, direccion);
  if (suyo === undefined) return avisar(estado, avisoDeAcceso(estado, direccion));
  const dentro = direccion - direccionDe(suyo);
  const cambiado = { ...suyo, memoria: ponerBytes(suyo.memoria, dentro, nuevos) };
  return {
    estado: { ...estado, bloques: estado.bloques.map((uno) => (uno === suyo ? cambiado : uno)) },
    hechos: [
      {
        tipo: 'escribe',
        variable,
        desde,
        bytes: nuevos.length,
        pisa: suyo.bloque === propio ? [] : [{ clase: 'datos', bloque: suyo.bloque }],
      },
    ],
    final: SIGUE,
  };
}

/** Los bloques vivos a los que apunta algún trozo de 8 bytes de estos, sean o no punteros. */
function apuntados(estado: EstadoDeSombra, { memoria }: BloqueConZonas): readonly BloqueConZonas[] {
  const cuantos = Math.floor(memoria.length / BYTES_DE_UN_PUNTERO);
  return Array.from({ length: cuantos }, (_, lugar) => {
    const valor = leerEntero(memoria, lugar * BYTES_DE_UN_PUNTERO, BYTES_DE_UN_PUNTERO);
    return estado.bloques.filter(
      (uno) => uno.situacion === 'vivo' && valor >= direccionDe(uno) && valor < direccionDe(uno) + uno.bytes,
    );
  }).flat();
}

/**
 * LeakSanitizer, que va con ASan: al acabar, sigue los punteros desde las variables. Lo que no alcanza se
 * ha perdido, y es una fuga indirecta si apunta a ello otro bloque perdido.
 */
export function buscarFugas(estado: EstadoDeSombra): Aviso | null {
  const vistos = new Set<BloqueConZonas>();
  const porVer = Object.values(estado.variables).flatMap((direccion) =>
    estado.bloques.filter((uno) => uno.situacion === 'vivo' && direccionDe(uno) === direccion),
  );
  for (let uno = porVer.pop(); uno !== undefined; uno = porVer.pop()) {
    if (vistos.has(uno)) continue;
    vistos.add(uno);
    porVer.push(...apuntados(estado, uno));
  }
  const perdidos = estado.bloques.filter((uno) => uno.situacion === 'vivo' && !vistos.has(uno));
  if (perdidos.length === 0) return null;
  const indirectos = new Set(
    perdidos.flatMap((uno) => apuntados(estado, uno).filter((otro) => otro !== uno)),
  );
  const nombres = (cuales: readonly BloqueConZonas[]): readonly string[] =>
    cuales.map(({ bloque }) => bloque);
  return {
    por: 'fugas',
    directas: nombres(perdidos.filter((uno) => !indirectos.has(uno))),
    indirectas: nombres(perdidos.filter((uno) => indirectos.has(uno))),
  };
}

/** Ejecuta una instrucción. `propio` es el bloque que cree tener la variable que usa. */
export function ejecutarConSombra(
  estado: EstadoDeSombra,
  instruccion: Sencilla,
  { bloque, propio }: { readonly bloque: string; readonly propio: string | null },
): Resultado<EstadoDeSombra> {
  switch (instruccion.tipo) {
    case 'pedir':
      return pedirBloque(estado, instruccion, bloque);
    case 'liberar':
      return liberarBloque(estado, instruccion.variable, propio);
    case 'copiar':
    case 'olvidar':
      return moverVariable(estado, instruccion, 0);
    case 'terminar': {
      const fugas = buscarFugas(estado);
      return fugas === null ? { estado, hechos: [{ tipo: 'acaba' }], final: SIGUE } : avisar(estado, fugas);
    }
    case 'escribir':
    case 'texto':
    case 'enlazar':
    case 'leer':
      return tocar(estado, instruccion, propio);
  }
}

function tocar(
  estado: EstadoDeSombra,
  instruccion: Acceso,
  propio: string | null,
): Resultado<EstadoDeSombra> {
  const variable = instruccion.tipo === 'enlazar' ? instruccion.en : instruccion.variable;
  const desde = instruccion.tipo === 'texto' ? 0 : instruccion.desde;
  const base = estado.variables[variable] ?? 0;
  if (base === 0) return { estado, hechos: [], final: { clase: 'muere', direccion: desde } };
  const direccion = base + desde;
  if (instruccion.tipo === 'texto') {
    // `strcpy` lo intercepta la biblioteca de ASan, que mira todo el destino antes de copiar nada.
    const nuevos = bytesDeTexto(instruccion.texto);
    const prohibida = primeraProhibida(estado, direccion, nuevos.length);
    return prohibida === null
      ? escribirEn(estado, { variable, desde, nuevos, propio })
      : avisar(estado, avisoDeAcceso(estado, prohibida));
  }
  if (instruccion.tipo === 'enlazar') {
    if (sombraDe(estado, direccion) !== 0) return avisar(estado, avisoDeAcceso(estado, direccion));
    const nuevos = trocear(estado.variables[instruccion.variable] ?? 0, BYTES_DE_UN_PUNTERO);
    const escrito = escribirEn(estado, { variable, desde, nuevos, propio });
    return {
      ...escrito,
      hechos: [...escrito.hechos, { tipo: 'enlaza', en: variable, variable: instruccion.variable }],
    };
  }
  if (!sePuede(estado, direccion, instruccion.ancho)) return avisar(estado, avisoDeAcceso(estado, direccion));
  if (instruccion.tipo === 'escribir') {
    return escribirEn(estado, {
      variable,
      desde,
      nuevos: trocear(instruccion.valor, instruccion.ancho),
      propio,
    });
  }
  const suyo = bloqueEn(estado, direccion);
  const memoria = suyo?.memoria ?? [];
  const valor =
    suyo === undefined ? 0 : leerEntero(memoria, direccion - direccionDe(suyo), instruccion.ancho);
  const de =
    suyo === undefined || suyo.bloque === propio ? [] : [{ clase: 'datos', bloque: suyo.bloque } as const];
  return {
    estado,
    hechos: [{ tipo: 'lee', variable, desde, ancho: instruccion.ancho, valor, de }],
    final: SIGUE,
  };
}
