/**
 * Coger la hoja con el dedo o con el ratón y llevarla. Aquí solo se decide cuándo un gesto es eso y no otra
 * cosa: hasta que el dedo no se ha movido de lado lo bastante, tocar sigue siendo tocar.
 */
import type { Paso } from '#aplicacion/lectura/paginas.ts';

export interface QueHacer {
  /** `y` es la altura por la que se coge. Devuelve `false` si por ese lado no queda hoja que coger. */
  readonly coger: (paso: Paso, y: number) => boolean;
  readonly llevar: (x: number, cuando: number) => void;
  readonly soltar: () => void;
}

interface Zona {
  /** Lo que hay que mover el dedo, en píxeles, para que cuente. */
  readonly umbral: number;
  /** Hacia dónde pasa. Sin decirlo, lo dice el dedo. */
  readonly paso?: Paso;
  /** Si ese toque es de otro, no se coge nada. */
  readonly ajeno?: (evento: PointerEvent) => boolean;
}

export function seguirElPuntero(
  donde: HTMLElement,
  { umbral, paso, ajeno = () => false }: Zona,
  { coger, llevar, soltar }: QueHacer,
): void {
  let puesto: { readonly x: number; readonly y: number; readonly id: number } | null = null;
  let llevando = false;

  donde.addEventListener('pointerdown', (evento) => {
    if (evento.button !== 0 || !evento.isPrimary || evento.defaultPrevented || ajeno(evento)) return;
    puesto = { x: evento.clientX, y: evento.clientY, id: evento.pointerId };
    llevando = false;
  });

  donde.addEventListener('pointermove', (evento) => {
    if (puesto?.id !== evento.pointerId) return;
    if (!llevando) {
      const deLado = evento.clientX - puesto.x;
      const recorrido = Math.abs(deLado);
      if (recorrido < umbral || recorrido < Math.abs(evento.clientY - puesto.y)) return;
      if (!coger(paso ?? (deLado < 0 ? 'siguiente' : 'anterior'), puesto.y)) {
        puesto = null;
        return;
      }
      llevando = true;
      donde.setPointerCapture(evento.pointerId);
    }
    llevar(evento.clientX, evento.timeStamp);
  });

  const levantar = (): void => {
    if (llevando && puesto !== null) soltar();
    puesto = null;
  };
  donde.addEventListener('pointerup', levantar);
  donde.addEventListener('pointercancel', levantar);

  // Lo que acaba de ser un arrastre no es también un clic.
  donde.addEventListener('click', (evento) => {
    if (!llevando) return;
    llevando = false;
    evento.stopImmediatePropagation();
    evento.preventDefault();
  });
}
