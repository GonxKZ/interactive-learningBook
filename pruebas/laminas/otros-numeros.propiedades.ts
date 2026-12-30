/**
 * Los casos en los que quien lee pone los números. Con los que ponga, el dibujo tiene que servir igual que con los del
 * libro: todo lo que se cuenta se lee, a cualquier ancho, y ningún letrero pisa a otro. Las cámaras son las del libro, así
 * que un número más largo tiene que caber donde cabían ellos.
 */
import fc from 'fast-check';
import { expect, test } from 'vitest';
import type { Entrada } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import { conSuMontaje } from '#dominio/libro/con-su-montaje.ts';
import { PAPELES } from '#dominio/libro/estampas.ts';
import { planoDe } from '#dominio/libro/plano.ts';
import { aSuTamano } from '#dominio/libro/recorrido.ts';
import type { ConOtrosNumeros } from '#dominio/libro/recorrido.ts';
import { enLosLimites, leerMontaje } from '#dominio/montaje/contrato.ts';
import type { Exportado, Puestos } from '#dominio/montaje/contrato.ts';
import { niveles } from '#dominio/montaje/montaje.ts';
import { alrededorDeLosNumeros, numeroEscrito } from '#dominio/texto/numeros.ts';
import { losTextosCaben } from '../editorial/montajes.ts';
import { lasQueNoSeLeen, losQueSeVan } from './en-pantalla.ts';
import type { EnCadaPaso } from './en-pantalla.ts';
import { losQueSePisan } from './letra.ts';

const montajes = import.meta.glob<Exportado>('/contenido/laminas/*/montaje.ts', { eager: true });
const laminas = import.meta.glob<Lamina>('/contenido/laminas/*/lamina.ts', {
  eager: true,
  import: 'default',
});

const conHuecos = Object.values(laminas).flatMap((lamina) =>
  lamina.recorridos.flatMap(({ id: caso, entradas }) =>
    entradas === undefined ? [] : [{ id: lamina.id, caso, lamina, entradas }],
  ),
);

/** Un número cualquiera para cada hueco, y de vez en cuando uno pequeño o el mismo límite. */
const cualesquiera = (entradas: readonly Entrada[]): fc.Arbitrary<Puestos> =>
  fc.record(
    Object.fromEntries(
      entradas.map(({ id, desde, hasta }) => [
        id,
        fc.oneof(
          { weight: 6, arbitrary: fc.integer({ min: desde, max: hasta }) },
          { weight: 2, arbitrary: fc.integer({ min: Math.max(desde, -30), max: Math.min(hasta, 30) }) },
          { weight: 1, arbitrary: fc.constantFrom(desde, hasta) },
        ),
      ]),
    ),
  );

function loQueFalla(lamina: Lamina, caso: string, contado: ConOtrosNumeros): readonly string[] {
  const enCadaPaso: EnCadaPaso = (tamano, alto) =>
    aSuTamano(contado.paradas, tamano, alto / PAPELES[tamano].alto).flatMap(({ pieza, nivel, pose }, i) => {
      const { solidos = [] } = niveles(contado.montajeEn(i))[nivel] ?? {};
      return pose === undefined ? [] : [{ caso, numero: i + 1, nivel, pieza, solidos, pose }];
    });
  return [
    ...lasQueNoSeLeen(lamina, enCadaPaso).map(
      ({ donde, texto, mide }) => `${donde}: «${texto}», ${mide.toFixed(1)} px`,
    ),
    ...losQueSeVan(enCadaPaso),
    ...contado.pasos.flatMap((_, i) => {
      const montaje = contado.montajeEn(i);
      losTextosCaben(montaje);
      return niveles(montaje)
        .flatMap(losQueSePisan)
        .map((pareja) => `${caso} ${String(i + 1)}: se pisan ${pareja}`);
    }),
  ];
}

/** El título, escrito con los números de los huecos. Si no los nombra en ese orden, los huecos caerían en otro sitio. */
const conLosHuecos = (titulo: string, entradas: readonly Entrada[], con: Puestos): string =>
  alrededorDeLosNumeros(titulo, entradas.length)
    .map((palabras, i) =>
      entradas.slice(i, i + 1).reduce((suma, { id }) => suma + numeroEscrito(con[id] ?? 0), palabras),
    )
    .join('');

test('en alguna lámina se pueden cambiar los números', () => {
  expect(conHuecos.length).toBeGreaterThan(0);
});

test.each(conHuecos)(
  'en $id, «$caso» se lee con cualquier número que se ponga',
  { timeout: 300_000 },
  ({ id, caso, lamina, entradas }) => {
    const modulo = montajes[`/contenido/laminas/${id}/montaje.ts`];
    if (modulo === undefined) throw new Error('No tiene montaje');
    const dibujo = leerMontaje(modulo);
    const cuenta = conSuMontaje(planoDe(lamina, dibujo), dibujo).contar?.[caso];
    if (cuenta === undefined) throw new Error('No sabe contarlo con otros números');
    const queFalla = (con: Puestos): readonly string[] => {
      const contado = cuenta(con);
      expect(conLosHuecos(contado.titulo, entradas, con)).toBe(contado.titulo);
      return loQueFalla(lamina, caso, contado);
    };
    for (const con of enLosLimites(entradas)) expect([con, queFalla(con)]).toEqual([con, []]);
    fc.assert(
      fc.property(cualesquiera(entradas), (con) => {
        expect(queFalla(con)).toEqual([]);
      }),
      { numRuns: 100, plugins: [fc.interruptAfterTimeLimit(200_000)] },
    );
  },
);
