/**
 * En qué renglón va cada cosa de cada memoria. Todo se mide en renglones, y la hoja de estilos dice cuánto mide uno.
 *
 * El sitio de cada sección se calcula con el programa ya enlazado, aunque el enlazador vaya por la mitad: así una
 * sección aparece donde se va a quedar y las demás no se mueven para dejarle hueco.
 */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { FLASH, SRAM } from '#dominio/instrumentos/ins-guion-de-enlazado/arranque.ts';
import {
  deLaFlash,
  deLaSram,
  enOtroSitio,
  memoriaDe,
  sitioDe,
} from '#dominio/instrumentos/ins-guion-de-enlazado/colocadas.ts';
import type { ConId } from '#dominio/instrumentos/ins-guion-de-enlazado/colocadas.ts';
import { enlazar } from '#dominio/instrumentos/ins-guion-de-enlazado/enlace.ts';
import type { Estado } from '#dominio/instrumentos/ins-guion-de-enlazado/estado.ts';
import { examinar, nombresDeCadaSeccion } from '#dominio/instrumentos/ins-guion-de-enlazado/piezas.ts';
import { PROGRAMAS } from '#dominio/instrumentos/ins-guion-de-enlazado/programas.ts';

const MEMORIAS = ['flash', 'sram', 'fuera'] as const;
export type Memoria = (typeof MEMORIAS)[number];

/** Lo que ocupa a lo alto cada cosa, en renglones. La caja son dos filas de dos partículas. */
export const CABECERA = 1;
const MARCA = 0.6;
const LIBRE = 1;
/** Los archivos que caben uno al lado de otro en un renglón. */
const EN_UN_RENGLON = 3;
/** Un hueco menor que este es el que deja la alineación, y las direcciones ya lo cuentan. */
const HUECO = 8;

interface Colocada {
  /** El renglón en el que empieza, desde arriba de su memoria. */
  readonly y: number;
  readonly alto: number;
}
export type Franja =
  | (Colocada & { readonly clase: 'seccion'; readonly una: ConId })
  /** Un nombre del guion que usa el arranque, en la dirección que vale. */
  | (Colocada & { readonly clase: 'marca'; readonly nombre: string })
  | (Colocada & { readonly clase: 'libre' | 'sobra'; readonly cuantos: number });

export interface Plano {
  readonly franjas: readonly Franja[];
  readonly alto: number;
}

/** El mismo estado con todo ya en su sitio, sin encender el chip y encendido. */
function alFinal(estado: Estado): { readonly enlazado: Estado; readonly encendido: Estado } {
  const { programa, guion } = estado.configuracion;
  const { entradas, pide } = PROGRAMAS[programa];
  const enlace = estado.enlace ?? enlazar(guion, entradas, pide);
  return {
    enlazado: { ...estado, enlace, fase: { tipo: 'enlazado' } },
    encendido: { ...estado, enlace, fase: { tipo: 'grabado' } },
  };
}

/** Los renglones que ocupa lo que hay dentro de una sección. */
export function renglonesDe(partes: readonly IdPieza[]): number {
  const trozos = partes.filter((id) => id.startsWith('trozo/')).length;
  const variables = partes.reduce(
    (suma, id) => suma + (id === 'caja' ? 2 : id === 'pasos' || id === 'huella' ? 1 : 0),
    0,
  );
  return Math.ceil(trozos / EN_UN_RENGLON) + variables;
}

const DESDE: Readonly<Record<Memoria, { readonly desde: number; readonly cuantos: number } | null>> = {
  flash: FLASH,
  sram: SRAM,
  fuera: null,
};
const SECCIONES: Readonly<Record<Memoria, (estado: Estado) => readonly ConId[]>> = {
  flash: deLaFlash,
  sram: deLaSram,
  fuera: enOtroSitio,
};

/** De qué cuelga un nombre: de una sección, o de donde empieza la memoria, donde acaba o más allá. */
type Lugar = ConId | 'principio' | 'tope' | 'pasado';

interface Marca {
  readonly nombre: string;
  readonly lugar: Lugar;
  readonly alPrincipio: boolean;
}

/** Los nombres que usa el arranque y caen en esta memoria, cada uno con lo que tiene al lado. */
function marcasDe(
  enlazado: Estado,
  memoria: Memoria,
  suyas: readonly ConId[],
): ReadonlyMap<Lugar, readonly Marca[]> {
  const { enlace, configuracion } = enlazado;
  const { pide } = PROGRAMAS[configuracion.programa];
  const duenas = nombresDeCadaSeccion(enlazado);
  const region = DESDE[memoria];
  const fin = region === null ? null : region.desde + region.cuantos;

  const marcas = (enlace?.simbolos ?? [])
    .filter(({ nombre }) => pide.includes(nombre))
    .toSorted((uno, otro) => uno.valor - otro.valor)
    .flatMap(({ nombre, valor }): readonly Marca[] => {
      const esSuya = (una: ConId): boolean =>
        una.seccion.nombre === duenas.get(nombre) &&
        valor >= sitioDe(una) &&
        valor <= sitioDe(una) + una.seccion.tamano;
      const duena = suyas.find(esSuya);
      const deOtra = MEMORIAS.some((otra) => otra !== memoria && SECCIONES[otra](enlazado).some(esSuya));
      if (duena === undefined && (deOtra || (memoriaDe(valor) ?? 'fuera') !== memoria)) return [];
      if (fin !== null && valor >= fin) {
        const seAcabaAhi = duena !== undefined && valor === fin;
        return [
          { nombre, lugar: seAcabaAhi ? duena : valor === fin ? 'tope' : 'pasado', alPrincipio: false },
        ];
      }
      const lugar = duena ?? suyas.findLast((una) => sitioDe(una) <= valor) ?? 'principio';
      return [{ nombre, lugar, alPrincipio: lugar !== 'principio' && valor === sitioDe(lugar) }];
    });
  return Map.groupBy(marcas, ({ lugar }) => lugar);
}

/** Cómo se reparte una memoria. Las direcciones bajas van arriba, y nada está a escala. */
export function plano(estado: Estado, memoria: Memoria): Plano {
  const { enlazado, encendido } = alFinal(estado);
  const secciones = SECCIONES[memoria](enlazado).toSorted((una, otra) => sitioDe(una) - sitioDe(otra));
  const marcas = marcasDe(enlazado, memoria, secciones);
  const franjas: Franja[] = [];
  let y = CABECERA;
  const poner = (franja: Franja): void => {
    franjas.push(franja);
    y += franja.alto;
  };
  const marcar = (de: Lugar, alPrincipio = false): void => {
    for (const { nombre } of (marcas.get(de) ?? []).filter((una) => una.alPrincipio === alPrincipio)) {
      poner({ clase: 'marca', nombre, y, alto: MARCA });
    }
  };
  const region = DESDE[memoria];
  let cursor = region?.desde ?? null;

  marcar('principio');
  for (const una of secciones) {
    const sitio = sitioDe(una);
    const hueco = sitio - (cursor ?? sitio);
    if (hueco >= HUECO) poner({ clase: 'libre', cuantos: hueco, y, alto: LIBRE });
    marcar(una, true);
    const alto =
      1 +
      Math.max(1, ...[enlazado, encendido].map((suyo) => renglonesDe(examinar(suyo, una.id)?.partes ?? [])));
    poner({ clase: 'seccion', una, y, alto });
    marcar(una);
    cursor = cursor === null ? null : Math.max(cursor, sitio + una.seccion.tamano);
  }
  const quedan = region === null || cursor === null ? 0 : region.desde + region.cuantos - cursor;
  if (quedan > 0) poner({ clase: 'libre', cuantos: quedan, y, alto: LIBRE });
  marcar('tope');
  if (quedan < 0) poner({ clase: 'sobra', cuantos: -quedan, y, alto: LIBRE });
  marcar('pasado');
  return { franjas, alto: y };
}
