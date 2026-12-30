/**
 * Lo que falta por arreglar, según los informes de Vitest (`--reporter=json`). Él no dice que de algo no haya pasado ninguna
 * prueba: cuando ningún título encaja con `-t` las salta todas y sale con 0, lleve o no `--passWithNoTests`.
 */
import { relative } from 'node:path';
import { z } from 'zod';
import type { SinMirar, Tanda } from './encargo.ts';

/** Un archivo de pruebas, con sus títulos y si ha pasado cada uno. */
export interface Pasada {
  readonly prueba: string;
  readonly titulos: readonly { readonly titulo: string; readonly pasa: boolean }[];
}

/** Una tanda, después de pasarla. */
export interface Vuelta {
  readonly tanda: Tanda;
  /** Si Vitest ha salido con 0. */
  readonly bien: boolean;
  readonly pasadas: readonly Pasada[];
}

const DeVitest = z.object({
  testResults: z.array(
    z.object({
      name: z.string(),
      assertionResults: z.array(z.object({ status: z.string(), fullName: z.string() })),
    }),
  ),
});

export const leerInforme = (informe: unknown, raiz: string): readonly Pasada[] =>
  DeVitest.parse(informe).testResults.map(({ name, assertionResults }) => ({
    prueba: relative(raiz, name),
    titulos: assertionResults.map(({ status, fullName }) => ({
      titulo: fullName,
      pasa: status === 'passed',
    })),
  }));

/** Con el nombre entero: que haya pasado `lam-celda-dram` no dice nada de `lam-celda`. */
const nombra = (titulo: string, nombre: string): boolean =>
  titulo.includes(nombre) && new RegExp(`(?<![\\w-])${nombre}(?![\\w-])`, 'u').test(titulo);

/** Las que se saltan enteras: o su nombre no se encuentra, o necesitan algo que no hay en esta máquina. */
const saltadas = (pasadas: readonly Pasada[]): readonly string[] =>
  pasadas.flatMap(({ prueba, titulos }) => (titulos.some(({ pasa }) => pasa) ? [] : prueba));

/** Por qué no se puede dar por mirada una lámina, un simulador o una figura, o nada si se ha mirado. */
export function sinPasar(pasadas: readonly Pasada[], nombre: string): string | null {
  const suyas = pasadas
    .map(({ prueba, titulos }) => ({
      prueba,
      titulos: titulos.filter(({ titulo }) => nombra(titulo, nombre)),
    }))
    .filter(({ titulos }) => titulos.length > 0);
  if (suyas.length === 0) return 'ninguna prueba lleva su nombre';
  const enBalde = saltadas(suyas);
  return enBalde.length === 0 ? null : `no ha pasado ninguna de las suyas en ${enBalde.join(' ni en ')}`;
}

/** Lo que no deja dar la rama por acabada, un renglón por cosa. */
export function loQueFalta(vueltas: readonly Vuelta[]): readonly string[] {
  const rojas = vueltas.flatMap(({ tanda, bien }) => (bien ? [] : tanda.que));
  const perdidas = vueltas.flatMap(({ tanda, pasadas }) =>
    tanda.pruebas
      .filter((una) => !pasadas.some(({ prueba }) => prueba === una))
      .map((una) => `${una}: Vitest no la ha encontrado`),
  );
  const sinMirar = [...Map.groupBy(vueltas, ({ tanda }) => tanda.familia).values()].flatMap((suyas) => {
    const pasadas = suyas.flatMap((una) => una.pasadas);
    return [...new Set(suyas.flatMap(({ tanda }) => tanda.cambian))].flatMap((una) => {
      const porque = sinPasar(pasadas, una);
      return porque === null ? [] : `${una}: ${porque}`;
    });
  });
  return [...rojas, ...perdidas, ...sinMirar];
}

/** Lo que cambia y solo miraban pruebas que aquí se han saltado enteras. */
export function miradoEnBalde(
  soloPor: ReadonlyMap<string, readonly string[]>,
  vueltas: readonly Vuelta[],
): readonly SinMirar[] {
  const enBalde = new Set(
    vueltas.flatMap(({ tanda, pasadas }) => (tanda.familia === null ? saltadas(pasadas) : [])),
  );
  return [...soloPor].flatMap(([que, suyas]) =>
    suyas.length > 0 && suyas.every((una) => enBalde.has(una))
      ? { que, porque: `se ha saltado entera ${suyas.join(' y ')}, que necesita algo que aquí no hay` }
      : [],
  );
}
