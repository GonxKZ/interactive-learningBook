/**
 * Contraste medido en la pantalla, no deducido del CSS.
 *
 * De cada franja de la página se hacen dos capturas: A, tal cual, y B, con el relleno de todas las
 * letras transparente (los fondos, las tramas, los halos y las sombras siguen ahí). Los píxeles en que
 * A y B difieren son las letras; B dice qué hay exactamente debajo de cada una.
 *
 * Para cada píxel de letra se compara el color del texto, mezclado con ese fondo si es translúcido, con
 * el propio fondo. El contraste del texto es el del percentil 5: si una vigésima parte de la letra cae
 * sobre una raya oscura de la trama, esa parte se lee mal y cuenta.
 *
 * Se usa el color declarado porque los bordes suavizados de la letra nunca llegan a su color pleno, y
 * una letra fina de 11 px casi no tiene píxeles plenos. Pero primero se comprueba en A que los píxeles
 * de verdad son de ese color: con un degradado, un filtro o un modo de mezcla no lo son, y entonces se
 * mide el color que se ve en los píxeles más llenos de la letra.
 */
import type { Caja } from './caja.ts';
import { componer, contraste } from './color.ts';
import type { Rgb, Rgba } from './color.ts';
import type { Imagen } from './png.ts';

/** Diferencia mínima, en algún canal, para que un píxel cuente como letra. Sin letra, A y B son idénticas. */
const UMBRAL_DE_LETRA = 3;
/** Píxeles «llenos»: los que se alejan del fondo al menos la mitad que el más alejado. */
const LLENOS = 0.5;
/** Cuánto pueden apartarse los píxeles llenos del color declarado sin que deje de creerse. */
const DESVIO_MAXIMO = 24;
const EXCESO_MAXIMO = 1.25;
/** Fracción de píxeles llenos que pueden no cuadrar con el color declarado. */
const DISCREPANCIA_TOLERADA = 0.2;
export const PERCENTIL = 0.05;

export interface TextoParaContraste {
  readonly indice: number;
  /** En coordenadas del documento. */
  readonly tinta: Caja;
  /** El color declarado, con su opacidad; `null` si no se sabe (un relleno con degradado). */
  readonly color: Rgba | null;
}

export interface MedidaDeContraste {
  readonly indice: number;
  /** Píxeles en que se ve la letra. Cero: el texto no se ve. */
  readonly pixeles: number;
  /** Razón de contraste del percentil 5. `NaN` si no hay píxeles. */
  readonly contraste: number;
  readonly mediana: number;
  /** Colores del píxel del percentil 5, para el informe. */
  readonly texto: Rgb;
  readonly fondo: Rgb;
  /** El color declarado no cuadraba con los píxeles y se ha medido el que se ve. */
  readonly medido: boolean;
}

interface Muestra {
  readonly contraste: number;
  readonly texto: Rgb;
  readonly fondo: Rgb;
}

const redondear = ({ r, g, b }: Rgb): Rgb => ({ r: Math.round(r), g: Math.round(g), b: Math.round(b) });

function leer(datos: Uint8Array, i: number): Rgb {
  return { r: datos[i] ?? 0, g: datos[i + 1] ?? 0, b: datos[i + 2] ?? 0 };
}

const alejamiento = (a: Rgb, b: Rgb): number =>
  Math.max(Math.abs(a.r - b.r), Math.abs(a.g - b.g), Math.abs(a.b - b.b));

/**
 * Si un píxel lleno está donde el color declarado dice: sobre la recta que va del fondo al color del
 * texto, sin pasarse. La letra suavizada mezcla los dos colores, así que nunca se sale de esa recta.
 */
function cuadra(visto: Rgb, fondo: Rgb, esperado: Rgb): boolean {
  const v = [esperado.r - fondo.r, esperado.g - fondo.g, esperado.b - fondo.b] as const;
  const d = [visto.r - fondo.r, visto.g - fondo.g, visto.b - fondo.b] as const;
  const largo2 = v[0] * v[0] + v[1] * v[1] + v[2] * v[2];
  if (largo2 < 1) return false;
  const t = (d[0] * v[0] + d[1] * v[1] + d[2] * v[2]) / largo2;
  const desvio = Math.hypot(d[0] - t * v[0], d[1] - t * v[1], d[2] - t * v[2]);
  return t <= EXCESO_MAXIMO && desvio <= DESVIO_MAXIMO;
}

/** Los píxeles enteros de la tinta que caen en la franja, en coordenadas de la imagen. */
function zona(imagen: Imagen, origen: { readonly x: number; readonly y: number }, tinta: Caja) {
  return {
    x0: Math.max(0, Math.floor(tinta.x - origen.x)),
    y0: Math.max(0, Math.floor(tinta.y - origen.y)),
    x1: Math.min(imagen.ancho, Math.ceil(tinta.x + tinta.ancho - origen.x)),
    y1: Math.min(imagen.alto, Math.ceil(tinta.y + tinta.alto - origen.y)),
  };
}

function percentil(muestras: Muestra[], p: number): Muestra | undefined {
  muestras.sort((a, b) => a.contraste - b.contraste);
  return muestras[Math.floor(p * (muestras.length - 1))];
}

function medirUno(
  a: Imagen,
  b: Imagen,
  origen: { readonly x: number; readonly y: number },
  texto: TextoParaContraste,
): MedidaDeContraste | null {
  const { x0, y0, x1, y1 } = zona(a, origen, texto.tinta);
  if (x0 >= x1 || y0 >= y1) return null;
  const letra: { visto: Rgb; fondo: Rgb; alejamiento: number }[] = [];
  let maximo = 0;
  for (let y = y0; y < y1; y += 1) {
    for (let x = x0; x < x1; x += 1) {
      const i = (y * a.ancho + x) * 4;
      const visto = leer(a.datos, i);
      const fondo = leer(b.datos, i);
      const distancia = alejamiento(visto, fondo);
      if (distancia >= UMBRAL_DE_LETRA) {
        letra.push({ visto, fondo, alejamiento: distancia });
        maximo = Math.max(maximo, distancia);
      }
    }
  }
  const vacia = { r: 0, g: 0, b: 0 };
  if (letra.length === 0) {
    return {
      indice: texto.indice,
      pixeles: 0,
      contraste: Number.NaN,
      mediana: Number.NaN,
      texto: vacia,
      fondo: vacia,
      medido: false,
    };
  }

  const llenos = letra.filter(({ alejamiento: d }) => d >= maximo * LLENOS);
  const { color } = texto;
  const discrepan =
    color === null
      ? llenos.length
      : llenos.filter(({ visto, fondo }) => !cuadra(visto, fondo, redondear(componer(color, fondo)))).length;
  const medido = discrepan > llenos.length * DISCREPANCIA_TOLERADA;

  const muestras: Muestra[] =
    medido || color === null
      ? llenos.map(({ visto, fondo }) => ({ contraste: contraste(visto, fondo), texto: visto, fondo }))
      : letra.map(({ fondo }) => {
          const encima = redondear(componer(color, fondo));
          return { contraste: contraste(encima, fondo), texto: encima, fondo };
        });
  const peor = percentil(muestras, PERCENTIL);
  if (peor !== undefined && peor.contraste < 4.5) {
    const { fondo: malo } = peor;
    const ver = (de: Imagen): string => {
      const filas: string[] = [];
      for (let y = y0 - 3; y < y1 + 3; y += 1) {
        let fila = '';
        for (let x = x0 - 8; x < x1 + 8; x += 1)
          fila += (de.datos[(y * de.ancho + x) * 4] ?? 0).toString(16).padStart(2, '0') + (x === x0 - 1 || x === x1 - 1 ? '|' : ' ');
        filas.push(`${String(y - y0).padStart(3)} ${fila}`);
      }
      return filas.join('\n');
    };
    console.log(`MIRA ${String(texto.indice)} caja ${JSON.stringify(texto.tinta)} de ${String(letra.length)} fondo ${JSON.stringify(malo)}\n${ver(a)}\n---\n${ver(b)}`);
  }
  const mediana = muestras[Math.floor(muestras.length / 2)];
  return {
    indice: texto.indice,
    pixeles: letra.length,
    contraste: peor?.contraste ?? Number.NaN,
    mediana: mediana?.contraste ?? Number.NaN,
    texto: peor?.texto ?? vacia,
    fondo: peor?.fondo ?? vacia,
    medido: medido || color === null,
  };
}

/**
 * Mide el contraste de cada texto en una franja. `origen` es la esquina de la franja en el documento;
 * los textos que no caen en ella no aparecen en el resultado.
 */
export function medirContraste(
  a: Imagen,
  b: Imagen,
  origen: { readonly x: number; readonly y: number },
  textos: readonly TextoParaContraste[],
): readonly MedidaDeContraste[] {
  if (a.ancho !== b.ancho || a.alto !== b.alto) {
    throw new Error(
      `Las dos capturas de la franja no miden lo mismo: ${a.ancho}×${a.alto} y ${b.ancho}×${b.alto}`,
    );
  }
  return textos.flatMap((texto) => {
    const medida = medirUno(a, b, origen, texto);
    return medida === null ? [] : [medida];
  });
}
