/** Las cuentas del dibujo de `ins-protocolo-de-coherencia`: la partitura, el carril de cada protocolo y qué viaja. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { Estado, Suceso } from '#dominio/instrumentos/ins-protocolo-de-coherencia/instrumento.ts';
import { BYTES_POR_LINEA } from '#dominio/instrumentos/ins-protocolo-de-coherencia/protocolo.ts';
import type {
  Acceso,
  Hecho,
  Protocolo,
  Sistema,
  Variable,
} from '#dominio/instrumentos/ins-protocolo-de-coherencia/protocolo.ts';
import type { Viaje } from '#ui/laboratorio/vista.ts';

export const lineaDe = ({ byte }: Variable): number => Math.floor(byte / BYTES_POR_LINEA);

/** Las variables que caen en una línea, con su lugar en la lista. */
export const variablesDe = (
  { variables }: Sistema,
  linea: number,
): readonly { readonly lugar: number; readonly nombre: string }[] =>
  variables.flatMap((variable, lugar) =>
    lineaDe(variable) === linea ? [{ lugar, nombre: variable.nombre }] : [],
  );

/** Lo que ha hecho un protocolo en este paso, si en él ha habido algún acceso. */
export function hechoDe(
  sucesos: readonly Suceso[],
  protocolo: Protocolo,
): { readonly acceso: Acceso; readonly hecho: Hecho } | null {
  for (const suceso of sucesos) {
    if (suceso.tipo === 'atendido' && suceso.protocolos.includes(protocolo)) return suceso;
  }
  return null;
}

// ---------------------------------------------------------------------------------------------------
// La partitura

export interface Nota {
  readonly acceso: Acceso;
  readonly cuando: 'antes' | 'ahora' | 'despues';
}

/** Los accesos en fila: los de la lista y, si el lector acaba de colar uno, también el suyo. */
export function partituraDe(
  lista: readonly Acceso[],
  { pendientes }: Pick<Estado, 'pendientes'>,
  anterior: Pick<Estado, 'pendientes'> | null,
  sucesos: readonly Suceso[],
): readonly Nota[] {
  const hechos = lista.length - pendientes.length;
  const [suceso] = sucesos;
  const deLaLista = anterior !== null && anterior.pendientes.length > pendientes.length;
  const colado = suceso?.tipo === 'atendido' && !deLaLista ? suceso.acceso : null;
  const notas = lista.map((acceso, lugar): Nota => {
    if (lugar >= hechos) return { acceso, cuando: 'despues' };
    return { acceso, cuando: deLaLista && lugar === hechos - 1 ? 'ahora' : 'antes' };
  });
  return colado === null ? notas : notas.toSpliced(hechos, 0, { acceso: colado, cuando: 'ahora' });
}

// ---------------------------------------------------------------------------------------------------
// El carril

/** El centro de una columna, en tantos por ciento: los núcleos por orden y, al final, la memoria. */
export const centroDe = (lugar: number | 'memoria', nucleos: number): number =>
  ((lugar === 'memoria' ? nucleos : lugar) + 0.5) * (100 / (nucleos + 1));

/** De una columna a otra, por debajo de las hojas: baja, va hasta allí y sube. */
export function curvaDe(desde: number | 'memoria', hacia: number | 'memoria', nucleos: number): string {
  const [sale, llega] = [centroDe(desde, nucleos), centroDe(hacia, nucleos)];
  return `M${sale} 0V60H${llega}V0`;
}

/** Lo que se lee en el carril de un protocolo cuando no sale ningún mensaje. */
export function sinMensajes({ peticion, callado }: Hecho): string | null {
  if (peticion !== null) return null;
  return callado ? 'E → M, sin avisar' : 'acierta, sin mensajes';
}

export const mensajeDe = ({ peticion }: Hecho): string => (peticion === 'leer' ? 'GetS' : 'GetM');

// ---------------------------------------------------------------------------------------------------
// Lo que viaja

const LA_PETICION = [0, 0.42] as const;
const LA_LINEA = [0.48, 0.94] as const;

/** «a 1 · b 0», con los números que lleva la línea. */
function contenidoDe(sistema: Sistema, linea: number, valores: readonly number[]): string {
  return variablesDe(sistema, linea)
    .map(({ lugar, nombre }) => `${nombre} ${valores[lugar] ?? 0}`)
    .join(' · ');
}

/** Los mensajes de un paso, en los tres protocolos: la petición a quien la oye y la línea a quien la recibe. */
export function viajesDe(sucesos: readonly Suceso[], anterior: Estado): readonly Viaje[] {
  return anterior.sistemas.flatMap((sistema): readonly Viaje[] => {
    const { protocolo, variables, lineas } = sistema;
    const suyo = hechoDe(sucesos, protocolo);
    const variable = suyo === null ? undefined : variables[suyo.acceso.variable];
    if (suyo === null || variable === undefined || suyo.hecho.peticion === null) return [];
    const { acceso, hecho } = suyo;
    const linea = lineaDe(variable);
    const idDe = (lugar: number | 'memoria'): IdPieza =>
      `${protocolo}/${lugar === 'memoria' ? 'memoria' : `nucleo-${lugar}`}/linea-${linea}`;
    const quien = idDe(acceso.nucleo);
    const laOyen = [...new Set([...(hecho.da === null ? [] : [hecho.da]), ...hecho.invalidados])];
    const peticion = laOyen.map((lugar) => ({
      desde: quien,
      hacia: idDe(lugar),
      que: mensajeDe(hecho),
      tramo: LA_PETICION,
    }));
    if (hecho.da === null) return peticion;
    const previa = lineas[linea];
    const valores = (hecho.da === 'memoria' ? previa?.memoria : previa?.copias[hecho.da]?.valores) ?? [];
    const lleva = { desde: idDe(hecho.da), que: contenidoDe(sistema, linea, valores), tramo: LA_LINEA };
    return [
      ...peticion,
      { ...lleva, hacia: quien },
      ...(hecho.escribeMemoria ? [{ ...lleva, hacia: idDe('memoria') }] : []),
    ];
  });
}
