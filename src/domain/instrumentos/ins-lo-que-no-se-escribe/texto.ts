/** Dónde cae en el texto de un programa cada operación, y cómo quedaría si lo escribiera todo. */
import type { Tramo } from '#dominio/evidencia/evidencia.ts';
import { buscarTrozo, describirHallazgo } from '#dominio/evidencia/trozo.ts';
import type { Callada, Lugar, Operacion, Programa } from './programas.ts';

/** Un trozo del texto entre dos posiciones, sin incluir la segunda. */
interface Rango {
  readonly desde: number;
  readonly hasta: number;
}

function rangoDe(texto: string, { en, marca = en }: Lugar): Rango {
  const problema = describirHallazgo(en, 'el programa', buscarTrozo(texto, en));
  if (problema !== null) throw new Error(problema);
  const dentro = en.lastIndexOf(marca);
  if (dentro === -1) throw new Error(`«${marca}» no está en «${en}»`);
  const desde = texto.indexOf(en) + dentro;
  return { desde, hasta: desde + marca.length };
}

function tramoEntre(texto: string, { desde, hasta }: Rango): Tramo {
  const antes = texto.slice(0, desde).split('\n');
  const hastaElFinal = texto.slice(0, hasta).split('\n');
  return {
    linea: antes.length,
    columna: (antes.at(-1) ?? '').length + 1,
    lineaFinal: hastaElFinal.length,
    columnaFinal: (hastaElFinal.at(-1) ?? '').length + 1,
  };
}

export function tramosDe({ texto, donde }: Programa, operacion: Operacion): readonly Tramo[] {
  return donde[operacion].map((lugar) => tramoEntre(texto, rangoDe(texto, lugar)));
}

export function calladasDe({ calladas }: Programa, operacion: Operacion | null): readonly Callada[] {
  return calladas.filter((callada) => callada.operacion === operacion);
}

const DE_CADA_VUELTA: readonly Operacion[] = ['preguntar', 'llamar', 'sumar', 'volver', 'imprimir'];

/** Cuántas cosas ocurren sin estar escritas en una vuelta del bucle. */
export function calladasPorVuelta(programa: Programa): number {
  return DE_CADA_VUELTA.flatMap((operacion) => calladasDe(programa, operacion)).length;
}

export interface VersionExplicita {
  readonly texto: string;
  /** Lo que ha cambiado, en el orden del texto, y de qué callada es cada cambio. */
  readonly cambiados: readonly { readonly callada: string; readonly tramo: Tramo }[];
}

export function versionExplicita({ texto, calladas }: Programa): VersionExplicita {
  const cambios = calladas
    .flatMap(({ id, escrita }) =>
      escrita.map(({ donde, por }) => ({ callada: id, por, ...rangoDe(texto, donde) })),
    )
    .sort((a, b) => a.desde - b.desde);

  let escrito = '';
  let leido = 0;
  const cambiados: { readonly callada: string; readonly tramo: Tramo }[] = [];
  for (const { callada, por, desde, hasta } of cambios) {
    escrito += texto.slice(leido, desde);
    const principio = escrito.length;
    escrito += por;
    leido = hasta;
    cambiados.push({ callada, tramo: tramoEntre(escrito, { desde: principio, hasta: escrito.length }) });
  }
  return { texto: escrito + texto.slice(leido), cambiados };
}
