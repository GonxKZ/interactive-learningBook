/** Cómo se cuenta cada suceso, y qué piezas cambian con él. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import { puntoDe } from './raton.ts';
import type { Accion, Estado, Suceso } from './raton.ts';
import { cuantos, idDeSituacion } from './piezas.ts';

const QUE: Readonly<Record<Accion['tipo'], string>> = {
  pulsa: 'Se aprieta el botón',
  mueve: 'El ratón se mueve',
  suelta: 'Se suelta el botón',
  escape: 'Se pulsa Escape',
};

function queHace({ que, de, a, puntos, apuntado, en }: Suceso): string {
  if (de === 'quieto')
    return a === 'apretado' ? `El trazo empezaría en ${en.x}, ${en.y}.` : 'Como está `quieto`, no pasa nada.';
  if (apuntado !== null)
    return apuntado === 1
      ? 'No se había movido, así que queda un punto.'
      : `Se apunta un trazo de ${apuntado} puntos.`;
  if (que === 'escape') return 'Lo que había a medias se abandona.';
  if (que === 'pulsa') return 'Ya estaba apretado, y no cambia nada.';
  return de === 'apretado'
    ? 'Ya es un trazo. Sus dos primeros puntos son donde se apretó y donde está ahora.'
    : `Se añade al trazo, que tiene ya ${cuantos(puntos, 'punto', 'puntos')}.`;
}

/** Lo que cuesta guardarlo de esa manera, si cuesta algo o si se queda algo viejo. */
function conLaMemoria({ manera, de, a, pide }: Suceso): string {
  if (pide.length > 0) return ` Se pide ${pide.join(' y ')}.`;
  if (de !== 'trazando' || a !== 'quieto') return '';
  return manera === 'switch' || manera === 'fijos'
    ? ' Los puntos se quedan escritos, aunque ya no valen.'
    : '';
}

export const narrar = (suceso: Suceso): Narracion => {
  const { que, de, a, pide, cambian } = suceso;
  return {
    texto: `${QUE[que]}. ${queHace(suceso)}${conLaMemoria(suceso)}`,
    piezas: [
      ...(de === a ? [] : ['maquina', idDeSituacion(de), idDeSituacion(a)]),
      ...(pide.length > 0 ? ['peticiones'] : []),
      ...cambian,
    ] satisfies readonly IdPieza[],
  };
};

export function describir({ tipo }: Accion, estado: Estado): string {
  if (tipo !== 'mueve') return { pulsa: 'Aprieta', suelta: 'Suelta', escape: 'Escape' }[tipo];
  const { x, y } = puntoDe({ camino: estado.camino, donde: estado.donde + 1 });
  return `Mueve a ${x}, ${y}`;
}
