/** Las cuentas del dibujo de `ins-pruebas-de-tornasol`: columnas, ataduras, cables y de dónde sale cada valor. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { Estado, Suceso } from '#dominio/instrumentos/ins-pruebas-de-tornasol/instrumento.ts';
import { atadosA, resultadoDe } from '#dominio/instrumentos/ins-pruebas-de-tornasol/tornasol.ts';
import type { Acceso, IdAcceso, Prueba } from '#dominio/instrumentos/ins-pruebas-de-tornasol/tornasol.ts';
import type { Viaje } from '#ui/laboratorio/vista.ts';

export interface Tarjeta {
  readonly id: IdAcceso;
  readonly pieza: IdPieza;
  readonly hilo: number;
  readonly acceso: Acceso;
  /** Su sitio contando todos los hilos seguidos, cada uno en el orden de su programa. */
  readonly columna: number;
}

export const tarjetasDe = ({ hilos }: Prueba): readonly Tarjeta[] =>
  hilos
    .flatMap(({ accesos }, hilo) =>
      accesos.map((acceso, lugar) => ({
        id: `${hilo}.${lugar}`,
        pieza: `hilo-${hilo}/acceso-${lugar}`,
        hilo,
        acceso,
      })),
    )
    .map((tarjeta, columna) => ({ ...tarjeta, columna }));

export const textoDe = (acceso: Acceso): string =>
  acceso.clase === 'escribe' ? `${acceso.en} = 1` : `${acceso.registro} = ${acceso.en}`;

/** El centro de una columna, en tantos por ciento. Las de arriba y las de la fila miden lo mismo. */
export const centroDe = (columna: number, cuantas: number): number => ((columna + 0.5) * 100) / cuantas;

/** De su sitio en el programa al que ocupa en la fila. Si dos de un hilo se cruzan, uno ha adelantado al otro. */
export function cableDe(columna: number, lugar: number, cuantas: number): string {
  const [sale, llega] = [centroDe(columna, cuantas), centroDe(lugar, cuantas)];
  return `M${sale} 0C${sale} 55 ${llega} 45 ${llega} 100`;
}

/** Si un acceso ha entrado en la fila antes que otro que va delante de él en su programa. */
export function seAdelanta({ prueba, fila }: Estado, { id, hilo, columna }: Tarjeta): boolean {
  const lugar = fila.indexOf(id);
  return tarjetasDe(prueba).some((otra) => {
    const suyo = fila.indexOf(otra.id);
    return lugar !== -1 && otra.hilo === hilo && otra.columna < columna && (suyo === -1 || suyo > lugar);
  });
}

export interface Atadura {
  readonly antes: Tarjeta;
  readonly despues: Tarjeta;
  /** Si el de antes ya está en la fila, y no hay nada que esperar. */
  readonly suelta: boolean;
}

/** Las parejas de un hilo que el modelo no deja cambiar de orden. */
export function atadurasDe({ prueba, modelo, fila }: Estado): readonly Atadura[] {
  const tarjetas = tarjetasDe(prueba);
  return tarjetas.flatMap((despues) => {
    const atados = atadosA(prueba, modelo, despues.id);
    return tarjetas
      .filter(({ id }) => atados.includes(id))
      .map((antes) => ({ antes, despues, suelta: fila.includes(antes.id) }));
  });
}

/** Un arco de una columna a otra, por encima. Los largos suben más, para no taparse con los cortos. */
export function arcoDe(desde: number, hasta: number, cuantas: number): string {
  const [sale, llega] = [centroDe(desde, cuantas), centroDe(hasta, cuantas)];
  const alto = Math.abs(hasta - desde) === 1 ? 45 : 5;
  return `M${sale} 100C${sale} ${alto} ${llega} ${alto} ${llega} 100`;
}

/** La escritura que da su valor a una lectura de la fila, o `null` si lee el 0 del principio. */
export function fuenteDe({ prueba, fila }: Estado, lectura: Tarjeta): Tarjeta | null {
  const lugar = fila.indexOf(lectura.id);
  if (lugar === -1 || lectura.acceso.clase === 'escribe') return null;
  const { en } = lectura.acceso;
  const visibles = tarjetasDe(prueba).filter(({ id, hilo, columna, acceso }) => {
    if (acceso.clase !== 'escribe' || acceso.en !== en) return false;
    const enSuPrograma = hilo === lectura.hilo && columna < lectura.columna;
    return enSuPrograma || fila.slice(0, lugar).includes(id);
  });
  return visibles[0] ?? null;
}

export interface Muestra {
  readonly registro: string;
  readonly busca: number;
  /** `null` si su lectura todavía no está en la fila. */
  readonly leido: number | null;
}

/** Lo que ha leído cada registro, al lado de lo que se busca. */
export function muestrasDe({ prueba, modelo, fila }: Estado): readonly Muestra[] {
  const leido = resultadoDe(prueba, modelo, fila);
  return Object.entries(prueba.busca).map(([registro, busca]) => ({
    registro,
    busca,
    leido: leido[registro] ?? null,
  }));
}

/** La tarjeta se mueve ella. Lo que viaja es el valor que toma una lectura, hasta la tira del resultado. */
export function viajesDe(sucesos: readonly Suceso[], estado: Estado): readonly Viaje[] {
  return sucesos.flatMap((suceso): readonly Viaje[] => {
    if (suceso.tipo !== 'puesto' || suceso.lee === null) return [];
    const lectura = tarjetasDe(estado.prueba).find(({ id }) => id === suceso.id);
    if (lectura?.acceso.clase !== 'lee') return [];
    return [
      {
        desde: fuenteDe(estado, lectura)?.pieza ?? 'fila',
        hacia: 'resultado',
        que: `${lectura.acceso.registro} = ${suceso.lee.valor}`,
        tramo: [0.35, 0.95],
      },
    ];
  });
}
