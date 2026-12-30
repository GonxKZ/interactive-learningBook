/** Marcas de progreso al azar, válidas, para las pruebas de propiedades de los almacenes. */
import { fc } from '@fast-check/vitest';
import { CLASES_DE_ELEMENTO } from '#dominio/conexiones/conexiones.ts';
import { esNombreDeApartado } from '#aplicacion/direcciones.ts';
import type { Marca } from '../progreso.ts';

const nombre = fc.stringMatching(/^[a-z][a-z0-9-]{0,10}$/u);
const apartadoValido = nombre.filter(esNombreDeApartado);
const seccion = fc.tuple(nombre, apartadoValido).map(([capitulo, ancla]) => `${capitulo}#${ancla}` as const);
const otrasClases = CLASES_DE_ELEMENTO.filter((c) => c !== 'seccion' && c !== 'mito');
const elemento = fc.oneof(
  fc.tuple(fc.constantFrom(...otrasClases), nombre).map(([clase, id]) => `${clase}:${id}` as const),
  seccion.map((id) => `seccion:${id}` as const),
  fc.integer({ min: 1, max: 21 }).map((numero) => `mito:${numero}` as const),
);
const cuando = fc.integer({ min: 0, max: 4_102_444_800_000 });

export const marcaArbitraria: fc.Arbitrary<Marca> = fc.oneof(
  fc.record({ clase: fc.constant('leido'), elemento: seccion.map((s) => `seccion:${s}` as const), cuando }),
  fc.record({
    clase: fc.constant('posicion'),
    elemento: nombre.map((capitulo) => `capitulo:${capitulo}` as const),
    apartado: nombre.filter(esNombreDeApartado),
    cuando,
  }),
  fc.record({
    clase: fc.constant('posicion'),
    elemento: nombre.map((capitulo) => `capitulo:${capitulo}` as const),
    apartado: fc.integer({ min: 1, max: 900 }).map((bloque) => `p${bloque}`),
    titulo: apartadoValido,
    tras: fc.nat({ max: 80 }),
    cuando,
  }),
  fc.record({
    clase: fc.constant('apuesta'),
    elemento: fc.oneof(
      nombre.map((id) => `prediccion:${id}` as const),
      fc.integer({ min: 1, max: 21 }).map((numero) => `mito:${numero}` as const),
    ),
    opcion: fc.string({ minLength: 1, maxLength: 30 }),
    acierto: fc.boolean(),
    cuando,
  }),
  fc.record({
    clase: fc.constant('ejercicio'),
    elemento: nombre.map((id) => `ejercicio:${id}` as const),
    resuelto: fc.boolean(),
    cuando,
  }),
  fc.record({ clase: fc.constant('nota'), elemento, texto: fc.string({ maxLength: 40 }), cuando }),
  fc.record({ clase: fc.constant('marcador'), elemento, cuando }),
);

/** Una operación sobre un almacén, para comparar dos almacenes que deberían comportarse igual. */
export type Operacion =
  | { readonly tipo: 'guardar'; readonly marca: Marca }
  | { readonly tipo: 'quitar'; readonly marca: Marca }
  | { readonly tipo: 'vaciar' };

export const operacionArbitraria: fc.Arbitrary<Operacion> = fc.oneof(
  { weight: 6, arbitrary: marcaArbitraria.map((marca) => ({ tipo: 'guardar', marca }) as const) },
  { weight: 3, arbitrary: marcaArbitraria.map((marca) => ({ tipo: 'quitar', marca }) as const) },
  { weight: 1, arbitrary: fc.constant({ tipo: 'vaciar' } as const) },
);

/** Lo que debe quedar tras unas operaciones: una marca por clase y elemento, la última guardada. */
export function modelo(operaciones: readonly Operacion[]): readonly Marca[] {
  const marcas = new Map<string, Marca>();
  for (const operacion of operaciones) {
    if (operacion.tipo === 'vaciar') marcas.clear();
    else if (operacion.tipo === 'guardar') marcas.set(clave(operacion.marca), operacion.marca);
    else marcas.delete(clave(operacion.marca));
  }
  return ordenar([...marcas.values()]);
}

const clave = ({ clase, elemento }: Marca): string => JSON.stringify([clase, elemento]);

/** Para comparar listas de marcas sin que importe el orden. */
export const ordenar = (marcas: readonly Marca[]): readonly Marca[] =>
  [...marcas].sort((a, b) => clave(a).localeCompare(clave(b)));
