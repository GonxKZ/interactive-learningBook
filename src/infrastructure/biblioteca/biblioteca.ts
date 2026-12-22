/**
 * `abrirBiblioteca()`: las obras y el grafo del libro, abiertos una vez por construcción.
 *
 * Se leen de la instantánea versionada (`datos/instantanea/`), cuyo sello se comprueba, junto con lo
 * que se escribe a mano en `datos/`: las tablas de decisiones y correcciones, la ortografía del grafo
 * y las fichas de las obras. Después pasan por `prepararBiblioteca`, que reúne cualquier defecto. Si hay
 * alguno, no se abre: ninguna página se construye con datos rotos.
 *
 * El repositorio es la carpeta desde la que se construye (`process.cwd()`), como hacen Astro y Vitest.
 */
import { join } from 'node:path';
import type { Biblioteca } from '#aplicacion/libro/libro.ts';
import { prepararBiblioteca } from '#dominio/hipergrafo/preparar.ts';
import type { BibliotecaPreparada } from '#dominio/hipergrafo/preparar.ts';
import { leerCarpeta, leerCorrecciones } from './disco.ts';
import { CARPETA_DE_LA_INSTANTANEA, leerInstantanea } from './instantanea.ts';

/** Además de lo que pide el puerto, lo que se ha corregido y las obras que aún no tienen ficha. */
export interface BibliotecaAbierta extends Biblioteca, BibliotecaPreparada {}

const MAXIMO_A_LA_VISTA = 40;

export class ErrorDeBiblioteca extends Error {
  readonly problemas: readonly string[];

  constructor(problemas: readonly string[]) {
    const cuantos = problemas.length === 1 ? 'Hay un problema' : `Hay ${problemas.length} problemas`;
    const vista = problemas.slice(0, MAXIMO_A_LA_VISTA).map((problema) => `  · ${problema}`);
    const resto = problemas.length - vista.length;
    super(
      [
        `La biblioteca no se puede abrir. ${cuantos}:`,
        ...vista,
        ...(resto > 0 ? [`  … y ${resto} más.`] : []),
      ].join('\n'),
    );
    this.name = 'ErrorDeBiblioteca';
    this.problemas = problemas;
  }
}

/**
 * `modo` dice si quien llama ya ha comprobado los documentos en disco (`comprobarBiblioteca`). Los datos
 * son los mismos: la instantánea es entonces la que sale de los maestros.
 */
export async function cargarBiblioteca(
  repositorio: string,
  modo: Biblioteca['modo'] = 'instantanea',
): Promise<BibliotecaAbierta> {
  const instantanea = leerInstantanea(await leerCarpeta(join(repositorio, CARPETA_DE_LA_INSTANTANEA)));
  if (!instantanea.ok) throw new ErrorDeBiblioteca(instantanea.problemas);
  const { correcciones, problemas } = await leerCorrecciones(repositorio);
  if (problemas.length > 0) throw new ErrorDeBiblioteca(problemas);
  const preparada = prepararBiblioteca(instantanea.valor.datos, correcciones);
  if (!preparada.ok) throw new ErrorDeBiblioteca(preparada.problemas);
  return { modo, ...preparada.valor };
}

/** Variable de entorno en la que `integraciones/biblioteca.ts` deja dicho el modo que ha comprobado. */
export const MODO_DE_LA_BIBLIOTECA = 'ESTRATOS_BIBLIOTECA';

let abierta: Promise<BibliotecaAbierta> | undefined;

/** La biblioteca de esta construcción. La primera llamada la abre; las demás reciben la misma. */
export function abrirBiblioteca(): Promise<BibliotecaAbierta> {
  const modo = process.env[MODO_DE_LA_BIBLIOTECA] === 'completa' ? 'completa' : 'instantanea';
  abierta ??= cargarBiblioteca(process.cwd(), modo);
  return abierta;
}
