/**
 * Los diagramas de la documentación. Cada archivo de `dibujos/` describe uno, y esta orden lo dibuja dos veces, para el
 * tema claro y para el oscuro, en `docs/diagramas/`.
 *
 *     pnpm diagramas               los dibuja todos
 *     pnpm diagramas --comprobar   no escribe nada: termina con error si alguno no está al día
 */
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { aSvg, letrasUsadas } from './diagrama.ts';
import type { Diagrama } from './diagrama.ts';
import { abrirHoja } from './hoja.ts';
import { abrirLetra } from './letra.ts';

const PROYECTO = fileURLToPath(new URL('../../', import.meta.url));
const DESCRITOS = fileURLToPath(new URL('./dibujos/', import.meta.url));
export const CARPETA = 'docs/diagramas';

const esDiagrama = (valor: unknown): valor is Diagrama =>
  typeof valor === 'object' &&
  valor !== null &&
  'id' in valor &&
  'cuenta' in valor &&
  'dibujar' in valor &&
  typeof valor.dibujar === 'function';

export async function leerDiagramas(): Promise<readonly Diagrama[]> {
  const archivos = (await readdir(DESCRITOS)).filter((archivo) => archivo.endsWith('.ts')).sort();
  return Promise.all(
    archivos.map(async (archivo) => {
      const modulo: unknown = await import(join(DESCRITOS, archivo));
      const diagrama =
        typeof modulo === 'object' && modulo !== null && 'default' in modulo ? modulo.default : null;
      if (!esDiagrama(diagrama)) throw new Error(`${archivo} no describe ningún diagrama`);
      if (`${diagrama.id}.ts` !== archivo)
        throw new Error(`${archivo} describe «${diagrama.id}»: se tienen que llamar igual`);
      return diagrama;
    }),
  );
}

/** Los dos archivos de cada diagrama, con su contenido. */
export async function dibujarTodos(diagramas: readonly Diagrama[]): Promise<ReadonlyMap<string, string>> {
  const letra = await abrirLetra(join(PROYECTO, 'public/fuentes'));
  const archivos = new Map<string, string>();
  const mal: string[] = [];
  for (const diagrama of diagramas) {
    const hoja = abrirHoja(letra, diagrama);
    diagrama.dibujar(hoja);
    let cerrada;
    try {
      cerrada = hoja.cerrar();
    } catch (error) {
      mal.push(
        `${diagrama.id}\n${String(error instanceof Error ? error.message : error).replaceAll(/^/gmu, '  ')}`,
      );
      continue;
    }
    const { trazos, alto } = cerrada;
    const fuentes = await letra.incrustar(letrasUsadas(trazos));
    const datos = { cuenta: diagrama.cuenta, ancho: diagrama.ancho, alto };
    archivos.set(`${diagrama.id}.svg`, aSvg(datos, trazos, { tema: 'claro', letra, fuentes }));
    archivos.set(`${diagrama.id}-oscuro.svg`, aSvg(datos, trazos, { tema: 'oscuro', letra, fuentes }));
  }
  if (mal.length > 0) throw new Error(mal.join('\n'));
  return archivos;
}

async function principal(argumentos: readonly string[]): Promise<number> {
  const archivos = await dibujarTodos(await leerDiagramas());
  const carpeta = join(PROYECTO, CARPETA);
  if (!argumentos.includes('--comprobar')) {
    await mkdir(carpeta, { recursive: true });
    for (const [nombre, contenido] of archivos) await writeFile(join(carpeta, nombre), contenido);
    console.log(`${archivos.size} archivos en ${CARPETA}/`);
    return 0;
  }
  const viejos: string[] = [];
  for (const [nombre, contenido] of archivos) {
    const guardado = await readFile(join(carpeta, nombre), 'utf8').catch(() => null);
    if (guardado !== contenido) viejos.push(nombre);
  }
  for (const nombre of viejos) console.error(`${CARPETA}/${nombre} no está al día: pnpm diagramas`);
  if (viejos.length > 0) return 1;
  console.log(`Los ${archivos.size} archivos de ${CARPETA}/ están al día`);
  return 0;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    process.exitCode = await principal(process.argv.slice(2));
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  }
}
