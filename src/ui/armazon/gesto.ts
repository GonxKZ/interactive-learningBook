/**
 * Coger la hoja con el dedo o con el ratón y llevarla. Aquí solo se decide cuándo un gesto es eso y no otra
 * cosa: hasta que el dedo no se ha movido de lado lo bastante, tocar sigue siendo tocar.
 */
import type { Paso } from '#aplicacion/lectura/paginas.ts';

/** Dónde ha caído el dedo, en la ventana. */
interface Posado {
  readonly x: number;
  readonly y: number;
  readonly cuando: number;
}

export interface QueHacer {
  /** Por dónde y cuándo se posó el dedo. Devuelve `false` si por ese lado no queda hoja que coger. */
  readonly coger: (paso: Paso, desde: Posado) => boolean;
  readonly llevar: (x: number, cuando: number) => void;
  readonly soltar: (cuando: number) => void;
  /** El gesto resulta ser de otro, como ampliar con dos dedos: la hoja vuelve a su sitio. */
  readonly dejar: () => void;
}

interface Zona {
  /** Lo que hay que mover el dedo, en píxeles, para que cuente. */
  readonly umbral: number;
  /** Hacia dónde pasa. Sin decirlo, lo dice el dedo. */
  readonly paso?: Paso;
  /** Si ese toque es de otro, no se coge nada. */
  readonly ajeno?: (evento: PointerEvent) => boolean;
}

/** Lo que hay seleccionado en la página. */
const elegido = (): string => document.getSelection()?.toString() ?? '';

export function seguirElPuntero(
  donde: HTMLElement,
  { umbral, paso, ajeno = () => false }: Zona,
  { coger, llevar, soltar, dejar }: QueHacer,
): void {
  let puesto: (Posado & { readonly id: number; readonly elegido: string }) | null = null;
  let llevando = false;

  donde.addEventListener('pointerdown', (evento) => {
    if (evento.button !== 0 || !evento.isPrimary || evento.defaultPrevented || ajeno(evento)) return;
    puesto = {
      x: evento.clientX,
      y: evento.clientY,
      cuando: evento.timeStamp,
      id: evento.pointerId,
      elegido: elegido(),
    };
    llevando = false;
    // Un tirón rápido de la esquina sale de ella antes del primer aviso: que lleguen aquí todos.
    if (paso !== undefined) donde.setPointerCapture(evento.pointerId);
  });

  donde.addEventListener('pointermove', (evento) => {
    if (puesto?.id !== evento.pointerId) return;
    if (!llevando) {
      const deLado = evento.clientX - puesto.x;
      const recorrido = Math.abs(deLado);
      if (recorrido < umbral || recorrido < Math.abs(evento.clientY - puesto.y)) return;
      // Con el dedo quieto un momento, el navegador elige una palabra, y al moverlo, las que siguen.
      if (elegido() !== puesto.elegido || !coger(paso ?? (deLado < 0 ? 'siguiente' : 'anterior'), puesto)) {
        puesto = null;
        return;
      }
      llevando = true;
      donde.setPointerCapture(evento.pointerId);
    }
    llevar(evento.clientX, evento.timeStamp);
  });

  const acabar =
    (como: (cuando: number) => void) =>
    ({ pointerId, timeStamp }: PointerEvent): void => {
      if (puesto?.id !== pointerId) return;
      if (llevando) como(timeStamp);
      puesto = null;
    };
  donde.addEventListener('pointerup', (evento) => {
    acabar(soltar)(evento);
    // Tras arrastrar con el dedo no llega ningún clic: el que venga después es otro, como el de un Intro.
    setTimeout(() => {
      llevando = false;
    });
  });
  donde.addEventListener('pointercancel', acabar(dejar));
  // Un segundo dedo, caiga donde caiga, es para ampliar.
  window.addEventListener('pointerdown', ({ isPrimary }) => {
    if (isPrimary || puesto === null) return;
    if (llevando) dejar();
    puesto = null;
  });

  // Lo que acaba de ser un arrastre no es también un clic.
  donde.addEventListener('click', (evento) => {
    if (!llevando) return;
    llevando = false;
    evento.stopImmediatePropagation();
    evento.preventDefault();
  });
}
