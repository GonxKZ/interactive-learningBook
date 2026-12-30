/**
 * Listas de huecos con cabecera delante de cada bloque y fusión con los vecinos, como el asignador de
 * Doug Lea del que sale el `malloc` de glibc. Cada trozo mide un múltiplo de 16 y como poco 32, que es lo
 * que ocupan la cabecera, los dos enlaces de la lista y el tamaño repetido al final de un hueco.
 *
 * La política de búsqueda se elige: el primero que sirva, el siguiente desde la última vez, el que menos
 * sobra, el que más sobra o la lista de su tamaño.
 */
import { redondear } from './terreno.ts';
import type { Asignador, Hecho, IdDeBloque, Movimiento, Trozo } from './terreno.ts';

export const CABECERA = 8;
const ALINEACION = 16;
const TROZO_MINIMO = 32;
/** El primer trozo empieza aquí, para que los datos, que van detrás de la cabecera, caigan en 16. */
const PRINCIPIO = ALINEACION - CABECERA;

export type Politica = 'primero' | 'siguiente' | 'mejor' | 'peor' | 'por-tamanos';

interface TrozoDeLista {
  readonly desde: number;
  readonly bytes: number;
  readonly bloque: { readonly id: IdDeBloque; readonly pedidos: number } | null;
  /** Cuándo quedó libre: entre dos huecos iguales sale antes el que lleva más tiempo. */
  readonly turno: number;
}

export interface EstadoDeLista {
  readonly clase: 'lista';
  readonly terreno: number;
  readonly politica: Politica;
  readonly fusion: boolean;
  /** Todos los trozos, ocupados o libres, en orden de dirección. */
  readonly trozos: readonly TrozoDeLista[];
  /** Dónde empieza a mirar la política «siguiente». */
  readonly rastro: number;
  readonly turno: number;
}

/** Lo que ocupa un bloque de `bytes` con su cabecera. */
export const trozoPara = (bytes: number): number =>
  Math.max(TROZO_MINIMO, redondear(bytes + CABECERA, ALINEACION));

export const crearLista = (terreno: number, politica: Politica, fusion: boolean): EstadoDeLista => ({
  clase: 'lista',
  terreno,
  politica,
  fusion,
  trozos: [{ desde: PRINCIPIO, bytes: terreno - ALINEACION, bloque: null, turno: 0 }],
  rastro: 0,
  turno: 1,
});

/**
 * En qué lista de las de dlmalloc está un hueco: una por cada múltiplo de 16 hasta 1008 bytes, y a
 * partir de ahí listas que abarcan 64, 512 y 4096 bytes (`largebin_index_64` en glibc).
 */
export function listaDe(bytes: number): number {
  if (bytes < 1024) return bytes / 16;
  if (bytes >> 6 <= 48) return 48 + (bytes >> 6);
  if (bytes >> 9 <= 20) return 91 + (bytes >> 9);
  return 110 + Math.min(bytes >> 12, 10);
}

/** En qué orden se miran los huecos con cada política. */
function enOrden({ trozos, politica, rastro }: EstadoDeLista, necesita: number): readonly TrozoDeLista[] {
  const huecos = trozos.filter(({ bloque }) => bloque === null);
  switch (politica) {
    case 'primero':
    case 'mejor':
    case 'peor':
      return huecos;
    case 'siguiente':
      return [
        ...huecos.filter(({ desde }) => desde >= rastro),
        ...huecos.filter(({ desde }) => desde < rastro),
      ];
    case 'por-tamanos':
      return huecos
        .filter(({ bytes }) => listaDe(bytes) >= listaDe(necesita))
        .toSorted((a, b) => a.bytes - b.bytes || a.turno - b.turno);
  }
}

/** Mira los huecos uno a uno y devuelve el elegido. Mejor y peor ajuste tienen que verlos todos. */
function buscar(
  estado: EstadoDeLista,
  necesita: number,
): { readonly elegido: TrozoDeLista | null; readonly miradas: readonly Hecho[] } {
  const miradas: Hecho[] = [];
  const mirarTodos = estado.politica === 'mejor' || estado.politica === 'peor';
  let elegido: TrozoDeLista | null = null;
  for (const hueco of enOrden(estado, necesita)) {
    const { desde, bytes } = hueco;
    const cabe = bytes >= necesita;
    const gana =
      elegido === null || (estado.politica === 'peor' ? bytes > elegido.bytes : bytes < elegido.bytes);
    const veredicto = ((): 'pequeno' | 'sirve' | 'apuntado' | 'descartado' => {
      if (!cabe) return 'pequeno';
      if (!mirarTodos) return 'sirve';
      return gana ? 'apuntado' : 'descartado';
    })();
    miradas.push({ tipo: 'mira', desde, bytes, necesita, veredicto });
    if (cabe && gana) elegido = hueco;
    if (veredicto === 'sirve') break;
  }
  return { elegido, miradas };
}

const huecosDe = ({ trozos }: EstadoDeLista): readonly TrozoDeLista[] =>
  trozos.filter(({ bloque }) => bloque === null);

const mayorPeticion = (estado: EstadoDeLista): number =>
  Math.max(0, ...huecosDe(estado).map(({ bytes }) => bytes - CABECERA));

function pedir(estado: EstadoDeLista, id: IdDeBloque, pedidos: number): readonly Movimiento<EstadoDeLista>[] {
  const necesita = trozoPara(pedidos);
  const { elegido, miradas } = buscar(estado, necesita);
  const hechos: readonly Hecho[] = [
    { tipo: 'redondea', id, pedidos, bytes: necesita, porque: 'cabecera' },
    ...miradas,
  ];
  const mirando = hechos.map((hecho): Movimiento<EstadoDeLista> => ({ estado, hecho }));
  if (elegido === null) {
    const libres = huecosDe(estado).reduce((suma, { bytes }) => suma + bytes, 0);
    const mayor = mayorPeticion(estado);
    return [
      ...mirando,
      {
        estado,
        hecho: { tipo: 'no-cabe', id, pedidos, necesita, libres, mayor, porque: 'sin-sitio' },
      },
    ];
  }
  const { desde, bytes, turno } = elegido;
  // Un resto de menos de 32 bytes no puede ser un hueco: se queda dentro del bloque.
  const resto = bytes - necesita >= TROZO_MINIMO ? bytes - necesita : 0;
  const suyo = bytes - resto;
  const sustituir = (nuevos: readonly TrozoDeLista[]): readonly TrozoDeLista[] =>
    estado.trozos.flatMap((trozo) => (trozo === elegido ? nuevos : [trozo]));
  const sobrante: readonly TrozoDeLista[] =
    resto === 0 ? [] : [{ desde: desde + suyo, bytes: resto, bloque: null, turno: estado.turno }];
  const partido: EstadoDeLista = {
    ...estado,
    trozos: sustituir([{ desde, bytes: suyo, bloque: null, turno }, ...sobrante]),
    turno: estado.turno + sobrante.length,
  };
  const entregado: EstadoDeLista = {
    ...partido,
    trozos: sustituir([{ desde, bytes: suyo, bloque: { id, pedidos }, turno }, ...sobrante]),
    rastro: desde + suyo,
  };
  return [
    ...mirando,
    ...(resto === 0
      ? []
      : [
          {
            estado: partido,
            hecho: { tipo: 'parte', desde, bytes: suyo, resto, en: 'justo' },
          } as const,
        ]),
    {
      estado: entregado,
      hecho: { tipo: 'entrega', id, desde, bytes: suyo, cabecera: CABECERA, pedidos },
    },
  ];
}

function liberar(estado: EstadoDeLista, id: IdDeBloque): readonly Movimiento<EstadoDeLista>[] {
  const indice = estado.trozos.findIndex(({ bloque }) => bloque?.id === id);
  const bloque = estado.trozos[indice];
  if (bloque === undefined) return [{ estado, hecho: { tipo: 'no-lo-tiene', id, porque: 'no-existe' } }];
  const { desde, bytes } = bloque;
  let actual: TrozoDeLista = { desde, bytes, bloque: null, turno: estado.turno };
  const antes = estado.trozos.slice(0, indice);
  const despues = estado.trozos.slice(indice + 1);
  const conTrozos = (...partes: readonly (readonly TrozoDeLista[])[]): EstadoDeLista => ({
    ...estado,
    trozos: partes.flat(),
    turno: estado.turno + 1,
  });
  const suelto = conTrozos(antes, [actual], despues);
  const movimientos: Movimiento<EstadoDeLista>[] = [
    { estado: suelto, hecho: { tipo: 'suelta', id, desde, bytes } },
  ];
  const noFunde = (
    lado: 'delante' | 'detras',
    vecino: TrozoDeLista | undefined,
    ahora: EstadoDeLista,
  ): Movimiento<EstadoDeLista> => {
    const porque = vecino === undefined ? 'borde' : vecino.bloque === null ? 'sin-fusion' : 'ocupado';
    return { estado: ahora, hecho: { tipo: 'no-funde', lado, porque } };
  };
  const [derecha, ...resto] = despues;
  const izquierda = antes.at(-1);
  let detras = despues;
  if (estado.fusion && derecha?.bloque === null) {
    actual = { ...actual, bytes: actual.bytes + derecha.bytes };
    detras = resto;
    movimientos.push({
      estado: conTrozos(antes, [actual], detras),
      hecho: { tipo: 'funde', lado: 'detras', desde: actual.desde, bytes: actual.bytes },
    });
  } else {
    movimientos.push(noFunde('detras', derecha, suelto));
  }
  if (estado.fusion && izquierda?.bloque === null) {
    actual = { ...actual, desde: izquierda.desde, bytes: izquierda.bytes + actual.bytes };
    movimientos.push({
      estado: conTrozos(antes.slice(0, -1), [actual], detras),
      hecho: { tipo: 'funde', lado: 'delante', desde: actual.desde, bytes: actual.bytes },
    });
  } else {
    movimientos.push(noFunde('delante', izquierda, conTrozos(antes, [actual], detras)));
  }
  return movimientos;
}

export const lista: Asignador<EstadoDeLista> = {
  pedir: (estado, { id, bytes }) => pedir(estado, id, bytes),
  liberar,
  trozos: ({ trozos, terreno }) => [
    { clase: 'gestion', uso: 'borde', desde: 0, bytes: PRINCIPIO },
    ...trozos.map(({ desde, bytes, bloque }): Trozo =>
      bloque === null
        ? { clase: 'hueco', desde, bytes }
        : { clase: 'bloque', desde, bytes, cabecera: CABECERA, ...bloque },
    ),
    { clase: 'gestion', uso: 'borde', desde: terreno - PRINCIPIO, bytes: PRINCIPIO },
  ],
  mayorPeticion,
  alineacion: () => ALINEACION,
};

/** Las listas de huecos, cada una en el orden de sus enlaces: una por tamaño, o una sola con todos. */
export function listasDe(estado: EstadoDeLista): readonly (readonly number[])[] {
  const huecos = huecosDe(estado);
  if (estado.politica !== 'por-tamanos') return [huecos.map(({ desde }) => desde)];
  return [...Map.groupBy(huecos, ({ bytes }) => listaDe(bytes)).values()].map((suyos) =>
    suyos.toSorted((a, b) => a.bytes - b.bytes || a.turno - b.turno).map(({ desde }) => desde),
  );
}
