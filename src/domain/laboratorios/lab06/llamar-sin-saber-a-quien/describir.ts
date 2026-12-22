/** Cómo se llama cada acción antes de hacerla. */
import { enumerar } from '../comun/frases.ts';
import type { Estado } from './estado.ts';
import { haTerminado, todasAcabadas } from './estado.ts';
import { nombreDePieza } from './piezas.ts';
import type { Accion } from './sucesos.ts';

export function describir(accion: Accion, estado: Estado): string {
  if (accion.tipo === 'tocar') {
    const nombre = nombreDePieza(estado, accion.pieza);
    return nombre === null ? 'Se toca algo que no está en la escena' : `Se toca «${nombre}»`;
  }
  if (haTerminado(estado)) return 'No queda ninguna llamada';
  const siguiente = estado.llamada + (todasAcabadas(estado) ? 2 : 1);
  switch (accion.tipo) {
    case 'llamada':
      return `Se completa la llamada ${siguiente}`;
    case 'avanzar': {
      const franja = estado.franjas.find(({ id }) => id === accion.franja);
      return franja === undefined
        ? 'Avanza una franja que no está en la escena'
        : `${franja.nombre} da un paso`;
    }
    case 'paso': {
      if (todasAcabadas(estado)) return `Empieza la llamada ${siguiente}`;
      const pendientes = estado.franjas.filter(({ terminada }) => !terminada).map(({ nombre }) => nombre);
      return `${enumerar(pendientes)} ${pendientes.length === 1 ? 'da' : 'dan'} un paso`;
    }
  }
}
