/**
 * Lo que ya se ha comprobado. Vive en la carpeta común de git, así que la comparten todos los árboles de
 * trabajo: lo que uno comprobó no lo repite otro que tenga el mismo contenido.
 *
 * Solo se anota lo que ha pasado. Cada anotación es un archivo que no se modifica nunca, y por eso varias
 * ejecuciones a la vez no se estorban.
 */
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  statSync,
  utimesSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join } from 'node:path';
import { z } from 'zod';
import { resumir } from './arbol.ts';

/** Una vez que pasó una prueba: con qué configuración y qué había en cada cosa que leyó. */
export interface Traza {
  readonly configuracion: string;
  readonly entradas: Readonly<Record<string, string>>;
}

const esquemaDeTraza = z.object({ configuracion: z.string(), entradas: z.record(z.string(), z.string()) });

const DIAS_QUE_SE_GUARDA = 10;
const UN_DIA = 24 * 60 * 60 * 1000;
/** Con más, buscar entre ellas costaría más que repetir la prueba. */
const TRAZAS_POR_PRUEBA = 24;

export interface Memoria {
  readonly vale: (clave: string) => boolean;
  readonly anotar: (clave: string) => void;
  /** Las trazas de una prueba, de la más reciente a la más antigua. */
  readonly trazas: (prueba: string) => readonly Traza[];
  readonly anotarTraza: (prueba: string, traza: Traza) => void;
  /** Dónde está, o dónde hay que dejar, la cobertura que midió una prueba esa vez. */
  readonly cobertura: (prueba: string, traza: Traza) => string;
  /** Borra lo que nadie ha usado en unos días. Como mucho, una vez al día. */
  readonly podar: () => void;
}

export const claveDeTraza = (prueba: string, { configuracion, entradas }: Traza): string =>
  resumir([
    'traza',
    prueba,
    configuracion,
    ...Object.keys(entradas)
      .sort()
      .flatMap((ruta) => [ruta, entradas[ruta] ?? '']),
  ]);

/** Se escribe aparte y se cambia de nombre: quien lea nunca encuentra un archivo a medias. */
function escribir(archivo: string, texto: string): void {
  mkdirSync(dirname(archivo), { recursive: true });
  const provisional = `${archivo}.${process.pid}`;
  writeFileSync(provisional, texto);
  renameSync(provisional, archivo);
}

function tocar(archivo: string): void {
  const ahora = new Date();
  try {
    utimesSync(archivo, ahora, ahora);
  } catch {
    // Otro árbol lo acaba de podar. La comprobación pasó igual.
  }
}

function leerTraza(archivo: string): Traza | null {
  try {
    const leida = esquemaDeTraza.safeParse(JSON.parse(readFileSync(archivo, 'utf8')));
    return leida.success ? leida.data : null;
  } catch {
    return null;
  }
}

const archivosDe = (carpeta: string): readonly { readonly ruta: string; readonly usado: number }[] => {
  if (!existsSync(carpeta)) return [];
  return readdirSync(carpeta, { recursive: true, encoding: 'utf8' })
    .map((nombre) => join(carpeta, nombre))
    .flatMap((ruta) => {
      const estado = statSync(ruta, { throwIfNoEntry: false });
      return estado?.isFile() === true ? [{ ruta, usado: estado.mtimeMs }] : [];
    })
    .sort((a, b) => b.usado - a.usado);
};

export function abrirMemoria(carpeta: string): Memoria {
  const verde = (clave: string): string => join(carpeta, 'verdes', clave.slice(0, 2), clave);
  const carpetaDeTrazas = (prueba: string): string => join(carpeta, 'trazas', resumir([prueba]));
  return {
    vale: (clave) => {
      if (!existsSync(verde(clave))) return false;
      tocar(verde(clave));
      return true;
    },
    anotar: (clave) => {
      escribir(verde(clave), '');
    },
    trazas: (prueba) =>
      archivosDe(carpetaDeTrazas(prueba)).flatMap(({ ruta }) => {
        const traza = leerTraza(ruta);
        return traza === null ? [] : [traza];
      }),
    anotarTraza: (prueba, traza) => {
      const suya = carpetaDeTrazas(prueba);
      escribir(join(suya, `${claveDeTraza(prueba, traza)}.json`), JSON.stringify(traza));
      for (const { ruta } of archivosDe(suya).slice(TRAZAS_POR_PRUEBA)) rmSync(ruta, { force: true });
    },
    cobertura: (prueba, traza) => {
      const clave = claveDeTraza(prueba, traza);
      return join(carpeta, 'coberturas', clave.slice(0, 2), `${clave}.json`);
    },
    podar: () => {
      const marca = join(carpeta, 'podada');
      const ultima = statSync(marca, { throwIfNoEntry: false })?.mtimeMs ?? 0;
      if (Date.now() - ultima < UN_DIA) return;
      escribir(marca, '');
      const limite = Date.now() - DIAS_QUE_SE_GUARDA * UN_DIA;
      for (const { ruta, usado } of archivosDe(carpeta)) if (usado < limite) rmSync(ruta, { force: true });
    },
  };
}
