/**
 * Qué mesas pueden notar que cambia un archivo: las que llegan a él siguiendo sus importaciones, desde su motor o
 * desde su vista.
 *
 * `pruebas/laboratorio/mesas.propiedades.ts` pasa el arnés por todas las mesas del libro, y Stryker la ejecuta
 * contra cada mutante de un motor. Las demás mesas no pueden detectarlo, y tardan casi un minuto. Las pruebas que
 * las recorren preguntan a `pruebas/laboratorio/afectadas.ts`.
 */
import { existsSync, globSync, readFileSync } from 'node:fs';
import { posix } from 'node:path';
import ts from 'typescript';
import paquete from '../../package.json' with { type: 'json' };

const ENTRADAS = [
  'src/domain/laboratorios/*/*/mesa.ts',
  'src/domain/instrumentos/*/instrumento.ts',
  'src/ui/laboratorios/*/*/Vista.tsx',
  'src/ui/instrumentos/*/Vista.tsx',
  'src/ui/laboratorio/_muestra/*/Vista.tsx',
];
const PRUEBAS = 'pruebas/laboratorio/*.{prueba,propiedades}.{ts,tsx}';
const PREGUNTA = 'pruebas/laboratorio/afectadas.ts';

/** Los archivos del repositorio que importa otro, aunque solo sea por los tipos. */
export function importados(ruta: string, texto: string): readonly string[] {
  return ts.preProcessFile(texto).importedFiles.flatMap(({ fileName }) => {
    if (fileName.startsWith('.')) return [posix.join(posix.dirname(ruta), fileName)];
    for (const [alias, destino] of Object.entries(paquete.imports)) {
      const comienzo = alias.slice(0, -1);
      if (fileName.startsWith(comienzo))
        return [posix.join(destino.slice(0, -1), fileName.slice(comienzo.length))];
    }
    return [];
  });
}

/** Todo a lo que se llega desde un archivo, con él incluido. */
export function alcanzados(
  desde: string,
  importadosPor: (ruta: string) => readonly string[],
): ReadonlySet<string> {
  const vistos = new Set([desde]);
  for (const ruta of vistos) for (const otra of importadosPor(ruta)) vistos.add(otra);
  return vistos;
}

/** «src/domain/laboratorios/lab02/canal/mesa.ts» es «lab02/canal». */
const idDe = (entrada: string): string =>
  posix
    .dirname(entrada)
    .replace(/^src\/(?:domain|ui)\/(?:laboratorios|instrumentos|laboratorio\/_muestra)\//u, '');

export interface Recorrido {
  /** El motor y la vista de cada mesa. */
  readonly entradas: readonly string[];
  /** Las pruebas que pasan por todas. */
  readonly pruebas: readonly string[];
}

/** Los identificadores de las mesas que hay que probar al mutar esos archivos. */
export function mesasAfectadas(
  mutados: readonly string[],
  { entradas, pruebas }: Recorrido,
  importadosPor: (ruta: string) => readonly string[],
): readonly string[] {
  const llega = (desde: string): boolean => {
    const suyos = alcanzados(desde, importadosPor);
    return mutados.some((mutado) => suyos.has(mutado));
  };
  // Lo que usa la propia prueba lo nota cualquier mesa.
  const suyas = pruebas.some(llega) ? entradas : entradas.filter(llega);
  return [...new Set(suyas.map(idDe))].sort();
}

export function mesasAfectadasPor(mutados: readonly string[]): readonly string[] {
  const leidos = new Map<string, readonly string[]>();
  const importadosPor = (ruta: string): readonly string[] => {
    const guardado = leidos.get(ruta);
    if (guardado !== undefined) return guardado;
    if (!existsSync(ruta)) throw new Error(`Alguien importa «${ruta}», que no existe`);
    const suyos = /\.tsx?$/u.test(ruta) ? importados(ruta, readFileSync(ruta, 'utf8')) : [];
    leidos.set(ruta, suyos);
    return suyos;
  };
  const pruebas = globSync(PRUEBAS).filter((prueba) => importadosPor(prueba).includes(PREGUNTA));
  return mesasAfectadas(mutados, { entradas: globSync(ENTRADAS), pruebas }, importadosPor);
}
