/** Dónde está cada línea de la última lista: qué cabe en cada sitio y qué parte sirve. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { mesaDeLaCurva } from '#dominio/instrumentos/ins-curva-de-latencias/instrumento.ts';
import {
  enCiclos,
  medidaDe,
  motor,
  nombreDe,
  tamano,
} from '#dominio/instrumentos/ins-curva-de-latencias/motor.ts';
import type { Configuracion, Estado } from '#dominio/instrumentos/ins-curva-de-latencias/motor.ts';
import type { Serie } from '../formas/Grafica.tsx';

export interface Piso {
  readonly id: IdPieza;
  readonly nombre: string;
  /** Lo que se sabe de él antes de medir nada: cuánto le cabe y lo que tarda. */
  readonly datos: readonly string[];
  /** Los KiB de lista que le caben. En la memoria caben todos. */
  readonly hasta: number | null;
  /** Qué parte de la última lista sirve, de 0 a 1. */
  readonly sirve: number | null;
}

const laUltima = (estado: Estado) => (estado.ultima === null ? null : medidaDe(estado, estado.ultima));

export function pisosDe(estado: Estado): readonly Piso[] {
  const servidas = laUltima(estado)?.servidas ?? [];
  const lineas = servidas.reduce((suma, cuantas) => suma + cuantas, 0);
  const sirve = (piso: number): number | null => {
    const cuantas = servidas[piso];
    return cuantas === undefined ? null : cuantas / lineas;
  };
  return [
    ...estado.caches.map(({ kib, ciclos }, nivel) => ({
      id: `cache/${nivel}`,
      nombre: nombreDe(nivel),
      datos: [`caben ${tamano(kib)}`, enCiclos(ciclos)],
      hasta: kib,
      sirve: sirve(nivel),
    })),
    {
      id: 'memoria',
      nombre: 'Memoria',
      datos: [enCiclos(estado.memoria)],
      hasta: null,
      sirve: sirve(estado.caches.length),
    },
  ];
}

export function tlbDe(estado: Estado): Piso | null {
  const { tlb, pagina } = estado;
  if (tlb === null) return null;
  const medida = laUltima(estado);
  return {
    id: 'tlb',
    nombre: 'TLB',
    datos: [`${tlb.entradas} páginas de ${tamano(pagina)}`],
    hasta: tlb.entradas * pagina,
    sirve: medida === null ? null : 1 - medida.sinTraduccion,
  };
}

/** Cuántas de cada cien, sin decir que no hay ninguna ni que están todas cuando no es verdad. */
export function deCadaCien(parte: number): string {
  if (parte > 0 && parte < 0.01) return '<1 %';
  if (parte < 1 && parte > 0.99) return '>99 %';
  return `${Math.round(parte * 100)} %`;
}

export const puntosDe = ({ medidas }: Estado): Serie['puntos'] =>
  medidas.flatMap((medida) => (medida === null ? [] : [[medida.kib, medida.ciclos] as const]));

/** Las dos historias de una escena que compara, cada una con su nombre. */
function lasDos(escena: string): readonly { nombre: string; configuracion: Configuracion }[] {
  const suya = mesaDeLaCurva.escenarios.find(({ id }) => id === escena);
  if (suya?.comparar === undefined) return [];
  const { rotulos, configuracion } = suya.comparar;
  return [
    { nombre: rotulos[0], configuracion: suya.configuracion },
    { nombre: rotulos[1], configuracion },
  ];
}

/**
 * La curva de esta historia y, si se compara con otra, también la suya, medida solo hasta donde va esta. Las dos en el
 * mismo dibujo, porque lo que hay que ver es dónde dejan de ir juntas.
 */
export function curvasDe(escena: string, estado: Estado): readonly Serie[] {
  const historias = lasDos(escena);
  const esta = historias.find(({ configuracion }) => configuracion.pagina === estado.pagina);
  const otra = historias.find((una) => una !== esta);
  const suya: Serie = { nombre: esta?.nombre ?? 'Un salto', puntos: puntosDe(estado) };
  if (esta === undefined || otra === undefined) return [suya];
  const medidos = estado.medidas.flatMap((medida) => (medida === null ? [] : [medida.kib]));
  const deLaOtra = medidos.reduce(
    (hasta, kib) => motor.reducir(hasta, { tipo: 'medir', kib }).estado,
    motor.iniciar(otra.configuracion),
  );
  return [suya, { nombre: otra.nombre, puntos: puntosDe(deLaOtra) }];
}
