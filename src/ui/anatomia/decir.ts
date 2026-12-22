/**
 * Lo que el lector tiene delante, dicho con palabras. Se escribe debajo del dibujo y lo lee el lector de
 * pantalla: quien no ve qué se ilumina se entera de lo mismo.
 */
import type { Anatomia, IndiceDeAnatomia } from '#dominio/anatomia/anatomia.ts';
import type { Aspecto } from '#dominio/anatomia/aspecto.ts';
import type { CausaDeCaida } from '#dominio/anatomia/quitar.ts';
import { LECTURAS } from '#dominio/anatomia/relacion.ts';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';

const nombrar = (indice: IndiceDeAnatomia, id: IdPieza): string => `«${indice.pieza(id)?.nombre ?? id}»`;

function decirCausa(causa: CausaDeCaida, indice: IndiceDeAnatomia): string {
  switch (causa.tipo) {
    case 'parte':
      return `es parte de ${nombrar(indice, causa.de)}`;
    case 'necesita':
      return `necesita a ${nombrar(indice, causa.de)}`;
    case 'quorum': {
      const quedan = causa.miembros - causa.perdidos.length;
      return `de su grupo «${causa.grupo}» quedan ${String(quedan)} de ${String(causa.miembros)}, y necesita ${String(causa.minimo)}`;
    }
  }
}

/** Qué ha dejado de funcionar al quitar piezas, y por qué. */
export function decirConsecuencias({ quitadas, caidas }: Aspecto, indice: IndiceDeAnatomia): string {
  const sin = `Sin ${[...quitadas].map((id) => nombrar(indice, id)).join(', ')}`;
  const motivos = [...caidas].map(([id, causa]) => `${nombrar(indice, id)} (${decirCausa(causa, indice)})`);
  return motivos.length === 0 ? `${sin} no cae nada más.` : `${sin} cae también: ${motivos.join('; ')}.`;
}

/** Con qué se relaciona la pieza que se mira, o qué une a las dos de la relación que se toca. */
function decirFoco(aspecto: Aspecto, { relaciones }: Anatomia, indice: IndiceDeAnatomia): string {
  const tocada = aspecto.relacion === null ? undefined : relaciones[aspecto.relacion];
  if (tocada !== undefined) {
    const { tipo, desde, hacia, explicacion } = tocada;
    return `${nombrar(indice, desde)} ${LECTURAS[tipo].directa} ${nombrar(indice, hacia)}. ${explicacion}`;
  }
  if (aspecto.foco === null) return '';
  const frases = indice
    .vinculos(aspecto.foco)
    .filter(({ lamina }) => lamina === null)
    .map(({ relacion, otra, sentido }) => {
      const { directa, inversa } = LECTURAS[relacion.tipo];
      return `${sentido === 'sale' ? directa : inversa} ${nombrar(indice, otra)}`;
    });
  const quien = nombrar(indice, aspecto.foco);
  return frases.length === 0
    ? `${quien} no se relaciona con nada más en esta lámina.`
    : `${quien} ${frases.join('; ')}.`;
}

export function decirEstado(aspecto: Aspecto, anatomia: Anatomia, indice: IndiceDeAnatomia): string {
  return [
    decirFoco(aspecto, anatomia, indice),
    aspecto.quitadas.size === 0 ? '' : decirConsecuencias(aspecto, indice),
  ]
    .filter((frase) => frase !== '')
    .join(' ');
}
