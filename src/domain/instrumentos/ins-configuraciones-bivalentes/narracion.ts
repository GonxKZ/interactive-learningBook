/** Cómo se cuenta lo que hace cada máquina y lo que se puede elegir. */
import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Accion, Suceso } from './estado.ts';
import { enumerar, idDe, loQueOye } from './piezas.ts';
import { NOMBRES } from './ronda.ts';

/** Si ya habían estado igual y se hace lo mismo, se dice. */
const comoEntonces = (como: number | null): string => (como === null ? '' : `Como en la ronda ${como}, `);

function alProponer({ como, maquina, a, oido, que }: Suceso & { readonly tipo: 'propone' }): string {
  const quien = NOMBRES[maquina];
  const oye = `${comoEntonces(como)}${quien} oye ${loQueOye(maquina, a)}, y con el suyo tiene ${enumerar(oido)}.`;
  return que === null ? `${oye} No hay dos iguales y no propone nada.` : `${oye} Propone el ${que}.`;
}

function alAcabar({
  como,
  maquina,
  a,
  propuestas,
  valor,
  decide,
}: Suceso & { readonly tipo: 'acaba' }): string {
  const oye = `${comoEntonces(como)}${NOMBRES[maquina]} oye ${loQueOye(maquina, a)}.`;
  if (propuestas === 0) return `${oye} Nadie propone nada, y se va al ${valor}, que es el del desempate.`;
  return decide
    ? `${oye} Hay dos propuestas de ${valor}. Decide ${valor}.`
    : `${oye} Hay una propuesta de ${valor}. Se queda con él, y todavía no decide.`;
}

export function narrar(suceso: Suceso): Narracion {
  switch (suceso.tipo) {
    case 'propone':
      return { texto: alProponer(suceso), piezas: [idDe('propone', suceso.maquina), 'propone'] };
    case 'acaba':
      return { texto: alAcabar(suceso), piezas: [idDe('queda', suceso.maquina), 'queda'] };
    case 'muere':
      return {
        texto: `Se muere ${NOMBRES[suceso.maquina]}. Las otras dos no lo saben.`,
        piezas: [idDe('dice', suceso.maquina), 'dice'],
      };
    case 'ya-no-cabe':
      return {
        texto: `Con esto ya no se puede acabar decidiendo ${suceso.bit}, pase lo que pase después.`,
        piezas: ['camino'],
      };
    case 'no-procede':
      return { texto: 'Eso ahora no puede ocurrir.' };
  }
}

export function describir(accion: Accion): string {
  const quien = NOMBRES[accion.maquina];
  if (accion.tipo === 'muere') return `Se muere ${quien}`;
  return accion.a.length === 3
    ? `${quien} oye a las dos`
    : `${quien} oye solo ${loQueOye(accion.maquina, accion.a)}`;
}
