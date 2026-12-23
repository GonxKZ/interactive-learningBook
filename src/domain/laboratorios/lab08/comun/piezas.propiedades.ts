import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import type { Acceso } from './memoria.ts';
import { accesosEn, ultimosTocados } from './piezas.ts';

const acceso: fc.Arbitrary<Acceso> = fc.record({
  tipo: fc.constantFrom('lectura' as const, 'escritura' as const),
  direccion: fc.nat(400),
  bytes: fc.constantFrom(1, 4, 8, 16, 100),
  salto: fc.boolean(),
});
const traza = fc.array(acceso, { maxLength: 60 });

test.prop([traza, fc.record({ desde: fc.nat(400), bytes: fc.integer({ min: 1, max: 200 }) })])(
  'los accesos de un tramo son los que pisan alguno de sus bytes, en su orden',
  (lista, tramo) => {
    const pisa = ({ direccion, bytes }: Acceso): boolean =>
      Array.from({ length: bytes }, (_, orden) => direccion + orden).some(
        (byte) => byte >= tramo.desde && byte < tramo.desde + tramo.bytes,
      );
    expect(accesosEn(lista, tramo)).toEqual(lista.filter(pisa));
  },
);

test.prop([traza, fc.integer({ min: 1, max: 12 })])(
  'los últimos sitios tocados son distintos, no pasan de los pedidos y no falta ninguno más reciente',
  (lista, cuantos) => {
    const sitioDe = (direccion: number): number | null => (direccion < 100 ? null : direccion % 20);
    const alReves = lista.flatMap(({ direccion }) => sitioDe(direccion) ?? []).reverse();
    expect([...ultimosTocados(lista, cuantos, sitioDe)]).toEqual([...new Set(alReves)].slice(0, cuantos));
  },
);
