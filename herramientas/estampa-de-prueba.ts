import { readFileSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { grabar } from '#dominio/grabado/grabar.ts';
import type { Montaje } from '#dominio/montaje/montaje.ts';
const [, , ruta = '', nombre = '', salida = '', medida = '880x420'] = process.argv;
const [ancho = 880, alto = 420] = medida.split('x').map(Number);
const modulo: Record<string, Montaje> = await import(ruta);
const montaje = nombre === 'guion' ? (await import(ruta)).guion.montajeEn(0) : modulo[nombre];
if (montaje === undefined) throw new Error(`No hay ${nombre}`);
const t = performance.now();
const { svg, trazos } = grabar(montaje, { ancho, alto, titulo: nombre });
console.log(
  `${trazos} trazos, ${(svg.length / 1024).toFixed(0)} KB, ${(gzipSync(svg).length / 1024).toFixed(1)} KB comprimido, ${(performance.now() - t).toFixed(0)} ms, ${svg.split('<path').length} elementos`,
);
const css = (f: string): string => readFileSync(new URL(`../src/ui/${f}`, import.meta.url), 'utf8');
writeFileSync(
  salida,
  `<!doctype html><html lang="es" data-volumen="1"><meta charset="utf-8"><style>${css('estilo/tokens.css')}${css('libro/estampa.css')}body{margin:0;background:var(--papel)}main{width:${ancho}px;margin:20px}</style><main>${svg}</main>`,
);
