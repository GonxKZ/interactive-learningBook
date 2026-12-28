/** Las piezas de la red: los nudos, los tubos, el agua que llega y el corte. */
import type { PiezaViva, RelacionViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { cabenPorElCorte, comoCruza, llegan } from './flujo.ts';
import type { ConAgua } from './flujo.ts';
import type { Estado } from './motor.ts';
import { cuantas } from './palabras.ts';
import { destinoDe, origenDe, redDe } from './red.ts';

export const deNudo = (nudo: string): string => `nudo-${nudo.toLowerCase()}`;
export const deTubo = (tubo: number): string => `tubo-${tubo}`;

export const piezas = ({ red }: Pick<Estado, 'red'>): readonly string[] => {
  const { nudos, tubos } = redDe(red);
  return [...nudos.map(deNudo), ...tubos.map((_, tubo) => deTubo(tubo)), 'llega', 'corte'];
};

const suelta = (
  id: string,
  nombre: string,
  valor: string,
  explicacion: string,
  relaciones: readonly RelacionViva[] = [],
): PiezaViva => ({ ...{ id, nombre, valor, explicacion, relaciones }, ...{ padre: null, partes: [] } });

const aguaDe = ({ red, caben, llevan }: Estado): ConAgua => ({ red: redDe(red), caben, llevan });

/** Los litros que entran en un nudo y los que salen de él. */
export function pasanPor(
  { red, llevan }: ConAgua,
  nudo: string,
): { readonly entran: number; readonly salen: number } {
  const suma = (cual: 'de' | 'a'): number =>
    red.tubos.reduce<number>((total, tubo, i) => total + (tubo[cual] === nudo ? (llevan[i] ?? 0) : 0), 0);
  return { entran: suma('a'), salen: suma('de') };
}

/** Lo que pone un nudo: los litros que pasan por él. */
export function escribirNudo(estado: Estado, nudo: string): string {
  const { entran, salen } = pasanPor(aguaDe(estado), nudo);
  const red = redDe(estado.red);
  if (nudo === origenDe(red)) return `${salen === 1 ? 'sale' : 'salen'} ${salen}`;
  if (nudo === destinoDe(red)) return `${entran === 1 ? 'llega' : 'llegan'} ${entran}`;
  return `${entran === 1 ? 'pasa' : 'pasan'} ${entran}`;
}

/** Lo que pone un tubo: «3 de 4». */
export const escribirTubo = ({ caben, llevan }: Estado, tubo: number): string =>
  `${llevan[tubo] ?? 0} de ${caben[tubo] ?? 0}`;

/** Lo que pone del agua que llega. */
export const escribirLoQueLlega = (estado: Estado): string =>
  `${cuantas(llegan(aguaDe(estado)), 'litro', 'litros')}, con ${cuantas(estado.caminos, 'camino', 'caminos')}`;

/** Lo que pone del corte. */
export const escribirCorte = (estado: Estado): string =>
  estado.lado === null ? 'sin mirar' : `caben ${cabenPorElCorte(aguaDe(estado), estado.lado)}`;

function examinarNudo(estado: Estado, nudo: string): PiezaViva {
  const { lado } = estado;
  const red = redDe(estado.red);
  const [origen, destino] = [origenDe(red), destinoDe(red)];
  return suelta(
    deNudo(nudo),
    nudo,
    `${escribirNudo(estado, nudo)}${lado === null ? '' : lado.includes(nudo) ? ', de este lado del corte' : ', del otro lado del corte'}`,
    nudo === origen
      ? 'De aquí sale toda el agua.'
      : nudo === destino
        ? 'Aquí tiene que llegar toda la que se pueda.'
        : 'No guarda nada. Sale lo mismo que entra.',
    red.tubos.flatMap(({ de, a }, tubo): readonly RelacionViva[] =>
      de === nudo
        ? [
            {
              tipo: 'alimenta',
              hacia: deNudo(a),
              explicacion: `Por un tubo en el que ${estado.caben[tubo] === 1 ? 'cabe 1 litro' : `caben ${estado.caben[tubo] ?? 0} litros`} por segundo.`,
            },
          ]
        : [],
    ),
  );
}

/** Lo que cabe todavía por un tubo y lo que se le puede quitar. */
function loQueAdmite(cabe: number, lleva: number): string {
  const queda = cabe - lleva;
  const alDerecho = queda === 0 ? 'Va lleno.' : `Aún ${queda === 1 ? 'cabe 1' : `caben ${queda}`}.`;
  if (lleva === 0) return `${alDerecho} Al revés no sirve, porque no lleva agua que quitarle.`;
  return `${alDerecho} Recorrido al revés, se le ${lleva === 1 ? 'puede quitar 1' : `pueden quitar ${lleva}`}.`;
}

function examinarTubo(estado: Estado, tubo: number): PiezaViva | null {
  const agua = aguaDe(estado);
  const suyo = agua.red.tubos[tubo];
  if (suyo === undefined) return null;
  const [cabe, lleva] = [estado.caben[tubo] ?? 0, estado.llevan[tubo] ?? 0];
  const cruza = estado.lado === null ? null : comoCruza(agua, tubo, estado.lado);
  return suelta(
    deTubo(tubo),
    `El tubo de ${suyo.de} a ${suyo.a}`,
    `${escribirTubo(estado, tubo)}${cruza === null ? '' : cruza === 'sale' ? ', cruza el corte' : ', cruza el corte al revés'}`,
    cruza === 'sale'
      ? 'Va lleno. Si le cupiera algo más, se llegaría al otro lado.'
      : cruza === 'vuelve'
        ? 'Va vacío. Si llevara algo, se le podría quitar y se llegaría al otro lado.'
        : loQueAdmite(cabe, lleva),
  );
}

export function examinar(estado: Estado, id: string): PiezaViva | null {
  switch (id) {
    case 'llega':
      return suelta(
        id,
        'Lo que llega',
        escribirLoQueLlega(estado),
        'Cada camino añade lo que cabe por su tubo más estrecho.',
      );
    case 'corte':
      return suelta(
        id,
        'El corte',
        escribirCorte(estado),
        estado.lado === null
          ? 'Cuando no quede ningún camino, separa los nudos a los que se llega de los demás.'
          : 'No puede llegar más agua de la que cabe por aquí, elija quien elija los caminos.',
      );
    default: {
      const nudo = redDe(estado.red).nudos.find((uno) => deNudo(uno) === id);
      if (nudo !== undefined) return examinarNudo(estado, nudo);
      const [, tubo] = /^tubo-(\d)$/u.exec(id) ?? [];
      return tubo === undefined ? null : examinarTubo(estado, Number(tubo));
    }
  }
}
