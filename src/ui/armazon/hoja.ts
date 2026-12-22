/**
 * La hoja que se pasa: la misma página repetida en unas pocas franjas, cada una con el giro que le da la
 * curva del papel (`#dominio/papel/pasar.ts`). Con ocho no se ven los quiebros, y lo que se dobla sigue
 * siendo el texto de verdad.
 */
import { siluetaDe, solapar, sombreadoDe } from '#dominio/papel/juntas.ts';
import { hojaAlPasar } from '#dominio/papel/pasar.ts';
import type { DeQueHoja, Franja as Trozo } from '#dominio/papel/pasar.ts';

const CURVAS = 8;
/** Las curvas y, como mucho, dos trozos planos. */
const FRANJAS = CURVAS + 2;
const RECTO = 0.02;

export interface HojaEnElAire {
  /** `avance` va de 0, en la página derecha, a 1, en la izquierda. */
  readonly poner: (avance: number) => void;
}

/** Un velo oscuro o claro. De noche el papel es casi negro y el claro apenas se nota: si no, parecería gris. */
const tinte = (luz: number): string => {
  if (luz < 0) return `color-mix(in oklab, var(--sombra) ${(-luz * 42).toFixed(2)}%, transparent)`;
  const claro = (parte: number): string => `rgb(255 255 255 / ${(luz * parte).toFixed(3)})`;
  return `light-dark(${claro(0.35)}, ${claro(0.05)})`;
};
const tantoPorCiento = (parte: number): string => `${(parte * 100).toFixed(3)}%`;

interface Franja {
  readonly elemento: HTMLElement;
  readonly anverso: HTMLElement;
  readonly reverso: HTMLElement;
  readonly luz: HTMLElement;
}

function crearFranja(anverso: HTMLElement, reverso: HTMLElement): Franja {
  const elemento = document.createElement('div');
  elemento.className = 'franja';
  const [delante, detras] = [anverso.cloneNode(true), reverso.cloneNode(true)];
  if (!(delante instanceof HTMLElement) || !(detras instanceof HTMLElement))
    throw new TypeError('Las caras de una hoja son elementos HTML');
  delante.dataset['cara'] = 'anverso';
  detras.dataset['cara'] = 'reverso';
  const luz = document.createElement('div');
  luz.className = 'franja__luz';
  elemento.append(delante, detras, luz);
  return { elemento, anverso: delante, reverso: detras, luz };
}

/** La luz de una franja, de un filo al otro. */
function velo(trozo: Trozo, medidas: DeQueHoja): string {
  const sombreado = sombreadoDe(trozo, medidas);
  if (sombreado.clase === 'igual') return tinte(sombreado.luz);
  if (sombreado.clase === 'conico') {
    const { centro, desde, abre, luz } = sombreado;
    const [empieza, acaba] = [tinte(luz[0]), tinte(luz[1])];
    const [x, y] = centro.map((lado) => `${lado.toFixed(1)}px`);
    return `conic-gradient(from ${desde.toFixed(3)}deg at ${x} ${y}, ${empieza}, ${acaba} ${abre.toFixed(3)}deg 180deg, ${empieza} 180deg)`;
  }
  const { grados, de, a } = trozo.degradado;
  return `linear-gradient(${grados.toFixed(2)}deg, ${tinte(trozo.luz[0])} ${tantoPorCiento(de)}, ${tinte(trozo.luz[1])} ${tantoPorCiento(a)})`;
}

/** Pone en `vuelo` la hoja y su sombra. `agarre` es por dónde se coge: 0 arriba, 1 abajo. */
export function levantarHoja(
  vuelo: HTMLElement,
  { anverso, reverso }: { readonly anverso: HTMLElement; readonly reverso: HTMLElement },
  medidas: { readonly ancho: number; readonly alto: number; readonly agarre: number },
): HojaEnElAire {
  const { ancho, alto } = medidas;
  // Justo por la mitad, las franjas serían rectángulos, y Chrome recorta un rectángulo sin suavizar igual el
  // papel que su sombra: se ve una raya clara. Un pelo más abajo ya no lo son.
  const agarre = Math.abs(medidas.agarre - 0.5) < RECTO ? 0.5 + RECTO : medidas.agarre;
  const franjas = Array.from({ length: FRANJAS }, () => crearFranja(anverso, reverso));
  const sombras = (['izquierda', 'derecha'] as const).map((pagina) => {
    const elemento = document.createElement('div');
    elemento.className = 'sombra-de-hoja';
    elemento.style.insetInlineStart = pagina === 'izquierda' ? '0' : '50%';
    const borrosa = document.createElement('div');
    const dibujo = document.createElement('div');
    borrosa.append(dibujo);
    elemento.append(borrosa);
    return { pagina, elemento, borrosa, dibujo };
  });
  const entera = document.createElement('div');
  entera.className = 'hoja';
  entera.append(...franjas.map(({ elemento }) => elemento));
  vuelo.append(...sombras.map(({ elemento }) => elemento), entera);

  const poner = (avance: number): void => {
    const hoja = hojaAlPasar(avance, agarre, { ancho, alto });
    const trozos = hoja.franjas(CURVAS);
    franjas.forEach((franja, i) => {
      const trozo = trozos[i];
      franja.elemento.hidden = trozo === undefined;
      if (trozo === undefined) return;
      const { elemento, luz } = franja;
      elemento.style.transform = `matrix3d(${trozo.matriz.join()})`;
      elemento.style.clipPath = `polygon(${solapar(trozo, trozos[i + 1], medidas)
        .map(([x, y]) => `${tantoPorCiento(x)} ${tantoPorCiento(y)}`)
        .join()})`;
      franja.anverso.hidden = trozo.cara !== 'anverso';
      franja.reverso.hidden = trozo.cara !== 'reverso';
      luz.style.background = velo(trozo, medidas);
    });
    const lomo = vuelo.clientWidth / 2;
    const silueta = siluetaDe(trozos, medidas).map(
      (puntos) => `M${puntos.map(([x, y]) => `${(lomo + x).toFixed(2)} ${y.toFixed(2)}`).join('L')}Z`,
    );
    entera.style.clipPath = `path("${silueta.join('')}")`;
    for (const { pagina, elemento, borrosa, dibujo } of sombras) {
      const suya = hoja.sombra.find((sombra) => sombra.pagina === pagina);
      elemento.hidden = suya === undefined;
      if (suya === undefined) continue;
      const x = (u: number): string => tantoPorCiento(pagina === 'derecha' ? u : 1 - u);
      borrosa.style.filter = `blur(${(suya.difumina * ancho).toFixed(1)}px)`;
      dibujo.style.background = `color-mix(in oklab, var(--sombra) ${(suya.fuerza * 30).toFixed(2)}%, transparent)`;
      dibujo.style.clipPath = `polygon(${x(-0.1)} 0, ${x(suya.hasta[0])} 0, ${x(suya.hasta[1])} 100%, ${x(-0.1)} 100%)`;
    }
  };
  return { poner };
}
