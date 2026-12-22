/** Una comprobación: si hace falta repetirla, cómo se hace y qué se anota al acabar. */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { TODO, tocadoDesde } from './arbol.ts';
import { ejecutar, LUGAR, RAIZ, TEMPORAL, vigilancia } from './ejecutar.ts';
import type { Salida } from './ejecutar.ts';
import { INTERFAZ, leerDiario, leidasEn, NOMBRES } from './lecturas.ts';
import type { Memoria, Traza } from './memoria.ts';
import type { Paso } from './pasos.ts';
import { huellaDeEntrada } from './proyecto.ts';
import type { Proyecto } from './proyecto.ts';

export interface Tarea {
  readonly nombre: Paso;
  /** Cuánto hay que repetir. */
  readonly detalle: string;
  /** Nada que repetir. */
  readonly hecha: boolean;
  readonly hacer: () => Promise<Resultado>;
}

export interface Resultado extends Salida {
  /** Anota lo que ha pasado. Solo se llama si nadie ha tocado los archivos mientras tanto. */
  readonly anotar: (memoria: Memoria) => void;
}

export const nada = (): void => undefined;
export const contar = (n: number, uno: string, varios: string): string => `${n} ${n === 1 ? uno : varios}`;

/** Vale si con la misma configuración alguna vez pasó leyendo exactamente lo que hay ahora. */
export function trazaQueVale(
  proyecto: Proyecto,
  memoria: Memoria,
  paso: string,
  configuracion: string,
): Traza | null {
  const vale = (traza: Traza): boolean =>
    traza.configuracion === configuracion &&
    Object.entries(traza.entradas).every(([ruta, huella]) => huellaDeEntrada(proyecto, ruta) === huella);
  return memoria.trazas(paso).find(vale) ?? null;
}

/**
 * La huella que tenía cada entrada al empezar. Lo que git no conoce no está en la foto, así que se mira en
 * el disco: si alguien lo ha escrito mientras tanto, no se sabe qué se leyó y no se anota nada.
 */
export function trazar(
  proyecto: Proyecto,
  configuracion: string,
  entradas: Iterable<string>,
  desde: number,
): Traza | null {
  const { huellas, carpetas } = proyecto.arbol;
  const pares: [string, string][] = [];
  for (const ruta of [...new Set(entradas)].sort()) {
    const enLaFoto =
      [TODO, INTERFAZ, NOMBRES].includes(ruta) || huellas.has(ruta) || carpetas.has(ruta === '' ? '.' : ruta);
    if (!enLaFoto && tocadoDesde(resolve(RAIZ, ruta), desde)) return null;
    pares.push([ruta, huellaDeEntrada(proyecto, ruta)]);
  }
  return { configuracion, entradas: Object.fromEntries(pares) };
}

export interface Orden {
  readonly argumentos: readonly string[];
  readonly carpeta?: string;
}

export interface Entera {
  readonly nombre: Paso;
  /** Resume lo que se sabe que mira. */
  readonly clave: string;
  readonly ordenes: readonly Orden[];
  /** Lo que lee y no hace falta apuntar. */
  readonly sobra?: (ruta: string) => boolean;
}

/**
 * Una comprobación que se hace entera o no se hace. Además de su clave cuenta lo que lee de verdad, por si
 * a la lista de lo que mira le falta algo.
 */
export function deUna(
  proyecto: Proyecto,
  memoria: Memoria,
  { nombre, clave, ordenes, sobra = () => false }: Entera,
): Tarea {
  return {
    nombre,
    detalle: 'todo',
    hecha: trazaQueVale(proyecto, memoria, nombre, clave) !== null,
    hacer: async () => {
      const diario = join(TEMPORAL, `diario-de-${nombre.replaceAll(':', '-')}.jsonl`);
      writeFileSync(diario, '');
      const desde = Date.now();
      const textos: string[] = [];
      for (const { argumentos, carpeta = RAIZ } of ordenes) {
        mkdirSync(carpeta, { recursive: true });
        const { bien, texto } = await ejecutar(argumentos, vigilancia(diario), carpeta);
        textos.push(texto);
        if (!bien) return { bien, texto: textos.join('\n'), anotar: nada };
      }
      const leidas = leidasEn(leerDiario(readFileSync(diario, 'utf8')), LUGAR);
      const traza = trazar(
        proyecto,
        clave,
        [...leidas].filter((ruta) => !sobra(ruta)),
        desde,
      );
      return {
        bien: true,
        texto: textos.join('\n'),
        anotar: (memoriaDeAhora) => {
          if (traza !== null) memoriaDeAhora.anotarTraza(nombre, traza);
        },
      };
    },
  };
}
