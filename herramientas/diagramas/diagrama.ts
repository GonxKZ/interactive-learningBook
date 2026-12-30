/** Un diagrama de la documentación, y cómo se convierte en un archivo SVG. */
import { PASO_DE_TRAMA, TRAMAS } from '../../src/ui/estilo/tramas.ts';
import { cuerpoDe } from './hoja.ts';
import type { Hoja, Trazo } from './hoja.ts';
import { CARAS } from './letra.ts';
import type { Cara, Letra } from './letra.ts';
import { color } from './tema.ts';
import type { Tema } from './tema.ts';

export interface Diagrama {
  /** El nombre del archivo: `docs/diagramas/<id>.svg`. */
  readonly id: string;
  /** Lo que se ve, contado para quien no puede verlo. Es también el texto alternativo de la imagen. */
  readonly cuenta: string;
  readonly ancho: number;
  /** Si no se dice, el que pida lo que lleva. */
  readonly alto?: number;
  readonly dibujar: (hoja: Hoja) => void;
}

const n = (numero: number): string => String(Math.round(numero * 100) / 100);
const escapar = (texto: string): string =>
  texto.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

function escribir(trazo: Trazo, tema: Tema, letra: Letra): string {
  const pinta = (
    relleno: Parameters<typeof color>[1] | null,
    borde: Parameters<typeof color>[1] | null,
    grosor: number,
  ): string =>
    `fill="${relleno === null ? 'none' : color(tema, relleno)}"${borde === null ? '' : ` stroke="${color(tema, borde)}" stroke-width="${n(grosor)}"`}`;
  if (trazo.clase === 'texto') {
    const { x, y, tamano, tinta, ancla, renglon } = trazo;
    // Cada trozo va en su sitio, medido: así ocupa lo mismo aunque falte la letra.
    const anchos = renglon.map(({ texto, cara }) => letra.ancho(texto, cara, cuerpoDe(cara, tamano)));
    const total = anchos.reduce((suma, uno) => suma + uno, 0);
    let donde = ancla === 'start' ? x : ancla === 'middle' ? x - total / 2 : x - total;
    return renglon
      .map(({ texto, cara }, i) => {
        const suyo = anchos[i] ?? 0;
        const { familia, peso, estilo } = CARAS[cara];
        const sangria = texto.length - texto.trimStart().length;
        const antes = letra.ancho(texto.slice(0, sangria), cara, cuerpoDe(cara, tamano));
        const limpio = texto.trim();
        const largo = letra.ancho(limpio, cara, cuerpoDe(cara, tamano));
        const escrito = `<text x="${n(donde + antes)}" y="${n(y)}" font-family="${familia}, ${cara === 'codigo' ? 'monospace' : 'Georgia, serif'}" font-size="${n(cuerpoDe(cara, tamano))}"${peso === 400 ? '' : ` font-weight="${peso}"`}${estilo === 'normal' ? '' : ' font-style="italic"'} fill="${color(tema, tinta)}" textLength="${n(largo)}">${escapar(limpio)}</text>`;
        donde += suyo;
        return limpio === '' ? '' : escrito;
      })
      .join('');
  }
  if (trazo.clase === 'trama') return `<path d="${trazo.d}" fill="url(#trama${trazo.volumen})"/>`;
  const resto = `${trazo.rayas === undefined ? '' : ` stroke-dasharray="${trazo.rayas}"`}${trazo.opacidad === undefined ? '' : ` opacity="${n(trazo.opacidad)}"`}`;
  if (trazo.clase === 'rect') {
    const { zona, radio, relleno, borde, grosor } = trazo;
    return `<rect x="${n(zona.x)}" y="${n(zona.y)}" width="${n(zona.ancho)}" height="${n(zona.alto)}" rx="${n(radio)}" ${pinta(relleno, borde, grosor)}${resto}/>`;
  }
  const mover = trazo.mover === undefined ? '' : ` transform="${trazo.mover}"`;
  return `<path d="${trazo.d}" ${pinta(trazo.relleno, trazo.borde, trazo.grosor)} stroke-linecap="round" stroke-linejoin="round"${resto}${mover}/>`;
}

/** Las letras que usa cada cara en estos trazos. */
export function letrasUsadas(trazos: readonly Trazo[]): ReadonlyMap<Cara, string> {
  const usos = new Map<Cara, string>();
  for (const trazo of trazos)
    if (trazo.clase === 'texto')
      for (const { texto, cara } of trazo.renglon) usos.set(cara, `${usos.get(cara) ?? ''}${texto}`);
  return new Map([...usos].map(([cara, texto]) => [cara, [...new Set(Array.from(texto))].sort().join('')]));
}

export function aSvg(
  { cuenta, ancho, alto }: { readonly cuenta: string; readonly ancho: number; readonly alto: number },
  trazos: readonly Trazo[],
  { tema, letra, fuentes }: { readonly tema: Tema; readonly letra: Letra; readonly fuentes: string },
): string {
  const dentro = trazos.map((trazo) => escribir(trazo, tema, letra)).join('\n');
  const usadas = new Set(trazos.flatMap((trazo) => (trazo.clase === 'trama' ? [trazo.volumen] : [])));
  const lado = PASO_DE_TRAMA;
  const tramas = TRAMAS.flatMap(({ volumen, dibujo }) =>
    usadas.has(volumen)
      ? [
          `<pattern id="trama${volumen}" width="${lado}" height="${lado}" patternUnits="userSpaceOnUse" color="${color(tema, `v${volumen}`)}">${dibujo}</pattern>`,
        ]
      : [],
  ).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${ancho} ${alto}" width="${ancho}" height="${alto}" role="img" aria-label="${escapar(cuenta)}">
<style>${fuentes}</style>${
    tramas === ''
      ? ''
      : `
<defs>${tramas}</defs>`
  }
<rect x="0.75" y="0.75" width="${ancho - 1.5}" height="${alto - 1.5}" rx="14" fill="${color(tema, 'papel')}" stroke="${color(tema, 'linea')}" stroke-width="1.5"/>
${dentro}
</svg>
`;
}
