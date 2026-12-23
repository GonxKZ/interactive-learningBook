import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Cliente, Parada, Peticion } from './estado.ts';
import { tarda } from './estado.ts';

export type Suceso =
  | {
      readonly tipo: 'respondida';
      readonly numero: number;
      readonly peticion: Peticion;
      readonly cliente: Cliente;
      /** Las que tenía delante al salir. */
      readonly delante: number;
      /** Las que tocaban mientras el cliente esperaba. */
      readonly saltadas: number;
      readonly parada: Parada | null;
      /** Las piezas que valen otra cosa que antes. */
      readonly cambian: readonly string[];
    }
  | { readonly tipo: 'parado'; readonly parada: Parada; readonly cambian: readonly string[] }
  | { readonly tipo: 'se-acabo' };

type Respondida = Extract<Suceso, { tipo: 'respondida' }>;

function comoSale({ cliente, peticion: { desde, sale }, saltadas }: Respondida): string {
  if (cliente === 'espera' && saltadas > 0) {
    const otras =
      saltadas === 1 ? 'tocaba otra, que no se ha hecho' : `tocaban otras ${saltadas}, que no se han hecho`;
    return `Sale en el ms ${sale}, cuando el cliente deja de esperar. En ese rato ${otras}.`;
  }
  if (sale > desde)
    return `Tocaba en el ms ${desde} y sale en el ${sale}, cuando el cliente deja de esperar.`;
  return `Sale en el ms ${sale}.`;
}

function queEncuentra({ delante, parada }: Respondida): string {
  const cola = delante === 1 ? 'hay otra delante' : `hay ${delante} delante`;
  if (parada !== null)
    return ` El servidor está parado hasta el ${parada.hasta}${delante > 0 ? ` y ${cola}` : ''}.`;
  return delante > 0 ? ` En el servidor ${cola}.` : '';
}

export function narrar(suceso: Suceso): Narracion {
  switch (suceso.tipo) {
    case 'respondida': {
      const { peticion } = suceso;
      return {
        texto: `${comoSale(suceso)}${queEncuentra(suceso)} Vuelve en el ${peticion.vuelve}, y el cliente apunta ${tarda(peticion)} ms.`,
        piezas: suceso.cambian,
      };
    }
    case 'parado':
      return {
        texto: `El servidor se para del ms ${suceso.parada.desde} al ${suceso.parada.hasta}.`,
        piezas: suceso.cambian,
      };
    case 'se-acabo':
      return { texto: 'Se ha acabado la prueba y ya no toca pedir más.', piezas: ['medidas'] };
  }
}
