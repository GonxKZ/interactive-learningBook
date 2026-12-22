/** `pnpm servir`: comprueba la biblioteca, abre el servidor y cuenta qué sirve. Ver `principal.ts`. */
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { documentosLegibles } from '#aplicacion/documentos/documentos.ts';
import { cargarBiblioteca, ErrorDeBiblioteca } from '#infra/biblioteca/biblioteca.ts';
import { comprobarBiblioteca } from '#infra/biblioteca/completa.ts';
import type { DocumentosEnDisco } from './documentos.ts';
import { servir } from './servidor.ts';
import type { Servidor } from './servidor.ts';

/** El de al lado del de `pnpm dev`, para tener los dos a la vez. */
const PUERTO = 4322;
const PUERTO_MAXIMO = 65_535;

type Entorno = Readonly<Record<string, string | undefined>>;

export interface OrdenDeArrancar {
  readonly argumentos: readonly string[];
  readonly entorno: Entorno;
  readonly repositorio: string;
  readonly decir: (linea: string) => void;
}

export interface Arranque {
  /** `null` si no se ha podido; ya se ha dicho por qué. */
  readonly servidor: Servidor | null;
}

/** De `--puerto`, de la variable `PUERTO` o el de siempre. `null` si no es un puerto. */
export function leerPuerto(argumentos: readonly string[], entorno: Entorno): number | null {
  const { values } = parseArgs({
    args: [...argumentos],
    options: { puerto: { type: 'string', short: 'p' } },
  });
  const escrito = values.puerto ?? entorno['PUERTO'] ?? '';
  if (escrito === '' && values.puerto === undefined) return PUERTO;
  const puerto = /^\d+$/u.test(escrito) ? Number(escrito) : Number.NaN;
  return puerto <= PUERTO_MAXIMO ? puerto : null;
}

const estaOcupado = (error: unknown): boolean =>
  error instanceof Error && 'code' in error && error.code === 'EADDRINUSE';

async function documentosDe(repositorio: string, entorno: Entorno): Promise<DocumentosEnDisco | null> {
  const comprobacion = await comprobarBiblioteca({ repositorio, entorno });
  if (comprobacion.modo === 'instantanea') return null;
  const { recursos } = await cargarBiblioteca(repositorio, 'completa');
  return { raiz: comprobacion.raiz, archivos: documentosLegibles(recursos) };
}

export async function arrancar({
  argumentos,
  entorno,
  repositorio,
  decir,
}: OrdenDeArrancar): Promise<Arranque> {
  const nada: Arranque = { servidor: null };
  let puerto: number | null;
  try {
    puerto = leerPuerto(argumentos, entorno);
  } catch {
    decir(`Uso: pnpm servir [--puerto ${PUERTO}]. El puerto también puede venir en la variable PUERTO.`);
    return nada;
  }
  if (puerto === null) {
    decir(`✗ El puerto tiene que ser un número entre 0 y ${PUERTO_MAXIMO}.`);
    return nada;
  }
  const sitio = join(repositorio, 'dist');
  if (!existsSync(join(sitio, 'index.html'))) {
    decir('✗ No hay nada construido en dist/. Ejecuta antes «pnpm build».');
    return nada;
  }
  try {
    const documentos = await documentosDe(repositorio, entorno);
    const servidor = await servir({ sitio, puerto, documentos });
    decir(`Estratos está en ${servidor.origen}/ (solo en esta máquina; se cierra con Ctrl+C).`);
    decir(
      documentos === null
        ? 'Sin la biblioteca en disco: está el libro, pero no los documentos.'
        : `Con la biblioteca: ${documentos.archivos.size} documentos se abren en /documentos/.`,
    );
    return { servidor };
  } catch (error) {
    if (error instanceof ErrorDeBiblioteca) decir(`✗ ${error.message}`);
    else if (estaOcupado(error))
      decir(`✗ El puerto ${puerto} ya está en uso. Prueba con otro: pnpm servir --puerto ${puerto + 1}`);
    else throw error;
    return nada;
  }
}
