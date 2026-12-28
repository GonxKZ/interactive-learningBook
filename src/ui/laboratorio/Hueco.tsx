/**
 * Un sitio que no cambia de medida. Guarda desde el principio lo que ocupa el más largo de sus moldes, y lo que se lee
 * en él no lo puede agrandar: lo que no quepa sigue a la vuelta, como en las notas. Hace falta porque nadie sabe de
 * antemano lo que habrá que contar cuando el lector cambie la historia, y la lámina no puede empujar lo que viene
 * detrás.
 */
import { useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { useEfectoDeDibujo } from './Lienzos.tsx';

/** De una cara a la siguiente: lo que mide una y lo que las separa. */
function salto(caras: HTMLElement): number {
  const { columnGap, paddingInlineStart, paddingInlineEnd } = getComputedStyle(caras);
  return (
    caras.clientWidth -
    Number.parseFloat(paddingInlineStart) -
    Number.parseFloat(paddingInlineEnd) +
    Number.parseFloat(columnGap)
  );
}

/** Lo que mide la letra de una página si el lector no la ha cambiado. */
const DE_FABRICA = 16;

/**
 * Hasta dónde encoge la letra de un botón, en tanto por uno de la suya. Quien la ha subido la necesita: para él no baja
 * de la que tendría sin subirla.
 */
function letraMinima(): number {
  const suya = Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
  return suya > DE_FABRICA ? DE_FABRICA / suya : 0.75;
}

/**
 * Un botón no se parte, y uno más alto que la cara se cortaría. Los moldes son de las opciones que se saben de antemano:
 * si el lector llega a otra más larga, la letra de los botones encoge lo justo para que quepa. La página no se mueve.
 */
function encogerLosBotones(caras: HTMLElement): void {
  caras.removeAttribute('data-encoge');
  const minima = letraMinima();
  let letra = 1;
  while (letra > minima && caras.scrollHeight > caras.clientHeight + 1) {
    letra = Math.max(minima, letra - 0.05);
    caras.setAttribute('data-encoge', '');
    caras.style.setProperty('--encoge', letra.toFixed(3));
  }
}

export function Hueco({
  moldes,
  enteros,
  leido,
  children,
}: {
  readonly moldes: ReactNode;
  /** Los moldes de lo que no se puede partir entre dos caras. Caben enteros en una por baja que sea la página. */
  readonly enteros?: ReactNode;
  /** Lo que se lee ahora. Cuando cambia, se vuelve a la primera cara. */
  readonly leido: string;
  readonly children: ReactNode;
}) {
  const caras = useRef<HTMLDivElement>(null);
  const [cuantas, contar] = useState(1);
  const [visible, girar] = useState(0);

  useEfectoDeDibujo(() => {
    const suyas = caras.current;
    const hueco = suyas?.parentElement;
    if (suyas === null || hueco === null || hueco === undefined) return undefined;
    const medir = (): void => {
      const son = (): number => Math.max(1, Math.round(suyas.scrollWidth / salto(suyas)));
      // Al girar el teléfono cambia lo que mide una cara. Lo deslizado se quedaría entre dos.
      const cara = Math.round(suyas.scrollLeft / salto(suyas));
      // Con todo el sitio. Si no cabe, el último renglón es para darle la vuelta.
      suyas.removeAttribute('data-sigue');
      suyas.toggleAttribute('data-sigue', son() > 1);
      encogerLosBotones(suyas);
      const cuantasSon = son();
      suyas.scrollLeft = cara * salto(suyas);
      contar(cuantasSon);
      // El botón desaparece. Si tenía el foco, se queda en lo que se lee, y el teclado sigue valiendo en la lámina.
      const enfocado = document.activeElement;
      if (cuantasSon === 1 && enfocado?.parentElement === hueco) suyas.focus({ preventScroll: true });
    };
    suyas.scrollLeft = 0;
    girar(0);
    medir();
    const observador = new ResizeObserver(medir);
    observador.observe(hueco);
    return () => {
      observador.disconnect();
    };
  }, [leido]);

  const ultima = visible >= cuantas - 1;
  return (
    <div className="hueco">
      <div className="apilado__moldes" aria-hidden="true">
        {moldes}
      </div>
      {enteros !== undefined && (
        <div className="hueco__enteros" aria-hidden="true">
          {enteros}
        </div>
      )}
      <div
        className="hueco__caras"
        ref={caras}
        tabIndex={-1}
        // También se le da la vuelta al llevar el foco a algo que está detrás.
        onScroll={({ currentTarget }) => {
          girar(Math.round(currentTarget.scrollLeft / salto(currentTarget)));
        }}
      >
        {children}
      </div>
      {cuantas > 1 && (
        <button
          type="button"
          className="toque hueco__vuelta"
          onClick={() => {
            const suyas = caras.current;
            if (suyas === null) return;
            // Sin esperar a que la página avise de que se ha deslizado, que puede tardar. Quien pulsa dos veces seguidas
            // pasa dos caras, y el botón dice ya lo que hará la siguiente vez.
            const cara = ultima ? 0 : visible + 1;
            suyas.scrollLeft = cara * salto(suyas);
            girar(cara);
          }}
        >
          {ultima ? 'Vuelve al principio' : 'Sigue a la vuelta'}
        </button>
      )}
    </div>
  );
}
