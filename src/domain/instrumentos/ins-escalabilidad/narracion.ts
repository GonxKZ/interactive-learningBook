import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Coeficientes, Coste } from './estado.ts';

export type Suceso =
  | {
      readonly tipo: 'otro-hilo';
      readonly hilos: number;
      readonly coste: Coste;
      readonly rinden: number;
      /** Lo que ha cambiado respecto a un hilo menos. */
      readonly cambia: 'sube' | 'baja' | 'igual';
      readonly trabajo: 'fijo' | 'crece';
      readonly cambian: readonly string[];
    }
  | {
      readonly tipo: 'movido';
      readonly cual: keyof Coeficientes;
      readonly a: number;
      readonly desvio: number | null;
      readonly cambian: readonly string[];
    }
  | { readonly tipo: 'no-se-mueve'; readonly cual: keyof Coeficientes }
  | {
      readonly tipo: 'ajustada';
      readonly coeficientes: Coeficientes;
      readonly desvio: number;
      readonly cambian: readonly string[];
    }
  | { readonly tipo: 'sin-medidas' }
  | { readonly tipo: 'se-acabo'; readonly hilos: number };

/** Dos decimales como mucho, con coma. */
export const cifra = (numero: number): string => String(Math.round(numero * 100) / 100).replace('.', ',');

export const coeficiente = (milesimas: number): string => String(milesimas / 1000).replace('.', ',');

const LETRA = { sigma: 'σ', kappa: 'κ' } as const;

function otroHilo({ hilos, coste, rinden, cambia, trabajo }: Extract<Suceso, { tipo: 'otro-hilo' }>): string {
  if (trabajo === 'crece')
    return `Con ${hilos} hilos, en el mismo tiempo se hace el trabajo de ${cifra(rinden)}.`;
  const partes = [
    coste.turno > 0 ? `${cifra(coste.turno)} de esperar turno` : '',
    coste.acuerdo > 0 ? `${cifra(coste.acuerdo)} de ponerse de acuerdo` : '',
  ].filter((parte) => parte !== '');
  const cuesta =
    partes.length === 0
      ? 'cada pedido cuesta lo mismo que con uno solo'
      : `a cada pedido se le suman ${partes.join(' y ')}`;
  const final = {
    sube: `Rinden como ${cifra(rinden)}.`,
    igual: `Rinden como ${cifra(rinden)}, igual que con uno menos.`,
    baja: `Rinden como ${cifra(rinden)}, menos que con uno menos.`,
  }[cambia];
  return `Con ${hilos} hilos, ${cuesta}. ${final}`;
}

export function narrar(suceso: Suceso): Narracion {
  switch (suceso.tipo) {
    case 'otro-hilo':
      return { texto: otroHilo(suceso), piezas: suceso.cambian };
    case 'movido':
      return {
        texto: `Ahora ${LETRA[suceso.cual]} vale ${coeficiente(suceso.a)}.${
          suceso.desvio === null
            ? ''
            : ` La curva se aparta de lo medido ${cifra(suceso.desvio)} por punto, de media.`
        }`,
        piezas: suceso.cambian,
      };
    case 'no-se-mueve':
      return {
        texto: `La escala de ${LETRA[suceso.cual]} se acaba ahí.`,
        piezas: [suceso.cual === 'sigma' ? 'turno' : 'acuerdo'],
      };
    case 'ajustada':
      return {
        texto: `Los que menos se apartan son σ = ${coeficiente(suceso.coeficientes.sigma)} y κ = ${coeficiente(
          suceso.coeficientes.kappa,
        )}. Quedan a ${cifra(suceso.desvio)} por punto, de media.`,
        piezas: suceso.cambian,
      };
    case 'sin-medidas':
      return { texto: 'No hay medidas a las que ajustar la curva.', piezas: ['turno', 'acuerdo'] };
    case 'se-acabo':
      return { texto: `Hasta aquí se cuenta, con ${suceso.hilos} hilos.`, piezas: ['rinden'] };
  }
}
