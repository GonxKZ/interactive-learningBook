/** Cómo se cuenta cada pareja que se prueba. */
import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import { FUNCIONES, PRIMO } from './familia.ts';
import type { Accion, Hecho, Suceso } from './motor.ts';

export const describir = ({ pareja: [una, otra] }: Accion): string =>
  `Probar con las claves ${una} y ${otra}`;

function contar(hecho: Hecho): string {
  switch (hecho.tipo) {
    case 'cambia': {
      const [una, otra] = hecho.pareja;
      const sumando =
        hecho.soloSumando === 0 ? 'ninguna' : hecho.soloSumando === 1 ? 'una' : String(hecho.soloSumando);
      return `Las claves ${una} y ${otra} chocan con ${hecho.chocan} de las ${FUNCIONES.length} funciones. De las ${PRIMO} que solo suman, con ${sumando}.`;
    }
    case 'iguales':
      return 'Una clave siempre cae donde ella misma. Hacen falta dos distintas.';
    case 'no-es-clave':
      return `Aquí las claves van de 0 a ${PRIMO - 1}.`;
    case 'ya-es-esa':
      return 'Es la pareja que ya se ve.';
  }
}

export const narrar = (suceso: Suceso): Narracion => ({ texto: contar(suceso), piezas: suceso.piezas });
