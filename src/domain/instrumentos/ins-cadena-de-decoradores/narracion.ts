/** Cómo se cuenta cada llamada. */
import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import { laQueToca } from './cadena.ts';
import type { Accion, Estado, Suceso } from './cadena.ts';
import { cuantos, EL_DISCO, enHexadecimal, idDeCapa, NOMBRE } from './piezas.ts';

const bytes = (cuenta: number): string => cuantos(cuenta, 'byte', 'bytes');

function alPasar({ clase, llegan, pasa, capa }: Suceso & { readonly tipo: 'pasa' }): string {
  const recibe = `\`${NOMBRE[clase]}\` recibe ${bytes(llegan.length)}`;
  switch (clase) {
    case 'comprime': {
      const lleva = cuantos(capa.seguidos?.cuantos ?? 0, 'igual', 'iguales seguidos');
      return pasa.length === 0
        ? `${recibe} y no pasa nada todavía. Lleva ${lleva}, y no sabe cuántos serán.`
        : `${recibe} y pasa ${pasa.length}. Dicen cuántos iguales había y cuál era. Ahora lleva ${lleva}.`;
    }
    case 'cifra':
      return `${recibe} y los mezcla con los siguientes de su clave. Lo que era ${enHexadecimal(llegan)} sale como ${enHexadecimal(pasa)}.`;
    case 'clave':
      return `${recibe} y les cambia unos bits. Lo que era ${enHexadecimal(llegan)} sale como ${enHexadecimal(pasa)}.`;
    case 'suma':
      return `${recibe}, los añade a su suma, que vale ${numeroEscrito(capa.lleva)}, y los pasa como llegan.`;
    case 'cuenta':
      return `${recibe}. Con ellos van ${capa.lleva}, y los pasa como llegan.`;
  }
}

export function narrar(suceso: Suceso): Narracion {
  switch (suceso.tipo) {
    case 'pasa':
      return {
        texto: alPasar(suceso),
        piezas: [...(suceso.cual === 0 ? ['entrada'] : []), idDeCapa(suceso.cual), 'llamadas'],
      };
    case 'cierra':
      return {
        texto: `Se avisa a \`${NOMBRE[suceso.clase]}\` de que no hay más.${
          suceso.pasa.length > 0 ? ` Suelta lo que guardaba, ${bytes(suceso.pasa.length)}.` : ''
        } Después avisará a la siguiente.`,
        piezas: [idDeCapa(suceso.cual), 'llamadas'],
      };
    case 'disco':
      return {
        texto: `El disco guarda ${bytes(suceso.bytes.length)}. Ya tiene ${suceso.total}.`,
        piezas: [EL_DISCO, 'llamadas', 'entrada'],
      };
    case 'disco-cerrado':
      return { texto: `El archivo se cierra con ${bytes(suceso.total)}.`, piezas: ['llamadas'] };
    case 'nada':
      return { texto: 'No queda nada por guardar.' };
  }
}

export function describir(_accion: Accion, estado: Estado): string {
  const toca = laQueToca(estado);
  if (toca === null) return 'No queda nada por guardar';
  const capa = estado.capas[toca.a];
  const quien = capa === undefined ? 'el disco' : `\`${NOMBRE[capa.clase]}\``;
  return toca.que === 'cierra' ? `Se cierra ${quien}` : `Se llama a ${quien} con ${bytes(toca.bytes.length)}`;
}
