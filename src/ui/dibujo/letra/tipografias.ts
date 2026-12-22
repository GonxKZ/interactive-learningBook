/**
 * Las tres letras del libro, listas para medir rótulos al construir.
 *
 * Cada letra se reparte en varios archivos por alfabetos (latín, latín extendido). Un carácter se mide
 * con el primer archivo que lo tenga; si ninguno lo tiene, el navegador lo pintaría con otra letra y la
 * medida dejaría de ser cierta, así que medir falla y dice qué carácter es.
 *
 * La anchura de la letra de interfaz es la que fija el sistema visual: Archivo al 88 % de su anchura
 * normal. Si cambia allí, cambia aquí, y la prueba en navegador de las láminas lo detecta.
 */
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { leerMetricas } from './metricas.ts';
import type { Ejes, Metricas } from './metricas.ts';
import { abrirTipografia } from './sfnt.ts';
import type { Letra } from '../escena.ts';

export type { Letra } from '../escena.ts';

export interface Estilo {
  readonly letra: Letra;
  /** De 100 a 900. */
  readonly peso: number;
}

/** Anchura de la letra de interfaz, en el eje `wdth` de Archivo (100 es la normal). */
export const ANCHURA_DE_INTERFAZ = 88;

const PESOS_FIJOS: Readonly<Record<Exclude<Letra, 'interfaz'>, readonly number[]>> = {
  texto: [400, 500, 600, 700],
  codigo: [100, 200, 300, 400, 500, 600, 700, 800, 900],
};

const requerir = createRequire(import.meta.url);
const ruta = (paquete: string, archivo: string): string => requerir.resolve(`${paquete}/files/${archivo}`);

function archivosDe({ letra, peso }: Estilo): readonly { readonly ruta: string; readonly ejes: Ejes }[] {
  if (letra === 'interfaz') {
    const ejes = { wdth: ANCHURA_DE_INTERFAZ, wght: peso };
    return ['latin', 'latin-ext'].map((alfabeto) => ({
      ruta: ruta('@fontsource-variable/archivo', `archivo-${alfabeto}-wdth-normal.woff2`),
      ejes,
    }));
  }
  if (!PESOS_FIJOS[letra].includes(peso)) {
    throw new Error(
      `La letra «${letra}» no tiene peso ${peso}: elige entre ${PESOS_FIJOS[letra].join(', ')}`,
    );
  }
  const paquete = letra === 'texto' ? '@fontsource/charis' : '@fontsource/iosevka';
  const nombre = letra === 'texto' ? 'charis' : 'iosevka';
  return [{ ruta: ruta(paquete, `${nombre}-latin-${peso}-normal.woff`), ejes: {} }];
}

const cache = new Map<string, readonly Metricas[]>();

function metricasDe(estilo: Estilo): readonly Metricas[] {
  const clave = `${estilo.letra}/${estilo.peso}`;
  const guardadas = cache.get(clave);
  if (guardadas !== undefined) return guardadas;
  const leidas = archivosDe(estilo).map(({ ruta: archivo, ejes }) =>
    leerMetricas(abrirTipografia(new Uint8Array(readFileSync(archivo))), ejes),
  );
  cache.set(clave, leidas);
  return leidas;
}

/** Caracteres del texto que ninguna de las letras del estilo sabe pintar. */
export function caracteresSinLetra(texto: string, estilo: Estilo): readonly string[] {
  const metricas = metricasDe(estilo);
  const faltan = new Set<string>();
  // Se recorre por puntos de código, que es como el texto se convierte en glifos.
  for (const caracter of texto) {
    const codigo = caracter.codePointAt(0) ?? 0;
    if (metricas.every((m) => m.glifo(codigo) === null)) faltan.add(caracter);
  }
  return [...faltan];
}

/** Anchura de una línea de texto pintada a ese cuerpo, en las mismas unidades que el cuerpo. */
export function medirTexto(texto: string, estilo: Estilo, cuerpo: number): number {
  const metricas = metricasDe(estilo);
  let unidades = 0;
  for (const caracter of texto) {
    const codigo = caracter.codePointAt(0) ?? 0;
    const conGlifo = metricas.find((m) => m.glifo(codigo) !== null);
    const glifo = conGlifo?.glifo(codigo);
    if (conGlifo === undefined || glifo === undefined || glifo === null) {
      throw new Error(
        `La letra «${estilo.letra}» no tiene «${caracter}» (U+${codigo.toString(16).toUpperCase().padStart(4, '0')})`,
      );
    }
    unidades += conGlifo.avance(glifo) / conGlifo.unidadesPorEme;
  }
  return unidades * cuerpo;
}

/** Alturas de la letra por encima y por debajo de la línea base, en fracciones del cuerpo. */
export function alturasDe(estilo: Estilo): {
  readonly ascendente: number;
  readonly descendente: number;
  readonly mayusculas: number;
  readonly equis: number;
} {
  const [principal] = metricasDe(estilo);
  if (principal === undefined) throw new Error(`No hay archivos para la letra «${estilo.letra}»`);
  const eme = principal.unidadesPorEme;
  return {
    ascendente: principal.ascendente / eme,
    descendente: principal.descendente / eme,
    mayusculas: principal.alturaDeMayusculas / eme,
    equis: principal.alturaDeX / eme,
  };
}
