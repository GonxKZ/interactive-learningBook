/** Qué se enseña de cada momento: las líneas del programa, el camino del acceso, sus señales y las palabras. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { enHexadecimal, ocupanteDe, regionDe, STM32F429 } from '#dominio/cortex-m/mapa.ts';
import type { Estado, Palabra, Pedido, Resultado } from '#dominio/instrumentos/ins-mapa-de-memoria/estado.ts';
import { examinar } from '#dominio/instrumentos/ins-mapa-de-memoria/piezas.ts';
import { idDePalabra } from '#dominio/instrumentos/ins-mapa-de-memoria/textos.ts';
import { enLaFachada } from './edificio.ts';

export type Como = 'espera' | 'va' | 'bien' | 'mal';

export interface Linea {
  readonly lugar: number;
  readonly pedido: Pedido;
  readonly como: Como;
  /** La del acceso que se está viendo: el que está en marcha o, si no hay ninguno, el último que ha acabado. */
  readonly actual: boolean;
  /** Quién ha contestado, o nada si todavía no ha acabado. */
  readonly dice: string;
}

/** Los accesos que caben a la vista. Los de la escena son estos. */
export const LINEAS = 5;

const QUIEN: Readonly<Record<IdPieza, string>> = {
  flash: 'la flash',
  'memoria-sram': 'la SRAM',
  'puerto-a': 'el puerto A',
  'bloque-de-control': 'el bloque de control',
};

const cifraCorta = (numero: number): string => (numero < 10_000 ? String(numero) : enHexadecimal(numero));

function loQueDice({ pedido, contesta, fallo, leido }: Resultado): string {
  if (fallo === 'no-ejecutable') return 'ahí no se ejecuta';
  if (contesta === null) return 'no contesta nadie';
  const quien = `contesta ${QUIEN[contesta] ?? contesta}`;
  const seGuarda = contesta === 'memoria-sram' || contesta === 'puerto-a';
  if (pedido.clase !== 'leer' || !seGuarda) return quien;
  return `${quien}: ${leido === null ? 'ruido' : cifraCorta(leido)}`;
}

export function lineasALaVista({ hechos, enCurso, pendientes }: Estado): readonly Linea[] {
  const actual = enCurso === null ? hechos.length - 1 : hechos.length;
  const todas: readonly Omit<Linea, 'lugar' | 'actual'>[] = [
    ...hechos.map((hecho) => ({
      pedido: hecho.pedido,
      como: hecho.fallo === null ? ('bien' as const) : ('mal' as const),
      dice: loQueDice(hecho),
    })),
    ...(enCurso === null ? [] : [{ pedido: enCurso.pedido, como: 'va', dice: '' } as const]),
    ...pendientes.map((pedido) => ({ pedido, como: 'espera', dice: '' }) as const),
  ];
  const desde = Math.max(0, Math.min(todas.length - LINEAS, actual));
  return todas
    .map((linea, lugar) => ({ ...linea, lugar, actual: lugar === actual }))
    .slice(desde, desde + LINEAS);
}

export interface Senal {
  readonly region: IdPieza;
  /** En qué punto de la fachada, de 0 a 1. */
  readonly x: number;
  readonly como: Como;
}

/** Lo que se aparta una señal de otra que está en la misma dirección. */
const AL_LADO = 0.07;

/** Dónde deja su señal un acceso. Lo que falla en casa de alguien se pone al lado, para no tapar a lo que acertó. */
function sitioDe({ direccion }: Pedido, como: Como): Senal {
  const region = regionDe(direccion);
  const enCasa = como === 'mal' && ocupanteDe(STM32F429, direccion) !== null;
  return { region: region.id, x: enLaFachada(region, direccion) + (enCasa ? AL_LADO : 0), como };
}

const comoAcabo = ({ fallo }: Resultado): Como => (fallo === null ? 'bien' : 'mal');

export interface Destino extends Senal {
  /** La pieza a la que apunta el acceso. */
  readonly hacia: IdPieza;
  /** El bit del que es la dirección, cuando ya se ha averiguado que es un alias. */
  readonly bit: number | null;
}

/** Adónde va, o ha ido, el acceso que se está viendo. */
export function adondeVa(estado: Estado): Destino | null {
  const { enCurso, hechos } = estado;
  const hecho = hechos.at(-1);
  const hacia = examinar(estado, 'acceso')?.relaciones[0]?.hacia;
  if (hacia === undefined) return null;
  if (enCurso !== null) {
    const llama = sitioDe(enCurso.pedido, 'va');
    // Si en esa puerta ya hay una señal, se queda un poco antes, que es por donde llega.
    const ocupada = senales(estado).some(({ region, x }) => region === llama.region && x === llama.x);
    return { ...llama, x: ocupada ? Math.max(0, llama.x - AL_LADO) : llama.x, hacia, bit: enCurso.bit };
  }
  return hecho === undefined ? null : { ...sitioDe(hecho.pedido, comoAcabo(hecho)), hacia, bit: hecho.bit };
}

/** Las señales de los accesos anteriores al que se está viendo. */
export function senales({ enCurso, hechos }: Estado): readonly Senal[] {
  const anteriores = enCurso === null ? hechos.slice(0, -1) : hechos;
  const puestas = anteriores.map((hecho) => sitioDe(hecho.pedido, comoAcabo(hecho)));
  return puestas.filter(
    (una, lugar) =>
      puestas.findIndex(
        ({ region, x, como }) => region === una.region && x === una.x && como === una.como,
      ) === lugar,
  );
}

const A_LA_VISTA = 3;

/** Las últimas palabras que se han tocado, en el orden de sus direcciones. Las demás están en su memoria. */
export function palabrasALaVista({ palabras, hechos }: Estado): readonly Palabra[] {
  const cuando = ({ direccion }: Palabra): number =>
    hechos.findLastIndex(({ palabra }) => palabra === direccion);
  const ultimas = new Set(palabras.toSorted((una, otra) => cuando(otra) - cuando(una)).slice(0, A_LA_VISTA));
  return palabras.filter((palabra) => ultimas.has(palabra));
}

/** Los bits están en su palabra, y una palabra que no cabe, en la memoria de quien la guarda. */
export function guardadaEn(id: IdPieza, estado: Estado): IdPieza | null {
  const [palabra, bit] = id.split('/');
  if (palabra !== undefined && bit !== undefined) return palabra;
  if (palabrasALaVista(estado).some(({ direccion }) => idDePalabra(direccion) === id)) return null;
  const suya = estado.palabras.find(({ direccion }) => idDePalabra(direccion) === id);
  return suya === undefined ? null : (ocupanteDe(STM32F429, suya.direccion)?.id ?? null);
}
