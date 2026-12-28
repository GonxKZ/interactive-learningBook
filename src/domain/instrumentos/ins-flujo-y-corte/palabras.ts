/** Cómo se cuenta cada camino que se llena y el corte que queda al final. */
import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import { caminosDe } from './flujo.ts';
import type { Camino } from './flujo.ts';
import type { Accion, Estado, Hecho, Suceso } from './motor.ts';
import { origenDe, redDe } from './red.ts';
import type { IdRed } from './red.ts';

const LISTA = new Intl.ListFormat('es');

export const cuantas = (numero: number, una: string, varias: string): string =>
  `${numero} ${numero === 1 ? una : varias}`;
const litros = (numero: number): string => cuantas(numero, 'litro', 'litros');

/** Los nudos de en medio: «Arco y Dique». */
const porDonde = ({ nudos }: Pick<Camino, 'nudos'>): string => LISTA.format(nudos.slice(1, -1));

export function describir(accion: Accion, { red, caben, llevan }: Estado): string {
  if (accion.tipo === 'mirar-hasta-donde') return 'Mirar hasta dónde se llega';
  const camino = caminosDe({ red: redDe(red), caben, llevan }).find(
    ({ nudos }) => nudos.join('-') === accion.por,
  );
  return camino === undefined
    ? 'Por ahí ya no cabe nada'
    : `${litros(camino.cuanto)} por ${porDonde(camino)}`;
}

/** «de Arco a Dique» para cada tubo que se recorre al revés. */
const alReves = (red: IdRed, { pasos }: Camino): readonly string[] =>
  pasos.flatMap(({ tubo, alReves: vuelve }) => {
    const suyo = redDe(red).tubos[tubo];
    return vuelve && suyo !== undefined ? [`de ${suyo.de} a ${suyo.a}`] : [];
  });

function contar(hecho: Hecho): string {
  switch (hecho.tipo) {
    case 'llena': {
      const { camino, red, llegan } = hecho;
      const devueltos = alReves(red, camino);
      const devuelve =
        devueltos.length === 0
          ? ''
          : ` El tubo ${LISTA.format(devueltos)} se recorre al revés, y lleva ${camino.cuanto === 1 ? 'uno' : camino.cuanto} menos.`;
      return `${litros(camino.cuanto)} por ${porDonde(camino)}.${devuelve} Ya ${llegan === 1 ? 'llega 1' : `llegan ${llegan}`}.`;
    }
    case 'corta': {
      const { red, lado, caben } = hecho;
      const origen = origenDe(redDe(red));
      const otros = redDe(red).nudos.filter((nudo) => nudo !== origen && lado.includes(nudo));
      const hasta =
        otros.length === 0
          ? `y desde ${origen} no se llega ya a ningún nudo`
          : `y desde ${origen} solo se llega a ${LISTA.format(otros)}`;
      return `No queda ningún camino, ${hasta}. Los tubos que pasan al otro lado van llenos, y en ellos caben ${caben}, lo mismo que llega.`;
    }
    case 'no-cabe':
      return 'Por ese camino ya no cabe nada.';
    case 'aun-quedan':
      return 'Todavía queda algún camino por el que cabe agua.';
    case 'acabado':
      return 'Ya no cabe más agua.';
  }
}

export const narrar = (suceso: Suceso): Narracion => ({ texto: contar(suceso), piezas: suceso.piezas });
