import { describe, expect, it } from 'vitest';
import type { Recorrido } from '../anatomia/anatomia.ts';
import { defectosDelMontaje, leerMontaje, suRecorrido } from './contrato.ts';
import type { Exportado } from './contrato.ts';
import type { Montaje } from './montaje.ts';

const con = (altura: number): Montaje => ({
  metros: 0.01,
  pose: { mira: [0, altura, 0], distancia: 10, grados: 0, altura: 0 },
  solidos: [],
});
const recorrido = (id: string): Recorrido => ({
  id,
  titulo: id,
  pasos: [
    { pieza: 'a', texto: 'Uno.' },
    { pieza: 'b', texto: 'Dos.' },
  ],
});

const bueno = {
  montaje: (altura: number) => con(altura),
  REPOSO: 7,
  estadoDelPaso: (cual: string, paso: number) => (cual === 'sube' ? paso : 7),
};
const fijo: Exportado = { montaje: () => con(3) };
const loQueDice = (modulo: Exportado, ...ids: readonly string[]) =>
  defectosDelMontaje(modulo, ids.map(recorrido));

describe('leer un montaje', () => {
  it('en reposo está como dice `REPOSO`, y en cada paso como dice `estadoDelPaso`', () => {
    const { enReposo, enElPaso } = leerMontaje(bueno);
    expect(enReposo).toEqual(con(7));
    expect([enElPaso('sube', 0), enElPaso('sube', 1), enElPaso('otro', 1)]).toEqual([con(0), con(1), con(7)]);
  });

  it('el que no cambia está siempre igual, sea una función o el montaje mismo', () => {
    for (const modulo of [fijo, { montaje: con(3) }]) {
      const { enReposo, enElPaso } = leerMontaje(modulo);
      expect([enReposo, enElPaso('cualquiera', 4)]).toEqual([con(3), con(3)]);
    }
  });

  it.each<[string, Exportado, RegExp]>([
    ['sin montaje', {}, /No exporta `montaje`/u],
    ['pide un estado y no dice cuál', { montaje: bueno.montaje }, /ni `REPOSO`|no exporta `REPOSO`/u],
    ['solo dice los pasos', { ...bueno, REPOSO: undefined }, /No exporta `REPOSO`/u],
    ['solo dice el reposo', { ...bueno, estadoDelPaso: undefined }, /No exporta `estadoDelPaso/u],
    ['los pasos no son una función', { ...bueno, estadoDelPaso: [1, 2] }, /No exporta `estadoDelPaso/u],
    ['el montaje no es una función', { ...bueno, montaje: con(1) }, /no es una función/u],
    ['no da un montaje', { montaje: () => ({ solidos: [] }) }, /no da un montaje sin estado/u],
    ['nada en reposo', { ...bueno, montaje: () => null }, /no da un montaje en `REPOSO`/u],
  ])('dice qué le falta: %s', (_, modulo, mensaje) => {
    expect(() => leerMontaje(modulo)).toThrow(mensaje);
  });

  it('un paso que no se puede dibujar lo dice con su nombre, contado desde 1', () => {
    const { enElPaso } = leerMontaje({
      ...bueno,
      montaje: (altura: number) => (altura === 1 ? undefined : con(altura)),
    });
    expect(() => enElPaso('sube', 1)).toThrow('en el paso 2 de «sube»');
  });
});

describe('lo que le falta a un montaje', () => {
  it('nada, si cada recorrido cambia el dibujo o se dice por qué no', () => {
    expect(loQueDice(bueno, 'sube')).toEqual([]);
    expect(loQueDice({ ...bueno, SIN_CAMBIO: { otro: 'Porque sí.' } }, 'sube', 'otro')).toEqual([]);
    expect(loQueDice(fijo)).toEqual([]);
  });

  it('dice cada recorrido en el que no cambia nada y nadie lo explica', () => {
    const quieto = 'En «otro» no cambia nada de un paso a otro, y `SIN_CAMBIO` no dice por qué';
    expect(loQueDice(bueno, 'sube', 'otro')).toEqual([quieto]);
    expect(loQueDice(fijo, 'otro')).toEqual([quieto]);
    expect(loQueDice({ ...bueno, SIN_CAMBIO: { otro: ' ' } }, 'otro')).toEqual([quieto]);
  });

  it('una explicación que sobra también es un defecto', () => {
    expect(loQueDice({ ...bueno, SIN_CAMBIO: { sube: 'No cambia.', viejo: 'Ya no está.' } }, 'sube')).toEqual(
      [
        '`SIN_CAMBIO` explica «viejo», que no es ningún recorrido',
        'En «sube» sí cambia algo: quítalo de `SIN_CAMBIO`',
      ],
    );
  });

  it('un recorrido que falla no esconde lo que le pasa a los demás', () => {
    const modulo = {
      ...bueno,
      estadoDelPaso: (cual: string) => {
        if (cual === 'roto') throw new RangeError('No lo conozco');
        return 7;
      },
    };
    expect(loQueDice(modulo, 'roto', 'otro')).toEqual(['No lo conozco', expect.stringContaining('«otro»')]);
    expect(loQueDice({}, 'roto', 'otro')).toEqual(['No exporta `montaje`']);
  });
});

describe('el nombre de un recorrido', () => {
  it('se busca en una lista o en las filas de una tabla', () => {
    expect(suRecorrido(['ida', 'vuelta'], 'vuelta')).toBe('vuelta');
    expect(suRecorrido({ ida: [1], vuelta: [2] }, 'ida')).toBe('ida');
  });

  it('el que no se conoce no se cambia por otro', () => {
    expect(() => suRecorrido(['ida'], 'vuelta')).toThrow('no conoce el recorrido «vuelta»');
    expect(() => suRecorrido({ ida: [1] }, 'toString')).toThrow(RangeError);
  });
});
