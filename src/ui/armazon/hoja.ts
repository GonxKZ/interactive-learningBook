/**
 * La hoja que se pasa: la misma página repetida en unas pocas franjas, cada una con el giro que le da la
 * curva del papel (`#dominio/papel/pasar.ts`). Con ocho no se ven los quiebros, y lo que se dobla sigue
 * siendo el texto de verdad.
 */
import { hojaAlPasar } from '#dominio/papel/pasar.ts';
import type { Plano } from '#dominio/papel/pasar.ts';

const CURVAS = 8;
/** Las curvas y, como mucho, dos trozos planos. */
const FRANJAS = CURVAS + 2;

export interface HojaEnElAire {
  /** `avance` va de 0, en la página derecha, a 1, en la izquierda. */
  readonly poner: (avance: number) => void;
}

const tinte = (luz: number): string =>
  luz < 0
    ? `color-mix(in oklab, var(--sombra) ${(-luz * 42).toFixed(2)}%, transparent)`
    : `rgb(255 255 255 / ${(luz * 0.35).toFixed(3)})`;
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

/** Lo que cada franja se mete debajo de las de al lado, en píxeles de la página: sin esto se ve la costura. */
const SOLAPE = 2.5;

function solapar(recorte: readonly Plano[], ancho: number): readonly Plano[] {
  const centro = recorte.reduce((suma, [x]) => suma + x, 0) / recorte.length;
  const pelo = SOLAPE / ancho;
  return recorte.map(([x, y]) => [Math.min(1, Math.max(0, x < centro ? x - pelo : x + pelo)), y]);
}

/** Pone en `vuelo` la hoja y su sombra. `agarre` es por dónde se coge: 0 arriba, 1 abajo. */
export function levantarHoja(
  vuelo: HTMLElement,
  { anverso, reverso }: { readonly anverso: HTMLElement; readonly reverso: HTMLElement },
  medidas: { readonly ancho: number; readonly alto: number; readonly agarre: number },
): HojaEnElAire {
  const { ancho, alto, agarre } = medidas;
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
  vuelo.append(...sombras.map(({ elemento }) => elemento), ...franjas.map(({ elemento }) => elemento));

  const poner = (avance: number): void => {
    const hoja = hojaAlPasar(avance, agarre, { ancho, alto });
    const trozos = hoja.franjas(CURVAS);
    franjas.forEach((franja, i) => {
      const trozo = trozos[i];
      franja.elemento.hidden = trozo === undefined;
      if (trozo === undefined) return;
      const { elemento, luz } = franja;
      elemento.style.transform = `matrix3d(${trozo.matriz.join()})`;
      elemento.style.clipPath = `polygon(${solapar(trozo.recorte, ancho)
        .map(([x, y]) => `${tantoPorCiento(x)} ${tantoPorCiento(y)}`)
        .join()})`;
      franja.anverso.hidden = trozo.cara !== 'anverso';
      franja.reverso.hidden = trozo.cara !== 'reverso';
      const { grados, de, a } = trozo.degradado;
      luz.style.background = `linear-gradient(${grados.toFixed(2)}deg, ${tinte(trozo.luz[0])} ${tantoPorCiento(de)}, ${tinte(trozo.luz[1])} ${tantoPorCiento(a)})`;
    });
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
