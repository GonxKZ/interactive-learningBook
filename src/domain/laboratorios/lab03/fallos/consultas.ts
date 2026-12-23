/** Preguntas sobre el estado que comparten las acciones, las piezas y los invariantes. */
import type {
  Enchufe,
  EstadoDeFallos,
  Marco,
  Orden,
  PaginaNombrada,
  Proceso,
  Region,
  RegionReservada,
} from './tipos.ts';

export const procesoLlamado = ({ procesos }: EstadoDeFallos, nombre: string): Proceso | undefined =>
  procesos.find((proceso) => proceso.nombre === nombre);

export const estaVivo = ({ senal }: Proceso): boolean => senal === null;

export const contiene = ({ inicio, paginas }: Region, pagina: number): boolean =>
  pagina >= inicio && pagina < inicio + paginas;

export const regionDe = (proceso: Proceso | undefined, pagina: number): RegionReservada | undefined =>
  proceso?.regiones.find((region) => contiene(region, pagina));

export const nombrar = (estado: EstadoDeFallos, proceso: string, pagina: number): PaginaNombrada => {
  const region = regionDe(procesoLlamado(estado, proceso), pagina);
  return {
    proceso,
    pagina,
    en: region === undefined ? null : { region: region.nombre, indice: pagina - region.inicio },
  };
};

/** Qué página del objeto de la región corresponde a esta página del proceso. */
export const paginaDelObjeto = ({ inicio, archivo }: Region, pagina: number): number =>
  pagina - inicio + (archivo?.desde ?? 0);

/** Cuántas líneas de tablas llevan a cada marco, contando todos los procesos. */
export function usosDeMarcos({ procesos }: Pick<EstadoDeFallos, 'procesos'>): ReadonlyMap<number, number> {
  const usos = new Map<number, number>();
  for (const { tabla } of procesos) {
    for (const { marco } of Object.values(tabla)) {
      if (marco !== null) usos.set(marco, (usos.get(marco) ?? 0) + 1);
    }
  }
  return usos;
}

const conMarco = (proceso: Proceso | undefined): readonly Enchufe[] =>
  Object.values(proceso?.tabla ?? {}).filter(({ marco }) => marco !== null);

/** Páginas que tiene reservadas un proceso: todas sus direcciones, tengan marco o no. */
export const reservadas = (estado: EstadoDeFallos, nombre: string): number =>
  (procesoLlamado(estado, nombre)?.regiones ?? []).reduce((suma, { paginas }) => suma + paginas, 0);

/** Páginas de un proceso que tienen marco (RSS). La página de ceros no cuenta. */
export const residentes = (estado: EstadoDeFallos, nombre: string): number =>
  conMarco(procesoLlamado(estado, nombre)).length;

/** Lo que le toca pagar de cada marco si se reparte entre todos los que lo usan (PSS). */
export function proporcional(estado: EstadoDeFallos, nombre: string): number {
  const usos = usosDeMarcos(estado);
  return conMarco(procesoLlamado(estado, nombre)).reduce(
    (suma, { marco }) => suma + 1 / (marco === null ? 1 : (usos.get(marco) ?? 1)),
    0,
  );
}

/** Páginas que habría que encontrar si una región se llenara entera con cosas que no están en ningún archivo. */
export const comprometeUna = ({ compartida, escribir, archivo, paginas }: Region): number =>
  (compartida ? archivo === null : escribir) ? paginas : 0;

/** Lo que el sistema operativo ha prometido entre todos los procesos (Committed_AS). */
export function comprometidas({ procesos }: EstadoDeFallos): number {
  const compartidas = new Set<string>();
  let suma = 0;
  for (const region of procesos.flatMap(({ regiones }) => regiones)) {
    if (region.compartida && region.objeto !== null) {
      if (compartidas.has(region.objeto)) continue;
      compartidas.add(region.objeto);
    }
    suma += comprometeUna(region);
  }
  return suma;
}

export const marcoEn = ({ marcos }: EstadoDeFallos, cual: number): Marco | null => marcos[cual] ?? null;

export const libresEn = ({ marcos }: EstadoDeFallos): number =>
  marcos.filter((marco) => marco === null).length;

export const marcosEnUso = (estado: EstadoDeFallos): number => estado.marcos.length - libresEn(estado);

/** La próxima orden del guion que se puede cumplir. Las de un proceso que ya ha terminado se saltan. */
export function proximaOrden(
  estado: EstadoDeFallos,
): { readonly orden: Orden; readonly posicion: number } | null {
  const { guion } = estado.configuracion;
  for (let posicion = estado.empezadas; posicion < guion.length; posicion += 1) {
    const orden = guion[posicion];
    if (orden === undefined) break;
    const proceso = 'proceso' in orden ? procesoLlamado(estado, orden.proceso) : null;
    if (proceso === null || (proceso !== undefined && estaVivo(proceso))) return { orden, posicion };
  }
  return null;
}
