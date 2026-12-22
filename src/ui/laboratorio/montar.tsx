/** Continúa en el navegador un banco pintado al construir. Aparte, para que React se pida solo si hace falta. */
import { hydrateRoot } from 'react-dom/client';
import { Banco } from './Banco.tsx';
import type { PropsDeBanco } from './Banco.tsx';

export function montar(isla: HTMLElement, props: PropsDeBanco, prefijo: string): void {
  hydrateRoot(isla, <Banco {...props} />, {
    identifierPrefix: prefijo,
    // Lo pintado y lo calculado aquí tienen que ser lo mismo. Si no, hay un motor o una vista que no es pura.
    onRecoverableError: reportError,
  });
}
