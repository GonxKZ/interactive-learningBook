import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import { total } from './estado.ts';
import type { PorMatriz } from './estado.ts';
import { LADO, MATRICES, MULTIPLICACIONES } from './producto.ts';
import type { Cabida, Tesela } from './producto.ts';

export type Suceso =
  | {
      readonly tipo: 'tramo';
      readonly hechas: number;
      readonly nuevas: PorMatriz;
      /** Las piezas que valen otra cosa que antes. */
      readonly cambian: readonly string[];
    }
  | { readonly tipo: 'acabado'; readonly traidas: PorMatriz }
  | { readonly tipo: 'vuelta-a-empezar'; readonly tesela: Tesela; readonly cabida: Cabida };

export const lineas = (cuantas: number): string =>
  cuantas === 1 ? '1 línea' : `${numeroEscrito(cuantas)} líneas`;

const enumerar = (trozos: readonly string[]): string =>
  trozos.length < 2 ? trozos.join('') : `${trozos.slice(0, -1).join(', ')} y ${trozos.at(-1) ?? ''}`;

const deCadaUna = (cuantas: PorMatriz): string =>
  enumerar(MATRICES.filter((cual) => cuantas[cual] > 0).map((cual) => `${lineas(cuantas[cual])} de ${cual}`));

export const comoSeParte = (tesela: Tesela): string =>
  tesela === LADO ? 'sin teselas' : `en teselas de ${tesela} por ${tesela}`;

export function narrar(suceso: Suceso): Narracion {
  switch (suceso.tipo) {
    case 'tramo': {
      const { hechas, nuevas, cambian } = suceso;
      const viaje =
        total(nuevas) === 0
          ? 'En este tramo no ha hecho falta traer nada.'
          : `En este tramo se han traído ${deCadaUna(nuevas)}.`;
      return {
        texto: `Van ${numeroEscrito(hechas)} de las ${numeroEscrito(MULTIPLICACIONES)} multiplicaciones. ${viaje}`,
        piezas: cambian,
      };
    }
    case 'acabado':
      return {
        texto: `Ya están todas. Se han traído ${lineas(total(suceso.traidas))}. Cambia la tesela o la caché y vuelve a empezar.`,
        piezas: ['cuenta'],
      };
    case 'vuelta-a-empezar':
      return {
        texto: `Se empieza otra vez, ${comoSeParte(suceso.tesela)} y con sitio para ${lineas(suceso.cabida)}. La caché está vacía.`,
        piezas: ['cache', ...MATRICES, 'cuenta'],
      };
  }
}
