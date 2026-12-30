/**
 * `<estratos-taller>`: pone en marcha un taller que ya está impreso en la página. Lleva el compilador de L y React, así
 * que `Taller.astro` no lo pide hasta que hay uno cerca.
 */
import { hydrateRoot } from 'react-dom/client';
import { esDeCodigo, HOJAS, type NombreDeHoja } from '#dominio/lenguaje-l/taller/nombres-de-hojas.ts';
import { TallerDeL } from './TallerDeL.tsx';

const esHoja = (nombre: string): nombre is NombreDeHoja => HOJAS.some((hoja) => hoja === nombre);

customElements.define(
  'estratos-taller',
  class extends HTMLElement {
    connectedCallback(): void {
      const isla = this.querySelector<HTMLElement>(':scope > [data-isla]');
      const { vivo, programa, hojas = '', abierta = '', prefijo = '', conProgramas } = this.dataset;
      // El libro lo cambia de sitio para que empiece un pliego, y al volver a la página ya está en marcha.
      if (vivo !== undefined || isla === null || programa === undefined) return;
      hydrateRoot(
        isla,
        <TallerDeL
          programa={programa}
          hojas={hojas.split(' ').filter(esHoja)}
          abierta={esHoja(abierta) && esDeCodigo(abierta) ? abierta : undefined}
          conProgramas={conProgramas !== undefined}
        />,
        { identifierPrefix: prefijo, onRecoverableError: reportError },
      );
      this.dataset['vivo'] = '';
    }
  },
);
