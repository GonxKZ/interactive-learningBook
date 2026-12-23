import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import { CASILLAS, TROZO } from './estado.ts';
import type { Ventana } from './estado.ts';

export type Suceso =
  | {
      readonly tipo: 'metida';
      readonly clave: number;
      readonly huecos: boolean;
      readonly ventana: Ventana;
      readonly movidas: number;
      /** Las piezas que valen otra cosa que antes. */
      readonly cambian: readonly string[];
    }
  | { readonly tipo: 'ya-esta'; readonly clave: number }
  | { readonly tipo: 'lleno'; readonly clave: number; readonly hay: number }
  | { readonly tipo: 'sin-pendientes' }
  | { readonly tipo: 'vaciado'; readonly cambian: readonly string[] };

export const elementos = (cuantos: number): string =>
  cuantos === 1 ? '1 elemento' : `${numeroEscrito(cuantos)} elementos`;

function comoEntra({ huecos, ventana, movidas }: Extract<Suceso, { tipo: 'metida' }>): string {
  if (!huecos)
    return movidas === 1
      ? 'Va al final, y no hay que mover a nadie.'
      : `Para hacerle sitio se corren todos los que van detrás. Con él son ${elementos(movidas)}.`;
  if (ventana.cuantas === TROZO)
    return movidas === 1
      ? 'En su trozo no había nadie.'
      : `Cabe en su trozo de ${TROZO}, y se reparten ${elementos(movidas)}.`;
  if (ventana.cuantas === CASILLAS)
    return `Ninguna ventana menor tiene sitio. Se reparte el array entero, ${elementos(movidas)}.`;
  return `Su trozo está lleno. La primera ventana con sitio es de ${ventana.cuantas} casillas, y se reparten ${elementos(movidas)}.`;
}

export function narrar(suceso: Suceso): Narracion {
  switch (suceso.tipo) {
    case 'metida':
      return { texto: `Entra el ${suceso.clave}. ${comoEntra(suceso)}`, piezas: suceso.cambian };
    case 'ya-esta':
      return { texto: `El ${suceso.clave} ya está.`, piezas: ['array'] };
    case 'lleno':
      return {
        texto: `El ${suceso.clave} no cabe. Con él, el array tendría ${elementos(suceso.hay + 1)}, más de los que admite. Tocaría pasarlos a uno del doble.`,
        piezas: ['array'],
      };
    case 'sin-pendientes':
      return { texto: 'Ya han entrado todos los que había. Mete tú otro.', piezas: ['cuenta'] };
    case 'vaciado':
      return { texto: 'El array está vacío y la cuenta, a cero.', piezas: suceso.cambian };
  }
}
