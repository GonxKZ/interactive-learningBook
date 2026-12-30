/** El teclado y la rueda, que también pasan las páginas. */
import type { Paso } from '#aplicacion/lectura/paginas.ts';
import { debeIgnorarAtajo } from '#aplicacion/lectura/preferencias.ts';
import { girar, RUEDA_QUIETA } from '#aplicacion/lectura/rueda.ts';
import type { Rueda } from '#aplicacion/lectura/rueda.ts';
import { canal } from './canal.ts';
import { hayDialogoEncima } from './encima.ts';

const TECLAS: Readonly<Record<string, Paso>> = {
  ArrowRight: 'siguiente',
  PageDown: 'siguiente',
  ArrowLeft: 'anterior',
  PageUp: 'anterior',
  Home: 'principio',
  End: 'final',
};

/** Con el foco en uno de estos, las flechas son suyas. En lo que se cuenta de una pieza, no: ahí solo se lee. */
const CON_FLECHAS = '[role="slider"], [data-pieza]:not(.relato), [popover]';

function atenderTeclado(pasar: (paso: Paso) => void): void {
  document.addEventListener('keydown', (evento) => {
    if (evento.defaultPrevented || hayDialogoEncima()) return;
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

function atenderRueda(libro: HTMLElement, pasar: (paso: Paso) => void): void {
  let rueda: Rueda = RUEDA_QUIETA;
  libro.addEventListener(
    'wheel',
    ({ ctrlKey, deltaX, deltaY, timeStamp }) => {
      if (ctrlKey) return;
      const empuje = Math.abs(deltaX) > Math.abs(deltaY) ? deltaX : deltaY;
      const { pasa, ...sigue } = girar(rueda, Math.abs(empuje), timeStamp);
      rueda = sigue;
      if (pasa) pasar(empuje > 0 ? 'siguiente' : 'anterior');
    },
    { passive: true },
  );
}

export function atenderMandos(libro: HTMLElement, pasar: (paso: Paso) => void): void {
  atenderTeclado(pasar);
  atenderRueda(libro, pasar);
}
