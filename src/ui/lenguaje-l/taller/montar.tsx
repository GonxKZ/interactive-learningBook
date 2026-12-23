/** Continúa en el navegador un taller pintado al construir. Aparte, para que React se pida solo si hace falta. */
import { hydrateRoot } from 'react-dom/client';
import { TallerDeL, type PropsDeTaller } from './TallerDeL.tsx';

export function montar(isla: HTMLElement, props: PropsDeTaller, prefijo: string): void {
  hydrateRoot(isla, <TallerDeL {...props} />, {
    identifierPrefix: prefijo,
    onRecoverableError: reportError,
  });
}
