/** Lo que comparten el guion que compara L con LLVM y la prueba que mira si sigue al día. */
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { comprobar } from '../../src/domain/lenguaje-l/_pruebas/implementaciones.ts';
import { programaDe } from '../../src/domain/lenguaje-l/_pruebas/programas-al-azar.ts';
import type { ProgramaComprobado } from '../../src/domain/lenguaje-l/analisis.ts';
import { escribirReal } from '../../src/domain/lenguaje-l/arbol.ts';
import type { Particula } from '../../src/domain/lenguaje-l/index.ts';
import {
  PRELUDIO_DE_IR,
  PROGRAMAS,
  emitirIr,
  escribirFuncionDeIr,
  escribirModuloDeIr,
} from '../../src/domain/lenguaje-l/index.ts';

export const ANFITRION = 'ejemplos/lenguaje-l/hasta-la-maquina';
export const EVIDENCIA = 'pruebas/lenguaje-l/comparacion-con-llvm.json';

/** Números al azar que con la misma semilla son siempre los mismos (mulberry32). */
export function azar(semilla: number): () => number {
  let estado = semilla >>> 0;
  return () => {
    estado = (estado + 0x6d2b79f5) >>> 0;
    let mezcla = Math.imul(estado ^ (estado >>> 15), estado | 1);
    mezcla ^= mezcla + Math.imul(mezcla ^ (mezcla >>> 7), mezcla | 61);
    return (mezcla ^ (mezcla >>> 14)) >>> 0;
  };
}

/** La lista de decisiones de la que sale un programa. */
export const cintaDe = (siguiente: () => number): readonly number[] =>
  Array.from({ length: 20 + (siguiente() % 380) }, () => siguiente() % 0x1_0000);

/** Una partícula para probar las reglas. Casi ninguno de sus números cabe exacto en 32 bits. */
export function particulaDe(siguiente: () => number): Particula {
  const numero = (): number => {
    const cual = siguiente() % 12;
    if (cual === 0) return Infinity;
    if (cual === 1) return NaN;
    if (cual === 2) return 1e39;
    return ((siguiente() % 20_001) - 10_000) / 10 ** (cual % 5);
  };
  const [x, y, vx, vy] = [numero(), numero(), numero(), numero()];
  return { id: BigInt(siguiente() % 1000), x, y, vx, vy, edad: BigInt(siguiente() % 1000) };
}

/** Programas que escriben los números en los que es fácil equivocarse: las potencias de dos y las de diez. */
export function numerosDificiles(): readonly string[] {
  const numeros = [
    ...Array.from({ length: 2098 }, (_, i) => 2 ** (i - 1074)),
    ...Array.from({ length: 632 }, (_, i) => Number(`1e${i - 323}`)),
    ...[123456789012345680000, 1234567890123456800000, 0.000001, 1.5e-7, 5e-324, 1.7976931348623157e308],
  ];
  const lineas = numeros.map((numero) => `escribe(texto(${escribirReal(numero)}));`);
  return Array.from({ length: Math.ceil(lineas.length / 400) }, (_, i) => {
    const suyas = lineas.slice(400 * i, 400 * (i + 1));
    return `fn principal() {\n${suyas.join('\n')}\n}`;
  });
}

/** Cambia si cambia lo que da `traducir` con alguno de los programas de muestra, o el anfitrión en C. */
export function huellaDe(principio: string, traducir: (programa: ProgramaComprobado) => string): string {
  const siguiente = azar(7);
  // Por orden de nombre: Node y Vitest no dan las exportaciones de un módulo en el mismo orden.
  const deReferencia = Object.entries(PROGRAMAS).toSorted(([uno], [otro]) => (uno < otro ? -1 : 1));
  const muestra = [
    ...deReferencia.map(([, programa]) => programa),
    ...Array.from({ length: 40 }, () => programaDe(cintaDe(siguiente))),
  ];
  const huella = createHash('sha256').update(principio);
  for (const fuente of muestra) huella.update(traducir(comprobar(fuente)));
  for (const archivo of ['l_rt.c', 'l_rt.h']) huella.update(readFileSync(`${ANFITRION}/${archivo}`));
  return huella.digest('hex');
}

export const huellaDelEmisor = (): string =>
  huellaDe(PRELUDIO_DE_IR, (programa) => escribirModuloDeIr(emitirIr(programa)));

/** El módulo listo para compilar, con cada función en su región para que un capítulo pueda enseñarla suelta. */
export function enArchivoDeIr(nombre: string, fuente: string): string {
  const modulo = emitirIr(comprobar(fuente));
  const conRegiones = modulo.funciones.reduce((texto, funcion) => {
    const escrita = escribirFuncionDeIr(funcion);
    return texto.replace(
      escrita,
      `; region: ${funcion.nombre.slice(3).replaceAll('.', '-')}\n${escrita}\n; endregion`,
    );
  }, escribirModuloDeIr(modulo));
  return `; ${nombre}.l traducido a LLVM IR.\n\n${PRELUDIO_DE_IR}\n\n${conRegiones}\n`;
}
