/**
 * Las tres memorias de atajos de un núcleo: la TLB pequeña, la grande y la caché de niveles intermedios.
 * Todas son listas de la entrada usada hace menos a la usada hace más, y al llenarse olvidan la última.
 */
import type { Arquitectura } from './arquitecturas.ts';
import type { EntradaDeTlb, NivelRecordado, Nucleo, Recordado } from './tipos.ts';

/** A quién pertenece una búsqueda: con identificador, cada proceso solo ve lo suyo y lo global. */
const esSuya = (entrada: EntradaDeTlb, identificador: number): boolean =>
  entrada.global || entrada.identificador === identificador;

const cubre = ({ pagina, bits }: EntradaDeTlb, direccion: bigint): boolean =>
  direccion >> BigInt(bits) === pagina;

export const buscarEnTlb = (
  tlb: readonly EntradaDeTlb[],
  direccion: bigint,
  identificador: number,
): EntradaDeTlb | undefined =>
  tlb.find((entrada) => cubre(entrada, direccion) && esSuya(entrada, identificador));

/** Pone la entrada la primera y olvida la que sobre. */
export const apuntar = <Entrada>(
  lista: readonly Entrada[],
  entrada: Entrada,
  { capacidad, esLaMisma }: { readonly capacidad: number; readonly esLaMisma: (otra: Entrada) => boolean },
): readonly Entrada[] => [entrada, ...lista.filter((otra) => !esLaMisma(otra))].slice(0, capacidad);

export const mismaPagina =
  (una: EntradaDeTlb) =>
  (otra: EntradaDeTlb): boolean =>
    una.pagina === otra.pagina && una.bits === otra.bits && una.identificador === otra.identificador;

export const mismoNivel =
  (uno: NivelRecordado) =>
  (otro: NivelRecordado): boolean =>
    uno.nivel === otro.nivel && uno.prefijo === otro.prefijo && uno.identificador === otro.identificador;

/** El prefijo de la dirección que decide qué línea se mira en un nivel. */
export const prefijoDe = ({ niveles }: Arquitectura, direccion: bigint, nivel: number): bigint =>
  direccion >> BigInt(niveles[nivel]?.bit ?? 0);

/** La línea recordada que más lecturas ahorra. */
export function buscarNivel(
  arquitectura: Arquitectura,
  recordados: readonly NivelRecordado[],
  direccion: bigint,
  identificador: number,
): NivelRecordado | undefined {
  return recordados
    .filter(
      (uno) =>
        uno.identificador === identificador && uno.prefijo === prefijoDe(arquitectura, direccion, uno.nivel),
    )
    .reduce<NivelRecordado | undefined>(
      (mejor, uno) => (mejor === undefined || uno.nivel > mejor.nivel ? uno : mejor),
      undefined,
    );
}

/** Si dos listas recuerdan las mismas líneas en el mismo orden. */
export const recuerdanLoMismo = (
  unas: readonly NivelRecordado[],
  otras: readonly NivelRecordado[],
): boolean =>
  unas.length === otras.length &&
  unas.every((una, posicion) => {
    const otra = otras[posicion];
    return otra !== undefined && mismoNivel(una)(otra);
  });

/**
 * Borra una página de un núcleo, sea global o del proceso indicado, y con ella todas las líneas intermedias
 * que recordaba de ese proceso, como INVLPG.
 */
export function borrarPagina(nucleo: Nucleo, direccion: bigint, identificador: number): Nucleo {
  const queda = (entrada: EntradaDeTlb): boolean =>
    !(cubre(entrada, direccion) && esSuya(entrada, identificador));
  return {
    ...nucleo,
    tlb1: nucleo.tlb1.filter(queda),
    tlb2: nucleo.tlb2.filter(queda),
    niveles: nucleo.niveles.filter((uno) => uno.identificador !== identificador),
  };
}

/**
 * Lo que borra un fallo de página: la página y, de las líneas intermedias, solo las del camino de esa dirección
 * (SDM §5.10.4.1, nota 3).
 */
export function borrarPorFallo(
  arquitectura: Arquitectura,
  nucleo: Nucleo,
  direccion: bigint,
  identificador: number,
): Nucleo {
  const esDelCamino = ({ identificador: suyo, prefijo, nivel }: NivelRecordado): boolean =>
    suyo === identificador && prefijo === prefijoDe(arquitectura, direccion, nivel);
  return {
    ...borrarPagina(nucleo, direccion, identificador),
    niveles: nucleo.niveles.filter((uno) => !esDelCamino(uno)),
  };
}

/** Borra todo menos las páginas globales, como al cargar CR3 sin identificadores. */
export const borrarTodo = (nucleo: Nucleo): Nucleo => ({
  ...nucleo,
  tlb1: nucleo.tlb1.filter(({ global }) => global),
  tlb2: nucleo.tlb2.filter(({ global }) => global),
  niveles: [],
});

/** Lo que recuerda un núcleo. Una página cuenta una vez aunque esté en las dos TLB. */
export const recordadoEn = ({
  tlb1,
  tlb2,
  niveles,
}: Pick<Nucleo, 'tlb1' | 'tlb2' | 'niveles'>): Recordado => ({
  traducciones: new Set(
    [...tlb1, ...tlb2].map(({ pagina, bits, identificador }) => `${pagina}/${bits}/${identificador}`),
  ).size,
  lineas: niveles.length,
});
