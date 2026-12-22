/** El teclado y la rueda, que también pasan las páginas. */
import type { Paso } from '#aplicacion/lectura/paginas.ts';
import { debeIgnorarAtajo } from '#aplicacion/lectura/preferencias.ts';
import { canal } from './canal.ts';

const TECLAS: Readonly<Record<string, Paso>> = {
  ArrowRight: 'siguiente',
  PageDown: 'siguiente',
  ArrowLeft: 'anterior',
  PageUp: 'anterior',
  Home: 'principio',
  End: 'final',
};

/** Con el foco en uno de estos, las flechas son suyas. */
const CON_FLECHAS = '[role="slider"], [data-pieza], [popover]';

function atenderTeclado(pasar: (paso: Paso) => void): void {
  document.addEventListener('keydown', (evento) => {
    if (evento.defaultPrevented) return;
    const { ctrlKey, metaKey, altKey, key } = evento;
    const foco = evento.target instanceof HTMLElement ? evento.target : null;
    const editable = foco !== null && (foco.isContentEditable || foco.closest(CON_FLECHAS) !== null);
    if (debeIgnorarAtajo({ ctrlKey, metaKey, altKey, etiqueta: foco?.tagName ?? null, editable })) return;
    if (key === 'Escape' && canal.actual().abiertos.length > 0) {
      canal.enviar({ tipo: 'volver' });
      return;
    }
    const enMando = foco?.matches('a, button, summary') === true;
    const paso = key === ' ' && !enMando ? (evento.shiftKey ? 'anterior' : 'siguiente') : TECLAS[key];
    if (paso === undefined) return;
    evento.preventDefault();
    pasar(paso);
  });
}

/** Lo que separa un empujón de la rueda del siguiente, y lo que dura como mucho la inercia de uno. */
const ENTRE_EMPUJONES = 140;
const INERCIA = 800;

function atenderRueda(libro: HTMLElement, pasar: (paso: Paso) => void): void {
  let ultimo = 0;
  let pasada = 0;
  libro.addEventListener(
    'wheel',
    ({ ctrlKey, deltaX, deltaY, timeStamp }) => {
      if (ctrlKey) return;
      const empuje = Math.abs(deltaX) > Math.abs(deltaY) ? deltaX : deltaY;
      // Un empujón, aunque siga llegando por inercia, pasa una sola hoja.
      const nuevo = timeStamp - ultimo > ENTRE_EMPUJONES || timeStamp - pasada > INERCIA;
      ultimo = timeStamp;
      if (!nuevo || Math.abs(empuje) < 4) return;
      pasada = timeStamp;
      pasar(empuje > 0 ? 'siguiente' : 'anterior');
    },
    { passive: true },
  );
}

export function atenderMandos(libro: HTMLElement, pasar: (paso: Paso) => void): void {
  atenderTeclado(pasar);
  atenderRueda(libro, pasar);
}
